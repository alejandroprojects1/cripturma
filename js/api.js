// 🔌 Comunicação com o "banco de dados" (Google Apps Script + Planilha)
(function () {
  const BLOCOS_POR_NOTA = { 5: 3, 4: 2, 3: 0, 2: -3, 1: -5 };

  function normalizar(s) {
    return String(s == null ? '' : s)
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .toUpperCase().replace(/[^A-Z0-9]/g, '');
  }

  // Hash simples (cyrb53) — usado só no modo demonstração
  function hash(str) {
    let a = 0xdeadbeef, b = 0x41c6ce57;
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677);
    }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
    b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
  }

  // ---------- MODO REAL ----------
  const real = {
    async get(params) {
      const url = CONFIG.API_URL + '?' + new URLSearchParams(params).toString();
      const r = await fetch(url);
      return r.json();
    },
    async post(body) {
      // Sem cabeçalho Content-Type → o navegador manda "text/plain" e evita bloqueio de CORS
      const r = await fetch(CONFIG.API_URL, { method: 'POST', body: JSON.stringify(body) });
      return r.json();
    },
    publico() { return this.get({ action: 'public', t: Date.now() }); },
    aluno(codigo) { return this.post({ action: 'aluno', codigo }); },
    responder(codigo, desafio, resposta) { return this.post({ action: 'responder', codigo, desafio, resposta }); },
  };

  // ---------- MODO DEMONSTRAÇÃO ----------
  const demo = {
    extra() {
      try { return JSON.parse(localStorage.getItem('cripto_demo') || '{}'); } catch (_) { return {}; }
    },
    salvar(x) { try { localStorage.setItem('cripto_demo', JSON.stringify(x)); } catch (_) {} },
    pontosDe(id) { const d = DESAFIOS.find(x => x.id === id); return d ? d.pontos : 0; },
    alunos() {
      const extra = this.extra();
      return DEMO.alunos.map(a => {
        const e = extra[a.codigo] || { resolvidos: [], erros: 0 };
        const resolvidos = [...new Set([...a.resolvidos, ...e.resolvidos])];
        return { ...a, resolvidos, erros: a.erros + e.erros,
          pontos: resolvidos.reduce((s, id) => s + this.pontosDe(id), 0) };
      });
    },
    ranking() {
      return this.alunos().sort((x, y) => y.pontos - x.pontos || y.resolvidos.length - x.resolvidos.length);
    },
    async publico() {
      await espera(250);
      const lista = this.ranking();
      return {
        ok: true,
        ranking: lista.map(a => ({ nome: a.nome, avatar: a.avatar, pontos: a.pontos, desafios: a.resolvidos.length })),
        blocosDesafios: lista.reduce((s, a) => s + a.resolvidos.length, 0),
        convivencia: DEMO.convivencia.map(c => ({ ...c, blocos: BLOCOS_POR_NOTA[c.nota] || 0 })),
      };
    },
    async aluno(codigo) {
      await espera(250);
      const c = normalizar(codigo);
      const lista = this.ranking();
      const i = lista.findIndex(a => a.codigo === c);
      if (i < 0) return { ok: false, erro: 'Código não encontrado. Confira com o(a) professor(a)!' };
      const a = lista[i];
      return { ok: true, aluno: { nome: a.nome, avatar: a.avatar }, resolvidos: a.resolvidos,
        tentativas: a.resolvidos.length + a.erros, pontos: a.pontos, posicao: i + 1, totalAlunos: lista.length };
    },
    async responder(codigo, desafio, resposta) {
      await espera(400);
      const c = normalizar(codigo);
      const extra = this.extra();
      const a = this.alunos().find(x => x.codigo === c);
      if (!a) return { ok: false, erro: 'Código inválido.' };
      if (a.resolvidos.includes(desafio)) return { ok: true, correta: true, jaResolvido: true };
      const correta = (DEMO.hashes[desafio] || []).includes(hash(normalizar(resposta)));
      const e = extra[c] || { resolvidos: [], erros: 0 };
      if (correta) e.resolvidos.push(desafio); else e.erros++;
      extra[c] = e; this.salvar(extra);
      return { ok: true, correta, pontosGanhos: correta ? this.pontosDe(desafio) : 0 };
    },
  };

  function espera(ms) { return new Promise(r => setTimeout(r, ms)); }

  window.MODO_DEMO = !CONFIG.API_URL;
  window.Api = window.MODO_DEMO ? demo : real;
  window.normalizar = normalizar;
})();
