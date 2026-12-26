const DEFAULT_MESSAGES = [
  "Selamat mendengarkan Cendrawasih FM 92.0 — Sedulur Setia Dampit.",
  "Tetap bersama kami dan nikmati siaran musik pilihan."
];

export async function onRequestGet({ env }) {
  try {
    const raw = await env.RUNNING_TEXT_KV.get("messages");
    const messages = raw ? JSON.parse(raw) : DEFAULT_MESSAGES;
    return Response.json(Array.isArray(messages) ? messages : DEFAULT_MESSAGES, {
      headers: { "Cache-Control": "no-store, no-cache, must-revalidate" }
    });
  } catch {
    return Response.json(DEFAULT_MESSAGES, { headers: { "Cache-Control": "no-store" } });
  }
}

export async function onRequestPost({ request, env }) {
  const cookie = request.headers.get("Cookie") || "";
  const token = cookie.match(/(?:^|; )cendrawasih_admin=([^;]+)/)?.[1];
  if (!token || !(await env.RUNNING_TEXT_KV.get("session:" + token))) {
    return Response.json({ error: "Sesi admin tidak valid. Silakan login kembali." }, { status: 401 });
  }
  let messages;
  try { messages = await request.json(); } catch {
    return Response.json({ error: "Format data tidak valid." }, { status: 400 });
  }
  if (!Array.isArray(messages) || messages.length > 30 ||
      messages.some(x => typeof x !== "string" || !x.trim() || x.length > 300)) {
    return Response.json({ error: "Isi 1–30 pesan. Setiap pesan maksimal 300 karakter." }, { status: 400 });
  }
  await env.RUNNING_TEXT_KV.put("messages", JSON.stringify(messages.map(x => x.trim())));
  return Response.json({ ok: true });
}
