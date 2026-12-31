# CHANGELOG — EnsaioLab

Plataforma de ensaio e produção musical que complementa o leitor de partituras e cifras.

- **App instalável (a partir da Rev. 03):** este repositório, publicado pelo GitHub Pages.
- **Versão claude.ai (Rev. 00–02):** https://claude.ai/artifact/8zLA4szb64oNe8fxUWGLHR. Continua no ar e não foi alterada.

## Rev. 14 — 31/12/2026 — Tamanho por gesto, mais espaço na tela da partitura
### Mudou
- Os botões − % + da Rev. 13 saíram da tela da partitura. Eles tiravam espaço da visão. O tamanho agora se ajusta com **gesto de pinça** (dois dedos):
  - **Na partitura:** afastar os dedos aumenta e aproximar diminui. Um toque duplo volta ao tamanho padrão.
  - **No teclado ou no braço** (violão, cavaco, bandolim): o mesmo gesto, de 70% a 180%. Um toque duplo volta a 100%.
  - Durante o gesto aparece a porcentagem no meio da área, que some ao soltar.
- O botão **instrumento em cima / embaixo** virou um ícone pequeno no topo da tela, ao lado do Estúdio. O retângulo cheio mostra onde o instrumento está.
- A linha de controles que ficava acima do braço foi removida. O nome da nota voltou para a linha das abas.
### Mantido
- Os tamanhos e a posição escolhidos continuam salvos no aparelho. Nenhum dado mudou.

## Rev. 13 — 31/12/2026 — Editor recolhível e partitura ajustável
### Corrigido
- **Estúdio:** o **X** do editor de notas não esconde mais o editor de vez.
  - Agora o editor só recolhe, e fica uma barra com o nome da faixa e o botão **Mostrar editor**.
  - Toque na barra para abrir ou recolher.
  - Ao escolher outra faixa, o editor dela abre aberto.
### Novo (tela da partitura)
- **Posição do instrumento:** o botão **Para cima / Para baixo** põe o teclado ou o braço acima ou abaixo da partitura.
- **Tamanho da partitura:** botões − e + no canto da partitura, com a porcentagem.
- **Tamanho do instrumento:** botões − e + ao lado, de 60% a 180%. Valem para o teclado e para o braço do violão, do cavaco e do bandolim.
- As três escolhas ficam salvas no aparelho.
### Mantido
- Nenhum dado mudou. O instrumento continua embaixo até você trocar.

## Rev. 12 — 31/12/2026 — Tema claro ou escuro
### Novo
- **Botão de tema** no topo da tela inicial, ao lado da conta. Cada toque passa para o próximo modo:
  - ☀️ **Claro** (padrão).
  - 🌙 **Escuro**.
  - ◐ **Automático**: segue o modo claro/escuro do iPhone e muda sozinho quando ele muda.
- O tema escuro vale para todas as telas e também é usado no estúdio, no piano roll, na linha do tempo da cifra e no braço dos instrumentos.
- A partitura continua em "papel" claro para facilitar a leitura.
- A escolha fica salva no aparelho e é aplicada antes de a tela aparecer, então não pisca branco ao abrir.
### Mantido
- O padrão continua claro. Nenhuma função e nenhum dado mudou.
- Os PDFs e imagens exportados continuam com fundo branco.

## Rev. 11 — 31/12/2026 — Recentes e braço escuro
### Novo
- **Recentes** na tela inicial: cartões com o que foi aberto por último, juntando projetos, partituras e cifras. Basta tocar para abrir.
  - Arraste para o lado para ver mais.
  - Os cartões somem durante uma busca e na Lixeira.
### Mudou
- O braço do violão, do cavaco e do bandolim agora é escuro, em tom de jacarandá, com cordas claras. A nota tocada aparece em verde com borda branca. O resto do app continua claro.
### Mantido
- Nenhuma função e nenhum dado mudou.

