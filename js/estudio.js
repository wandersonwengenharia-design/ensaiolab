// EnsaioLab · Estúdio (Rev. 03)
// Projeto: { v, criado, titulo, bpm, comp:[n,d], tom:{r,minor}, compassos, master, audios:{id:{nome,dur}}, faixas:[...] }
// Tempo interno em semínimas (q). Regiões de áudio: { id, a: idAudio, ini: q, off: s, dur: s }.
// Formato compatível com os projetos de estúdio da Rev. 02 (versão claude.ai).
'use strict';
const EST = { p: null, id: null, criado: 0, sel: null, selReg: null, buf: {}, picos: {}, g: null, play: false, pos: 0, zoom: 22, loop: false, loopA: 0, loopB: 0, raf: 0, salvarT: 0, durNota: 1, alvoImport: null, gravando: false };
const CORES = ['#12a58b', '#f08a3c', '#e3a91c', '#3d8fe0', '#8b6be0', '#5aac38', '#e05a8c', '#1f9fc0'];
const INSTR = { piano: 'Piano', baixo: 'Baixo', cordas: 'Cordas', synth: 'Synth' };
const BAT = [['bumbo', 'Bumbo'], ['surdo', 'Surdo'], ['caixa', 'Caixa'], ['chimbal', 'Chimbal'], ['pandeiro', 'Pandeiro'], ['tamborim', 'Tamborim']];
const RITMOS = {
  samba: { nome: 'Samba', surdo: '0000100000001000', bumbo: '1000000010000000', caixa: '1001101010011010', pandeiro: '1111111111111111', tamborim: '1011010110110101' },
  pagode: { nome: 'Pagode', bumbo: '1000001010000010', surdo: '0000100000001000', pandeiro: '1011101110111011', tamborim: '1001001010010010' },
  pop: { nome: 'Pop / rock', bumbo: '1000000010100000', caixa: '0000100000001000', chimbal: '1010101010101010' },
  balada: { nome: 'Balada', bumbo: '1000000000100000', caixa: '0000100000001000', chimbal: '1000100010001000' },
  vazio: { nome: 'Vazio' }
};
// Efeitos prontos de voz. Campos: grave/medio/agudo (dB), hp/lp (Hz), comp (0–1), delay e reverb (0–1).
const PRESETS = {
  natural: { nome: 'Natural', hp: 20, lp: 20000, grave: 0, medio: 0, agudo: 0, comp: 0, delay: 0, reverb: 0.08 },
  estudio: { nome: 'Voz de estúdio', hp: 90, lp: 20000, grave: -1, medio: 1, agudo: 3, comp: 0.6, delay: 0, reverb: 0.18 },
  brilho: { nome: 'Brilhante', hp: 120, lp: 20000, grave: -2, medio: -1, agudo: 6, comp: 0.5, delay: 0, reverb: 0.15 },
  quente: { nome: 'Quente', hp: 60, lp: 14000, grave: 3, medio: 0, agudo: -2, comp: 0.5, delay: 0, reverb: 0.15 },
  eco: { nome: 'Eco', hp: 90, lp: 20000, grave: 0, medio: 1, agudo: 2, comp: 0.4, delay: 0.3, reverb: 0.2 },
  catedral: { nome: 'Catedral', hp: 90, lp: 16000, grave: 0, medio: 0, agudo: 1, comp: 0.3, delay: 0, reverb: 0.55 },
  radio: { nome: 'Rádio antigo', hp: 500, lp: 4000, grave: 0, medio: 4, agudo: 0, comp: 0.8, delay: 0, reverb: 0 },
  telefone: { nome: 'Telefone', hp: 900, lp: 3000, grave: 0, medio: 6, agudo: 0, comp: 0.9, delay: 0, reverb: 0 }
};
const NOMES_TOM = ['Dó', 'Dó#', 'Ré', 'Mi♭', 'Mi', 'Fá', 'Fá#', 'Sol', 'Lá♭', 'Lá', 'Si♭', 'Si'];

const barQ = () => EST.p.comp[0] * 4 / EST.p.comp[1];
const totalQ = () => EST.p.compassos * barQ();
const q2s = q => q * 60 / EST.p.bpm;
const s2q = s => s * EST.p.bpm / 60;
const passosCompasso = () => Math.round(barQ() * 4);
const faixaSel = () => EST.p && EST.p.faixas.find(f => f.id === EST.sel);

function novoProjeto(titulo) {
  return { v: 1, criado: Date.now(), titulo: titulo || 'Projeto novo', bpm: 100, comp: [4, 4], tom: { r: 0, minor: false }, compassos: 16, master: 0.9, audios: {}, faixas: [] };
}
function fxPadrao(fx) { return Object.assign({ preset: 'natural' }, PRESETS.natural, fx || {}); }
function novaFaixa(tipo, inst, nome) {
  const n = EST.p.faixas.length, usadas = new Set(EST.p.faixas.map(f => f.cor));
  const cor = CORES.find(c => !usadas.has(c)) || CORES[n % CORES.length];
  const base = tipo === 'audio' ? 'Áudio' : tipo === 'bateria' ? 'Bateria' : INSTR[inst] || 'Instrumento';
  let nm = nome || base, k = 2; while (!nome && EST.p.faixas.some(f => f.nome === nm)) nm = base + ' ' + k++;
  return { id: novoId('f'), tipo, inst: inst || null, nome: nm, cor, vol: 0.8, pan: 0, mute: false, solo: false, fx: fxPadrao(tipo === 'midi' ? { reverb: 0.12 } : null), regioes: [], notas: [], padrao: {}, versoes: [] };
}
function normaliza(p) {   // aceita projetos da Rev. 02 sem perder nada
  p.audios = p.audios || {}; p.faixas = p.faixas || []; p.comp = p.comp || [4, 4]; p.tom = p.tom || { r: 0, minor: false };
  p.bpm = p.bpm || 100; p.compassos = p.compassos || 16; p.master = p.master ?? 0.9;
  p.faixas.forEach(f => { f.fx = fxPadrao(f.fx); f.regioes = f.regioes || []; f.notas = f.notas || []; f.padrao = f.padrao || {}; f.versoes = f.versoes || []; if (f.tipo !== 'audio' && !f.original) f.original = conteudoFaixa(f); });
  return p;
}
function garantaTamanho() {
  let fim = 0;
  EST.p.faixas.forEach(f => { f.regioes.forEach(r => { fim = Math.max(fim, r.ini + s2q(r.dur)); }); f.notas.forEach(n => { fim = Math.max(fim, n.t + n.d); }); });
  EST.p.compassos = Math.max(EST.p.compassos, Math.ceil(fim / barQ()) + 2, 8);
}

// ---------- instrumentos e bateria ----------
function instrumento(inst) {
  const T = Tone;
  if (inst === 'baixo') { const s = new T.PolySynth(T.MonoSynth, { oscillator: { type: 'sawtooth' }, filter: { Q: 2, type: 'lowpass' }, filterEnvelope: { attack: 0.002, decay: 0.2, sustain: 0.3, baseFrequency: 120, octaves: 2.5 }, envelope: { attack: 0.004, decay: 0.3, sustain: 0.6, release: 0.3 } }); s.volume.value = -8; return s; }
  if (inst === 'cordas') { const s = new T.PolySynth(T.Synth, { oscillator: { type: 'fatsawtooth', count: 3, spread: 24 }, envelope: { attack: 0.18, decay: 0.3, sustain: 0.8, release: 0.9 } }); s.volume.value = -18; return s; }
  if (inst === 'synth') { const s = new T.PolySynth(T.FMSynth, { harmonicity: 2, modulationIndex: 3, envelope: { attack: 0.01, decay: 0.4, sustain: 0.4, release: 0.6 } }); s.volume.value = -12; return s; }
  const s = new T.PolySynth(T.Synth, { oscillator: { type: 'triangle8' }, envelope: { attack: 0.004, decay: 0.9, sustain: 0.15, release: 0.9 } }); s.volume.value = -8; return s;
}
function kit(destino) {
  const T = Tone, nos = [];
  const mk = n => { n.connect(destino); nos.push(n); return n; };
  const bumbo = mk(new T.MembraneSynth({ pitchDecay: 0.05, octaves: 6, envelope: { attack: 0.001, decay: 0.35, sustain: 0, release: 0.1 } })); bumbo.volume.value = -2;
  const surdo = mk(new T.MembraneSynth({ pitchDecay: 0.08, octaves: 3, envelope: { attack: 0.002, decay: 0.7, sustain: 0, release: 0.3 } })); surdo.volume.value = -2;
  const caixaF = mk(new T.Filter(1800, 'highpass'));
  const caixa = new T.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: 0.001, decay: 0.16, sustain: 0 } }); caixa.connect(caixaF); nos.push(caixa); caixa.volume.value = -10;
  const chimbal = mk(new T.MetalSynth({ frequency: 380, envelope: { attack: 0.001, decay: 0.05, release: 0.01 }, harmonicity: 5.1, modulationIndex: 32, resonance: 5000, octaves: 1.5 })); chimbal.volume.value = -26;
  const pandF = mk(new T.Filter(5200, 'bandpass'));
  const pand = new T.NoiseSynth({ noise: { type: 'pink' }, envelope: { attack: 0.001, decay: 0.06, sustain: 0 } }); pand.connect(pandF); nos.push(pand); pand.volume.value = -6;
  const tamb = mk(new T.MembraneSynth({ pitchDecay: 0.006, octaves: 1.5, envelope: { attack: 0.001, decay: 0.07, sustain: 0, release: 0.02 } })); tamb.volume.value = -10;
  const toca = (k, time) => {
    try {
      if (k === 'bumbo') bumbo.triggerAttackRelease('C1', '8n', time);
      else if (k === 'surdo') surdo.triggerAttackRelease('G1', '4n', time);
      else if (k === 'caixa') caixa.triggerAttackRelease('16n', time);
      else if (k === 'chimbal') chimbal.triggerAttackRelease('32n', time, 0.6);
      else if (k === 'pandeiro') pand.triggerAttackRelease('32n', time);
      else if (k === 'tamborim') tamb.triggerAttackRelease('A4', '32n', time);
    } catch (e) {}
  };
  return { toca, nos };
}

