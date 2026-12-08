const SECURITY_HEADERS = {
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "referrer-policy": "strict-origin-when-cross-origin",
  "permissions-policy": "camera=(), microphone=(), geolocation=()",
  "strict-transport-security": "max-age=31536000; includeSubDomains",
  "cross-origin-opener-policy": "same-origin",
  "content-security-policy-report-only": "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self' https://wa.me; script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://challenges.cloudflare.com https://www.tiktok.com https://connect.facebook.net; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdn.jsdelivr.net; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob: https:; connect-src 'self' https://yxptguaexcanlmvomlny.supabase.co wss://yxptguaexcanlmvomlny.supabase.co https://challenges.cloudflare.com https://www.google-analytics.com https://region1.google-analytics.com; frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com https://www.facebook.com https://www.tiktok.com https://challenges.cloudflare.com; media-src 'self' blob: https:; worker-src 'self' blob:; manifest-src 'self'; upgrade-insecure-requests"
};

function jsonError(message, status, extraHeaders = {}) {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      ...extraHeaders
    }
  });
}

function secureResponse(response, isApi) {
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    headers.set(name, value);
  }
  if (isApi) {
    headers.set("cache-control", "no-store");
    headers.set("pragma", "no-cache");
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}

export async function onRequest(context) {
  const { request, env } = context;
  const isApi = new URL(request.url).pathname.startsWith("/api/");

  try {
    if (isApi && env.API_RATE_LIMITER) {
      const ip = request.headers.get("CF-Connecting-IP") || "unknown";
      const result = await env.API_RATE_LIMITER.limit({ key: "api:" + ip });
      if (!result.success) {
        return secureResponse(
          jsonError("Too many requests. Please wait and try again.", 429, {
            "retry-after": "60"
          }),
          true
        );
      }
    }

    return secureResponse(await context.next(), isApi);
  } catch (error) {
    console.error("Parts Market Pages Function failed", {
      path: new URL(request.url).pathname,
      errorName: error?.name || "Error"
    });
    return secureResponse(
      isApi
        ? jsonError("Service temporarily unavailable.", 503)
        : new Response("Service temporarily unavailable.", { status: 503 }),
      isApi
    );
  }
}
