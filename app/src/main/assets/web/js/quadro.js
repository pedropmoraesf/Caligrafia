// Quadro de caligrafia: pauta de 4 linhas, letras pontilhadas para cobrir, entrada só da S Pen,
// traços guardados em "unidades da linha" (independem do tamanho da tela).
import { CANETAS, criarTraco, desenharTraco, larguraPonto, incremental } from './tinta.js';
import { foraDaPauta } from './avaliacao.js';

export const FONTES = {
  cursiva: '"Dancing Script", cursive',
  bastao: '"Andika", "Comic Neue", Roboto, sans-serif',
};
const razaoX = {};   // altura-x / tamanho da fonte, medida uma vez por fonte

function alturaX(fam) {
  if (razaoX[fam]) return razaoX[fam];
  const c = document.createElement('canvas').getContext('2d');
  c.font = `200px ${fam}`;
  const m = c.measureText('xuvwz');
  const r = (m.actualBoundingBoxAscent || 90) / 200;
  razaoX[fam] = r > 0.2 && r < 0.8 ? r : 0.45;
  return razaoX[fam];
}

export class Quadro {
  constructor(el, ev = {}) {
    this.el = el; this.ev = ev;
    el.classList.add('quadro');
    this.cG = document.createElement('canvas'); this.cT = document.createElement('canvas'); this.cV = document.createElement('canvas');
    for (const c of [this.cG, this.cT, this.cV]) el.append(c);
    this.gG = this.cG.getContext('2d'); this.gT = this.cT.getContext('2d');
    this.gV = this.cV.getContext('2d', { desynchronized: true }) || this.cV.getContext('2d');
    this.selos = document.createElement('div'); this.selos.className = 'selos'; el.append(this.selos);
    this.linhas = [];
    this.cfg = { modo: 'livre', u: 30, estilo: 'cursiva', textos: [], caneta: 'tinteiro', cor: '#1d3a8a', tam: 1, aceitarDedo: false };
    this.ativa = -1;
    this.vivo = null;
    this.historico = [];
    this.ro = new ResizeObserver(() => this.redimensionar());
    this.ro.observe(el);
    this.ligar();
  }

  destruir() { this.ro.disconnect(); this.el.innerHTML = ''; }

  configurar(cfg) {
    Object.assign(this.cfg, cfg);
    this.historico = [];
    this.montar(true);
  }

  redimensionar() {
    const r = this.el.getBoundingClientRect();
    if (r.width < 10 || r.height < 10) return;
    if (this.W === r.width && this.H === r.height) return;
    this.montar(false);
  }

  // calcula a geometria das linhas (preserva os traços já escritos)
  montar(zerar) {
    const r = this.el.getBoundingClientRect();
    this.W = r.width; this.H = r.height;
    this.dpr = Math.min(3, devicePixelRatio || 1);
    for (const c of [this.cG, this.cT, this.cV]) {
      c.width = Math.round(this.W * this.dpr); c.height = Math.round(this.H * this.dpr);
      c.style.width = this.W + 'px'; c.style.height = this.H + 'px';
    }
    const cfg = this.cfg;
    let u = cfg.u;
    const legenda = cfg.modo === 'copiar' ? 0.95 : 0;
    const passo = () => u * (3 + 1.25 + legenda);
    while (u > 14 && this.H / passo() < (cfg.minLinhas || 3)) u -= 1;
    this.u = u;
    const m = Math.max(14, u * 0.7);
    const n = Math.max(1, Math.floor((this.H - u * 0.6) / passo()));
    const velhas = zerar ? [] : this.linhas;
    this.linhas = [];
    for (let i = 0; i < n; i++) {
      const base = u * (0.5 + legenda + 2) + i * passo() + u * 0.25;
      const v = velhas[i];
      this.linhas.push({ base, x0: m, x1: this.W - m, tracos: v ? v.tracos : [], texto: cfg.textos[i] ?? null, nota: v ? v.nota : null, bloqueada: v ? v.bloqueada : false, mascara: null });
    }
    this.fam = FONTES[cfg.estilo] || FONTES.cursiva;
    this.tamFonte = u / alturaX(this.fam);
    this.desenharGuias();
    this.desenharTinta();
    this.posicionarSelos();
  }