// ---------- montagem do som (ao vivo e na exportação) ----------
function desmonta() {
  try { Tone.Transport.cancel(0); } catch (e) {}
  if (!EST.g) return;
  const tudo = [EST.g.master, EST.g.click, EST.g.mloop, EST.g.medM, ...Object.values(EST.g.med || {})];
  Object.values(EST.g.nos).forEach(n => tudo.push(n.ch, n.rev, n.del, n.comp, n.eq, n.lp, n.hp, ...n.fontes));
  tudo.forEach(x => { try { x && x.dispose(); } catch (e) {} });
  EST.g = null;
}
const ehVoz = f => f.tipo === 'audio' && f.voz;
function aplicaFx(n, fx) {
  n.hp.frequency.value = fx.hp || 20; n.lp.frequency.value = fx.lp || 20000;
  n.eq.low.value = fx.grave; n.eq.mid.value = fx.medio; n.eq.high.value = fx.agudo;
  n.comp.threshold.value = -6 - 24 * (fx.comp || 0); n.comp.ratio.value = 1 + 5 * (fx.comp || 0);
  n.del.wet.value = fx.delay; n.rev.wet.value = fx.reverb;
}
// opts: { exportando, semVoz, gravando }  → devolve promessas (reverbs prontos)
function monta(opts = {}) {
  desmonta();
  const T = Tone, p = EST.p, prontos = [];
  T.Transport.bpm.value = p.bpm; T.Transport.timeSignature = [p.comp[0], p.comp[1]];
  const master = new T.Volume(T.gainToDb(Math.max(0.0001, p.master))).toDestination();
  const solo = p.faixas.some(f => f.solo), nos = {};
  p.faixas.forEach(f => {
    const ch = new T.Channel({ volume: T.gainToDb(Math.max(0.0001, f.vol)), pan: f.pan, mute: f.mute || (solo && !f.solo) || (opts.semVoz && ehVoz(f)) }).connect(master);
    const hp = new T.Filter(20, 'highpass'), lp = new T.Filter(20000, 'lowpass'), eq = new T.EQ3(0, 0, 0);
    const comp = new T.Compressor({ threshold: -6, ratio: 1, attack: 0.008, release: 0.2 });
    const del = new T.FeedbackDelay('8n', 0.3), rev = new T.Reverb({ decay: f.fx.reverb > 0.4 ? 4.5 : 2.2, preDelay: 0.02 });
    prontos.push(rev.ready);
    hp.chain(lp, eq, comp, del, rev, ch);
    const n = { ch, hp, lp, eq, comp, del, rev, fontes: [] };
    aplicaFx(n, f.fx);
    if (f.tipo === 'audio') f.regioes.forEach(r => { const b = EST.buf[r.a]; if (!b) return; const pl = new T.Player(b).connect(hp); pl.sync().start(q2s(r.ini), r.off, r.dur); n.fontes.push(pl); });
    else if (f.tipo === 'midi') {
      const sy = instrumento(f.inst).connect(hp);
      const part = new T.Part((time, nt) => { try { sy.triggerAttackRelease(T.Frequency(nt.p, 'midi').toFrequency(), q2s(nt.d) * 0.95, time, nt.v || 0.8); } catch (e) {} }, f.notas.map(nt => [q2s(nt.t), nt])).start(0);
      n.fontes.push(sy, part);
    } else if (f.tipo === 'bateria') {
      const k = kit(hp), ps = passosCompasso(), stQ = barQ() / ps, evs = [];
      for (let c = 0; c < p.compassos; c++) for (const [key] of BAT) { const l = f.padrao[key] || ''; for (let i = 0; i < ps; i++) if (l[i] === '1') evs.push([q2s(c * barQ() + i * stQ), key]); }
      const part = new T.Part((time, key) => k.toca(key, time), evs).start(0);
      n.fontes.push(part, ...k.nos);
    }
    nos[f.id] = n;
  });
  const med = {}; let medM = null;   // medidores de nível (mixer e barra de status)
  if (!opts.exportando) {
    try { medM = new T.Meter({ smoothing: 0.8 }); master.connect(medM); p.faixas.forEach(f => { const m = new T.Meter({ smoothing: 0.8 }); nos[f.id].ch.connect(m); med[f.id] = m; }); } catch (e) {}
  }
  let click = null, mloop = null;
  if (!opts.exportando) {
    click = new T.MembraneSynth({ octaves: 2, envelope: { attack: 0.001, decay: 0.05, sustain: 0, release: 0.02 } }).toDestination(); click.volume.value = -6;
    const iv = q2s(4 / p.comp[1]);
    mloop = new T.Loop(time => { if (!CONF.metro) return; const i = Math.round(T.Transport.getSecondsAtTime(time) / iv); click.triggerAttackRelease(i % p.comp[0] === 0 ? 'C5' : 'G4', 0.03, time); }, iv).start(0);
    T.Transport.loop = !opts.gravando && EST.loop && EST.loopB > EST.loopA;
    if (T.Transport.loop) { T.Transport.loopStart = q2s(EST.loopA); T.Transport.loopEnd = q2s(EST.loopB); }
    else if (!opts.gravando) T.Transport.scheduleOnce(() => { setTimeout(() => para(true), 0); }, q2s(totalQ()));
  } else T.Transport.loop = false;
  EST.g = { master, nos, click, mloop, med, medM };
  return prontos;
}
function aplicaMixer() {
  if (!EST.g) return;
  const solo = EST.p.faixas.some(f => f.solo);
  EST.p.faixas.forEach(f => {
    const n = EST.g.nos[f.id]; if (!n) return;
    n.ch.volume.value = Tone.gainToDb(Math.max(0.0001, f.vol)); n.ch.pan.value = f.pan; n.ch.mute = f.mute || (solo && !f.solo);
    aplicaFx(n, f.fx);
  });
  EST.g.master.volume.value = Tone.gainToDb(Math.max(0.0001, EST.p.master));
}

// ---------- áudio das faixas ----------
async function decodifica(buf) {
  const C = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  return new Promise((ok, err) => { const r = new C(1, 1, 44100).decodeAudioData(buf.slice(0), ok, err); if (r && r.then) r.then(ok, err); });
}
function usaAudio(id, ab) { EST.buf[id] = new Tone.ToneAudioBuffer(ab); EST.picos[id] = picosDe(ab.getChannelData(0), ab.sampleRate); }
async function carregaAudios() {
  const falta = [];
  for (const [id, info] of Object.entries(EST.p.audios)) {
    if (EST.buf[id]) continue;
    try { const r = await Armazem.lerAudio(id); if (r && r.buf) { usaAudio(id, await decodifica(r.buf)); continue; } } catch (e) {}
    if (typeof Nuvem !== 'undefined' && Nuvem.ehNuvem) {
      try { aviso('Baixando “' + info.nome + '” da nuvem…', true); const b = await Nuvem.baixaAudio(id); if (b) { usaAudio(id, await decodifica(b)); $('msg').hidden = true; continue; } } catch (e) {}
    }
    falta.push(info.nome);
  }
  if (falta.length) aviso('Áudio que não está neste aparelho: ' + falta.join(', ') + '. Importe o arquivo de novo na faixa.', true);
  desenha();
}
async function importaAudio(blob, nome, faixaId) {
  if (blob.size > 50 * 1048576) { aviso(`Arquivo grande demais (${(blob.size / 1048576).toFixed(0)} MB). O limite é 50 MB.`, true); return; }
  aviso('Lendo “' + nome + '”…', true);
  try {
    const buf = await blob.arrayBuffer(), id = 'i' + await hashBuf(buf), ab = await decodifica(buf);
    usaAudio(id, ab);
    await Armazem.gravarAudio({ id, buf, tipo: blob.type || '', nome });
    EST.p.audios[id] = EST.p.audios[id] || { nome, dur: +ab.duration.toFixed(3) };
    let f = EST.p.faixas.find(x => x.id === faixaId && x.tipo === 'audio');
    if (!f) { f = novaFaixa('audio', null, nome.replace(/\.[^.]+$/, '').slice(0, 30)); EST.p.faixas.push(f); }
    const ini = f.regioes.length ? Math.round(s2q(EST.pos) * 4) / 4 : 0;
    f.regioes.push({ id: novoId('r'), a: id, ini, off: 0, dur: +ab.duration.toFixed(3) });
    EST.sel = f.id; garantaTamanho(); desenha(); mudou(true);
    aviso('Faixa de áudio pronta.');
    return f;
  } catch (e) { aviso('Não consegui ler este áudio: ' + String(e && e.message || e).slice(0, 80), true); }
}

