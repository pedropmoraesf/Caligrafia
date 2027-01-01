// Traços: modelo, tipos de caneta (com pressão), contorno de largura variável, testes de toque.
// Coordenadas sempre locais da página (0..LARG x 0..ALT), em "unidades de papel".

export const CANETAS = {
  tinteiro:   { nome: 'Tinteiro',    base: 2.6, pressao: 0.75, bico: 0.3, alfa: 1 },
  caneta:     { nome: 'Esferográfica', base: 2.0, pressao: 0.25, alfa: 1 },
  lapis:      { nome: 'Lápis',       base: 1.8, pressao: 0.6, alfa: 0.8, textura: true },
  pincel:     { nome: 'Pincel',      base: 5.0, pressao: 1.0, afina: true, alfa: 1 },
  caligrafia: { nome: 'Caligrafia',  base: 4.4, pressao: 0.35, chato: Math.PI / 4, alfa: 1 },
  marcador:   { nome: 'Marca-texto', base: 12,  pressao: 0, alfa: 0.38, quadrado: true, multiplica: true },
};

let _id = Date.now() % 100000 * 1000;
export const novoId = () => (++_id).toString(36);

// pts: array plano [x, y, pressão, tempo(ms desde o início do traço)]
export function criarTraco(tipo, cor, tam, pts, extra) {
  const t = { id: novoId(), tipo, cor, tam, pts, bbox: null, _path: null, _z: 0 };
  if (extra) Object.assign(t, extra);
  atualizarBbox(t);
  return t;
}

export function atualizarBbox(t) {
  const p = t.pts;
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (let i = 0; i < p.length; i += 4) {
    const x = p[i], y = p[i + 1];
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  const m = larguraMax(t) * 0.6 + 1;
  t.bbox = [x0 - m, y0 - m, x1 + m, y1 + m];
  t._path = null;
}

export function larguraMax(t) {
  const c = CANETAS[t.tipo] || CANETAS.caneta;
  return c.base * t.tam * 1.6;
}

// larguras por ponto conforme a caneta
// largura de um ponto, para o traço ao vivo (desenhado aos pedaços, sem esperar o fim do traço)
export function larguraPonto(t, p, i) {
  const c = CANETAS[t.tipo] || CANETAS.caneta;
  const n = p.length / 4, k = i * 4;
  const pr = Math.max(0.05, Math.min(1, p[k + 2] || 0.5));
  let f = 1 - c.pressao + c.pressao * Math.pow(pr, 0.9) * 1.25;
  if (c.bico || c.chato !== undefined) {
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
    const ang = Math.atan2(p[b * 4 + 1] - p[a * 4 + 1], p[b * 4] - p[a * 4]);
    const nib = c.chato !== undefined ? c.chato : -Math.PI / 5;
    const s = Math.abs(Math.sin(ang - nib));
    f *= c.chato !== undefined ? (0.18 + 0.82 * s) : (1 - c.bico + c.bico * (0.35 + 0.65 * s) * 1.25);
  }
  return Math.max(0.35, c.base * t.tam * f);
}
// o traço ao vivo pode ser desenhado aos pedaços quando a tinta é opaca (sem sobreposição visível)
export const incremental = tipo => { const c = CANETAS[tipo] || CANETAS.caneta; return c.alfa >= 1 && !c.multiplica && !c.textura; };

function larguras(t, p) {
  const c = CANETAS[t.tipo] || CANETAS.caneta;
  const n = p.length / 4;
  const w = new Float32Array(n);
  const base = c.base * t.tam;
  for (let i = 0; i < n; i++) {
    const k = i * 4;
    const pr = Math.max(0.05, Math.min(1, p[k + 2] || 0.5));
    let f = 1 - c.pressao + c.pressao * Math.pow(pr, 0.9) * 1.25;
    if (c.bico || c.chato !== undefined) {
      const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
      const dx = p[b * 4] - p[a * 4], dy = p[b * 4 + 1] - p[a * 4 + 1];
      const ang = Math.atan2(dy, dx);
      const nib = c.chato !== undefined ? c.chato : -Math.PI / 5;
      const s = Math.abs(Math.sin(ang - nib));
      f *= c.chato !== undefined ? (0.18 + 0.82 * s) : (1 - c.bico + c.bico * (0.35 + 0.65 * s) * 1.25);
    }
    w[i] = Math.max(0.35, base * f);
  }
  if (c.afina && n > 2) {
    const r = Math.min(8, Math.floor(n / 3));
    for (let i = 0; i < r; i++) {
      const g = (i + 1) / (r + 1);
      w[i] *= 0.25 + 0.75 * g; w[n - 1 - i] *= 0.25 + 0.75 * g;
    }
  }
  // suaviza as larguras para não serrilhar
  if (n > 2) {
    const w2 = Float32Array.from(w);
    for (let i = 1; i < n - 1; i++) w[i] = (w2[i - 1] + 2 * w2[i] + w2[i + 1]) / 4;
  }
  return w;
}

// Contorno preenchido (Path2D) do traço.
export function caminho(t) {
  if (t._path) return t._path;
  const c = CANETAS[t.tipo] || CANETAS.caneta;
  const p = t.pts;          // pontos exatamente como foram escritos
  const n = p.length / 4;
  const path = new Path2D();
  if (n === 0) { t._path = path; return path; }
  const w = larguras(t, p);
  if (n === 1 || (n === 2 && Math.hypot(p[4] - p[0], p[5] - p[1]) < 0.5)) {
    const r = w[0] / 2;
    if (c.quadrado) path.rect(p[0] - r, p[1] - r * 0.5, 2 * r, r);
    else path.arc(p[0], p[1], r, 0, Math.PI * 2);
    t._path = path; return path;
  }
  const L = [], R = [];
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
    let dx = p[b * 4] - p[a * 4], dy = p[b * 4 + 1] - p[a * 4 + 1];
    const d = Math.hypot(dx, dy) || 1;
    dx /= d; dy /= d;
    let nx = -dy, ny = dx;
    if (c.quadrado) { nx = 0; ny = 1; }               // marca-texto: ponta chata horizontal
    const r = w[i] / 2;
    L.push(p[i * 4] + nx * r, p[i * 4 + 1] + ny * r);
    R.push(p[i * 4] - nx * r, p[i * 4 + 1] - ny * r);
  }
  // borda esquerda (curvas pelos pontos médios)
  path.moveTo(L[0], L[1]);
  for (let i = 2; i < L.length; i += 2) {
    const mx = (L[i - 2] + L[i]) / 2, my = (L[i - 1] + L[i + 1]) / 2;
    path.quadraticCurveTo(L[i - 2], L[i - 1], mx, my);
  }
  path.lineTo(L[L.length - 2], L[L.length - 1]);
  // ponta final
  const ex = p[(n - 1) * 4], ey = p[(n - 1) * 4 + 1], er = w[n - 1] / 2;
  if (c.quadrado) path.lineTo(R[R.length - 2], R[R.length - 1]);
  else {
    const a0 = Math.atan2(L[L.length - 1] - ey, L[L.length - 2] - ex);
    path.arc(ex, ey, er, a0, a0 - Math.PI, true);
  }
  // borda direita, de volta
  for (let i = R.length - 4; i >= 0; i -= 2) {
    const mx = (R[i + 2] + R[i]) / 2, my = (R[i + 3] + R[i + 1]) / 2;
    path.quadraticCurveTo(R[i + 2], R[i + 3], mx, my);
  }
  path.lineTo(R[0], R[1]);
  if (!c.quadrado) {
    const sx = p[0], sy = p[1], sr = w[0] / 2;
    const a1 = Math.atan2(R[1] - sy, R[0] - sx);
    path.arc(sx, sy, sr, a1, a1 - Math.PI, true);
  }
  path.closePath();
  t._path = path;
  return path;
}

