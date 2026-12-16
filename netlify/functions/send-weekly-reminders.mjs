import { getStore } from "@netlify/blobs";
import webpush from "web-push";

export const config = { schedule: "0 13 * * 1" };

export default async () => {
  const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY } = process.env;
  if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
    console.error("Missing VAPID environment variables");
    return new Response("Push not configured", { status: 500 });
  }
  webpush.setVapidDetails("https://reto-ahorro-52.netlify.app", VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);

  // First reminder: Monday, 4 January 2027 at 08:00 in mainland Ecuador (13:00 UTC).
  const first = Date.UTC(2027, 0, 4, 13, 0, 0);
  const now = Date.now();
  const elapsed = now - first;
  const week = Math.floor(elapsed / (7 * 24 * 60 * 60 * 1000)) + 1;
  if (elapsed < 0 || week < 1 || week > 52) {
    return new Response(JSON.stringify({ skipped: true, week }), {
      headers: { "content-type": "application/json" }
    });
  }

  const amount = 53 - week;
  const payload = JSON.stringify({
    title: "Mi Reto de Ahorro",
    body: `¡Recuerda tu depósito de la semana ${week}: $${amount}!`,
    url: "/"
  });
  const store = getStore("reto-ahorro-push-subscribers");
  const listed = await store.list();
  let sent = 0, removed = 0, failed = 0;
  for (const item of listed.blobs ?? []) {
    try {
      const record = await store.get(item.key, { type: "json" });
      if (!record?.subscription) continue;
      await webpush.sendNotification(record.subscription, payload);
      sent++;
    } catch (error) {
      if (error?.statusCode === 404 || error?.statusCode === 410) {
        await store.delete(item.key);
        removed++;
      } else {
        failed++;
        console.error("Push delivery failed", error?.statusCode || error?.message);
      }
    }
  }
  return new Response(JSON.stringify({ week, amount, sent, removed, failed }), {
    headers: { "content-type": "application/json" }
  });
};