// ---------- transporte ----------
function tempoAtual() { return EST.play ? Math.max(0, Tone.Transport.seconds) : EST.pos; }
async function iniciaContexto() {
  desbloqueiaSom();
  try { await Tone.start(); } catch (e) {}
  try { if (Tone.context.state !== 'running') await Tone.context.resume(); } catch (e) {}
}
// Toca a partir de EST.pos. Devolve { inicio } = instante do contexto em que a posição EST.pos soa.
async function toca(opts = {}) {
  if (!EST.p) return null;
  await iniciaContexto();
  if (Object.keys(EST.p.audios).some(h => !EST.buf[h])) await carregaAudios();
  const prontos = monta({ gravando: opts.gravando });
  await Promise.race([Promise.all(prontos), new Promise(r => setTimeout(r, 1500))]).catch(() => {});
  let inicio = Tone.now() + 0.1;
  const contar = opts.gravando ? CONF.contagem : CONF.metro;
  if (contar) {   // contagem de um compasso antes de começar
    const iv = q2s(4 / EST.p.comp[1]), c = new Tone.MembraneSynth({ octaves: 2, envelope: { attack: 0.001, decay: 0.05, sustain: 0, release: 0.02 } }).toDestination(); c.volume.value = -4;
    for (let i = 0; i < EST.p.comp[0]; i++) { c.triggerAttackRelease(i === 0 ? 'C5' : 'G4', 0.03, inicio + i * iv); opts.aoContar && setTimeout(() => opts.aoContar(EST.p.comp[0] - i), Math.max(0, (inicio - Tone.now() + i * iv) * 1000)); }
    inicio += EST.p.comp[0] * iv; setTimeout(() => { c.dispose(); opts.aoContar && opts.aoContar(0); }, (inicio - Tone.now() + 0.5) * 1000);
  }
  if (!opts.gravando && EST.loop && EST.loopB > EST.loopA && (s2q(EST.pos) < EST.loopA || s2q(EST.pos) >= EST.loopB)) EST.pos = q2s(EST.loopA);
  Tone.Transport.start(inicio, EST.pos);
  EST.play = true; iconePlay();
  cancelAnimationFrame(EST.raf); EST.raf = requestAnimationFrame(laco);
  return { inicio, pos: EST.pos };
}
function para(fim) {
  if (!EST.play && !fim) return;
  EST.pos = fim ? 0 : tempoAtual();
  try { Tone.Transport.stop(); } catch (e) {}
  desmonta(); EST.play = false; iconePlay(); cursor();
}
function reinicia() { if (!EST.play || EST.gravando) return; const pos = tempoAtual(); try { Tone.Transport.stop(); } catch (e) {} desmonta(); EST.play = false; EST.pos = pos; toca(); }
function iconePlay() { $('playIco').innerHTML = EST.play && !EST.gravando ? '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>' : '<path d="M7 4l14 8-14 8z"/>'; $('bPlay').setAttribute('aria-label', EST.play ? 'Pausar' : 'Tocar'); }
function cursor() {
  if (!EST.p) return 0;
  const s = tempoAtual(), q = s2q(s), x = q * EST.zoom;
  $('cursor').style.transform = `translateX(${x}px)`;
  const bq = barQ(), un = 4 / EST.p.comp[1], c = Math.floor(q / bq), dentro = q - c * bq, t = Math.floor(dentro / un), sub = Math.floor((dentro - t * un) / un * 100);
  $('tempo').textContent = `${c + 1}.${t + 1}.${String(sub).padStart(2, '0')}`;
  return x;
}
function laco() {
  if (!EST.play) return;
  const x = cursor(), L = $('linha');
  if (x > L.scrollLeft + L.clientWidth - 40 || x < L.scrollLeft) L.scrollLeft = Math.max(0, x - 60);
  if (EST.gravando && typeof Grav !== 'undefined') Grav.quadro();
  EST.raf = requestAnimationFrame(laco);
}

