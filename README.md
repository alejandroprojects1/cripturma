# CriptoMundo

Plataforma pedagógica para o 7º ano sobre **criptografia de dados**. Os desafios ficam organizados em **mundos**, cada um com sua cor (por enquanto: Mundo dos Conceitos, Mundo de César e Mundo de Políbio); ranking, termômetro de convivência e conteúdos voltarão nas próximas versões.

- **Site:** HTML/CSS/JS puro, hospedado no **GitHub Pages** (não precisa de build).
- **Banco de dados:** uma **planilha Google privada** + **Google Apps Script** (funciona como uma pequena API gratuita).

## Por que não publicar a planilha direto?
Se a planilha fosse publicada na web, **qualquer pessoa** poderia ver o progresso de todos os alunos e as respostas dos desafios.
Com o Apps Script, a planilha continua privada e o site só recebe:

| Quem pede | O que recebe |
|---|---|
| Qualquer visitante | Ranking (apelido, avatar, pontos), progresso coletivo e termômetro |
| Aluno com código | O **próprio** progresso (pontos, desafios, posição, acertos) |
| Ninguém | Nomes completos, códigos dos colegas e respostas dos desafios |

As respostas são conferidas **no servidor**, então não aparecem no código do site.

---

## Passo a passo

### 1. Planilha + Apps Script
1. Crie uma planilha nova no Google Sheets (ex.: "CriptoMundo – 7º ano").
2. Menu **Extensões → Apps Script**. Apague o conteúdo e cole o arquivo [`apps-script/Code.gs`](apps-script/Code.gs). Salve.
3. No editor, selecione a função **`configurarPlanilha`** e clique em **Executar** (autorize o acesso quando pedir). Ela cria as abas:
   - **Alunos** — `codigo | nome | apelido | avatar`
   - **Gabarito** — `id | resposta | pontos` (já vem com o gabarito dos desafios)
   - **Respostas** — preenchida sozinha a cada tentativa dos alunos
   - **Convivencia** — `data | aula | nota | blocos | comentario`
4. Preencha a aba **Alunos** com `nome` (privado) e `apelido` (o nome exibido — ex.: "Ana L.").
   Depois use o menu **CriptoMundo → Gerar códigos para novos alunos**. Entregue cada código individualmente.

### 2. Publicar a API
1. No Apps Script: **Implantar → Nova implantação → Tipo: App da Web**.
2. *Executar como:* **Eu** · *Quem pode acessar:* **Qualquer pessoa**.
3. Copie a URL (termina em `/exec`) e cole em [`js/config.js`](js/config.js) no campo `API_URL`.

> Ao alterar o `Code.gs` depois, use **Implantar → Gerenciar implantações → Editar → Nova versão** para manter a mesma URL.

### 3. GitHub Pages
1. Crie um repositório e envie todos os arquivos desta pasta.
2. **Settings → Pages → Source: Deploy from a branch → `main` / `(root)`**.
3. Em 1–2 minutos o site estará em `https://SEU-USUARIO.github.io/NOME-DO-REPO/`.

Enquanto `API_URL` estiver vazio, o site roda em **modo demonstração** (código `DEMO01`).

---

## Uso no dia a dia

**Termômetro de convivência:** ao final de cada aula, adicione uma linha na aba *Convivencia* com a nota de 1 a 5:

| Nota | Efeito no progresso coletivo |
|---|---|
| 5 🤩 | +3 blocos roxos |
| 4 😊 | +2 blocos roxos |
| 3 😐 | nada muda |
| 2 😕 | −3 blocos |
| 1 😣 | −5 blocos |

Quer outro valor numa aula específica? Preencha a coluna `blocos` (ex.: `-1`) e ela substitui a regra. As regras ficam em `BLOCOS_POR_NOTA` no `Code.gs`.
⚠️ A coluna `comentario` aparece no site — escreva algo que possa ser público.

**Progresso coletivo:** cada desafio resolvido por qualquer aluno = 1 bloco verde. Blocos perdidos por convivência saem primeiro dos roxos e depois dos verdes, e aparecem como ✕ vermelhos. A meta (`META_BLOCOS`) fica em `js/config.js`.

**O site atualiza** os dados a cada minuto (com cache de 30 s no servidor). Para forçar: menu **CriptoMundo → Atualizar site agora**.

