#!/bin/sh
# Junta a página e o jogo na pasta "publico", que a Vercel coloca no ar.
set -e
cd "$(dirname "$0")"
rm -rf publico
cp -r site publico
cp -r jogo publico/jogar
# número da versão no fim do endereço: o navegador de quem já jogou baixa vozes e fotos novas em vez de usar as guardadas
V=$(printf %.7s "${VERCEL_GIT_COMMIT_SHA:-local}")
sed -i "s/'som\/'+a+'.mp3'/'som\/'+a+'.mp3?v=$V'/" publico/jogar/js/som.js
sed -i "s/\.img}\.webp/.img}.webp?v=$V/g" publico/jogar/js/main.js
grep -q "mp3?v=$V" publico/jogar/js/som.js
echo "publico: $(find publico -type f | wc -l) arquivos, $(du -sh publico | cut -f1)"
