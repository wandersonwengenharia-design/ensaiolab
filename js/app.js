// EnsaioLab · telas, lista de projetos, conta, parceiros, instalação e atualização (Rev. 07)
'use strict';
const App = {
  tela: 'telaProjetos', antesAfinador: 'telaProjetos', lixeira: false,
  mostra(id) {
    ['telaProjetos', 'telaEstudio', 'telaAfinador', 'telaPartitura', 'telaCifra'].forEach(t => { $(t).hidden = t !== id; });
    this.tela = id; fechaFolhas(); $('msg').hidden = true;
  },
  async lista() {
    const L = $('listaProj'); let itens = [];
    try { itens = await Armazem.listar(); } catch (e) { L.innerHTML = '<li class="vazio">Este navegador não permite salvar projetos (modo privado?).</li>'; return; }
    itens = itens.filter(i => !!i.excluido === this.lixeira).sort((a, b) => b.editado - a.editado);
    L.innerHTML = '';
    if (!itens.length) { L.innerHTML = `<li class="vazio">${this.lixeira ? 'A lixeira está vazia.' : 'Nenhum projeto ainda. Crie um novo ou abra o exemplo.'}</li>`; }
    itens.forEach(it => {
      const li = document.createElement('li');
      const ab = document.createElement('button'); ab.className = 'abre';
      const r = it.resumo || {};
      ab.innerHTML = '<b></b><span></span>';
      ab.querySelector('b').textContent = it.titulo || 'Sem nome';
      ab.querySelector('span').textContent = (it.nuvem ? '☁ nuvem · ' : '') + `${r.faixas || 0} faixa(s) · ${r.bpm || '?'} bpm · ${mmss(r.dur || 0)} · ${dataBR(it.editado)}`;
      li.append(ab);
      if (!this.lixeira) {
        ab.onclick = () => abreProjeto(it);
        const ex = document.createElement('button'); ex.className = 'ic'; ex.setAttribute('aria-label', 'Mover para a lixeira'); ex.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>';
        ex.onclick = async () => { it.excluido = true; it.excluidoEm = Date.now(); await Armazem.gravar(it); aviso('“' + it.titulo + '” foi para a lixeira.'); this.lista(); };
        li.append(ex);
      } else {
        const rs = document.createElement('button'); rs.className = 'btn mini'; rs.textContent = 'Restaurar';
        rs.onclick = async () => { it.excluido = false; await Armazem.gravar(it); aviso('Projeto restaurado.'); this.lista(); };
        const ap = document.createElement('button'); ap.className = 'btn mini perigo'; ap.textContent = 'Apagar';
        ap.onclick = async e => { if (!confirmaBtn(e.target)) return; await this.apagaDeVez(it); this.lista(); };
        li.append(rs, ap);
      }
      L.append(li);
    });
    this.infoEspaco();
    if (!this.lixeira) this.listaNuvem(itens);
  },
  // projetos da nuvem que ainda não estão neste aparelho (meus em outro aparelho, ou compartilhados comigo)
  async listaNuvem(locais) {
    if (!Nuvem.user) return;
    let rows = [];
    try { rows = await Nuvem.listar(); } catch (e) { return; }
    const aqui = new Set(locais.map(i => i.id)), L = $('listaProj');
    const novos = rows.filter(r => !aqui.has(r.id));
    if (!novos.length) return;
    L.querySelector('.vazio')?.remove();
    const h = document.createElement('li'); h.className = 'secao'; h.textContent = 'Na nuvem (toque para baixar neste aparelho)'; L.append(h);
    novos.forEach(r => {
      const li = document.createElement('li'); li.className = 'nuvem';
      const ab = document.createElement('button'); ab.className = 'abre'; ab.innerHTML = '<b></b><span></span>';
      ab.querySelector('b').textContent = r.titulo || 'Sem nome';
      ab.querySelector('span').textContent = '☁ ' + (r.dono === Nuvem.user.id ? 'meu projeto' : 'de ' + (r.dono_nome || 'parceiro')) + ' · editado por ' + (r.editado_por_nome || '?') + ' · ' + dataBR(Date.parse(r.editado_em));
      ab.onclick = () => this.abreDaNuvem(r.id);
      li.append(ab); L.append(li);
    });
  },
  async abreDaNuvem(id) {
    aviso('Baixando o projeto da nuvem…', true);
    try {
      const row = await Nuvem.baixarProjeto(id);
      if (!row) { aviso('Projeto não encontrado na nuvem (ou você não tem mais acesso).', true); return; }
      let reg = await Armazem.ler(id).catch(() => null);
      if (reg) { reg.excluido = false; }
      else reg = { id, titulo: row.titulo, criado: Date.parse(row.criado_em) || Date.now(), editado: Date.now(), excluido: false, resumo: resumo(row.dados), p: JSON.parse(JSON.stringify(row.dados)), nuvem: { v: row.versao, base: JSON.parse(JSON.stringify(row.dados)), papel: row.dono === Nuvem.user.id ? 'dono' : 'editor' } };
      await Armazem.gravar(reg);
      abreProjeto(reg);
      aviso('Projeto aberto. Os áudios são baixados conforme precisar.');
    } catch (e) { aviso('Não consegui baixar: ' + Nuvem.erro(e), true); }
  },

  // ---------- conta ----------
  modoCriar: false,
  atualizaConta() {
    const u = Nuvem.user;
    $('contaPonto').hidden = !u;
    $('contaFora').hidden = !!u; $('contaDentro').hidden = !u;
    if (u) $('contaQuem').textContent = Nuvem.nome + ' (' + u.email + ')';
    if (this.tela === 'telaProjetos') Bib.lista();
    if (!$('folhaParceiros').hidden) this.parceiros();
  },
  abreConta(dica, criar) {
    if (!Nuvem.sb) { aviso('A nuvem não carregou (sem internet?). Tente de novo mais tarde.'); return; }
    $('contaDica').textContent = dica || 'A conta serve para guardar projetos na nuvem e editar junto com parceiros. Sem conta, tudo continua funcionando neste aparelho.';
    this.trocaModo(!!criar); $('contaErro').hidden = true; this.atualizaConta();
    abreFolha('folhaConta');
  },
  trocaModo(criar) {
    this.modoCriar = criar;
    $('modoEntrar').setAttribute('aria-pressed', !criar); $('modoCriar').setAttribute('aria-pressed', criar);
    $('linhaNome').hidden = !criar; $('contaOk').textContent = criar ? 'Criar conta' : 'Entrar';
    $('contaSenha').autocomplete = criar ? 'new-password' : 'current-password';
  },
  async contaOk() {
    const email = $('contaEmail').value.trim(), senha = $('contaSenha').value, nome = $('contaNome').value.trim();
    const erro = t => { $('contaErro').textContent = t; $('contaErro').hidden = false; };
    if (!/^\S+@\S+\.\S+$/.test(email)) return erro('Digite um e-mail válido.');
    if (senha.length < 6) return erro('A senha precisa ter pelo menos 6 caracteres.');
    if (this.modoCriar && !nome) return erro('Digite seu nome (é como os parceiros vão te ver).');
    $('contaOk').disabled = true;
    try {
      if (this.modoCriar) {
        const logado = await Nuvem.criarConta(email, senha, nome);
        if (!logado) { erro('Conta criada, mas o Supabase pediu confirmação por e-mail. Abra o e-mail de confirmação e depois entre aqui. (Para não precisar disso, o dono do app pode desligar “Confirm email” no Supabase.)'); return; }
      } else await Nuvem.entrar(email, senha);
      $('contaSenha').value = '';
      fechaFolhas(); aviso('Conectado como ' + Nuvem.nome + '.');
    } catch (e) {
      const m = Nuvem.erro(e);
      erro(/Invalid login/i.test(m) ? 'E-mail ou senha incorretos.' : /already registered|already exists/i.test(m) ? 'Este e-mail já tem conta. Use “Entrar”.' : /Email not confirmed/i.test(m) ? 'Este e-mail ainda não foi confirmado.' : 'Não deu certo: ' + m);
    } finally { $('contaOk').disabled = false; }
  },

  // ---------- convites ----------
  pegaConviteDaUrl() {
    const m = location.hash.match(/convite=([a-z0-9]{6,20})/i);
    if (!m) return;
    try { localStorage.setItem('ensaiolab.convite', m[1]); } catch (e) {}
    history.replaceState(null, '', location.pathname + location.search);
  },
  async conviteGuardado() {
    let c = null; try { c = localStorage.getItem('ensaiolab.convite'); } catch (e) {}
    if (!c) return;
    if (!Nuvem.user) { this.abreConta('Você recebeu um convite para um projeto do EnsaioLab. Crie sua conta (ou entre) para participar.', true); return; }
    try { localStorage.removeItem('ensaiolab.convite'); } catch (e) {}
    try {
      const pid = await Nuvem.aceitaConvite(c);
      aviso('Convite aceito! Abrindo o projeto…');
      if (EST.p) fechaProjeto();
      await this.abreDaNuvem(pid);
    } catch (e) { aviso('Convite: ' + Nuvem.erro(e), true); }
  },

  // ---------- parceiros e histórico ----------
  async parceiros() {
    const C = $('parcCorpo'); C.innerHTML = '';
    const p = (t, cls) => { const e = document.createElement('p'); e.className = cls || 'cfg-nota'; e.textContent = t; C.append(e); return e; };
    const b = (t, fn, cls) => { const e = document.createElement('button'); e.className = 'btn' + (cls ? ' ' + cls : ''); e.textContent = t; e.onclick = fn; return e; };
    const linha = (...els) => { const d = document.createElement('div'); d.className = 'ff-linha'; d.append(...els); C.append(d); return d; };
    const sec = t => { const h = document.createElement('div'); h.className = 'ff-sec'; h.textContent = t; C.append(h); };
    if (!Nuvem.sb) { p('A nuvem não carregou (sem internet?).'); return; }
    if (!Nuvem.user) { p('Para editar junto com outras pessoas, entre na sua conta. O projeto vai para a nuvem e você manda um convite pelo WhatsApp.'); linha(b('Entrar ou criar conta', () => this.abreConta(), 'principal')); return; }
    if (!Nuvem.ehNuvem) {
      p('Este projeto está só neste aparelho. Envie para a nuvem para convidar parceiros e guardar o histórico de versões.');
      linha(b('Enviar para a nuvem', async e => { e.target.disabled = true; e.target.textContent = 'Enviando…'; try { await Nuvem.publicar(); aviso('Projeto na nuvem. Agora convide os parceiros.'); } catch (x) { aviso('Não consegui enviar: ' + Nuvem.erro(x), true); } this.parceiros(); }, 'principal'));
      return;
    }
    const dono = Nuvem.papel === 'dono';
    p('Situação: ' + (Nuvem.estadoTxt || 'na nuvem') + (Nuvem.papel === 'ouvinte' ? ' — você foi convidado só para ouvir; suas mudanças ficam apenas neste aparelho.' : ''));
    sec('Quem participa');
    const lista = document.createElement('ul'); lista.className = 'lista membros'; C.append(lista);
    try {
      const { dono: d, membros } = await Nuvem.membros();
      const item = (nome, papel, acao) => { const li = document.createElement('li'); const s = document.createElement('div'); s.className = 'abre'; s.innerHTML = '<b></b><span></span>'; s.querySelector('b').textContent = nome; s.querySelector('span').textContent = papel; li.append(s); if (acao) li.append(acao); lista.append(li); };
      item((d && d.dono_nome) || 'Dono', 'dono do projeto' + (d && d.dono === Nuvem.user.id ? ' (você)' : ''));
      membros.forEach(m => {
        const voce = m.user_id === Nuvem.user.id;
        const ac = dono ? b('Remover', async ev => { if (!confirmaBtn(ev.target)) return; try { await Nuvem.removeMembro(m.user_id); this.parceiros(); } catch (x) { aviso(Nuvem.erro(x), true); } }, 'mini perigo')
          : voce ? b('Sair do projeto', async ev => { if (!confirmaBtn(ev.target)) return; try { await Nuvem.removeMembro(m.user_id); Nuvem.fecha(); salva(); fechaFolhas(); aviso('Você saiu do projeto. A cópia neste aparelho continua.'); } catch (x) { aviso(Nuvem.erro(x), true); } }, 'mini') : null;
        item((m.nome || 'Parceiro') + (voce ? ' (você)' : ''), m.papel === 'ouvinte' ? 'só ouve' : 'pode editar', ac);
      });
      if (!membros.length) p(dono ? 'Ainda ninguém. Mande um convite abaixo.' : '');
    } catch (x) { p('Não consegui carregar os participantes: ' + Nuvem.erro(x)); }
    if (dono) {
      sec('Convidar');
      p('O convite é um link. Mande pelo WhatsApp; a pessoa abre, cria a conta dela e entra no projeto. Vale por 7 dias.');
      const conv = papel => async ev => {
        ev.target.disabled = true;
        try {
          const url = await Nuvem.criaConvite(papel), texto = 'Entre no projeto “' + EST.p.titulo + '” no EnsaioLab' + (papel === 'ouvinte' ? ' (só para ouvir)' : '') + ':';
          let ok = false;
          if (navigator.share) { try { await navigator.share({ title: 'Convite EnsaioLab', text: texto, url }); ok = true; } catch (x) { if (x && x.name === 'AbortError') ok = true; } }
          if (!ok) { try { await navigator.clipboard.writeText(texto + ' ' + url); aviso('Link copiado. Cole no WhatsApp.'); } catch (x) {} }
          const i = document.createElement('input'); i.className = 'link-conv'; i.readOnly = true; i.value = url; i.onclick = () => i.select(); ev.target.parentNode.after(i);
        } catch (x) { aviso('Não consegui criar o convite: ' + Nuvem.erro(x), true); }
        ev.target.disabled = false;
      };
      linha(b('Convidar para editar', conv('editor'), 'principal'), b('Convidar só para ouvir', conv('ouvinte')));
    }
    sec('Histórico de versões');
    if (Nuvem.papel !== 'ouvinte') linha(b('Salvar versão do projeto', async () => {
      let nota = null; try { nota = prompt('Nome desta versão (ex.: “antes do solo”):', ''); } catch (x) { nota = ''; }
      if (nota === null) return;
      try { await Nuvem.envia(); await Nuvem.historico(nota.trim().slice(0, 80) || 'versão salva'); aviso('Versão salva no histórico.'); this.parceiros(); } catch (x) { aviso(Nuvem.erro(x), true); }
    }));
    const hl = document.createElement('ul'); hl.className = 'lista hist'; C.append(hl);
    try {
      const hs = await Nuvem.listaHistorico();
      if (!hs.length) p('Nenhuma versão guardada ainda. O app guarda uma automaticamente a cada 10 minutos de edição.');
      hs.forEach(h => {
        const li = document.createElement('li'); const s = document.createElement('div'); s.className = 'abre'; s.innerHTML = '<b></b><span></span>';
        s.querySelector('b').textContent = (h.nota && h.nota !== 'automático' ? h.nota : 'Versão automática') + ' · v' + (h.versao || '?');
        s.querySelector('span').textContent = 'por ' + (h.autor_nome || '?') + ' · ' + dataBR(Date.parse(h.criado_em));
        li.append(s);
        if (Nuvem.papel !== 'ouvinte') li.append(b('Restaurar', async ev => { if (!confirmaBtn(ev.target)) return; try { await Nuvem.restaura(h.id); fechaFolhas(); aviso('Versão restaurada. Os parceiros recebem a mudança; se precisar, use Desfazer.'); } catch (x) { aviso(Nuvem.erro(x), true); } }, 'mini'));
        hl.append(li);
      });
    } catch (x) { p('Não consegui carregar o histórico: ' + Nuvem.erro(x)); }
  },
  async apagaDeVez(it) {
    await Armazem.apagar(it.id);
    // apaga os áudios que nenhum outro projeto usa
    try {
      const resto = await Armazem.listar(), usados = new Set();
      resto.forEach(r => Object.keys((r.p && r.p.audios) || {}).forEach(a => usados.add(a)));
      for (const a of Object.keys((it.p && it.p.audios) || {})) if (!usados.has(a)) await Armazem.apagarAudio(a);
    } catch (e) {}
    aviso('Projeto apagado de vez.');
  },
  async infoEspaco() {
    const e = await Armazem.espaco();
    $('infoArmaz').textContent = 'Projetos, partituras, cifras e gravações ficam salvos neste aparelho' + (e && e.usage != null ? ` (${(e.usage / 1048576).toFixed(1)} MB usados)` : '') + '. EnsaioLab Rev. ' + REV + '.';
  },
  async abreNovo(titulo, p) {
    const reg = { id: novoId('p'), titulo: titulo || 'Projeto novo', criado: Date.now(), editado: Date.now(), excluido: false, p: p || novoProjeto(titulo) };
    reg.p.titulo = reg.titulo;
    await Armazem.gravar(reg).catch(() => {});
    abreProjeto(reg);
    return reg;
  }
};

