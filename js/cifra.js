// EnsaioLab · Rev. 07 — cifra a partir do áudio (análise no aparelho), diagramas, correção, letra com cifra e exportação
'use strict';
const Cifra = {};
{
const CF = { an: null, segs: [], modo: 'basico', inst: CONF.cfInst || 'violao', capo: 0, tom: 0, loop: 0, loopA: 0, loopB: 0, alt: {}, idx: -1, raf: 0, titulo: '', item: null, vista: 'faixa', url: null };
Cifra.CF = CF;
let cfA = $('cfAudio');
const QUAL = { '': [0, 4, 7], m: [0, 3, 7], '7': [0, 4, 7, 10], m7: [0, 3, 7, 10], '7M': [0, 4, 7, 11], '°': [0, 3, 6], '+': [0, 4, 8], sus4: [0, 5, 7], 'm7(b5)': [0, 3, 6, 10] };
const Q_BASICO = ['', 'm'], Q_TODOS = Object.keys(QUAL);
const N_SUS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], N_BEM = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const md12 = n => ((n % 12) + 12) % 12;
let bemol = false;
const nomeAc = (r, q) => (bemol && !(CF.an && CF.an.key.minor && md12(r - CF.an.key.r - CF.tom) === 11) ? N_BEM : N_SUS)[md12(r)] + q;
const nomeTom = k => nomeAc(k.r, k.minor ? 'm' : '');
function grau(r, q, key) {
  const iv = md12(r - key.r);
  const MAJ = ['I', '♭II', 'II', '♭III', 'III', 'IV', '♯IV', 'V', '♭VI', 'VI', '♭VII', 'VII'], MIN = ['I', '♭II', 'II', 'III', '♯III', 'IV', '♭V', 'V', 'VI', '♯VI', 'VII', '♯VII'];
  let s = (key.minor ? MIN : MAJ)[iv];
  if (q.startsWith('m') || q === '°') s = s.toLowerCase();
  return s + ({ '7': '7', m7: '7', '7M': '7M', '°': '°', '+': '+', sus4: 'sus4', 'm7(b5)': 'ø' }[q] || '');
}
const msg = (t, fixo) => aviso(t, fixo);

// ---------- análise do áudio ----------
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= n; len <<= 1) {
    const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a), h = len >> 1;
    for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let j = 0; j < h; j++) { const p = i + j, q = p + h, tr = re[q] * cr - im[q] * ci, ti = re[q] * ci + im[q] * cr; re[q] = re[p] - tr; im[q] = im[p] - ti; re[p] += tr; im[p] += ti; const nc = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nc; } }
  }
}
const pausa = () => new Promise(r => setTimeout(r, 0));
const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
async function renderiza(ab, sr) { const o = new OAC(1, Math.max(1, Math.ceil(ab.duration * sr)), sr), s = o.createBufferSource(); s.buffer = ab; s.connect(o.destination); s.start(); return (await o.startRendering()).getChannelData(0); }
async function analisaAudio(buffer, prog) {
  const SR = 11025, x = await renderiza(buffer, SR), dur = buffer.duration;
  prog(0.08, 'Medindo a forma de onda…');
  const PPS = 20, blk = Math.round(SR / PPS), peaks = []; let pmax = 1e-9;
  for (let i = 0; i < x.length; i += blk) { let m = 0; for (let k = i; k < Math.min(x.length, i + blk); k++) { const v = Math.abs(x[k]); if (v > m) m = v; } peaks.push(m); if (m > pmax) pmax = m; }
  const N = 4096, H = 1024, nF = Math.max(1, Math.floor((x.length - N) / H) + 1), win = new Float32Array(N);
  for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N);
  const bins = [];
  for (let k = 1; k < N / 2; k++) {
    const f = k * SR / N; if (f < 41 || f > 1900) continue;
    const m = 69 + 12 * Math.log2(f / 440), dv = m - Math.round(m), w = Math.exp(-dv * dv / 0.08);
    bins.push([k, md12(Math.round(m)), f >= 110 ? w : 0, f <= 250 ? w : 0]);
  }
  const ch = new Float32Array(nF * 12), bs = new Float32Array(nF * 12), en = new Float32Array(nF), re = new Float64Array(N), im = new Float64Array(N);
  for (let f = 0; f < nF; f++) {
    const o = f * H;
    for (let i = 0; i < N; i++) { re[i] = (x[o + i] || 0) * win[i]; im[i] = 0; }
    fft(re, im);
    let e = 0;
    for (const [k, pc, wt, wb] of bins) { const mg = Math.sqrt(re[k] * re[k] + im[k] * im[k]); e += mg; ch[f * 12 + pc] += wt * mg; bs[f * 12 + pc] += wb * mg; }
    en[f] = e;
    if (f % 48 === 0) { prog(0.1 + 0.5 * f / nF, 'Ouvindo a harmonia…'); await pausa(); }
  }
  const N2 = 1024, H2 = 256, nO = Math.max(1, Math.floor((x.length - N2) / H2) + 1), fps = SR / H2;
  const w2 = new Float32Array(N2); for (let i = 0; i < N2; i++) w2[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N2);
  const r2 = new Float64Array(N2), i2 = new Float64Array(N2), prev = new Float64Array(N2 / 2), env = new Float32Array(nO);
  for (let f = 0; f < nO; f++) {
    const o = f * H2;
    for (let i = 0; i < N2; i++) { r2[i] = (x[o + i] || 0) * w2[i]; i2[i] = 0; }
    fft(r2, i2);
    let s = 0;
    for (let k = 1; k < N2 / 2; k++) { const lm = Math.log1p(100 * Math.sqrt(r2[k] * r2[k] + i2[k] * i2[k])); const d = lm - prev[k]; if (d > 0) s += d; prev[k] = lm; }
    env[f] = s;
    if (f % 400 === 0) { prog(0.6 + 0.2 * f / nO, 'Encontrando o andamento…'); await pausa(); }
  }
  const W = 16, envN = new Float32Array(nO); let acc = 0;
  for (let i = 0; i < nO; i++) { acc += env[i]; if (i >= W) acc -= env[i - W]; envN[i] = Math.max(0, env[i] - acc / Math.min(i + 1, W)); }
  let sd = 0; for (const v of envN) sd += v * v; sd = Math.sqrt(sd / nO) || 1; for (let i = 0; i < nO; i++) envN[i] /= sd;
  let bestL = Math.round(fps * 0.5), bestV = -1;
  const ac = l => { let s = 0; for (let i = l; i < nO; i++) s += envN[i] * envN[i - l]; return s / (nO - l); };
  for (let l = Math.round(fps * 60 / 190); l <= Math.round(fps * 60 / 55); l++) { const bpm = 60 * fps / l, v = ac(l) * Math.exp(-0.5 * (Math.log2(bpm / 110) / 0.8) ** 2); if (v > bestV) { bestV = v; bestL = l; } }
  const a0 = ac(bestL - 1), a1 = ac(bestL), a2 = ac(bestL + 1), den = a0 - 2 * a1 + a2, P = bestL + (den < 0 ? 0.5 * (a0 - a2) / den : 0);
  const bpm = 60 * fps / P;
  const sc = new Float32Array(nO), bk = new Int32Array(nO).fill(-1), alfa = 60;
  for (let t = 0; t < nO; t++) {
    let mv = 0, mi = -1;
    for (let p = Math.max(0, t - Math.round(2 * P)); p <= t - Math.round(P / 2); p++) { const v = sc[p] - alfa * Math.log((t - p) / P) ** 2; if (mi < 0 || v > mv) { mv = v; mi = p; } }
    sc[t] = envN[t] + (mi >= 0 ? Math.max(0, mv) : 0); bk[t] = mv > 0 ? mi : -1;
  }
  let t = nO - 1; for (let k = Math.max(0, nO - Math.round(P)); k < nO; k++) if (sc[k] > sc[t]) t = k;
  const bt = []; while (t >= 0) { bt.push(t / fps + N2 / 2 / SR); t = bk[t]; }
  bt.reverse();
  const beats = bt.length >= 4 ? bt : Array.from({ length: Math.floor(dur / 0.5) }, (_, i) => i * 0.5);
  prog(0.85, 'Montando a cifra…'); await pausa();
  const bounds = [0, ...beats.filter(b => b > 0.05 && b < dur - 0.05), dur];
  const CH = [], BS = [], EN = []; let enMax = 1e-9;
  for (let i = 0; i < bounds.length - 1; i++) {
    const c = new Array(12).fill(0), b = new Array(12).fill(0); let e = 0, n = 0;
    for (let f = Math.max(0, Math.floor((bounds[i] * SR - N / 2) / H)); f < nF; f++) {
      const tc = (f * H + N / 2) / SR; if (tc < bounds[i]) continue; if (tc >= bounds[i + 1]) break;
      for (let k = 0; k < 12; k++) { c[k] += ch[f * 12 + k]; b[k] += bs[f * 12 + k]; } e += en[f]; n++;
    }
    if (!n) { const f = Math.min(nF - 1, Math.max(0, Math.round((bounds[i] * SR) / H))); for (let k = 0; k < 12; k++) { c[k] = ch[f * 12 + k]; b[k] = bs[f * 12 + k]; } e = en[f]; n = 1; }
    const nc = Math.hypot(...c) || 1, nb = Math.hypot(...b) || 1;
    CH.push(c.map(v => +(v / nc).toFixed(3))); BS.push(b.map(v => +(v / nb).toFixed(3))); EN.push(e / n); if (e / n > enMax) enMax = e / n;
  }
  const tot = new Array(12).fill(0); CH.forEach((c, i) => c.forEach((v, k) => { tot[k] += v * EN[i]; }));
  const KMA = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88], KMI = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
  const corr = (a, b) => { const ma = a.reduce((x, y) => x + y) / 12, mb = b.reduce((x, y) => x + y) / 12; let s = 0, sa = 0, sb = 0; for (let i = 0; i < 12; i++) { s += (a[i] - ma) * (b[i] - mb); sa += (a[i] - ma) ** 2; sb += (b[i] - mb) ** 2; } return s / Math.sqrt(sa * sb || 1); };
  let key = { r: 0, minor: false }, kv = -2;
  for (let r = 0; r < 12; r++) for (const [prof, minor] of [[KMA, false], [KMI, true]]) { const v = corr(tot, prof.map((_, i) => prof[md12(i - r)])); if (v > kv) { kv = v; key = { r, minor }; } }
  prog(1, 'Pronto');
  return { v: 1, dur: +dur.toFixed(3), bpm: Math.round(bpm), key, b: bounds.map(v => +v.toFixed(3)), ch: CH, bs: BS, en: EN.map(v => +(v / enMax).toFixed(3)), pk: peaks.map(v => Math.round(100 * v / pmax)) };
}
// sequência de acordes mais provável (Viterbi sobre as batidas)
function segmentos(an, modo) {
  const quals = modo === 'todos' ? Q_TODOS : Q_BASICO;
  const escala = an.key.minor ? [0, 2, 3, 5, 7, 8, 10, 11] : [0, 2, 4, 5, 7, 9, 11];
  const diat = new Set(escala.map(i => md12(i + an.key.r)));
  const est = [{ r: -1, q: 'N' }];
  for (let r = 0; r < 12; r++) for (const q of quals) {
    const iv = QUAL[q], T = new Array(12).fill(0);
    iv.forEach((d, j) => { T[md12(r + d)] = [1, 1, 0.85, 0.8][j]; });
    const nt = Math.hypot(...T);
    est.push({ r, q, T: T.map(v => v / nt), bonus: (iv.every(d => diat.has(md12(r + d))) ? 0.03 : 0) - (iv.length > 3 ? 0.02 : 0) });
  }
  const n = an.ch.length, S = est.length, SW = 0.16;
  let prevS = new Float64Array(S); const bp = [];
  for (let i = 0; i < n; i++) {
    const c = an.ch[i], b = an.bs[i], e = an.en[i];
    const em = est.map(s => s.r < 0 ? (e < 0.035 ? 1.2 : 0.25) : c.reduce((a, v, k) => a + v * s.T[k], 0) + 0.15 * b[s.r] + s.bonus - (e < 0.035 ? 0.5 : 0));
    const cur = new Float64Array(S), arg = new Int32Array(S);
    let mx = -Infinity, mi = 0; for (let s = 0; s < S; s++) if (prevS[s] > mx) { mx = prevS[s]; mi = s; }
    for (let s = 0; s < S; s++) { const fica = prevS[s], muda = mx - SW; if (i === 0 || fica >= muda) { cur[s] = (i ? fica : 0) + em[s]; arg[s] = s; } else { cur[s] = muda + em[s]; arg[s] = mi; } }
    bp.push(arg); prevS = cur;
  }
  let s = 0; for (let k = 1; k < S; k++) if (prevS[k] > prevS[s]) s = k;
  const seq = new Array(n); for (let i = n - 1; i >= 0; i--) { seq[i] = s; s = bp[i][s]; }
  const out = [];
  seq.forEach((st, i) => { const l = out[out.length - 1]; if (l && l.s === st) { l.t1 = an.b[i + 1]; l.i1 = i + 1; } else out.push({ s: st, r: est[st].r, q: est[st].q, t0: an.b[i], t1: an.b[i + 1], i0: i, i1: i + 1 }); });
  return out;
}

