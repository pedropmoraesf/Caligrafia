// Avaliação da escrita.
// Coordenadas "da linha": x em unidades de altura-x (u) a partir da margem, y com 0 na linha de base,
// -1 na linha do meio, -2 na linha de cima e +1 na linha de baixo (y cresce para baixo).

export const LIM = { topo: -2, meio: -1, base: 0, baixo: 1 };
const TOL_FORA = 0.14;

export function foraDaPauta(y) { return y < LIM.topo - TOL_FORA || y > LIM.baixo + TOL_FORA; }

// pontos reamostrados a cada 'passo' u
function amostrar(tracos, passo = 0.05) {
  const out = [];
  for (const t of tracos) {
    const p = t.p;
    for (let i = 0; i + 3 < p.length; i += 3) {
      const ax = p[i], ay = p[i + 1], bx = p[i + 3], by = p[i + 4];
      const L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(L / passo));
      for (let k = 0; k < n; k++) out.push([ax + (bx - ax) * k / n, ay + (by - ay) * k / n, L / n]);
    }
    if (p.length === 3) out.push([p[0], p[1], 0.05]);
  }
  return out;
}

// extremos locais verticais de cada traço (fundos e topos das letras)
function extremos(tracos) {
  const fundos = [], topos = [];
  for (const t of tracos) {
    const p = t.p, n = p.length / 3;
    if (n < 3) continue;
    let dirAnt = 0;
    for (let i = 1; i < n; i++) {
      const dy = p[i * 3 + 1] - p[(i - 1) * 3 + 1];
      if (Math.abs(dy) < 0.02) continue;
      const dir = Math.sign(dy);
      if (dirAnt > 0 && dir < 0) fundos.push(p[(i - 1) * 3 + 1]);
      if (dirAnt < 0 && dir > 0) topos.push(p[(i - 1) * 3 + 1]);
      dirAnt = dir;
    }
  }
  return { fundos, topos };
}

const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));

// perfil esperado do texto: quanto de tinta vai acima do meio e abaixo da base
export function perfilTexto(txt) {
  let asc = 0, desc = 0, corpo = 0, n = 0;
  for (const ch of txt) {
    if (/\s/.test(ch)) continue;
    n++;
    if (/[bdfhklt]/.test(ch) || /[A-ZÀ-Ý0-9]/.test(ch) || /[!?]/.test(ch)) asc++;
    else if (/[gjpqyç]/.test(ch)) desc++;
    else if (/[a-zà-ÿ]/.test(ch)) corpo++;
  }
  n = Math.max(1, n);
  return { asc: asc / n, desc: desc / n, corpo: corpo / n, letras: n };
}

// Avaliação de cópia (sem modelo por baixo): disciplina da pauta + regularidade.
// larguraEsperada: largura do texto modelo, em u (para conferir o tamanho)
export function avaliarCopia(tracos, alvo, larguraEsperada) {
  const am = amostrar(tracos);
  if (am.length < 8) return { nota: 0, vazia: true, itens: {}, dicas: ['Escreva a linha inteira antes de avaliar.'] };
  let tot = 0, fora = 0, up = 0, corpo = 0, down = 0, x0 = 1e9, x1 = -1e9;
  for (const [x, y, w] of am) {
    tot += w;
    if (foraDaPauta(y)) fora += w;
    if (y < -1.08) up += w; else if (y > 0.08) down += w; else corpo += w;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x);
  }
  const pf = perfilTexto(alvo);
  const itens = {};
  const dicas = [];
  // 1) dentro das linhas
  itens.linhas = clamp(100 - (fora / tot) * 900);
  if (itens.linhas < 80) dicas.push('Algumas letras passaram das linhas de cima ou de baixo.');
  // 2) proporção corpo / hastes (letras pequenas não devem subir até a linha de cima)
  const espCorpo = 0.55 + 0.35 * pf.corpo, espUp = Math.min(0.4, pf.asc * 0.5 + 0.03), espDown = Math.min(0.3, pf.desc * 0.45 + 0.01);
  const dif = Math.abs(corpo / tot - espCorpo) + Math.abs(up / tot - espUp) * 0.8 + Math.abs(down / tot - espDown) * 0.8;
  itens.proporcao = clamp(100 - dif * 160);
  if (up / tot > espUp + 0.15) dicas.push('As letras pequenas estão subindo demais: elas param na linha do meio.');
  if (corpo / tot < espCorpo - 0.25) dicas.push('Use o espaço entre a linha do meio e a linha de base para o corpo das letras.');
  // 3) apoio na linha de base
  const { fundos, topos } = extremos(tracos);
  const fb = fundos.filter(y => y > -0.7 && y < 0.5);
  const erroBase = fb.length ? fb.reduce((s, y) => s + Math.min(0.6, Math.abs(y)), 0) / fb.length : 0.3;
  itens.base = clamp(100 - erroBase * 230);
  if (itens.base < 70) dicas.push('Apoie as letras na linha de base (a linha mais forte).');
  // 4) altura-x regular (topos das letras pequenas perto da linha do meio)
  const tm = topos.filter(y => y > -1.6 && y < -0.45);
  const erroMeio = tm.length ? tm.reduce((s, y) => s + Math.min(0.7, Math.abs(y + 1)), 0) / tm.length : 0.3;
  itens.altura = clamp(100 - erroMeio * 200);
  if (itens.altura < 70) dicas.push('Deixe as letras pequenas todas da mesma altura, tocando a linha do meio.');
  // 5) inclinação constante
  const angs = [];
  for (const t of tracos) {
    const p = t.p;
    for (let i = 0; i + 3 < p.length; i += 3) {
      const dx = p[i + 3] - p[i], dy = p[i + 4] - p[i + 1];
      if (Math.abs(dy) > 2.2 * Math.abs(dx) && Math.abs(dy) > 0.06) angs.push(Math.atan2(dx * Math.sign(dy), Math.abs(dy)));
    }
  }
  if (angs.length > 4) {
    const m = angs.reduce((a, b) => a + b, 0) / angs.length;
    const dp = Math.sqrt(angs.reduce((s, a) => s + (a - m) ** 2, 0) / angs.length) * 180 / Math.PI;
    itens.inclinacao = clamp(100 - Math.max(0, dp - 6) * 3.2);
    if (itens.inclinacao < 70) dicas.push('Mantenha a mesma inclinação em todas as letras.');
  } else itens.inclinacao = 75;
  // 6) tamanho (largura parecida com a do modelo)
  if (larguraEsperada > 0) {
    const r = (x1 - x0) / larguraEsperada;
    itens.tamanho = clamp(r < 0.55 ? r / 0.55 * 70 : r > 1.7 ? 100 - (r - 1.7) * 120 : 100);
    if (r < 0.5) dicas.push('Parece que faltou texto, ou a letra está muito apertada.');
  } else itens.tamanho = 90;
  const pesos = { linhas: 0.34, proporcao: 0.16, base: 0.18, altura: 0.12, inclinacao: 0.1, tamanho: 0.1 };
  let nota = 0;
  for (const [k, w] of Object.entries(pesos)) nota += itens[k] * w;
  return { nota: Math.round(nota), itens, dicas, foraPct: fora / tot };
}

