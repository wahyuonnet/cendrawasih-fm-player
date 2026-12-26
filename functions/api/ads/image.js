async function isAdmin(request, env) {
  const cookie = request.headers.get("Cookie") || "";
  const token = cookie.match(/(?:^|; )cendrawasih_admin=([^;]+)/)?.[1];
  return !!(token && await env.RUNNING_TEXT_KV?.get("session:" + token));
}
export async function onRequestGet({ request, env }) {
  const id = new URL(request.url).searchParams.get("id") || "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response("Not found", { status: 404 });
  const [encoded, adRaw, submissionRaw] = await Promise.all([env.ADS_KV.get("image:" + id), env.ADS_KV.get("ad:" + id), env.ADS_KV.get("submission:" + id)]);
  if (!encoded) return new Response("Not found", { status: 404 });
  let record = null;
  try { record = adRaw ? JSON.parse(adRaw) : null; } catch {}
  const admin = await isAdmin(request, env);
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
  const publiclyActive = record && record.status === "approved" && record.startDate <= today && record.endDate >= today;
  if (!publiclyActive && !admin) return new Response("Not found", { status: 404 });
  if (!record) {
    if (!admin || !submissionRaw) return new Response("Not found", { status: 404 });
    try { record = JSON.parse(submissionRaw); } catch { return new Response("Not found", { status: 404 }); }
  }
  const binary = atob(encoded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Response(bytes, { headers: { "Content-Type": record.imageType || "image/jpeg", "Cache-Control": admin ? "private, no-store" : "public, max-age=300", "X-Content-Type-Options": "nosniff" } });
}