## Mundos e desafios (versão atual)
Os mundos ficam em `MUNDOS` no arquivo `js/content.js` (nome, descrição, ícone e cor). Cada desafio indica a qual mundo pertence pelo campo `mundo`.

| Mundo | Desafio | Como funciona | Pontos |
|---|---|---|---|
| Conceitos · 01 | **Deslizando** | 12 afirmações de verdadeiro ou falso. O aluno desliza a carta (ou usa ← →). As respostas são corrigidas no servidor e, ao final, aparecem a correção e as explicações. **Só a primeira tentativa vale.** | 2 por acerto (até 24) |
| César · 01 | **Cifra de César** | 4 etapas que se desbloqueiam em sequência (decifrar, cifrar, chave desconhecida, frase inteira), com um disco de cifra interativo. | 10 + 10 + 15 + 20 |
| Políbio · 01 | **Quadrado de Políbio** | 4 etapas em sequência (decifrar, cifrar, a casa 52 com V/W e uma frase inteira), com um quadrado 5×5 interativo e um rascunho que mostra letras e números. | 10 + 10 + 15 + 20 |

## Jogos
A aba **Jogos** tem partidas de treino livre (não valem pontos nos mundos):

- **Relâmpago de César** — perguntas rápidas contra o relógio: decifrar letras e palavras, cifrar e descobrir a chave. 3 vidas, combo que multiplica os pontos (até ×5) e, a cada 5 acertos, um nível mais rápido e difícil. Ao errar, o jogo mostra a conta certa (ex.: `MAR avança 8 → UIZ`). As alternativas erradas incluem as armadilhas mais comuns, como contar para o lado errado. O recorde fica salvo no navegador. Funciona com toque, mouse ou teclas 1–4. Código em `js/jogo-cesar.js` (a lista de palavras pode ser editada no topo do arquivo).
- **Mensageiro das Tochas** — corrida com perguntas do Quadrado de Políbio. O mensageiro pula obstáculos (toque, clique, Espaço ou ↑) e recolhe tochas. A cada torre de sinais a corrida pausa e surge uma pergunta interativa: tocar a letra de uma coordenada, escolher o código de uma letra (a armadilha é inverter linha e coluna), decifrar uma palavra, enviar uma palavra tocando as letras na ordem ou decidir se a casa 52 é V ou W. Acertar dá bônus e reacende uma vida; errar mostra a resposta certa e custa uma vida. As perguntas ficam mais variadas a cada torre. Código em `js/jogo-polibio.js`.

Na aba **Gabarito**, o Deslizando usa `tipo = vf`: a resposta é a sequência de V/F na ordem das afirmações (`VFVFVFVFVVFV`) e `pontos` vale por acerto.

Se a planilha foi criada com uma versão anterior, cole o novo `Code.gs` e use o menu **CriptoMundo → Atualizar gabarito dos desafios**.

Ícones: [Lucide](https://lucide.dev) (licença ISC), embutidos em `js/icons.js`.

## Criando novos desafios
1. Em [`js/content.js`](js/content.js), adicione um item em `DESAFIOS` com um `id` novo (ex.: `d9`).
2. Na aba **Gabarito**, adicione `d9 | RESPOSTA | pontos`. Aceite várias respostas separando com `|` (ex.: `5|CINCO`).
   Maiúsculas, acentos, espaços e pontuação são ignorados na correção.

## Segurança (nível escolar)
- Códigos de 6 caracteres sem letras ambíguas; limite de 8 tentativas por minuto por aluno e de 30 códigos errados por minuto no total.
- O código fica salvo só na aba atual do navegador (`sessionStorage`) e some ao fechar — bom para computadores compartilhados.
- Não é um sistema bancário: é suficiente para uma turma, não para dados sensíveis. Não coloque informações pessoais além de apelido.

## Estrutura
```
index.html           página única (lista de desafios e telas de cada desafio)
css/style.css        visual
js/config.js         URL da API e nome da turma
js/content.js        textos dos desafios (edite aqui)
js/icons.js          ícones (Lucide)
js/api.js            comunicação com o Apps Script (e modo demonstração)
js/demo.js           dados do modo demonstração (pode apagar ao ligar a planilha)
js/app.js            lógica das telas
js/jogo-cesar.js     jogo Relâmpago de César
js/jogo-polibio.js   jogo Mensageiro das Tochas
apps-script/Code.gs  servidor (cole no Apps Script da planilha)
```
