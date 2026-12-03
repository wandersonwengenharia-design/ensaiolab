// EnsaioLab · Nuvem e parceiros (Rev. 05) — Supabase
// O projeto continua salvo no aparelho (funciona sem internet). Quando está "na nuvem",
// cada alteração também é enviada; alterações dos parceiros chegam em tempo real e são
// mescladas faixa a faixa (quem mexeu numa faixa diferente não perde nada).
'use strict';
const NUVEM_URL = 'https://gxrnsgnjjvnwlizdhchl.supabase.co';
const NUVEM_CHAVE = 'sb_publishable_jX6Bm9RSzzHY0g2bEOXaXg_xjUaZ7NA';   // chave pública (pode ficar no app; quem protege os dados são as regras do banco)

const J = x => JSON.stringify(x === undefined ? null : x);
// Mescla em três vias: base (última versão em comum), local (este aparelho), remoto (nuvem).
function mesclaProjetos(base, local, remoto) {
  base = base || { faixas: [], audios: {} };
  const out = JSON.parse(J(remoto));
  for (const k of ['titulo', 'bpm', 'comp', 'tom', 'master']) if (J(local[k]) !== J(base[k])) out[k] = local[k];
  out.compassos = Math.max(local.compassos || 0, remoto.compassos || 0);
  out.audios = { ...(remoto.audios || {}) };
  for (const [id, a] of Object.entries(local.audios || {})) out.audios[id] = { ...a, ...(out.audios[id] || {}), nuvem: !!(a.nuvem || (out.audios[id] || {}).nuvem) };
  const mapa = l => new Map((l || []).map(f => [f.id, f]));
  const B = mapa(base.faixas), L = mapa(local.faixas), R = mapa(remoto.faixas), faixas = [];
  for (const [id, r] of R) {
    const l = L.get(id), b = B.get(id);
    if (l) faixas.push(J(l) !== J(b) ? l : r);                  // mexi nesta faixa: fica a minha
    else if (!(b && J(r) === J(b))) faixas.push(r);              // apaguei, mas o parceiro mexeu: fica a dele
  }
  for (const [id, l] of L) if (!R.has(id)) { const b = B.get(id); if (!b || J(l) !== J(b)) faixas.push(l); }   // faixa nova minha (ou apagada lá e mexida aqui)
  out.faixas = faixas;
  return out;
}