  // largura do texto modelo em u (para a avaliação de cópia)
  larguraTexto(txt) {
    const g = this.gG;
    g.save(); g.font = `${this.tamFonte}px ${this.fam}`;
    const w = g.measureText(txt).width / this.u;
    g.restore();
    return w;
  }

  // quantas letras cabem numa linha: divide o texto em pedaços (para cópia/cobrir)
  quebrar(txt, folga = 1) {
    const g = this.gG;
    g.save(); g.font = `${this.tamFonte}px ${this.fam}`;
    const larg = (this.W - 2 * Math.max(14, this.u * 0.7)) / folga;
    const out = [];
    let linha = '';
    for (const p of txt.split(/\s+/)) {
      const t = linha ? linha + ' ' + p : p;
      if (g.measureText(t).width > larg && linha) { out.push(linha); linha = p; } else linha = t;
    }
    if (linha) out.push(linha);
    g.restore();
    return out;
  }

  desenharGuias() {
    const g = this.gG, u = this.u, d = this.dpr;
    g.setTransform(d, 0, 0, d, 0, 0);
    g.clearRect(0, 0, this.W, this.H);
    this.linhas.forEach((L, i) => {
      const ativa = i === this.ativa;
      if (ativa) { g.fillStyle = 'rgba(255, 214, 102, .13)'; g.fillRect(0, L.base - 2.45 * u, this.W, 3.9 * u); }
      if (L.bloqueada) { g.fillStyle = 'rgba(120, 200, 140, .07)'; g.fillRect(0, L.base - 2.45 * u, this.W, 3.9 * u); }
      const l = (y, cor, larg, tracejado) => {
        g.beginPath(); g.strokeStyle = cor; g.lineWidth = larg; g.setLineDash(tracejado ? [7, 6] : []);
        g.moveTo(L.x0 - u * 0.4, y); g.lineTo(L.x1 + u * 0.4, y); g.stroke();
      };
      l(L.base - 2 * u, '#9fb4d3', 1.1);
      l(L.base - u, '#c3cfe2', 1, true);
      l(L.base, '#5b7fb8', 1.9);
      l(L.base + u, '#c9d4e6', 1);
      g.setLineDash([]);
      // margem
      g.strokeStyle = 'rgba(232, 120, 120, .55)'; g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(L.x0 - u * 0.25, L.base - 2.2 * u); g.lineTo(L.x0 - u * 0.25, L.base + 1.2 * u); g.stroke();
      if (L.texto && this.cfg.modo === 'cobrir') this.desenharPontilhado(L);
      if (L.texto && this.cfg.modo === 'copiar') {
        g.fillStyle = '#8a94a6'; g.font = `italic ${Math.max(12, u * 0.5)}px Roboto, sans-serif`;
        g.fillText(L.texto, L.x0, L.base - 2.25 * u);
      }
    });
  }

  desenharPontilhado(L) {
    const u = this.u, d = this.dpr;
    const pad = u * 0.8;   // folga à esquerda para floreios (ex.: o "j" cursivo)
    const w = Math.ceil((L.x1 - L.x0 + u + pad) * d), h = Math.ceil(4.4 * u * d);
    const oc = document.createElement('canvas'); oc.width = w; oc.height = h;
    const o = oc.getContext('2d');
    o.scale(d, d);
    o.font = `${this.tamFonte}px ${this.fam}`;
    o.fillStyle = '#000';
    o.fillText(L.texto, pad, 2.6 * u);
    // pontinhos: só onde há letra
    const pc = document.createElement('canvas'); pc.width = pc.height = Math.max(4, Math.round(u * 0.16 * d));
    const pg = pc.getContext('2d'); pg.fillStyle = '#000';
    pg.beginPath(); pg.arc(pc.width / 2, pc.height / 2, pc.width * 0.32, 0, 7); pg.fill();
    o.setTransform(1, 0, 0, 1, 0, 0);
    o.globalCompositeOperation = 'destination-in';
    o.fillStyle = o.createPattern(pc, 'repeat');
    o.fillRect(0, 0, w, h);
    const g = this.gG;
    g.save();
    g.globalAlpha = 0.13; g.fillStyle = '#3a5a9a'; g.font = `${this.tamFonte}px ${this.fam}`;
    g.fillText(L.texto, L.x0, L.base);
    g.globalAlpha = 0.85;
    g.filter = 'none';
    // pinta os pontos em azul-acinzentado
    const tc = document.createElement('canvas'); tc.width = w; tc.height = h;
    const tg = tc.getContext('2d'); tg.drawImage(oc, 0, 0); tg.globalCompositeOperation = 'source-in'; tg.fillStyle = '#7d8fb3'; tg.fillRect(0, 0, w, h);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(tc, Math.round((L.x0 - pad) * d), Math.round((L.base - 2.6 * u) * d));
    g.restore();
  }

