export async function onRequestGet({ request, env }) {
  const id = new URL(request.url).searchParams.get("id") || "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response("Not found", { status: 404 });
  const [encoded, recordRaw] = await Promise.all([env.ADS_KV.get("image:" + id), env.ADS_KV.get("ad:" + id)]);
  if (!encoded || !recordRaw) return new Response("Not found", { status: 404 });
  let record;
  try { record = JSON.parse(recordRaw); } catch { return new Response("Not found", { status: 404 }); }
  if (record.status !== "approved") return new Response("Not found", { status: 404 });
  const binary = atob(encoded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Response(bytes, { headers: { "Content-Type": record.imageType || "image/jpeg", "Cache-Control": "public, max-age=300", "X-Content-Type-Options": "nosniff" } });
}