// ---------- diagramas ----------
const AFIN = { violao: [40, 45, 50, 55, 59, 64], cavaco: [62, 67, 71, 74], bandolim: [55, 62, 69, 76] };
const NOME_INST = { violao: 'Violão', cavaco: 'Cavaquinho', bandolim: 'Bandolim', teclado: 'Teclado' };
const cacheV = new Map();
function voicings(r, q, inst) {
  const chave = inst + r + q; if (cacheV.has(chave)) return cacheV.get(chave);
  const tun = AFIN[inst], nS = tun.length, guit = inst === 'violao', iv = QUAL[q];
  const pcs = iv.map(d => md12(r + d)), need = new Set(pcs), quinta = md12(r + 7), res = new Map();
  for (let base = 0; base <= 9; base++) {
    const lo = base === 0 ? 1 : base, hi = base === 0 ? 4 : base + 3;
    const opts = tun.map((t, si) => { const o = []; if (base <= 2 && need.has(md12(t))) o.push(0); for (let f = lo; f <= hi; f++) if (need.has(md12(t + f))) o.push(f); if (guit && si < 2) o.push(-1); return o; });
    const cur = [];
    (function rec(si) {
      if (si < nS) { for (const f of opts[si]) { cur[si] = f; rec(si + 1); } return; }
      for (let k = 1; k < nS; k++) if (cur[k] === -1 && cur[k - 1] !== -1) return;
      const soando = cur.map((f, k) => f < 0 ? null : tun[k] + f).filter(v => v !== null);
      if (soando.length < Math.min(3, nS)) return;
      const tem = new Set(soando.map(md12)), falta = pcs.filter(p => !tem.has(p));
      if (falta.length > 1 || (falta.length === 1 && (falta[0] !== quinta || iv.length < 4 && nS > 4))) return;
      const baixo = md12(Math.min(...soando));
      if (guit && baixo !== md12(r)) return;
      const fr = cur.filter(f => f > 0); const minF = fr.length ? Math.min(...fr) : 0, maxF = fr.length ? Math.max(...fr) : 0;
      if (maxF - minF > 3) return;
      let dedos = fr.length; const naMin = fr.filter(f => f === minF).length, abertos = cur.filter(f => f === 0).length;
      if (dedos > 4) { if (naMin < 2 || abertos) return; dedos -= naMin - 1; if (dedos > 4) return; }
      const mudos = cur.filter(f => f === -1).length;
      const custo = (maxF - minF) + minF * 0.45 + mudos * 0.5 + falta.length * 1.4 + (baixo !== md12(r) ? 1.2 : 0) - (base === 0 ? abertos * 0.25 : 0);
      const k = cur.join(',');
      if (!res.has(k) || res.get(k).custo > custo) res.set(k, { f: cur.slice(), custo });
    })(0);
  }
  const lista = [...res.values()].sort((a, b) => a.custo - b.custo), sel = [];
  for (const v of lista) { if (sel.length >= 5) break; const mn = Math.min(...v.f.filter(f => f > 0), 99); if (!sel.some(s => Math.min(...s.f.filter(f => f > 0), 99) === mn && s.f.filter(f => f === -1).length === v.f.filter(f => f === -1).length)) sel.push(v); }
  cacheV.set(chave, sel); return sel;
}
const grafia = r => { const n = nomeAc(r, ''); return n.includes('#') ? N_SUS : n.includes('b') ? N_BEM : (bemol ? N_BEM : N_SUS); };
function svgBraco(v, inst, raiz, cor = '#12a58b', tinta = '#ffffff') {
  const NM = grafia(raiz), tun = AFIN[inst], nS = tun.length, fr = v.f.filter(f => f > 0), minF = fr.length ? Math.min(...fr) : 1, maxF = fr.length ? Math.max(...fr) : 1;
  const ini = maxF <= 4 ? 1 : minF, nFr = 4, W = 150, x0 = 26, x1 = 128, y0 = 30, dy = 26, dx = (x1 - x0) / (nS - 1), H = y0 + nFr * dy + 26;
  let g = '';
  for (let k = 0; k <= nFr; k++) g += `<line x1="${x0}" x2="${x1}" y1="${y0 + k * dy}" y2="${y0 + k * dy}" stroke="currentColor" stroke-opacity=".45" stroke-width="${k === 0 && ini === 1 ? 4 : 1}"/>`;
  for (let s = 0; s < nS; s++) g += `<line x1="${x0 + s * dx}" x2="${x0 + s * dx}" y1="${y0}" y2="${y0 + nFr * dy}" stroke="currentColor" stroke-opacity=".55"/>`;
  if (ini > 1) g += `<text x="${x0 - 8}" y="${y0 + dy / 2 + 4}" text-anchor="end" font-size="12" fill="currentColor">${ini}ª</text>`;
  const naMin = v.f.map((f, s) => f === minF ? s : -1).filter(s => s >= 0);
  if (fr.length > 4 && naMin.length >= 2) { const a = naMin[0], b = nS - 1, y = y0 + (minF - ini + 0.5) * dy; g += `<rect x="${x0 + a * dx - 9}" y="${y - 9}" width="${(b - a) * dx + 18}" height="18" rx="9" fill="${cor}"/>`; }
  v.f.forEach((f, s) => {
    const x = x0 + s * dx;
    if (f === -1) g += `<text x="${x}" y="${y0 - 10}" text-anchor="middle" font-size="14" fill="currentColor">×</text>`;
    else if (f === 0) g += `<circle cx="${x}" cy="${y0 - 14}" r="5" fill="none" stroke="currentColor" stroke-width="1.5"/>`;
    else g += `<circle cx="${x}" cy="${y0 + (f - ini + 0.5) * dy}" r="9" fill="${cor}"/>`;
    if (f >= 0) g += `<text x="${x}" y="${H - 6}" text-anchor="middle" font-size="11" fill="currentColor">${NM[md12(tun[s] + f)]}</text>`;
  });
  return `<svg viewBox="0 0 ${W} ${H}">${g}</svg>`;
}
function svgTeclas(r, q, cor = '#12a58b') {
  const NM = grafia(r), notas = QUAL[q].map(d => 48 + md12(r) + d), W = 150, H = 96, brancas = [];
  for (let m = 48; m < 72; m++) if (![1, 3, 6, 8, 10].includes(m % 12)) brancas.push(m);
  const w = W / brancas.length; let g = '', pretas = '';
  brancas.forEach((m, i) => {
    const on = notas.includes(m); g += `<rect x="${i * w}" y="8" width="${w - 1}" height="66" rx="1" fill="${on ? cor : '#ffffff'}" stroke="#a9bab4"/>`; if (on) g += `<text x="${i * w + w / 2}" y="90" text-anchor="middle" font-size="10" fill="currentColor">${NM[m % 12]}</text>`;
    if ([0, 2, 5, 7, 9].includes(m % 12) && m + 1 < 72) { const on2 = notas.includes(m + 1); pretas += `<rect x="${(i + 1) * w - w * 0.3}" y="8" width="${w * 0.6}" height="40" rx="1" fill="${on2 ? cor : '#2d3f3a'}"/>`; if (on2) pretas += `<text x="${(i + 1) * w}" y="90" text-anchor="middle" font-size="10" fill="currentColor">${NM[(m + 1) % 12]}</text>`; }
  });
  return `<svg viewBox="0 0 ${W} ${H}">${g}${pretas}</svg>`;
}

