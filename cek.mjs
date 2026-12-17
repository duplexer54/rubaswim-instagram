// @rubaswim gönderilerini Instagram API'den çeker; resimleri kopyalar ve site/akis.json üretir.
// Erişim anahtarı yalnız IG_TOKEN ortam değişkeninden okunur ve hiçbir yere yazdırılmaz.
import { mkdir, writeFile } from 'node:fs/promises';

const anahtar = process.env.IG_TOKEN?.trim();
if (!anahtar) throw new Error('IG_TOKEN tanımlı değil.');

// "IG…" Instagram girişi anahtarı, "EAA…" Facebook girişi (birleşik giriş) anahtarıdır; adresleri farklıdır.
const facebook = anahtar.startsWith('EAA');
if (!facebook && !anahtar.startsWith('IG'))
  throw new Error(`IG_TOKEN erişim anahtarına benzemiyor (uzunluk ${anahtar.length}). Anahtarı yeniden kopyalayıp sırrı güncelleyin.`);
console.log(`Anahtar türü: ${facebook ? 'Facebook' : 'Instagram'}, uzunluk ${anahtar.length}`);
const API = facebook ? 'https://graph.facebook.com/v25.0' : 'https://graph.instagram.com';
const HESAP = facebook ? '17841462711297156' : 'me'; // @rubaswim Instagram hesap kimliği

async function al(yol, parametreler) {
  const adres = new URL(API + yol);
  for (const [k, v] of Object.entries({ ...parametreler, access_token: anahtar })) adres.searchParams.set(k, v);
  const cevap = await fetch(adres, { signal: AbortSignal.timeout(30000) });
  const veri = await cevap.json().catch(() => ({}));
  if (!cevap.ok) throw new Error(`Instagram ${yol}: ${cevap.status} ${veri.error?.message ?? ''}`);
  return veri;
}

// Instagram listeyi parça parça verebilir; 100 paylaşıma ya da listenin sonuna kadar devam edilir.
const data = [];
let sonraki;
do {
  const parca = await al(`/${HESAP}/media`, {
    fields: 'id,caption,media_type,media_product_type,media_url,thumbnail_url,permalink,timestamp',
    limit: '50',
    ...(sonraki && { after: sonraki }),
  });
  data.push(...parca.data);
  sonraki = parca.paging?.next ? parca.paging.cursors?.after : undefined;
  console.log(`${data.length} paylaşım listelendi${sonraki ? ', devamı var' : ', liste bitti'}.`);
} while (sonraki && data.length < 100);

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