// ---------- desenho ----------
function desenhaRegua() {
  const R = $('regua'), bq = barQ(), W = totalQ() * EST.zoom;
  R.style.width = W + 'px'; let h = '';
  const pulo = EST.zoom * bq < 40 ? 2 : 1;
  for (let c = 0; c < EST.p.compassos; c++) {
    if (c % pulo === 0) h += `<i style="left:${c * bq * EST.zoom}px">${c + 1}</i>`;
    if (EST.zoom * (4 / EST.p.comp[1]) >= 16) for (let t = 1; t < EST.p.comp[0]; t++) h += `<i class="t" style="left:${(c * bq + t * 4 / EST.p.comp[1]) * EST.zoom}px"></i>`;
  }
  const temLoop = EST.loop && EST.loopB > EST.loopA;
  if (temLoop) h += `<div class="lp" style="left:${EST.loopA * EST.zoom}px;width:${(EST.loopB - EST.loopA) * EST.zoom}px"></div>`;
  R.innerHTML = h;
  const ls = $('loopSel'); ls.hidden = !temLoop;
  if (temLoop) { ls.style.left = EST.loopA * EST.zoom + 'px'; ls.style.width = (EST.loopB - EST.loopA) * EST.zoom + 'px'; }
}
function ondaCanvas(pk, off, dur, w, cor) {
  const cv = document.createElement('canvas'), W = Math.max(1, Math.min(4000, Math.round(w))), H = 56; cv.width = W; cv.height = H;
  const g = cv.getContext('2d'); g.fillStyle = cor; g.globalAlpha = 0.85;
  for (let x = 0; x < W; x++) { const t = off + (x / W) * dur, v = pk[Math.min(pk.length - 1, Math.floor(t * 100))] || 0, a = Math.max(0.5, v * H * 0.46); g.fillRect(x, H / 2 - a, 1, a * 2); }
  return cv;
}
function desenhaRegiao(f, r) {
  const sel = EST.selReg === r.id;
  const el = document.createElement('div'); el.className = 'reg' + (sel ? ' sel' : '') + (EST.buf[r.a] ? '' : ' falta');
  const w = Math.max(6, s2q(r.dur) * EST.zoom);
  el.style.left = r.ini * EST.zoom + 'px'; el.style.width = w + 'px'; el.style.setProperty('--cor', f.cor);
  const fr = document.createElement('div'); fr.className = 'fundo-reg';
  const pk = EST.picos[r.a]; if (pk) fr.append(ondaCanvas(pk, r.off, r.dur, w, '#ffffff'));
  el.append(fr);
  const b = document.createElement('b'); b.textContent = (EST.p.audios[r.a] || {}).nome || 'áudio'; el.append(b);
  if (sel) { const e = document.createElement('i'); e.className = 'alca esq'; e.dataset.alca = 'esq'; const d = document.createElement('i'); d.className = 'alca dir'; d.dataset.alca = 'dir'; el.append(e, d); }
  el.dataset.reg = r.id; el.dataset.faixa = f.id;
  return el;
}
function desenhaBloco(f) {
  const el = document.createElement('div'); el.className = 'reg bloco'; el.style.setProperty('--cor', f.cor);
  el.style.left = '0px'; el.style.width = totalQ() * EST.zoom + 'px';
  const fr = document.createElement('div'); fr.className = 'fundo-reg';
  const cv = document.createElement('canvas'), W = Math.min(8000, Math.round(totalQ() * EST.zoom)), H = 56; cv.width = W; cv.height = H;
  const g = cv.getContext('2d'); g.fillStyle = 'rgba(255,255,255,.92)'; const k = W / totalQ();
  if (f.tipo === 'midi') {
    const ps = f.notas.map(n => n.p), lo = Math.min(...ps, 48), hi = Math.max(...ps, 72), span = Math.max(12, hi - lo);
    f.notas.forEach(n => g.fillRect(n.t * k, H - 6 - (n.p - lo) / span * (H - 12), Math.max(2, n.d * k - 1), 3));
  } else {
    const ps = passosCompasso(), st = barQ() / ps;
    for (let c = 0; c < EST.p.compassos; c++) BAT.forEach(([key], j) => { const l = f.padrao[key] || ''; for (let i = 0; i < ps; i++) if (l[i] === '1') g.fillRect((c * barQ() + i * st) * k, 5 + j * 8, Math.max(2, st * k - 1), 5); });
  }
  fr.append(cv); el.append(fr);
  const vazio = f.tipo === 'midi' ? !f.notas.length : !Object.values(f.padrao).some(l => l.includes('1'));
  if (vazio) { const b = document.createElement('b'); b.textContent = f.tipo === 'midi' ? 'Toque para escrever notas' : 'Toque para montar o ritmo'; el.append(b); }
  el.dataset.faixa = f.id; el.dataset.bloco = '1';
  return el;
}
function alvoGravacao() { const f = faixaSel(); return f && f.tipo === 'audio' ? f : null; }
function desenha() {
  if (!EST.p) return;
  $('titulo').value = EST.p.titulo;
  const W = totalQ() * EST.zoom, bpx = barQ() * EST.zoom;
  desenhaRegua();
  const P = $('pistas'), C = $('cabLista'); P.innerHTML = ''; C.innerHTML = '';
  P.style.width = W + 'px';
  const alvo = alvoGravacao();
  EST.p.faixas.forEach(f => {
    const cab = document.createElement('div'); cab.className = 'cab' + (EST.sel === f.id ? ' sel' : '') + (alvo === f ? ' alvo-rec' : ''); cab.style.setProperty('--cor', f.cor); cab.dataset.faixa = f.id;
    const tipo = f.tipo === 'audio' ? (f.voz ? 'voz' : 'áudio') : f.tipo === 'bateria' ? 'bateria' : (INSTR[f.inst] || 'instrumento').toLowerCase();
    cab.innerHTML = `<div class="cab-base"><div><div class="nome"></div><div class="tipo">${tipo}</div></div><div class="ms"><button class="m" aria-label="Mudo" aria-pressed="${f.mute}">M</button><button class="s" aria-label="Solo" aria-pressed="${f.solo}">S</button><button class="o" aria-label="Opções da faixa">⋯</button></div></div>`
      + `<div class="cab-extra"><label><span>Vol</span><input type="range" class="cx-vol" min="0" max="1.2" step="0.01" aria-label="Volume de ${f.nome.replace(/"/g, '')}"><output class="cx-vol-o"></output></label><label><span>Pan</span><input type="range" class="cx-pan" min="-1" max="1" step="0.05" aria-label="Panorâmico"><output class="cx-pan-o"></output></label><button class="cx-fx" type="button">Efeitos e ajustes</button></div>`;
    {
      const vol = cab.querySelector('.cx-vol'), vo = cab.querySelector('.cx-vol-o'), pan = cab.querySelector('.cx-pan'), po = cab.querySelector('.cx-pan-o');
      const fv = v => Math.round(v * 100) + '%', fp = v => Math.abs(v) < 0.025 ? 'C' : (v < 0 ? 'E' : 'D') + Math.round(Math.abs(v) * 100);
      vol.value = f.vol; vo.textContent = fv(f.vol); pan.value = f.pan; po.textContent = fp(f.pan);
      vol.oninput = () => { f.vol = +vol.value; vo.textContent = fv(f.vol); aplicaMixer(); mudou(); };
      pan.oninput = () => { f.pan = Math.abs(+pan.value) < 0.025 ? 0 : +pan.value; po.textContent = fp(f.pan); aplicaMixer(); mudou(); };
      pan.ondblclick = () => { f.pan = 0; pan.value = 0; po.textContent = fp(0); aplicaMixer(); mudou(); };
      cab.querySelector('.cab-extra').addEventListener('click', e => e.stopPropagation());
      cab.querySelector('.cx-fx').onclick = e => { e.stopPropagation(); abreFolhaFaixa(f); };
    }
    cab.querySelector('.nome').textContent = f.nome;
    cab.querySelector('.nome').onclick = e => { e.stopPropagation(); if (EST.gravando) return; EST.sel = f.id; renomeiaFaixa(f, e.currentTarget); };
    cab.querySelector('.m').onclick = e => { e.stopPropagation(); f.mute = !f.mute; e.currentTarget.setAttribute('aria-pressed', f.mute); aplicaMixer(); mudou(); };
    cab.querySelector('.s').onclick = e => { e.stopPropagation(); f.solo = !f.solo; e.currentTarget.setAttribute('aria-pressed', f.solo); aplicaMixer(); mudou(); };
    cab.querySelector('.o').onclick = e => { e.stopPropagation(); abreFolhaFaixa(f); };
    cab.onclick = () => { EST.selReg = null; seleciona(f.id); };
    C.append(cab);
    const pista = document.createElement('div'); pista.className = 'pista' + (EST.sel === f.id ? ' sel' : ''); pista.style.setProperty('--bar', bpx + 'px'); pista.dataset.faixa = f.id;
    if (f.tipo === 'audio') f.regioes.forEach(r => pista.append(desenhaRegiao(f, r)));
    else pista.append(desenhaBloco(f));
    P.append(pista);
  });
  if (!EST.p.faixas.length) P.innerHTML = '<p class="dica-vazia">Toque no botão vermelho para gravar sua voz agora, ou em “+ Faixa” para importar um áudio, criar bateria ou instrumentos.</p>';
  $('cursor').style.height = Math.max($('linha').clientHeight, 36 + P.offsetHeight) + 'px';
  cursor(); desenhaEditor();
}
$('linha').addEventListener('scroll', () => { $('cabLista').style.transform = `translateY(${-$('linha').scrollTop}px)`; }, { passive: true });
// Rev. 09: painel de canais — deslizar para a direita na área dos canais abre volume, pan e efeitos; para a esquerda fecha
function canais(abrir) {
  const c = $('corpo'), antes = c.classList.contains('cabs-abertas');
  abrir = abrir === undefined ? !antes : !!abrir;
  if (abrir === antes) return;
  c.classList.toggle('cabs-abertas', abrir);
  $('cabsToggle').setAttribute('aria-expanded', abrir); $('cabsToggle').setAttribute('aria-label', abrir ? 'Fechar ajustes dos canais' : 'Abrir ajustes dos canais');
}
{
  const A = document.querySelector('.cabs'); let x0 = null, y0 = 0, decidido = false;
  A.addEventListener('pointerdown', e => { if (e.target.closest('input,textarea,.nome-ed')) { x0 = null; return; } x0 = e.clientX; y0 = e.clientY; decidido = false; });
  A.addEventListener('pointermove', e => {
    if (x0 === null || decidido) return;
    const dx = e.clientX - x0, dy = e.clientY - y0;
    if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.4) { decidido = true; canais(dx > 0); A.dataset.arrastou = '1'; setTimeout(() => { delete A.dataset.arrastou; }, 350); }
  });
  ['pointerup', 'pointercancel'].forEach(ev => A.addEventListener(ev, () => { x0 = null; }));
  // um deslize não conta como toque (não seleciona faixa nem abre opções)
  A.addEventListener('click', e => { if (A.dataset.arrastou) { e.stopPropagation(); e.preventDefault(); } }, true);
  $('cabsToggle').addEventListener('click', e => { e.stopPropagation(); canais(); });
}
function redesenhaPista(f) { const pista = document.querySelector(`.pista[data-faixa="${f.id}"]`); if (!pista) return; pista.innerHTML = ''; if (f.tipo === 'audio') f.regioes.forEach(r => pista.append(desenhaRegiao(f, r))); else pista.append(desenhaBloco(f)); }
function seleciona(id) { if (EST.sel !== id) EST.edMin = false; EST.sel = id; desenha(); }