  // máscara da linha (para cobrir): letra e letra dilatada, em unidades da linha × escala
  mascara(i) {
    const L = this.linhas[i];
    if (!L.texto) return null;
    if (L.mascara && L.mascara.u === this.u) return L.mascara;
    const esc = 10, u = this.u;
    const xp = 0.8;   // folga à esquerda, em unidades
    const larg = Math.ceil(((L.x1 - L.x0) / u + 1 + xp) * esc), alt = Math.ceil(4.4 * esc);
    const y0 = -2.8;
    const cv = document.createElement('canvas'); cv.width = larg; cv.height = alt;
    const g = cv.getContext('2d', { willReadFrequently: true });
    const tf = this.tamFonte / u * esc;
    g.font = `${tf}px ${this.fam}`;
    g.fillStyle = '#000';
    g.fillText(L.texto, xp * esc, -y0 * esc);
    const letra = new Uint8Array(larg * alt);
    let d = g.getImageData(0, 0, larg, alt).data;
    for (let k = 0; k < letra.length; k++) letra[k] = d[k * 4 + 3] > 110 ? 1 : 0;
    g.lineJoin = 'round'; g.lineWidth = 0.42 * esc; g.strokeStyle = '#000';
    g.strokeText(L.texto, xp * esc, -y0 * esc);
    d = g.getImageData(0, 0, larg, alt).data;
    const tol = new Uint8Array(larg * alt);
    for (let k = 0; k < tol.length; k++) tol[k] = d[k * 4 + 3] > 40 ? 1 : 0;
    L.mascara = { u, larg, alt, escala: esc, letra, tol, x0: -xp, y0, raioCob: 0.22 * esc };
    return L.mascara;
  }

  dentroDaMascara(i, x, y) {
    const m = this.mascara(i);
    if (!m) return true;
    const px = Math.round((x - m.x0) * m.escala), py = Math.round((y - m.y0) * m.escala);
    if (px < 0 || py < 0 || px >= m.larg || py >= m.alt) return false;
    return !!m.tol[py * m.larg + px];
  }

  // ---------------------------------------------------------- tinta
  paraTela(L, t) {
    const u = this.u, p = t.p, pts = [];
    for (let k = 0; k < p.length; k += 3) pts.push(L.x0 + p[k] * u, L.base + p[k + 1] * u, p[k + 2], t.dt ? t.dt[k / 3] : k * 4);
    const esc = u / 30;
    return criarTraco(this.cfg.caneta, t.ruim ? '#d23b3b' : this.cfg.cor, this.cfg.tam * esc, pts);
  }

  desenharTinta() {
    const g = this.gT, d = this.dpr;
    g.setTransform(d, 0, 0, d, 0, 0);
    g.clearRect(0, 0, this.W, this.H);
    for (const L of this.linhas) for (const t of L.tracos) desenharTraco(g, this.paraTela(L, t));
  }

  desenharVivo() {
    const g = this.gV, d = this.dpr;
    g.setTransform(d, 0, 0, d, 0, 0);
    g.clearRect(0, 0, this.W, this.H);
    if (this.vivo) { this.vivo.feito = 0; this.vivo.corFeita = null; }
    if (!this.vivo || this.vivo.pts.length < 4) return;
    const v = this.vivo;
    const t = criarTraco(this.cfg.caneta, v.ruim ? '#d23b3b' : this.cfg.cor, this.cfg.tam * this.u / 30, v.pts);
    desenharTraco(g, t);
    v.feito = v.pts.length / 4; v.corFeita = v.ruim ? '#d23b3b' : this.cfg.cor;
  }

