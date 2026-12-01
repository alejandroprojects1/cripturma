// Comunicação com o "banco de dados" (Google Apps Script + Planilha).
// Sem API_URL configurada, usa o modo demonstração (dados no navegador).
(function () {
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

  const espera = ms => new Promise(r => setTimeout(r, ms));

  // ---------- MODO REAL ----------
  const real = {
    async post(body) {
      // Sem Content-Type → o navegador envia "text/plain" e evita bloqueio de CORS
      const r = await fetch(CONFIG.API_URL, { method: 'POST', body: JSON.stringify(body) });
      return r.json();
    },
    aluno(codigo) { return this.post({ action: 'aluno', codigo }); },
    responder(codigo, desafio, resposta) { return this.post({ action: 'responder', codigo, desafio, resposta }); },
  };

  // ---------- MODO DEMONSTRAÇÃO ----------
  const demo = {
    ler() { try { return JSON.parse(localStorage.getItem('criptomundo_demo') || '{}'); } catch (_) { return {}; } },
    salvar(x) { try { localStorage.setItem('criptomundo_demo', JSON.stringify(x)); } catch (_) {} },
    estado(c) {
      const t = this.ler();
      return t[c] || { resolvidos: [], resultados: {}, pontos: 0 };
    },
    async aluno(codigo) {
      await espera(200);
      const c = normalizar(codigo);
      const a = DEMO.alunos.find(x => x.codigo === c);
      if (!a) return { ok: false, erro: 'Código não encontrado. Confira com o(a) professor(a).' };
      const e = this.estado(c);
      return { ok: true, aluno: { nome: a.nome }, ...e };
    },
    async responder(codigo, desafio, resposta) {
      await espera(450);
      const c = normalizar(codigo);
      if (!DEMO.alunos.some(x => x.codigo === c)) return { ok: false, erro: 'Código inválido.' };
      const todos = this.ler();
      const e = todos[c] || { resolvidos: [], resultados: {}, pontos: 0 };

      // Verdadeiro ou falso: só a primeira tentativa vale
      if (DEMO.vf[desafio]) {
        if (e.resultados[desafio]) return { ok: true, jaFeito: true, ...e.resultados[desafio] };
        const g = DEMO.vf[desafio];
        const r = String(resposta || '').toUpperCase();
        const acertos = [...g].filter((x, i) => r[i] === x).length;
        const d = DESAFIOS.find(x => x.id === desafio);
        const pontos = acertos * (d ? d.pontosPorAcerto : 1);
        e.resultados[desafio] = { resposta: r, gabarito: g, acertos, total: g.length, pontos };
        e.resolvidos.push(desafio); e.pontos += pontos;
        todos[c] = e; this.salvar(todos);
        return { ok: true, ...e.resultados[desafio] };
      }

      // Resposta de texto
      if (e.resolvidos.includes(desafio)) return { ok: true, correta: true, jaResolvido: true };
      const correta = (DEMO.hashes[desafio] || []).includes(hash(normalizar(resposta)));
      let pontos = 0;
      if (correta) {
        const etapa = DESAFIOS.flatMap(d => d.etapas || []).find(x => x.id === desafio);
        pontos = etapa ? etapa.pontos : 0;
        e.resolvidos.push(desafio); e.pontos += pontos;
        todos[c] = e; this.salvar(todos);
      }
      return { ok: true, correta, pontosGanhos: pontos };
    },
  };

  window.MODO_DEMO = !CONFIG.API_URL;
  window.Api = window.MODO_DEMO ? demo : real;
  window.normalizar = normalizar;
})();
