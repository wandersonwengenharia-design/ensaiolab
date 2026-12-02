# EnsaioLab

Estúdio de ensaio e gravação no celular: grave a voz ouvindo a base, monte faixas de bateria, piano e baixo, aplique efeitos de voz, use o afinador e exporte a mixagem em WAV.

**Abrir o app:** https://wandersonwengenharia-design.github.io/ensaiolab/

No iPhone: abra o link no Safari › botão Compartilhar › **Adicionar à Tela de Início**.

- Revisões e mudanças: [CHANGELOG.md](CHANGELOG.md)
- Os projetos ficam salvos no próprio aparelho (IndexedDB). Antes de trocar de celular ou apagar os dados do Safari, exporte o que for importante.

## Estrutura
| Arquivo | Função |
|---|---|
| `index.html` | telas: Projetos, Estúdio, Afinador |
| `css/app.css` | visual (identidade própria) |
| `js/base.js` | utilidades: mensagens, painéis, WAV, sessão de áudio do iPhone |
| `js/armazem.js` | armazenamento no aparelho (nomes permanentes) |
| `js/estudio.js` | faixas, mixagem, edição, desfazer/refazer, exportação |
| `js/gravacao.js` | gravação pelo microfone sincronizada com a base |
| `js/afinador.js` | afinador (método YIN) |
| `js/app.js` | lista de projetos, lixeira, instalação e atualização |
| `sw.js`, `manifest.webmanifest` | funcionamento offline e instalação |
| `vendor/Tone.js` | Tone.js 14.8.49 (licença MIT, ver `vendor/Tone.LICENSE.md`) |

A cada revisão: atualizar `REV` em `js/base.js` e em `sw.js` e registrar a revisão no CHANGELOG.
