export async function onRequest() {
  return new Response(JSON.stringify({ error: "API endpoint not found." }), {
    status: 404,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "allow": "GET, HEAD",
      "x-content-type-options": "nosniff"
    }
  });
}
