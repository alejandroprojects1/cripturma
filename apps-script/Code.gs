/**
 * CriptoTurma — "servidor" da plataforma (Google Apps Script ligado à planilha).
 *
 * Por que usar o Apps Script em vez de publicar a planilha direto?
 *  - A planilha continua PRIVADA (só o professor acessa).
 *  - O site só recebe: o ranking (apelidos + pontos), o progresso coletivo e,
 *    para quem digitar o código certo, o progresso daquele aluno.
 *  - As respostas dos desafios ficam escondidas aqui (aba Gabarito) e são conferidas no servidor.
 *
 * Abas usadas:
 *   Alunos      → codigo | nome | apelido | avatar
 *   Gabarito    → id | resposta | pontos          (várias respostas aceitas: separe com | )
 *   Respostas   → data | codigo | desafio | resposta | correta   (preenchida automaticamente)
 *   Convivencia → data | aula | nota | blocos | comentario       (nota de 1 a 5; "blocos" é opcional)
 */

const ABAS = { ALUNOS: 'Alunos', GABARITO: 'Gabarito', RESPOSTAS: 'Respostas', CONVIVENCIA: 'Convivencia' };
// Quantos blocos cada nota de convivência adiciona (+) ou remove (−) do progresso coletivo.
const BLOCOS_POR_NOTA = { 5: 3, 4: 2, 3: 0, 2: -3, 1: -5 };
const MAX_TENTATIVAS_POR_MINUTO = 8;   // por aluno, para evitar "chute em massa"
const MAX_CODIGOS_ERRADOS_POR_MINUTO = 30; // no total, para dificultar adivinhar códigos

// ======================== ROTAS ========================
function doGet(e) { return rotear_((e && e.parameter) || {}); }

function doPost(e) {
  let p = {};
  try { p = JSON.parse(e.postData.contents); } catch (_) {}
  return rotear_(p);
}

function rotear_(p) {
  let r;
  try {
    if (p.action === 'public') r = publico_();
    else if (p.action === 'aluno') r = aluno_(p.codigo);
    else if (p.action === 'responder') r = responder_(p.codigo, p.desafio, p.resposta);
    else r = { ok: false, erro: 'Ação inválida.' };
  } catch (err) {
    console.error(err);
    r = { ok: false, erro: 'Erro no servidor. Avise o(a) professor(a).' };
  }
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}