## Rev. 10 — 31/12/2026 — Refinamento visual com mockup do Canva
### Mudou
- Mockup de referência das 4 telas gerado no Canva ("EnsaioLab — 4 telas de referência"). Os pontos dele foram aplicados no app.
- **Estúdio**: as regiões das faixas são blocos cheios na cor da faixa, com onda e notas em branco.
- **Seletores** (Teclado/Violão/Cavaco/Bandolim, Acordes/Letra com cifra e outros): a opção ativa fica preenchida em degradê.
- **Cifra**: o nome do acorde atual aparece numa faixa em degradê no topo do cartão.
- Cabeçalhos com sombra leve e listas com mais espaço.
### Mantido
- Nenhuma função e nenhum dado mudou. As cores das faixas continuam as mesmas.

## Rev. 09 — 30/12/2026 — Painel dos canais
### Novo
- **Deslize para a direita na área dos canais** (à esquerda da linha do tempo) para abrir os ajustes de cada canal: volume, panorâmico (toque duas vezes para centralizar) e o botão *Efeitos e ajustes*. Deslize para a esquerda (sobre o nome do canal ou fora dos controles) para fechar.
- Também abre e fecha pela alça com a seta na borda da coluna dos canais.
- Um deslize não seleciona faixa nem abre as opções por engano.
### Mantido
- M, S, ⋯, renomear e o Mixer continuam iguais. Nenhum dado muda.

## Rev. 08 — 30/12/2026 — Visual claro e arredondado
### Mudou
- **Visual novo em todo o app**: fundo claro, cartões brancos com cantos arredondados e sombra suave, e destaque em degradê verde-azulado. A tela inicial ganhou uma faixa colorida no topo.
- Na biblioteca, cada item tem um ícone colorido: verde para Estúdio, azul para Partituras e laranja para Cifras.
- Botões de tocar redondos em degradê e botão de gravar branco com o círculo vermelho.
- As abas, os seletores e os controles deslizantes ficaram em formato de pílula.
- Linha do tempo do estúdio, piano roll, mixer, afinador, partitura (teclado e braço em tom de madeira) e cifra (diagramas, linha do tempo, letra com cifra) foram redesenhados nas cores claras.
- Na cifra, o botão *Corrigir* fica embaixo do diagrama e não cobre mais o nome do acorde.
- Na vista *Letra com cifra*, a letra não passa mais por cima da barra de posição.
- *Importar backup* aceita o arquivo mesmo quando o iPhone não o reconhece como .json.
- Cores das faixas novas mais fortes, para ler bem no fundo claro. As faixas que já existem mantêm a cor salva.
### Mantido
- Nenhuma função, formato ou dado mudou. Projetos, partituras, cifras, gravações, contas e parceiros continuam iguais.
- No app instalado na tela de início, a cor da barra de status do iPhone só se ajusta ao fundo claro depois de remover o app e adicioná-lo de novo. Os dados não são afetados.

## Rev. 07 — 30/12/2026 — Partituras e cifras dentro do EnsaioLab
### Novo
- **Biblioteca na tela inicial**, com as abas *Estúdio*, *Partituras*, *Cifras* e *Lixeira*, e um campo de busca. Partituras e cifras podem ser renomeadas, ir para a lixeira, ser restauradas ou apagadas de vez.
- **Partitura tocando** (aba *Partituras*):
  - abre arquivos MusicXML (`.musicxml`, `.xml` e `.mxl`);
  - toca nota por nota, com o cursor e a nota atual em vermelho; a página rola sozinha;
  - ajusta andamento e timbre (piano, cordas dedilhadas, cordas, órgão, flauta) e liga o metrônomo;
  - a barra de posição pode ser arrastada, e há botões de compasso anterior e seguinte;
  - mostra as notas no teclado ou no braço de violão, cavaquinho ou bandolim;
  - tem zoom;
  - o botão *Abrir no Estúdio* cria um projeto com a partitura como faixa de piano, pronta para gravar por cima.
