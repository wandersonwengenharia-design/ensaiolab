// EnsaioLab · utilidades comuns
'use strict';
const REV = '14';
const $ = id => document.getElementById(id);

// ---------- mensagens ----------
function aviso(t, fixo) {
  const el = $('msg'); el.textContent = t || ''; el.hidden = !t;
  clearTimeout(aviso.t); if (t && !fixo) aviso.t = setTimeout(() => { el.hidden = true; }, 4000);
}
$('msg').addEventListener('click', () => { $('msg').hidden = true; });

// ---------- folhas (painéis que sobem de baixo) ----------
function abreFolha(id) { $('msg').hidden = true; document.querySelectorAll('.folha').forEach(f => { f.hidden = f.id !== id; }); $('fundo').hidden = false; }
function fechaFolhas() { document.querySelectorAll('.folha').forEach(f => { f.hidden = true; }); $('fundo').hidden = true; fechaFolhas.cb && fechaFolhas.cb(); }
$('fundo').addEventListener('click', fechaFolhas);
document.querySelectorAll('[data-fecha]').forEach(b => b.addEventListener('click', fechaFolhas));

// ---------- preferências do aparelho ----------
const CONF = Object.assign({ contagem: true, eco: false, latAuto: true, latMs: 120, metro: false, a4: 440, afInst: 'violao' }, (() => { try { return JSON.parse(localStorage.getItem('ensaiolab.conf') || '{}'); } catch (e) { return {}; } })());
// Rev. 12: tema claro / escuro / automático (segue o iPhone)
const TEMA = {
  ICON: { claro: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>', escuro: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>', auto: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/>' },
  NOME: { claro: 'claro', escuro: 'escuro', auto: 'automático (segue o iPhone)' },
  mq: window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null,
  escuro() { return document.documentElement.dataset.tema === 'escuro'; },
  aplica() {
    const t = CONF.tema || 'claro', e = t === 'escuro' || (t === 'auto' && !!(this.mq && this.mq.matches)), antes = this.escuro();
    document.documentElement.dataset.tema = e ? 'escuro' : 'claro';
    const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = e ? '#0f1a17' : '#f2f6f4';
    const b = document.getElementById('temaBtn'); if (b) { b.querySelector('svg').innerHTML = this.ICON[t]; b.setAttribute('aria-label', 'Tema: ' + this.NOME[t]); }
    if (antes !== e) window.dispatchEvent(new Event('tema'));
  },
  troca() { const ord = ['claro', 'escuro', 'auto']; CONF.tema = ord[(ord.indexOf(CONF.tema || 'claro') + 1) % 3]; salvaConf(); this.aplica(); return this.NOME[CONF.tema]; },
};
// cor conforme o tema: tc(claro, escuro)
const tc = (claro, escuro) => TEMA.escuro() ? escuro : claro;
function salvaConf() { try { localStorage.setItem('ensaiolab.conf', JSON.stringify(CONF)); } catch (e) {} }

// ---------- som no iPhone ----------
// Sessão de áudio: "playback" toca mesmo com a chave do silencioso; "play-and-record" ao gravar.
function sessaoAudio(tipo) { try { if (navigator.audioSession) navigator.audioSession.type = tipo; } catch (e) {} }
let silencioEl = null;
function desbloqueiaSom() {
  sessaoAudio('playback');
  if (navigator.audioSession || silencioEl) return;
  // iPhones sem a API audioSession: um áudio mudo em laço faz o Web Audio ignorar a chave do silencioso.
  try {
    const sr = 8000, n = sr / 2, b = new DataView(new ArrayBuffer(44 + n));
    const ws = (o, t) => { for (let i = 0; i < t.length; i++) b.setUint8(o + i, t.charCodeAt(i)); };
    ws(0, 'RIFF'); b.setUint32(4, 36 + n, true); ws(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, sr, true); b.setUint32(28, sr, true); b.setUint16(32, 1, true); b.setUint16(34, 8, true); ws(36, 'data'); b.setUint32(40, n, true);
    for (let i = 0; i < n; i++) b.setUint8(44 + i, 128);
    silencioEl = document.createElement('audio'); silencioEl.loop = true; silencioEl.setAttribute('playsinline', ''); silencioEl.setAttribute('x-webkit-airplay', 'deny');
    silencioEl.src = URL.createObjectURL(new Blob([b.buffer], { type: 'audio/wav' }));
    silencioEl.play().catch(() => {});
  } catch (e) {}
}

// ---------- áudio: WAV, hash, picos ----------
function wav(canais, sr) {
  const ch = canais.length, n = canais[0].length, w = new DataView(new ArrayBuffer(44 + n * ch * 2));
  const ws = (o, t) => { for (let i = 0; i < t.length; i++) w.setUint8(o + i, t.charCodeAt(i)); };
  ws(0, 'RIFF'); w.setUint32(4, 36 + n * ch * 2, true); ws(8, 'WAVEfmt '); w.setUint32(16, 16, true); w.setUint16(20, 1, true); w.setUint16(22, ch, true); w.setUint32(24, sr, true); w.setUint32(28, sr * ch * 2, true); w.setUint16(32, ch * 2, true); w.setUint16(34, 16, true); ws(36, 'data'); w.setUint32(40, n * ch * 2, true);
  let o = 44;
  for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) { const v = Math.max(-1, Math.min(1, canais[c][i])); w.setInt16(o, v < 0 ? v * 32768 : v * 32767, true); o += 2; }
  return w.buffer;
}
async function hashBuf(buf) {
  try { const h = await crypto.subtle.digest('SHA-1', buf); return [...new Uint8Array(h)].slice(0, 10).map(x => x.toString(16).padStart(2, '0')).join(''); }
  catch (e) { return 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
}
const novoId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
// picos a cada 10 ms, normalizados (para desenhar a onda)
function picosDe(x, sr) {
  const b = Math.max(1, Math.floor(sr / 100)), n = Math.ceil(x.length / b), out = new Float32Array(n); let mx = 1e-6;
  for (let i = 0; i < n; i++) { let m = 0; for (let k = i * b, e = Math.min(x.length, k + b); k < e; k += 2) { const v = Math.abs(x[k]); if (v > m) m = v; } out[i] = m; if (m > mx) mx = m; }
  for (let i = 0; i < n; i++) out[i] /= mx;
  return out;
}
const mmss = (s, dec) => { s = Math.max(0, s); const m = Math.floor(s / 60), r = s - m * 60; return m + ':' + (dec ? r.toFixed(1).padStart(4, '0') : String(Math.floor(r)).padStart(2, '0')); };
const dataBR = t => new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });

// Salvar/compartilhar um arquivo gerado (no iPhone abre a folha de compartilhar → "Salvar em Arquivos").
async function entregaArquivo(blob, nome) {
  nome = nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w .()\-]+/g, '-').replace(/-+/g, '-').trim() || 'arquivo';
  const file = new File([blob], nome, { type: blob.type });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: nome }); return 'compartilhado'; }
    catch (e) { if (e && e.name === 'AbortError') return 'cancelado'; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  return 'baixado';
}

// confirmação de dois toques em botões perigosos
function confirmaBtn(b) { if (b.dataset.conf) return true; b.dataset.conf = '1'; const t = b.textContent; b.textContent = 'Toque de novo para confirmar'; setTimeout(() => { if (b.isConnected) { delete b.dataset.conf; b.textContent = t; } }, 3000); return false; }
