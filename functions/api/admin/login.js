export async function onRequestPost({ request, env }) {
  if (!env.ADMIN_PASSWORD) {
    return Response.json({ error: "Password admin belum dikonfigurasi di Cloudflare." }, { status: 503 });
  }
  let body;
  try { body = await request.json(); } catch {
    return Response.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }
  const supplied = String(body.password || "");
  if (supplied.length > 200 || supplied !== env.ADMIN_PASSWORD) {
    return Response.json({ error: "Password salah." }, { status: 401 });
  }
  const token = crypto.randomUUID() + crypto.randomUUID().replaceAll("-", "");
  await env.RUNNING_TEXT_KV.put("session:" + token, "1", { expirationTtl: 43200 });
  return Response.json({ ok: true }, {
    headers: { "Set-Cookie": "cendrawasih_admin=" + token + "; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=43200" }
  });
}