// ---------- tela ----------
const nomeExport = s => { const som = s.r + CF.tom, forma = som - CF.capo; return CF.capo && CF.inst !== 'teclado' ? nomeAc(forma, s.q) : nomeAc(som, s.q); };
function rotulos() {
  if (!CF.an) return;
  const k = { r: CF.an.key.r + CF.tom, minor: CF.an.key.minor };
  bemol = k.minor ? [2, 7, 0, 5, 10, 3].includes(md12(k.r)) : [5, 10, 3, 8, 1].includes(md12(k.r));
  $('cfTitulo').textContent = CF.titulo || 'Música';
  $('cfMeta').textContent = `Tom ${nomeTom(k)} · ${CF.an.bpm} bpm · ${mmss(CF.an.dur)}` + (CF.capo ? ` · capotraste na ${CF.capo}ª casa` : '');
  $('capoV').textContent = CF.capo; $('tomV').textContent = (CF.tom > 0 ? '+' : '') + CF.tom;
  $('cfD').textContent = mmss(CF.an.dur);
  if (CF.vista === 'letra') desenhaLetra();
}
function recalcula() {
  if (!CF.an) return;
  const nb = CF.an.b.length - 1, lab = new Array(nb).fill(null);
  segmentos(CF.an, CF.modo).forEach(sg => { for (let i = sg.i0; i < sg.i1; i++) lab[i] = [sg.r, sg.q, false]; });
  (CF.an.fix || []).forEach(f => { for (let i = Math.max(0, f.a); i < Math.min(nb, f.b); i++) lab[i] = [f.r, f.q, true]; });
  const segs = [];
  lab.forEach((l, i) => { if (!l) return; const u = segs[segs.length - 1]; if (u && u.r === l[0] && u.q === l[1] && u.i1 === i) { u.t1 = CF.an.b[i + 1]; u.i1 = i + 1; u.fix = u.fix || l[2]; } else segs.push({ r: l[0], q: l[1], t0: CF.an.b[i], t1: CF.an.b[i + 1], i0: i, i1: i + 1, fix: l[2] }); });
  CF.segs = segs.filter(sg => sg.r >= 0);
  // tom relativo (ex.: Dó maior x Lá menor): vence o tônico que mais soa, com peso extra no primeiro e no último acorde
  const k = CF.an.key, rel = k.minor ? { r: md12(k.r + 3), minor: false } : { r: md12(k.r + 9), minor: true }, nS = CF.segs.length;
  const peso = kk => CF.segs.reduce((a, s, i) => a + (md12(s.r) === kk.r && (s.q === 'm' || s.q === 'm7') === kk.minor && ['', 'm', '7M', 'm7'].includes(s.q) ? (s.t1 - s.t0) * (i === 0 || i === nS - 1 ? 2 : 1) : 0), 0);
  if (peso(rel) > peso(k) * 1.15) CF.an.key = rel;
  CF.idx = -2; rotulos(); diag(true);
}
const tempo = () => cfA.currentTime || 0;
function segEm(t) { let lo = 0, hi = CF.segs.length - 1, r = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (CF.segs[m].t0 <= t + 1e-3) { r = m; lo = m + 1; } else hi = m - 1; } return r >= 0 ? r : 0; }
function diag(forca) {
  const t = tempo(); let i = CF.segs.length ? segEm(t) : -1;
  const vazio = i >= 0 && (t >= CF.segs[i].t1 + 0.25 || t < CF.segs[i].t0 - 0.25);
  const chave = vazio ? i + 0.5 : i;
  if (chave === CF.idx && !forca) return; CF.idx = chave;
  const box = $('cfDiag'); box.innerHTML = '';
  if (vazio) {
    if (t < CF.segs[i].t0) i--;
    [i, null, i + 1].forEach((j, pos) => {
      const card = document.createElement('div'); card.className = 'dg' + (pos === 1 ? ' atual nc' : '');
      if (pos === 1) { card.innerHTML = '<b>N.C.</b><small>sem acorde</small>'; box.append(card); return; }
      const s = CF.segs[j]; if (!s) { card.classList.add('vazio'); box.append(card); return; }
      card.innerHTML = '<b></b><small></small>'; card.querySelector('b').textContent = nomeExport(s); card.querySelector('small').textContent = grau(s.r, s.q, CF.an.key); box.append(card);
    });
    return;
  }
  [i - 1, i, i + 1].forEach((j, pos) => {
    const card = document.createElement('div'); card.className = 'dg' + (pos === 1 ? ' atual' : '');
    const s = CF.segs[j]; if (!s) { card.classList.add('vazio'); box.append(card); return; }
    const som = s.r + CF.tom, forma = som - CF.capo, nome = nomeAc(som, s.q), nomeF = nomeAc(forma, s.q);
    const b = document.createElement('b'); b.textContent = CF.capo && CF.inst !== 'teclado' ? nomeF : nome;
    const sm = document.createElement('small'); sm.textContent = CF.capo && CF.inst !== 'teclado' ? 'soa ' + nome : grau(s.r, s.q, CF.an.key);
    card.append(b, sm);
    if (CF.inst === 'teclado') card.insertAdjacentHTML('beforeend', svgTeclas(som, s.q));
    else {
      const vs = voicings(md12(forma), s.q, CF.inst), ch = CF.inst + md12(forma) + s.q, k = (CF.alt[ch] || 0) % Math.max(1, vs.length);
      if (vs.length) { card.insertAdjacentHTML('beforeend', svgBraco(vs[k], CF.inst, forma)); const al = document.createElement('div'); al.className = 'alts'; al.innerHTML = vs.map((_, n) => `<i class="${n === k ? 'on' : ''}"></i>`).join(''); card.append(al); card.title = 'Toque para ver outra posição'; card.onclick = () => { CF.alt[ch] = k + 1; diag(true); }; }
      else { const p = document.createElement('small'); p.textContent = 'sem posição simples'; card.append(p); }
    }
    const cb = document.createElement('button'); cb.className = 'dg-ed'; cb.type = 'button'; cb.textContent = 'Corrigir'; cb.setAttribute('aria-label', 'Corrigir o acorde ' + nome);
    cb.onclick = ev => { ev.stopPropagation(); abreEditor(s); };
    card.append(cb); box.append(card);
  });
}
function linha() {
  const box = $('cfLinha'), cv = $('cfCanvas'), W = box.clientWidth, H = box.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
  if (!W || !H) return;
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = tc('#fbfdfc', '#15211e'); g.fillRect(0, 0, W, H);
  if (!CF.an) return;
  const pps = W < 600 ? 58 : 84, t = tempo(), X = s => W / 2 + (s - t) * pps, tA = t - W / 2 / pps, tB = t + W / 2 / pps;
  g.font = '11px Jost,sans-serif'; g.fillStyle = tc('#7a8f89', '#8ea49e'); g.strokeStyle = tc('#c3d1cc', '#33463f'); g.lineWidth = 1;
  for (let s = Math.max(0, Math.floor(tA)); s <= tB; s++) { const x = X(s); g.beginPath(); g.moveTo(x, 0); g.lineTo(x, s % 5 ? 6 : 12); g.stroke(); if (s % (pps < 70 ? 2 : 1) === 0) g.fillText(mmss(s), x + 4, 13); }
  g.strokeStyle = 'rgba(23,48,42,.06)';
  for (const b of CF.an.b) if (b >= tA && b <= tB) { const x = X(b); g.beginPath(); g.moveTo(x, 20); g.lineTo(x, H); g.stroke(); }
  const yC = 24, hC = Math.min(72, H * 0.42);
  let atual = CF.segs.length ? segEm(t) : -1;
  if (atual >= 0 && (t >= CF.segs[atual].t1 + 0.25 || t < CF.segs[atual].t0 - 0.25)) atual = -1;
  CF.segs.forEach((s, i) => {
    if (s.t1 < tA || s.t0 > tB) return;
    const x0 = X(s.t0) + 2, x1 = X(s.t1) - 2; if (x1 - x0 < 4) return;
    g.fillStyle = i === atual ? '#12a58b' : tc('#e6efec', '#22332e'); g.beginPath(); (g.roundRect ? g.roundRect(x0, yC, x1 - x0, hC, 10) : g.rect(x0, yC, x1 - x0, hC)); g.fill();
    g.save(); g.beginPath(); g.rect(x0, yC, x1 - x0, hC); g.clip();
    const lx = Math.max(x0 + 8, Math.min(8, x1 - 60));
    g.fillStyle = i === atual ? '#ffffff' : tc('#17302a', '#e3eeea'); g.font = `600 ${hC > 60 ? 22 : 18}px Jost,sans-serif`;
    g.fillText(nomeExport(s), lx, yC + hC * 0.48);
    g.font = '12px Jost,sans-serif'; g.fillStyle = i === atual ? '#e3fbf5' : tc('#5b706a', '#9db2ab'); g.fillText(grau(s.r, s.q, CF.an.key) + (s.fix ? ' ✎' : ''), lx, yC + hC * 0.82);
    g.restore();
  });
  const yW = yC + hC + 8, hW = H - yW - 6, mid = yW + hW / 2, pk = CF.an.pk || [];
  for (let i = Math.max(0, Math.floor(tA * 20)); i < Math.min(pk.length, tB * 20); i++) {
    const x = X(i / 20), a = pk[i] / 100 * hW / 2;
    g.fillStyle = i / 20 < t ? '#1fc7a4' : tc('#c8d6d1', '#3a4d47'); g.fillRect(x, mid - a, Math.max(1.5, pps / 20 - 1.5), a * 2 || 1);
  }
  if (CF.loop) { g.fillStyle = 'rgba(227,169,28,.16)'; const a = X(CF.loopA), b = CF.loop === 2 ? X(CF.loopB) : X(t); g.fillRect(Math.min(a, b), 20, Math.abs(b - a), H - 20); }
  g.fillStyle = '#ef5b4c'; g.fillRect(W / 2 - 1, 18, 2, H - 18);
}
function quadro() {
  letraSegue();
  if (CF.loop === 2 && !cfA.paused && cfA.currentTime >= CF.loopB) cfA.currentTime = CF.loopA;
  if (CF.vista === 'faixa') linha();
  diag(false);
  if (CF.an && !arrastaSeek) { $('cfSeek').value = Math.round(1000 * (cfA.currentTime || 0) / CF.an.dur); $('cfT').textContent = mmss(cfA.currentTime || 0); }
}
function laco() { try { quadro(); } catch (e) { console.error(e); } if (!cfA.paused) CF.raf = requestAnimationFrame(laco); }
const icone = () => { $('cfPlayIco').innerHTML = !cfA.paused ? '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>' : '<path d="M7 4l14 8-14 8z"/>'; $('cfPlay').setAttribute('aria-label', cfA.paused ? 'Tocar' : 'Pausar'); };
function ligaPlayer() {
  cfA.addEventListener('timeupdate', () => { try { quadro(); } catch (e) {} });
  cfA.addEventListener('play', () => { cancelAnimationFrame(CF.raf); CF.raf = requestAnimationFrame(laco); icone(); });
  cfA.addEventListener('pause', icone); cfA.addEventListener('ended', icone);
  cfA.addEventListener('seeked', () => { try { quadro(); } catch (e) {} });
}
ligaPlayer();
// Tom: com Tom ≠ 0 o som passa pelo Tone.PitchShift; com Tom 0 volta ao player simples
let fonte = null, shift = null;
function novoPlayer() {
  const v = document.createElement('audio'); v.id = 'cfAudio'; v.preload = 'auto'; v.setAttribute('playsinline', '');
  const src = cfA.getAttribute('src'), t = cfA.currentTime || 0, rate = cfA.playbackRate || 1;
  try { cfA.pause(); } catch (e) {}
  cfA.replaceWith(v); cfA = v; fonte = null; ligaPlayer();
  if (src) { v.src = src; v.addEventListener('loadedmetadata', () => { try { v.currentTime = t; } catch (e) {} }, { once: true }); }
  v.playbackRate = rate; v.preservesPitch = true; v.webkitPreservesPitch = true; icone();
}
function rotaAudio() {
  if (!CF.tom) { if (fonte) novoPlayer(); return; }
  try {
    const ctx = Tone.getContext().rawContext;
    if (!fonte) { fonte = ctx.createMediaElementSource(cfA); shift = shift || new Tone.PitchShift({ pitch: 0, windowSize: 0.06 }).toDestination(); }
    fonte.disconnect(); Tone.connect(fonte, shift); shift.pitch = CF.tom;
  } catch (e) { msg('Este navegador não permite mudar o tom do áudio; só a cifra foi transposta.'); }
}
function progresso(p, txt) { $('cfProg').hidden = false; $('cfVazio').hidden = true; $('cfProgBar').style.width = Math.round(p * 100) + '%'; if (txt) $('cfProgTxt').textContent = txt; }
function mostra(an, titulo, url) {
  CF.an = an; CF.titulo = titulo; CF.tom = 0; CF.capo = 0; CF.loop = 0; $('cfLoop').setAttribute('aria-pressed', 'false'); $('cfLoop').textContent = 'Loop';
  if (fonte) novoPlayer();
  if (CF.url) URL.revokeObjectURL(CF.url); CF.url = url || null;
  if (url) cfA.src = url; else cfA.removeAttribute('src');
  cfA.playbackRate = +$('cfVel').value; cfA.preservesPitch = true; cfA.webkitPreservesPitch = true;
  $('cfProg').hidden = true; $('cfVazio').hidden = true; $('cfSeek').value = 0; $('cfT').textContent = '0:00';
  recalcula(); vistaBotoes(); trocaVista(letraTem() ? 'letra' : 'faixa'); icone();
  requestAnimationFrame(() => { linha(); diag(true); });
}
// WAV mono 22 kHz para guardar (~10 MB por 4 min)
async function audioLeve(ab) { return wav([await renderiza(ab, 22050)], 22050); }
async function decodifica(buf) { return new Promise((ok, err) => { const r = new OAC(1, 1, 44100).decodeAudioData(buf.slice(0), ok, err); if (r && r.then) r.then(ok, err); }); }

