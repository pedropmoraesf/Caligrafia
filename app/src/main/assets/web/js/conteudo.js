// Conteúdo para treinar: versículos (Bíblia Livre, CC BY 4.0) e conjuntos de letras.
let biblia = null;
export async function carregarBiblia() {
  if (biblia) return biblia;
  biblia = await (await fetch('data/biblia.json')).json();
  biblia.porAbrev = new Map(biblia.livros.map((l, i) => [l.a.toLowerCase(), i]));
  return biblia;
}
export const credito = () => biblia?.credito || '';

// versículos conhecidos e curtos, bons para caligrafia (referências)
const DESTAQUES = `Jo 3:16|Sl 23:1|Fp 4:13|Pv 3:5|Pv 3:6|Js 1:9|Is 41:10|Mt 11:28|Rm 8:28|Jr 29:11|Sl 46:1|Sl 119:105|Mt 5:14|
Mt 6:33|Jo 14:6|Jo 8:32|Gl 5:22|Ef 2:8|Hb 11:1|1Co 13:4|1Co 13:13|1Jo 4:8|1Jo 4:19|Sl 37:5|Sl 37:4|Sl 91:1|Sl 121:1|Sl 121:2|
Sl 118:24|Sl 136:1|Sl 34:8|Sl 27:1|Sl 16:11|Sl 19:1|Sl 30:5|Sl 51:10|Sl 55:22|Sl 56:3|Sl 62:1|Sl 90:12|Sl 100:4|Sl 103:1|
Sl 103:2|Sl 139:14|Sl 145:9|Sl 147:3|Sl 150:6|Pv 4:23|Pv 15:1|Pv 16:3|Pv 16:9|Pv 17:17|Pv 18:10|Pv 22:6|Pv 27:17|Ec 3:1|
Is 26:3|Is 40:31|Is 43:2|Is 53:5|Is 55:8|Is 60:1|Lm 3:22|Lm 3:23|Mq 6:8|Na 1:7|Sf 3:17|Mt 5:3|Mt 5:5|Mt 5:7|Mt 5:8|Mt 5:9|
Mt 6:34|Mt 7:7|Mt 7:12|Mt 19:26|Mt 22:37|Mt 22:39|Mt 28:20|Mc 9:23|Mc 10:27|Lc 1:37|Lc 6:31|Jo 1:1|Jo 1:5|Jo 8:12|Jo 10:11|
Jo 11:25|Jo 13:34|Jo 14:1|Jo 14:27|Jo 15:5|Jo 15:12|Jo 16:33|At 1:8|At 16:31|Rm 5:8|Rm 6:23|Rm 8:31|Rm 10:9|Rm 12:2|Rm 12:12|
Rm 15:13|1Co 10:31|1Co 16:14|2Co 5:7|2Co 5:17|2Co 12:9|Gl 2:20|Gl 6:9|Ef 4:32|Ef 6:10|Fp 1:6|Fp 4:4|Fp 4:6|Fp 4:7|Fp 4:19|
Cl 3:2|Cl 3:23|1Ts 5:16|1Ts 5:17|1Ts 5:18|2Tm 1:7|Hb 4:12|Hb 12:1|Hb 13:8|Tg 1:5|Tg 1:17|Tg 4:8|1Pe 5:7|1Jo 1:9|1Jo 3:18|
1Jo 4:18|Ap 3:20|Ap 21:4|Gn 1:1|Gn 1:3|Gn 28:15|Êx 14:14|Êx 15:2|Nm 6:24|Nm 6:25|Nm 6:26|Dt 31:6|Dt 6:5|Js 24:15|1Sm 16:7|
2Cr 7:14|Ne 8:10|Jó 19:25|Sl 4:8|Sl 5:3|Sl 9:1|Sl 18:2|Sl 25:4|Sl 28:7|Sl 31:24|Sl 32:8|Sl 40:1|Sl 42:1|Sl 63:1|Sl 84:11|
Sl 86:5|Sl 107:1|Sl 113:3|Sl 115:1|Sl 116:1|Sl 119:11|Sl 126:3|Sl 133:1|Sl 138:8|Sl 143:8|Pv 10:12|Pv 12:25|Pv 14:30|
Pv 19:21|Pv 31:25|Is 9:6|Is 12:2|Is 30:15|Is 49:16|Is 54:10|Jr 17:7|Jr 33:3|Ez 36:26|Hc 3:18|Hc 3:19|Ml 3:6|Mt 4:4|Mt 5:16|
Mt 6:21|Mt 10:31|Mt 18:20|Mc 12:31|Lc 2:14|Lc 6:36|Lc 11:9|Lc 12:7|Jo 6:35|Jo 10:10|Jo 12:46|Jo 20:29|Rm 8:38|Rm 8:39|
Rm 13:10|1Co 2:9|1Co 15:58|2Co 4:16|2Co 9:7|Gl 5:13|Ef 3:20|Ef 5:2|Fp 2:3|Fp 4:8|Cl 3:14|Cl 4:2|1Ts 5:11|2Ts 3:3|1Tm 4:12|
2Tm 3:16|Tt 2:11|Hb 10:23|Hb 13:5|Tg 1:22|Tg 5:16|1Pe 3:8|1Pe 4:8|2Pe 3:9|1Jo 3:1|1Jo 5:14|Jd 1:24|Ap 22:13`
  .split('|').map(s => s.trim()).filter(Boolean);

