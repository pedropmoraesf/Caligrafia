// Efeitos de jogo: partículas (faíscas, estrelas, confete, fumaça), textos que sobem,
// anéis de pulso, tremor de tela e "estrelas voando" até o placar.
let cv, g, W = 0, H = 0, dpr = 1, rodando = false;
const parts = [];
const textos = [];
const aneis = [];

export function iniciar(canvas) {
  cv = canvas; g = cv.getContext('2d');
  const r = () => { dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; };
  addEventListener('resize', r); r();
}

const rnd = (a, b) => a + Math.random() * (b - a);
const CORES_FESTA = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93', '#ff924c', '#52d1dc', '#f15bb5'];

function laco() {
  if (rodando) return;
  rodando = true;
  let t0 = performance.now();
  const passo = (t) => {
    const dt = Math.min(0.05, (t - t0) / 1000); t0 = t;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    for (let i = aneis.length - 1; i >= 0; i--) {
      const a = aneis[i]; a.t += dt;
      const u = a.t / a.dur;
      if (u >= 1) { aneis.splice(i, 1); continue; }
      g.globalAlpha = (1 - u) * 0.9; g.strokeStyle = a.cor; g.lineWidth = a.larg * (1 - u) + 1;
      g.beginPath(); g.arc(a.x, a.y, a.r0 + (a.r1 - a.r0) * (1 - Math.pow(1 - u, 3)), 0, Math.PI * 2); g.stroke();
    }
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.vida -= dt;
      if (p.vida <= 0) { parts.splice(i, 1); if (p.aoChegar) p.aoChegar(); continue; }
      if (p.alvo) {
        // voa em curva até o alvo (ex.: placar)
        p.t = Math.min(1, p.t + dt / p.dur);
        const u = p.t * p.t * (3 - 2 * p.t);
        const cx = (p.x0 + p.alvo.x) / 2 + p.curva, cy = Math.min(p.y0, p.alvo.y) - 80;
        p.x = (1 - u) * (1 - u) * p.x0 + 2 * (1 - u) * u * cx + u * u * p.alvo.x;
        p.y = (1 - u) * (1 - u) * p.y0 + 2 * (1 - u) * u * cy + u * u * p.alvo.y;
        if (p.t >= 1) { p.vida = 0; }
      } else {
        p.vy += p.grav * dt; p.vx *= p.atrito; p.vy *= p.atrito;
        p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      }
      const a = Math.min(1, p.vida / p.fade);
      g.globalAlpha = a;
      g.save(); g.translate(p.x, p.y); g.rotate(p.rot);
      const s = p.tam * (p.cresce ? (1 + (1 - a) * 1.5) : 1);
      if (p.tipo === 'estrela') estrela(s, p.cor);
      else if (p.tipo === 'confete') { g.fillStyle = p.cor; g.fillRect(-s, -s * 0.45, 2 * s, s * 0.9); }
      else if (p.tipo === 'fumaca') { g.fillStyle = p.cor; g.globalAlpha = a * 0.35; g.beginPath(); g.arc(0, 0, s, 0, 7); g.fill(); }
      else { g.fillStyle = p.cor; g.beginPath(); g.arc(0, 0, s, 0, 7); g.fill(); if (p.brilho) { g.globalAlpha = a * 0.35; g.beginPath(); g.arc(0, 0, s * 2.4, 0, 7); g.fill(); } }
      g.restore();
    }
    for (let i = textos.length - 1; i >= 0; i--) {
      const t = textos[i]; t.t += dt;
      const u = t.t / t.dur;
      if (u >= 1) { textos.splice(i, 1); continue; }
      const pop = u < 0.15 ? 0.5 + u / 0.15 * 0.7 : u < 0.25 ? 1.2 - (u - 0.15) / 0.1 * 0.2 : 1;
      g.globalAlpha = u > 0.7 ? (1 - u) / 0.3 : 1;
      g.save(); g.translate(t.x, t.y - u * t.sobe); g.scale(pop, pop);
      g.font = `900 ${t.tam}px "Segoe UI", Roboto, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = Math.max(3, t.tam / 7); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineJoin = 'round';
      g.strokeText(t.txt, 0, 2);
      const gr = g.createLinearGradient(0, -t.tam / 2, 0, t.tam / 2);
      gr.addColorStop(0, t.cor2 || '#fff'); gr.addColorStop(1, t.cor);
      g.fillStyle = gr; g.fillText(t.txt, 0, 0);
      g.restore();
    }
    g.globalAlpha = 1;
    if (parts.length || textos.length || aneis.length) requestAnimationFrame(passo);
    else { rodando = false; g.clearRect(0, 0, W, H); }
  };
  requestAnimationFrame(passo);
}

function estrela(r, cor) {
  g.fillStyle = cor;
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
    g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  g.closePath(); g.fill();
}

export function explosao(x, y, o = {}) {
  const n = o.n ?? 26, cores = o.cores || [o.cor || '#ffd54f'];
  for (let i = 0; i < n; i++) {
    const a = rnd(0, Math.PI * 2), v = rnd(o.vmin ?? 80, o.vmax ?? 380);
    parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.subir ?? 60), grav: o.grav ?? 520, atrito: o.atrito ?? 0.985,
      vida: rnd(0.5, o.vida ?? 1.1), fade: 0.4, tam: rnd(o.tmin ?? 2, o.tmax ?? 5), cor: cores[i % cores.length], tipo: o.tipo || 'faisca',
      rot: rnd(0, 6), vr: rnd(-8, 8), brilho: o.brilho ?? true, cresce: o.tipo === 'fumaca' });
  }
  laco();
}

export function faisca(x, y, cor) {
  for (let i = 0; i < 3; i++) parts.push({ x, y, vx: rnd(-60, 60), vy: rnd(-90, -20), grav: 200, atrito: 0.97, vida: rnd(0.25, 0.5), fade: 0.25, tam: rnd(1.2, 2.6), cor, tipo: 'faisca', rot: 0, vr: 0, brilho: true });
  laco();
}

export function texto(x, y, txt, cor = '#ffca28', tam = 34, o = {}) {
  textos.push({ x, y, txt, cor, cor2: o.cor2, tam, t: 0, dur: o.dur ?? 1.3, sobe: o.sobe ?? 70 });
  laco();
}

export function anel(x, y, cor = '#ffd54f', r1 = 120) {
  aneis.push({ x, y, cor, r0: 6, r1, larg: 10, t: 0, dur: 0.7 });
  laco();
}

export function confete(qtd = 160) {
  for (let i = 0; i < qtd; i++) {
    const esquerda = i % 2 === 0;
    const ang = rnd(0.55, 1.25);               // ângulo acima da horizontal
    const v = rnd(500, 1050);
    parts.push({ x: esquerda ? -10 : W + 10, y: H * rnd(0.55, 0.9), vx: Math.cos(ang) * v * (esquerda ? 1 : -1), vy: -Math.sin(ang) * v,
      grav: 620, atrito: 0.99, vida: rnd(2.2, 3.6), fade: 0.8, tam: rnd(4, 8), cor: CORES_FESTA[i % CORES_FESTA.length], tipo: 'confete', rot: rnd(0, 6), vr: rnd(-12, 12) });
  }
  laco();
}

// estrelas que voam até um ponto (placar) e chamam aoChegar em cada uma
export function voarAte(x, y, alvo, qtd = 6, cor = '#ffd54f', aoChegar) {
  for (let i = 0; i < qtd; i++) {
    parts.push({ x, y, x0: x + rnd(-20, 20), y0: y + rnd(-10, 10), alvo, t: -i * 0.06, dur: rnd(0.55, 0.8), curva: rnd(-140, 140),
      vida: 3, fade: 0.2, tam: rnd(7, 11), cor, tipo: 'estrela', rot: 0, vr: 0, aoChegar });
  }
  laco();
}

export function tremer(el, forca = 8) {
  if (!el) return;
  el.animate([
    { transform: 'translate(0,0)' }, { transform: `translate(${-forca}px, ${forca / 2}px)` }, { transform: `translate(${forca}px, ${-forca / 2}px)` },
    { transform: `translate(${-forca / 2}px, ${-forca / 3}px)` }, { transform: `translate(${forca / 2}px, ${forca / 3}px)` }, { transform: 'translate(0,0)' },
  ], { duration: 320, easing: 'ease-out' });
}

export function pulsar(el, escala = 1.25) {
  if (!el) return;
  el.animate([{ transform: 'scale(1)' }, { transform: `scale(${escala})` }, { transform: 'scale(1)' }], { duration: 380, easing: 'cubic-bezier(.3,1.6,.5,1)' });
}

// contador que sobe animado
export function contar(el, de, ate, ms = 700, fmt = v => v.toLocaleString('pt-BR')) {
  const t0 = performance.now();
  const f = t => {
    const u = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - u, 3);
    el.textContent = fmt(Math.round(de + (ate - de) * e));
    if (u < 1) requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
}