Cifra.processa = async function (blob, nome, exemplo) {
  App.mostra('telaCifra'); cfA.pause(); CF.item = null; CF.an = null; $('cfLetra').hidden = true; $('cfLinha').hidden = false; $('cfDiag').innerHTML = '';
  const titulo = String(nome || 'Música').replace(/\.[^.]+$/, '').slice(0, 120);
  $('cfTitulo').textContent = titulo; $('cfMeta').textContent = 'Analisando…';
  try {
    if (blob.size > 60 * 1048576) throw new Error(`arquivo grande demais (${(blob.size / 1048576).toFixed(0)} MB). O limite é 60 MB.`);
    progresso(0.02, 'Lendo o áudio…');
    const buf = await blob.arrayBuffer(), hash = exemplo ? 'exemplo' : await hashBuf(buf);
    let ab;
    try { ab = await decodifica(buf); } catch (e) { throw new Error('não consegui ler o áudio deste arquivo. Tente MP3, M4A, WAV ou um vídeo MP4.'); }
    if (ab.duration > 15 * 60) throw new Error('o arquivo tem mais de 15 minutos. Envie só a música.');
    if (!exemplo) {
      const ja = (await Bib.todos()).find(i => i.tipo === 'cifra' && (i.arqHash === hash || (Math.abs((i.dur || 0) - ab.duration) < 0.4 && i.titulo === titulo)));
      if (ja) { if (ja.excluido) { ja.excluido = null; await Armazem.bibGravar(ja); } await Cifra.abre(ja); msg('Esta música já estava na biblioteca: abri a cifra salva.'); return; }
    }
    progresso(0.05, 'Preparando o áudio…');
    const leve = await audioLeve(ab);
    const an = await analisaAudio(ab, progresso);
    an.hash = hash;
    const url = URL.createObjectURL(new Blob([leve], { type: 'audio/wav' }));
    if (!exemplo) {
      const audioId = 'c' + hash;
      await Armazem.gravarAudio({ id: audioId, buf: leve, tipo: 'audio/wav', nome: nome || titulo });
      const agora = Date.now();
      const it = { id: novoId('b'), tipo: 'cifra', titulo, arquivo: String(nome || '').slice(0, 140), origem: 'Cifra de áudio', criado: agora, aberto: agora, editado: agora, dur: an.dur, tom: nomeTom(an.key), letra: false, arqHash: hash, audioId, conteudo: JSON.stringify(an), versoes: [] };
      await Armazem.bibGravar(it); CF.item = it;
      mostra(an, titulo, url);
      it.tom = nomeTom(CF.an.key); Armazem.bibGravar(it).catch(() => {});
      msg('Cifra pronta e salva na biblioteca. Toque em “Corrigir” num acorde para ajustar.');
    } else { mostra(an, titulo, url); msg('Exemplo: progressão em Sol menor sintetizada no app. Em Ajustes, use “Todos” para ver as tétrades.'); }
  } catch (e) {
    $('cfProg').hidden = true; $('cfVazio').hidden = false; $('cfMeta').textContent = '';
    msg('Não foi possível analisar: ' + (e && e.message || e), true);
  }
};
Cifra.abre = async function (it) {
  App.mostra('telaCifra'); cfA.pause();
  let an; try { an = JSON.parse(it.conteudo); } catch (e) { msg('Esta cifra está danificada e não pôde ser aberta.', true); return; }
  let url = null;
  if (it.audioId) { try { const r = await Armazem.lerAudio(it.audioId); if (r && r.buf) url = URL.createObjectURL(new Blob([r.buf], { type: r.tipo || 'audio/wav' })); } catch (e) {} }
  CF.item = it;
  mostra(an, it.titulo, url);
  it.aberto = Date.now(); Armazem.bibGravar(it).catch(() => {});
  if (!url) msg('O áudio desta música não está neste aparelho. Toque em “Trocar áudio” nos Ajustes e escolha o arquivo da música.', true);
};
Cifra.exemplo = async function () {
  const SR = 22050, bpm = 92, bt = 60 / bpm, prog = [[7, 'm7'], [0, 'm7'], [5, '7'], [10, '7M'], [3, '7M'], [9, 'm7(b5)'], [2, '7'], [7, 'm']];
  const dur = prog.length * 4 * bt + 1.5, ctx = new OAC(1, Math.ceil(dur * SR), SR);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200; lp.connect(ctx.destination);
  const nota = (m, t0, d, tipo, vol, dest) => { const o = ctx.createOscillator(), gn = ctx.createGain(); o.type = tipo; o.frequency.value = 440 * 2 ** ((m - 69) / 12); gn.gain.setValueAtTime(0, t0); gn.gain.linearRampToValueAtTime(vol, t0 + 0.01); gn.gain.exponentialRampToValueAtTime(vol * 0.25, t0 + d * 0.9); gn.gain.linearRampToValueAtTime(0, t0 + d); o.connect(gn).connect(dest); o.start(t0); o.stop(t0 + d + 0.02); };
  prog.forEach(([r, q], c) => {
    const voz = QUAL[q].map(d => r + d).map(p => 55 + md12(p - 55)).sort((a, b) => a - b);
    for (let b = 0; b < 4; b++) {
      const t0 = 0.3 + (c * 4 + b) * bt;
      voz.forEach((m, k) => nota(m, t0 + k * 0.012, bt * 0.95, 'sawtooth', 0.05, lp));
      if (b % 2 === 0) nota(36 + md12(r), t0, bt * 1.9, 'triangle', 0.35, ctx.destination);
      const o = ctx.createOscillator(), gk = ctx.createGain(); o.frequency.setValueAtTime(130, t0); o.frequency.exponentialRampToValueAtTime(45, t0 + 0.12); gk.gain.setValueAtTime(b % 2 ? 0.35 : 0.6, t0); gk.gain.exponentialRampToValueAtTime(0.001, t0 + 0.18); o.connect(gk).connect(ctx.destination); o.start(t0); o.stop(t0 + 0.2);
    }
  });
  const buf = await ctx.startRendering();
  await Cifra.processa(new Blob([wav([buf.getChannelData(0).map(v => v * 0.9)], SR)], { type: 'audio/wav' }), 'Exemplo · progressão em Sol menor', true);
};
async function trocaAudio(file) {
  if (!file || !CF.item) return;
  try {
    aviso('Lendo o áudio…', true);
    const ab = await decodifica(await file.arrayBuffer());
    if (Math.abs(ab.duration - CF.an.dur) > 3) aviso(`Atenção: este arquivo tem ${mmss(ab.duration)} e a cifra foi feita com ${mmss(CF.an.dur)}. Os acordes podem não bater.`, true);
    const leve = await audioLeve(ab), audioId = CF.item.audioId || 'c' + (CF.an.hash || novoId(''));
    await Armazem.gravarAudio({ id: audioId, buf: leve, tipo: 'audio/wav', nome: file.name });
    CF.item.audioId = audioId; await Armazem.bibGravar(CF.item);
    if (fonte) novoPlayer();
    if (CF.url) URL.revokeObjectURL(CF.url); CF.url = URL.createObjectURL(new Blob([leve], { type: 'audio/wav' })); cfA.src = CF.url;
    if (Math.abs(ab.duration - CF.an.dur) <= 3) aviso('Áudio guardado neste aparelho.');
  } catch (e) { aviso('Não consegui ler este áudio: ' + String(e && e.message || e).slice(0, 80), true); }
}

