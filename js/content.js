// 📚 CONTEÚDO PEDAGÓGICO — edite à vontade.
// As RESPOSTAS dos desafios NÃO ficam aqui: elas ficam na aba "Gabarito" da planilha
// (assim ninguém descobre a resposta olhando o código do site).

window.CONTEUDO = {
  resumo: [
    {
      titulo: 'O que é criptografia?',
      texto: 'Criptografia é a arte de <b>esconder mensagens</b>. A gente transforma um texto que todo mundo entende em um código embaralhado, e só quem conhece o <b>segredo (a chave)</b> consegue voltar ao texto original.',
    },
    {
      titulo: 'As palavras do código',
      texto: '<b>Texto claro</b> é a mensagem original. <b>Texto cifrado</b> é a mensagem embaralhada. <b>Cifrar</b> é embaralhar, <b>decifrar</b> é desembaralhar. E a <b>chave</b> é a regra secreta que faz as duas coisas.',
    },
    {
      titulo: 'Por que isso importa?',
      texto: 'Toda vez que você manda uma mensagem no celular, entra num jogo online ou faz uma compra, a criptografia está protegendo seus dados para que ninguém no meio do caminho consiga ler.',
    },
  ],

  cards: [
    { emoji: '🔐', cor: 'green', titulo: 'Criptografia', frente: 'De onde vem essa palavra?',
      verso: 'Vem do grego: <b>kryptós</b> = escondido e <b>gráphein</b> = escrever. Ou seja: "escrita escondida".',
      curiosidade: 'Há mais de 3.000 anos as pessoas já escondiam mensagens!' },
    { emoji: '🗝️', cor: 'yellow', titulo: 'A Chave', frente: 'O segredo que tranca e destranca',
      verso: 'A chave é a regra secreta. Na Cifra de César, por exemplo, a chave é <b>quantas casas</b> cada letra anda no alfabeto.',
      curiosidade: 'Se alguém descobre a chave, descobre todas as mensagens.' },
    { emoji: '🏛️', cor: 'coral', titulo: 'Cifra de César', frente: 'O código do imperador romano',
      verso: 'Júlio César trocava cada letra pela que estava <b>3 casas à frente</b>: A vira D, B vira E, C vira F...',
      curiosidade: 'CASA com chave 3 vira FDVD.' },
    { emoji: '🪞', cor: 'blue', titulo: 'Cifra Atbash', frente: 'O alfabeto no espelho',
      verso: 'A primeira letra troca com a última: <b>A↔Z, B↔Y, C↔X</b>... É como ler o alfabeto de trás pra frente.',
      curiosidade: 'Foi usada por escribas hebreus há mais de 2.500 anos.' },
    { emoji: '🔢', cor: 'purple', titulo: 'Letras em Números', frente: 'A = 1, B = 2, C = 3...',
      verso: 'Cada letra vira a sua posição no alfabeto. <b>OI</b> vira <b>15 9</b>. É fácil, mas também é fácil de quebrar!',
      curiosidade: 'Computadores guardam todas as letras como números.' },
    { emoji: '💪', cor: 'green', titulo: 'Senhas Fortes', frente: 'Como criar uma senha difícil de adivinhar?',
      verso: 'Senha forte é <b>longa</b> e mistura <b>maiúsculas, minúsculas, números e símbolos</b>. Uma frase maluca é ótima: <b>Gato!Azul#Pula7Muros</b>.',
      curiosidade: '"123456" é uma das senhas mais usadas (e mais fracas) do mundo.' },
    { emoji: '📱', cor: 'yellow', titulo: 'No dia a dia', frente: 'Onde a criptografia está escondida?',
      verso: 'No <b>cadeado 🔒</b> do navegador (HTTPS), nas mensagens com <b>criptografia de ponta a ponta</b>, no banco, no Wi-Fi com senha...',
      curiosidade: 'Você usa criptografia dezenas de vezes por dia sem perceber.' },
    { emoji: '🧬', cor: 'coral', titulo: 'Hash', frente: 'A impressão digital dos dados',
      verso: 'Um hash transforma qualquer texto em um código de tamanho fixo e <b>não tem volta</b>. Sites guardam o hash da sua senha, não a senha!',
      curiosidade: 'Mudar uma única letra muda o hash inteiro.' },
    { emoji: '🕵️', cor: 'blue', titulo: 'Quebrando códigos', frente: 'Como os detetives descobrem a chave?',
      verso: 'Com a <b>análise de frequência</b>: em português, as letras que mais aparecem são <b>A, E e O</b>. A letra mais comum do código provavelmente é uma delas!',
      curiosidade: 'Esse truque foi descrito pelo sábio árabe Al-Kindi no século IX.' },
    { emoji: '⚙️', cor: 'purple', titulo: 'Turing e a Enigma', frente: 'A máquina que mudou uma guerra',
      verso: 'Na Segunda Guerra, a Alemanha usava a máquina <b>Enigma</b>. O matemático <b>Alan Turing</b> e sua equipe criaram máquinas para quebrar o código.',
      curiosidade: 'Turing é considerado um dos pais da computação.' },
  ],
};

