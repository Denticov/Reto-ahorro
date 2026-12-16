import { getStore } from "@netlify/blobs";

export default async (request) => {
  if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const origin = request.headers.get("origin");
  if (origin && origin !== "https://reto-ahorro-52.netlify.app") {
    return new Response("Forbidden", { status: 403 });
  }
  try {
    const subscription = await request.json();
    const endpoint = subscription?.endpoint;
    const keys = subscription?.keys;
    if (typeof endpoint !== "string" || !endpoint.startsWith("https://") ||
        typeof keys?.p256dh !== "string" || typeof keys?.auth !== "string") {
      return new Response("Invalid subscription", { status: 400 });
    }
    const id = btoa(endpoint).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
    const store = getStore("reto-ahorro-push-subscribers");
    await store.setJSON(id, { subscription, createdAt: new Date().toISOString() });
    return new Response(JSON.stringify({ ok: true }), {
      headers: { "content-type": "application/json", "cache-control": "no-store" }
    });
  } catch {
    return new Response("Invalid request", { status: 400 });
  }
};