// ---------- letra com cifra ----------
// an.letra = { texto, tempos: [t por linha cantada], fins: [...], pausas: [t] }
function letraItens(texto) {
  let n = 0;
  return String(texto || '').replace(/\r/g, '').split('\n').map(l => {
    if (/^\s*\[.*\]\s*$/.test(l)) return { k: 'secao', txt: l.trim() };
    if (!l.trim()) return { k: 'branco' };
    return { k: 'linha', txt: l.replace(/\t/g, ' ').replace(/\s+$/, ''), n: n++ };
  });
}
const letraTem = () => !!(CF.an && CF.an.letra && CF.an.letra.texto && (CF.an.letra.tempos || []).some(t => t != null));
function acordesEntre(a, b, inclAtivo) {
  const out = [], ativo = CF.segs.find(s => s.t0 <= a + 0.05 && s.t1 > a);
  if (ativo && inclAtivo) out.push({ t: a, nome: nomeExport(ativo) });
  CF.segs.forEach(s => { if (s.t0 > a + 0.05 && s.t0 < b - 0.05) out.push({ t: s.t0, nome: nomeExport(s) }); });
  return out;
}
function montaLetraCifrada() {
  const L = CF.an.letra, itens = letraItens(L.texto), tempos = L.tempos || [], fins = L.fins || [], pausas = (L.pausas || []).slice().sort((a, b) => a - b);
  const evs = [];
  itens.forEach(it => { if (it.k === 'linha' && tempos[it.n] != null) evs.push({ t: tempos[it.n], k: 'linha', n: it.n }); });
  pausas.forEach(t => evs.push({ t, k: 'pausa' }));
  evs.sort((a, b) => a.t - b.t);
  const fimDe = t => { const e = evs.find(e => e.t > t + 0.01); return e ? e.t : CF.an.dur; };
  const blocos = []; let ultimo = null;
  const linhaInst = (titulo, a, b) => {
    const ac = acordesEntre(a, b, true).map(x => x.nome).filter((nm, i, arr) => i === 0 || nm !== arr[i - 1]);
    if (ac.length) { blocos.push({ k: 'inst', titulo, acordes: ac, t0: a, t1: b }); ultimo = ac[ac.length - 1]; }
  };
  if (evs.length) linhaInst('[Intro]', 0, evs[0].t);
  const pausaUsada = new Set();
  itens.forEach(it => {
    if (it.k === 'secao') { blocos.push({ k: 'secao', txt: it.txt }); return; }
    if (it.k === 'branco') { if (blocos.length && blocos[blocos.length - 1].k !== 'branco') blocos.push({ k: 'branco' }); return; }
    const ts = tempos[it.n];
    if (ts == null) { blocos.push({ k: 'par', acordes: '', letra: it.txt, sem: true }); return; }
    pausas.forEach((tp, i) => { if (!pausaUsada.has(i) && tp < ts) { pausaUsada.add(i); const prox = fimDe(tp); if (prox - tp > 1) linhaInst('[Instrumental]', tp, prox); } });
    const prox = fimDe(ts), te = fins[it.n] != null ? Math.min(prox, fins[it.n] + 0.4) : prox, letra = it.txt, len = letra.length || 1;
    const ac = acordesEntre(ts, te, true).filter((x, i) => !(i === 0 && x.nome === ultimo && x.t === ts));
    let linhaAc = '', fimAnt = -1;
    ac.forEach(x => {
      let k = Math.round((x.t - ts) / Math.max(0.5, te - ts) * len);
      if (k < len) { while (k > 0 && letra[k - 1] !== ' ') k--; } else k = Math.max(len + 1, k > len ? len + 1 : k);
      if (k <= fimAnt) { k = fimAnt + 1; while (k < len && k > 0 && letra[k - 1] !== ' ') k++; }
      k = Math.max(k, fimAnt + 1);
      linhaAc = linhaAc.padEnd(k, ' ') + x.nome; fimAnt = k + x.nome.length; ultimo = x.nome;
    });
    blocos.push({ k: 'par', acordes: linhaAc, letra, t0: ts, t1: te, n: it.n });
    if (fins[it.n] != null && prox - te > 3) linhaInst(prox < CF.an.dur - 0.5 ? '[Instrumental]' : '[Final]', te, prox);
  });
  pausas.forEach((tp, i) => { if (!pausaUsada.has(i)) linhaInst('[Final]', tp, fimDe(tp)); });
  return blocos;
}
function quebraPar(ac, le, max) {   // quebra acorde/letra em pedaços sem cortar palavras nem acordes
  const out = [];
  while (Math.max(ac.length, le.length) > max) {
    let k = max;
    while (k > max * 0.4 && !((le[k] === ' ' || k >= le.length) && (ac[k - 1] === ' ' || ac[k - 1] === undefined || ac[k] === undefined || ac[k] === ' '))) k--;
    if (k <= max * 0.4) k = max;
    out.push([ac.slice(0, k).replace(/\s+$/, ''), le.slice(0, k).replace(/\s+$/, '')]);
    ac = ac.slice(k).replace(/^ /, ''); le = le.slice(k).replace(/^ /, '');
    if (!le.trim() && !ac.trim()) break;
  }
  out.push([ac, le]);
  return out;
}
function largCaracter() {
  const s = document.createElement('span'); s.className = 'lc-mono'; s.style.cssText = 'position:absolute;visibility:hidden;white-space:pre'; s.textContent = 'M'.repeat(40);
  $('cfLetra').append(s); const w = s.getBoundingClientRect().width / 40; s.remove(); return w || 9;
}
let blocosLetra = [], letraAtual = -1;
function desenhaLetra() {
  const box = $('cfLetra'); box.innerHTML = '';
  if (!letraTem()) { box.innerHTML = '<p class="lc-vazia">A letra ainda não foi sincronizada. Toque no botão de letra no topo para colar e sincronizar.</p>'; return; }
  blocosLetra = montaLetraCifrada(); letraAtual = -1;
  const max = Math.max(18, Math.floor((box.clientWidth - 32) / largCaracter())), frag = document.createDocumentFragment();
  blocosLetra.forEach((b, i) => {
    const d = document.createElement('div'); d.className = 'lc-b lc-' + b.k; d.dataset.i = i;
    if (b.k === 'secao') d.textContent = b.txt;
    else if (b.k === 'inst') { const t = document.createElement('span'); t.className = 'lc-tit'; t.textContent = b.titulo + ' '; const a = document.createElement('span'); a.className = 'lc-ac'; a.textContent = b.acordes.join('   '); d.append(t, a); }
    else if (b.k === 'par') quebraPar(b.acordes, b.letra, max).forEach(([ac, le]) => {
      if (ac.trim()) { const a = document.createElement('div'); a.className = 'lc-ac lc-mono'; a.textContent = ac; d.append(a); }
      const l = document.createElement('div'); l.className = 'lc-le lc-mono' + (b.sem ? ' lc-sem' : ''); l.textContent = le || ' '; d.append(l);
    });
    if (b.t0 != null) d.onclick = () => { if (d.dataset.editando) return; cfA.currentTime = Math.max(0, b.t0 - 0.3); };
    if (b.k === 'par') {
      let tm = 0;
      d.addEventListener('pointerdown', () => { tm = setTimeout(() => editaLinha(d, b), 600); });
      ['pointerup', 'pointerleave', 'pointercancel', 'pointermove'].forEach(ev => d.addEventListener(ev, e => { if (ev !== 'pointermove' || Math.abs(e.movementY) > 3) clearTimeout(tm); }));
    }
    frag.append(d);
  });
  box.append(frag);
}
function editaLinha(d, b) {
  if (d.dataset.editando) return;
  d.dataset.editando = '1'; cfA.pause();
  const inp = document.createElement('textarea'); inp.className = 'lc-edit'; inp.value = b.letra; inp.rows = 2;
  d.replaceChildren(inp); inp.focus();
  inp.addEventListener('blur', () => {
    const novo = inp.value.replace(/\s+/g, ' ').trim();
    if (novo && novo !== b.letra && b.n != null) {
      let n = 0; CF.an.letra.texto = CF.an.letra.texto.split('\n').map(l => { if (!l.trim() || /^\s*\[.*\]\s*$/.test(l)) return l; return n++ === b.n ? novo : l; }).join('\n');
      grava();
    }
    desenhaLetra();
  });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); } if (e.key === 'Escape') { inp.value = b.letra; inp.blur(); } });
}
function letraSegue() {
  if (CF.vista !== 'letra' || !blocosLetra.length) return;
  const t = tempo(); let i = -1;
  blocosLetra.forEach((b, k) => { if (b.t0 != null && t >= b.t0 && t < b.t1) i = k; });
  if (i === letraAtual) return;
  const box = $('cfLetra'); box.querySelector('.lc-on')?.classList.remove('lc-on'); letraAtual = i;
  const el = i >= 0 ? box.querySelector(`[data-i="${i}"]`) : null;
  if (el) { el.classList.add('lc-on'); box.scrollTo({ top: el.offsetTop - box.clientHeight * 0.3, behavior: 'smooth' }); }
}
function trocaVista(v) {
  CF.vista = v;
  document.querySelectorAll('#cfVista button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v));
  $('cfLinha').hidden = v === 'letra'; $('cfLetra').hidden = v !== 'letra';
  if (v === 'letra') desenhaLetra(); else requestAnimationFrame(linha);
}
function vistaBotoes() { $('cfVista').hidden = !letraTem(); if (!letraTem() && CF.vista === 'letra') trocaVista('faixa'); }
document.querySelectorAll('#cfVista button').forEach(b => b.addEventListener('click', () => trocaVista(b.dataset.v)));
new ResizeObserver(() => { if ($('telaCifra').hidden) return; if (CF.vista === 'letra') desenhaLetra(); else linha(); }).observe($('cfMeio'));

$('cfLetraBtn').addEventListener('click', () => {
  if (!CF.an) { msg('Carregue uma música primeiro.'); return; }
  cfA.pause();
  $('leTexto').value = CF.an.letra?.texto || '';
  $('leSync').textContent = letraTem() ? 'Salvar e sincronizar de novo' : 'Salvar e sincronizar';
  $('leSoSalvar').hidden = !letraTem(); $('leMsg').textContent = '';
  abreFolha('folhaCfLetra');
});
function leGuarda() {
  const txt = $('leTexto').value.replace(/\s+$/, '');
  if (!txt.trim()) { $('leMsg').textContent = 'Cole a letra da música no campo acima.'; return false; }
  const antes = CF.an.letra || {}, nA = letraItens(antes.texto).filter(i => i.k === 'linha').length, nN = letraItens(txt).filter(i => i.k === 'linha').length;
  CF.an.letra = { ...antes, texto: txt, tempos: nA === nN ? (antes.tempos || []) : [], fins: nA === nN ? (antes.fins || []) : [], pausas: nA === nN ? (antes.pausas || []) : [] };
  return true;
}
$('leSoSalvar').addEventListener('click', () => { if (!leGuarda()) return; fechaFolhas(); grava(); vistaBotoes(); if (letraTem()) trocaVista('letra'); });
$('leSync').addEventListener('click', () => { if (!leGuarda()) return; fechaFolhas(); syAbre(); });

// sincronizar: marcar o começo de cada linha enquanto a música toca
const SY = { linhas: [], i: 0, hist: [] };
function syAbre() {
  SY.linhas = letraItens(CF.an.letra.texto).filter(i => i.k === 'linha');
  CF.an.letra.tempos = []; CF.an.letra.pausas = []; CF.an.letra.fins = []; SY.i = 0; SY.hist = [];
  trocaVista('faixa'); abreFolha('folhaCfSync'); syMostra();
}
function syMostra() {
  const a = SY.linhas[SY.i], p = SY.linhas[SY.i + 1];
  $('syAtual').textContent = a ? a.txt : 'Todas as linhas foram marcadas. Toque em Concluir.';
  $('syProx').textContent = p ? 'Depois: ' + p.txt : '';
  $('syConta').textContent = `Linha ${Math.min(SY.i + 1, SY.linhas.length)} de ${SY.linhas.length}`;
  $('syMarca').disabled = !a;
  $('syPlay').textContent = cfA.paused ? (cfA.currentTime > 0.5 ? '▶ Continuar' : '▶ Tocar do início') : '❚❚ Pausar';
}
$('syPlay').addEventListener('click', () => { if (!cfA.getAttribute('src')) { msg('O áudio desta música não está neste aparelho.'); return; } cfA.paused ? cfA.play() : cfA.pause(); setTimeout(syMostra, 50); });
$('syRecomeca').addEventListener('click', () => { CF.an.letra.tempos = []; CF.an.letra.pausas = []; SY.i = 0; SY.hist = []; cfA.currentTime = 0; cfA.play().catch(() => {}); setTimeout(syMostra, 50); });
const syAgora = () => Math.max(0, (cfA.currentTime || 0) - 0.15);   // compensa o tempo de reação do toque
$('syMarca').addEventListener('click', () => { const a = SY.linhas[SY.i]; if (!a) return; const t = syAgora(); CF.an.letra.tempos[a.n] = t; SY.hist.push({ k: 'linha', n: a.n, t }); SY.i++; syMostra(); });
$('syPausa').addEventListener('click', () => { const t = syAgora(); CF.an.letra.pausas.push(t); SY.hist.push({ k: 'pausa', t }); $('syProx').textContent = 'Pausa marcada em ' + mmss(t) + '. ' + ($('syProx').textContent || ''); });
$('syDesf').addEventListener('click', () => {
  const h = SY.hist.pop(); if (!h) return;
  if (h.k === 'linha') { delete CF.an.letra.tempos[h.n]; SY.i = SY.linhas.findIndex(l => l.n === h.n); }
  else CF.an.letra.pausas.splice(CF.an.letra.pausas.lastIndexOf(h.t), 1);
  cfA.currentTime = Math.max(0, h.t - 3); syMostra();
});
$('syFim').addEventListener('click', () => {
  cfA.pause(); fechaFolhas();
  CF.an.letra.tempos = Array.from({ length: SY.linhas.length }, (_, k) => CF.an.letra.tempos[k] ?? null);
  grava(); vistaBotoes();
  if (letraTem()) { trocaVista('letra'); msg('Letra sincronizada. Toque numa linha para ir até ela; toque e segure para corrigir o texto.'); }
});
document.addEventListener('keydown', e => {
  if ($('folhaCfSync').hidden || e.target.closest('input,textarea,select')) return;
  if (e.key === 'Enter' || e.code === 'Space') { e.preventDefault(); e.stopImmediatePropagation(); $('syMarca').click(); }
}, true);

// ---------- correção manual de acordes ----------
const ED_Q = [['', 'maior'], ['m', 'm'], ['7', '7'], ['m7', 'm7'], ['7M', '7M'], ['°', '°'], ['+', '+'], ['sus4', 'sus4'], ['m7(b5)', 'm7(b5)'], ['N', 'sem acorde']];
let ED = null, edSynth = null;
function abreEditor(seg) {
  if (!seg || !CF.an) return;
  cfA.pause();
  const t = cfA.currentTime || 0; let k = -1, dk = 1e9;
  for (let i = seg.i0 + 1; i < seg.i1; i++) { const d = Math.abs(CF.an.b[i] - t); if (d < dk) { dk = d; k = i; } }
  const dentro = t > seg.t0 + 0.2 && t < seg.t1 - 0.2 && k > 0;
  ED = { seg, r: md12(seg.r + CF.tom), q: seg.q, esc: 'todo', k: dentro ? k : -1 };
  const iguais = CF.segs.filter(s => s !== seg && s.r === seg.r && s.q === seg.q).length;
  $('edInfo').textContent = `${mmss(seg.t0)}–${mmss(seg.t1)} · detectado: ${nomeAc(seg.r + CF.tom, seg.q)}` + (seg.fix ? ' (já corrigido)' : '');
  $('edEscBox').hidden = !dentro;
  document.querySelectorAll('#edEsc button').forEach(b => b.setAttribute('aria-pressed', b.dataset.e === 'todo'));
  $('edIgLbl').hidden = !iguais; $('edIg').checked = false;
  $('edIgTxt').textContent = (iguais > 1 ? `Trocar também os outros ${iguais} blocos com ` : 'Trocar também o outro bloco com ') + nomeAc(seg.r + CF.tom, seg.q);
  $('edRest').hidden = !seg.fix;
  desenhaEd(); abreFolha('folhaCfEd');
}
function desenhaEd() {
  const nomes = bemol ? N_BEM : N_SUS;
  $('edRaiz').innerHTML = nomes.map((n, i) => `<button type="button" data-r="${i}" aria-pressed="${ED.r === i && ED.q !== 'N'}">${n}</button>`).join('');
  $('edQual').innerHTML = ED_Q.map(([q, t]) => `<button type="button" data-q="${q}" aria-pressed="${ED.q === q}">${t}</button>`).join('');
  $('edNome').textContent = ED.q === 'N' ? 'N.C.' : nomeAc(ED.r, ED.q);
  $('edOuvir').disabled = ED.q === 'N';
}
$('edRaiz').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; ED.r = +b.dataset.r; if (ED.q === 'N') ED.q = ''; desenhaEd(); });
$('edQual').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; ED.q = b.dataset.q; desenhaEd(); });
$('edEsc').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; ED.esc = b.dataset.e; document.querySelectorAll('#edEsc button').forEach(x => x.setAttribute('aria-pressed', x === b)); });
$('edOuvir').addEventListener('click', async () => {
  if (!ED || ED.q === 'N') return;
  desbloqueiaSom();
  try {
    await Tone.start();
    edSynth = edSynth || new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'triangle8' }, envelope: { attack: 0.004, decay: 0.9, sustain: 0.2, release: 0.8 } }).toDestination();
    const notas = [36 + ED.r, ...QUAL[ED.q].map(d => 55 + md12(ED.r - 7) + d)], t0 = Tone.now();
    notas.forEach((m, i) => edSynth.triggerAttackRelease(Tone.Frequency(m, 'midi').toFrequency(), 1.4, t0 + i * 0.03, 0.7));
  } catch (er) {}
});
$('edCanc').addEventListener('click', () => { fechaFolhas(); ED = null; });
$('edSalvar').addEventListener('click', () => {
  if (!ED) return;
  const { seg } = ED, r = ED.q === 'N' ? -1 : md12(ED.r - CF.tom), q = ED.q;
  let a = seg.i0, b = seg.i1;
  if (ED.k > 0 && ED.esc === 'antes') b = ED.k; else if (ED.k > 0 && ED.esc === 'depois') a = ED.k;
  const fix = CF.an.fix = CF.an.fix || [];
  fix.push({ a, b, r, q });
  if ($('edIg').checked) CF.segs.filter(s => s !== seg && s.r === seg.r && s.q === seg.q).forEach(s => fix.push({ a: s.i0, b: s.i1, r, q }));
  fechaFolhas(); ED = null; recalcula(); grava('Correção salva.');
});
$('edRest').addEventListener('click', () => {
  if (!ED) return;
  const { seg } = ED;
  CF.an.fix = (CF.an.fix || []).filter(f => f.b <= seg.i0 || f.a >= seg.i1);
  fechaFolhas(); ED = null; recalcula(); grava('Acorde voltou ao automático.');
});
// grava a cifra atual na biblioteca (correções e letra)
let fila = Promise.resolve();
function grava(texto) {
  const it = CF.item;
  if (!it) { msg('Feito. O exemplo não fica salvo; nas suas músicas a alteração vai para a biblioteca.'); return; }
  Bib.guardaVersao(it);
  it.conteudo = JSON.stringify(CF.an); it.editado = Date.now(); it.alterado = true; it.letra = letraTem(); it.tom = nomeTom(CF.an.key);
  fila = fila.then(() => Armazem.bibGravar(it)).then(() => { if (texto) msg(texto); }).catch(() => msg('Não consegui salvar a alteração neste aparelho.', true));
}

