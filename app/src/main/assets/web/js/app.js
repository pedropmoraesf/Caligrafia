// Caligrafia — telas, exercícios (livre, cobrir, copiar) e o modo Desafio.
import { Quadro } from './quadro.js';
import * as C from './conteudo.js';
import * as P from './progresso.js';
import * as A from './avaliacao.js';
import * as FX from './efeitos.js';
import * as H from './hwr.js';
import { som, ligar as ligarSom } from './som.js';
import { $, el, aviso, folha, confirmar, fecharTopo, temCamada } from './ui.js';
import * as Nat from './nativo.js';

const telas = [];
let quadro = null;

// ------------------------------------------------------------------ navegação
function mostrar(conteudo, aoSair) {
  const t = el('section', { class: 'tela' }, conteudo);
  const box = $('#telas');
  const ant = telas[telas.length - 1];
  if (ant) ant.el.classList.add('atras');
  box.append(t);
  requestAnimationFrame(() => t.classList.add('vis'));
  telas.push({ el: t, aoSair });
  return t;
}
function voltarTela() {
  if (telas.length <= 1) return false;
  const t = telas.pop();
  t.aoSair && t.aoSair();
  t.el.classList.remove('vis');
  setTimeout(() => t.el.remove(), 260);
  const ant = telas[telas.length - 1];
  ant.el.classList.remove('atras');
  ant.aoVoltar && ant.aoVoltar();
  if (telas.length === 1) montarInicio(true);
  return true;
}

window.Aplicativo = {
  voltar() { if (temCamada()) { fecharTopo(); return true; } return voltarTela(); },
  pausar() { P.salvar(); },
};

const IC = {
  pena: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 4c-6 1-11 6-13 13l-3 3"/><path d="M14 4c3 0 6 3 6 6-4 0-7-3-6-6z"/><path d="M7 17c2-1 5-2 7-4"/></svg>',
  voltar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  desfazer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>',
  apagar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M8 20h12"/><path d="m4.5 14.5 8-8a2 2 0 0 1 2.8 0l3.2 3.2a2 2 0 0 1 0 2.8L12 19H8z"/></svg>',
  ok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10"/></svg>',
  config: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M8 5v14l11-7z"/></svg>',
};

// ------------------------------------------------------------------ início
let telaInicio = null;
async function iniciar() {
  FX.iniciar($('#fx'));
  ligarSom(P.cfg().som);
  Nat.barras('#f7f1e3', true);
  await C.carregarBiblia();
  H.preparar();
  telaInicio = mostrar(el('div'));
  montarInicio();
  setTimeout(() => $('#abertura').classList.add('sai'), 300);
  setTimeout(() => $('#abertura').remove(), 1000);
}

