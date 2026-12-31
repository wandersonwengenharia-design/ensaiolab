// EnsaioLab · Rev. 07 — partitura tocando (MusicXML), acompanhando nota por nota no teclado e nos instrumentos de corda
'use strict';
function carregaScript(src) {
  carregaScript.p = carregaScript.p || {};
  return carregaScript.p[src] ||= new Promise((ok, err) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { delete carregaScript.p[src]; err(new Error('não consegui carregar ' + src)); }; document.head.append(s); });
}
const NOMES_NOTA = ['Dó', 'Dó♯', 'Ré', 'Mi♭', 'Mi', 'Fá', 'Fá♯', 'Sol', 'Sol♯', 'Lá', 'Si♭', 'Si'];
const nomeNota = m => NOMES_NOTA[m % 12] + (Math.floor(m / 12) - 1);

const PT = {
  osmd: null, steps: [], cur: 0, tocando: false, baseBpm: 100, F: 1, zoom: innerWidth < 600 ? 0.7 : 1,
  t0: 0, s0: 0, prox: 0, raf: 0, acesas: [], gnotas: [], lo: 48, hi: 84, synth: null, click: null, pronta: false,
  vis: 'teclado', ultimas: [], maoAnt: 0, item: null, arrastando: false,
  TIMBRES: {
    piano: { o: { type: 'triangle8' }, e: { attack: 0.004, decay: 0.9, sustain: 0.12, release: 0.9 }, v: -8 },
    organ: { o: { type: 'fatsine', count: 3, spread: 12 }, e: { attack: 0.02, decay: 0.1, sustain: 0.9, release: 0.15 }, v: -12 },
    strings: { o: { type: 'fatsawtooth', count: 3, spread: 22 }, e: { attack: 0.12, decay: 0.2, sustain: 0.8, release: 0.6 }, v: -18 },
    pluck: { o: { type: 'triangle' }, e: { attack: 0.002, decay: 1.4, sustain: 0, release: 0.6 }, v: -4 },
    flute: { o: { type: 'sine' }, e: { attack: 0.06, decay: 0.1, sustain: 0.85, release: 0.25 }, v: -6 }
  },
  // cordas da 1ª (mais aguda) para a última; esc = oitava de escrita (violão soa 8ª abaixo do escrito)
  CORDAS: {
    violao: { nome: 'Violão', cordas: [64, 59, 55, 50, 45, 40], esc: -12, txt: 'Mi Si Sol Ré Lá Mi · soa 8ª abaixo do escrito' },
    cavaco: { nome: 'Cavaquinho', cordas: [74, 71, 67, 62], esc: 0, txt: 'Ré Sol Si Ré (da 4ª para a 1ª corda)' },
    bandolim: { nome: 'Bandolim', cordas: [76, 69, 62, 55], esc: 0, txt: 'Sol Ré Lá Mi (cordas duplas, como violino)' }
  },

  async prepara() {
    if (this.osmd) return;
    await carregaScript('vendor/osmd.js');
    this.osmd = new opensheetmusicdisplay.OpenSheetMusicDisplay($('ptFolha'), {
      autoResize: true, backend: 'svg', drawTitle: true, drawPartNames: false,
      followCursor: false, cursorsOptions: [{ type: 0, color: '#e5675a', alpha: 0.55, follow: false }]
    });
  },
  // ---------- abrir ----------
  async abre(conteudo, titulo, item) {
    App.mostra('telaPartitura');
    this.item = item || null; this.pausa(); this.pronta = false;
    $('ptTitulo').textContent = titulo || 'Partitura'; $('ptInfo').textContent = 'Lendo…';
    $('ptNotas').textContent = '—'; $('ptOnde').textContent = '';
    try {
      await this.prepara();
      await this.osmd.load(conteudo);
      this.osmd.zoom = this.zoom; this.osmd.render();
      this.baseBpm = this.osmd.Sheet.DefaultStartTempoInBpm || 100;
      this.linhaDoTempo();
      const sb = this.baseBpm; this.F = 1; $('ptAndamento').value = Math.round(sb); $('ptBpm').textContent = Math.round(sb) + ' bpm';
      this.pronta = true; this.irPara(0);
      $('ptInfo').textContent = `${this.steps.compassos} compassos · ${Math.round(sb)} bpm`;
      $('ptEstante').scrollTop = 0;
      return true;
    } catch (e) {
      $('ptFolha').innerHTML = '<p class="pt-erro"></p>';
      $('ptFolha').firstChild.textContent = 'Não foi possível ler esta partitura. Use MusicXML (.musicxml, .xml ou .mxl). Detalhe: ' + String(e && e.message || e).slice(0, 160);
      $('ptInfo').textContent = 'Erro ao carregar';
      return false;
    }
  },
  linhaDoTempo() {
    const osmd = this.osmd, steps = []; osmd.cursor.reset();
    const it = osmd.cursor.Iterator; let sec = 0, prevT = 0, bpm = it.CurrentMeasure && it.CurrentMeasure.TempoInBPM > 0 ? it.CurrentMeasure.TempoInBPM : this.baseBpm;
    this.baseBpm = bpm;
    while (!it.EndReached) {
      const t = it.currentTimeStamp.RealValue, m = it.CurrentMeasure;   // t em semibreves
      sec += (t - prevT) * 240 / bpm; prevT = t;
      if (m && m.TempoInBPM > 0) bpm = m.TempoInBPM;
      const notas = [];
      for (const ve of it.CurrentVoiceEntries || []) {
        if (ve.IsGrace) continue;
        for (const n of ve.Notes) {
          if (n.isRest() || !n.Pitch) continue;
          const tie = n.NoteTie, soa = !(tie && tie.StartNote !== n), dur = tie && soa ? tie.Duration.RealValue : n.Length.RealValue;
          notas.push({ midi: n.halfTone + 12, len: dur * 240 / bpm, dq: dur * 4, soa });
        }
      }
      steps.push({ sec, t, notas, compasso: it.CurrentMeasureIndex + 1, bpm });
      it.moveToNext();
    }
    const fim = steps[steps.length - 1];
    steps.total = fim ? fim.sec + Math.max(0.5, ...fim.notas.map(n => n.len)) : 0;
    steps.compassos = fim ? fim.compasso : 1;
    osmd.cursor.reset();
    this.steps = steps;
    const ms = steps.flatMap(s => s.notas.map(n => n.midi));
    let lo = ms.length ? Math.min(...ms) : 60, hi = ms.length ? Math.max(...ms) : 72;
    lo = Math.min(lo, 60) - (Math.min(lo, 60) % 12); hi = Math.max(hi, lo + 23); hi += 11 - (hi % 12);
    if (hi - lo > 72) { lo = Math.max(lo, 24); hi = Math.min(hi, 96); }
    this.lo = lo; this.hi = hi; this.teclado();
  },
  // ---------- teclado e braço ----------
  teclado() {
    const brancas = []; for (let m = this.lo; m <= this.hi; m++) if (![1, 3, 6, 8, 10].includes(m % 12)) brancas.push(m);
    const w = 100 / brancas.length;
    let h = brancas.map(m => `<i data-m="${m}">${m % 12 === 0 ? `<em>Dó${m / 12 - 1}</em>` : ''}</i>`).join('');
    brancas.forEach((m, i) => { if ([0, 2, 5, 7, 9].includes(m % 12) && m + 1 <= this.hi) h += `<u data-m="${m + 1}" style="left:${(i + 1) * w - w * 0.32}%;width:${w * 0.64}%"></u>`; });
    $('ptKb').innerHTML = h;
  },
  maxTraste: () => ($('ptBraco').clientWidth || 360) < 520 ? 12 : 15,
  posicoes(midis, ins, nf) {   // uma nota por corda, mão compacta, perto da posição anterior
    const lo = ins.cordas[ins.cordas.length - 1], hi = ins.cordas[0] + nf, vistos = new Map();
    midis.forEach(m => {
      let x = m + ins.esc, oit = 0;
      if ((x < lo || x > hi) && m >= lo && m <= hi) x = m;
      while (x < lo) { x += 12; oit++; } while (x > hi) { x -= 12; oit--; }
      if (!vistos.has(x) || vistos.get(x) !== 0) vistos.set(x, oit);
    });
    const ns = [...vistos].sort((a, b) => b[0] - a[0]).slice(0, ins.cordas.length);
    const cand = ns.map(([x]) => ins.cordas.map((c, ci) => ({ ci, f: x - c })).filter(o => o.f >= 0 && o.f <= nf));
    let melhor = null, mc = 1e9; const usa = new Set(), esc = [], maoAnt = this.maoAnt;
    (function dfs(i) {
      if (i === ns.length) {
        const fr = esc.filter(o => o && o.f > 0).map(o => o.f), span = fr.length ? Math.max(...fr) - Math.min(...fr) : 0;
        const centro = fr.length ? fr.reduce((a, b) => a + b, 0) / fr.length : maoAnt;
        const custo = (span > 4 ? 50 : 0) + span * 2 + esc.reduce((a, o) => a + (o ? o.f : 0), 0) * 0.15 + Math.abs(centro - maoAnt) * 0.6;
        if (custo < mc) { mc = custo; melhor = esc.slice(); }
        return;
      }
      if (!cand[i].length) { esc.push(null); dfs(i + 1); esc.pop(); return; }
      for (const o of cand[i]) if (!usa.has(o.ci)) { usa.add(o.ci); esc.push(o); dfs(i + 1); esc.pop(); usa.delete(o.ci); }
    })(0);
    if (!melhor) return [];
    const res = melhor.map((o, i) => o && { ...o, midi: ns[i][0], oit: ns[i][1] }).filter(Boolean);
    const fr = res.filter(o => o.f > 0).map(o => o.f);
    if (fr.length) this.maoAnt = fr.reduce((a, b) => a + b, 0) / fr.length;
    return res;
  },
  braco(midis) {
    const ins = this.CORDAS[this.vis], el = $('ptBraco'), nC = ins.cordas.length, nf = this.maxTraste();
    const W = el.clientWidth || 360, zi = this.zi || 1, esp = Math.round((nC === 6 ? 17 : 21) * zi), topo = 14, H = topo + esp * (nC - 1) + 30;
    el.style.height = H + 'px';
    const x0 = 68, x1 = W - 10, larg = (x1 - x0) / nf, fx = f => f === 0 ? x0 - 13 : x0 + (f - 0.5) * larg, cy = ci => topo + ci * esp;
    let g = `<rect x="${x0}" y="${topo - 7}" width="${x1 - x0}" height="${esp * (nC - 1) + 14}" fill="#3a2b22" rx="6"/>`;
    [3, 5, 7, 9, 12, 15].filter(f => f <= nf).forEach(f => {
      const ym = topo + esp * (nC - 1) / 2, x = fx(f);
      g += f === 12 ? `<circle cx="${x}" cy="${ym - esp}" r="4" fill="#d9c9ae"/><circle cx="${x}" cy="${ym + esp}" r="4" fill="#d9c9ae"/>` : `<circle cx="${x}" cy="${ym}" r="4" fill="#d9c9ae"/>`;
    });
    for (let f = 1; f <= nf; f++) { const x = x0 + f * larg; g += `<line x1="${x}" x2="${x}" y1="${topo - 7}" y2="${cy(nC - 1) + 7}" stroke="#a7978a" stroke-width="1.5"/>`; }
    g += `<rect x="${x0 - 4}" y="${topo - 7}" width="5" height="${esp * (nC - 1) + 14}" fill="#efe4cf"/>`;
    ins.cordas.forEach((c, ci) => {
      g += `<line x1="${x0}" x2="${x1}" y1="${cy(ci)}" y2="${cy(ci)}" stroke="#e6d8bf" stroke-width="${(0.8 + ci * (nC === 6 ? 0.35 : 0.4)).toFixed(2)}"/>`;
      g += `<text x="6" y="${cy(ci) + 4}" font-size="12" font-family="Jost,sans-serif" fill="${tc('#4f6660', '#a9bdb6')}">${ci + 1}ª ${NOMES_NOTA[c % 12]}</text>`;
    });
    for (let f = 1; f <= nf; f++) if ([1, 3, 5, 7, 9, 12, 15].includes(f)) g += `<text x="${fx(f)}" y="${H - 6}" text-anchor="middle" font-size="11" font-family="Jost,sans-serif" fill="${tc('#7a8f89', '#8ea49e')}">${f}</text>`;
    let fora = false;
    this.posicoes(midis, ins, nf).forEach(o => {
      const x = fx(o.f), y = cy(o.ci), nome = NOMES_NOTA[o.midi % 12];
      if (o.oit) fora = true;
      g += o.f === 0 ? `<circle cx="${x}" cy="${y}" r="8" fill="#ffffff" stroke="#12a58b" stroke-width="3"/>`
        : `<circle cx="${x}" cy="${y}" r="${Math.min(10, esp / 2 + 1)}" fill="#1fc7a4" stroke="#ffffff" stroke-width="2"/><text x="${x}" y="${y + 4}" text-anchor="middle" font-size="${nome.length > 3 ? 8 : 10}" font-weight="700" font-family="Jost,sans-serif" fill="#ffffff">${nome}</text>`;
    });
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Braço do ${ins.nome} com as notas atuais">${g}</svg>`;
    $('ptAfin').textContent = ins.txt + (fora ? ' · nota fora da extensão, mostrada em outra oitava' : '') + (midis.length > nC ? ` · só as ${nC} notas mais agudas` : '');
  },
  trocaVis(v) {
    this.vis = v; this.maoAnt = 0; CONF.ptVis = v; salvaConf();
    document.querySelectorAll('#ptVis button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v));
    $('ptKb').hidden = v !== 'teclado'; $('ptBraco').hidden = v === 'teclado';
    if (v === 'teclado') $('ptAfin').textContent = '';
    this.acende(this.ultimas);
  },
  acende(midis) {
    this.ultimas = midis;
    if (this.vis !== 'teclado') { this.braco(midis); return; }
    this.acesas.forEach(el => el.classList.remove('on'));
    this.acesas = midis.map(m => document.querySelector(`#ptKb [data-m="${m}"]`)).filter(Boolean);
    this.acesas.forEach(el => el.classList.add('on'));
  },
  // ---------- cursor ----------
  pinta(cor) { this.gnotas.forEach(g => { try { g.getSVGGElement().querySelectorAll('path,rect,use').forEach(p => { p.setAttribute('fill', cor); p.setAttribute('stroke', cor); }); } catch (e) {} }); },
  marca(i) {
    this.pinta('#000');
    const s = this.steps[i]; if (!s) return;
    try { this.gnotas = this.osmd.cursor.GNotesUnderCursor(); } catch (e) { this.gnotas = []; }
    this.pinta('#c8483b');
    const soando = s.notas.map(n => n.midi);
    $('ptNotas').textContent = soando.length ? [...new Set(soando)].sort((a, b) => b - a).map(nomeNota).join(' · ') : 'pausa';
    $('ptOnde').textContent = `Compasso ${s.compasso} de ${this.steps.compassos} · ${Math.round(s.bpm * this.F)} bpm`;
    this.acende(soando); this.posicao(s.sec);
    const el = this.osmd.cursor.cursorElement, st = $('ptEstante');
    if (el) { const y = el.offsetTop + $('ptFolha').offsetTop, h = el.offsetHeight; if (y < st.scrollTop + 20 || y + h > st.scrollTop + st.clientHeight - 20) st.scrollTo({ top: y - st.clientHeight * 0.25, behavior: 'smooth' }); }
  },
  irPara(i) { const c = this.osmd.cursor; c.reset(); c.show(); for (let k = 0; k < i; k++) c.next(); this.cur = i; this.marca(i); },
  posicao(sec) {
    if (this.arrastando || !this.steps.total) return;
    const pc = Math.min(100, 100 * sec / this.steps.total);
    $('ptProg').style.width = pc + '%'; $('ptPino').style.left = pc + '%';
    $('ptBarraP').setAttribute('aria-valuenow', Math.round(pc));
    $('ptT').textContent = mmss(sec / this.F); $('ptD').textContent = mmss(this.steps.total / this.F);
  },
  salta(i) {
    if (!this.pronta || !this.steps.length) return;
    i = Math.max(0, Math.min(this.steps.length - 1, i));
    const t = this.tocando; if (t) { this.tocando = false; cancelAnimationFrame(this.raf); this.synth && this.synth.releaseAll(); }
    this.irPara(i); if (t) this.toca();
  },
  inicioCompasso(c) { return this.steps.findIndex(s => s.compasso >= c); },
  volta() {
    if (!this.steps.length) return;
    const c = this.steps[this.cur].compasso, ini = this.inicioCompasso(c);
    const noInicio = this.cur === ini && (!this.tocando || this.agora() - this.steps[ini].sec < 0.6 * this.F);
    this.salta(noInicio ? Math.max(0, this.inicioCompasso(c - 1)) : ini);
  },
  avanca() { if (!this.steps.length) return; const i = this.inicioCompasso(this.steps[this.cur].compasso + 1); if (i > 0) this.salta(i); },
  passoDoTempo(sec) { let i = 0; while (i + 1 < this.steps.length && this.steps[i + 1].sec <= sec + 1e-6) i++; return i; },
  previa(fr) {
    const i = this.passoDoTempo(fr * this.steps.total), pc = fr * 100;
    $('ptProg').style.width = pc + '%'; $('ptPino').style.left = pc + '%';
    const d = $('ptDica'); d.hidden = false; d.style.left = Math.min(85, Math.max(15, pc)) + '%';
    d.textContent = 'Compasso ' + this.steps[i].compasso + ' · ' + mmss(this.steps[i].sec / this.F);
    return i;
  },
  // ---------- reprodução (agendador com antecipação) ----------
  agora() { return this.s0 + (Tone.now() - this.t0) * this.F; },
  criaSynth() {
    if (this.synth) { this.synth.releaseAll(); this.synth.dispose(); }
    const t = this.TIMBRES[$('ptTimbre').value] || this.TIMBRES.piano;
    this.synth = new Tone.PolySynth(Tone.Synth, { oscillator: t.o, envelope: t.e }).toDestination();
    this.synth.maxPolyphony = 48; this.synth.volume.value = t.v;
    if (!this.click) { this.click = new Tone.MembraneSynth({ octaves: 2, envelope: { attack: 0.001, decay: 0.05, sustain: 0, release: 0.02 } }).toDestination(); this.click.volume.value = -14; }
  },
  agenda() {
    const f = this.F, ate = this.agora() + 0.35 * f;
    while (this.prox < this.steps.length && this.steps[this.prox].sec <= ate) {
      const s = this.steps[this.prox], quando = this.t0 + (s.sec - this.s0) / f;
      s.notas.forEach(n => { if (n.soa) this.synth.triggerAttackRelease(Tone.Frequency(n.midi, 'midi').toFrequency(), Math.max(0.05, n.len / f * 0.95), Math.max(quando, Tone.now()), 0.8); });
      this.prox++;
    }
    if (CONF.ptMetro) {
      const beat = 60 / this.baseBpm; let b = Math.ceil(this.agora() / beat - 1e-6) * beat;
      for (; b <= ate; b += beat) if (b > this.ultBeat) { this.click.triggerAttackRelease('C5', 0.03, Math.max(this.t0 + (b - this.s0) / f, Tone.now())); this.ultBeat = b; }
    }
  },
  laco() {
    if (!this.tocando) return;
    this.agenda();
    const p = this.agora(); let mudou = false;
    while (this.cur + 1 < this.steps.length && this.steps[this.cur + 1].sec <= p) { this.osmd.cursor.next(); this.cur++; mudou = true; }
    if (mudou) this.marca(this.cur); else this.posicao(p);
    if (p >= this.steps.total) { this.para(); return; }
    this.raf = requestAnimationFrame(() => this.laco());
  },
  async toca() {
    if (!this.pronta || !this.steps.length) return;
    desbloqueiaSom(); await Tone.start();
    if (!this.synth) this.criaSynth();
    this.tocando = true; this.icone();
    this.s0 = this.steps[this.cur].sec; this.t0 = Tone.now() + 0.08; this.prox = this.cur; this.ultBeat = this.s0 - 1e-3;
    this.marca(this.cur);
    this.raf = requestAnimationFrame(() => this.laco());
  },
  pausa() { this.tocando = false; cancelAnimationFrame(this.raf); this.synth && this.synth.releaseAll(); this.icone(); },
  para() { this.pausa(); if (this.pronta) this.irPara(0); },
  icone() {
    $('ptPlayIco').innerHTML = this.tocando ? '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>' : '<path d="M7 4l14 8-14 8z"/>';
    $('ptPlay').setAttribute('aria-label', this.tocando ? 'Pausar' : 'Tocar');
  },
  aplicaZoom(d) { this.zoom = Math.min(2, Math.max(0.4, +(this.zoom + d).toFixed(2))); CONF.ptZoom = this.zoom; salvaConf(); if (!this.pronta) return; this.osmd.zoom = this.zoom; this.osmd.render(); this.irPara(this.cur); },
  // ---------- levar para o Estúdio (vira uma faixa de piano com as notas) ----------
  async aoEstudio() {
    if (!this.pronta) return;
    this.pausa();
    const ts = (() => { try { const t = this.osmd.Sheet.SourceMeasures[0].ActiveTimeSignature; return [t.Numerator, t.Denominator]; } catch (e) { return [4, 4]; } })();
    const titulo = ($('ptTitulo').textContent || 'Partitura').slice(0, 80), p = novoProjeto(titulo);
    p.bpm = Math.max(40, Math.min(240, Math.round(this.baseBpm))); p.comp = [4, 2, 3, 6].includes(ts[0]) && [2, 4, 8].includes(ts[1]) ? ts : [4, 4];
    const notas = [];
    this.steps.forEach(s => s.notas.forEach(n => { if (n.soa) notas.push({ p: n.midi, t: +(s.t * 4).toFixed(4), d: +Math.max(0.125, n.dq).toFixed(4), v: 0.8 }); }));
    await App.abreNovo(titulo, p);
    const f = novaFaixa('midi', 'piano', 'Partitura'); f.notas = notas; f.original = conteudoFaixa(f); f.original.nome = 'partitura';
    EST.p.faixas.push(f); EST.sel = f.id; garantaTamanho(); mudou(); desenha();
    aviso('Partitura aberta no Estúdio como faixa de piano. Grave sua voz ou instrumento por cima.');
  }
};

// ---------- eventos ----------
document.querySelectorAll('#ptVis button').forEach(b => b.addEventListener('click', () => PT.trocaVis(b.dataset.v)));
new ResizeObserver(() => { if (PT.vis !== 'teclado' && !$('telaPartitura').hidden) PT.braco(PT.ultimas); }).observe($('ptBraco'));
$('ptPlay').addEventListener('click', () => PT.tocando ? PT.pausa() : PT.toca());
$('ptStop').addEventListener('click', () => PT.para());
$('ptVolta').addEventListener('click', () => PT.volta());
$('ptAvanca').addEventListener('click', () => PT.avanca());
$('ptAndamento').addEventListener('input', e => {
  $('ptBpm').textContent = e.target.value + ' bpm';
  if (PT.tocando) { PT.s0 = PT.agora(); PT.t0 = Tone.now(); }
  PT.F = +e.target.value / PT.baseBpm;
  if (PT.steps[PT.cur]) PT.posicao(PT.tocando ? PT.agora() : PT.steps[PT.cur].sec);
});
$('ptTimbre').addEventListener('change', () => { CONF.ptTimbre = $('ptTimbre').value; salvaConf(); if (PT.synth) PT.criaSynth(); });
$('ptMetro').addEventListener('click', () => { CONF.ptMetro = !CONF.ptMetro; salvaConf(); $('ptMetro').setAttribute('aria-pressed', !!CONF.ptMetro); });
$('ptAoEstudio').addEventListener('click', () => PT.aoEstudio());
$('ptVoltar').addEventListener('click', () => { PT.pausa(); App.mostra('telaProjetos'); Bib.lista(); });
{
  const B = $('ptBarraP'), fr = e => { const r = B.getBoundingClientRect(); return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); };
  B.addEventListener('pointerdown', e => { if (!PT.pronta || !PT.steps.length) return; PT.arrastando = true; B.setPointerCapture(e.pointerId); PT.previa(fr(e)); });
  B.addEventListener('pointermove', e => { if (PT.arrastando) PT.previa(fr(e)); });
  B.addEventListener('pointerup', e => { if (!PT.arrastando) return; const i = PT.previa(fr(e)); PT.arrastando = false; $('ptDica').hidden = true; PT.salta(i); });
  B.addEventListener('pointercancel', () => { PT.arrastando = false; $('ptDica').hidden = true; if (PT.steps[PT.cur]) PT.posicao(PT.steps[PT.cur].sec); });
  B.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') { e.preventDefault(); PT.volta(); } else if (e.key === 'ArrowRight') { e.preventDefault(); PT.avanca(); } else if (e.key === 'Home') { e.preventDefault(); PT.salta(0); } });
}
document.addEventListener('keydown', e => { if ($('telaPartitura').hidden || e.target.closest('input,select,textarea')) return; if (e.code === 'Space') { e.preventDefault(); $('ptPlay').click(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden && PT.tocando) PT.pausa(); });
window.addEventListener('resize', () => { if (PT.pronta && !$('telaPartitura').hidden) setTimeout(() => PT.irPara(PT.cur), 400); });
if (CONF.ptTimbre) $('ptTimbre').value = CONF.ptTimbre;
$('ptMetro').setAttribute('aria-pressed', !!CONF.ptMetro);
PT.vis = PT.CORDAS[CONF.ptVis] ? CONF.ptVis : 'teclado';
document.querySelectorAll('#ptVis button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === PT.vis));
$('ptKb').hidden = PT.vis !== 'teclado'; $('ptBraco').hidden = PT.vis === 'teclado';

// Exemplo embutido: Ode à Alegria (Beethoven, domínio público)
function exemploXML() {
  const tipo = { 1: 'eighth', 2: 'quarter', 3: 'quarter', 4: 'half', 8: 'whole' };
  const nota = (s, d, staff, voice) => `<note><pitch><step>${s[0]}</step><octave>${s.slice(1)}</octave></pitch><duration>${d}</duration><voice>${voice}</voice><type>${tipo[d]}</type>${d === 3 ? '<dot/>' : ''}<staff>${staff}</staff></note>`;
  const mel = [[['E4', 2], ['E4', 2], ['F4', 2], ['G4', 2]], [['G4', 2], ['F4', 2], ['E4', 2], ['D4', 2]], [['C4', 2], ['C4', 2], ['D4', 2], ['E4', 2]], [['E4', 3], ['D4', 1], ['D4', 4]],
    [['E4', 2], ['E4', 2], ['F4', 2], ['G4', 2]], [['G4', 2], ['F4', 2], ['E4', 2], ['D4', 2]], [['C4', 2], ['C4', 2], ['D4', 2], ['E4', 2]], [['D4', 3], ['C4', 1], ['C4', 4]]];
  const bai = [[['C3', 8]], [['G2', 8]], [['C3', 8]], [['G2', 8]], [['C3', 8]], [['G2', 8]], [['C3', 8]], [['G2', 4], ['C3', 4]]];
  let ms = '';
  mel.forEach((m, i) => {
    const a = i === 0 ? '<attributes><divisions>2</divisions><key><fifths>0</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time><staves>2</staves><clef number="1"><sign>G</sign><line>2</line></clef><clef number="2"><sign>F</sign><line>4</line></clef></attributes><direction placement="above"><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>100</per-minute></metronome></direction-type><sound tempo="100"/></direction>' : '';
    ms += `<measure number="${i + 1}">${a}${m.map(n => nota(n[0], n[1], 1, 1)).join('')}<backup><duration>8</duration></backup>${bai[i].map(n => nota(n[0], n[1], 2, 2)).join('')}${i === 7 ? '<barline location="right"><bar-style>light-heavy</bar-style></barline>' : ''}</measure>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 3.1 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd"><score-partwise version="3.1"><work><work-title>Ode à Alegria</work-title></work><identification><creator type="composer">L. v. Beethoven</creator></identification><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1">${ms}</part></score-partwise>`;
}

// Rev. 13: tamanho do instrumento e posição (em cima ou embaixo da partitura)
PT.zi = CONF.ptInst || 1;
PT.zoom = CONF.ptZoom || PT.zoom;
PT.instTam = function (d, abs) {
  this.zi = Math.min(1.8, Math.max(0.7, +(abs ? d : this.zi + d).toFixed(2))); CONF.ptInst = this.zi; salvaConf();
  document.documentElement.style.setProperty('--pt-zi', this.zi);
  if (this.vis !== 'teclado') this.braco(this.ultimas || []);
};
PT.lugarInstr = function (p) {
  CONF.ptPos = p; salvaConf();
  $('telaPartitura').classList.toggle('instr-cima', p === 'cima');
  $('ptPos').setAttribute('aria-label', p === 'cima' ? 'Pôr o instrumento embaixo da partitura' : 'Pôr o instrumento em cima da partitura');
  $('ptPos').classList.toggle('cima', p === 'cima');
};
$('ptPos').addEventListener('click', () => PT.lugarInstr(CONF.ptPos === 'cima' ? 'baixo' : 'cima'));
PT.instTam(0); PT.lugarInstr(CONF.ptPos === 'cima' ? 'cima' : 'baixo');

// Rev. 14: tamanho por gesto de pinça (dois dedos), sem botões ocupando a tela
// partitura: pinça = zoom (prévia instantânea, redesenha ao soltar); toque duplo = volta ao padrão
// instrumento: pinça = tamanho do teclado/braço; toque duplo = 100%
PT.pinca = function (alvo, selo, ini, prev, fim) {
  let d0 = 0, base = 1, v = 1, t = 0, ultimoToque = 0;
  const dist = e => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
  const mostra = x => { selo.textContent = Math.round(x * 100) + '%'; selo.hidden = false; clearTimeout(t); };
  const esconde = () => { t = setTimeout(() => { selo.hidden = true; }, 700); };
  alvo.addEventListener('touchstart', e => {
    if (e.touches.length === 2) { d0 = dist(e); base = ini(); v = base; mostra(v / PT.padrao(alvo)); e.preventDefault(); }
    else if (e.touches.length === 1) { const ag = Date.now(); if (ag - ultimoToque < 300) { e.preventDefault(); fim(PT.padrao(alvo)); mostra(1); esconde(); ultimoToque = 0; return; } ultimoToque = ag; }
  }, { passive: false });
  // move/fim escutados na janela: o desenho do braço é refeito durante o gesto e o alvo do toque pode sair da página
  window.addEventListener('touchmove', e => {
    if (e.touches.length !== 2 || !d0) return; e.preventDefault();
    v = base * dist(e) / d0; v = prev(v); mostra(v / PT.padrao(alvo));
  }, { passive: false });
  ['touchend', 'touchcancel'].forEach(ev => window.addEventListener(ev, e => { if (d0 && e.touches.length < 2) { d0 = 0; fim(v); esconde(); } }));
  ['gesturestart', 'gesturechange'].forEach(ev => alvo.addEventListener(ev, e => e.preventDefault()));
};
PT.padrao = alvo => alvo === $('ptEstante') ? (innerWidth < 600 ? 0.7 : 1) : 1;
{
  const folha = $('ptFolha');
  PT.pinca($('ptEstante'), $('ptPincaV'), () => PT.zoom,
    v => { v = Math.min(2, Math.max(0.4, v)); folha.style.transformOrigin = 'top center'; folha.style.transform = `scale(${v / PT.zoom})`; return v; },
    v => { folha.style.transform = ''; PT.aplicaZoom(Math.min(2, Math.max(0.4, v)) - PT.zoom); });
  let rq = 0;
  PT.pinca(document.querySelector('.pt-instr'), $('ptPincaI'), () => PT.zi,
    v => { v = Math.min(1.8, Math.max(0.7, v)); cancelAnimationFrame(rq); rq = requestAnimationFrame(() => PT.instTam(v, true)); return v; },
    v => PT.instTam(v, true));
}