// ======================== LEITURA ========================
function linhas_(nome) {
  const sh = SpreadsheetApp.getActive().getSheetByName(nome);
  if (!sh) return [];
  const v = sh.getDataRange().getValues();
  const cab = v.shift().map(h => normalizarCab_(h));
  return v.filter(r => r.some(c => c !== '')).map(r => {
    const o = {}; cab.forEach((h, i) => o[h] = r[i]); return o;
  });
}
function normalizarCab_(h) {
  return String(h).normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
}
function normalizar_(s) {
  return String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function gabarito_() {
  const g = {};
  linhas_(ABAS.GABARITO).forEach(r => {
    const id = String(r.id).trim();
    if (!id) return;
    g[id] = { respostas: String(r.resposta).split('|').map(normalizar_).filter(String), pontos: Number(r.pontos) || 10 };
  });
  return g;
}

function alunos_() {
  const m = {};
  linhas_(ABAS.ALUNOS).forEach(r => {
    const c = normalizar_(r.codigo);
    if (!c) return;
    const publico = String(r.apelido || '').trim() || String(r.nome || '').trim().split(' ')[0];
    m[c] = { codigo: c, nome: publico, avatar: String(r.avatar || '🙂').trim() };
  });
  return m;
}

function historico_() {
  const out = {};
  linhas_(ABAS.RESPOSTAS).forEach(r => {
    const c = normalizar_(r.codigo);
    if (!out[c]) out[c] = { resolvidos: {}, tentativas: 0 };
    out[c].tentativas++;
    if (normalizar_(r.correta) === 'SIM') {
      const id = String(r.desafio).trim();
      if (!out[c].resolvidos[id]) out[c].resolvidos[id] = new Date(r.data).getTime() || 0;
    }
  });
  return out;
}

function rankingInterno_() {
  const alunos = alunos_(), gab = gabarito_(), hist = historico_();
  return Object.keys(alunos).map(c => {
    const h = hist[c] || { resolvidos: {}, tentativas: 0 };
    const ids = Object.keys(h.resolvidos).filter(id => gab[id]);
    return {
      codigo: c, nome: alunos[c].nome, avatar: alunos[c].avatar,
      pontos: ids.reduce((s, id) => s + gab[id].pontos, 0),
      resolvidos: ids, tentativas: h.tentativas,
      ultimo: ids.reduce((m, id) => Math.max(m, h.resolvidos[id]), 0),
    };
  }).sort((a, b) => b.pontos - a.pontos || b.resolvidos.length - a.resolvidos.length || a.ultimo - b.ultimo);
}

// ======================== AÇÕES ========================
function publico_() {
  const cache = CacheService.getScriptCache();
  const guardado = cache.get('publico');
  if (guardado) return JSON.parse(guardado);

  const ranking = rankingInterno_();
  const gab = gabarito_();
  const fuso = Session.getScriptTimeZone();
  const convivencia = linhas_(ABAS.CONVIVENCIA)
    .filter(r => Number(r.nota) >= 1 && Number(r.nota) <= 5)
    .map(r => {
      const nota = Math.round(Number(r.nota));
      const blocos = r.blocos === '' || r.blocos == null ? BLOCOS_POR_NOTA[nota] : Number(r.blocos);
      const data = r.data instanceof Date ? Utilities.formatDate(r.data, fuso, 'dd/MM') : String(r.data);
      return { data, aula: String(r.aula || ''), nota, blocos: blocos || 0, comentario: String(r.comentario || '') };
    });

  const pontos = {};
  Object.keys(gab).forEach(id => pontos[id] = gab[id].pontos);

  const r = {
    ok: true,
    ranking: ranking.map(a => ({ nome: a.nome, avatar: a.avatar, pontos: a.pontos, desafios: a.resolvidos.length })),
    blocosDesafios: ranking.reduce((s, a) => s + a.resolvidos.length, 0),
    convivencia, pontos,
  };
  cache.put('publico', JSON.stringify(r), 30);
  return r;
}

function aluno_(codigo) {
  const c = normalizar_(codigo);
  const cache = CacheService.getScriptCache();
  const falhas = Number(cache.get('falhas') || 0);
  if (falhas > MAX_CODIGOS_ERRADOS_POR_MINUTO) return { ok: false, erro: 'Muitas tentativas. Espere 1 minuto.' };

  const ranking = rankingInterno_();
  const i = ranking.findIndex(a => a.codigo === c);
  if (!c || i < 0) {
    cache.put('falhas', String(falhas + 1), 60);
    return { ok: false, erro: 'Código não encontrado. Confira com o(a) professor(a)!' };
  }
  const a = ranking[i];
  return {
    ok: true, aluno: { nome: a.nome, avatar: a.avatar },
    resolvidos: a.resolvidos, tentativas: a.tentativas, pontos: a.pontos,
    posicao: i + 1, totalAlunos: ranking.length,
  };
}

function responder_(codigo, desafio, resposta) {
  const c = normalizar_(codigo);
  const id = String(desafio || '').trim();
  const alunos = alunos_();
  if (!alunos[c]) return { ok: false, erro: 'Código inválido.' };
  const gab = gabarito_();
  if (!gab[id]) return { ok: false, erro: 'Desafio não encontrado.' };

  const cache = CacheService.getScriptCache();
  const chave = 'tent_' + c;
  const n = Number(cache.get(chave) || 0);
  if (n >= MAX_TENTATIVAS_POR_MINUTO) return { ok: false, erro: 'Calma, detetive! Espere 1 minuto antes de tentar de novo. ⏳' };
  cache.put(chave, String(n + 1), 60);

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const h = historico_()[c];
    if (h && h.resolvidos[id]) return { ok: true, correta: true, jaResolvido: true };
    const correta = gab[id].respostas.indexOf(normalizar_(resposta)) >= 0;
    SpreadsheetApp.getActive().getSheetByName(ABAS.RESPOSTAS)
      .appendRow([new Date(), c, id, String(resposta || '').slice(0, 80), correta ? 'SIM' : 'NÃO']);
    if (correta) cache.remove('publico');
    return { ok: true, correta, pontosGanhos: correta ? gab[id].pontos : 0 };
  } finally {
    lock.releaseLock();
  }
}

