#!/usr/bin/env bash
# 60 günlük Instagram anahtarının süresini uzatır. Yeni anahtar farklıysa GH_SECRETS_TOKEN ile IG_TOKEN sırrı güncellenir.
set -euo pipefail
if [[ "$IG_TOKEN" == EAA* ]]; then
  echo "::warning::Facebook türü anahtar bu betikle yenilenmez; süresi Meta Access Token Debugger'dan kontrol edilmeli."
  exit 0
fi
cevap=$(curl -sS -G https://graph.instagram.com/refresh_access_token \
  -d grant_type=ig_refresh_token --data-urlencode "access_token=$IG_TOKEN")
yeni=$(jq -r '.access_token // empty' <<<"$cevap")
if [ -z "$yeni" ]; then
  # Anahtar 24 saatten yeniyse yenilenemez; bu beklenen bir durumdur.
  echo "::warning::Anahtar yenilenemedi: $(jq -r '.error.message // "bilinmeyen hata"' <<<"$cevap")"
  exit 0
fi
echo "::add-mask::$yeni"
echo "Anahtar yenilendi, kalan gün: $(( $(jq -r '.expires_in // 0' <<<"$cevap") / 86400 ))"
[ "$yeni" = "$IG_TOKEN" ] && exit 0
if [ -z "${GH_SECRETS_TOKEN:-}" ]; then
  echo "::error::Instagram yeni bir anahtar verdi ama GH_SECRETS_TOKEN yok; IG_TOKEN 60 gün içinde elle güncellenmeli."
  exit 1
fi
printf '%s' "$yeni" | GH_TOKEN="$GH_SECRETS_TOKEN" gh secret set IG_TOKEN --repo "$GITHUB_REPOSITORY"
echo "IG_TOKEN güncellendi."
