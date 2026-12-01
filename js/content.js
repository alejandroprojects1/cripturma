// 📚 CONTEÚDO PEDAGÓGICO — edite à vontade.
// As RESPOSTAS dos desafios NÃO ficam aqui: elas ficam na aba "Gabarito" da planilha
// (assim ninguém descobre a resposta olhando o código do site).

window.CONTEUDO = {
  resumo: [
    {
      titulo: 'O que é criptografia?',
      texto: 'É a arte de <b>esconder mensagens</b>. Transformamos um texto que todos entendem em um código embaralhado, e só quem conhece o <b>segredo (a chave)</b> consegue voltar ao original.',
    },
    {
      titulo: 'As palavras do código',
      texto: '<b>Texto claro</b> é a mensagem original; <b>texto cifrado</b> é a mensagem embaralhada. <b>Cifrar</b> é embaralhar, <b>decifrar</b> é desembaralhar, e a <b>chave</b> é a regra secreta que faz as duas coisas.',
    },
    {
      titulo: 'Da Grécia ao celular',
      texto: 'Gregos e romanos já trocavam letras de lugar. Hoje, a <b>criptografia moderna</b> usa matemática pesada para proteger mensagens, senhas e compras pela internet.',
    },
  ],

  // Seção "Criptografia moderna" — apenas apresentação do conceito
  rsa: {
    intro: 'O <b>RSA</b> foi criado em 1977 por <b>Rivest, Shamir e Adleman</b> (as iniciais formam o nome). Ele resolveu um problema antigo: como combinar uma chave secreta com alguém que você nunca encontrou, se qualquer pessoa pode estar ouvindo a conversa?',
    passos: [
      { emoji: '🔓', titulo: 'Chave pública', texto: 'É como um <b>cadeado aberto</b> que você distribui para todo mundo. Qualquer pessoa pode usá-lo para trancar uma mensagem para você.' },
      { emoji: '🔑', titulo: 'Chave privada', texto: 'É a <b>única chave que abre</b> esse cadeado. Ela fica só com você e nunca é enviada para ninguém.' },
      { emoji: '🧮', titulo: 'Números primos', texto: 'Multiplicar dois primos enormes é fácil. Mas descobrir <b>quais primos</b> geraram o resultado é tão difícil que nem supercomputadores conseguem.' },
    ],
    exemplo: '7 × 11 = 77 é fácil. Agora tente o caminho inverso com um número de <b>600 dígitos</b>… é aí que mora a segurança do RSA.',
  },

  cards: [
    { emoji: '🔐', cor: 'green', titulo: 'Criptografia', frente: 'De onde vem essa palavra?',
      verso: 'Do grego: <b>kryptós</b> = escondido e <b>gráphein</b> = escrever. Ou seja, "escrita escondida".',
      curiosidade: 'Há mais de 3.000 anos as pessoas já escondiam mensagens.' },
    { emoji: '🗝️', cor: 'yellow', titulo: 'A chave', frente: 'O segredo que tranca e destranca',
      verso: 'A chave é a regra secreta. Na Cifra de César, por exemplo, a chave é <b>quantas casas</b> cada letra anda no alfabeto.',
      curiosidade: 'Se alguém descobre a chave, descobre todas as mensagens.' },
    { emoji: '🏛️', cor: 'coral', titulo: 'Cifra de César', frente: 'O código do imperador romano',
      verso: 'Júlio César trocava cada letra pela que estava <b>3 casas à frente</b>: A vira D, B vira E, C vira F… No fim do alfabeto, volta ao começo.',
      curiosidade: 'Só existem 25 chaves possíveis — dá para testar todas!' },
    { emoji: '🪞', cor: 'blue', titulo: 'Cifra Atbash', frente: 'O alfabeto no espelho',
      verso: 'A primeira letra troca com a última: <b>A↔Z, B↔Y, C↔X</b>… É como ler o alfabeto de trás para frente.',
      curiosidade: 'Foi usada por escribas hebreus há mais de 2.500 anos.' },
    { emoji: '🏺', cor: 'purple', titulo: 'Quadrado de Políbio', frente: 'A cifra grega das tochas',
      verso: 'O alfabeto vai numa grade <b>5×5</b>. Cada letra vira dois números: <b>linha e coluna</b>. Como são 26 letras e 25 casas, <b>V e W dividem a mesma casa</b> — o contexto diz qual usar.',
      curiosidade: 'O historiador grego Políbio (séc. II a.C.) sugeria enviar os números com tochas acesas.' },
    { emoji: '🕵️', cor: 'green', titulo: 'Análise de frequência', frente: 'Como os detetives quebram códigos?',
      verso: 'Em português, as letras mais comuns são <b>A, E e O</b>. Em um texto cifrado com César, a letra que mais aparece provavelmente é o A!',
      curiosidade: 'O sábio árabe Al-Kindi descreveu esse truque no século IX.' },
    { emoji: '💪', cor: 'yellow', titulo: 'Senhas fortes', frente: 'Como criar uma senha difícil de adivinhar?',
      verso: 'Senha forte é <b>longa</b> e mistura <b>maiúsculas, minúsculas, números e símbolos</b>. Uma frase maluca é ótima: <b>Gato!Azul#Pula7Muros</b>.',
      curiosidade: '"123456" é uma das senhas mais usadas (e mais fracas) do mundo.' },
    { emoji: '🧬', cor: 'coral', titulo: 'Hash', frente: 'A impressão digital dos dados',
      verso: 'Um hash transforma qualquer texto em um código de tamanho fixo e <b>não tem volta</b>. Sites guardam o hash da sua senha, não a senha.',
      curiosidade: 'Mudar uma única letra muda o hash inteiro.' },
    { emoji: '⚙️', cor: 'blue', titulo: 'Turing e a Enigma', frente: 'A máquina que mudou uma guerra',
      verso: 'Na Segunda Guerra, a Alemanha usava a máquina <b>Enigma</b>. O matemático <b>Alan Turing</b> e sua equipe criaram máquinas para quebrar o código.',
      curiosidade: 'Turing é considerado um dos pais da computação.' },
    { emoji: '🌐', cor: 'purple', titulo: 'RSA', frente: 'A criptografia da internet',
      verso: 'Usa duas chaves: uma <b>pública</b> (para trancar) e uma <b>privada</b> (para abrir). Sua segurança vem da dificuldade de descobrir os <b>números primos</b> por trás de um número gigante.',
      curiosidade: 'O cadeado 🔒 do navegador usa ideias parecidas.' },
  ],
};