- **Cifra do áudio** (aba *Cifras*):
  - escolha um áudio ou vídeo e os acordes, o tom e o andamento são tirados no próprio aparelho, sem enviar nada para a internet;
  - três diagramas (anterior, atual, próximo) para violão, cavaquinho, bandolim ou teclado; toque num diagrama para ver outra posição;
  - linha do tempo com os blocos de acordes e a forma de onda;
  - ajustes de capotraste, tom (o áudio também muda de tom), velocidade, acordes básicos ou todos (7, 7M, °…), além de loop;
  - *Corrigir* troca o acorde de um trecho, de todos os trechos iguais, ou de parte de um trecho; *Ouvir* toca o acorde escolhido;
  - *Versões* guarda o estado anterior antes de cada correção, e qualquer versão pode ser restaurada;
  - *Abrir no Estúdio* leva a música para um projeto novo como faixa de áudio.
- **Letra com cifra**:
  - cole a letra e sincronize tocando *Marcar* no começo de cada linha; trechos instrumentais também podem ser marcados;
  - a letra aparece com os acordes em cima e acompanha a música;
  - toque numa linha para ir até ela, ou toque e segure para corrigir o texto.
- **Exportar a cifra em PDF ou imagem (PNG)**, com ou sem os diagramas e com a letra cifrada ou a sequência por compassos. No iPhone abre a folha de compartilhar (*Salvar em Arquivos*, WhatsApp…).
- **Importar backup** (rodapé da tela inicial): traz de uma vez as partituras, as cifras (com o áudio e a letra) e os projetos de estúdio do app antigo do claude.ai. Importar o mesmo arquivo de novo não duplica nada.
### Fica no claude.ai
- A conversão de PDF ou foto em MusicXML e a transcrição automática da letra continuam no app antigo do claude.ai. Lá você converte ou transcreve, baixa o MusicXML ou copia a letra e traz para o EnsaioLab.
### Mantido
- Projetos, gravações, contas, parceiros e preferências das revisões anteriores continuam iguais. O banco do aparelho passou da versão 1 para a 2 só para **acrescentar** o depósito `biblioteca`; os depósitos `projetos` e `audios` não foram tocados.
### Bibliotecas incluídas
- OpenSheetMusicDisplay 1.9.0 (BSD-3-Clause) e jsPDF 4.2.1 (MIT), em `vendor/`, carregadas só quando você abre uma partitura ou exporta um PDF.

## Rev. 06 — 30/12/2026 — Visual de console e ferramentas do estúdio
### Novo
- **Visual novo em todo o app** (projetos, estúdio, afinador, folhas): fundo verde-grafite, destaque menta, cantos retos e números em fonte monoespaçada, no estilo de um console de áudio. As fontes Jost e JetBrains Mono (licença SIL OFL, em `fonts/`) vão junto com o app e funcionam sem internet.
- **Ícone novo** na mesma paleta. No iPhone, o ícone da tela de início só muda se você remover o app e adicioná-lo de novo; os projetos não são afetados, porque ficam guardados no navegador.
- **Barra de status no estúdio** (logo abaixo do topo): andamento, compasso, tom e medidor de nível geral. Tocar em BPM, compasso ou tom abre os Ajustes.
- **Mixer** (botão *Mixer* na barra de status): um canal por faixa, com fader vertical, medidor de nível ao vivo, panorâmico e botões M (mudo) e S (solo), mais o canal Master. Toque duas vezes no fader ou no panorâmico para voltar ao padrão.
- **Acordes do tom** no editor das faixas de instrumento (piano, baixo, cordas, synth). Os 7 acordes do tom do projeto aparecem em cifra (C, Dm, Em…) com o grau (I, ii, iii…). Cada toque põe o acorde no compasso do cursor e passa o cursor para o compasso seguinte. Se já houver notas naquele compasso, elas são trocadas pelo acorde; *Desfazer* volta atrás.
### Mantido
- Projetos, gravações, versões, contas e parceiros das revisões anteriores continuam iguais. Os formatos e as chaves de armazenamento não mudaram.
- As faixas que já existem mantêm as cores que tinham. As cores novas valem para faixas criadas a partir de agora.