// Avaliação de "cobrir": compara com a máscara das letras modelo.
// mascara: { larg, alt, escala, dados (Uint8: 1 = letra), tol (Uint8: 1 = letra dilatada) , x0, y0 } em pixels
export function avaliarCobrir(tracos, mascara) {
  const { larg, alt, escala, letra, tol } = mascara;
  const am = amostrar(tracos, 0.03);
  if (am.length < 6) return { nota: 0, vazia: true, itens: {}, dicas: ['Cubra as letras pontilhadas com a caneta.'] };
  let dentro = 0, tot = 0;
  const cobre = new Uint8Array(larg * alt);
  const raio = Math.max(2, Math.round(mascara.raioCob));
  for (const [x, y, w] of am) {
    const px = Math.round((x - mascara.x0) * escala), py = Math.round((y - mascara.y0) * escala);
    tot += w;
    if (px >= 0 && py >= 0 && px < larg && py < alt && tol[py * larg + px]) dentro += w;
    for (let dy = -raio; dy <= raio; dy++) for (let dx = -raio; dx <= raio; dx++) {
      if (dx * dx + dy * dy > raio * raio) continue;
      const qx = px + dx, qy = py + dy;
      if (qx >= 0 && qy >= 0 && qx < larg && qy < alt) cobre[qy * larg + qx] = 1;
    }
  }
  let nl = 0, cob = 0;
  for (let i = 0; i < letra.length; i++) if (letra[i]) { nl++; if (cobre[i]) cob++; }
  const precisao = tot ? dentro / tot : 0, cobertura = nl ? cob / nl : 0;
  const itens = { precisao: Math.round(precisao * 100), cobertura: Math.round(cobertura * 100) };
  const nota = Math.round(clamp(100 * (0.55 * Math.pow(precisao, 1.4) + 0.45 * Math.pow(cobertura, 1.2))));
  const dicas = [];
  if (precisao < 0.8) dicas.push('Procure passar a caneta por cima dos pontinhos, sem sair do desenho da letra.');
  if (cobertura < 0.75) dicas.push('Faltou cobrir partes das letras.');
  return { nota, itens, dicas, precisao, cobertura };
}

// similaridade entre o texto lido (reconhecimento) e o texto pedido, 0..100
export function similaridade(a, b) {
  const n = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '');
  a = n(a); b = n(b);
  if (!b.length) return 100;
  const m = a.length, k = b.length;
  let prev = Array.from({ length: k + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= k; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return Math.round(clamp(100 * (1 - prev[k] / Math.max(m, k))));
}

export function estrelas(nota) { return nota >= 90 ? 3 : nota >= 75 ? 2 : nota >= 55 ? 1 : 0; }
export function rotulo(nota) { return nota >= 95 ? 'Perfeito!' : nota >= 90 ? 'Excelente!' : nota >= 75 ? 'Ótimo!' : nota >= 55 ? 'Bom!' : nota >= 35 ? 'Quase lá' : 'Tente de novo'; }
