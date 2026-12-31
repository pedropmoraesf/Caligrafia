// Leitura da letra (ML Kit, no aparelho) para medir a legibilidade na cópia.
import { chamada, ouvir } from './nativo.js';
const N = window.Nativo;
let estado = N ? 'nada' : 'indisponivel';
export const pronto = () => estado === 'pronto';
export function preparar() {
  if (!N) return;
  ouvir('hwr-estado', ok => { estado = ok ? 'pronto' : 'erro'; });
  const e = N.hwrPreparar('pt-BR');
  estado = e.startsWith('erro') ? 'erro' : e;
  setInterval(() => { if (estado !== 'pronto' && N.hwrEstado('pt-BR') === 'pronto') estado = 'pronto'; }, 4000);
}
// tracos em unidades da linha (u = 1)
export async function ler(tracos) {
  if (!pronto()) return null;
  const esc = 40, arr = [];
  let relogio = 0, ant = null, x0 = 1e9, x1 = -1e9;
  for (const t of tracos) {
    const n = t.p.length / 3, dur = t.dt ? t.dt[n - 1] : n * 12;
    let ini = 0;
    if (ant) {
      const vao = (t.ts && ant.ts) ? t.ts - (ant.ts + (ant.dt ? ant.dt[ant.dt.length - 1] : 0)) : 150;
      ini = relogio + Math.max(40, Math.min(1500, vao));
    }
    const a = [];
    for (let k = 0; k < n; k++) {
      a.push(+(t.p[k * 3] * esc).toFixed(1), +((t.p[k * 3 + 1] + 2) * esc).toFixed(1), Math.round(ini + (t.dt ? t.dt[k] : k * 12)));
      x0 = Math.min(x0, t.p[k * 3]); x1 = Math.max(x1, t.p[k * 3]);
    }
    relogio = ini + dur; ant = t;
    arr.push(a);
  }
  try {
    const r = JSON.parse(await chamada(id => N.hwrReconhecer(id, JSON.stringify({ idioma: 'pt-BR', w: (x1 - x0 + 2) * esc, h: 4 * esc, pre: '', tracos: arr }))));
    return r.length ? r.map(c => c.t) : [];
  } catch (e) { return null; }
}