## Rev. 05 — 03/12/2026 — Parceiros e nuvem (Supabase)
### Novo
- **Conta** (ícone de pessoa na tela de projetos): criar conta ou entrar com e-mail e senha. Sem conta, o app continua funcionando só no aparelho, como antes.
- **Enviar projeto para a nuvem**: no estúdio, ícone de parceiros › *Enviar para a nuvem*. Os áudios gravados ou importados também sobem.
- **Convidar parceiros por link** (WhatsApp): *Convidar para editar* ou *Convidar só para ouvir*. O link vale 7 dias e até 10 pessoas. Quem abre o link cria a conta e já entra no projeto.
- **Edição em conjunto, em tempo real**:
  - a alteração de um parceiro aparece nos outros aparelhos em poucos segundos, com o aviso "Fulano alterou o projeto";
  - a mesclagem é feita faixa a faixa, então quem mexe em faixas diferentes não perde nada;
  - se duas pessoas mexem na mesma faixa ao mesmo tempo, fica a versão de quem salvou por último, e a outra pode ser recuperada pelo histórico.
- **Histórico de versões com autor**:
  - o app guarda uma versão automática a cada 10 minutos de edição;
  - o botão *Salvar versão do projeto* guarda uma versão com nome;
  - cada versão mostra quem salvou e quando, e tem o botão *Restaurar*.
- **Participantes**: lista com o dono e os parceiros. O dono pode remover um parceiro; o parceiro pode sair do projeto.
- **Projetos na nuvem que não estão no aparelho** (seus, feitos em outro celular, ou compartilhados com você) aparecem na lista em "Na nuvem". Um toque baixa o projeto.
- Situação da nuvem ao lado de "Salvo às…": *enviando…*, *na nuvem ✓* ou *não enviado*. Sem internet, o app tenta de novo sozinho.
### Banco de dados (pasta `supabase/`)
- `01-esquema.sql` cria:
  - as tabelas `projetos`, `membros`, `convites` e `historico`;
  - regras de segurança por linha: cada pessoa só vê os projetos dela e os que foram compartilhados com ela;
  - o aceite de convite protegido por código;
  - o tempo real e a pasta de áudios `audios`, com as mesmas regras.
- A chave usada no app é a **pública** (publishable). A chave secreta e a senha do banco não estão no app nem no repositório.
### Dados
- Os projetos continuam salvos primeiro no aparelho (funciona sem internet). Cada projeto da nuvem guarda no aparelho a última versão em comum, usada na mesclagem.
- Nada da Rev. 04 foi apagado. Um projeto só vai para a nuvem quando você toca em *Enviar para a nuvem*.
### Testes (Chromium, tela de iPhone 13, Supabase simulado com dois usuários)
- Ana cria a conta, grava, envia para a nuvem (projeto + áudio) e gera o convite.
- Bruno abre o link, cria a conta e entra no projeto com o áudio baixado.
- Edição simultânea: Ana renomeou a bateria enquanto Bruno criou "Piano do Bruno"; as duas mudanças ficaram nos dois aparelhos.
  - **Erro achado e corrigido antes da entrega:** a faixa nova do parceiro sumia na mesclagem.
- Aviso "Bruno alterou o projeto"; histórico com autor; lista de participantes; projeto aparece na lista do Bruno.
- Regras de mesclagem testadas separadamente:
  - faixa mexida dos dois lados: fica a local;
  - faixa apagada lá e intocada aqui: sai;
  - faixa apagada aqui e mexida lá: fica.
