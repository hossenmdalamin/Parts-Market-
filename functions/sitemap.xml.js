export async function onRequest({ request }) {
  const origin = new URL(request.url).origin;
  try {
    const configResponse = await fetch(origin + "/config.js", { headers: { Accept: "text/javascript" } });
    if (!configResponse.ok) throw new Error("Store configuration unavailable");
    const config = await configResponse.text();
    const url = config.match(/SUPABASE_URL:\s*["']([^"']+)["']/)?.[1];
    const key = config.match(/SUPABASE_ANON_KEY:\s*["']([^"']+)["']/)?.[1];
    if (!url || !key || !/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)) throw new Error("Invalid public store configuration");
    const response = await fetch(url + "/rest/v1/products?select=id,created_at&active=eq.true&order=created_at.desc&limit=1000", {
      headers: { apikey: key, Accept: "application/json" }
    });
    if (!response.ok) throw new Error("Product index unavailable");
    const products = await response.json();
    const urls = [
      '<url><loc>' + origin + '/</loc></url>',
      '<url><loc>' + origin + '/track.html</loc></url>',
      ...products.map(p => '<url><loc>' + origin + '/product.html?id=' + encodeURIComponent(p.id) + '</loc><lastmod>' + new Date(p.created_at || Date.now()).toISOString().slice(0,10) + '</lastmod></url>')
    ];
    return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + urls.join('') + '</urlset>', {
      headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=300", "x-content-type-options": "nosniff" }
    });
  } catch (error) {
    return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>' + origin + '/</loc></url><url><loc>' + origin + '/track.html</loc></url></urlset>', {
      headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=60", "x-content-type-options": "nosniff" }
    });
  }
}