$('novoProj').addEventListener('click', () => App.abreNovo('Projeto novo').then(() => aviso('Projeto criado. Toque no botão vermelho para gravar ou em “+ Faixa”.')));
$('exemploProj').addEventListener('click', () => { const p = projetoExemplo(); App.abreNovo(p.titulo, p).then(() => aviso('Exemplo aberto: toque ▶ para ouvir, ou selecione “Voz 1” e toque no botão vermelho para cantar junto.')); });
$('importaProj').addEventListener('click', () => { EST.alvoImport = null; if (EST.p) fechaProjeto(); $('arquivo').click(); });
$('voltar').addEventListener('click', async () => { if (EST.gravando) return; await Nuvem.descarrega(); fechaProjeto(); await filaSalvar; App.mostra('telaProjetos'); Bib.lista(); });
document.querySelectorAll('[data-abre-afinador]').forEach(b => b.addEventListener('click', () => {
  if (EST.gravando) return;
  if (EST.play) para();
  PT.pausa(); Cifra.para();
  App.antesAfinador = App.tela; App.mostra('telaAfinador'); Afinador.liga();
}));
$('afVoltar').addEventListener('click', () => { Afinador.desliga(); App.mostra(App.antesAfinador); if (App.antesAfinador === 'telaProjetos') Bib.lista(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && App.tela === 'telaAfinador') Afinador.desliga(); else if (!document.hidden && App.tela === 'telaAfinador') Afinador.liga(); });