- O script SQL passou no verificador de sintaxe do PostgreSQL (56 comandos).
- Teste sem conta (Rev. 03/04) repetido, sem erros.
- **Não testado contra o Supabase real**: a rede deste ambiente bloqueia o endereço do Supabase. Primeiro teste real fica com você.

## Rev. 04 — 02/12/2026 — Versões de faixa e nome na lateral
### Novo
- **Bateria e instrumentos virtuais** (piano, baixo, cordas, synth) ganharam três controles no editor:
  - **Voltar ao original**: volta ao ritmo pronto escolhido (ex.: Samba) ou às notas de quando a faixa foi criada. Pede confirmação com dois toques e pode ser desfeito.
  - **Salvar versão**: guarda o estado atual da faixa com um nome (ex.: “Levada do refrão”).
  - **Versões (n)…**: lista para voltar a uma versão salva ou apagar uma versão.
- **Renomear a faixa direto na lateral esquerda**: toque no nome (sublinhado pontilhado), digite e confirme.
### Corrigido
- **Gravação muda no iPhone**: a “Gravação 19:50” do teste saiu sem som. Antes de cada gravação, o app agora confere se o microfone está entregando som e, se vier silêncio absoluto, reabre o microfone uma vez. Se ainda assim a gravação vier muda, aparece um aviso explicando o que fazer.
### Dados
- Campos novos nas faixas: `original` e `versoes`. São acrescentados automaticamente aos projetos da Rev. 03 ao abrir, sem perder nada; o “original” das faixas antigas passa a ser o estado em que estavam ao abrir pela primeira vez na Rev. 04.
### Testes (Chromium, tela de iPhone 13)
- Editar a grade → salvar versão → editar de novo → voltar ao original (Samba) → usar a versão salva: passou.
- Renomear pela lateral; gravação depois das mudanças; versões e original preservados após recarregar. Nenhum erro no console.

## Rev. 03 — 02/12/2026 — App próprio, gravação e afinador
### Novo
- **App próprio, fora do claude.ai.** Abre no navegador e pode ser instalado na tela de início do iPhone (Safari › Compartilhar › Adicionar à Tela de Início). Funciona sem internet depois da primeira abertura.
- **Gravação pelo microfone do celular** enquanto a base toca no fone:
  - botão vermelho grande na barra de baixo;
  - contagem opcional de 1 compasso;
  - painel de gravação com a onda ao vivo, o tempo e o nível do microfone;
  - o trecho gravado cresce na linha do tempo durante a gravação.
- **Sincronia da gravação**: compensação automática da latência do aparelho e ajuste manual (0–400 ms) em Ajustes.
- **Gravação nunca apaga a anterior**: se a faixa já tem som dali para a frente, a nova tomada vai para uma faixa nova (Voz 2, Voz 3…).
- **Estúdio redesenhado para celular**: barra de baixo com Ajustes, Desfazer, Início, Gravar, Tocar/Pausar, Refazer e Metrônomo; opções da faixa em painéis que sobem de baixo.
- **Desfazer / refazer** com até 80 passos (também Ctrl+Z e Ctrl+Shift+Z no computador).
- **Bolinhas para cortar o começo e o fim** de um trecho selecionado. Também: dividir no cursor, duplicar e apagar trecho.
- **Efeitos prontos de voz**: Natural, Voz de estúdio, Brilhante, Quente, Eco, Catedral, Rádio antigo e Telefone. Ajuste fino de grave, médio, agudo, compressor, eco e reverb.
- **Afinador**:
  - modo cromático e cordas de violão, cavaquinho (Ré-Sol-Si-Ré), bandolim, ukulele e contrabaixo;
  - agulha de ±50 cents, nomes das notas em português e Lá de referência ajustável (415–466 Hz).
