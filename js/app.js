// EnsaioLab · telas, lista de projetos, instalação e atualização (Rev. 03)
'use strict';
const App = {
  tela: 'telaProjetos', antesAfinador: 'telaProjetos', lixeira: false,
  mostra(id) {
    ['telaProjetos', 'telaEstudio', 'telaAfinador'].forEach(t => { $(t).hidden = t !== id; });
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
      ab.querySelector('span').textContent = `${r.faixas || 0} faixa(s) · ${r.bpm || '?'} bpm · ${mmss(r.dur || 0)} · ${dataBR(it.editado)}`;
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
    $('infoArmaz').textContent = 'Projetos e gravações ficam salvos neste aparelho' + (e && e.usage != null ? ` (${(e.usage / 1048576).toFixed(1)} MB usados)` : '') + '. EnsaioLab Rev. ' + REV + '.';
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
$('verAtivos').addEventListener('click', () => { App.lixeira = false; $('verAtivos').setAttribute('aria-pressed', 'true'); $('verLixeira').setAttribute('aria-pressed', 'false'); App.lista(); });
$('verLixeira').addEventListener('click', () => { App.lixeira = true; $('verAtivos').setAttribute('aria-pressed', 'false'); $('verLixeira').setAttribute('aria-pressed', 'true'); App.lista(); });
$('voltar').addEventListener('click', async () => { if (EST.gravando) return; fechaProjeto(); await filaSalvar; App.mostra('telaProjetos'); App.lista(); });
document.querySelectorAll('[data-abre-afinador]').forEach(b => b.addEventListener('click', () => {
  if (EST.gravando) return;
  if (EST.play) para();
  App.antesAfinador = App.tela; App.mostra('telaAfinador'); Afinador.liga();
}));
$('afVoltar').addEventListener('click', () => { Afinador.desliga(); App.mostra(App.antesAfinador); if (App.antesAfinador === 'telaProjetos') App.lista(); });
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

$('selo').textContent = 'Rev. ' + REV;
Armazem.persistir();
App.lista();