// ---------- exportar cifra (PDF / imagem) ----------
const EXP = { W: 1240, H: 1754, M: 84 };
async function svgParaImg(svg, w, h) {
  const s = svg.replace(/currentColor/g, '#222').replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" `);
  const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
  await img.decode(); return img;
}
function acordeNaBatida() { const nb = CF.an.b.length - 1, lab = new Array(nb).fill(null); CF.segs.forEach(s => { for (let i = s.i0; i < s.i1 && i < nb; i++) lab[i] = s; }); return lab; }
async function paginas(comDiagramas, comLetra) {
  const { W, H, M } = EXP, pags = []; let cv, g, y;
  const sans = 'Jost, Helvetica, Arial, sans-serif', ACENTO = '#c8483b';
  const nova = () => { cv = document.createElement('canvas'); cv.width = W; cv.height = H; g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); y = M; pags.push(cv); if (pags.length > 1) { g.fillStyle = '#888'; g.font = `20px ${sans}`; g.fillText(`${CF.titulo} · página ${pags.length}`, M, M - 30); } };
  const cabe = h => { if (y + h > H - M) nova(); };
  nova();
  const k = { r: CF.an.key.r + CF.tom, minor: CF.an.key.minor };
  g.fillStyle = '#111'; g.font = `500 54px ${sans}`;
  let tit = CF.titulo || 'Cifra'; while (g.measureText(tit).width > W - 2 * M && tit.length > 4) tit = tit.slice(0, -2);
  if (tit !== (CF.titulo || 'Cifra')) tit = tit.slice(0, -1) + '…';
  g.fillText(tit, M, y + 40); y += 78;
  g.font = `600 26px ${sans}`; g.fillStyle = ACENTO;
  const info = [`Tom: ${nomeTom(k)}`, `${CF.an.bpm} bpm`, `Duração ${mmss(CF.an.dur)}`];
  if (CF.capo && CF.inst !== 'teclado') info.push(`Capotraste na ${CF.capo}ª casa (acordes na forma)`);
  if (CF.tom) info.push(`Transposto ${CF.tom > 0 ? '+' : ''}${CF.tom} semitom(ns)`);
  g.fillText(info.join('   ·   '), M, y); y += 34;
  g.font = `20px ${sans}`; g.fillStyle = '#777';
  g.fillText('Cifra detectada automaticamente pelo EnsaioLab' + ((CF.an.fix || []).length ? ', com correções manuais' : '') + '. Confira de ouvido.', M, y); y += 22;
  g.fillStyle = '#ddd'; g.fillRect(M, y, W - 2 * M, 2); y += 36;
  if (comDiagramas) {
    const vistos = new Map(); CF.segs.forEach(s => { const n = nomeExport(s); if (!vistos.has(n)) vistos.set(n, s); });
    g.fillStyle = '#111'; g.font = `600 28px ${sans}`; cabe(60);
    g.fillText(`Acordes usados · ${NOME_INST[CF.inst]}`, M, y + 6); y += 34;
    const cols = 6, cw = (W - 2 * M) / cols, ch = CF.inst === 'teclado' ? 170 : 250; let c = 0;
    for (const [nome, s] of vistos) {
      if (c === 0) cabe(ch);
      const x = M + c * cw, som = s.r + CF.tom, forma = som - CF.capo;
      g.fillStyle = '#111'; g.font = `600 26px ${sans}`; g.textAlign = 'center'; g.fillText(nome, x + cw / 2, y + 30); g.textAlign = 'left';
      let svg = null;
      if (CF.inst === 'teclado') svg = svgTeclas(som, s.q, ACENTO);
      else { const vs = voicings(md12(forma), s.q, CF.inst), kk = (CF.alt[CF.inst + md12(forma) + s.q] || 0) % Math.max(1, vs.length); if (vs.length) svg = svgBraco(vs[kk], CF.inst, forma, ACENTO); }
      if (svg) { const vb = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg), sw = cw - 20, sh = sw * (+vb[2] / +vb[1]); try { g.drawImage(await svgParaImg(svg, Math.round(sw), Math.round(sh)), x + 10, y + 40, sw, sh); } catch (e) {} }
      if (++c === cols) { c = 0; y += ch; }
    }
    if (c) y += ch;
    y += 16;
  }
  if (letraTem() && comLetra) {
    const mono = '"JetBrains Mono", "Courier New", monospace', fs = 26;
    try { await document.fonts.load(`700 ${fs}px "JetBrains Mono"`); } catch (e) {}
    g.font = `${fs}px ${mono}`; const cw = g.measureText('MMMMMMMMMM').width / 10, max = Math.floor((W - 2 * M) / cw);
    for (const b of montaLetraCifrada()) {
      if (b.k === 'branco') { y += 20; continue; }
      if (b.k === 'secao') { cabe(52); g.fillStyle = '#111'; g.font = `700 ${fs}px ${mono}`; g.fillText(b.txt, M, y + 32); y += 48; continue; }
      if (b.k === 'inst') {
        const recuo = b.titulo.length + 1;
        quebraPar(b.acordes.join('   '), '', max - recuo).forEach(([ac], n) => { cabe(46); if (!n) { g.fillStyle = '#111'; g.font = `${fs}px ${mono}`; g.fillText(b.titulo, M, y + 32); } g.fillStyle = ACENTO; g.font = `700 ${fs}px ${mono}`; g.fillText(ac, M + recuo * cw, y + 32); y += 46; });
        y += 8; continue;
      }
      for (const [ac, le] of quebraPar(b.acordes, b.letra, max)) {
        cabe((ac.trim() ? 36 : 0) + 44);
        if (ac.trim()) { g.fillStyle = ACENTO; g.font = `700 ${fs}px ${mono}`; g.fillText(ac, M, y + 28); y += 36; }
        g.fillStyle = b.sem ? '#999' : '#222'; g.font = `${fs}px ${mono}`; g.fillText(le, M, y + 30); y += 44;
      }
    }
    pags.usado = y + M / 2; return pags;
  }
  const lab = acordeNaBatida(), POR = 4, nComp = Math.ceil(lab.length / POR);
  g.fillStyle = '#111'; g.font = `600 28px ${sans}`; cabe(80);
  g.fillText('Sequência (compassos de 4 tempos)', M, y + 6); y += 30;
  const porLinha = 4, lw = (W - 2 * M - 70) / porLinha, lh = 66; let ant = null;
  for (let c0 = 0; c0 < nComp; c0 += porLinha) {
    cabe(lh);
    g.fillStyle = '#999'; g.font = `18px ${sans}`; g.fillText(mmss(CF.an.b[c0 * POR] || 0), M, y + 40);
    for (let j = 0; j < porLinha && c0 + j < nComp; j++) {
      const x = M + 70 + j * lw;
      g.strokeStyle = '#bbb'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y + 8); g.lineTo(x, y + lh - 8); g.stroke();
      const slot = (lw - 16) / POR, marcas = [];
      for (let bt = 0; bt < POR; bt++) {
        const i = (c0 + j) * POR + bt; if (i >= lab.length) break;
        const s = lab[i], nome = s ? nomeExport(s) : 'N.C.';
        if (nome !== ant || bt === 0) marcas.push({ bt, nome, novo: nome !== ant });
        else { g.fillStyle = '#ccc'; g.font = `24px ${sans}`; g.fillText('·', x + 12 + bt * slot + 8, y + 44); }
        ant = nome;
      }
      marcas.forEach((m, n) => {
        const fim = n + 1 < marcas.length ? marcas[n + 1].bt : POR, largura = (fim - m.bt) * slot - 6;
        let tam = 26; g.font = `${m.novo ? 600 : 400} ${tam}px ${sans}`;
        while (tam > 13 && g.measureText(m.nome).width > largura) { tam--; g.font = `${m.novo ? 600 : 400} ${tam}px ${sans}`; }
        g.fillStyle = m.novo ? '#111' : '#aaa'; g.fillText(m.nome, x + 12 + m.bt * slot, y + 44);
      });
      if (c0 + j === nComp - 1) { const xe = x + lw; g.strokeStyle = '#111'; g.lineWidth = 2; g.beginPath(); g.moveTo(xe - 8, y + 8); g.lineTo(xe - 8, y + lh - 8); g.stroke(); g.lineWidth = 6; g.beginPath(); g.moveTo(xe, y + 8); g.lineTo(xe, y + lh - 8); g.stroke(); }
    }
    y += lh;
  }
  pags.usado = y + M / 2; return pags;
}
const nomeArq = ext => (CF.titulo || 'cifra').slice(0, 80) + ' - cifra.' + ext;
async function exporta(tipo) {
  if (!CF.an) return;
  const bts = [$('expPdf'), $('expPng')]; bts.forEach(b => { b.disabled = true; });
  $('expMsg').textContent = 'Gerando…';
  try {
    const pags = await paginas($('expDiag').checked, $('expLetra').checked);
    if (tipo === 'pdf') {
      await carregaScript('vendor/jspdf.js');
      const pdf = new window.jspdf.jsPDF({ unit: 'pt', format: 'a4', compress: true });
      pags.forEach((c, i) => { if (i) pdf.addPage(); pdf.addImage(c.toDataURL('image/jpeg', 0.9), 'JPEG', 0, 0, 595.28, 841.89); });
      const r = await entregaArquivo(pdf.output('blob'), nomeArq('pdf'));
      $('expMsg').textContent = r === 'cancelado' ? 'Cancelado.' : 'PDF pronto.';
    } else {
      const ult = pags.length - 1, alt = ult * EXP.H + Math.min(EXP.H, Math.ceil(pags.usado));
      const c = document.createElement('canvas'); c.width = EXP.W; c.height = alt;
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
      pags.forEach((p, i) => g.drawImage(p, 0, i * EXP.H));
      const blob = await new Promise(ok => c.toBlob(ok, 'image/png'));
      const r = await entregaArquivo(blob, nomeArq('png'));
      $('expMsg').textContent = r === 'cancelado' ? 'Cancelado.' : 'Imagem pronta.';
    }
  } catch (e) { $('expMsg').textContent = 'Erro ao exportar: ' + (e && e.message || e); }
  bts.forEach(b => { b.disabled = false; });
}
async function previaExport() {
  try { const p = await paginas($('expDiag').checked, $('expLetra').checked); $('expPrev').src = p[0].toDataURL('image/jpeg', 0.7); $('expPags').textContent = p.length > 1 ? `${p.length} páginas no PDF` : '1 página'; } catch (e) {}
}
$('cfExportar').addEventListener('click', async () => {
  if (!CF.an) { msg('Carregue uma música primeiro.'); return; }
  cfA.pause();
  $('expInfo').textContent = `${CF.titulo} · ${CF.segs.length} acordes · ${mmss(CF.an.dur)}`;
  $('expInst').textContent = NOME_INST[CF.inst].toLowerCase() + (CF.capo && CF.inst !== 'teclado' ? `, capo ${CF.capo}` : '');
  $('expMsg').textContent = ''; $('expLetraLbl').hidden = !letraTem();
  abreFolha('folhaCfExport'); await previaExport();
});
$('expPdf').addEventListener('click', () => exporta('pdf'));
$('expPng').addEventListener('click', () => exporta('png'));
$('expDiag').addEventListener('change', previaExport);
$('expLetra').addEventListener('change', previaExport);