- **Exportar** a mixagem completa ou só a base (sem as faixas de voz) em WAV. No iPhone abre a folha de compartilhar (Salvar em Arquivos, WhatsApp…).
- **Lista de projetos com lixeira**: restaurar, ou apagar de vez (os áudios que nenhum outro projeto usa são apagados junto).
- Projeto de exemplo (samba em Dó) já com uma faixa de voz pronta para gravar.
- Identidade visual e ícone próprios (verde-azulado e vermelho de gravação).

### Dados
- Projetos e gravações ficam **no próprio aparelho**: banco `ensaiolab`, depósitos `projetos` e `audios`. Os áudios são guardados como ArrayBuffer, não como Blob, porque o Safari perde Blobs no IndexedDB.
- O app pede ao navegador armazenamento persistente.
- Os nomes do banco e dos depósitos são permanentes. Revisões futuras só acrescentam campos.
- O formato do projeto é compatível com os projetos de estúdio da Rev. 02, o que prepara a importação prevista para a Rev. 05.
- A versão claude.ai e os dados salvos nela não foram tocados.

### Limitações conhecidas
- Ainda não há colaboração com parceiros nem nuvem; ficam para a Rev. 04 (Supabase).
- Partitura e cifra continuam na versão claude.ai; a decisão fica para a Rev. 05.
- O microfone só funciona pelo endereço https (GitHub Pages) ou localhost.
- Fone Bluetooth atrasa o som em 150–300 ms. Use fone com fio ou corrija em Ajustes › Ajuste manual da sincronia.

### Testes (Chromium, tela de iPhone 13, microfone simulado)
- Gravação com e sem contagem, duas tomadas seguidas (a segunda foi para a faixa nova) e reprodução das gravações.
- Desfazer e refazer da gravação; corte pela bolinha direita (2,97 s → 2,03 s).
- Efeito pronto "Catedral"; exportar a base em WAV (44,1 kHz).
- Detecção de altura do afinador com sinais de 82,41 / 110 / 146,8 / 293,7 / 440 / 659,3 Hz, todos com erro abaixo de 0,1 Hz.
- O projeto continua salvo depois de recarregar a página. Nenhum erro no console.
- **Ainda não testado num iPhone real.**


## Rev. 02 — 02/12/2026 — Estúdio
### Novo
- Aba **Estúdio** (Biblioteca · Estúdio · Projeto): linha do tempo em compassos, régua, cursor, zoom e várias faixas.
- **Faixas de áudio**: importar WAV/MP3/M4A/OGG/FLAC/MP4/MOV (até 50 MB); arrastar trecho (encaixa em colcheias); cortar no cursor; apagar trecho; forma de onda.
- **Instrumentos virtuais**: piano, baixo, cordas e synth; grade de notas (C2–C6) com duração escolhida; tocar ao escrever.
- **Bateria por passos**: bumbo, surdo, caixa, chimbal, pandeiro e tamborim; padrões Samba, Pagode, Pop/rock, Balada e Vazio; o compasso se repete na música inteira.
- **Mixer**: mudo, solo, volume e pan por faixa; efeitos grave/médio/agudo (±12 dB), delay e reverb; volume geral.
- **Ensaio no Estúdio**: BPM, compasso (4/4, 3/4, 2/4, 6/8), tom, metrônomo com contagem de 1 compasso, repetição de trecho arrastando na régua.
- **Exportar WAV** estéreo 44,1 kHz da mixagem (base para gravar no celular e importar de volta).
- **Abrir no Estúdio**: partitura MusicXML vira faixa de piano; cifra de áudio vira faixa de áudio com o BPM e o tom detectados.
- Projetos de estúdio na Biblioteca (filtro Estúdio) com rascunho automático, versões e lixeira; áudio das faixas guardado no aparelho e na conta (cópia compacta) para abrir em outro aparelho.
### Limitações conhecidas
- Sem gravação direta: o claude.ai não libera o microfone para o app. Grave no gravador do celular e importe.
- Áudio baixado da conta em outro aparelho tem qualidade reduzida (16 kHz); o arquivo original fica só no aparelho onde foi importado.
- MIDI ainda não importa (Rev. 03).
### Preservação de dados
- Nada foi migrado; partituras, cifras, letras e versões da Rev. 01 continuam iguais.
### Testes
- Exemplo (samba em Dó: bateria, piano, baixo) tocando; edição de notas e da bateria; importar áudio; mover e cortar trecho; efeitos; exportar WAV (sinal com pico 18989/32767); reabrir pela Biblioteca; abrir no Estúdio a partir de partitura e de cifra; projeto com áudio aberto em "outro aparelho" baixando da conta.
- Regressão: partitura, cifras, correção de acordes, versões e lixeira (Rev. 01), sincronização computador → celular.

