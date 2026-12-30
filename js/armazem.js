// EnsaioLab · armazenamento no aparelho (IndexedDB)
// ATENÇÃO (preservação de dados entre revisões): o nome do banco "ensaiolab" e os depósitos
// "projetos" e "audios" são permanentes. Revisões futuras só podem ACRESCENTAR depósitos/campos
// (subindo a versão do banco com migração), nunca apagar ou renomear.
'use strict';
const Armazem = (() => {
  let dbP = null;
  function db() {
    return dbP ||= new Promise((ok, err) => {
      // v2 (Rev. 07): acrescenta o depósito "biblioteca" (partituras e cifras). Os depósitos antigos ficam intactos.
      const r = indexedDB.open('ensaiolab', 2);
      r.onupgradeneeded = () => {
        const d = r.result;
        if (!d.objectStoreNames.contains('projetos')) d.createObjectStore('projetos', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('audios')) d.createObjectStore('audios', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('biblioteca')) d.createObjectStore('biblioteca', { keyPath: 'id' });
      };
      r.onblocked = () => { try { aviso('Feche as outras abas do EnsaioLab para terminar a atualização.', true); } catch (e) {} };
      r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); dbP = null; }; ok(r.result); };
      r.onerror = () => err(r.error);
    });
  }
  async function op(dep, modo, f) {
    const d = await db();
    return new Promise((ok, err) => {
      const tx = d.transaction(dep, modo); const r = f(tx.objectStore(dep));
      tx.oncomplete = () => ok(r && r.result); tx.onerror = () => err(tx.error); tx.onabort = () => err(tx.error);
    });
  }
  return {
    // projetos: { id, titulo, criado, editado, excluido, resumo:{bpm,faixas,dur}, p: <projeto> }
    listar: () => op('projetos', 'readonly', st => st.getAll()),
    ler: id => op('projetos', 'readonly', st => st.get(id)),
    gravar: reg => op('projetos', 'readwrite', st => st.put(reg)),
    apagar: id => op('projetos', 'readwrite', st => st.delete(id)),
    // áudios: { id, buf: ArrayBuffer (não Blob: o Safari perde Blobs no IndexedDB), tipo, nome }
    lerAudio: id => op('audios', 'readonly', st => st.get(id)),
    gravarAudio: reg => op('audios', 'readwrite', st => st.put(reg)),
    apagarAudio: id => op('audios', 'readwrite', st => st.delete(id)),
    chavesAudio: () => op('audios', 'readonly', st => st.getAllKeys()),
    // biblioteca (Rev. 07): { id, tipo:'partitura'|'cifra', titulo, arquivo, origem, criado, aberto, editado, excluido,
    //   compassos, dur, tom, letra, conteudo: <MusicXML ou JSON da cifra>, audioId, versoes:[{n,em,rotulo,conteudo}], alterado }
    bibListar: () => op('biblioteca', 'readonly', st => st.getAll()),
    bibLer: id => op('biblioteca', 'readonly', st => st.get(id)),
    bibGravar: reg => op('biblioteca', 'readwrite', st => st.put(reg)),
    bibApagar: id => op('biblioteca', 'readwrite', st => st.delete(id)),
    async espaco() {
      try { const e = await navigator.storage.estimate(); return e; } catch (e) { return null; }
    },
    async persistir() { try { if (navigator.storage && navigator.storage.persist && !(await navigator.storage.persisted())) return await navigator.storage.persist(); return true; } catch (e) { return false; } }
  };
})();
