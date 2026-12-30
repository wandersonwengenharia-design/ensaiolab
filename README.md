# EnsaioLab

Estúdio de ensaio e gravação no celular: grave a voz ouvindo a base, monte faixas de bateria, piano e baixo, aplique efeitos de voz, use o afinador e exporte a mixagem em WAV.

**Abrir o app:** https://wandersonwengenharia-design.github.io/ensaiolab/

No iPhone: abra o link no Safari › botão Compartilhar › **Adicionar à Tela de Início**.

- Revisões e mudanças: [CHANGELOG.md](CHANGELOG.md)
- Os projetos ficam salvos no próprio aparelho (IndexedDB). Antes de trocar de celular ou apagar os dados do Safari, exporte o que for importante.

## Nuvem e parceiros (Supabase)
1. Supabase › **SQL Editor** › *New query* › colar o conteúdo de [`supabase/01-esquema.sql`](supabase/01-esquema.sql) › **Run**.
2. Supabase › **Authentication › Sign In / Providers › Email** › desligar **Confirm email** (o e-mail grátis do Supabase só entrega para membros da equipe; sem isso os parceiros não conseguem criar conta).
3. Nunca coloque a chave `service_role`/secret no app.

## Estrutura
| Arquivo | Função |
|---|---|
| `index.html` | telas: Projetos, Estúdio, Afinador |
| `css/app.css` | visual (identidade própria) |
| `js/base.js` | utilidades: mensagens, painéis, WAV, sessão de áudio do iPhone |
| `js/armazem.js` | armazenamento no aparelho (nomes permanentes) |
| `js/estudio.js` | faixas, mixagem, edição, desfazer/refazer, exportação |
| `js/gravacao.js` | gravação pelo microfone sincronizada com a base |
| `js/ferramentas.js` | barra de status, mixer com medidores e acordes do tom (Rev. 06) |
| `js/partitura.js` | partitura tocando: MusicXML, cursor, teclado e braços de corda (Rev. 07) |
| `js/cifra.js` | cifra do áudio, diagramas, correção, letra com cifra e exportação PDF/PNG (Rev. 07) |
| `js/biblioteca.js` | abas da biblioteca, lixeira, versões e importação do backup (Rev. 07) |
| `js/afinador.js` | afinador (método YIN) |
| `js/nuvem.js` | conta, sincronização, mesclagem, convites e histórico (Supabase) |
| `js/app.js` | lista de projetos, lixeira, conta, parceiros, instalação e atualização |
| `supabase/01-esquema.sql` | tabelas e regras de segurança do banco |
| `sw.js`, `manifest.webmanifest` | funcionamento offline e instalação |
| `vendor/Tone.js` | Tone.js 14.8.49 (licença MIT, ver `vendor/Tone.LICENSE.md`) |
| `fonts/` | Jost e JetBrains Mono (SIL OFL, ver `fonts/*.LICENSE`) |
| `vendor/supabase.js` | supabase-js 2.119.1 (licença MIT, ver `vendor/supabase.LICENSE`) |
| `vendor/osmd.js` | OpenSheetMusicDisplay 1.9.0 (licença BSD-3-Clause, ver `vendor/osmd.LICENSE`) |
| `vendor/jspdf.js` | jsPDF 4.2.1 (licença MIT, ver `vendor/jspdf.LICENSE`) |

A cada revisão: atualizar `REV` em `js/base.js` e em `sw.js` e registrar a revisão no CHANGELOG.