## Rev. 01 — 02/12/2026
### Novo
- Nome do app: **EnsaioLab** (título, barra superior, capa). Selo "Rev. 01" na barra abre as novidades.
- Abas internas **Biblioteca · Projeto** (sem rotas de servidor). Cada partitura ou cifra é um projeto.
- Biblioteca única com busca e filtros **Todos · Partituras · Cifras · Lixeira**, com contagem e etiqueta de tipo.
- **Lixeira**: excluir move para a lixeira; dá para **Restaurar** ou **Apagar de vez**. Importar de novo um arquivo que está na lixeira o restaura.
- **Versões** (botão de relógio ou Ctrl+S): o rascunho continua salvo automaticamente; "Salvar versão" cria um ponto do histórico (com nome opcional). Botão desabilitado quando não há alterações. Restaurar guarda antes o rascunho alterado.
- Botão **+** único importa qualquer formato e abre o projeto certo: MusicXML (.xml/.mxl, até 10 MB), PDF (até 20 MB, 15 páginas), foto (até 20 MB), áudio/vídeo MP3/M4A/WAV/MP4/MOV (até 50 MB). MIDI (até 2 MB) mostra aviso: chega na Rev. 03.
### Preservação de dados
- Chaves internas de armazenamento mantidas ("leitor-partituras", "leitor.*" e caminhos da conta): nenhum dado migrado ou regravado.
- Partituras e cifras existentes aparecem como projetos (sem versões salvas até o primeiro "Salvar versão"). Letras, correções e áudio na conta continuam valendo.
### Alterado (aprovado)
- Abas "Partitura · Cifras · Biblioteca" → "Biblioteca · Projeto".
- Exclusão deixou de apagar na hora (agora vai para a lixeira).
### Testes
- Importação de MusicXML e WAV no mesmo + (roteamento para partitura/cifra), filtros e contagens, salvar versão, correção de acorde, salvar 2ª versão, restaurar a 1ª (acorde voltou de Am7 para Am), lixeira e restauração, limite de 50 MB, nos modos conta (simulada) e aparelho.
- Regressão: partitura (play, avançar/voltar, arrastar), correção de acordes, sincronização computador → celular, áudio na conta, play no celular.

## Rev. 00 — até 02/12/2026 (Leitor de Partituras)
- Leitor de MusicXML com som, cursor nota a nota, teclado e braço (violão, cavaquinho, bandolim).
- PDF/foto convertidos em MusicXML pelo Claude.
- Cifras de áudio: acordes, tom e andamento detectados; diagramas; correção manual; capo, tom, velocidade, loop.
- Letra transcrita no computador (Whisper) e sincronizada com a cifra; exportação em PDF/PNG.
- Biblioteca na conta do claude.ai, áudio na conta, sincronização entre aparelhos.

## Próximas revisões
- Rev. 03: importação de **MIDI**, desfazer/refazer, ajustar o fim dos trechos arrastando, letra/cifra visível no Estúdio, transposição de faixas MIDI pelo tom.
- Depois: colaboração e bandas (exigem armazenamento compartilhado).