// ---------- toques na linha do tempo ----------
function qDoX(clientX) { const L = $('linha'), r = L.getBoundingClientRect(); return Math.max(0, (clientX - r.left + L.scrollLeft) / EST.zoom); }
function moveCursorPara(q) { const t = EST.play && !EST.gravando; if (EST.gravando) return; para(); EST.pos = q2s(Math.max(0, q)); cursor(); if (t) toca(); }
{
  const R = $('regua'); let ini = null;
  R.addEventListener('pointerdown', e => { ini = { q: qDoX(e.clientX), x: e.clientX, y: e.clientY }; });
  R.addEventListener('pointermove', e => {
    if (!ini || ini.cancel) return;
    if (!ini.arr && Math.abs(e.clientY - ini.y) > 12) { ini.cancel = true; return; }
    if (!ini.arr && Math.abs(e.clientX - ini.x) < 14) return;
    if (!ini.arr) { ini.arr = true; try { R.setPointerCapture(e.pointerId); } catch (x) {} }
    e.preventDefault();
    const q = qDoX(e.clientX), bq = barQ();
    EST.loopA = Math.floor(Math.min(ini.q, q) / bq) * bq; EST.loopB = Math.ceil(Math.max(ini.q, q) / bq) * bq; EST.loop = true;
    desenhaRegua();
  });
  R.addEventListener('pointercancel', () => { ini = null; });
  R.addEventListener('pointerup', () => {
    if (!ini) return;
    if (ini.arr) { aviso(`Repetindo do compasso ${EST.loopA / barQ() + 1} ao ${EST.loopB / barQ()}. Para desligar, toque duas vezes no botão de início.`); reinicia(); }
    else if (!ini.cancel) moveCursorPara(Math.round(ini.q * 4) / 4);
    ini = null;
  });
}
{
  const P = $('pistas'); let arr = null;
  P.addEventListener('pointerdown', e => {
    if (EST.gravando) return;
    const reg = e.target.closest('.reg'), pista = e.target.closest('.pista'); if (!pista) return;
    const f = EST.p.faixas.find(x => x.id === pista.dataset.faixa); if (!f) return;
    const alca = e.target.closest('.alca');
    if (reg && reg.dataset.reg && reg.classList.contains('sel')) {   // trecho já selecionado: mover ou aparar
      const r = f.regioes.find(x => x.id === reg.dataset.reg);
      arr = { modo: alca ? alca.dataset.alca : 'mover', f, r, el: reg, x: e.clientX, orig: { ...r }, mov: false };
      try { (alca || reg).setPointerCapture(e.pointerId); } catch (x) {}
      e.preventDefault();
      return;
    }
    arr = { modo: 'toque', f, reg, q: qDoX(e.clientX), x: e.clientX, y: e.clientY };
  });
  P.addEventListener('pointermove', e => {
    if (!arr || arr.modo === 'toque') { if (arr && (Math.abs(e.clientX - arr.x) > 10 || Math.abs(e.clientY - arr.y) > 10)) arr = null; return; }
    const dx = e.clientX - arr.x; if (Math.abs(dx) > 3) arr.mov = true; if (!arr.mov) return;
    e.preventDefault();
    const r = arr.r, o = arr.orig, dq = dx / EST.zoom, passo = 4 / EST.p.comp[1] / 4, total = (EST.p.audios[r.a] || {}).dur || o.off + o.dur;
    if (arr.modo === 'mover') { r.ini = Math.max(0, Math.round((o.ini + dq) / passo) * passo); }
    else if (arr.modo === 'esq') {
      let ds = q2s(dq); ds = Math.max(-o.off, Math.min(o.dur - 0.05, ds));
      if (o.ini + s2q(ds) < 0) ds = -q2s(o.ini);
      r.off = +(o.off + ds).toFixed(3); r.dur = +(o.dur - ds).toFixed(3); r.ini = o.ini + s2q(ds);
    } else if (arr.modo === 'dir') {
      const ds = Math.max(-(o.dur - 0.05), Math.min(total - o.off - o.dur, q2s(dq)));
      r.dur = +(o.dur + ds).toFixed(3);
    }
    const nova = desenhaRegiao(arr.f, r); arr.el.replaceWith(nova); arr.el = nova;
  });
  const fim = e => {
    if (!arr) return;
    if (arr.modo === 'toque') {
      if (arr.reg && arr.reg.dataset.reg) { EST.selReg = arr.reg.dataset.reg; seleciona(arr.f.id); }
      else if (arr.reg && arr.reg.dataset.bloco) { EST.selReg = null; seleciona(arr.f.id); }
      else { EST.selReg = null; if (EST.sel !== arr.f.id) seleciona(arr.f.id); else desenha(); moveCursorPara(Math.round(arr.q * 4) / 4); }
    } else if (arr.mov) { garantaTamanho(); mudou(true); desenha(); }
    arr = null;
  };
  P.addEventListener('pointerup', fim);
  P.addEventListener('pointercancel', () => { if (arr && arr.mov) { garantaTamanho(); mudou(true); desenha(); } arr = null; });
}

