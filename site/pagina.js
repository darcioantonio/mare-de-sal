const $ = s => document.querySelector(s), todos = s => [...document.querySelectorAll(s)];

// vídeo da capa: respeita quem prefere menos movimento ou economia de dados
const filme = $('#filme'), pausa = $('#pausa');
const marca = () => {
  pausa.classList.toggle('parado', filme.paused);
  pausa.setAttribute('aria-label', filme.paused ? 'Tocar o vídeo' : 'Pausar o vídeo');
};
filme.addEventListener('play', marca);
filme.addEventListener('pause', marca);
let querVer = !matchMedia('(prefers-reduced-motion: reduce)').matches && !navigator.connection?.saveData;
pausa.onclick = () => { querVer = filme.paused; filme.paused ? filme.play() : filme.pause(); };
marca();
if (querVer) filme.play().catch(() => {});

// fora da tela o vídeo para, e a barra com o botão aparece
new IntersectionObserver(([e]) => {
  $('#barra').classList.toggle('on', !e.isIntersecting);
  if (!e.isIntersecting) filme.pause();
  else if (querVer) filme.play().catch(() => {});
}, { threshold: .08 }).observe($('.capa'));

// mapa: cada lugar mostra a foto e o que tem lá
const foto = $('#foto'), pqd = $('#pqd'), nome = $('#lnome'), texto = $('#ltexto');
const arquivo = l => `img/lugares/${l}.webp`;
let vez = 0;
for (const b of todos('.mapa button')) {
  const traz = () => { new Image().src = arquivo(b.dataset.l); };
  b.addEventListener('pointerenter', traz, { once: true });
  b.addEventListener('focus', traz, { once: true });
  b.onclick = async () => {
    todos('.mapa button').forEach(o => o.setAttribute('aria-pressed', o === b));
    pqd.style.left = b.style.left;
    pqd.style.top = b.style.top;
    const n = ++vez, i = new Image();
    i.src = arquivo(b.dataset.l);
    try { await i.decode(); } catch { /* mostra o texto mesmo sem a foto */ }
    if (n !== vez) return;
    foto.src = i.src;
    foto.alt = nome.textContent = b.textContent;
    texto.textContent = b.dataset.t;
  };
}

// quem não está no Windows vê primeiro o botão do navegador
const windows = /Windows/i.test(navigator.userAgentData?.platform || navigator.platform || '') || /Windows NT/.test(navigator.userAgent) || /^Win/.test(navigator.platform || '');
if (!windows) for (const a of todos('.acoes')) {
  const b = a.querySelector('[data-baixar]'), n = a.querySelector('[data-navegador]');
  b.classList.add('claro');
  n.classList.remove('claro');
  a.prepend(n);
}

// depois de clicar em baixar, mostra os próximos passos
for (const a of todos('[data-baixar]')) a.addEventListener('click', () => {
  $('#aviso').textContent = windows ? 'Baixando. Enquanto isso, veja o que fazer depois.' : 'Baixando. O arquivo só abre em computador com Windows.';
  setTimeout(() => $('#baixar').scrollIntoView(), 350);
});