function montarInicio(animar) {
  const d = P.dados(), nv = P.nivel(), seq = P.sequencia();
  const vd = C.versiculoDoDia();
  const t = telaInicio;
  t.innerHTML = '';
  t.append(
    el('header', { class: 'topo-inicio' },
      el('div', { class: 'marca', html: IC.pena + '<b>Caligrafia</b>' }),
      el('div', { class: 'chama' + (seq ? ' acesa' : ''), title: 'Dias seguidos treinando' }, '🔥 ' + seq),
      el('button', { class: 'ic', html: IC.config, onclick: abrirConfig })),
    el('div', { class: 'nivel' },
      el('div', { class: 'nivel-n' }, String(nv.n)),
      el('div', { class: 'nivel-txt' }, el('b', {}, nv.titulo), el('div', { class: 'barra-xp' }, el('i', { style: { width: Math.round(nv.prog * 100) + '%' } })), el('small', {}, `${d.xp.toLocaleString('pt-BR')} XP · faltam ${nv.faltam} para o nível ${nv.n + 1}`))),
    el('button', { class: 'cartao desafio', onclick: () => jogar(d.fase) },
      el('div', { class: 'brilhos' }),
      el('div', {}, el('small', {}, 'DESAFIO'), el('h2', {}, `Fase ${d.fase}`), el('p', {}, d.recorde ? `Recorde: ${d.recorde.toLocaleString('pt-BR')} pontos` : 'Copie versículos, ganhe pontos e estrelas')),
      el('span', { class: 'play', html: IC.play })),
    el('div', { class: 'cartao dia' },
      el('small', {}, 'VERSÍCULO DO DIA'),
      el('p', { class: 'cursiva' }, vd.txt),
      el('cite', {}, vd.ref),
      el('div', { class: 'acoes' },
        el('button', { class: 'bt pri', onclick: () => copiar(vd, 2) }, 'Copiar'),
        el('button', { class: 'bt', onclick: () => cobrirTexto(vd.txt, vd.ref) }, 'Cobrir pontilhado'))),
    el('div', { class: 'grade' },
      quadrado('✍️', 'Treino livre', 'Pauta de caligrafia para escrever à vontade', livre),
      quadrado('〰️', 'Cobrir letras', 'Letras pontilhadas: vogais, alfabeto, sílabas', escolherConjunto),
      quadrado('📖', 'Copiar versículos', 'Escolha um versículo e copie quantas vezes quiser', escolherVersiculo),
      quadrado('🏆', 'Progresso', `${d.linhas} linhas · ${d.estrelas} ★ · ${d.perfeitas} perfeitas`, abrirProgresso)),
    el('p', { class: 'rodape' }, 'Textos bíblicos: Bíblia Livre (BLIVRE), CC BY 4.0 Brasil.'));
  if (animar) [...t.children].forEach((c, i) => c.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: i * 45, easing: 'ease-out', fill: 'backwards' }));
}
function quadrado(emoji, titulo, desc, acao) {
  return el('button', { class: 'quadrado', onclick: acao }, el('span', { class: 'emo' }, emoji), el('b', {}, titulo), el('small', {}, desc));
}

// ------------------------------------------------------------------ escolhas
function escolherConjunto() {
  let f;
  const g = el('div', { class: 'lista-conj' });
  for (const c of C.CONJUNTOS) g.append(el('button', { class: 'item-conj', onclick: () => { f.fechar(); cobrirConjunto(c); } }, el('b', {}, c.nome), el('span', { class: 'cursiva' }, c.linhas[0])));
  f = folha('Cobrir letras', g);
}

function escolherVersiculo() {
  let f;
  const corpo = el('div', { class: 'escolha-vers' });
  const vd = C.versiculoDoDia();
  const rep = el('select', {}, ...[1, 2, 3, 4, 5].map(n => el('option', { value: n }, n + (n > 1 ? ' vezes' : ' vez'))));
  rep.value = '2';
  const ir = v => { f.fechar(); copiar(v, +rep.value); };
  corpo.append(
    el('label', { class: 'linha-rep' }, 'Copiar cada versículo', rep),
    el('button', { class: 'vers destaque', onclick: () => ir(vd) }, el('small', {}, 'Versículo do dia · ' + vd.ref), el('span', {}, vd.txt)),
    el('button', { class: 'bt largo', onclick: () => { const b = C.bancoJogo(); ir(b[Math.floor(Math.random() * Math.min(b.length, 600))]); } }, '🎲 Um versículo surpresa'),
    el('button', { class: 'bt largo', onclick: () => { f.fechar(); navegarBiblia(v => copiar(v, +rep.value)); } }, '📚 Escolher na Bíblia'),
    el('h4', {}, 'Mais conhecidos'));
  for (const v of C.destaques().slice(0, 60)) corpo.append(el('button', { class: 'vers', onclick: () => ir(v) }, el('small', {}, v.ref), el('span', {}, v.txt)));
  f = folha('Copiar versículo', corpo);
}

