// EnsaioLab · gravação pelo microfone do celular, ouvindo a base (Rev. 03)
// O som do microfone é capturado amostra a amostra dentro do mesmo relógio de áudio da base
// (AudioWorklet), então a gravação cai no lugar certo da música. A sincronia fina é compensada
// pela latência do aparelho (automática ou ajuste manual nos Ajustes).
'use strict';
const CAPTURA_JS = `class Captura extends AudioWorkletProcessor{
  constructor(){super();this.b=new Float32Array(2048);this.n=0;this.t=0;this.on=true;
    this.port.onmessage=e=>{if(e.data==='fim'){this.envia();this.on=false;this.port.postMessage({fim:true});}};}
  envia(){if(this.n){this.port.postMessage({t:this.t,d:this.b.slice(0,this.n)});this.n=0;}}
  process(ins){if(!this.on)return false;const c=ins[0]&&ins[0][0];
    if(c){if(this.n===0)this.t=currentTime;this.b.set(c,this.n);this.n+=c.length;if(this.n+128>this.b.length)this.envia();}
    return true;}
}
registerProcessor('ensaiolab-captura',Captura);`;

const Grav = {
  stream: null, fonte: null, no: null, saida: null, modulo: false, blocos: [], ativo: false, inicio: 0, pos: 0, iniQ: 0,
  faixa: null, regEl: null, sr: 48000, lat: 0, pk: [], nivel: 0, soltaT: 0, ultimoDesenho: 0, contando: false,

  async temSinal() {
    this.teste = true; this.blocos = [];
    await new Promise(r => setTimeout(r, 450));
    this.teste = false;
    const ok = this.blocos.some(bl => { for (let i = 0; i < bl.d.length; i += 7) if (bl.d[i] !== 0) return true; return false; });
    this.blocos = []; return ok || !this.blocosRecebidos;
  },
  latencia() {
    if (!CONF.latAuto) return CONF.latMs / 1000;
    const c = Tone.context.rawContext, tr = this.stream && this.stream.getAudioTracks()[0];
    let l = (c.baseLatency || 0) + (c.outputLatency || 0);
    try { l += (tr && tr.getSettings().latency) || 0; } catch (e) {}
    if (!c.outputLatency) l += 0.03;   // navegadores que não informam a latência de saída
    return Math.min(0.5, l);
  },
  async preparaMic() {
    clearTimeout(this.soltaT);
    if (this.stream && this.stream.active) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw Object.assign(new Error('sem microfone'), { name: 'SemSuporte' });
    sessaoAudio('play-and-record');
    const e = CONF.eco;
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: e, noiseSuppression: e, autoGainControl: e, channelCount: 1 } });
  },
  soltaMic() {
    clearTimeout(this.soltaT);
    if (this.ativo) return;
    try { this.stream && this.stream.getTracks().forEach(t => t.stop()); } catch (e) {}
    this.stream = null; sessaoAudio('playback');
  },
  async montaCaptura() {
    const ctx = Tone.context; this.sr = ctx.sampleRate; this.blocos = []; this.blocosRecebidos = false;
    this.fonte = ctx.createMediaStreamSource(this.stream);
    this.saida = ctx.createGain(); this.saida.gain.value = 0; this.saida.connect(ctx.rawContext.destination);
    const recebe = (t, d) => { this.blocosRecebidos = true; if (this.teste) { this.blocos.push({ t, d }); return; } if (this.ativo || this.contando) { this.blocos.push({ t, d }); this.acumula(t, d); } };
    try {
      if (!this.modulo) { const url = URL.createObjectURL(new Blob([CAPTURA_JS], { type: 'text/javascript' })); await ctx.addAudioWorkletModule(url, 'ensaiolab-captura'); this.modulo = true; }
      this.no = ctx.createAudioWorkletNode('ensaiolab-captura', { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 1, channelCountMode: 'explicit' });
      this.no.port.onmessage = ev => { const m = ev.data; if (m.fim) { this.fimOk && this.fimOk(); return; } recebe(m.t, m.d); };
    } catch (e) {   // navegadores antigos: ScriptProcessor
      const N = 2048; this.no = ctx.createScriptProcessor(N, 1, 1);
      this.no.onaudioprocess = ev => { recebe(ev.playbackTime - N / this.sr, ev.inputBuffer.getChannelData(0).slice(0)); };
    }
    this.fonte.connect(this.no); this.no.connect(this.saida);
  },
  desmontaCaptura() {
    try { this.fonte && this.fonte.disconnect(); } catch (e) {}
    try { this.no && this.no.disconnect(); } catch (e) {}
    try { this.saida && this.saida.disconnect(); } catch (e) {}
    this.fonte = this.no = this.saida = null;
  },
  // picos a cada 10 ms relativos ao ponto zero da gravação (inicio + latência), para a onda ao vivo
  acumula(t, d) {
    let rms = 0; for (let i = 0; i < d.length; i += 4) rms += d[i] * d[i]; rms = Math.sqrt(rms / (d.length / 4));
    this.nivel = Math.max(rms * 3.2, this.nivel * 0.85);
    if (!this.inicio) return;
    const t0 = this.inicio + this.lat, b = this.sr / 100;
    for (let i = 0; i < d.length; i += 8) {
      const k = Math.floor(((t - t0) * this.sr + i) / b); if (k < 0) continue;
      const v = Math.abs(d[i]); if (!(this.pk[k] >= v)) this.pk[k] = v;
    }
  },

  async comeca() {
    if (this.ativo || this.contando) return;
    if (!EST.p) return;
    para(); fechaFolhas();
    // faixa de destino: a faixa de áudio selecionada; se já houver som dali para a frente, cria outra (nunca grava por cima)
    const posQ = s2q(EST.pos); let f = alvoGravacao();
    if (f && f.regioes.some(r => r.ini + s2q(r.dur) > posQ + 0.01)) {
      const n = novaFaixa('audio', null, 'Voz ' + (EST.p.faixas.filter(x => x.voz).length + 1)); n.voz = true; n.fx = { ...f.fx }; EST.p.faixas.splice(EST.p.faixas.indexOf(f) + 1, 0, n); f = n;
      aviso('Gravando numa faixa nova para não apagar a gravação anterior.');
    }
    if (!f) { f = novaFaixa('audio', null, 'Voz ' + (EST.p.faixas.filter(x => x.voz).length + 1)); f.voz = true; f.fx = { ...fxPadrao(), ...PRESETS.estudio, preset: 'estudio' }; delete f.fx.nome; EST.p.faixas.push(f); }
    EST.sel = f.id; EST.selReg = null; this.faixa = f;
    try {
      await iniciaContexto();
      await this.preparaMic();
      await this.montaCaptura();
      // iPhone: às vezes o microfone começa entregando silêncio absoluto. Testa e reabre uma vez.
      if (!(await this.temSinal())) { this.desmontaCaptura(); this.soltaMic(); await iniciaContexto(); await this.preparaMic(); await this.montaCaptura(); this.semSinal = !(await this.temSinal()); }
      else this.semSinal = false;
    } catch (e) { this.desmontaCaptura(); this.erroMic(e); desenha(); return; }
    this.pk = []; this.inicio = 0; this.nivel = 0; this.lat = this.latencia(); this.contando = true;
    EST.gravando = true; $('bGravar').classList.add('ativo'); $('bGravar').setAttribute('aria-label', 'Parar gravação');
    document.body.classList.add('gravando');
    $('painelGrav').hidden = false; $('pgFaixa').textContent = 'Gravando · ' + f.nome; $('pgTempo').textContent = '0:00.0';
    $('pgDica').textContent = CONF.eco ? 'Modo sem fone: fale perto do microfone.' : 'Use fone de ouvido para a base não vazar na gravação. Fone Bluetooth atrasa: prefira fone com fio.';
    desenha(); iconePlay();
    const r = await toca({ gravando: true, aoContar: n => { $('pgContagem').hidden = !n; $('pgContagem').textContent = n || ''; } });
    if (!r) { this.contando = false; EST.gravando = false; return; }
    this.inicio = r.inicio; this.pos = r.pos; this.iniQ = s2q(r.pos); this.ativo = true; this.contando = false;
    // reprocessa blocos que chegaram durante a contagem (ficam antes do zero e são descartados)
    this.pk = []; this.blocos.forEach(b => this.acumula(b.t, b.d));
    const pista = document.querySelector(`.pista[data-faixa="${f.id}"]`);
    this.regEl = document.createElement('div'); this.regEl.className = 'reg gravando'; this.regEl.style.setProperty('--cor', '#e5675a');
    this.regEl.style.left = this.iniQ * EST.zoom + 'px'; this.regEl.style.width = '2px';
    this.regEl.innerHTML = '<div class="fundo-reg"><canvas height="56"></canvas></div>';
    pista && pista.append(this.regEl);
  },

  // chamado a cada quadro pelo laço do transporte
  quadro() {
    const agora = performance.now(); if (agora - this.ultimoDesenho < 60) return; this.ultimoDesenho = agora;
    $('pgNivel').style.width = Math.min(100, this.nivel * 100) + '%';
    const cv = $('pgOnda'), W = cv.clientWidth, H = 110, dpr = Math.min(2, devicePixelRatio || 1);
    if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = H * dpr; }
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    g.fillStyle = tc('#f3c9c3', '#5a2c27'); g.fillRect(0, H / 2, W, 1);
    if (!this.ativo) return;
    const el = Math.max(0, Tone.context.currentTime - this.inicio - this.lat);
    $('pgTempo').textContent = mmss(el, true);
    // onda rolando: últimos ~5 s, 3 px por bloco de 10 ms
    const n = this.pk.length, cols = Math.floor(W / 3);
    g.fillStyle = '#e5675a';
    for (let i = 0; i < cols; i++) { const k = n - cols + i; if (k < 0) continue; const v = Math.min(1, (this.pk[k] || 0) * 1.6), a = Math.max(1, v * H * 0.48); g.fillRect(i * 3, H / 2 - a, 2, a * 2); }
    // trecho crescendo na linha do tempo
    if (this.regEl) {
      const fimQ = this.iniQ + s2q(el), w = Math.max(2, s2q(el) * EST.zoom);
      this.regEl.style.width = w + 'px';
      const c = this.regEl.querySelector('canvas'), Wc = Math.min(4000, Math.round(w));
      if (c.width !== Wc) c.width = Wc;
      const gc = c.getContext('2d'); gc.clearRect(0, 0, Wc, 56); gc.fillStyle = '#ec8072';
      for (let x = 0; x < Wc; x++) { const k = Math.floor(x / Wc * n), v = Math.min(1, (this.pk[k] || 0) * 1.6), a = Math.max(0.5, v * 26); gc.fillRect(x, 28 - a, 1, a * 2); }
      if (fimQ > totalQ() - barQ()) { EST.p.compassos += 8; const W2 = totalQ() * EST.zoom; desenhaRegua(); $('pistas').style.width = W2 + 'px'; document.querySelectorAll('.pista').forEach(p => p.querySelectorAll('.bloco').forEach(b => { b.style.width = W2 + 'px'; })); }
    }
  },

  async para() {
    if (this.contando && !this.ativo) { this.contando = false; this.encerra(); para(); aviso('Gravação cancelada.'); return; }
    if (!this.ativo) return;
    const tFim = Tone.context.currentTime;
    // pede ao worklet o último pedaço e espera um instante
    await new Promise(r => { this.fimOk = r; try { this.no.port ? this.no.port.postMessage('fim') : r(); } catch (e) { r(); } setTimeout(r, 250); });
    this.ativo = false;
    para();
    const t0 = this.inicio + this.lat, sr = this.sr, len = Math.max(0, Math.round((tFim - t0) * sr));
    const blocos = this.blocos; this.encerra();
    if (len < sr * 0.3) { aviso('Gravação curta demais; nada foi salvo.'); desenha(); return; }
    const x = new Float32Array(len);
    for (const b of blocos) {
      const i0 = Math.round((b.t - t0) * sr);
      for (let j = 0; j < b.d.length; j++) { const i = i0 + j; if (i >= 0 && i < len) x[i] = b.d[j]; }
    }
    let pico = 0; for (let i = 0; i < len; i += 16) pico = Math.max(pico, Math.abs(x[i]));
    const f = this.faixa, id = novoId('g'), nome = 'Gravação ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    try {
      let ab; try { ab = new AudioBuffer({ length: len, numberOfChannels: 1, sampleRate: sr }); } catch (e) { ab = Tone.context.createBuffer(1, len, sr); }
      ab.copyToChannel ? ab.copyToChannel(x, 0) : ab.getChannelData(0).set(x);
      EST.buf[id] = new Tone.ToneAudioBuffer(ab); EST.picos[id] = picosDe(x, sr);
      EST.p.audios[id] = { nome, dur: +(len / sr).toFixed(3) };
      const r = { id: novoId('r'), a: id, ini: +this.iniQ.toFixed(4), off: 0, dur: +(len / sr).toFixed(3) };
      f.regioes.push(r); EST.selReg = r.id; EST.sel = f.id;
      garantaTamanho(); desenha(); mudou();
      await Armazem.gravarAudio({ id, buf: wav([x], sr), tipo: 'audio/wav', nome });
      aviso(pico === 0 ? 'A gravação veio muda: o iPhone não entregou o som do microfone. Feche o app (deslize para cima), abra de novo e grave outra vez. Se repetir, confira em Ajustes › Safari › Microfone.' : pico < 0.02 ? 'Gravado, mas o som veio muito baixo. Confira se o microfone está liberado e perto da boca.' : 'Gravado ' + mmss(len / sr, true) + ' na faixa “' + f.nome + '”. Toque ▶ para ouvir ou desfaça para tentar de novo.');
    } catch (e) { aviso('Não consegui guardar a gravação: ' + String(e && (e.message || e.name) || e).slice(0, 80), true); }
  },
  encerra() {
    this.ativo = false; this.contando = false; this.desmontaCaptura(); this.blocos = []; this.inicio = 0;
    EST.gravando = false; $('bGravar').classList.remove('ativo'); $('bGravar').setAttribute('aria-label', 'Gravar');
    document.body.classList.remove('gravando'); $('painelGrav').hidden = true; $('pgContagem').hidden = true;
    if (this.regEl) { this.regEl.remove(); this.regEl = null; }
    iconePlay();
    clearTimeout(this.soltaT); this.soltaT = setTimeout(() => this.soltaMic(), 90000);
    if (typeof Nuvem !== 'undefined') setTimeout(() => Nuvem.depoisDeGravar(), 300);   // mantém o microfone 1min30 para regravar sem nova permissão
  },
  erroMic(e) {
    const n = e && e.name;
    if (n === 'NotAllowedError' || n === 'SecurityError') aviso('O microfone foi bloqueado. No iPhone: Ajustes › Safari › Microfone › Permitir (ou toque em “aA” na barra do Safari › Ajustes do site). Depois tente de novo.', true);
    else if (n === 'NotFoundError' || n === 'OverconstrainedError') aviso('Nenhum microfone encontrado neste aparelho.', true);
    else if (n === 'SemSuporte') aviso('Este navegador não libera o microfone. Abra o EnsaioLab pelo endereço https no Safari ou Chrome.', true);
    else aviso('Não consegui abrir o microfone: ' + String(e && (e.message || n) || e).slice(0, 80), true);
    sessaoAudio('playback');
  }
};
$('bGravar').addEventListener('click', () => { (Grav.ativo || Grav.contando) ? Grav.para() : Grav.comeca(); });