// 🎯 DESAFIOS — o "id" precisa ser igual ao da aba Gabarito da planilha.
window.DESAFIOS = [
  { id: 'd1', emoji: '🏛️', titulo: 'César sem chave', nivel: 'Fácil', pontos: 10,
    enunciado: 'Sabemos que esta palavra foi cifrada com a <b>Cifra de César</b>, mas ninguém contou qual foi a chave. Descubra a palavra.',
    mensagem: 'IRMKQE', dica: 'São só 25 chaves possíveis. Teste uma por uma no Laboratório.' },
  { id: 'd2', emoji: '🪞', titulo: 'Frase no espelho', nivel: 'Fácil', pontos: 10,
    enunciado: 'Esta frase foi cifrada com a <b>Cifra Atbash</b>. O que ela diz?',
    mensagem: 'MZWZ V L JFV KZIVXV', dica: 'A letra isolada "V" é uma palavra de uma letra só.' },
  { id: 'd3', emoji: '🏺', titulo: 'Recado grego', nivel: 'Médio', pontos: 15,
    enunciado: 'Use o <b>Quadrado de Políbio</b> (primeiro número = linha, segundo = coluna) para decifrar a matéria favorita de alguém.',
    mensagem: '33 11 45 15 33 11 45 24 13 11', dica: 'Monte o quadrado no caderno antes de começar.' },
  { id: 'd4', emoji: '🔀', titulo: 'V ou W?', nivel: 'Médio', pontos: 15,
    enunciado: 'Mais um recado no <b>Quadrado de Políbio</b>. Cuidado: a casa <b>52</b> guarda duas letras. Só o contexto diz qual é a certa.',
    mensagem: '52 15 12 44 24 45 15', dica: 'É uma palavra da internet, vinda do inglês.' },
  { id: 'd5', emoji: '✍️', titulo: 'Agora o grego é você', nivel: 'Médio', pontos: 15,
    enunciado: '<b>Cifre</b> a palavra abaixo com o <b>Quadrado de Políbio</b>. Responda com os números separados por espaço.',
    mensagem: 'CHAVE', dica: 'Cada letra vira exatamente dois números.' },
  { id: 'd6', emoji: '🔎', titulo: 'Análise de frequência', nivel: 'Médio', pontos: 20,
    enunciado: 'Este texto foi cifrado com a <b>Cifra de César</b>. Sem testar todas as chaves, descubra <b>qual foi a chave</b> usada. Responda só com o número.',
    mensagem: 'L NLDL OL LYL QTNL YL ACLTL P L ULYPWL OL DLWL P LXLCPWL',
    dica: 'Conte qual letra mais se repete. Em português, qual letra costuma ser a campeã?' },
  { id: 'd7', emoji: '🧅', titulo: 'Duas camadas', nivel: 'Difícil', pontos: 25,
    enunciado: 'Para cifrar, alguém usou <b>César com chave 3</b> e depois escreveu tudo <b>de trás para frente</b>. Desfaça as camadas na ordem certa.',
    mensagem: 'RWHUFHV RJLGRF', dica: 'A última camada colocada é a primeira a ser retirada.' },
  { id: 'd8', emoji: '🧮', titulo: 'Mini RSA', nivel: 'Difícil', pontos: 25,
    enunciado: 'No RSA, a chave pública vem da multiplicação de <b>dois números primos</b>. Uma chave pública de brinquedo é <b>221</b>. Quebre-a: quais são os dois primos? (responda os dois números separados por espaço)',
    mensagem: '221 = ? × ?', dica: 'Tente dividir 221 pelos primos em ordem: 2, 3, 5, 7, 11, 13…' },
  { id: 'd9', emoji: '📈', titulo: 'A chave que cresce', nivel: 'Difícil', pontos: 25,
    enunciado: 'Uma César turbinada: a <b>1ª letra</b> andou 1 casa, a <b>2ª letra</b> andou 2 casas, a <b>3ª</b> andou 3… e assim por diante. Decifre a palavra.',
    mensagem: 'TGJYWGUKJ', dica: 'Volte 1 casa na 1ª letra, 2 na 2ª, 3 na 3ª…' },
  { id: 'd10', emoji: '🏆', titulo: 'Desafio lendário', nivel: 'Lendário', pontos: 30,
    enunciado: 'O professor deixou um recado em <b>duas camadas</b>: primeiro cifrou com <b>César (chave 5)</b> e depois transformou o resultado em números com o <b>Quadrado de Políbio</b>. Lembre-se: a casa 52 pode ser V ou W.',
    mensagem: '51 21 52 21 22 25 44 53', dica: 'Primeiro os números viram letras; depois volte 5 casas em cada uma.' },
];
