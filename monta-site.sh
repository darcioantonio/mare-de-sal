#!/bin/sh
# Junta a página e o jogo na pasta "publico", que a Vercel coloca no ar.
set -e
cd "$(dirname "$0")"
rm -rf publico
cp -r site publico
cp -r jogo publico/jogar
echo "publico: $(find publico -type f | wc -l) arquivos, $(du -sh publico | cut -f1)"