  // traço ao vivo aos pedaços: só os segmentos novos (sem apagar e redesenhar o traço inteiro a cada
  // ponto, que é o que mais atrasa); tintas translúcidas e a troca para vermelho redesenham inteiro
  desenharVivoPedaco() {
    const v = this.vivo;
    if (!v) return;
    const cor = v.ruim ? '#d23b3b' : this.cfg.cor;
    if (!incremental(this.cfg.caneta) || (v.corFeita && v.corFeita !== cor)) { this.desenharVivo(); return; }
    const p = v.pts, n = p.length / 4;
    if (n < 1) return;
    const g = this.gV, d = this.dpr, t = { tipo: this.cfg.caneta, tam: this.cfg.tam * this.u / 30 };
    g.setTransform(d, 0, 0, d, 0, 0);
    g.fillStyle = cor;
    let i0 = v.feito || 0;
    if (i0 === 0) { g.beginPath(); g.arc(p[0], p[1], larguraPonto(t, p, 0) / 2, 0, Math.PI * 2); g.fill(); i0 = 1; }
    for (let i = i0; i < n; i++) {
      const ax = p[i * 4 - 4], ay = p[i * 4 - 3], bx = p[i * 4], by = p[i * 4 + 1];
      const ra = larguraPonto(t, p, i - 1) / 2, rb = larguraPonto(t, p, i) / 2;
      let dx = bx - ax, dy = by - ay; const dd = Math.hypot(dx, dy) || 1; dx /= dd; dy /= dd;
      const nx = -dy, ny = dx;
      g.beginPath();
      g.moveTo(ax + nx * ra, ay + ny * ra); g.lineTo(bx + nx * rb, by + ny * rb);
      g.lineTo(bx - nx * rb, by - ny * rb); g.lineTo(ax - nx * ra, ay - ny * ra); g.closePath();
      g.moveTo(bx + rb, by); g.arc(bx, by, rb, 0, Math.PI * 2);
      g.fill();
    }
    v.feito = n; v.corFeita = cor;
  }

  linhaEm(y) {
    const u = this.u;
    return this.linhas.findIndex(L => y > L.base - 2.6 * u && y < L.base + 1.55 * u);
  }

  ligar() {
    const c = this.cV;
    c.addEventListener('pointerdown', e => this.baixar(e));
    c.addEventListener('pointermove', e => this.mover(e));
    // pointerrawupdate chega assim que a caneta manda o ponto (o pointermove espera o próximo quadro)
    if ('onpointerrawupdate' in window) c.addEventListener('pointerrawupdate', e => this.moverBruto(e));
    c.addEventListener('pointerup', e => this.subir(e));
    c.addEventListener('pointercancel', e => this.subir(e));
    c.addEventListener('contextmenu', e => e.preventDefault());
  }

  aceita(e) { return e.pointerType === 'pen' || (this.cfg.aceitarDedo && (e.pointerType === 'mouse' || e.pointerType === 'touch')); }

  pos(e) { const r = this.cV.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }

  baixar(e) {
    if (!this.aceita(e)) { if (e.pointerType === 'touch') this.ev.aoDedo && this.ev.aoDedo(); return; }
    const { x, y } = this.pos(e);
    const i = this.linhaEm(y);
    if (i < 0) return;
    const L = this.linhas[i];
    if (L.bloqueada) { this.ev.aoBloqueada && this.ev.aoBloqueada(i); return; }
    if (i !== this.ativa) {
      const ant = this.ativa;
      this.ativa = i;
      this.ev.aoIniciarLinha && this.ev.aoIniciarLinha(i, ant);
      if (this.linhas[i].bloqueada) return;   // a avaliação da anterior pode ter mudado as linhas
      this.desenharGuias();
    }
    this.cV.setPointerCapture(e.pointerId);
    this.vivo = { i, pid: e.pointerId, pts: [], ruim: false, foraAvisado: false, t0: e.timeStamp, ts: Date.now() };
    this.addPonto(e);
    this.desenharVivo();
    this.desenharVivoPedaco();
  }

