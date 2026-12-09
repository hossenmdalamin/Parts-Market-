import { onRequestGet as resolveFacebook } from "./functions/api/resolve-facebook.js";
import { onRequestGet as resolveTikTok } from "./functions/api/resolve-tiktok.js";

const SECURITY_HEADERS = {
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "referrer-policy": "strict-origin-when-cross-origin",
  "permissions-policy": "camera=(), microphone=(), geolocation=()",
  "strict-transport-security": "max-age=31536000; includeSubDomains",
  "cross-origin-opener-policy": "same-origin",
  "content-security-policy-report-only": "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self' https://wa.me; script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://challenges.cloudflare.com https://www.tiktok.com https://connect.facebook.net; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdn.jsdelivr.net; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob: https:; connect-src 'self' https://yxptguaexcanlmvomlny.supabase.co wss://yxptguaexcanlmvomlny.supabase.co https://challenges.cloudflare.com https://www.google-analytics.com https://region1.google-analytics.com; frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com https://www.facebook.com https://www.tiktok.com https://challenges.cloudflare.com; media-src 'self' blob: https:; worker-src 'self' blob:; manifest-src 'self'; upgrade-insecure-requests"
};

function withSecurityHeaders(response) {
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    if (!headers.has(name)) headers.set(name, value);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      ...extraHeaders
    }
  });
}

async function rateLimit(request, env) {
  // The binding is provisioned by Cloudflare. Local preview can run without it.
  if (!env.API_RATE_LIMITER) return null;
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const { pathname } = new URL(request.url);
  const bucket = pathname.startsWith("/api/resolve-") ? "embed" : "api";
  const result = await env.API_RATE_LIMITER.limit({ key: bucket + ":" + ip });
  return result.success ? null : json(
    { error: "Too many requests. Please wait and try again." },
    429,
    { "retry-after": "60" }
  );
}

function methodNotAllowed() {
  return json({ error: "Method not allowed." }, 405, { allow: "GET, HEAD" });
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);

    try {
      if (pathname.startsWith("/api/")) {
        const limited = await rateLimit(request, env);
        if (limited) return withSecurityHeaders(limited);

        let response;
        if (pathname === "/api/resolve-facebook") {
          response = request.method === "GET"
            ? await resolveFacebook({ request, env })
            : methodNotAllowed();
        } else if (pathname === "/api/resolve-tiktok") {
          response = request.method === "GET"
            ? await resolveTikTok({ request, env })
            : methodNotAllowed();
        } else {
          response = json({ error: "API endpoint not found." }, 404);
        }
        return withSecurityHeaders(response);
      }

      return withSecurityHeaders(await env.ASSETS.fetch(request));
    } catch (error) {
      // Do not leak stack traces, secrets, or upstream error details to visitors.
      console.error("Parts Market Worker request failed:", error);
      return withSecurityHeaders(json({ error: "Service temporarily unavailable." }, 503));
    }
  }
};