// ======================== FERRAMENTAS DO PROFESSOR ========================
// Gabarito dos 10 desafios de js/content.js (várias respostas aceitas: separe com | )
const GABARITO_PADRAO = [
  ['d1', 'ENIGMA', 10],
  ['d2', 'NADA E O QUE PARECE', 10],
  ['d3', 'MATEMATICA', 15],
  ['d4', 'WEBSITE', 15],
  ['d5', '13 23 11 52 15', 15],
  ['d6', '11|ONZE', 20],
  ['d7', 'CODIGO SECRETO', 25],
  ['d8', '13 17|17 13|13 E 17|17 E 13|13 X 17|17 X 13', 25],
  ['d9', 'SEGURANCA', 25],
  ['d10', 'PARABENS', 30],
];

/** Rode UMA vez: cria as abas com cabeçalhos e o gabarito dos desafios. */
function configurarPlanilha() {
  const ss = SpreadsheetApp.getActive();
  const criar = (nome, cab, linhas) => {
    let sh = ss.getSheetByName(nome);
    if (sh) return;
    sh = ss.insertSheet(nome);
    sh.getRange(1, 1, 1, cab.length).setValues([cab]).setFontWeight('bold').setBackground('#FFC12E');
    sh.setFrozenRows(1);
    if (linhas && linhas.length) sh.getRange(2, 1, linhas.length, cab.length).setValues(linhas);
  };
  criar(ABAS.ALUNOS, ['codigo', 'nome', 'apelido', 'avatar'], [
    ['', 'Ana Luiza Souza', 'Ana L.', '🦊'],
    ['', 'Bruno Santos', 'Bruno S.', '🐼'],
  ]);
  criar(ABAS.GABARITO, ['id', 'resposta', 'pontos'], GABARITO_PADRAO);
  criar(ABAS.RESPOSTAS, ['data', 'codigo', 'desafio', 'resposta', 'correta']);
  criar(ABAS.CONVIVENCIA, ['data', 'aula', 'nota', 'blocos', 'comentario'], [
    [new Date(), 'Aula 1 · O que é criptografia', 5, '', 'Exemplo — pode apagar'],
  ]);
  gerarCodigos();
}

/** Substitui a aba Gabarito pelo gabarito padrão (use quando os desafios do site mudarem). */
function atualizarGabarito() {
  const sh = SpreadsheetApp.getActive().getSheetByName(ABAS.GABARITO);
  if (!sh) return configurarPlanilha();
  sh.getRange(2, 1, Math.max(sh.getLastRow(), 2), 3).clearContent();
  sh.getRange(2, 1, GABARITO_PADRAO.length, 3).setValues(GABARITO_PADRAO);
  limparCache();
}

/** Preenche um código secreto (6 caracteres) para cada aluno que ainda não tem. */
function gerarCodigos() {
  const sh = SpreadsheetApp.getActive().getSheetByName(ABAS.ALUNOS);
  const n = sh.getLastRow() - 1;
  if (n < 1) return;
  const faixa = sh.getRange(2, 1, n, 2);
  const v = faixa.getValues();
  const usados = new Set(v.map(r => normalizar_(r[0])).filter(String));
  const letras = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sem 0/O, 1/I/L para não confundir
  v.forEach(r => {
    if (String(r[0]).trim() || !String(r[1]).trim()) return;
    let c;
    do { c = Array.from({ length: 6 }, () => letras[Math.floor(Math.random() * letras.length)]).join(''); } while (usados.has(c));
    usados.add(c); r[0] = c;
  });
  sh.getRange(2, 1, n, 1).setValues(v.map(r => [r[0]]));
}

/** Menu na planilha para facilitar a vida do professor. */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('🔐 CriptoTurma')
    .addItem('Configurar planilha (1ª vez)', 'configurarPlanilha')
    .addItem('Gerar códigos para novos alunos', 'gerarCodigos')
    .addItem('Atualizar gabarito dos desafios', 'atualizarGabarito')
    .addItem('Atualizar site agora (limpar cache)', 'limparCache')
    .addToUi();
}
function limparCache() { CacheService.getScriptCache().remove('publico'); }