// textura de lápis (ruído), uma por cor
const texturas = new Map();
export function texturaLapis(ctx, cor) {
  if (texturas.has(cor)) return texturas.get(cor);
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const g = cv.getContext('2d');
  const img = g.createImageData(64, 64);
  const [r, gg, b] = hexRgb(cor);
  let s = 12345;
  for (let i = 0; i < 64 * 64; i++) {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    const v = (s >> 8) & 255;
    img.data[i * 4] = r; img.data[i * 4 + 1] = gg; img.data[i * 4 + 2] = b;
    img.data[i * 4 + 3] = 90 + (v % 166);
  }
  g.putImageData(img, 0, 0);
  const pat = ctx.createPattern(cv, 'repeat');
  texturas.set(cor, pat);
  return pat;
}

export function hexRgb(h) {
  h = h.replace('#', '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// Desenha um traço (ctx já transformado para coordenadas da página).
export function desenharTraco(ctx, t, destaque) {
  const c = CANETAS[t.tipo] || CANETAS.caneta;
  const path = caminho(t);
  ctx.save();
  if (c.multiplica) ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha = (t.alfa ?? c.alfa);
  ctx.fillStyle = c.textura ? texturaLapis(ctx, t.cor) : t.cor;
  ctx.fill(path);
  if (destaque) {
    ctx.globalAlpha = 0.9;
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = '#ff8a00';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([5, 4]);
    ctx.stroke(path);
  }
  ctx.restore();
}

// distância de um ponto ao traço (ao eixo), já descontada a meia largura
export function distanciaTraco(t, x, y) {
  const b = t.bbox;
  if (x < b[0] - 40 || x > b[2] + 40 || y < b[1] - 40 || y > b[3] + 40) return Infinity;
  const p = t.pts, n = p.length / 4;
  const meia = (CANETAS[t.tipo] || CANETAS.caneta).base * t.tam * 0.5;
  if (n === 1) return Math.hypot(x - p[0], y - p[1]) - meia;
  let best = Infinity;
  for (let i = 0; i < n - 1; i++) {
    const ax = p[i * 4], ay = p[i * 4 + 1], bx = p[i * 4 + 4], by = p[i * 4 + 5];
    const vx = bx - ax, vy = by - ay, L2 = vx * vx + vy * vy;
    let u = L2 > 0 ? ((x - ax) * vx + (y - ay) * vy) / L2 : 0;
    u = u < 0 ? 0 : u > 1 ? 1 : u;
    const d = Math.hypot(x - ax - vx * u, y - ay - vy * u);
    if (d < best) best = d;
  }
  return best - meia;
}

// Borracha de área: corta os pontos dentro do círculo; devolve pedaços (ou null se não tocou)
export function cortarTraco(t, x, y, r) {
  const p = t.pts, n = p.length / 4;
  if (distanciaTraco(t, x, y) > r) return null;
  const pedacos = [];
  let atual = [];
  const meia = (CANETAS[t.tipo] || CANETAS.caneta).base * t.tam * 0.5;
  for (let i = 0; i < n; i++) {
    const k = i * 4;
    const dentro = Math.hypot(p[k] - x, p[k + 1] - y) < r + meia;
    if (dentro) { if (atual.length >= 8) pedacos.push(atual); atual = []; }
    else atual.push(p[k], p[k + 1], p[k + 2], p[k + 3]);
  }
  if (atual.length >= 8) pedacos.push(atual);
  return pedacos.map(pts => criarTraco(t.tipo, t.cor, t.tam, pts, t.alfa !== undefined ? { alfa: t.alfa } : null));
}

// ponto dentro de polígono (laço)
export function dentroPoligono(poly, x, y) {
  let c = false;
  for (let i = 0, j = poly.length - 2; i < poly.length; j = i, i += 2) {
    const xi = poly[i], yi = poly[i + 1], xj = poly[j], yj = poly[j + 1];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
}

export function tracoNoLaco(t, poly) {
  const p = t.pts, n = p.length / 4;
  let dentro = 0;
  const passo = Math.max(1, Math.floor(n / 24));
  let tot = 0;
  for (let i = 0; i < n; i += passo) { tot++; if (dentroPoligono(poly, p[i * 4], p[i * 4 + 1])) dentro++; }
  return dentro / tot >= 0.5;
}

// Simplificação (Ramer–Douglas–Peucker) para guardar menos pontos
export function simplificar(p, eps = 0.25) {
  const n = p.length / 4;
  if (n < 4) return p;
  const keep = new Uint8Array(n);
  keep[0] = keep[n - 1] = 1;
  const pilha = [[0, n - 1]];
  while (pilha.length) {
    const [a, b] = pilha.pop();
    let md = 0, mi = -1;
    const ax = p[a * 4], ay = p[a * 4 + 1], bx = p[b * 4], by = p[b * 4 + 1];
    const vx = bx - ax, vy = by - ay, L = Math.hypot(vx, vy) || 1;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((p[i * 4] - ax) * vy - (p[i * 4 + 1] - ay) * vx) / L;
      const dp = Math.abs(p[i * 4 + 2] - (p[a * 4 + 2] + p[b * 4 + 2]) / 2);
      const score = d + dp * 4;
      if (score > md) { md = score; mi = i; }
    }
    if (md > eps && mi > 0) { keep[mi] = 1; pilha.push([a, mi], [mi, b]); }
  }
  const o = [];
  for (let i = 0; i < n; i++) if (keep[i]) o.push(p[i * 4], p[i * 4 + 1], p[i * 4 + 2], p[i * 4 + 3]);
  return o;
}

// serialização compacta
export function paraJSON(t) {
  const o = { i: t.id, f: t.tipo, c: t.cor, s: +t.tam.toFixed(2), p: [] };
  if (t.alfa !== undefined) o.a = t.alfa;
  const p = t.pts;
  for (let i = 0; i < p.length; i += 4) o.p.push(+p[i].toFixed(1), +p[i + 1].toFixed(1), Math.round(p[i + 2] * 100), Math.round(p[i + 3]));
  return o;
}

export function deJSON(o) {
  const pts = new Array(o.p.length);
  for (let i = 0; i < o.p.length; i += 4) { pts[i] = o.p[i]; pts[i + 1] = o.p[i + 1]; pts[i + 2] = o.p[i + 2] / 100; pts[i + 3] = o.p[i + 3]; }
  const t = criarTraco(o.f, o.c, o.s, pts, o.a !== undefined ? { alfa: o.a } : null);
  if (o.i) t.id = o.i;
  return t;
}

// transforma (mover/escalar) um traço: x' = x*sx + tx
export function transformar(t, sx, sy, tx, ty) {
  const p = t.pts;
  for (let i = 0; i < p.length; i += 4) { p[i] = p[i] * sx + tx; p[i + 1] = p[i + 1] * sy + ty; }
  if (sx !== 1) t.tam = t.tam * Math.sqrt(Math.abs(sx * sy));
  atualizarBbox(t);
}