export function resolver(ref) {
  const m = ref.match(/^(\S+)\s+(\d+):(\d+)$/);
  if (!m || !biblia) return null;
  const li = biblia.porAbrev.get(m[1].toLowerCase());
  if (li === undefined) return null;
  const l = biblia.livros[li];
  const c = +m[2], v = +m[3];
  const txt = l.c[c - 1]?.[v - 1];
  if (!txt) return null;
  return { txt: limpar(txt), ref: `${l.n} ${c}:${v}`, livro: li, cap: c, vers: v };
}

function limpar(t) {
  // tira títulos de salmos ("Salmo de Davi:") e espaços repetidos
  return t.replace(/^(Salmo|Cântico|Oração|Masquil|Mictão)[^:]{0,60}:\s*/i, '').replace(/\s+/g, ' ').trim();
}

export function destaques() { return DESTAQUES.map(resolver).filter(Boolean); }

// gerador determinístico (para o versículo do dia e as fases do jogo)
export function aleatorio(semente) {
  let s = semente >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

export function versiculoDoDia(d = new Date()) {
  const ds = destaques();
  const dia = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5) + d.getFullYear() * 400;
  return ds[dia % ds.length];
}

// banco para o jogo: primeiro os destaques (embaralhados), depois versículos curtos de livros poéticos/proféticos/NT
let banco = null;
export function bancoJogo() {
  if (banco) return banco;
  const r = aleatorio(20261230);
  // fases começam com versículos curtos e vão crescendo (embaralhando dentro de faixas de tamanho)
  const porTamanho = lista => {
    const faixas = new Map();
    for (const v of lista) { const k = Math.floor(v.txt.length / 20); if (!faixas.has(k)) faixas.set(k, []); faixas.get(k).push(v); }
    return [...faixas.keys()].sort((a, b) => a - b).flatMap(k => faixas.get(k).sort(() => r() - 0.5));
  };
  const ds = porTamanho(destaques());
  const vistos = new Set(ds.map(d => d.ref));
  const livros = ['Sl', 'Pv', 'Ec', 'Is', 'Mt', 'Mc', 'Lc', 'Jo', 'Rm', '1Co', '2Co', 'Gl', 'Ef', 'Fp', 'Cl', '1Ts', 'Hb', 'Tg', '1Pe', '1Jo'];
  const extra = [];
  for (const ab of livros) {
    const li = biblia.porAbrev.get(ab.toLowerCase()); const l = biblia.livros[li];
    l.c.forEach((cap, ci) => cap.forEach((t, vi) => {
      const txt = limpar(t);
      if (txt.length < 28 || txt.length > 115) return;
      const ref = `${l.n} ${ci + 1}:${vi + 1}`;
      if (!vistos.has(ref)) extra.push({ txt, ref, livro: li, cap: ci + 1, vers: vi + 1 });
    }));
  }
  extra.sort(() => r() - 0.5);
  banco = [...ds, ...extra];
  return banco;
}

export function livros() { return biblia.livros.map((l, i) => ({ i, n: l.n, caps: l.c.length })); }
export function capitulo(li, c) { return biblia.livros[li].c[c - 1].map((t, i) => ({ txt: limpar(t), ref: `${biblia.livros[li].n} ${c}:${i + 1}`, livro: li, cap: c, vers: i + 1 })); }

// conjuntos para cobrir (pontilhado)
export const CONJUNTOS = [
  { id: 'vogais', nome: 'Vogais', linhas: ['a e i o u', 'A E I O U'] },
  { id: 'min1', nome: 'Letras a–g', linhas: ['a b c d', 'e f g', 'a b c d e f g'] },
  { id: 'min2', nome: 'Letras h–n', linhas: ['h i j k', 'l m n', 'h i j k l m n'] },
  { id: 'min3', nome: 'Letras o–u', linhas: ['o p q r', 's t u', 'o p q r s t u'] },
  { id: 'min4', nome: 'Letras v–z', linhas: ['v w x', 'y z ç', 'v w x y z'] },
  { id: 'mai', nome: 'Maiúsculas', linhas: ['A B C D E F', 'G H I J K L', 'M N O P Q R', 'S T U V W X', 'Y Z'] },
  { id: 'num', nome: 'Números', linhas: ['0 1 2 3 4', '5 6 7 8 9', '10 20 30'] },
  { id: 'silabas', nome: 'Sílabas', linhas: ['ba be bi bo bu', 'ca co cu ça', 'da de di do du', 'fa fe fi fo fu', 'la le li lo lu', 'ma me mi mo mu', 'pa pe pi po pu', 'ta te ti to tu'] },
  { id: 'palavras', nome: 'Palavras', linhas: ['amor paz', 'luz vida', 'graça fé', 'alegria', 'bondade', 'esperança'] },
  { id: 'ligacoes', nome: 'Ligações', linhas: ['an en in on', 'ol ul il al', 'mm nn uu', 'tt ll ee'] },
];