// ---------- ajustes ----------
$('cfAjBtn').addEventListener('click', () => { if (CF.an) abreFolha('folhaCfAjustes'); });
document.querySelectorAll('#cfModo button').forEach(b => b.addEventListener('click', () => { CF.modo = b.dataset.m; document.querySelectorAll('#cfModo button').forEach(x => x.setAttribute('aria-pressed', x === b)); recalcula(); }));
$('cfInst').value = CF.inst;
$('cfInst').addEventListener('change', () => { CF.inst = $('cfInst').value; CONF.cfInst = CF.inst; salvaConf(); CF.idx = -2; diag(true); linha(); });
const capo = d => { CF.capo = Math.max(0, Math.min(9, CF.capo + d)); rotulos(); CF.idx = -2; diag(true); linha(); };
const tom = d => { CF.tom = Math.max(-6, Math.min(6, CF.tom + d)); rotulos(); CF.idx = -2; diag(true); linha(); rotaAudio(); };
$('capoM').addEventListener('click', () => capo(-1)); $('capoP').addEventListener('click', () => capo(1));
$('tomM').addEventListener('click', () => tom(-1)); $('tomP').addEventListener('click', () => tom(1));
$('cfVel').addEventListener('change', () => { cfA.playbackRate = +$('cfVel').value; cfA.preservesPitch = true; cfA.webkitPreservesPitch = true; });
$('cfTrocaAudio').addEventListener('click', () => $('cfArqAudio').click());
$('cfArqAudio').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; fechaFolhas(); trocaAudio(f); });