function navegarBiblia(escolher) {
  let f;
  const corpo = el('div', { class: 'biblia' });
  const livros = () => {
    corpo.innerHTML = '';
    const g = el('div', { class: 'grade-livros' });
    for (const l of C.livros()) g.append(el('button', { onclick: () => caps(l) }, l.n));
    corpo.append(g);
  };
  const caps = l => {
    corpo.innerHTML = '';
    const g = el('div', { class: 'grade-caps' });
    for (let c = 1; c <= l.caps; c++) g.append(el('button', { onclick: () => verss(l, c) }, String(c)));
    corpo.append(el('button', { class: 'bt-voltar', onclick: livros }, '‹ Livros'), el('h4', {}, l.n), g);
  };
  const verss = (l, c) => {
    corpo.innerHTML = '';
    corpo.append(el('button', { class: 'bt-voltar', onclick: () => caps(l) }, '‹ ' + l.n), el('h4', {}, `${l.n} ${c}`));
    for (const v of C.capitulo(l.i, c)) corpo.append(el('button', { class: 'vers', onclick: () => { f.fechar(); escolher(v); } }, el('small', {}, v.ref.split(' ').pop()), el('span', {}, v.txt)));
  };
  livros();
  f = folha('Bíblia Livre', corpo);
}

// ------------------------------------------------------------------ exercícios
function cobrirConjunto(c) { exercicio({ modo: 'cobrir', titulo: 'Cobrir · ' + c.nome, linhas: c.linhas }); }
function cobrirTexto(txt, ref) { exercicio({ modo: 'cobrir', titulo: 'Cobrir · ' + ref, texto: txt, ref }); }
function copiar(v, rep) { exercicio({ modo: 'copiar', titulo: 'Copiar · ' + v.ref, texto: v.txt, ref: v.ref, repeticoes: rep }); }
function jogar(fase) {
  const banco = C.bancoJogo();
  const v = banco[(fase - 1) % banco.length];
  const modo = fase <= 2 || fase % 5 === 0 ? 'cobrir' : 'copiar';
  const rep = modo === 'cobrir' ? 1 : Math.min(3, 1 + Math.floor((fase - 1) / 7));
  const largo = innerWidth >= 700;
  const tam = fase < 6 ? (largo ? 'G' : 'M') : fase < 14 ? 'M' : (largo ? 'M' : 'P');
  exercicio({ modo, titulo: 'Fase ' + fase, texto: v.txt, ref: v.ref, repeticoes: rep, jogo: { fase, vidas: 3, pontos: 0, combo: 0 }, tamanho: tam });
}

function livre() {
  const cfg = P.cfg();
  const corpo = el('div', { class: 'exerc' });
  const area = el('div', { class: 'area-quadro' });
  corpo.append(barraTopo('Treino livre', [
    botaoIc(IC.desfazer, 'Desfazer', () => { quadro.desfazer(); salvarLivre(); }),
    botaoIc(IC.apagar, 'Limpar a página', async () => { if (await confirmar('Limpar a página?', '', 'Limpar', true)) { quadro.limparTudo(); salvarLivre(); } }),
  ]), area);
  mostrar(corpo, () => { salvarLivre(); quadro.destruir(); quadro = null; });
  quadro = window.__quadro = new Quadro(area, { aoTraco: () => { salvarLivre(); P.registrarDia(); }, aoDedo: avisoDedo });
  requestAnimationFrame(() => {
    quadro.configurar({ modo: 'livre', u: P.TAMANHOS[cfg.tamanho], estilo: cfg.estilo, caneta: cfg.caneta, cor: cfg.cor, aceitarDedo: cfg.dedo, textos: [] });
    const s = P.lerLivre();
    if (s && s.linhas) { s.linhas.forEach((ts, i) => { if (quadro.linhas[i]) quadro.linhas[i].tracos = ts; }); quadro.desenharTinta(); }
  });
  function salvarLivre() { if (quadro) P.salvarLivre({ linhas: quadro.linhas.map(L => L.tracos) }); }
}

let ultimoAvisoDedo = 0;
function avisoDedo() {
  if (performance.now() - ultimoAvisoDedo < 4000) return;
  ultimoAvisoDedo = performance.now();
  aviso('✍️ Use a S Pen para escrever (os dedos não riscam aqui)', '', 2600);
}