// ---------- editor da faixa selecionada ----------
function desenhaEditor() {
  const f = faixaSel();
  $('editor').hidden = !f || EST.gravando; if (!f) return;
  $('editor').classList.toggle('min', !!EST.edMin); $('edFecha').hidden = !!EST.edMin;
  const A = $('edAcoes'), C = $('edCorpo'); A.innerHTML = ''; C.innerHTML = ''; document.querySelectorAll('#editor > .acordes').forEach(e => e.remove());
  const btn = (t, fn, cls) => { const b = document.createElement('button'); b.className = 'btn' + (cls ? ' ' + cls : ''); b.textContent = t; b.onclick = fn; A.append(b); return b; };
  if (f.tipo === 'audio') {
    const r = f.regioes.find(x => x.id === EST.selReg);
    $('edTit').textContent = f.nome + (r ? ' · trecho selecionado' : ' · ' + (f.voz ? 'voz' : 'áudio'));
    btn('Efeitos de voz', () => abreFolhaFaixa(f), 'principal');
    btn('Importar áudio aqui', () => { EST.alvoImport = f.id; $('arquivo').click(); });
    if (r) {
      btn('Dividir no cursor', () => divide(f));
      btn('Duplicar', () => { const q = r.ini + s2q(r.dur), n = { ...r, id: novoId('r'), ini: Math.ceil(q * 4) / 4 }; f.regioes.push(n); EST.selReg = n.id; garantaTamanho(); mudou(true); desenha(); });
      btn('Apagar trecho', () => { f.regioes = f.regioes.filter(x => x.id !== r.id); EST.selReg = null; mudou(true); desenha(); }, 'perigo');
      C.innerHTML = '<p class="ed-nota">Arraste o trecho para mudar de lugar. Puxe as bolinhas brancas para cortar o começo e o fim.</p>';
    } else C.innerHTML = '<p class="ed-nota">' + (f.regioes.length ? 'Toque num trecho para selecionar e editar.' : 'Toque no botão vermelho para gravar nesta faixa.') + '</p>';
  } else if (f.tipo === 'midi') {
    $('edTit').textContent = f.nome + ' · notas';
    const si = document.createElement('select'); si.setAttribute('aria-label', 'Instrumento');
    si.innerHTML = Object.entries(INSTR).map(([k, v]) => `<option value="${k}">${v}</option>`).join(''); si.value = f.inst; si.onchange = () => { f.inst = si.value; mudou(true); }; A.append(si);
    const sd = document.createElement('select'); sd.setAttribute('aria-label', 'Duração da nota');
    sd.innerHTML = [[0.25, 'Semicolcheia'], [0.5, 'Colcheia'], [1, 'Semínima'], [2, 'Mínima'], [4, 'Semibreve']].map(([v, t]) => `<option value="${v}">${t}</option>`).join(''); sd.value = EST.durNota; sd.onchange = () => { EST.durNota = +sd.value; }; A.append(sd);
    botoesVersao(f, A, btn);
    btn('Limpar notas', e => { if (!confirmaBtn(e.target)) return; f.notas = []; mudou(true); desenha(); }, 'perigo');
    if (typeof Ferr !== 'undefined') Ferr.acordes(f, C);
    pianoRoll(f, C);
  } else {
    $('edTit').textContent = f.nome + ' · ritmo (1 compasso, repete na música toda)';
    const sp = document.createElement('select'); sp.setAttribute('aria-label', 'Ritmo pronto');
    sp.innerHTML = '<option value="">Ritmo pronto…</option>' + Object.entries(RITMOS).map(([k, v]) => `<option value="${k}">${v.nome}</option>`).join('');
    sp.onchange = () => { aplicaRitmo(f, sp.value); mudou(true); desenha(); };
    A.append(sp);
    botoesVersao(f, A, btn);
    gradeBateria(f, C);
  }
}
function aplicaRitmo(f, k) { const pd = RITMOS[k]; if (!pd) return; const ps = passosCompasso(); f.padrao = {}; BAT.forEach(([key]) => { f.padrao[key] = (pd[key] || '').padEnd(16, '0').slice(0, ps).padEnd(ps, '0'); }); f.original = conteudoFaixa(f); f.original.nome = pd.nome; }
// ---------- original e versões de faixas de bateria e instrumentos ----------
function conteudoFaixa(f) { return f.tipo === 'bateria' ? { padrao: { ...f.padrao } } : { notas: (f.notas || []).map(n => ({ ...n })), inst: f.inst }; }
function aplicaConteudo(f, c) {
  if (!c) return;
  if (f.tipo === 'bateria') { const ps = passosCompasso(); f.padrao = {}; Object.entries(c.padrao || {}).forEach(([k, l]) => { f.padrao[k] = String(l).padEnd(ps, '0').slice(0, ps); }); }
  else { f.notas = (c.notas || []).map(n => ({ ...n })); if (c.inst) f.inst = c.inst; garantaTamanho(); }
}
function botoesVersao(f, A, btn) {
  f.versoes = f.versoes || [];
  btn('Voltar ao original', e => {
    if (!confirmaBtn(e.target)) return;
    aplicaConteudo(f, f.original); mudou(true); desenha();
    aviso('Faixa voltou ao original' + (f.original && f.original.nome ? ' (' + f.original.nome + ')' : '') + '. Se mudar de ideia, toque em Desfazer.');
  });
  btn('Salvar versão', () => {
    const sug = 'Versão ' + (f.versoes.length + 1);
    let nome = null; try { nome = prompt('Nome desta versão da faixa “' + f.nome + '”:', sug); } catch (x) { nome = sug; }
    if (nome === null) return;
    f.versoes.push({ id: novoId('v'), nome: (nome.trim() || sug).slice(0, 40), em: Date.now(), c: conteudoFaixa(f) });
    mudou(); desenha(); aviso('Versão “' + f.versoes[f.versoes.length - 1].nome + '” salva. Abra “Versões” para voltar a ela quando quiser.');
  });
  if (!f.versoes.length) return;
  const sv = document.createElement('select'); sv.setAttribute('aria-label', 'Versões salvas da faixa');
  sv.innerHTML = `<option value="">Versões (${f.versoes.length})…</option><optgroup label="Usar esta versão">` +
    f.versoes.map(v => `<option value="u:${v.id}">${v.nome.replace(/</g, '&lt;')} · ${dataBR(v.em)}</option>`).join('') + '</optgroup><optgroup label="Apagar versão">' +
    f.versoes.map(v => `<option value="a:${v.id}">Apagar “${v.nome.replace(/</g, '&lt;')}”</option>`).join('') + '</optgroup>';
  sv.onchange = () => {
    const [op, id] = sv.value.split(':'), v = f.versoes.find(x => x.id === id); if (!v) return;
    if (op === 'u') { aplicaConteudo(f, v.c); aviso('Usando a versão “' + v.nome + '”.'); mudou(true); }
    else if (confirm('Apagar a versão “' + v.nome + '”?')) { f.versoes = f.versoes.filter(x => x !== v); aviso('Versão apagada.'); mudou(); }
    desenha();
  };
  A.append(sv);
}
function renomeiaFaixa(f, el) {
  const i = document.createElement('input'); i.className = 'nome-ed'; i.value = f.nome; i.maxLength = 30; i.setAttribute('aria-label', 'Nome da faixa');
  el.replaceWith(i); i.focus(); i.select();
  let feito = false;
  const fim = ok => { if (feito) return; feito = true; if (ok) { const n = i.value.trim().slice(0, 30); if (n && n !== f.nome) { f.nome = n; mudou(); } } desenha(); };
  i.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); fim(true); } else if (e.key === 'Escape') fim(false); });
  i.addEventListener('blur', () => fim(true));
  i.addEventListener('click', e => e.stopPropagation());
}
// Rev. 13: o X e o título recolhem o editor (a faixa continua selecionada); tocar de novo mostra
function editorRecolhe(sim) {
  EST.edMin = sim; const e = $('editor'); e.classList.toggle('min', sim);
  $('edMin').setAttribute('aria-expanded', !sim); $('edMinTxt').textContent = sim ? 'Mostrar editor' : 'Recolher';
  $('edFecha').hidden = sim;
  requestAnimationFrame(() => { $('cursor').style.height = Math.max($('linha').clientHeight, 36 + $('pistas').offsetHeight) + 'px'; });
}
$('edFecha').addEventListener('click', () => editorRecolhe(true));
$('edMin').addEventListener('click', () => editorRecolhe(!EST.edMin));
function divide(f) {
  const r = f.regioes.find(x => x.id === EST.selReg); if (!r) return;
  const q = s2q(tempoAtual());
  if (!(q > r.ini + 0.01 && q < r.ini + s2q(r.dur) - 0.01)) { aviso('Coloque o cursor (linha vermelha) dentro do trecho selecionado: toque na régua no ponto do corte.'); return; }
  const d1 = q2s(q - r.ini), r2 = { ...r, id: novoId('r'), ini: q, off: +(r.off + d1).toFixed(3), dur: +(r.dur - d1).toFixed(3) };
  r.dur = +d1.toFixed(3); f.regioes.push(r2); EST.selReg = r2.id; mudou(true); desenha();
}
let preSynth = null;
function preToca(inst, p) { iniciaContexto().then(() => { try { if (!preSynth || preSynth.inst !== inst) { preSynth && preSynth.s.dispose(); preSynth = { inst, s: instrumento(inst).toDestination() }; } preSynth.s.triggerAttackRelease(Tone.Frequency(p, 'midi').toFrequency(), 0.3); } catch (e) {} }); }
function pianoRoll(f, C) {
  const ALTO = 84, BAIXO = 36, linhas = ALTO - BAIXO + 1, lh = 18, cw = 20, cols = Math.round(totalQ() * 4), dpr = Math.min(2, window.devicePixelRatio || 1);
  const wrap = document.createElement('div'); wrap.className = 'pr';
  const tec = document.createElement('canvas'), cv = document.createElement('canvas');
  tec.className = 'teclas'; tec.width = 44 * dpr; tec.height = linhas * lh * dpr; tec.style.width = '44px'; tec.style.height = linhas * lh + 'px';
  const Wc = Math.min(16000, cols * cw); cv.width = Wc; cv.height = linhas * lh; cv.style.width = Wc + 'px'; cv.style.height = linhas * lh + 'px';
  const gt = tec.getContext('2d'); gt.scale(dpr, dpr);
  for (let i = 0; i < linhas; i++) { const p = ALTO - i, preta = [1, 3, 6, 8, 10].includes(p % 12); gt.fillStyle = preta ? tc('#2d3f3a', '#0b1311') : tc('#ffffff', '#d7e2de'); gt.fillRect(0, i * lh, 44, lh - 1); if (p % 12 === 0) { gt.fillStyle = '#5b706a'; gt.font = '10px "JetBrains Mono", monospace'; gt.fillText('C' + (p / 12 - 1), 4, i * lh + 13); } }
  const desenhaPR = () => {
    const g = cv.getContext('2d'); g.fillStyle = tc('#fbfdfc', '#15211e'); g.fillRect(0, 0, cv.width, cv.height);
    for (let i = 0; i < linhas; i++) { const p = ALTO - i; if ([1, 3, 6, 8, 10].includes(p % 12)) { g.fillStyle = tc('#eef4f2', '#1b2a26'); g.fillRect(0, i * lh, cv.width, lh); } g.fillStyle = '#e3ebe8'; g.fillRect(0, i * lh + lh - 1, cv.width, 1); }
    const bq = barQ(), un = 4 / EST.p.comp[1];
    for (let c = 0; c <= cols; c++) { const q = c / 4; g.fillStyle = Math.abs(q / bq - Math.round(q / bq)) < 1e-6 ? tc('#a9bab4', '#4a5f59') : Math.abs(q / un - Math.round(q / un)) < 1e-6 ? tc('#d3dfdb', '#2f413c') : tc('#e8efec', '#23332f'); g.fillRect(c * cw, 0, 1, cv.height); }
    f.notas.forEach(n => { const y = (ALTO - n.p) * lh; g.fillStyle = f.cor; g.fillRect(n.t * 4 * cw + 1, y + 1, Math.max(4, n.d * 4 * cw - 2), lh - 2); });
  };
  desenhaPR();
  cv.addEventListener('click', e => {
    const r = cv.getBoundingClientRect(), col = Math.floor((e.clientX - r.left) / cw), lin = Math.floor((e.clientY - r.top) / lh), p = ALTO - lin, q = col / 4;
    const ex = f.notas.find(n => n.p === p && q >= n.t - 1e-6 && q < n.t + n.d - 1e-6);
    if (ex) f.notas = f.notas.filter(n => n !== ex); else { f.notas.push({ p, t: q, d: EST.durNota, v: 0.8 }); preToca(f.inst, p); }
    garantaTamanho(); desenhaPR(); mudou(true); redesenhaPista(f);
  });
  wrap.append(tec, cv); C.append(wrap);
  requestAnimationFrame(() => { C.scrollTop = (ALTO - 67) * lh; C.scrollLeft = Math.max(0, s2q(EST.pos) * 4 * cw - 60); });
}
function gradeBateria(f, C) {
  const ps = passosCompasso(), g = document.createElement('div'); g.className = 'bat'; g.style.setProperty('--n', ps); g.style.setProperty('--cor', f.cor);
  const porTempo = Math.max(1, Math.round(ps / EST.p.comp[0]));
  let k = null;
  BAT.forEach(([key, nome]) => {
    const lin = document.createElement('div'); lin.className = 'lin'; const sp = document.createElement('span'); sp.textContent = nome; lin.append(sp);
    const l = (f.padrao[key] || '').padEnd(ps, '0');
    for (let i = 0; i < ps; i++) {
      const b = document.createElement('button'); b.setAttribute('aria-label', `${nome}, passo ${i + 1}`); b.setAttribute('aria-pressed', l[i] === '1'); if (Math.floor(i / porTempo) % 2) b.classList.add('b4');
      b.onclick = async () => {
        const cur = (f.padrao[key] || '').padEnd(ps, '0').split(''); cur[i] = cur[i] === '1' ? '0' : '1'; f.padrao[key] = cur.join(''); b.setAttribute('aria-pressed', cur[i] === '1');
        if (cur[i] === '1') { await iniciaContexto(); try { if (!k) k = kit(new Tone.Volume(-4).toDestination()); k.toca(key, Tone.now() + 0.01); } catch (e) {} }
        mudou(true); redesenhaPista(f);
      };
      lin.append(b);
    }
    g.append(lin);
  });
  C.append(g);
}

