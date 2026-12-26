async function authorized(request, env) {
  const cookie = request.headers.get("Cookie") || "";
  const token = cookie.match(/(?:^|; )cendrawasih_admin=([^;]+)/)?.[1];
  return !!(token && await env.RUNNING_TEXT_KV?.get("session:" + token));
}
async function records(env, prefix) {
  const listed = await env.ADS_KV.list({ prefix });
  const result = [];
  for (const item of listed.keys) {
    const raw = await env.ADS_KV.get(item.name);
    if (!raw) continue;
    try { result.push(JSON.parse(raw)); } catch {}
  }
  return result;
}
function validDate(value) { if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ""))) return false; const [y,m,d] = value.split("-").map(Number); const date = new Date(Date.UTC(y,m-1,d)); return date.getUTCFullYear()===y && date.getUTCMonth()===m-1 && date.getUTCDate()===d; }

export async function onRequest({ request, env }) {
  if (!await authorized(request, env)) return Response.json({ error: "Sesi admin tidak valid. Silakan login kembali." }, { status: 401 });
  if (!env.ADS_KV) return Response.json({ error: "Penyimpanan iklan belum dikonfigurasi." }, { status: 503 });
  if (request.method === "GET") {
    const [submissions, ads] = await Promise.all([records(env, "submission:"), records(env, "ad:")]);
    submissions.sort((a,b) => (b.submittedAt || "").localeCompare(a.submittedAt || ""));
    ads.sort((a,b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
    return Response.json({ submissions, ads }, { headers: { "Cache-Control": "no-store" } });
  }
  if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, POST" } });
  let body;
  try { body = await request.json(); } catch { return Response.json({ error: "Data tidak valid." }, { status: 400 }); }
  const id = String(body.id || "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return Response.json({ error: "ID iklan tidak valid." }, { status: 400 });
  if (body.action === "approve") {
    const raw = await env.ADS_KV.get("submission:" + id);
    if (!raw) return Response.json({ error: "Pengajuan tidak ditemukan." }, { status: 404 });
    const submission = JSON.parse(raw);
    const startDate = String(body.startDate || "");
    const endDate = String(body.endDate || "");
    const placement = String(body.placement || "home");
    if (!validDate(startDate) || !validDate(endDate) || Date.parse(endDate + "T00:00:00+07:00") < Date.parse(startDate + "T00:00:00+07:00")) return Response.json({ error: "Tanggal penayangan tidak valid." }, { status: 400 });
    if (!["home", "articles", "both"].includes(placement)) return Response.json({ error: "Posisi iklan tidak valid." }, { status: 400 });
    const ad = { ...submission, status: "approved", startDate, endDate, placement, createdAt: new Date().toISOString() };
    await env.ADS_KV.put("ad:" + id, JSON.stringify(ad));
    submission.status = "approved";
    submission.reviewedAt = new Date().toISOString();
    await env.ADS_KV.put("submission:" + id, JSON.stringify(submission));
    return Response.json({ ok: true });
  }
  if (body.action === "reject") {
    const raw = await env.ADS_KV.get("submission:" + id);
    if (!raw) return Response.json({ error: "Pengajuan tidak ditemukan." }, { status: 404 });
    const item = JSON.parse(raw); item.status = "rejected"; item.reviewedAt = new Date().toISOString();
    await env.ADS_KV.put("submission:" + id, JSON.stringify(item));
    return Response.json({ ok: true });
  }
  if (body.action === "update") {
    const raw = await env.ADS_KV.get("ad:" + id);
    if (!raw) return Response.json({ error: "Iklan tidak ditemukan." }, { status: 404 });
    const ad = JSON.parse(raw);
    const startDate = String(body.startDate || "");
    const endDate = String(body.endDate || "");
    const placement = String(body.placement || "");
    const status = String(body.status || ad.status);
    if (!validDate(startDate) || !validDate(endDate) || Date.parse(endDate + "T00:00:00+07:00") < Date.parse(startDate + "T00:00:00+07:00")) return Response.json({ error: "Tanggal penayangan tidak valid." }, { status: 400 });
    if (!["home", "articles", "both"].includes(placement)) return Response.json({ error: "Posisi iklan tidak valid." }, { status: 400 });
    if (!["approved", "inactive"].includes(status)) return Response.json({ error: "Status iklan tidak valid." }, { status: 400 });
    ad.startDate = startDate; ad.endDate = endDate; ad.placement = placement; ad.status = status; ad.updatedAt = new Date().toISOString();
    await env.ADS_KV.put("ad:" + id, JSON.stringify(ad));
    return Response.json({ ok: true });
  }
  if (body.action === "deactivate") {
    const raw = await env.ADS_KV.get("ad:" + id);
    if (!raw) return Response.json({ error: "Iklan tidak ditemukan." }, { status: 404 });
    const ad = JSON.parse(raw); ad.status = "inactive"; ad.updatedAt = new Date().toISOString();
    await env.ADS_KV.put("ad:" + id, JSON.stringify(ad));
    return Response.json({ ok: true });
  }
  return Response.json({ error: "Aksi tidak dikenal." }, { status: 400 });
}
