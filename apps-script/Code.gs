/**
 * CriptoMundo — "servidor" da plataforma (Google Apps Script ligado à planilha).
 *
 * A planilha continua PRIVADA. O site só recebe:
 *  - para quem digitar um código válido: o progresso daquele aluno;
 *  - para todos: ranking (apelido + pontos) e progresso coletivo (usados em versões futuras).
 * As respostas ficam na aba Gabarito e são conferidas aqui no servidor.
 *
 * Abas:
 *   Alunos      → codigo | nome | apelido
 *   Gabarito    → id | resposta | pontos | tipo
 *                 tipo vazio = resposta de texto (várias aceitas, separadas por | )
 *                 tipo "vf"  = verdadeiro ou falso (ex.: VFVF…; "pontos" vale por acerto; só a 1ª tentativa conta)
 *   Respostas   → data | codigo | desafio | resposta | correta   (preenchida automaticamente)
 *   Convivencia → data | aula | nota | blocos | comentario       (para o termômetro, em versões futuras)
 */

const ABAS = { ALUNOS: 'Alunos', GABARITO: 'Gabarito', RESPOSTAS: 'Respostas', CONVIVENCIA: 'Convivencia' };
const BLOCOS_POR_NOTA = { 5: 3, 4: 2, 3: 0, 2: -3, 1: -5 };
const MAX_TENTATIVAS_POR_MINUTO = 8;        // por aluno, para evitar "chute em massa"
const MAX_CODIGOS_ERRADOS_POR_MINUTO = 30;  // no total, para dificultar adivinhar códigos

// Gabarito dos desafios de js/content.js
const GABARITO_PADRAO = [
  ['deslizando', 'VFVFVFVFVVFV', 2, 'vf'],
  ['cesar-1', 'SEGREDO', 10, ''],
  ['cesar-2', 'YVTH', 10, ''],
  ['cesar-3', 'ALFABETO', 15, ''],
  ['cesar-4', 'QUEM TEM A CHAVE ABRE A PORTA', 20, ''],
  ['polibio-1', 'MATEMATICA', 10, ''],
  ['polibio-2', '22 43 15 13 24 11', 10, ''],
  ['polibio-3', 'WEBSITE', 15, ''],
  ['polibio-4', 'VIVA A GRECIA', 20, ''],
];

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
  const cab = v.shift().map(h => String(h).normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase());
  return v.filter(r => r.some(c => c !== '')).map(r => {
    const o = {}; cab.forEach((h, i) => o[h] = r[i]); return o;
  });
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
    const tipo = String(r.tipo || '').trim().toLowerCase();
    g[id] = {
      tipo,
      respostas: tipo === 'vf' ? [normalizar_(r.resposta)] : String(r.resposta).split('|').map(normalizar_).filter(String),
      pontos: Number(r.pontos) || 0,
    };
  });
  return g;
}

function alunos_() {
  const m = {};
  linhas_(ABAS.ALUNOS).forEach(r => {
    const c = normalizar_(r.codigo);
    if (!c) return;
    const publico = String(r.apelido || '').trim() || String(r.nome || '').trim().split(' ')[0];
    m[c] = { codigo: c, nome: publico };
  });
  return m;
}

/** Corrige uma resposta de verdadeiro ou falso. */
function corrigirVF_(resposta, gab) {
  const r = normalizar_(resposta), g = gab.respostas[0];
  let acertos = 0;
  for (let i = 0; i < g.length; i++) if (r[i] === g[i]) acertos++;
  return { resposta: r, gabarito: g, acertos, total: g.length, pontos: acertos * gab.pontos };
}

