// EnsaioLab · Rev. 06 — ferramentas do estúdio: barra de status, mixer com medidores e acordes do tom
'use strict';
const Ferr = {
  CIFRA: ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'],
  ESC: { maior: [0, 2, 4, 5, 7, 9, 11], menor: [0, 2, 3, 5, 7, 8, 10] },
  ROMANO: ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'],

  // ---------- acordes do tom (faixas de instrumento) ----------
  acordesDoTom() {
    const t = EST.p.tom || { r: 0, minor: false }, esc = this.ESC[t.minor ? 'menor' : 'maior'];
    return esc.map((_, i) => {
      const pcs = [0, 2, 4].map(k => esc[(i + k) % 7] + (i + k >= 7 ? 12 : 0) + t.r);
      const terca = pcs[1] - pcs[0], quinta = pcs[2] - pcs[0];
      const suf = quinta === 6 ? '°' : terca === 3 ? 'm' : '';
      const grau = terca === 3 ? this.ROMANO[i].toLowerCase() : this.ROMANO[i];
      return { nome: this.CIFRA[pcs[0] % 12] + suf, grau: grau + (quinta === 6 ? '°' : ''), pcs: pcs.map(x => x % 12) };
    });
  },
  vozes(pcs) {   // baixo na 3ª oitava + tríade entre Lá2 e Sol#3 (região confortável)
    const baixo = 48 + pcs[0];
    return [baixo, ...pcs.map(pc => { let n = 57 + ((pc - 57) % 12 + 12) % 12; return n; }).sort((a, b) => a - b)];
  },
  acordes(f, C) {
    const box = document.createElement('div'); box.className = 'acordes';
    const t = EST.p.tom || { r: 0, minor: false };
    box.innerHTML = `<div class="ac-tit">Acordes de ${NOMES_TOM[t.r]} ${t.minor ? 'menor' : 'maior'} <span>toque para pôr no compasso do cursor</span></div><div class="ac-pads"></div>`;
    const pads = box.querySelector('.ac-pads');
    this.acordesDoTom().forEach(a => {
      const b = document.createElement('button'); b.className = 'ac-pad';
      b.innerHTML = `<b>${a.nome}</b><i>${a.grau}</i>`;
      b.onclick = () => this.poeAcorde(f, a);
      pads.append(b);
    });
    C.before(box);
  },
  poeAcorde(f, a) {
    if (EST.gravando) return;
    const bq = barQ(), q0 = Math.min(totalQ() - bq, Math.floor(s2q(tempoAtual()) / bq + 1e-6) * bq), nts = this.vozes(a.pcs);
    f.notas = f.notas.filter(n => n.t < q0 - 1e-6 || n.t >= q0 + bq - 1e-6);
    nts.forEach((p, i) => f.notas.push({ p, t: q0, d: bq, v: i ? 0.62 : 0.7 }));
    garantaTamanho();
    if (EST.play) { mudou(true); desenha(); aviso(`${a.nome} no compasso ${Math.round(q0 / bq) + 1}.`); return; }
    nts.forEach(p => preToca(f.inst, p));
    EST.pos = q2s(q0 + bq); mudou(); desenha();
    aviso(`${a.nome} no compasso ${Math.round(q0 / bq) + 1}. O cursor passou para o próximo.`);
  },

  // ---------- barra de status (andamento · compasso · tom · nível) ----------
  status() {
    if (!EST.p || $('telaEstudio').hidden) return;
    const p = EST.p, t = p.tom || { r: 0, minor: false };
    $('stBpm').textContent = p.bpm; $('stComp').textContent = p.comp.join('/'); $('stTom').textContent = this.CIFRA[t.r] + (t.minor ? 'm' : '');
    $('stFaixas').textContent = p.faixas.length;
  },
  nivel(m) {   // 0..1 a partir do medidor em dB
    if (!m) return 0;
    let v = m.getValue(); if (Array.isArray(v)) v = Math.max(...v);
    return !isFinite(v) ? 0 : Math.max(0, Math.min(1, (v + 54) / 54));
  },
  quadro() {
    requestAnimationFrame(() => this.quadro());
    if (!EST.p || $('telaEstudio').hidden) return;
    const g = EST.g, tocando = EST.play && g;
    const vm = tocando ? this.nivel(g.medM) : 0;
    $('stNivel').style.transform = `scaleX(${vm})`;
    if ($('folhaMixer').hidden) return;
    document.querySelectorAll('#mixCorpo .mx-med i').forEach(i => {
      const id = i.dataset.med, v = !tocando ? 0 : id === 'master' ? vm : this.nivel(g.med && g.med[id]);
      i.style.transform = `scaleY(${v})`;
    });
  },

  // ---------- mixer ----------
  db(g) { return g <= 0.0001 ? '−∞' : (20 * Math.log10(g)).toFixed(1); },
  fader(valor, max, aoMudar) {   // fader vertical próprio (o range vertical não é confiável no iPhone)
    const el = document.createElement('div'); el.className = 'mx-fader'; el.setAttribute('role', 'slider'); el.tabIndex = 0;
    el.innerHTML = '<span class="mx-trilho"></span><span class="mx-cap"></span>';
    const cap = el.querySelector('.mx-cap');
    const pinta = v => { cap.style.bottom = `calc(${(v / max) * 100}% - 9px)`; el.setAttribute('aria-valuenow', v.toFixed(2)); };
    pinta(valor);
    let ativo = false;
    const pega = e => { const r = el.getBoundingClientRect(); let v = (1 - (e.clientY - r.top) / r.height) * max; v = Math.max(0, Math.min(max, v)); if (Math.abs(v - 1) < 0.03 * max) v = 1; pinta(v); aoMudar(v); };
    el.addEventListener('pointerdown', e => { ativo = true; el.setPointerCapture(e.pointerId); pega(e); e.preventDefault(); });
    el.addEventListener('pointermove', e => { if (ativo) pega(e); });
    el.addEventListener('pointerup', () => { ativo = false; });
    el.addEventListener('pointercancel', () => { ativo = false; });
    el.addEventListener('dblclick', () => { pinta(1); aoMudar(1); });
    el.addEventListener('keydown', e => { const d = e.key === 'ArrowUp' ? 0.05 : e.key === 'ArrowDown' ? -0.05 : 0; if (!d) return; e.preventDefault(); const v = Math.max(0, Math.min(max, +el.getAttribute('aria-valuenow') + d)); pinta(v); aoMudar(v); });
    return el;
  },
  mixer() {
    if (!EST.p || EST.gravando) return;
    const C = $('mixCorpo'); C.innerHTML = '';
    const canal = (f) => {
      const ehM = !f, d = document.createElement('div'); d.className = 'mx-canal' + (ehM ? ' master' : '');
      if (!ehM) d.style.setProperty('--cor', f.cor);
      const vol = ehM ? EST.p.master : f.vol;
      d.innerHTML = `<div class="mx-nome"></div><output class="mx-db">${this.db(vol)}</output><div class="mx-meio"><div class="mx-med"><i data-med="${ehM ? 'master' : f.id}"></i></div></div>` +
        (ehM ? '<div class="mx-pan-vazio"></div><div class="mx-ms"><span>Geral</span></div>' :
          `<label class="mx-pan"><input type="range" min="-1" max="1" step="0.05" value="${f.pan}" aria-label="Panorâmico"><span>${this.pan(f.pan)}</span></label><div class="mx-ms"><button class="m" aria-pressed="${f.mute}">M</button><button class="s" aria-pressed="${f.solo}">S</button></div>`);
      d.querySelector('.mx-nome').textContent = ehM ? 'Master' : f.nome;
      const out = d.querySelector('.mx-db');
      d.querySelector('.mx-meio').append(this.fader(vol, 1.2, v => {
        if (ehM) EST.p.master = +v.toFixed(3); else f.vol = +v.toFixed(3);
        out.textContent = this.db(v); aplicaMixer(); mudou();
      }));
      if (!ehM) {
        const pr = d.querySelector('.mx-pan input'), ps = d.querySelector('.mx-pan span');
        pr.oninput = () => { f.pan = +pr.value; ps.textContent = this.pan(f.pan); aplicaMixer(); mudou(); };
        pr.ondblclick = () => { pr.value = 0; pr.oninput(); };
        d.querySelector('.m').onclick = e => { f.mute = !f.mute; e.currentTarget.setAttribute('aria-pressed', f.mute); aplicaMixer(); mudou(); desenha(); };
        d.querySelector('.s').onclick = e => { f.solo = !f.solo; e.currentTarget.setAttribute('aria-pressed', f.solo); aplicaMixer(); mudou(); desenha(); };
      }
      return d;
    };
    EST.p.faixas.forEach(f => C.append(canal(f)));
    C.append(canal(null));
    if (!EST.p.faixas.length) C.insertAdjacentHTML('afterbegin', '<p class="cfg-nota mx-vazio">Ainda não há faixas. Os canais aparecem aqui quando você gravar ou criar faixas.</p>');
    abreFolha('folhaMixer');
  },
  pan(v) { return Math.abs(v) < 0.025 ? 'C' : (v < 0 ? 'E' : 'D') + Math.round(Math.abs(v) * 100); }
};
$('abreMixer').addEventListener('click', () => Ferr.mixer());
$('mixTocar').addEventListener('click', () => $('bPlay').click());
['stAbreBpm', 'stAbreComp', 'stAbreTom'].forEach(id => $(id).addEventListener('click', () => { if (!EST.gravando) abreConfig(); }));
setInterval(() => Ferr.status(), 400);
requestAnimationFrame(() => Ferr.quadro());
