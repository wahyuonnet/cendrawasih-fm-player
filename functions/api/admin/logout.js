export async function onRequestPost({ request, env }) {
  const cookie = request.headers.get("Cookie") || "";
  const token = cookie.match(/(?:^|; )cendrawasih_admin=([^;]+)/)?.[1];
  if (token) await env.RUNNING_TEXT_KV.delete("session:" + token);
  return Response.json({ ok: true }, {
    headers: { "Set-Cookie": "cendrawasih_admin=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0" }
  });
}