  addPonto(ev) {
    const v = this.vivo, L = this.linhas[v.i], u = this.u;
    const { x, y } = this.pos(ev);
    const n = v.pts.length;
    if (n >= 4 && Math.hypot(x - v.pts[n - 4], y - v.pts[n - 3]) < 0.6) return;
    const pr = ev.pointerType === 'pen' ? (ev.pressure || 0.5) : 0.5;
    v.pts.push(x, y, pr, Math.max(0, ev.timeStamp - v.t0));
    const lx = (x - L.x0) / u, ly = (y - L.base) / u;
    const ok = this.cfg.modo === 'cobrir' ? this.dentroDaMascara(v.i, lx, ly) && !foraDaPauta(ly) : !foraDaPauta(ly);
    if (!ok) {
      if (!v.foraAvisado) { v.foraAvisado = true; this.ev.aoFora && this.ev.aoFora(ev.clientX, ev.clientY, v.i); }
      v.ruim = v.ruim || foraDaPauta(ly);
      v.erros = (v.erros || 0) + 1;
    } else {
      v.foraAvisado = false;
      this.ev.aoPonto && this.ev.aoPonto(ev.clientX, ev.clientY, v.i);
    }
  }

  mover(e) {
    if (!this.vivo || e.pointerId !== this.vivo.pid) return;
    if (this.vivo.bruto) return;
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
    for (const ev of evs.length ? evs : [e]) this.addPonto(ev);
    this.desenharVivoPedaco();
  }

  moverBruto(e) {
    if (!this.vivo || e.pointerId !== this.vivo.pid) return;
    this.vivo.bruto = true;
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
    for (const ev of evs.length ? evs : [e]) this.addPonto(ev);
    this.desenharVivoPedaco();
  }

  subir(e) {
    if (!this.vivo || e.pointerId !== this.vivo.pid) return;
    const v = this.vivo; this.vivo = null;
    const L = this.linhas[v.i], u = this.u;
    if (v.pts.length >= 4) {
      // guarda o traço exatamente como foi escrito, com o tempo de cada ponto
      const s = v.pts, p = [], dt = [];
      for (let k = 0; k < s.length; k += 4) { p.push(+((s[k] - L.x0) / u).toFixed(3), +((s[k + 1] - L.base) / u).toFixed(3), +s[k + 2].toFixed(2)); dt.push(Math.round(s[k + 3])); }
      const t = { p, dt, ts: v.ts, ruim: v.ruim };
      L.tracos.push(t);
      this.historico.push(v.i);
      desenharTraco(this.gT, this.paraTela(L, t));
      this.ev.aoTraco && this.ev.aoTraco(v.i, t, v);
    }
    this.desenharVivo();
  }

  desfazer() {
    while (this.historico.length) {
      const i = this.historico.pop();
      const L = this.linhas[i];
      if (L && !L.bloqueada && L.tracos.length) { L.tracos.pop(); this.desenharTinta(); return true; }
    }
    return false;
  }

  limparLinha(i) {
    const L = this.linhas[i]; if (!L || L.bloqueada) return;
    L.tracos = []; L.nota = null;
    this.desenharTinta(); this.posicionarSelos();
  }

  limparTudo() {
    for (const L of this.linhas) { L.tracos = []; L.nota = null; L.bloqueada = false; }
    this.historico = [];
    this.ativa = -1;
    this.desenharGuias(); this.desenharTinta(); this.posicionarSelos();
  }

  marcar(i, nota, bloquear = true) {
    const L = this.linhas[i];
    L.nota = nota; L.bloqueada = bloquear;
    if (this.ativa === i) this.ativa = -1;
    this.desenharGuias();
    this.posicionarSelos(i);
  }

  posicionarSelos(novo = -1) {
    this.selos.innerHTML = '';
    this.linhas.forEach((L, i) => {
      if (L.nota == null) return;
      const est = L.nota >= 90 ? 3 : L.nota >= 75 ? 2 : L.nota >= 55 ? 1 : 0;
      const s = document.createElement('div');
      s.className = 'selo' + (i === novo ? ' novo' : '') + (est === 0 ? ' fraco' : '');
      s.innerHTML = `<span class="est">${'★'.repeat(est)}<i>${'★'.repeat(3 - est)}</i></span><b>${L.nota}</b>`;
      s.style.top = (L.base - 1.55 * this.u) + 'px';
      s.style.right = '6px';
      this.selos.append(s);
    });
  }

  // centro de uma linha na tela (para efeitos)
  centroLinha(i) {
    const L = this.linhas[i], r = this.el.getBoundingClientRect();
    return { x: r.left + (L.x0 + L.x1) / 2, y: r.top + L.base - this.u, xFim: r.left + L.x1 - 40 };
  }
}