// ---------- transporte ----------
$('cfPlay').addEventListener('click', async () => {
  if (!cfA.getAttribute('src')) { msg('O áudio desta música não está neste aparelho. Em Ajustes, toque em “Trocar áudio”.', true); return; }
  if (cfA.paused) { desbloqueiaSom(); if (CF.tom) { try { await Tone.start(); } catch (e) {} } cfA.play().catch(e => msg('Não consegui tocar: ' + e.message)); } else cfA.pause();
});
$('cfVolta').addEventListener('click', () => { cfA.currentTime = Math.max(0, (cfA.currentTime || 0) - 5); });
$('cfAvanca').addEventListener('click', () => { cfA.currentTime = Math.min(CF.an ? CF.an.dur : 1e9, (cfA.currentTime || 0) + 5); });
$('cfLoop').addEventListener('click', () => {
  const b = $('cfLoop');
  if (CF.loop === 0) { CF.loop = 1; CF.loopA = cfA.currentTime || 0; b.textContent = 'Fim do loop'; b.setAttribute('aria-pressed', 'true'); msg('Início do loop marcado. Toque de novo no fim do trecho.'); }
  else if (CF.loop === 1) { const t = cfA.currentTime || 0; if (t - CF.loopA < 0.5) { msg('Deixe a música avançar antes de marcar o fim.'); return; } CF.loop = 2; CF.loopB = t; b.textContent = 'Sair do loop'; cfA.currentTime = CF.loopA; }
  else { CF.loop = 0; b.textContent = 'Loop'; b.setAttribute('aria-pressed', 'false'); }
  linha();
});
let arrastaSeek = false;
$('cfSeek').addEventListener('input', () => { if (!CF.an) return; arrastaSeek = true; const t = +$('cfSeek').value / 1000 * CF.an.dur; $('cfT').textContent = mmss(t); cfA.currentTime = t; });
$('cfSeek').addEventListener('change', () => { arrastaSeek = false; });
$('cfVoltar').addEventListener('click', () => { cfA.pause(); fechaFolhas(); App.mostra('telaProjetos'); Bib.lista(); });
$('cfVersoes').addEventListener('click', () => { if (CF.item) Bib.versoes(CF.item, it => Cifra.abre(it)); else msg('O exemplo não tem versões. Abra uma música da biblioteca.'); });
$('cfAoEstudio').addEventListener('click', async () => {
  if (!CF.an) return;
  cfA.pause();
  const src = cfA.getAttribute('src'); if (!src) { msg('O áudio desta música não está neste aparelho.', true); return; }
  const blob = await (await fetch(src)).blob(), p = novoProjeto(CF.titulo.slice(0, 80));
  p.bpm = Math.max(40, Math.min(240, CF.an.bpm)); p.tom = { r: md12(CF.an.key.r), minor: CF.an.key.minor };
  await App.abreNovo(p.titulo, p);
  await importaAudio(blob, CF.titulo + '.wav');
  aviso('Música aberta no Estúdio. Grave sua voz ou instrumento por cima, e use o mixer para equilibrar.');
});
document.addEventListener('keydown', e => { if ($('telaCifra').hidden || !$('folhaCfSync').hidden || e.target.closest('input,select,textarea')) return; if (e.code === 'Space') { e.preventDefault(); $('cfPlay').click(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden && !$('telaCifra').hidden && $('folhaCfSync').hidden) cfA.pause(); });
Cifra.para = () => cfA.pause();
}

window.addEventListener('tema', () => { try { if (!$('telaCifra').hidden) linha(); } catch (e) {} });
