// Progresso do aluno: XP, nível, fase do desafio, sequência de dias, estatísticas.
import { arq } from './nativo.js';

const PADRAO = { xp: 0, fase: 1, maiorFase: 1, recorde: 0, dias: [], seq: 0, linhas: 0, perfeitas: 0, estrelas: 0, fases: {},
  cfg: { estilo: 'cursiva', tamanho: 'M', caneta: 'caneta', cor: '#1d3a8a', som: true, legibilidade: false, canhoto: false, dedo: false } };
let P = null;

export function dados() {
  if (P) return P;
  try { P = JSON.parse(arq.ler('progresso.json') || 'null'); } catch (e) { P = null; }
  P = Object.assign(structuredClone(PADRAO), P || {});
  P.cfg = Object.assign(structuredClone(PADRAO.cfg), P.cfg || {});
  if (!P.v2) {   // 1.1: a letra fica exatamente como foi escrita (sem pena que muda a espessura) e sem a leitura corrigindo
    if (P.cfg.caneta === 'tinteiro') P.cfg.caneta = 'caneta';
    P.cfg.legibilidade = false;
    P.v2 = true;
  }
  return P;
}
export function salvar() { arq.gravar('progresso.json', JSON.stringify(P)); }
export const cfg = () => dados().cfg;

export const TAMANHOS = { P: 22, M: 30, G: 40 };

const hoje = () => new Date().toISOString().slice(0, 10);
export function registrarDia() {
  const d = dados(), h = hoje();
  if (d.dias[d.dias.length - 1] === h) return;
  const ontem = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
  d.seq = d.dias[d.dias.length - 1] === ontem ? d.seq + 1 : 1;
  d.dias.push(h);
  if (d.dias.length > 400) d.dias = d.dias.slice(-400);
  salvar();
}
export function sequencia() {
  const d = dados(), h = hoje(), ontem = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
  const ult = d.dias[d.dias.length - 1];
  return ult === h || ult === ontem ? d.seq : 0;
}

export function nivel(xp = dados().xp) {
  const n = Math.floor(Math.sqrt(xp / 60)) + 1;
  const ini = (n - 1) ** 2 * 60, fim = n ** 2 * 60;
  return { n, prog: (xp - ini) / (fim - ini), faltam: fim - xp, titulo: titulo(n) };
}
function titulo(n) {
  return n < 3 ? 'Aprendiz' : n < 6 ? 'Escrevente' : n < 10 ? 'Copista' : n < 15 ? 'Escriba' : n < 22 ? 'Calígrafo' : 'Mestre da pena';
}

export function ganharXp(v) { const d = dados(); const antes = nivel(d.xp).n; d.xp += Math.max(0, Math.round(v)); salvar(); return nivel(d.xp).n > antes; }

export function registrarLinha(nota) {
  const d = dados();
  d.linhas++;
  if (nota >= 95) d.perfeitas++;
  d.estrelas += nota >= 90 ? 3 : nota >= 75 ? 2 : nota >= 55 ? 1 : 0;
  registrarDia();
}

export function concluirFase(fase, pontos, estrelas) {
  const d = dados();
  const antes = d.fases[fase] || { pontos: 0, estrelas: 0 };
  d.fases[fase] = { pontos: Math.max(antes.pontos, pontos), estrelas: Math.max(antes.estrelas, estrelas) };
  if (fase >= d.fase) d.fase = fase + 1;
  d.maiorFase = Math.max(d.maiorFase, d.fase);
  const recorde = pontos > d.recorde;
  if (recorde) d.recorde = pontos;
  salvar();
  return recorde;
}

// treino livre: a última página fica guardada
export function lerLivre() { try { return JSON.parse(arq.ler('livre.json') || 'null'); } catch (e) { return null; } }
export function salvarLivre(o) { arq.gravar('livre.json', JSON.stringify(o)); }