/** Lê a aba Respostas e monta o progresso de cada aluno. */
function progresso_() {
  const gab = gabarito_();
  const out = {};
  linhas_(ABAS.RESPOSTAS).forEach(r => {
    const c = normalizar_(r.codigo), id = String(r.desafio).trim();
    if (!gab[id]) return;
    const p = out[c] || (out[c] = { resolvidos: [], resultados: {}, pontos: 0, ultimo: 0 });
    const t = new Date(r.data).getTime() || 0;
    if (gab[id].tipo === 'vf') {
      if (p.resultados[id]) return;               // só a primeira tentativa conta
      const res = corrigirVF_(r.resposta, gab[id]);
      p.resultados[id] = res; p.resolvidos.push(id); p.pontos += res.pontos; p.ultimo = Math.max(p.ultimo, t);
    } else if (normalizar_(r.correta) === 'SIM' && p.resolvidos.indexOf(id) < 0) {
      p.resolvidos.push(id); p.pontos += gab[id].pontos; p.ultimo = Math.max(p.ultimo, t);
    }
  });
  return out;
}

function rankingInterno_() {
  const alunos = alunos_(), prog = progresso_();
  return Object.keys(alunos).map(c => {
    const p = prog[c] || { resolvidos: [], resultados: {}, pontos: 0, ultimo: 0 };
    return { codigo: c, nome: alunos[c].nome, ...p };
  }).sort((a, b) => b.pontos - a.pontos || a.ultimo - b.ultimo);
}

// ======================== AÇÕES ========================
function aluno_(codigo) {
  const c = normalizar_(codigo);
  const cache = CacheService.getScriptCache();
  const falhas = Number(cache.get('falhas') || 0);
  if (falhas > MAX_CODIGOS_ERRADOS_POR_MINUTO) return { ok: false, erro: 'Muitas tentativas. Espere 1 minuto.' };

  const ranking = rankingInterno_();
  const i = ranking.findIndex(a => a.codigo === c);
  if (!c || i < 0) {
    cache.put('falhas', String(falhas + 1), 60);
    return { ok: false, erro: 'Código não encontrado. Confira com o(a) professor(a).' };
  }
  const a = ranking[i];
  return {
    ok: true, aluno: { nome: a.nome },
    resolvidos: a.resolvidos, resultados: a.resultados, pontos: a.pontos,
    posicao: i + 1, totalAlunos: ranking.length,
  };
}

function responder_(codigo, desafio, resposta) {
  const c = normalizar_(codigo);
  const id = String(desafio || '').trim();
  if (!alunos_()[c]) return { ok: false, erro: 'Código inválido.' };
  const gab = gabarito_();
  if (!gab[id]) return { ok: false, erro: 'Desafio não encontrado.' };

  const cache = CacheService.getScriptCache();
  const chave = 'tent_' + c;
  const n = Number(cache.get(chave) || 0);
  if (n >= MAX_TENTATIVAS_POR_MINUTO) return { ok: false, erro: 'Muitas tentativas seguidas. Espere 1 minuto.' };
  cache.put(chave, String(n + 1), 60);

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const p = progresso_()[c] || { resolvidos: [], resultados: {} };
    const aba = SpreadsheetApp.getActive().getSheetByName(ABAS.RESPOSTAS);

    if (gab[id].tipo === 'vf') {
      if (p.resultados[id]) return { ok: true, jaFeito: true, ...p.resultados[id] };
      const res = corrigirVF_(resposta, gab[id]);
      aba.appendRow([new Date(), c, id, res.resposta, res.acertos + '/' + res.total]);
      cache.remove('publico');
      return { ok: true, ...res };
    }

    if (p.resolvidos.indexOf(id) >= 0) return { ok: true, correta: true, jaResolvido: true };
    const correta = gab[id].respostas.indexOf(normalizar_(resposta)) >= 0;
    aba.appendRow([new Date(), c, id, String(resposta || '').slice(0, 80), correta ? 'SIM' : 'NÃO']);
    if (correta) cache.remove('publico');
    return { ok: true, correta, pontosGanhos: correta ? gab[id].pontos : 0 };
  } finally {
    lock.releaseLock();
  }
}

