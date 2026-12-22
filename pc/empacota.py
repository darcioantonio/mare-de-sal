#!/usr/bin/env python3
"""Junta a pasta do jogo num arquivo só (jogo.pak), que vai embutido no .exe."""
import gzip, struct, sys
from pathlib import Path

raiz = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent / 'jogo')
saida = Path(sys.argv[2] if len(sys.argv) > 2 else Path(__file__).resolve().parent / 'jogo.pak')
TEXTO = {'.html', '.js', '.css', '.json', '.svg'}

itens = []
for a in sorted(p for p in raiz.rglob('*') if p.is_file()):
    d = a.read_bytes()
    gz = False
    if a.suffix in TEXTO:
        c = gzip.compress(d, 9, mtime=0)
        if len(c) < len(d) * .92:
            d, gz = c, True
    itens.append((a.relative_to(raiz).as_posix().encode(), gz, d))

cab = 12 + sum(2 + len(n) + 17 for n, _, _ in itens)
with saida.open('wb') as f:
    f.write(b'MARE1\0\0\0' + struct.pack('<I', len(itens)))
    pos = cab
    for n, gz, d in itens:
        f.write(struct.pack('<H', len(n)) + n + struct.pack('<BQQ', gz, pos, len(d)))
        pos += len(d)
    for _, _, d in itens:
        f.write(d)
print(f'{len(itens)} arquivos, {saida.stat().st_size / 1048576:.1f} MB em {saida.name}')
