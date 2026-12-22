// Roteiro dos testes automáticos: entra numa partida, pula do avião e mede os quadros.
// Só funciona com o jogo aberto com ?teste, que deixa as peças dele em window.T.
(() => {
  const diz = t => window.chrome?.webview?.postMessage('info:' + t);
  const espera = ms => new Promise(r => setTimeout(r, ms));
  (async () => {
    diz(`tela ${innerWidth}x${innerHeight}, menu ${document.querySelector('#menu').hidden ? 'escondido' : 'aberto'}, sair ${document.querySelector('#bsair').hidden ? 'escondido' : 'aparece'}`);
    T.comecaPartida();
    await espera(1500);
    let n = 0;
    const t0 = performance.now(), conta = () => { n++; if (performance.now() - t0 < 6000) requestAnimationFrame(conta); };
    requestAnimationFrame(conta);
    await espera(6200);
    diz(`partida ${T.J.t.toFixed(1)} s, ${(n / 6).toFixed(1)} quadros por segundo, ${T.J.vivos} vivos`);
    T.pulaDoAviao();
    await espera(5000);
    const p = T.J.eu;
    const antes = `${innerWidth}x${innerHeight}`;
    window.chrome?.webview?.postMessage('tela');
    await espera(1200);
    diz(`tela cheia ${antes}, janela ${innerWidth}x${innerHeight}`);
    window.chrome?.webview?.postMessage('tela');
    await espera(800);
    diz(`jogador ${p.est}, altura ${(p.y - T.altura(p.x, p.z)).toFixed(0)} m, erros ${(window.erros || []).length} ${(window.erros || []).slice(0, 2).join(' | ')}`);
  })().catch(e => diz('roteiro quebrou: ' + e.message));
})();
