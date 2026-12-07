#!/usr/bin/env bash
# 60 günlük Instagram anahtarının süresini uzatır. Yeni anahtar farklıysa GH_SECRETS_TOKEN ile IG_TOKEN sırrı güncellenir.
set -euo pipefail
if [[ "$IG_TOKEN" == EAA* ]]; then
  # Facebook türü anahtar bu yolla yenilenmez; yalnız son kullanma tarihi bildirilir.
  bilgi=$(curl -sS -G https://graph.facebook.com/debug_token \
    --data-urlencode "input_token=$IG_TOKEN" --data-urlencode "access_token=$IG_TOKEN")
  son=$(jq -r '.data.expires_at // empty' <<<"$bilgi")
  veri=$(jq -r '.data.data_access_expires_at // 0' <<<"$bilgi")
  tur=$(jq -r '.data.type // "bilinmiyor"' <<<"$bilgi")
  [ "$veri" != 0 ] && echo "Veri erişimi bitişi: $(date -u -d "@$veri" +%F)"
  if [ -z "$son" ]; then
    echo "::warning::Anahtarın süresi okunamadı: $(jq -r '.error.message // .data.error.message // "bilinmeyen hata"' <<<"$bilgi")"
  elif [ "$son" = 0 ]; then
    echo "::notice::Anahtar süresiz (tür: $tur)."
  else
    kalan=$(( (son - $(date +%s)) / 86400 ))
    echo "::notice::Anahtar bitişi: $(date -u -d "@$son" '+%F %H:%M') UTC (tür: $tur, kalan gün: $kalan)."
    if [ "$kalan" -lt 10 ]; then echo "::error::IG_TOKEN süresi dolmak üzere; yeni anahtar üretip sırrı güncelleyin."; exit 1; fi
  fi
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
