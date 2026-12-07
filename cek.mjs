// @rubaswim gönderilerini Instagram API'den çeker; resimleri kopyalar ve site/akis.json üretir.
// Erişim anahtarı yalnız IG_TOKEN ortam değişkeninden okunur ve hiçbir yere yazdırılmaz.
import { mkdir, writeFile } from 'node:fs/promises';

const API = 'https://graph.instagram.com';
const anahtar = process.env.IG_TOKEN;
if (!anahtar) throw new Error('IG_TOKEN tanımlı değil.');

async function al(yol, parametreler) {
  const adres = new URL(API + yol);
  for (const [k, v] of Object.entries({ ...parametreler, access_token: anahtar })) adres.searchParams.set(k, v);
  const cevap = await fetch(adres, { signal: AbortSignal.timeout(30000) });
  const veri = await cevap.json().catch(() => ({}));
  if (!cevap.ok) throw new Error(`Instagram ${yol}: ${cevap.status} ${veri.error?.message ?? ''}`);
  return veri;
}

const { data } = await al('/me/media', {
  fields: 'id,caption,media_type,media_product_type,media_url,thumbnail_url,permalink,timestamp',
  limit: '24',
});

await mkdir('site/medya', { recursive: true });
const posts = [];
for (const g of data) {
  const kaynak = g.media_type === 'VIDEO' ? g.thumbnail_url : g.media_url;
  if (!kaynak || !/^\d+$/.test(g.id)) continue;
  const cevap = await fetch(kaynak, { signal: AbortSignal.timeout(30000) });
  if (!cevap.ok) { console.log(`::warning::Resim alınamadı: ${g.permalink} (${cevap.status})`); continue; }
  await writeFile(`site/medya/${g.id}.jpg`, Buffer.from(await cevap.arrayBuffer()));
  posts.push({
    permalink: g.permalink,
    mediaType: g.media_type,
    isReel: g.media_product_type === 'REELS',
    caption: g.caption ?? '',
    timestamp: g.timestamp,
    sizes: { medium: { mediaUrl: `${process.env.SITE_URL}/medya/${g.id}.jpg` } },
  });
}
if (data.length && !posts.length) throw new Error('Hiçbir resim alınamadı; önceki yayın korunuyor.');

await writeFile('site/akis.json', JSON.stringify({ guncelleme: new Date().toISOString(), posts }));
console.log(`${posts.length} gönderi hazır.`);