function barraTopo(titulo, extras = [], hud = null) {
  return el('header', { class: 'barra' },
    el('button', { class: 'ic', html: IC.voltar, onclick: () => voltarTela() }),
    el('div', { class: 'titulo' }, titulo),
    hud, ...extras);
}
function botaoIc(svg, titulo, acao, classe = '') { return el('button', { class: 'ic ' + classe, title: titulo, html: svg, onclick: acao }); }

// Exercício com linhas-alvo: cobrir (pontilhado) ou copiar. Também é o motor do Desafio.
function exercicio(op) {
  const cfg = P.cfg();
  const jogo = op.jogo;
  const corpo = el('div', { class: 'exerc' + (jogo ? ' jogo' : '') });
  const area = el('div', { class: 'area-quadro' });
  const modelo = op.modo === 'copiar' ? el('div', { class: 'modelo' }, el('p', { class: 'cursiva' }, op.texto), el('cite', {}, op.ref), el('span', { class: 'rep' })) : null;
  let hud = null, elPontos, elCombo, elVidas, elProg;
  if (jogo) {
    elPontos = el('b', { class: 'pontos' }, '0');
    elCombo = el('span', { class: 'combo' }, '');
    elVidas = el('span', { class: 'vidas' }, '❤️❤️❤️');
    elProg = el('div', { class: 'prog' });
    hud = el('div', { class: 'hud' }, elVidas, el('div', { class: 'placar' }, elPontos, elCombo));
  }
  const btAvaliar = el('button', { class: 'bt-avaliar', html: IC.ok + '<span>Avaliar</span>', hidden: true });
  corpo.append(...[barraTopo(op.titulo, [
    botaoIc(IC.desfazer, 'Desfazer', () => quadro.desfazer()),
    botaoIc(IC.apagar, 'Apagar a linha', () => { if (quadro.ativa >= 0) quadro.limparLinha(quadro.ativa); }),
  ], hud), jogo ? elProg : null, modelo, area, btAvaliar].filter(Boolean));

  let alvos = [];            // texto de cada linha (todas as páginas)
  let pagina = 0, porPagina = 1, notas = [], terminou = false, tAuto = 0, ultimoFora = 0, ultimaFaisca = 0;
  const repeticoes = op.repeticoes || 1;
  let pedacos = 1;

  mostrar(corpo, () => { clearTimeout(tAuto); quadro && quadro.destruir(); quadro = null; });
  quadro = window.__quadro = new Quadro(area, {
    aoDedo: avisoDedo,
    aoIniciarLinha: (i, ant) => { if (ant >= 0) avaliar(ant); mostrarRepeticao(i); },
    aoTraco: (i) => { clearTimeout(tAuto); posicionarAvaliar(i); tAuto = setTimeout(() => autoAvaliar(i), 2600); },
    aoFora: (x, y) => {
      const agora = performance.now();
      if (agora - ultimoFora < 380) return;
      ultimoFora = agora;
      FX.explosao(x, y, { cores: ['#ff5252', '#ff8a80', '#d50000'], n: 12, vmax: 220, tmax: 3.5, grav: 300 });
      som.fora(); Nat.vibrar('');
      if (jogo) {
        if (jogo.combo) { FX.texto(x, y - 24, 'Combo perdido', '#ff6b6b', 20, { dur: 0.9, sobe: 40 }); }
        jogo.combo = 0; atualizarHud();
        FX.tremer(area, 4);
      } else FX.texto(x, y - 20, 'Fora da linha', '#ff6b6b', 18, { dur: 0.8, sobe: 30 });
    },
    aoPonto: (x, y) => {
      if (op.modo !== 'cobrir') return;
      const agora = performance.now();
      if (agora - ultimaFaisca > 70) { ultimaFaisca = agora; FX.faisca(x, y, jogo ? '#ffd54f' : '#9ecbff'); }
    },
    aoBloqueada: () => aviso('Esta linha já foi avaliada', '', 1400),
  });

  requestAnimationFrame(() => {
    quadro.configurar({ modo: op.modo, u: P.TAMANHOS[op.tamanho || cfg.tamanho], estilo: cfg.estilo, caneta: cfg.caneta, cor: cfg.cor, aceitarDedo: cfg.dedo, textos: [] });
    if (op.linhas) alvos = op.linhas.slice();
    else {
      const ps = quadro.quebrar(op.texto, op.modo === 'copiar' ? 1.3 : 1.02);
      pedacos = ps.length;
      for (let r = 0; r < repeticoes; r++) alvos.push(...ps);
    }
    porPagina = quadro.linhas.length;
    notas = new Array(alvos.length).fill(null);
    if (jogo) elProg.append(...alvos.map(() => el('i')));
    carregarPagina(0);
  });

  function carregarPagina(p) {
    pagina = p;
    const textos = alvos.slice(p * porPagina, (p + 1) * porPagina);
    quadro.configurar({ textos });
    quadro.linhas.forEach((L, i) => { if (!L.texto) { L.bloqueada = true; } });
    quadro.desenharGuias();
    mostrarRepeticao(0);
    if (p > 0) area.animate([{ transform: 'translateX(40px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'ease-out' });
  }

  function mostrarRepeticao(i) {
    if (!modelo) return;
    const idx = pagina * porPagina + Math.max(0, i);
    modelo.querySelector('.rep').textContent = repeticoes > 1 ? `Repetição ${Math.min(repeticoes, Math.floor(idx / pedacos) + 1)} de ${repeticoes}` : '';
  }

  function posicionarAvaliar(i) {
    const L = quadro.linhas[i];
    if (!L || L.bloqueada) { btAvaliar.hidden = true; return; }
    btAvaliar.hidden = false;
    const r = area.getBoundingClientRect(), rc = corpo.getBoundingClientRect();
    btAvaliar.style.top = (r.top - rc.top + L.base - quadro.u * 2.4) + 'px';
    btAvaliar.onclick = () => avaliar(i);
  }

  function autoAvaliar(i) {
    const L = quadro.linhas[i];
    if (!L || L.bloqueada || !L.tracos.length) return;
    // só avalia sozinho se já parece completo
    let x1 = -1e9;
    for (const t of L.tracos) for (let k = 0; k < t.p.length; k += 3) x1 = Math.max(x1, t.p[k]);
    const esperado = quadro.larguraTexto(L.texto);
    if (x1 > esperado * (op.modo === 'cobrir' ? 0.92 : 0.8)) avaliar(i);
  }

  async function avaliar(i) {
    const L = quadro.linhas[i];
    if (!L || L.bloqueada || L.nota != null || !L.texto) return;
    if (!L.tracos.length) return;
    clearTimeout(tAuto);
    btAvaliar.hidden = true;
    let r = op.modo === 'cobrir' ? A.avaliarCobrir(L.tracos, quadro.mascara(i)) : A.avaliarCopia(L.tracos, L.texto, quadro.larguraTexto(L.texto) * 1.15);
    if (r.vazia) return;
    quadro.marcar(i, r.nota);   // trava já (a leitura da letra é assíncrona)
    if (op.modo === 'copiar' && cfg.legibilidade && H.pronto()) {
      const lidos = await H.ler(L.tracos);
      if (lidos && lidos.length) {
        // vale a melhor das leituras possíveis: a letra de cada um é respeitada
        const s = Math.max(...lidos.map(t => A.similaridade(t, L.texto)));
        r.itens.legibilidade = s;
        r.nota = Math.round(r.nota * 0.85 + s * 0.15);
        quadro.marcar(i, r.nota);
      }
    }
    const idx = pagina * porPagina + i;
    notas[idx] = r.nota;
    P.registrarLinha(r.nota);
    festejar(i, r);
    if (quadro.linhas.every(L => !L.texto || L.nota != null)) {
      setTimeout(() => {
        if (terminou) return;
        if ((pagina + 1) * porPagina < alvos.length) carregarPagina(pagina + 1);
        else concluir();
      }, 1100);
    }
  }

  function festejar(i, r) {
    const c = quadro.centroLinha(i);
    const est = A.estrelas(r.nota);
    const cor = r.nota >= 90 ? '#ffd54f' : r.nota >= 75 ? '#69f0ae' : r.nota >= 55 ? '#80d8ff' : '#ff8a80';
    let ganho = r.nota;
    if (jogo) {
      if (r.nota >= 80) jogo.combo++; else jogo.combo = 0;
      ganho = Math.round(r.nota * (1 + Math.min(jogo.combo, 8) * 0.2));
      if (r.nota < 40) {
        jogo.vidas--;
        FX.tremer(document.body, 10); som.derrota(); Nat.vibrar('erro');
        FX.texto(c.x, c.y + 30, '−1 ❤️', '#ff5252', 30);
      }
      const antes = jogo.pontos;
      jogo.pontos += ganho;
      const alvo = elPontos.getBoundingClientRect();
      FX.voarAte(c.xFim, c.y, { x: alvo.left + alvo.width / 2, y: alvo.top + alvo.height / 2 }, Math.max(2, est * 3), cor, () => { som.tique(); FX.pulsar(elPontos, 1.12); });
      setTimeout(() => FX.contar(elPontos, antes, jogo.pontos, 600), 500);
      atualizarHud();
      const dots = elProg.children, k = pagina * porPagina + i;
      if (dots[k]) { dots[k].className = 'e' + est; FX.pulsar(dots[k], 1.6); }
    }
    FX.texto(c.x, c.y, `${A.rotulo(r.nota)} ${jogo ? '+' + ganho : r.nota}`, cor, r.nota >= 90 ? 40 : 32, { cor2: '#fff' });
    if (r.nota >= 90) { FX.anel(c.xFim, c.y, '#ffd54f', 160); FX.explosao(c.xFim, c.y, { n: 46, cores: ['#ffd54f', '#fff59d', '#ffab00', '#ffffff'], tipo: 'estrela', tmin: 4, tmax: 9, vmax: 460 }); som.perfeito(); Nat.vibrar('vitoria'); }
    else if (r.nota >= 55) { FX.explosao(c.xFim, c.y, { n: 18 + est * 8, cores: [cor, '#ffffff'], vmax: 320 }); som.acerto(jogo ? jogo.combo : est); Nat.vibrar('clique'); }
    else if (r.nota >= 40 || !jogo) { som.erro(); }
    if (jogo && jogo.combo >= 2) setTimeout(() => FX.texto(c.x, c.y - 52, `Combo ×${jogo.combo}!`, '#ff9100', 26, { cor2: '#ffe0b2', dur: 1.1 }), 260);
    if (r.dicas.length && r.nota < 85) dica(r.dicas[0]);
    if (jogo && jogo.vidas <= 0) setTimeout(() => perder(), 900);
  }

  function atualizarHud() {
    if (!jogo) return;
    elVidas.textContent = '❤️'.repeat(Math.max(0, jogo.vidas)) + '🖤'.repeat(Math.max(0, 3 - jogo.vidas));
    elCombo.textContent = jogo.combo >= 2 ? `×${(1 + Math.min(jogo.combo, 8) * 0.2).toFixed(1)}` : '';
    if (jogo.combo >= 2) FX.pulsar(elCombo, 1.4);
  }

  function dica(txt) {
    const d = el('div', { class: 'dica-flutuante' }, '💡 ' + txt);
    corpo.append(d);
    requestAnimationFrame(() => d.classList.add('vis'));
    setTimeout(() => { d.classList.remove('vis'); setTimeout(() => d.remove(), 400); }, 3800);
  }

  function concluir() {
    terminou = true;
    const validas = notas.filter(n => n != null);
    const media = validas.length ? Math.round(validas.reduce((a, b) => a + b, 0) / validas.length) : 0;
    const est = A.estrelas(media);
    const xp = Math.round(validas.reduce((a, b) => a + b, 0) / 4) + (jogo ? Math.round(jogo.pontos / 10) : 0);
    const subiu = P.ganharXp(xp);
    let recorde = false;
    if (jogo) recorde = P.concluirFase(jogo.fase, jogo.pontos, est);
    resumo({ titulo: jogo ? `Fase ${jogo.fase} completa!` : 'Exercício concluído!', media, est, xp, pontos: jogo?.pontos, recorde, subiu,
      proxima: jogo ? () => { voltarTela(); setTimeout(() => jogar(jogo.fase + 1), 300); } : null,
      repetir: () => { voltarTela(); setTimeout(() => exercicio(op.jogo ? { ...op, jogo: { fase: op.jogo.fase, vidas: 3, pontos: 0, combo: 0 } } : op), 300); } });
  }

  function perder() {
    if (terminou) return;
    terminou = true;
    som.derrota();
    let f;
    const corpo2 = el('div', { class: 'resumo derrota' },
      el('div', { class: 'grande' }, '💔'),
      el('h2', {}, 'Acabaram as vidas'),
      el('p', {}, 'Respire, segure a caneta com calma e tente de novo. Cada linha conta!'),
      el('div', { class: 'botoes' },
        el('button', { class: 'bt', onclick: () => { f.fechar(); voltarTela(); } }, 'Início'),
        el('button', { class: 'bt pri', onclick: () => { f.fechar(); voltarTela(); setTimeout(() => jogar(jogo.fase), 300); } }, 'Tentar de novo')));
    f = folha(null, corpo2);
  }
}

function resumo(o) {
  let f;
  const estrelasEl = el('div', { class: 'estrelas-grandes' }, ...[0, 1, 2].map(() => el('span', {}, '★')));
  const pts = el('b', { class: 'tally' }, '0');
  const corpo = el('div', { class: 'resumo' },
    el('h2', {}, o.titulo), estrelasEl,
    el('div', { class: 'numeros' },
      el('div', {}, el('small', {}, 'Média'), el('b', {}, String(o.media))),
      o.pontos != null ? el('div', {}, el('small', {}, 'Pontos'), pts) : null,
      el('div', {}, el('small', {}, 'XP'), el('b', {}, '+' + o.xp))),
    o.recorde ? el('div', { class: 'selo-recorde' }, '🏆 Novo recorde!') : null,
    o.subiu ? el('div', { class: 'selo-recorde nivel' }, `⬆️ Você subiu para o nível ${P.nivel().n}: ${P.nivel().titulo}`) : null,
    el('div', { class: 'botoes' },
      el('button', { class: 'bt', onclick: () => { f.fechar(); voltarTela(); } }, 'Início'),
      el('button', { class: 'bt', onclick: () => { f.fechar(); o.repetir(); } }, 'Repetir'),
      o.proxima ? el('button', { class: 'bt pri', onclick: () => { f.fechar(); o.proxima(); } }, 'Próxima fase ›') : null));
  f = folha(null, corpo);
  // animação: estrelas uma a uma, contagem dos pontos, confete
  [...estrelasEl.children].forEach((s, i) => {
    if (i < o.est) setTimeout(() => {
      s.classList.add('acesa'); som.estrela(i); Nat.vibrar('clique');
      const r = s.getBoundingClientRect();
      FX.explosao(r.left + r.width / 2, r.top + r.height / 2, { n: 30, cores: ['#ffd54f', '#fff59d', '#ffffff'], tipo: 'estrela', tmin: 3, tmax: 7 });
    }, 450 + i * 380);
  });
  if (o.pontos != null) setTimeout(() => FX.contar(pts, 0, o.pontos, 1100), 400);
  if (o.est >= 2 || o.recorde) setTimeout(() => { FX.confete(o.est === 3 ? 220 : 120); som.vitoria(); }, 450 + o.est * 380);
}

// ------------------------------------------------------------------ progresso e ajustes
function abrirProgresso() {
  const d = P.dados(), nv = P.nivel();
  const ultimos = [...Array(28)].map((_, i) => new Date(Date.now() - (27 - i) * 864e5).toISOString().slice(0, 10));
  const cal = el('div', { class: 'calendario' }, ...ultimos.map(dia => el('i', { class: d.dias.includes(dia) ? 'feito' : '', title: dia })));
  folha('Seu progresso', el('div', { class: 'progresso' },
    el('div', { class: 'numeros' },
      el('div', {}, el('small', {}, 'Nível'), el('b', {}, String(nv.n))),
      el('div', {}, el('small', {}, 'XP'), el('b', {}, d.xp.toLocaleString('pt-BR'))),
      el('div', {}, el('small', {}, 'Sequência'), el('b', {}, '🔥 ' + P.sequencia()))),
    el('div', { class: 'numeros' },
      el('div', {}, el('small', {}, 'Linhas'), el('b', {}, String(d.linhas))),
      el('div', {}, el('small', {}, 'Estrelas'), el('b', {}, '★ ' + d.estrelas)),
      el('div', {}, el('small', {}, 'Perfeitas'), el('b', {}, String(d.perfeitas)))),
    el('h4', {}, 'Últimas 4 semanas'), cal,
    el('h4', {}, 'Desafio'), el('p', {}, `Fase atual ${d.fase} · maior fase ${d.maiorFase} · recorde ${d.recorde.toLocaleString('pt-BR')} pontos`)));
}

function abrirConfig() {
  const c = P.cfg();
  const grupo = (rotulo, campo, ops) => {
    const g = el('div', { class: 'segmentos' });
    const pintar = () => [...g.children].forEach(b => b.classList.toggle('sel', b.dataset.v === String(c[campo])));
    for (const [v, txt] of ops) g.append(el('button', { 'data-v': v, onclick: () => { c[campo] = v; P.salvar(); pintar(); } }, txt));
    pintar();
    return el('div', { class: 'opcao col' }, el('b', {}, rotulo), g);
  };
  const chave = (rotulo, desc, campo, f) => {
    const i = el('input', { type: 'checkbox' }); i.checked = !!c[campo];
    i.onchange = () => { c[campo] = i.checked; P.salvar(); f && f(i.checked); };
    return el('label', { class: 'opcao' }, el('span', {}, el('b', {}, rotulo), el('small', {}, desc)), i);
  };
  const cores = el('div', { class: 'cores' });
  for (const cor of ['#1d3a8a', '#111111', '#1b5e20', '#4a148c', '#8b1a1a', '#5d4037']) cores.append(el('button', { class: 'cor' + (c.cor === cor ? ' sel' : ''), style: { background: cor }, onclick: e => { c.cor = cor; P.salvar(); [...cores.children].forEach(b => b.classList.remove('sel')); e.currentTarget.classList.add('sel'); } }));
  folha('Ajustes', el('div', { class: 'config' },
    grupo('Estilo da letra', 'estilo', [['cursiva', 'Cursiva'], ['bastao', 'Bastão (de forma)']]),
    grupo('Tamanho da pauta', 'tamanho', [['P', 'Pequena'], ['M', 'Média'], ['G', 'Grande']]),
    grupo('Caneta', 'caneta', [['tinteiro', 'Tinteiro'], ['caneta', 'Esferográfica'], ['lapis', 'Lápis'], ['caligrafia', 'Pena chata']]),
    el('div', { class: 'opcao col' }, el('b', {}, 'Cor da tinta'), cores),
    chave('Sons', 'Efeitos sonoros de acerto, erro e vitória.', 'som', v => ligarSom(v)),
    chave('Conferir legibilidade', 'Lê a sua letra no próprio aparelho (precisa baixar o modelo uma vez).', 'legibilidade'),
    chave('Permitir o dedo', 'Para testar sem a S Pen. O app foi feito para a caneta.', 'dedo'),
    el('p', { class: 'credito' }, C.credito())));
}

iniciar();
