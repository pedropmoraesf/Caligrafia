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
  let relogio = 0, x0 = 1e9, x1 = -1e9;
  for (const t of tracos) {
    const a = [];
    for (let k = 0; k < t.p.length; k += 3) { a.push(+(t.p[k] * esc).toFixed(1), +((t.p[k + 1] + 2) * esc).toFixed(1), relogio); relogio += 12; x0 = Math.min(x0, t.p[k]); x1 = Math.max(x1, t.p[k]); }
    relogio += 150;
    arr.push(a);
  }
  try {
    const r = JSON.parse(await chamada(id => N.hwrReconhecer(id, JSON.stringify({ idioma: 'pt-BR', w: (x1 - x0 + 1) * esc, h: 4 * esc, pre: '', tracos: arr }))));
    return r.length ? r[0].t : '';
  } catch (e) { return null; }
}
