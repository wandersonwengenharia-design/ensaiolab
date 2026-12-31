// EnsaioLab · Rev. 07 — biblioteca de partituras e cifras, lixeira, versões e importação do backup do app antigo
'use strict';
const Bib = {
  filtro: 'estudio', busca: '',
  todos: () => Armazem.bibListar().catch(() => []),
  // troca de aba na tela inicial: Estúdio (projetos), Partituras, Cifras, Lixeira
  filtra(f) {
    this.filtro = f;
    document.querySelectorAll('#filtroBib .chip').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === f));
    $('acoesEstudio').hidden = f !== 'estudio';
    $('acoesPartitura').hidden = f !== 'partitura';
    $('acoesCifra').hidden = f !== 'cifra';
    $('buscaBib').placeholder = f === 'partitura' ? 'Buscar partitura' : f === 'cifra' ? 'Buscar cifra' : f === 'lixeira' ? 'Buscar na lixeira' : 'Buscar projeto';
    App.lixeira = f === 'lixeira';
    if (f !== 'lixeira') { CONF.aba = f; salvaConf(); }
    this.lista();
  },
  async lista() {
    this.recentes();
    if (this.filtro === 'estudio' || this.filtro === 'lixeira') { await App.lista(); if (this.filtro === 'lixeira') await this.listaItens(true); this.aplicaBusca(); return; }
    $('listaProj').innerHTML = '';
    await this.listaItens(false);
    this.aplicaBusca(); App.infoEspaco();
  },
  // Rev. 11: faixa "Recentes" com o que foi aberto por último (projetos, partituras e cifras juntos)
  async recentes() {
    const R = $('recentes'), F = $('recentesFaixa');
    if (this.filtro === 'lixeira') { R.hidden = true; return; }
    let proj = []; try { proj = await Armazem.listar(); } catch (e) {}
    const bib = await this.todos();
    const todos = [
      ...proj.filter(p => !p.excluido).map(p => ({ k: 'estudio', t: p.editado || 0, nome: p.titulo, sub: `${(p.resumo || {}).faixas || 0} faixa(s)`, abre: () => abreProjeto(p) })),
      ...bib.filter(i => !i.excluido).map(i => ({ k: i.tipo, t: i.aberto || i.editado || i.criado || 0, nome: i.titulo, sub: i.tipo === 'partitura' ? (i.compassos ? i.compassos + ' compassos' : 'Partitura') : (i.tom ? 'Tom ' + i.tom : 'Cifra'), abre: () => this.abre(i) })),
    ].sort((a, b) => b.t - a.t).slice(0, 8);
    F.innerHTML = '';
    R.hidden = todos.length < 2;
    const rot = { estudio: 'Estúdio', partitura: 'Partitura', cifra: 'Cifra' };
    todos.forEach(o => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'rec rec-' + o.k;
      b.innerHTML = '<i></i><small></small><b></b><span></span>';
      b.querySelector('small').textContent = rot[o.k];
      b.querySelector('b').textContent = o.nome || 'Sem nome';
      b.querySelector('span').textContent = o.sub;
      b.onclick = o.abre; F.append(b);
    });
  },
  aplicaBusca() {
    const q = this.busca.trim().toLowerCase();
    $('recentes').classList.toggle('busca-ativa', !!q);
    document.querySelectorAll('#listaProj > li').forEach(li => { if (li.classList.contains('vazio') || li.classList.contains('secao')) return; li.hidden = !!q && !li.textContent.toLowerCase().includes(q); });
  },
  async listaItens(lixeira) {
    const L = $('listaProj');
    let itens = (await this.todos()).filter(i => !!i.excluido === lixeira && (lixeira || i.tipo === this.filtro));
    itens.sort((a, b) => (b.aberto || b.editado || 0) - (a.aberto || a.editado || 0));
    if (lixeira) {
      if (!itens.length) return;
      L.querySelector('.vazio')?.remove();
      const h = document.createElement('li'); h.className = 'secao'; h.textContent = 'Partituras e cifras na lixeira'; L.append(h);
    } else if (!itens.length) {
      L.innerHTML = `<li class="vazio">${this.filtro === 'partitura' ? 'Nenhuma partitura ainda. Abra um arquivo MusicXML (.musicxml, .xml ou .mxl), toque no exemplo ou importe o backup do app antigo.' : 'Nenhuma cifra ainda. Escolha uma música (áudio ou vídeo) para o app tirar os acordes.'}</li>`;
      return;
    }
    itens.forEach(it => {
      const li = document.createElement('li'); li.className = 'bib-' + it.tipo;
      const ab = document.createElement('button'); ab.className = 'abre'; ab.innerHTML = '<b></b><span></span>';
      ab.querySelector('b').textContent = it.titulo || 'Sem nome';
      const info = it.tipo === 'partitura'
        ? ['Partitura', it.compassos ? it.compassos + ' compassos' : '', it.origem || '']
        : ['Cifra', it.tom ? 'tom ' + it.tom : '', it.dur ? mmss(it.dur) : '', it.letra ? 'com letra' : '', it.alterado ? 'corrigida' : ''];
      ab.querySelector('span').textContent = info.filter(Boolean).join(' · ') + ' · ' + dataBR(it.aberto || it.editado || it.criado);
      li.append(ab);
      if (!lixeira) {
        ab.onclick = () => this.abre(it);
        const rn = document.createElement('button'); rn.className = 'ic'; rn.setAttribute('aria-label', 'Renomear'); rn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>';
        rn.onclick = async () => { let n = null; try { n = prompt('Novo nome:', it.titulo || ''); } catch (e) {} if (!n || !n.trim()) return; it.titulo = n.trim().slice(0, 140); await Armazem.bibGravar(it); this.lista(); };
        const ex = document.createElement('button'); ex.className = 'ic'; ex.setAttribute('aria-label', 'Mover para a lixeira'); ex.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>';
        ex.onclick = async () => { it.excluido = Date.now(); await Armazem.bibGravar(it); aviso('“' + it.titulo + '” foi para a lixeira.'); this.lista(); };
        li.append(rn, ex);
      } else {
        const rs = document.createElement('button'); rs.className = 'btn mini'; rs.textContent = 'Restaurar';
        rs.onclick = async () => { it.excluido = null; await Armazem.bibGravar(it); aviso('Restaurado.'); this.lista(); };
        const ap = document.createElement('button'); ap.className = 'btn mini perigo'; ap.textContent = 'Apagar';
        ap.onclick = async e => { if (!confirmaBtn(e.target)) return; await this.apagaDeVez(it); this.lista(); };
        li.append(rs, ap);
      }
      L.append(li);
    });
  },
  async apagaDeVez(it) {
    await Armazem.bibApagar(it.id);
    if (it.audioId && !(await this.todos()).some(o => o.audioId === it.audioId)) { try { await Armazem.apagarAudio(it.audioId); } catch (e) {} }
    aviso('Apagado de vez.');
  },
  async abre(it) {
    if (it.tipo === 'partitura') { it.aberto = Date.now(); Armazem.bibGravar(it).catch(() => {}); return PT.abre(it.conteudo, it.titulo, it); }
    return Cifra.abre(it);
  },
  // guarda a versão anterior antes de uma alteração (no máximo uma a cada 10 min, até 12 versões)
  guardaVersao(it, rotulo) {
    it.versoes = it.versoes || [];
    const ult = it.versoes[it.versoes.length - 1];
    if (ult && Date.now() - ult.em < 10 * 60 * 1000 && !rotulo) return;
    it.versoes.push({ n: (ult ? ult.n : 0) + 1, em: Date.now(), rotulo: rotulo || 'antes da alteração', conteudo: it.conteudo });
    if (it.versoes.length > 12) it.versoes.splice(0, it.versoes.length - 12);
  },
  versoes(it, reabre) {
    const C = $('versoesCorpo'); C.innerHTML = '';
    const vs = (it.versoes || []).slice().reverse();
    if (!vs.length) { C.innerHTML = '<p class="dica">Ainda não há versões anteriores. O app guarda uma antes de cada correção (no máximo uma a cada 10 minutos).</p>'; }
    const ul = document.createElement('ul'); ul.className = 'lista hist'; C.append(ul);
    vs.forEach(v => {
      const li = document.createElement('li'); const s = document.createElement('div'); s.className = 'abre'; s.innerHTML = '<b></b><span></span>';
      s.querySelector('b').textContent = 'Versão ' + v.n + ' · ' + v.rotulo; s.querySelector('span').textContent = dataBR(v.em);
      const b = document.createElement('button'); b.className = 'btn mini'; b.textContent = 'Restaurar';
      b.onclick = async e => {
        if (!confirmaBtn(e.target)) return;
        this.guardaVersao(it, 'antes de restaurar a versão ' + v.n);
        it.conteudo = v.conteudo; it.editado = Date.now();
        try { const an = JSON.parse(v.conteudo); it.letra = !!(an.letra && (an.letra.tempos || []).some(t => t != null)); } catch (x) {}
        await Armazem.bibGravar(it); fechaFolhas(); reabre(it); aviso('Versão ' + v.n + ' restaurada. A anterior ficou guardada no histórico.');
      };
      li.append(s, b); ul.append(li);
    });
    abreFolha('folhaVersoes');
  },
  // ---------- abrir arquivos ----------
  async abrePartitura(f) {
    if (!f) return;
    const mxl = /\.mxl$/i.test(f.name);
    if (!/\.(musicxml|xml|mxl)$/i.test(f.name)) { aviso('Envie um MusicXML (.musicxml, .xml ou .mxl). Para PDF ou foto, converta antes no app do claude.ai e exporte o MusicXML.', true); return; }
    let conteudo;
    try { conteudo = mxl ? await new Promise((ok, err) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => err(r.error); r.readAsBinaryString(f); }) : await f.text(); }
    catch (e) { aviso('Não consegui ler o arquivo.', true); return; }
    const titulo = f.name.replace(/\.[^.]+$/, '');
    const ok = await PT.abre(conteudo, titulo);
    if (!ok) return;
    const tit = (PT.osmd.Sheet && PT.osmd.Sheet.TitleString || '').trim() || titulo;
    $('ptTitulo').textContent = tit;
    const ja = (await this.todos()).find(i => i.tipo === 'partitura' && i.conteudo === conteudo);
    if (ja) { ja.excluido = null; ja.aberto = Date.now(); await Armazem.bibGravar(ja); PT.item = ja; aviso('Esta partitura já estava na biblioteca.'); return; }
    const agora = Date.now();
    const it = { id: novoId('b'), tipo: 'partitura', titulo: tit, arquivo: f.name, origem: mxl ? 'MusicXML compactado' : 'MusicXML', criado: agora, aberto: agora, editado: agora, compassos: PT.steps.compassos, conteudo, versoes: [] };
    await Armazem.bibGravar(it); PT.item = it;
    aviso('Partitura salva na biblioteca. Toque ▶ para ouvir acompanhando as notas.');
  },
  // ---------- backup do app antigo (claude.ai) ----------
  async importaBackup(f) {
    if (!f) return;
    let B;
    try { B = JSON.parse(await f.text()); } catch (e) { aviso('Este arquivo não é um backup do EnsaioLab.', true); return; }
    if (!B || B.tipo !== 'ensaiolab-backup' || !Array.isArray(B.itens)) { aviso('Este arquivo não é um backup do EnsaioLab.', true); return; }
    aviso('Importando o backup…', true);
    const bib = new Map((await this.todos()).map(i => [i.id, i])), projs = new Set((await Armazem.listar().catch(() => [])).map(p => p.id));
    const n = { partitura: 0, cifra: 0, estudio: 0, ja: 0 };
    for (const o of B.itens) {
      try {
        if (o.tipo === 'estudio') {
          const id = 'pa' + o.id; if (projs.has(id)) { n.ja++; continue; }
          const p = normaliza(JSON.parse(o.conteudo)); p.titulo = p.titulo || o.titulo || 'Projeto';
          await Armazem.gravar({ id, titulo: p.titulo, criado: o.criado || Date.now(), editado: o.editado || o.criado || Date.now(), excluido: false, resumo: resumo(p), p });
          n.estudio++; continue;
        }
        if (o.tipo !== 'partitura' && o.tipo !== 'cifra') continue;
        if (bib.has(o.id) || [...bib.values()].some(x => x.tipo === o.tipo && (o.tipo === 'partitura' ? x.conteudo === o.conteudo : x.arqHash && x.arqHash === JSON.parse(o.conteudo).hash))) { n.ja++; continue; }
        const it = { id: o.id, tipo: o.tipo, titulo: o.titulo || 'Sem nome', arquivo: o.arquivo || '', origem: o.origem || (o.tipo === 'cifra' ? 'Cifra de áudio' : 'MusicXML'), criado: o.criado || Date.now(), aberto: o.aberto || o.criado || Date.now(), editado: o.editado || o.criado || Date.now(), conteudo: o.conteudo, versoes: [] };
        if (o.tipo === 'partitura') it.compassos = o.compassos;
        else {
          const an = JSON.parse(o.conteudo);
          it.dur = an.dur; it.tom = o.tom; it.letra = !!(an.letra && (an.letra.tempos || []).some(t => t != null)); it.arqHash = an.hash;
          if (o.audio && o.audio.fmt === 'mulaw16k-b64') {
            it.audioId = 'c' + (an.hash || o.id);
            await Armazem.gravarAudio({ id: it.audioId, buf: this.mulawParaWav(o.audio.d, o.audio.sr || 16000), tipo: 'audio/wav', nome: it.titulo });
          }
        }
        await Armazem.bibGravar(it); n[o.tipo]++;
      } catch (e) { console.error(e); }
    }
    const tot = n.partitura + n.cifra + n.estudio;
    aviso(tot ? `Backup importado: ${n.partitura} partitura(s), ${n.cifra} cifra(s), ${n.estudio} projeto(s) de estúdio` + (n.ja ? ` · ${n.ja} já estava(m) aqui` : '') + '.' : 'Tudo deste backup já estava neste aparelho.', true);
    this.lista();
  },
  mulawParaWav(b64, sr) {
    const s = atob(b64), n = s.length, w = new DataView(new ArrayBuffer(44 + n * 2));
    const ws = (o, t) => { for (let i = 0; i < t.length; i++) w.setUint8(o + i, t.charCodeAt(i)); };
    ws(0, 'RIFF'); w.setUint32(4, 36 + n * 2, true); ws(8, 'WAVEfmt '); w.setUint32(16, 16, true); w.setUint16(20, 1, true); w.setUint16(22, 1, true); w.setUint32(24, sr, true); w.setUint32(28, sr * 2, true); w.setUint16(32, 2, true); w.setUint16(34, 16, true); ws(36, 'data'); w.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) { let u = ~s.charCodeAt(i) & 0xFF; const e = (u >> 4) & 7, v = ((((u & 0x0F) << 3) + 0x84) << e) - 0x84; w.setInt16(44 + i * 2, u & 0x80 ? -v : v, true); }
    return w.buffer;
  }
};

document.querySelectorAll('#filtroBib .chip').forEach(b => b.addEventListener('click', () => Bib.filtra(b.dataset.f)));
$('buscaBib').addEventListener('input', e => { Bib.busca = e.target.value; Bib.aplicaBusca(); });
$('ptAbrir').addEventListener('click', () => $('arqPartitura').click());
$('arqPartitura').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; Bib.abrePartitura(f); });
$('ptExemplo').addEventListener('click', () => PT.abre(exemploXML(), 'Ode à Alegria (exemplo)'));
$('cfAbrir').addEventListener('click', () => $('arqCifra').click());
$('arqCifra').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) Cifra.processa(f, f.name); });
$('cfExemplo').addEventListener('click', () => Cifra.exemplo());
$('importaBackup').addEventListener('click', () => $('arqBackup').click());
$('arqBackup').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; Bib.importaBackup(f); });