// ---------- folha da faixa: volume, pan, efeitos, excluir ----------
function abreFolhaFaixa(f) {
  $('ffNome').value = f.nome;
  $('ffNome').onchange = () => { f.nome = $('ffNome').value.trim().slice(0, 30) || f.nome; mudou(); desenha(); };
  const C = $('ffCorpo'); C.innerHTML = '';
  const sl = (rot, min, max, st, get, set, fmt) => {
    const l = document.createElement('label'); l.innerHTML = `<span>${rot}</span><input type="range" min="${min}" max="${max}" step="${st}"><output></output>`;
    const i = l.querySelector('input'), o = l.querySelector('output'); i.value = get(); o.textContent = fmt(get());
    i.oninput = () => { set(+i.value); o.textContent = fmt(+i.value); aplicaMixer(); mudou(); };
    C.append(l); return i;
  };
  const pct = v => Math.round(v * 100) + '%', db = v => (v > 0 ? '+' : '') + v + ' dB';
  sl('Volume', 0, 1.2, 0.01, () => f.vol, v => { f.vol = v; }, pct);
  sl('Pan', -1, 1, 0.05, () => f.pan, v => { f.pan = v; }, v => v === 0 ? 'centro' : (v < 0 ? 'E ' : 'D ') + Math.round(Math.abs(v) * 100));
  if (f.tipo === 'audio') {
    const h = document.createElement('div'); h.className = 'ff-sec'; h.textContent = 'Efeitos prontos'; C.append(h);
    const pr = document.createElement('div'); pr.className = 'presets';
    Object.entries(PRESETS).forEach(([k, v]) => {
      const b = document.createElement('button'); b.className = 'chip'; b.textContent = v.nome; b.setAttribute('aria-pressed', f.fx.preset === k);
      b.onclick = () => { const precisaRev = (v.reverb > 0.4) !== (f.fx.reverb > 0.4); f.fx = { ...fxPadrao(), ...v, preset: k }; delete f.fx.nome; aplicaMixer(); mudou(precisaRev); abreFolhaFaixa(f); };
      pr.append(b);
    });
    C.append(pr);
  }
  const h2 = document.createElement('div'); h2.className = 'ff-sec'; h2.textContent = 'Ajuste fino'; C.append(h2);
  const manual = () => { f.fx.preset = 'manual'; };
  sl('Grave', -12, 12, 1, () => f.fx.grave, v => { f.fx.grave = v; manual(); }, db);
  sl('Médio', -12, 12, 1, () => f.fx.medio, v => { f.fx.medio = v; manual(); }, db);
  sl('Agudo', -12, 12, 1, () => f.fx.agudo, v => { f.fx.agudo = v; manual(); }, db);
  sl('Compressor', 0, 1, 0.05, () => f.fx.comp, v => { f.fx.comp = v; manual(); }, pct);
  sl('Eco (delay)', 0, 0.8, 0.01, () => f.fx.delay, v => { f.fx.delay = v; manual(); }, pct);
  sl('Reverb', 0, 1, 0.01, () => f.fx.reverb, v => { f.fx.reverb = v; manual(); }, pct);
  const row = document.createElement('div'); row.className = 'ff-linha';
  const del = document.createElement('button'); del.className = 'btn perigo'; del.textContent = 'Excluir faixa';
  del.onclick = e => { if (!confirmaBtn(e.target)) return; EST.p.faixas = EST.p.faixas.filter(x => x.id !== f.id); if (EST.sel === f.id) { EST.sel = null; EST.selReg = null; } fechaFolhas(); mudou(true); desenha(); };
  row.append(del); C.append(row);
  abreFolha('folhaFaixa');
}

// ---------- adicionar faixa ----------
$('addFaixa').addEventListener('click', () => abreFolha('folhaAdd'));
document.querySelectorAll('#folhaAdd [data-add]').forEach(b => b.addEventListener('click', () => {
  fechaFolhas();
  const t = b.dataset.add;
  if (t === 'audio') { EST.alvoImport = null; $('arquivo').click(); return; }
  let f;
  if (t === 'voz') { f = novaFaixa('audio', null, null); f.voz = true; f.nome = 'Voz ' + (EST.p.faixas.filter(x => x.voz).length + 1); f.fx = { ...fxPadrao(), ...PRESETS.estudio, preset: 'estudio' }; delete f.fx.nome; }
  else if (t === 'bateria') { f = novaFaixa('bateria'); aplicaRitmo(f, 'samba'); }
  else f = novaFaixa('midi', t);
  if (f.tipo !== 'audio' && !f.original) f.original = conteudoFaixa(f);
  EST.p.faixas.push(f); EST.sel = f.id; EST.selReg = null; mudou(true); desenha();
  aviso(t === 'voz' ? 'Faixa de voz pronta. Toque no botão vermelho para gravar.' : t === 'bateria' ? 'Bateria criada com ritmo de samba. Troque o ritmo ou toque nos quadrados.' : 'Toque na grade para escrever notas; toque numa nota para apagar.');
}));
$('arquivo').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  if (!EST.p) { await App.abreNovo(f.name.replace(/\.[^.]+$/, '')); }
  importaAudio(f, f.name, EST.alvoImport);
});

// ---------- ajustes do projeto ----------
$('cfTom').innerHTML = NOMES_TOM.map((n, i) => `<option value="${i}">${n} maior</option>`).join('') + NOMES_TOM.map((n, i) => `<option value="${i}m">${n} menor</option>`).join('');
function abreConfig() {
  const p = EST.p; $('cfBpm').value = p.bpm; $('cfComp').value = p.comp.join('/'); $('cfTom').value = p.tom.r + (p.tom.minor ? 'm' : ''); $('cfMaster').value = p.master;
  $('cfContagem').checked = CONF.contagem; $('cfEco').checked = CONF.eco; $('cfLatAuto').checked = CONF.latAuto; $('cfLat').value = CONF.latMs; $('cfLat').disabled = CONF.latAuto;
  $('cfLatOut').textContent = (CONF.latAuto ? 'auto' : CONF.latMs + ' ms');
  abreFolha('folhaConfig');
}
$('bConfig').addEventListener('click', () => { if (!EST.gravando) abreConfig(); });
$('cfBpm').addEventListener('change', () => { EST.p.bpm = Math.max(40, Math.min(240, Math.round(+$('cfBpm').value || 100))); $('cfBpm').value = EST.p.bpm; garantaTamanho(); mudou(true); desenha(); });
$('cfComp').addEventListener('change', () => {
  EST.p.comp = $('cfComp').value.split('/').map(Number);
  const ps = passosCompasso(); EST.p.faixas.forEach(f => { if (f.tipo === 'bateria') Object.keys(f.padrao).forEach(k => { f.padrao[k] = f.padrao[k].padEnd(ps, '0').slice(0, ps); }); });
  garantaTamanho(); mudou(true); desenha();
});
$('cfTom').addEventListener('change', () => { const v = $('cfTom').value; EST.p.tom = { r: parseInt(v), minor: v.endsWith('m') }; mudou(); });
$('cfMaster').addEventListener('input', () => { EST.p.master = +$('cfMaster').value; aplicaMixer(); mudou(); });
$('cfContagem').addEventListener('change', () => { CONF.contagem = $('cfContagem').checked; salvaConf(); });
$('cfEco').addEventListener('change', () => { CONF.eco = $('cfEco').checked; salvaConf(); typeof Grav !== 'undefined' && Grav.soltaMic(); });
$('cfLatAuto').addEventListener('change', () => { CONF.latAuto = $('cfLatAuto').checked; $('cfLat').disabled = CONF.latAuto; $('cfLatOut').textContent = CONF.latAuto ? 'auto' : CONF.latMs + ' ms'; salvaConf(); });
$('cfLat').addEventListener('input', () => { CONF.latMs = +$('cfLat').value; $('cfLatOut').textContent = CONF.latMs + ' ms'; salvaConf(); });
$('zoomP').addEventListener('click', () => { EST.zoom = Math.min(120, EST.zoom * 1.4); desenha(); });
$('zoomM').addEventListener('click', () => { EST.zoom = Math.max(4, EST.zoom / 1.4); desenha(); });
$('titulo').addEventListener('change', () => { EST.p.titulo = $('titulo').value.trim().slice(0, 80) || 'Projeto novo'; mudou(); });

// ---------- transporte: botões ----------
$('bPlay').addEventListener('click', () => { if (EST.gravando) { Grav.para(); return; } EST.play ? para() : toca(); });
let ultimoInicio = 0;
$('bInicio').addEventListener('click', () => {
  if (EST.gravando) return;
  const agora = Date.now();
  if (agora - ultimoInicio < 400 && EST.loop) { EST.loop = false; desenhaRegua(); aviso('Repetição desligada.'); }
  ultimoInicio = agora;
  const t = EST.play; para(); EST.pos = EST.loop && EST.loopB > EST.loopA ? q2s(EST.loopA) : 0; cursor(); $('linha').scrollLeft = 0; if (t) toca();
});
$('bMetro').addEventListener('click', () => { CONF.metro = !CONF.metro; salvaConf(); $('bMetro').setAttribute('aria-pressed', CONF.metro); aviso(CONF.metro ? 'Metrônomo ligado (com contagem antes de tocar).' : 'Metrônomo desligado.'); });
$('bMetro').setAttribute('aria-pressed', CONF.metro);
document.addEventListener('keydown', e => { if ($('telaEstudio').hidden || e.target.closest('input,select,textarea')) return; if (e.code === 'Space') { e.preventDefault(); $('bPlay').click(); } if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); e.shiftKey ? Hist.refaz() : Hist.desfaz(); } });

