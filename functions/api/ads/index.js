function dateAtStart(value) { return Date.parse(value + "T00:00:00+07:00"); }
export async function onRequestGet({ env }) {
  if (!env.ADS_KV) return Response.json([], { headers: { "Cache-Control": "no-store" } });
  const now = Date.now();
  const listed = await env.ADS_KV.list({ prefix: "ad:" });
  const ads = [];
  for (const item of listed.keys) {
    const raw = await env.ADS_KV.get(item.name);
    if (!raw) continue;
    try {
      const ad = JSON.parse(raw);
      if (ad.status !== "approved" || !ad.startDate || !ad.endDate) continue;
      if (now < dateAtStart(ad.startDate) || now > dateAtStart(ad.endDate) + 86400000 - 1) continue;
      ads.push({ id: ad.id, business: ad.business, title: ad.title, description: ad.description, link: ad.link, placement: ad.placement, imageUrl: "/api/ads/image?id=" + encodeURIComponent(ad.id), format: ad.format });
    } catch {}
  }
  return Response.json(ads, { headers: { "Cache-Control": "no-store, max-age=0" } });
}
