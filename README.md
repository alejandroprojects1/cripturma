# 🔐 CriptoTurma

Plataforma pedagógica para o 7º ano: conteúdo, desafios, ranking e progresso coletivo da turma sobre **criptografia de dados**.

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
1. Crie uma planilha nova no Google Sheets (ex.: "CriptoTurma – 7º ano").
2. Menu **Extensões → Apps Script**. Apague o conteúdo e cole o arquivo [`apps-script/Code.gs`](apps-script/Code.gs). Salve.
3. No editor, selecione a função **`configurarPlanilha`** e clique em **Executar** (autorize o acesso quando pedir). Ela cria as abas:
   - **Alunos** — `codigo | nome | apelido | avatar`
   - **Gabarito** — `id | resposta | pontos` (já vem com os 10 desafios)
   - **Respostas** — preenchida sozinha a cada tentativa dos alunos
   - **Convivencia** — `data | aula | nota | blocos | comentario`
4. Preencha a aba **Alunos** com `nome` (privado), `apelido` (aparece no ranking — ex.: "Ana L.") e um emoji em `avatar` (🦊🐼🐸🐙🦄🐯…).
   Depois use o menu **🔐 CriptoTurma → Gerar códigos para novos alunos**. Entregue cada código individualmente.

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

**O site atualiza** os dados a cada minuto (com cache de 30 s no servidor). Para forçar: menu **🔐 CriptoTurma → Atualizar site agora**.

## Desafios
São 10 desafios em dificuldade crescente (Fácil → Lendário): César sem chave, Atbash, Quadrado de Políbio (com a casa 52 compartilhada por V/W), análise de frequência, cifras em duas camadas, mini RSA e uma César com chave crescente.

Se a planilha foi criada com uma versão anterior, use o menu **🔐 CriptoTurma → Atualizar gabarito dos desafios** (as respostas antigas dos alunos continuam na aba Respostas, mas só contam pontos os ids que existirem no gabarito).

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
index.html           página única (abas: Painel, Aprender, Desafios, Ranking, Turma)
css/style.css        visual cartoon
js/config.js         ⚙️ URL da API, nome da turma, meta de blocos
js/content.js        📚 resumo, cards e desafios (edite aqui)
js/api.js            comunicação com o Apps Script (e modo demo)
js/demo.js           dados fictícios do modo demonstração
js/app.js            lógica das telas
apps-script/Code.gs  servidor (cole no Apps Script da planilha)
```