// 🎯 DESAFIOS — o "id" precisa ser igual ao da aba Gabarito da planilha.
window.DESAFIOS = [
  { id: 'd1', emoji: '🏛️', titulo: 'Primeiro segredo', nivel: 'Fácil', pontos: 10,
    enunciado: 'Esta palavra foi cifrada com a <b>Cifra de César, chave 3</b> (cada letra andou 3 casas para frente). Volte 3 casas e descubra a palavra!',
    mensagem: 'FDVD', dica: 'F volta 3 casas: F → E → D → C.' },
  { id: 'd2', emoji: '🪞', titulo: 'Espelho do alfabeto', nivel: 'Fácil', pontos: 10,
    enunciado: 'Esta palavra foi cifrada com a <b>Cifra Atbash</b> (A↔Z, B↔Y, C↔X...). Qual é a palavra?',
    mensagem: 'ZNLI', dica: 'Z é a última letra, então ela vira a primeira: A.' },
  { id: 'd3', emoji: '✏️', titulo: 'Agora quem cifra é você', nivel: 'Fácil', pontos: 10,
    enunciado: 'Cifre a palavra abaixo usando a <b>Cifra de César com chave 1</b> (cada letra anda 1 casa para frente).',
    mensagem: 'SOL', dica: 'S anda uma casa e vira T.' },
  { id: 'd4', emoji: '🔢', titulo: 'Números secretos', nivel: 'Médio', pontos: 15,
    enunciado: 'Cada número é a posição de uma letra no alfabeto (A=1, B=2, C=3...). Que palavra está escondida?',
    mensagem: '3 · 15 · 4 · 9 · 7 · 15', dica: 'A 15ª letra do alfabeto é o O.' },
  { id: 'd5', emoji: '🕵️', titulo: 'Detetive da chave', nivel: 'Médio', pontos: 15,
    enunciado: 'Alguém cifrou a palavra <b>GATO</b> com a Cifra de César e ela virou <b>LFYT</b>. Qual foi a <b>chave</b> usada? (responda com um número)',
    mensagem: 'GATO → LFYT', dica: 'Conte quantas casas existem de G até L.' },
  { id: 'd6', emoji: '💪', titulo: 'Escolha a senha forte', nivel: 'Fácil', pontos: 10,
    enunciado: 'Qual destas senhas é a <b>mais difícil</b> de ser descoberta por um invasor?',
    opcoes: ['A) 123456', 'B) maria2012', 'C) Gato!Azul#Pula7Muros', 'D) senha'],
    dica: 'Senhas longas e com símbolos são mais fortes.' },
  { id: 'd7', emoji: '🔄', titulo: 'De trás pra frente', nivel: 'Médio', pontos: 15,
    enunciado: 'Esta mensagem foi cifrada escrevendo tudo <b>ao contrário</b>. O que ela diz?',
    mensagem: 'ATERCES ATSOPSER', dica: 'Comece a ler pela última letra.' },
  { id: 'd8', emoji: '🏆', titulo: 'Desafio final: ROT13', nivel: 'Difícil', pontos: 20,
    enunciado: 'Esta palavra foi cifrada com a <b>Cifra de César, chave 13</b> (o famoso ROT13). Use o Laboratório da aba Aprender para te ajudar!',
    mensagem: 'PEVCGBTENSVN', dica: 'É o tema das nossas aulas 😉' },
];