// ---------- desfazer / refazer ----------
const Hist = {
  pilha: [], i: -1, t: 0,
  zera() { this.pilha = [JSON.stringify(EST.p)]; this.i = 0; this.botoes(); },
  marca() { clearTimeout(this.t); this.t = setTimeout(() => this.grava(), 350); },
  grava() {
    clearTimeout(this.t); if (!EST.p) return;
    const j = JSON.stringify(EST.p); if (this.pilha[this.i] === j) return;
    this.pilha = this.pilha.slice(0, this.i + 1); this.pilha.push(j);
    if (this.pilha.length > 80) this.pilha.shift();
    this.i = this.pilha.length - 1; this.botoes();
  },
  aplica(j) {
    const sel = EST.sel; EST.p = normaliza(JSON.parse(j));
    if (!EST.p.faixas.some(f => f.id === sel)) EST.sel = null;
    if (EST.selReg && !EST.p.faixas.some(f => f.regioes.some(r => r.id === EST.selReg))) EST.selReg = null;
    garantaTamanho(); desenha(); salva(); if (typeof Nuvem !== 'undefined') Nuvem.agenda(); reinicia(); this.botoes();
  },
  desfaz() { if (EST.gravando) return; this.grava(); if (this.i <= 0) return; this.i--; this.aplica(this.pilha[this.i]); aviso('Desfeito.'); },
  refaz() { if (EST.gravando) return; if (this.i >= this.pilha.length - 1) return; this.i++; this.aplica(this.pilha[this.i]); aviso('Refeito.'); },
  botoes() { $('bDesfazer').disabled = this.i <= 0; $('bRefazer').disabled = this.i >= this.pilha.length - 1; }
};
$('bDesfazer').addEventListener('click', () => Hist.desfaz());
$('bRefazer').addEventListener('click', () => Hist.refaz());

// ---------- salvar (automático, no aparelho) ----------
let filaSalvar = Promise.resolve();
function mudou(reiniciar) {
  if (!EST.p) return;
  $('salvo').textContent = 'Salvando…';
  Hist.marca();
  if (typeof Nuvem !== 'undefined') Nuvem.agenda();
  clearTimeout(EST.salvarT); EST.salvarT = setTimeout(salva, 800);
  if (reiniciar && EST.play && !EST.gravando) reinicia();
}
function resumo(p) {
  let fimQ = 0; p.faixas.forEach(f => { f.regioes.forEach(r => { fimQ = Math.max(fimQ, r.ini + r.dur * p.bpm / 60); }); f.notas.forEach(n => { fimQ = Math.max(fimQ, n.t + n.d); }); if (f.tipo === 'bateria') fimQ = Math.max(fimQ, p.compassos * p.comp[0] * 4 / p.comp[1]); });
  return { bpm: p.bpm, faixas: p.faixas.length, dur: +(fimQ * 60 / p.bpm).toFixed(1) };
}
function salva() {
  clearTimeout(EST.salvarT);
  const p = EST.p; if (!p || !EST.id) return filaSalvar;
  const reg = { id: EST.id, titulo: p.titulo, criado: EST.criado || Date.now(), editado: Date.now(), excluido: false, resumo: resumo(p), p: JSON.parse(JSON.stringify(p)), nuvem: typeof Nuvem !== 'undefined' ? Nuvem.metaPara(EST.id) : undefined };
  filaSalvar = filaSalvar.then(async () => {
    try { await Armazem.gravar(reg); $('salvo').textContent = 'Salvo às ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); }
    catch (e) { $('salvo').textContent = 'Não foi possível salvar (' + String(e && e.name || e).slice(0, 40) + ')'; }
  });
  return filaSalvar;
}
window.addEventListener('pagehide', () => { if (EST.p && EST.salvarT) salva(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && EST.p) { salva(); if (EST.play && !EST.gravando) para(); } });

// ---------- abrir / fechar projeto ----------
function abreProjeto(reg) {
  para(); desmonta();
  EST.p = normaliza(reg.p); EST.id = reg.id; EST.criado = reg.criado; EST.sel = null; EST.selReg = null; EST.pos = 0; EST.loop = false; EST.loopA = EST.loopB = 0;
  garantaTamanho(); Hist.zera();
  $('salvo').textContent = 'Salvo no aparelho';
  App.mostra('telaEstudio');
  desenha(); $('linha').scrollLeft = 0;
  if (typeof Nuvem !== 'undefined') Nuvem.abre(reg).then(() => { if (Object.keys(EST.p.audios).some(h => !EST.buf[h])) carregaAudios(); });
  else if (Object.keys(EST.p.audios).length) carregaAudios();
}
function fechaProjeto() { para(); salva(); if (typeof Nuvem !== 'undefined') Nuvem.fecha(); EST.p = null; EST.id = null; }

// ---------- exemplo ----------
function projetoExemplo() {
  const p = novoProjeto('Exemplo · samba em Dó'); p.bpm = 96; p.compassos = 8;
  const antes = EST.p; EST.p = p;
  const bat = novaFaixa('bateria'); aplicaRitmo(bat, 'samba'); bat.vol = 0.7; p.faixas.push(bat);
  const pi = novaFaixa('midi', 'piano'); p.faixas.push(pi);
  const bx = novaFaixa('midi', 'baixo'); p.faixas.push(bx);
  const prog = [[48, [0, 4, 7]], [45, [0, 3, 7]], [50, [0, 3, 7]], [43, [0, 4, 7, 10]]];
  for (let c = 0; c < 8; c++) {
    const [r, iv] = prog[c % 4];
    iv.forEach(d => { pi.notas.push({ p: r + 12 + d, t: c * 4, d: 1.5, v: 0.6 }); pi.notas.push({ p: r + 12 + d, t: c * 4 + 2.5, d: 1.5, v: 0.5 }); });
    bx.notas.push({ p: r - 12, t: c * 4, d: 1, v: 0.9 }, { p: r - 12 + 7, t: c * 4 + 2, d: 1, v: 0.8 }, { p: r - 12, t: c * 4 + 3, d: 0.5, v: 0.7 });
  }
  pi.fx.reverb = 0.25; pi.original = conteudoFaixa(pi); bx.original = conteudoFaixa(bx);
  const voz = novaFaixa('audio', null, 'Voz 1'); voz.voz = true; voz.fx = { ...fxPadrao(), ...PRESETS.estudio, preset: 'estudio' }; delete voz.fx.nome; p.faixas.push(voz);
  EST.p = antes;
  return p;
}

// ---------- exportar WAV ----------
async function exporta(semVoz) {
  fechaFolhas();
  if (!EST.p || !EST.p.faixas.length) { aviso('Adicione faixas antes de exportar.'); return; }
  para();
  await iniciaContexto();
  await carregaAudios();
  let fimQ = 0;
  EST.p.faixas.forEach(f => { if (semVoz && ehVoz(f)) return; if (f.tipo === 'audio') f.regioes.forEach(r => { fimQ = Math.max(fimQ, r.ini + s2q(r.dur)); }); else if (f.tipo === 'midi') f.notas.forEach(n => { fimQ = Math.max(fimQ, n.t + n.d); }); else fimQ = Math.max(fimQ, totalQ()); });
  if (!fimQ) { aviso('Não há nada para exportar nessas faixas.'); return; }
  const dur = q2s(Math.min(totalQ(), Math.ceil(fimQ / barQ()) * barQ())) + 2.5;
  if (dur > 15 * 60) { aviso('A música passa de 15 minutos; diminua o número de compassos.'); return; }
  aviso('Gerando o WAV… (' + mmss(dur) + ')', true);
  try {
    const out = await Tone.Offline(async ({ transport }) => { const pr = monta({ exportando: true, semVoz }); await Promise.all(pr); transport.start(0); }, dur, 2, 44100);
    EST.g = null;
    const ab = out.get(), blob = new Blob([wav([ab.getChannelData(0), ab.getChannelData(1)], ab.sampleRate)], { type: 'audio/wav' });
    const nome = ((EST.p.titulo || 'mixagem') + (semVoz ? ' (base)' : '')).replace(/[\\/:*?"<>|]+/g, '_').slice(0, 80) + '.wav';
    const r = await entregaArquivo(blob, nome);
    aviso(r === 'cancelado' ? 'Exportação cancelada.' : 'Pronto: ' + nome + ' (' + (blob.size / 1048576).toFixed(1) + ' MB).');
  } catch (e) { EST.g = null; aviso('Não foi possível exportar: ' + String(e && (e.message || e)).slice(0, 100), true); }
}
$('exportar').addEventListener('click', () => { if (!EST.gravando) abreFolha('folhaExport'); });
$('exMix').addEventListener('click', () => exporta(false));
$('exBase').addEventListener('click', () => exporta(true));

window.addEventListener('tema', () => { if (EST.p && !$('telaEstudio').hidden) desenha(); });