const Nuvem = {
  sb: null, user: null, nome: '', pronto: null,
  id: null, ehNuvem: false, papel: null, base: null, baseV: 0, canal: null,
  pushT: 0, ocupado: false, pendente: false, filaRemota: null, ultimoHist: 0, subindo: false, estadoTxt: '',

  init() {
    if (!window.supabase || !window.supabase.createClient) { this.pronto = Promise.resolve(); return this.pronto; }
    this.sb = window.supabase.createClient(NUVEM_URL, NUVEM_CHAVE, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'ensaiolab.conta' } });
    this.sb.auth.onAuthStateChange((ev, s) => { this.defineUsuario(s && s.user); });
    this.pronto = this.sb.auth.getSession().then(({ data }) => this.defineUsuario(data && data.session && data.session.user)).catch(() => {});
    return this.pronto;
  },
  defineUsuario(u) {
    const antes = this.user && this.user.id;
    this.user = u || null;
    this.nome = u ? ((u.user_metadata && u.user_metadata.nome) || (u.email || '').split('@')[0]) : '';
    if ((u && u.id) !== antes) { App.atualizaConta(); if (u) App.conviteGuardado(); }
  },
  erro(e) { const m = String(e && (e.message || e.error_description || e) || e); return /fetch|network|Failed/i.test(m) ? 'sem internet ou servidor fora do ar' : m.slice(0, 140); },

  // ---------- conta ----------
  async entrar(email, senha) { const { error } = await this.sb.auth.signInWithPassword({ email, password: senha }); if (error) throw error; },
  async criarConta(email, senha, nome) {
    const { data, error } = await this.sb.auth.signUp({ email, password: senha, options: { data: { nome } } });
    if (error) throw error;
    return !!data.session;   // false = o Supabase está pedindo confirmação por e-mail
  },
  async sair() { this.fecha(); await this.sb.auth.signOut(); },

  // ---------- lista ----------
  async listar() {
    if (!this.user) return [];
    const { data, error } = await this.sb.from('projetos').select('id,titulo,versao,editado_em,editado_por_nome,dono,dono_nome').order('editado_em', { ascending: false }).limit(200);
    if (error) throw error;
    return data || [];
  },
  async baixarProjeto(id) {
    const { data, error } = await this.sb.from('projetos').select('*').eq('id', id).maybeSingle();
    if (error) throw error;
    return data;
  },

  // ---------- projeto aberto ----------
  estado(t) { this.estadoTxt = t; const el = $('nuvemEstado'); if (el) { el.textContent = t ? ' · ' + t : ''; } },
  metaPara(id) { return this.ehNuvem && this.id === id ? { v: this.baseV, base: this.base, papel: this.papel } : undefined; },
  fecha() {
    clearTimeout(this.pushT);
    if (this.canal) { try { this.sb.removeChannel(this.canal); } catch (e) {} }
    this.canal = null; this.id = null; this.ehNuvem = false; this.papel = null; this.base = null; this.baseV = 0; this.estado('');
  },
  async abre(reg) {
    this.fecha(); this.id = reg.id;
    if (reg.nuvem) { this.ehNuvem = true; this.base = reg.nuvem.base ? JSON.parse(J(reg.nuvem.base)) : null; this.baseV = reg.nuvem.v || 0; this.papel = reg.nuvem.papel || 'editor'; }
    if (!this.sb || !this.user) { if (this.ehNuvem) this.estado(this.user ? 'nuvem' : 'entre na conta para sincronizar'); return; }
    try {
      const row = await this.baixarProjeto(reg.id);
      if (this.id !== reg.id) return;
      if (!row) { if (this.ehNuvem) { this.estado('não está mais na nuvem'); this.ehNuvem = false; } return; }
      this.ehNuvem = true;
      this.papel = row.dono === this.user.id ? 'dono' : await this.papelDe(reg.id);
      this.liga(reg.id);
      if (row.versao !== this.baseV || !this.base) this.recebe(row, true);
      else { this.estado(this.papel === 'ouvinte' ? 'só ouvir' : 'na nuvem ✓'); this.agenda(); }
      this.sobeAudios();
    } catch (e) { this.estado('nuvem: ' + this.erro(e)); }
  },
  async papelDe(id) {
    const { data } = await this.sb.from('membros').select('papel').eq('projeto_id', id).eq('user_id', this.user.id).maybeSingle();
    return (data && data.papel) || 'editor';
  },
  liga(id) {
    this.canal = this.sb.channel('projeto-' + id)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'projetos', filter: 'id=eq.' + id }, async pl => {
        if (this.id !== id || !pl.new || pl.new.versao <= this.baseV) return;
        try { const row = await this.baixarProjeto(id); if (row && row.versao > this.baseV) this.recebe(row); } catch (e) {}
      })
      .subscribe();
  },
  // aplica no aparelho uma versão que veio da nuvem
  recebe(row, silencioso) {
    if (EST.gravando) { this.filaRemota = row; return; }
    if (row.versao <= this.baseV && this.base) return;
    const local = EST.p, mexiAqui = J(local) !== J(this.base);
    const novo = this.papel === 'ouvinte' ? row.dados : mesclaProjetos(this.base || { faixas: [], audios: {} }, local, row.dados);
    this.base = JSON.parse(J(row.dados)); this.baseV = row.versao;
    const sel = EST.sel;
    EST.p = normaliza(JSON.parse(J(novo)));
    if (!EST.p.faixas.some(f => f.id === sel)) { EST.sel = null; EST.selReg = null; }
    garantaTamanho(); desenha(); Hist.grava(); salva();
    if (EST.play) reinicia();
    if (Object.keys(EST.p.audios).some(h => !EST.buf[h])) carregaAudios();
    if (!silencioso && row.editado_por !== this.user.id) aviso((row.editado_por_nome || 'Um parceiro') + ' alterou o projeto.');
    this.estado(this.papel === 'ouvinte' ? 'só ouvir' : 'na nuvem ✓');
    if (mexiAqui || J(EST.p) !== J(this.base)) this.agenda();
  },
  depoisDeGravar() { if (this.filaRemota) { const r = this.filaRemota; this.filaRemota = null; this.recebe(r); } },

  // ---------- enviar ----------
  agenda() {
    if (!this.ehNuvem || !this.user || this.papel === 'ouvinte') return;
    this.estado('enviando…');
    clearTimeout(this.pushT); this.pushT = setTimeout(() => this.envia(), 1500);
  },
  async descarrega() { if (this.pushT) { clearTimeout(this.pushT); this.pushT = 0; await this.envia(); } },
  async envia() {
    this.pushT = 0;
    if (!this.ehNuvem || !this.user || this.papel === 'ouvinte' || !EST.p || EST.id !== this.id) return;
    if (EST.gravando) { this.agenda(); return; }
    if (this.ocupado) { this.pendente = true; return; }
    this.ocupado = true;
    try {
      for (let t = 0; t < 4; t++) {
        const dados = JSON.parse(J(EST.p));
        if (J(dados) === J(this.base)) { this.estado('na nuvem ✓'); break; }
        const { data, error } = await this.sb.from('projetos').update({ dados, titulo: dados.titulo, versao: this.baseV + 1, editado_por_nome: this.nome }).eq('id', this.id).eq('versao', this.baseV).select('versao');
        if (error) throw error;
        if (data && data.length) { this.base = dados; this.baseV = data[0].versao; this.estado('na nuvem ✓'); salva(); this.histAuto(dados); break; }
        const row = await this.baixarProjeto(this.id);   // alguém salvou antes: mescla e tenta de novo
        if (!row) { this.estado('projeto removido da nuvem'); this.ehNuvem = false; break; }
        this.recebe(row, true);
      }
    } catch (e) { this.estado('não enviado (' + this.erro(e) + ')'); clearTimeout(this.pushT); this.pushT = setTimeout(() => this.envia(), 20000); return; }
    finally { this.ocupado = false; if (this.pendente) { this.pendente = false; this.agenda(); } }
    this.sobeAudios();
  },
  async publicar() {
    if (!this.user) throw new Error('Entre na sua conta primeiro.');
    await salva();
    const dados = JSON.parse(J(EST.p));
    const { data, error } = await this.sb.from('projetos').insert({ id: EST.id, titulo: dados.titulo, dados, dono_nome: this.nome, editado_por_nome: this.nome }).select('versao').single();
    if (error) throw error;
    this.id = EST.id; this.ehNuvem = true; this.papel = 'dono'; this.base = dados; this.baseV = data.versao;
    this.liga(EST.id); salva(); this.estado('na nuvem ✓');
    this.historico('Primeira versão na nuvem', dados);
    await this.sobeAudios();
  },

  // ---------- áudios ----------
  async sobeAudios() {
    if (this.subindo || !this.ehNuvem || !this.user || this.papel === 'ouvinte' || !EST.p) return;
    this.subindo = true;
    try {
      for (const [id, info] of Object.entries(EST.p.audios)) {
        if (info.nuvem || this.id !== EST.id) continue;
        const r = await Armazem.lerAudio(id); if (!r || !r.buf) continue;
        this.estado('enviando áudio “' + info.nome + '”…');
        const { error } = await this.sb.storage.from('audios').upload(this.id + '/' + id, new Blob([r.buf], { type: r.tipo || 'application/octet-stream' }), { upsert: true, contentType: r.tipo || 'application/octet-stream' });
        if (error) throw error;
        if (EST.p.audios[id]) { EST.p.audios[id].nuvem = true; mudou(); }
      }
    } catch (e) { this.estado('áudio não enviado (' + this.erro(e) + ')'); }
    finally { this.subindo = false; }
  },
  async baixaAudio(id) {
    if (!this.ehNuvem || !this.user || !this.sb) return null;
    const { data, error } = await this.sb.storage.from('audios').download(this.id + '/' + id);
    if (error || !data) return null;
    const buf = await data.arrayBuffer();
    await Armazem.gravarAudio({ id, buf, tipo: data.type || '', nome: (EST.p.audios[id] || {}).nome || id });
    return buf;
  },

  // ---------- histórico ----------
  async historico(nota, dados) {
    const { error } = await this.sb.from('historico').insert({ projeto_id: this.id, versao: this.baseV, dados: dados || JSON.parse(J(EST.p)), nota: nota || null, autor_nome: this.nome });
    if (error) throw error;
    this.ultimoHist = Date.now();
  },
  histAuto(dados) { if (Date.now() - this.ultimoHist > 10 * 60 * 1000) this.historico('automático', dados).catch(() => {}); },
  async listaHistorico() {
    const { data, error } = await this.sb.from('historico').select('id,versao,nota,autor_nome,criado_em').eq('projeto_id', this.id).order('criado_em', { ascending: false }).limit(60);
    if (error) throw error; return data || [];
  },
  async restaura(hid) {
    const { data, error } = await this.sb.from('historico').select('dados').eq('id', hid).single();
    if (error) throw error;
    const d = data.dados; d.audios = { ...(EST.p.audios || {}), ...(d.audios || {}) };
    EST.p = normaliza(d); EST.sel = null; EST.selReg = null; garantaTamanho(); desenha(); mudou(true);
  },

  // ---------- parceiros ----------
  async membros() {
    const { data, error } = await this.sb.from('membros').select('user_id,nome,papel,entrou_em').eq('projeto_id', this.id).order('entrou_em');
    if (error) throw error;
    const { data: p } = await this.sb.from('projetos').select('dono,dono_nome').eq('id', this.id).single();
    return { dono: p, membros: data || [] };
  },
  async criaConvite(papel) {
    const a = new Uint8Array(9); crypto.getRandomValues(a);
    const codigo = [...a].map(x => 'abcdefghjkmnpqrstuvwxyz23456789'[x % 31]).join('');
    const { error } = await this.sb.from('convites').insert({ codigo, projeto_id: this.id, papel });
    if (error) throw error;
    return location.origin + location.pathname + '#convite=' + codigo;
  },
  async removeMembro(uid) { const { error } = await this.sb.from('membros').delete().eq('projeto_id', this.id).eq('user_id', uid); if (error) throw error; },
  async aceitaConvite(codigo) {
    const { data, error } = await this.sb.rpc('aceitar_convite', { p_codigo: codigo, p_nome: this.nome });
    if (error) throw error;
    return data;
  }
};
