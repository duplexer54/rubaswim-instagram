# rubaswim-instagram

rubaswim.com "Bizden Haberler" sayfası için @rubaswim Instagram akışı.
GitHub Actions 3 saatte bir gönderileri çeker ve GitHub Pages'te `akis.json` olarak yayınlar.
Bu depoda yalnız kod durur; gönderi resimleri depoya kaydedilmez, anahtarlar GitHub Secrets'tadır.

| Sır | Ne | Zorunlu |
|---|---|---|
| `IG_TOKEN` | Instagram API uzun ömürlü erişim anahtarı | Evet |
| `GH_SECRETS_TOKEN` | Yalnız bu depoda "Secrets: Read and write" yetkili fine-grained token | Anahtarın kendiliğinden yenilenmesi için |

## Kullanılan anahtar türü
Meta uygulaması "birleşik giriş" kullandığı için anahtar Facebook türündedir (EAA…). Otomatik yenilenmez ve `GH_SECRETS_TOKEN` gerekmez. Süresi dolarsa görev hata verir (site son yayınlanan gönderileri göstermeye devam eder): Meta uygulaması "Ruba Swim Auto Publish" > Instagram API > Generate token ile yenisi üretilip `IG_TOKEN` güncellenir.
