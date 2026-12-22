// Confere a página no ar. Uso: node testes/pagina.mjs https://mare-de-sal.vercel.app
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const base = process.argv[2].replace(/\/$/, '');
let ruim = 0;
const falha = t => { ruim++; console.log('FALHA', t); };
const lista = d => readdirSync(d).flatMap(n => { const p = join(d, n); return statSync(p).isDirectory() ? lista(p) : [p]; });
const hash = b => createHash('sha256').update(b).digest('hex');

// 1. cada arquivo do jogo e da página chega inteiro
const pares = [...lista('jogo').map(p => [p, p.replace(/^jogo\//, 'jogar/')]), ...lista('site').map(p => [p, p.replace(/^site\//, '')])];
let bytes = 0;
for (let i = 0; i < pares.length; i += 8) await Promise.all(pares.slice(i, i + 8).map(async ([p, u]) => {
  const r = await fetch(`${base}/${u}`), b = Buffer.from(await r.arrayBuffer());
  bytes += b.length;
  if (!r.ok || hash(b) !== hash(readFileSync(p))) falha(`${u} ${r.status}`);
}));
console.log(`${pares.length} arquivos conferidos, ${(bytes / 1048576).toFixed(1)} MB`);

// 2. o download entrega um programa de Windows
const html = readFileSync('site/index.html', 'utf8'), link = html.match(/https:\/\/github\.com\/[^"]+\.exe/)[0];
const exe = await fetch(link), corpo = Buffer.from(await exe.arrayBuffer());
if (!exe.ok || corpo.toString('latin1', 0, 2) !== 'MZ') falha(`download ${exe.status}`);
else console.log(`download ${(corpo.length / 1048576).toFixed(1)} MB, sha256 ${hash(corpo)}`);

// 3. o jogo abre e entra na partida no navegador
const nav = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pag = await nav.newPage({ viewport: { width: 960, height: 540 } }), erros = [];
pag.on('pageerror', e => erros.push(e.message));
pag.on('requestfailed', r => erros.push('não chegou ' + r.url()));
const t = Date.now();
await pag.goto(`${base}/jogar/?teste&n=minimo`);
await pag.waitForFunction(() => !document.querySelector('#menu').hidden, null, { timeout: 180000 });
console.log(`menu em ${((Date.now() - t) / 1000).toFixed(1)} s`);
await pag.evaluate(() => T.comecaPartida());
await pag.waitForTimeout(6000);
await pag.evaluate(() => T.pulaDoAviao());
await pag.waitForTimeout(9000);
const foto = await pag.screenshot({ type: 'jpeg', quality: 60 });
console.log(await pag.evaluate(() => `jogador ${T.J.eu.est}, ${T.J.vivos} vivos, erros ${window.erros.length}`));
if (erros.length) falha(erros.slice(0, 5).join(' | '));
const b = foto.toString('base64');
for (let k = 0; k < b.length; k += 4000) console.log('FOTO navegador ' + b.slice(k, k + 4000));
await nav.close();
process.exit(ruim ? 1 : 0);