/** Dados públicos (ranking e convivência) — reservado para as próximas telas. */
function publico_() {
  const cache = CacheService.getScriptCache();
  const guardado = cache.get('publico');
  if (guardado) return JSON.parse(guardado);
  const ranking = rankingInterno_();
  const fuso = Session.getScriptTimeZone();
  const convivencia = linhas_(ABAS.CONVIVENCIA)
    .filter(r => Number(r.nota) >= 1 && Number(r.nota) <= 5)
    .map(r => {
      const nota = Math.round(Number(r.nota));
      const blocos = r.blocos === '' || r.blocos == null ? BLOCOS_POR_NOTA[nota] : Number(r.blocos);
      const data = r.data instanceof Date ? Utilities.formatDate(r.data, fuso, 'dd/MM') : String(r.data);
      return { data, aula: String(r.aula || ''), nota, blocos: blocos || 0, comentario: String(r.comentario || '') };
    });
  const r = {
    ok: true,
    ranking: ranking.map(a => ({ nome: a.nome, pontos: a.pontos, desafios: a.resolvidos.length })),
    blocosDesafios: ranking.reduce((s, a) => s + a.resolvidos.length, 0),
    convivencia,
  };
  cache.put('publico', JSON.stringify(r), 30);
  return r;
}

// ======================== FERRAMENTAS DO PROFESSOR ========================
/** Rode UMA vez: cria as abas com cabeçalhos e o gabarito. */
function configurarPlanilha() {
  const ss = SpreadsheetApp.getActive();
  const criar = (nome, cab, linhas) => {
    let sh = ss.getSheetByName(nome);
    if (sh) return;
    sh = ss.insertSheet(nome);
    sh.getRange(1, 1, 1, cab.length).setValues([cab]).setFontWeight('bold');
    sh.setFrozenRows(1);
    if (linhas && linhas.length) sh.getRange(2, 1, linhas.length, cab.length).setValues(linhas);
  };
  criar(ABAS.ALUNOS, ['codigo', 'nome', 'apelido'], [
    ['', 'Ana Luiza Souza', 'Ana L.'],
    ['', 'Bruno Santos', 'Bruno S.'],
  ]);
  criar(ABAS.GABARITO, ['id', 'resposta', 'pontos', 'tipo'], GABARITO_PADRAO);
  criar(ABAS.RESPOSTAS, ['data', 'codigo', 'desafio', 'resposta', 'correta']);
  criar(ABAS.CONVIVENCIA, ['data', 'aula', 'nota', 'blocos', 'comentario']);
  gerarCodigos();
}

/** Substitui a aba Gabarito pelo gabarito padrão (use quando os desafios do site mudarem). */
function atualizarGabarito() {
  const sh = SpreadsheetApp.getActive().getSheetByName(ABAS.GABARITO);
  if (!sh) return configurarPlanilha();
  sh.clearContents();
  sh.getRange(1, 1, 1, 4).setValues([['id', 'resposta', 'pontos', 'tipo']]).setFontWeight('bold');
  sh.getRange(2, 1, GABARITO_PADRAO.length, 4).setValues(GABARITO_PADRAO);
  limparCache();
}

/** Preenche um código (6 caracteres) para cada aluno que ainda não tem. */
function gerarCodigos() {
  const sh = SpreadsheetApp.getActive().getSheetByName(ABAS.ALUNOS);
  const n = sh.getLastRow() - 1;
  if (n < 1) return;
  const v = sh.getRange(2, 1, n, 2).getValues();
  const usados = new Set(v.map(r => normalizar_(r[0])).filter(String));
  const letras = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sem 0/O, 1/I/L
  v.forEach(r => {
    if (String(r[0]).trim() || !String(r[1]).trim()) return;
    let c;
    do { c = Array.from({ length: 6 }, () => letras[Math.floor(Math.random() * letras.length)]).join(''); } while (usados.has(c));
    usados.add(c); r[0] = c;
  });
  sh.getRange(2, 1, n, 1).setValues(v.map(r => [r[0]]));
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu('CriptoMundo')
    .addItem('Configurar planilha (1ª vez)', 'configurarPlanilha')
    .addItem('Gerar códigos para novos alunos', 'gerarCodigos')
    .addItem('Atualizar gabarito dos desafios', 'atualizarGabarito')
    .addItem('Limpar cache', 'limparCache')
    .addToUi();
}
function limparCache() { CacheService.getScriptCache().remove('publico'); }
