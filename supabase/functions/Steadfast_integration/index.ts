
import { createClient } from "npm:@supabase/supabase-js@2";


Deno.serve(async (req) => {
  const origin = req.headers.get("Origin");
  const allowedOrigins = new Set([
    "https://parts-market.pages.dev",
      ...(Deno.env.get("PARTS_MARKET_ALLOWED_ORIGINS") || "")
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean),
  ]);
  if (origin && !allowedOrigins.has(origin)) {
    return new Response("Origin not allowed", { status: 403 });
  }
  const corsHeaders: Record<string, string> = {
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
      ...(origin ? { "Access-Control-Allow-Origin": origin } : {}),
  };
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const respond = (data: unknown, status = 200) => {
    return new Response(JSON.stringify(data), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  };

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return respond({ error: "Authentication required" }, 401);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const apiKey = Deno.env.get("STEADFAST_API_KEY");
    const secretKey = Deno.env.get("STEADFAST_SECRET_KEY");

    if (!apiKey || !secretKey) {
      return respond({ error: "Steadfast credentials missing" }, 500);
    }

    const supabase = createClient(supabaseUrl, serviceKey);
    const token = authHeader.replace("Bearer ", "");
    const { data: authData, error: authError } =
    await supabase.auth.getUser(token);

    if (authError || !authData.user) {
      return respond({ error: "Invalid login" }, 401);
    }


    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", authData.user.id)
      .maybeSingle();
    if (profileError || !["admin", "main_admin"].includes(profile?.role ?? "")) {
      return respond({ error: "Admin access required" }, 403);
    }
    const { data: assurance } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel(token);
    if (assurance?.currentLevel !== "aal2") return respond({ error: "Admin MFA verification is required" }, 403);
    const requestBody = await req.json();
    const { action, order_id } = requestBody;
    const requiredPermission = action === "book" ? "orders.steadfast_book" : action === "track" ? "orders.steadfast_track" : null;
    if (!requiredPermission) return respond({ error: "Unknown action" }, 400);
    if (profile.role !== "main_admin") {
      const { data: access, error: accessError } = await supabase
        .from("admin_permissions")
        .select("permissions,is_active")
        .eq("user_id", authData.user.id)
        .maybeSingle();
      if (accessError || access?.is_active !== true || access?.permissions?.[requiredPermission] !== true) {
        return respond({ error: "এই Steadfast কাজের অনুমতি নেই।" }, 403);
      }
    }



    // Request body was validated before permission checks.

    if (!order_id) {
      return respond({ error: "Order ID required" }, 400);
    }

    const { data: order, error: orderError } = await supabase
      .from("orders")
      .select("*")
      .eq("id", order_id)
      .single();

    if (orderError || !order) {
      return respond({ error: "Order not found" }, 404);
    }

    const headers = {
      "Api-Key": apiKey,
      "Secret-Key": secretKey,
      "Content-Type": "application/json",
      "Accept": "application/json",
    };

    const base = "https://portal.packzy.com/api/v1";

    if (action === "book") {
      if (order.consignment_id) {
        return respond({
          error: "This order already has a consignment ID",
          consignment_id: order.consignment_id,
        }, 409);
      }

      const phone = String(order.phone || "").replace(/\D/g, "");
      const bdPhone = phone.startsWith("880")
      ? "0" + phone.slice(3)
      : phone;

      if (!/^01[3-9]\d{8}$/.test(bdPhone)) {
        return respond({ error: "Customer phone must be a valid Bangladesh mobile number" }, 400);
      }

      const { data: items, error: itemsError } = await supabase
        .from("order_items")
        .select("product_name, quantity")
        .eq("order_id", order_id);

      if (itemsError) {
        return respond({ error: itemsError.message }, 500);
      }

      const payload = {
        invoice: `PM-${order.id}`,
        recipient_name: String(order.customer_name || "").slice(0, 100),
        recipient_phone: bdPhone,
        recipient_address: String(order.address || "").slice(0, 250),
        cod_amount: Math.max(
        0,
        Number(order.total || 0) - Number(order.delivery_fee || 0)
        ),
        note: String(order.note || "").slice(0, 250),
        item_description: (items || [])
          .map((x) => `${x.product_name} x ${x.quantity}`)
          .join(", ")
          .slice(0, 250),
        delivery_type: 0,
      };

      if (!payload.recipient_name || !payload.recipient_address ||
      !Number.isFinite(payload.cod_amount) || payload.cod_amount < 0) {
        return respond({ error: "Order details are incomplete" }, 400);
      }

      const response = await fetch(`${base}/create_order`, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok || !result.consignment?.consignment_id) {
        return respond({
          error: "Steadfast booking failed",
          details: result,
        }, 502);
      }

      const c = result.consignment;

      const { error: saveError } = await supabase
        .from("orders")
        .update({
        courier_name: "Steadfast",
        consignment_id: String(c.consignment_id),
        tracking_code: c.tracking_code || null,
        courier_status: c.status || "in_review",
      })
        .eq("id", order_id);

      if (saveError) {
        return respond({
          error: "Booked at Steadfast but saving details failed",
          consignment_id: String(c.consignment_id),
        }, 500);
      }

      return respond({
        success: true,
        message: "Steadfast booking successful",
        consignment_id: c.consignment_id,
        tracking_code: c.tracking_code,
        status: c.status,
      });
    }

    if (action === "track") {
      if (!order.consignment_id) {
        return respond({ error: "No consignment ID for this order" }, 400);
      }

      const response = await fetch(
      `${base}/status_by_cid/${encodeURIComponent(order.consignment_id)}`,
      { headers },
      );

      const result = await response.json();

      if (!response.ok || !result.delivery_status) {
        return respond({ error: "Tracking request failed", details: result }, 502);
      }

      const { error: saveError } = await supabase
        .from("orders")
        .update({ courier_status: result.delivery_status })
        .eq("id", order_id);

      if (saveError) {
        return respond({ error: saveError.message }, 500);
      }

      return respond({
        success: true,
        delivery_status: result.delivery_status,
      });
    }

    return respond({ error: "Unknown action" }, 400);
  } catch (error) {
    return respond({
      error: error instanceof Error ? error.message : "Unexpected error",
    }, 500);
  }
});