// ---------- instalação offline e aviso de nova revisão ----------
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').then(reg => {
    const avisa = w => { $('atualiza').hidden = false; $('atualizaBtn').onclick = () => { w.postMessage('ativar'); }; };
    if (reg.waiting && navigator.serviceWorker.controller) avisa(reg.waiting);
    reg.addEventListener('updatefound', () => { const w = reg.installing; w && w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) avisa(w); }); });
    setInterval(() => reg.update().catch(() => {}), 30 * 60 * 1000);
  }).catch(() => {});
  let recarregou = false;
  navigator.serviceWorker.addEventListener('controllerchange', async () => { if (recarregou) return; recarregou = true; if (EST.p) await salva(); location.reload(); });
}

$('abreConta').addEventListener('click', () => App.abreConta());
$('modoEntrar').addEventListener('click', () => App.trocaModo(false));
$('modoCriar').addEventListener('click', () => App.trocaModo(true));
$('contaOk').addEventListener('click', () => App.contaOk());
$('contaSenha').addEventListener('keydown', e => { if (e.key === 'Enter') App.contaOk(); });
$('contaSair').addEventListener('click', async () => { if (EST.p) fechaProjeto(); await Nuvem.sair(); fechaFolhas(); App.mostra('telaProjetos'); Bib.lista(); aviso('Você saiu da conta. Os projetos continuam neste aparelho.'); });
$('abreParceiros').addEventListener('click', () => { if (EST.gravando) return; abreFolha('folhaParceiros'); App.parceiros(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) Nuvem.descarrega(); });
window.addEventListener('hashchange', () => { App.pegaConviteDaUrl(); App.conviteGuardado(); });

$('selo').textContent = 'Rev. ' + REV;
Armazem.persistir();
App.pegaConviteDaUrl();
Bib.filtra(['estudio', 'partitura', 'cifra'].includes(CONF.aba) ? CONF.aba : 'estudio');
Nuvem.init().then(() => { App.atualizaConta(); App.conviteGuardado(); });

// Rev. 12: botão de tema na tela inicial
TEMA.aplica();
$('temaBtn').addEventListener('click', () => aviso('Tema ' + TEMA.troca() + '.'));
if (TEMA.mq) (TEMA.mq.addEventListener ? TEMA.mq.addEventListener('change', () => TEMA.aplica()) : TEMA.mq.addListener(() => TEMA.aplica()));
