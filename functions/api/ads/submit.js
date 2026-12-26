const MAX_IMAGE_BYTES = 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function onRequestPost({ request, env }) {
  if (!env.ADS_KV) return Response.json({ error: "Layanan pengajuan iklan belum dikonfigurasi." }, { status: 503 });
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const rateKey = "rate:" + ip;
  const current = Number(await env.ADS_KV.get(rateKey) || "0");
  if (current >= 5) return Response.json({ error: "Terlalu banyak pengajuan dari jaringan ini. Silakan coba lagi nanti." }, { status: 429 });
  let body;
  try { body = await request.json(); } catch { return Response.json({ error: "Data pengajuan tidak valid." }, { status: 400 }); }
  if (String(body.website || "").trim()) return Response.json({ ok: true, message: "Pengajuan diterima." });
  const business = String(body.business || "").trim();
  const contact = String(body.contact || "").trim();
  const phone = String(body.phone || "").trim();
  const category = String(body.category || "").trim();
  const title = String(body.title || "").trim();
  const description = String(body.description || "").trim();
  const link = String(body.link || "").trim();
  const format = String(body.format || "").trim();
  const requestedDuration = String(body.requestedDuration || "30");
  const image = String(body.image || "");
  if (!business || !contact || !phone || !title || !description || !format || !image) {
    return Response.json({ error: "Mohon lengkapi semua kolom wajib dan unggah gambar iklan." }, { status: 400 });
  }
  if (business.length > 120 || contact.length > 100 || phone.length > 30 || category.length > 80 || title.length > 120 || description.length > 500 || link.length > 500) {
    return Response.json({ error: "Ada kolom yang melebihi batas karakter." }, { status: 400 });
  }
  if (link && !/^https:\/\//i.test(link)) return Response.json({ error: "Tautan tujuan harus menggunakan https://." }, { status: 400 });
  if (!["horizontal", "square"].includes(format)) return Response.json({ error: "Format iklan tidak valid." }, { status: 400 });
  if (!["7", "14", "30", "90", "custom"].includes(requestedDuration)) return Response.json({ error: "Pilihan durasi tidak valid." }, { status: 400 });
  const match = image.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match || !ALLOWED_TYPES.has(match[1])) return Response.json({ error: "Gunakan gambar JPG, PNG, atau WebP." }, { status: 400 });
  const bytes = Math.floor(match[2].length * 3 / 4);
  if (bytes > MAX_IMAGE_BYTES) return Response.json({ error: "Ukuran gambar maksimal 1 MB." }, { status: 400 });
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const record = { id, business, contact, phone, category, title, description, link, format, requestedDuration, imageType: match[1], status: "pending", submittedAt: now };
  await env.ADS_KV.put("image:" + id, match[2]);
  await env.ADS_KV.put("submission:" + id, JSON.stringify(record));
  await env.ADS_KV.put(rateKey, String(current + 1), { expirationTtl: 3600 });
  return Response.json({ ok: true, message: "Pengajuan iklan berhasil dikirim. Admin akan meninjaunya.", id }, { status: 201 });
}
