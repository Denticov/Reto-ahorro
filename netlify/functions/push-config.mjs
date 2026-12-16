export default async () => {
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  if (!publicKey) {
    return new Response(JSON.stringify({ enabled: false, message: "Recordatorios aún no configurados." }), {
      status: 503, headers: { "content-type": "application/json", "cache-control": "no-store" }
    });
  }
  return new Response(JSON.stringify({ enabled: true, publicKey }), {
    headers: { "content-type": "application/json", "cache-control": "no-store" }
  });
};
