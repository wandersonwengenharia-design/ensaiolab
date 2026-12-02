// EnsaioLab · Afinador (Rev. 03) — detecção de altura pelo método YIN, no próprio aparelho
'use strict';
const Afinador = (() => {
  const NOTAS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const NOMES = ['Dó', 'Dó#', 'Ré', 'Ré#', 'Mi', 'Fá', 'Fá#', 'Sol', 'Sol#', 'Lá', 'Lá#', 'Si'];
  // cordas em número MIDI (da mais grave para a mais aguda)
  const INST = {
    cromatico: [],
    violao: [40, 45, 50, 55, 59, 64],        // Mi Lá Ré Sol Si Mi
    cavaquinho: [62, 67, 71, 74],            // Ré Sol Si Ré
    bandolim: [55, 62, 69, 76],              // Sol Ré Lá Mi
    ukulele: [67, 60, 64, 69],               // Sol Dó Mi Lá
    baixo: [28, 33, 38, 43]                  // Mi Lá Ré Sol
  };
  let ctx = null, stream = null, an = null, buf = null, raf = 0, ultimo = 0, hist = [], ativo = false, corda = null;
  const midiDe = f => 69 + 12 * Math.log2(f / CONF.a4);
  const freqDe = m => CONF.a4 * Math.pow(2, (m - 69) / 12);

  function yin(x, sr) {
    const N = x.length, W = N >> 1;
    let rms = 0; for (let i = 0; i < N; i++) rms += x[i] * x[i]; rms = Math.sqrt(rms / N);
    if (rms < 0.008) return null;
    const d = new Float32Array(W), minT = Math.floor(sr / 1400), maxT = Math.min(W - 2, Math.floor(sr / 38));
    for (let t = 1; t <= maxT + 1; t++) { let s = 0; for (let i = 0; i < W; i++) { const v = x[i] - x[i + t]; s += v * v; } d[t] = s; }
    d[0] = 1; let run = 0;
    for (let t = 1; t <= maxT + 1; t++) { run += d[t]; d[t] = run ? d[t] * t / run : 1; }
    let tau = -1;
    for (let t = minT; t <= maxT; t++) if (d[t] < 0.15) { while (t + 1 <= maxT && d[t + 1] < d[t]) t++; tau = t; break; }
    if (tau < 0) return null;
    const a = d[tau - 1], b = d[tau], c = d[tau + 1], den = a - 2 * b + c, sh = den ? (a - c) / (2 * den) : 0;
    return { f: sr / (tau + sh), conf: 1 - b, rms };
  }
  function cordas() {
    const C = $('afCordas'); C.innerHTML = ''; const lista = INST[CONF.afInst] || [];
    lista.forEach((m, i) => {
      const b = document.createElement('button'); b.textContent = NOMES[m % 12]; b.title = NOTAS[m % 12] + (Math.floor(m / 12) - 1); b.dataset.m = m;
      b.onclick = () => { corda = corda === m ? null : m; marcaCorda(); };
      C.append(b);
    });
    corda = null;
  }
  function marcaCorda(atual) { document.querySelectorAll('#afCordas button').forEach(b => { b.classList.toggle('perto', +b.dataset.m === (corda ?? atual)); }); }
  function mostra(r) {
    const T = $('telaAfinador');
    if (!r) { T.classList.remove('af-ok', 'af-longe'); return; }
    let m = midiDe(r.f), alvo = Math.round(m);
    const lista = INST[CONF.afInst] || [];
    if (corda != null) alvo = corda;
    else if (lista.length) alvo = lista.reduce((a, c) => Math.abs(c - m) < Math.abs(a - m) ? c : a, lista[0]);
    const cents = Math.max(-50, Math.min(50, Math.round((m - alvo) * 100)));
    const longe = Math.abs(m - alvo) > 0.5;
    const mm = Math.round(longe ? m : alvo), pc = ((mm % 12) + 12) % 12;
    $('afNota').textContent = NOMES[pc];
    $('afOit').textContent = NOTAS[pc] + (Math.floor(mm / 12) - 1);
    $('afNome').textContent = longe ? 'Longe da corda ' + NOMES[alvo % 12] + ' — ' + (m < alvo ? 'aperte (suba)' : 'afrouxe (desça)') : NOMES[alvo % 12] + (Math.abs(cents) <= 4 ? ' · afinado' : cents < 0 ? ' · baixo, aperte um pouco' : ' · alto, afrouxe um pouco');
    $('afCents').textContent = (cents > 0 ? '+' : '') + cents + ' cents';
    $('afHz').textContent = r.f.toFixed(1) + ' Hz (alvo ' + freqDe(alvo).toFixed(1) + ')';
    $('afAgulha').style.left = (50 + cents) + '%';
    T.classList.toggle('af-ok', !longe && Math.abs(cents) <= 4);
    T.classList.toggle('af-longe', longe);
    marcaCorda(alvo);
    document.querySelectorAll('#afCordas button').forEach(b => b.classList.toggle('ok', +b.dataset.m === alvo && !longe && Math.abs(cents) <= 4));
  }
  function laco() {
    if (!ativo) return;
    raf = requestAnimationFrame(laco);
    const agora = performance.now(); if (agora - ultimo < 60) return; ultimo = agora;
    an.getFloatTimeDomainData(buf);
    const r = yin(buf, ctx.sampleRate);
    if (r && r.conf > 0.8) { hist.push(r.f); if (hist.length > 5) hist.shift(); const ord = [...hist].sort((a, b) => a - b); mostra({ f: ord[ord.length >> 1] }); }
    else if (!r) { hist = []; mostra(null); }
  }
  async function liga() {
    $('afAviso').hidden = true; cordas(); $('afInst').value = CONF.afInst; $('afRef').textContent = CONF.a4 + ' Hz';
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw Object.assign(new Error(''), { name: 'SemSuporte' });
      sessaoAudio('play-and-record');
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      const C = window.AudioContext || window.webkitAudioContext; ctx = new C();
      await ctx.resume();
      an = ctx.createAnalyser(); an.fftSize = 4096; buf = new Float32Array(an.fftSize);
      ctx.createMediaStreamSource(stream).connect(an);
      ativo = true; hist = []; laco();
    } catch (e) {
      const n = e && e.name;
      $('afAviso').hidden = false;
      $('afAviso').textContent = n === 'NotAllowedError' ? 'O afinador precisa do microfone. Libere em Ajustes › Safari › Microfone e volte aqui.' : n === 'SemSuporte' ? 'Abra o EnsaioLab pelo endereço https para usar o microfone.' : 'Não consegui abrir o microfone (' + (n || e) + ').';
      desliga();
    }
  }
  function desliga() {
    ativo = false; cancelAnimationFrame(raf);
    try { stream && stream.getTracks().forEach(t => t.stop()); } catch (e) {}
    try { ctx && ctx.close(); } catch (e) {}
    stream = null; ctx = null; sessaoAudio('playback');
  }
  $('afInst').addEventListener('change', () => { CONF.afInst = $('afInst').value; salvaConf(); cordas(); });
  $('afRefM').addEventListener('click', () => { CONF.a4 = Math.max(415, CONF.a4 - 1); salvaConf(); $('afRef').textContent = CONF.a4 + ' Hz'; });
  $('afRefP').addEventListener('click', () => { CONF.a4 = Math.min(466, CONF.a4 + 1); salvaConf(); $('afRef').textContent = CONF.a4 + ' Hz'; });
  return { liga, desliga, yin };
})();
