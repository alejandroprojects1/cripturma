(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const store = {
    get(k) { try { return sessionStorage.getItem(k); } catch (_) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (_) {} },
    del(k) { try { sessionStorage.removeItem(k); } catch (_) {} },
  };

  const state = { pub: null, me: null, codigo: store.get('cripto_codigo'), view: 'painel' };
  const VIEWS = ['painel', 'aprender', 'desafios', 'ranking', 'turma'];
  const TOTAL_PONTOS = () => DESAFIOS.reduce((s, d) => s + d.pontos, 0);

  const HUMOR = {
    5: { txt: 'Incrível!', emoji: '🤩', cor: 'var(--green)' },
    4: { txt: 'Boa',       emoji: '😊', cor: 'var(--lime)' },
    3: { txt: 'Ok',        emoji: '😐', cor: 'var(--yellow)' },
    2: { txt: 'Difícil',   emoji: '😕', cor: 'var(--orange)' },
    1: { txt: 'Precisamos melhorar', emoji: '😣', cor: 'var(--coral)' },
  };

  // ================= DADOS =================
  async function carregarPublico() {
    try {
      const r = await Api.publico();
      if (r && r.ok) {
        state.pub = r;
        if (r.pontos) DESAFIOS.forEach(d => { if (r.pontos[d.id] != null) d.pontos = r.pontos[d.id]; });
      }
    } catch (e) { toast('Não consegui carregar os dados da turma 😢', 'erro'); }
  }

  async function carregarAluno() {
    if (!state.codigo) { state.me = null; return; }
    try {
      const r = await Api.aluno(state.codigo);
      if (r && r.ok) state.me = r;
      else { state.me = null; state.codigo = null; store.del('cripto_codigo'); }
    } catch (e) { toast('Erro ao carregar seu progresso.', 'erro'); }
  }

  function coletivo() {
    const pub = state.pub || { blocosDesafios: 0, convivencia: [] };
    const ganhos = pub.convivencia.reduce((s, c) => s + Math.max(0, c.blocos), 0);
    const perdas = pub.convivencia.reduce((s, c) => s + Math.max(0, -c.blocos), 0);
    const desafios = pub.blocosDesafios;
    // As perdas tiram primeiro blocos de convivência e depois blocos de desafios
    const roxoVisivel = Math.max(0, ganhos - perdas);
    const sobra = Math.max(0, perdas - ganhos);
    const verdeVisivel = Math.max(0, desafios - sobra);
    const total = verdeVisivel + roxoVisivel;
    const notas = pub.convivencia.map(c => c.nota);
    const ultima = notas.length ? notas[notas.length - 1] : null;
    const media = notas.length ? notas.reduce((a, b) => a + b, 0) / notas.length : null;
    return { desafios, ganhos, perdas, verdeVisivel, roxoVisivel, total, ultima, media,
      meta: CONFIG.META_BLOCOS, pct: Math.min(100, Math.round(total / CONFIG.META_BLOCOS * 100)) };
  }

  // ================= COMPONENTES =================
  function trofeu(pct) {
    const top = 18, h = 70;
    const y = top + h * (1 - pct / 100);
    return `
    <svg class="trofeu" viewBox="0 0 120 130" aria-hidden="true">
      <defs><clipPath id="copa"><path d="M26 18 H94 V44 C94 74 78 88 60 88 C42 88 26 74 26 44 Z"/></clipPath></defs>
      <path d="M28 28 H14 C9 28 7 31 7 36 C7 52 17 62 32 63" fill="none" stroke="#F6D9C2" stroke-width="8" stroke-linecap="round"/>
      <path d="M92 28 H106 C111 28 113 31 113 36 C113 52 103 62 88 63" fill="none" stroke="#F6D9C2" stroke-width="8" stroke-linecap="round"/>
      <path d="M26 18 H94 V44 C94 74 78 88 60 88 C42 88 26 74 26 44 Z" fill="#F6D9C2"/>
      <rect clip-path="url(#copa)" x="0" y="${y}" width="120" height="100" fill="var(--green)" class="liquido"/>
      <rect x="20" y="12" width="80" height="9" rx="4.5" fill="#EBC4A6"/>
      <rect x="53" y="86" width="14" height="18" fill="var(--green-d)"/>
      <path d="M36 104 H84 L90 120 H30 Z" fill="var(--green)"/>
      <ellipse cx="44" cy="40" rx="5" ry="10" fill="#fff" opacity=".35"/>
    </svg>`;
  }

  function bolhas() {
    const feitos = new Set(state.me ? state.me.resolvidos : []);
    const tamanhos = [36, 26, 32, 24, 34, 28, 24, 38, 30, 26];
    return `<div class="bolhas">${DESAFIOS.map((d, i) => `
      <span class="bolha ${feitos.has(d.id) ? 'on' : ''}" style="--s:${tamanhos[i % tamanhos.length]}px" title="${esc(d.titulo)}">${feitos.has(d.id) ? '✓' : ''}</span>`).join('')}</div>`;
  }

  function termometro(nota, grande) {
    const n = nota || 0;
    const h = HUMOR[n] || { txt: 'Sem aulas ainda', emoji: '🤔', cor: 'var(--muted)' };
    const alt = 120, fill = alt * (n / 5);
    return `
    <div class="termo ${grande ? 'grande' : ''}">
      <svg viewBox="0 0 60 180" class="termo-svg" aria-hidden="true">
        <rect x="18" y="8" width="24" height="134" rx="12" fill="#fff" stroke="var(--ink)" stroke-width="4"/>
        <rect x="24" y="${14 + (alt - fill)}" width="12" height="${fill + 8}" rx="6" fill="${h.cor}" class="mercurio"/>
        <circle cx="30" cy="150" r="20" fill="${h.cor}" stroke="var(--ink)" stroke-width="4"/>
        ${[1, 2, 3, 4].map(i => `<line x1="42" x2="50" y1="${14 + alt - alt * i / 5}" y2="${14 + alt - alt * i / 5}" stroke="var(--ink)" stroke-width="3" stroke-linecap="round"/>`).join('')}
        <circle cx="24" cy="144" r="5" fill="#fff" opacity=".5"/>
      </svg>
      <div class="termo-info">
        <div class="termo-emoji">${h.emoji}</div>
        <div class="termo-txt">${h.txt}</div>
        ${n ? `<div class="termo-nota">${n} de 5</div>` : ''}
      </div>
    </div>`;
  }

  function gradeBlocos(c, limite) {
    const blocos = [];
    for (let i = 0; i < c.verdeVisivel; i++) blocos.push('verde');
    for (let i = 0; i < c.roxoVisivel; i++) blocos.push('roxo');
    for (let i = 0; i < c.perdas; i++) blocos.push('perdido');
    const vazios = Math.max(0, c.meta - c.total);
    const mostrar = limite ? blocos.slice(0, limite) : blocos;
    return `<div class="blocos">${mostrar.map((t, i) => `<span class="bloco ${t}" style="--d:${Math.min(i, 80) * 12}ms"></span>`).join('')}${
      limite ? '' : Array.from({ length: Math.max(0, vazios - c.perdas) }, () => '<span class="bloco vazio"></span>').join('')}</div>`;
  }

  function avatar(a, tam) {
    return `<span class="avatar" style="${tam ? `--a:${tam}px` : ''}">${esc(a || '🙂')}</span>`;
  }

  // ================= VIEWS =================
  function viewPainel() {
    const c = coletivo();
    const pub = state.pub;
    const me = state.me;
    let html = `<div class="titulo-linha">
      <h1>${me ? `Olá, ${esc(me.aluno.nome)}! ${esc(me.aluno.avatar)}` : 'Painel da Turma'}</h1>
      <span class="chip">🎓 ${esc(CONFIG.NOME_TURMA)} · ${esc(CONFIG.TEMA)}</span>
      ${pub ? `<span class="chip avatares">${pub.ranking.slice(0, 5).map(r => `<i>${esc(r.avatar)}</i>`).join('')}${pub.ranking.length > 5 ? `<b>+${pub.ranking.length - 5}</b>` : ''}</span>` : ''}
    </div>`;

    if (me) {
      const total = DESAFIOS.length, feitos = me.resolvidos.length;
      const pctPts = Math.round(me.pontos / TOTAL_PONTOS() * 100);
      const precisao = me.tentativas ? Math.round(feitos / me.tentativas * 100) : 0;
      const proximo = DESAFIOS.find(d => !me.resolvidos.includes(d.id));
      html += `
      <div class="linha-topo">
        <div class="card branco duplo">
          <div class="metade">
            <div class="rotulo">Meus<br>Pontos</div>
            <div class="numero">${me.pontos}</div>
            ${trofeu(pctPts)}
            <div class="sub">de ${TOTAL_PONTOS()} pontos possíveis<br><b>${pctPts}%</b></div>
          </div>
          <div class="metade">
            <div class="rotulo">Desafios<br>Concluídos</div>
            <div class="numero">${feitos}<small>/${total}</small></div>
            ${bolhas()}
            <div class="sub">cada bolinha verde é um desafio vencido</div>
          </div>
        </div>
        <div class="cards-cor">
          <div class="card cor green"><span class="selo">🏅</span>
            <div class="numero">${me.posicao}º</div><div class="mini">lugar no ranking<br>de ${me.totalAlunos} alunos</div></div>
          <div class="card cor yellow largo"><span class="selo">🎯</span>
            <div class="numero">${total - feitos}</div><div class="mini">${total - feitos === 1 ? 'desafio restante' : 'desafios restantes'}</div>
            ${proximo ? `<button class="btn branco" data-abrir="${proximo.id}">Próximo: ${esc(proximo.titulo)} →</button>` : '<div class="mini forte">Você zerou tudo! 🎉</div>'}
          </div>
          <div class="card cor coral"><span class="selo">🧠</span>
            <div class="numero">${precisao}%</div><div class="mini">de acerto<br>${me.tentativas} tentativas</div></div>
        </div>
      </div>
      <p class="privado">🔒 Só você vê esta parte. Seus colegas veem apenas o ranking e o progresso da turma.</p>`;
    } else {
      html += `
      <div class="card login-card">
        <div class="login-arte">🗝️</div>
        <div>
          <h2>Entre com seu código secreto</h2>
          <p>Seu código mostra o <b>seu progresso individual</b> — só você vê. Não compartilhe com ninguém!</p>
          <form class="login-inline" data-login>
            <input name="codigo" placeholder="Ex.: K7P2XQ" autocomplete="off" maxlength="12" aria-label="Código secreto">
            <button class="btn verde">Entrar</button>
          </form>
          ${MODO_DEMO ? '<p class="mini">Modo demonstração: experimente o código <b>DEMO01</b>.</p>' : ''}
        </div>
      </div>`;
    }

    html += `<h2 class="secao">Nossa turma</h2>
    <div class="linha-turma">
      <div class="card branco clicavel" data-ir="turma">
        <div class="card-cab"><h3>🧱 Construção coletiva</h3><span class="chip">${c.total} / ${c.meta} blocos</span></div>
        <div class="barra"><span style="width:${c.pct}%"></span></div>
        ${gradeBlocos(c, 60)}
        <div class="legenda">
          <span><i class="bloco verde"></i> ${c.desafios} desafios</span>
          <span><i class="bloco roxo"></i> +${c.ganhos} convivência</span>
          <span><i class="bloco perdido"></i> −${c.perdas} perdidos</span>
        </div>
      </div>
      <div class="card branco clicavel centro" data-ir="turma">
        <h3>🌡️ Convivência</h3>
        ${termometro(c.ultima)}
        <div class="mini">última aula</div>
      </div>
      <div class="card branco clicavel" data-ir="ranking">
        <h3>🏆 Top 3</h3>
        ${pub ? pub.ranking.slice(0, 3).map((r, i) => `
          <div class="top-linha"><span class="medalha">${['🥇', '🥈', '🥉'][i]}</span>${avatar(r.avatar, 34)}<b>${esc(r.nome)}</b><span class="pts">${r.pontos} pts</span></div>`).join('') : '<p>Carregando…</p>'}
      </div>
    </div>`;
    return html;
  }

  function viewAprender() {
    return `
    <div class="titulo-linha"><h1>Aprender</h1><span class="chip">🔐 ${esc(CONFIG.TEMA)}</span></div>
    <div class="resumo">${CONTEUDO.resumo.map((r, i) => `
      <div class="card branco resumo-item"><span class="num n${i}">${i + 1}</span><h3>${r.titulo}</h3><p>${r.texto}</p></div>`).join('')}
    </div>

    <h2 class="secao">🧪 Laboratório de cifras</h2>
    <div class="card branco lab">
      <div class="lab-controles">
        <label>Cifra
          <select id="labCifra"><option value="cesar">César</option><option value="atbash">Atbash</option><option value="polibio">Quadrado de Políbio</option><option value="inverter">De trás pra frente</option></select></label>
        <label>Modo
          <select id="labModo"><option value="c">Cifrar 🔒</option><option value="d">Decifrar 🔓</option></select></label>
        <label class="lab-chave">Chave: <b id="labChaveTxt">3</b>
          <input type="range" id="labChave" min="1" max="25" value="3"></label>
      </div>
      <div class="lab-io">
        <textarea id="labIn" rows="2" placeholder="Digite uma mensagem…">OLA TURMA</textarea>
        <div class="lab-seta">➜</div>
        <div id="labOut" class="lab-out"></div>
      </div>
      <div id="labAlfa" class="alfabeto"></div>
    </div>

    <h2 class="secao">🌐 Criptografia moderna: RSA</h2>
    <div class="card branco rsa">
      <p class="rsa-intro">${CONTEUDO.rsa.intro}</p>
      <div class="rsa-passos">${CONTEUDO.rsa.passos.map((p, i) => `
        <div class="rsa-passo"><span class="rsa-emoji">${p.emoji}</span><span class="rsa-tit">${p.titulo}</span><p>${p.texto}</p></div>
        ${i < CONTEUDO.rsa.passos.length - 1 ? '<span class="rsa-seta">→</span>' : ''}`).join('')}
      </div>
      <p class="rsa-exemplo">💡 ${CONTEUDO.rsa.exemplo}</p>
    </div>

    <h2 class="secao">🃏 Cards de conhecimento <small>(toque para virar)</small></h2>
    <div class="flips">${CONTEUDO.cards.map(c => `
      <button class="flip ${c.cor}" aria-label="${esc(c.titulo)}">
        <span class="flip-in">
          <span class="face frente"><span class="flip-emoji">${c.emoji}</span><b>${c.titulo}</b><span>${c.frente}</span><em>virar ↻</em></span>
          <span class="face verso"><b>${c.emoji} ${c.titulo}</b><span>${c.verso}</span><span class="curio">💡 ${c.curiosidade}</span></span>
        </span>
      </button>`).join('')}
    </div>`;
  }

  function viewDesafios() {
    const feitos = new Set(state.me ? state.me.resolvidos : []);
    const cores = { 'Fácil': 'green', 'Médio': 'yellow', 'Difícil': 'coral', 'Lendário': 'purple' };
    return `
    <div class="titulo-linha"><h1>Desafios</h1>
      ${state.me ? `<span class="chip">✅ ${feitos.size} de ${DESAFIOS.length} concluídos</span>` : '<span class="chip">🔑 Entre com seu código para registrar seu progresso</span>'}
    </div>
    <div class="desafios">${DESAFIOS.map((d, i) => `
      <button class="desafio ${cores[d.nivel] || 'blue'} ${feitos.has(d.id) ? 'feito' : ''}" data-abrir="${d.id}">
        <span class="d-num">#${i + 1}</span>
        <span class="d-emoji">${d.emoji}</span>
        <b>${esc(d.titulo)}</b>
        <span class="d-meta"><span class="tag nivel">${d.nivel}</span><span class="tag">${d.pontos} pts</span></span>
        ${feitos.has(d.id) ? '<span class="d-ok">✔ Resolvido</span>' : '<span class="d-ir">Resolver →</span>'}
      </button>`).join('')}
    </div>`;
  }

  function viewRanking() {
    const pub = state.pub;
    if (!pub) return '<p>Carregando…</p>';
    const r = pub.ranking;
    const meuNome = state.me && state.me.aluno.nome;
    const meuPos = state.me && state.me.posicao;
    const max = Math.max(1, ...r.map(x => x.pontos));
    const podio = [r[1], r[0], r[2]];
    return `
    <div class="titulo-linha"><h1>Ranking</h1><span class="chip">🏆 ${r.length} detetives</span></div>
    <div class="podio">${podio.map((p, i) => p ? `
      <div class="degrau d${[2, 1, 3][i]}">
        ${[2, 1, 3][i] === 1 ? '<span class="coroa">👑</span>' : ''}
        ${avatar(p.avatar, [2, 1, 3][i] === 1 ? 76 : 60)}
        <b>${esc(p.nome)}</b><span>${p.pontos} pts</span>
        <div class="bloco-podio">${[2, 1, 3][i]}º</div>
      </div>` : '<div></div>').join('')}
    </div>
    <div class="card branco tabela">
      <div class="tab-cab"><span>#</span><span>Nome</span><span>Desafios</span><span>Pontos</span></div>
      ${r.map((x, i) => {
        const faixa = i < r.length / 3 ? 'green' : i < r.length * 2 / 3 ? 'yellow' : 'coral';
        const eu = meuPos === i + 1 && meuNome === x.nome;
        return `<div class="tab-linha ${faixa} ${eu ? 'eu' : ''}">
          <span class="pos">${i + 1}</span>
          <span class="nome">${avatar(x.avatar, 40)}<b>${esc(x.nome)}</b>${eu ? '<span class="tag eu-tag">você</span>' : ''}</span>
          <span><span class="bolinha">${x.desafios}</span></span>
          <span class="pts-bar"><span class="barra-pts"><span style="width:${x.pontos / max * 100}%"></span></span><b>${x.pontos}</b></span>
        </div>`;
      }).join('')}
    </div>`;
  }

  function viewTurma() {
    const c = coletivo();
    const conv = (state.pub && state.pub.convivencia) || [];
    return `
    <div class="titulo-linha"><h1>Progresso coletivo</h1><span class="chip">🎓 ${esc(CONFIG.NOME_TURMA)}</span></div>
    <div class="linha-coletivo">
      <div class="card branco">
        <div class="card-cab"><h3>🧱 Nossa construção</h3><span class="chip grande">${c.total} / ${c.meta} blocos · ${c.pct}%</span></div>
        <div class="barra grande"><span style="width:${c.pct}%"></span></div>
        ${gradeBlocos(c)}
        <div class="legenda">
          <span><i class="bloco verde"></i> Desafio resolvido (1 bloco cada)</span>
          <span><i class="bloco roxo"></i> Bônus de boa convivência</span>
          <span><i class="bloco perdido"></i> Blocos que sumiram por convivência ruim</span>
        </div>
      </div>
      <div class="card cor purple termo-card">
        <h3>🌡️ Termômetro de convivência</h3>
        ${termometro(c.ultima, true)}
        ${c.media ? `<div class="mini forte">Média da turma: ${c.media.toFixed(1)} / 5</div>` : ''}
        <div class="regras">
          <div>🤩 5 → +3 blocos</div><div>😊 4 → +2 blocos</div><div>😐 3 → nada muda</div>
          <div>😕 2 → −3 blocos</div><div>😣 1 → −5 blocos</div>
        </div>
      </div>
    </div>
    <h2 class="secao">📅 Diário das aulas</h2>
    <div class="timeline">${conv.slice().reverse().map(a => {
      const h = HUMOR[a.nota] || HUMOR[3];
      return `<div class="aula" style="--c:${h.cor}">
        <span class="aula-emoji">${h.emoji}</span>
        <div class="aula-txt"><b>${esc(a.aula)}</b><span class="mini">${esc(a.data)}${a.comentario ? ' · ' + esc(a.comentario) : ''}</span></div>
        <span class="aula-blocos ${a.blocos > 0 ? 'mais' : a.blocos < 0 ? 'menos' : ''}">${a.blocos > 0 ? '+' : ''}${a.blocos} 🧱</span>
      </div>`;
    }).join('') || '<p>Nenhuma aula registrada ainda.</p>'}</div>`;
  }

  // ================= RENDER =================
  function render() {
    const v = state.view;
    const fn = { painel: viewPainel, aprender: viewAprender, desafios: viewDesafios, ranking: viewRanking, turma: viewTurma }[v];
    $('#app').innerHTML = `<section class="view">${fn()}</section>`;
    $$('[data-view]').forEach(b => b.classList.toggle('ativo', b.dataset.view === v));
    renderUser();
    if (v === 'aprender') ligarLab();
  }

  function renderUser() {
    const me = state.me;
    $('#userArea').innerHTML = me
      ? `<span class="user-chip">${avatar(me.aluno.avatar, 34)}<b>${esc(me.aluno.nome)}</b><span class="pts-mini">${me.pontos} pts</span></span>
         <button class="btn mini-btn" data-sair title="Sair">Sair</button>`
      : `<button class="btn verde" data-entrar>🔑 Entrar</button>`;
  }

  // ================= LABORATÓRIO =================
  const ALFA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const GRADE = 'ABCDEFGHIJKLMNOPQRSTUVXYZ'; // V e W dividem a casa 52
  function polibio(txt, modo) {
    const t = txt.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
    if (modo === 'c') {
      return t.split(/\s+/).filter(Boolean).map(p => [...p].filter(ch => ALFA.includes(ch)).map(ch => {
        const i = GRADE.indexOf(ch === 'W' ? 'V' : ch);
        return `${Math.floor(i / 5) + 1}${i % 5 + 1}`;
      }).join(' ')).join(' / ');
    }
    return t.split('/').map(p => (p.match(/[1-5]{2}/g) || []).map(n => {
      const l = GRADE[(n[0] - 1) * 5 + (n[1] - 1)];
      return l === 'V' ? '(V/W)' : l;
    }).join('')).join(' ');
  }
  function cifrar(txt, tipo, chave, modo) {
    const t = txt.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
    if (tipo === 'inverter') return [...t].reverse().join('');
    return [...t].map(ch => {
      const i = ALFA.indexOf(ch);
      if (i < 0) return ch;
      if (tipo === 'atbash') return ALFA[25 - i];
      const k = modo === 'c' ? chave : 26 - chave;
      return ALFA[(i + k) % 26];
    }).join('');
  }
  function ligarLab() {
    const upd = () => {
      const tipo = $('#labCifra').value, modo = $('#labModo').value, chave = +$('#labChave').value;
      $('#labChaveTxt').textContent = chave;
      $('.lab-chave').style.display = tipo === 'cesar' ? '' : 'none';
      $('#labModo').parentElement.style.display = tipo === 'cesar' || tipo === 'polibio' ? '' : 'none';
      $('#labOut').textContent = (tipo === 'polibio' ? polibio($('#labIn').value, modo) : cifrar($('#labIn').value, tipo, chave, modo)) || '…';
      if (tipo === 'polibio') {
        $('#labAlfa').innerHTML = `<div class="grade"><span></span>${[1, 2, 3, 4, 5].map(n => `<span class="g-cab">${n}</span>`).join('')}${
          [0, 1, 2, 3, 4].map(r => `<span class="g-cab">${r + 1}</span>${[0, 1, 2, 3, 4].map(c => {
            const l = GRADE[r * 5 + c];
            return `<span class="g-cel">${l === 'V' ? 'V/W' : l}</span>`;
          }).join('')}`).join('')}</div>
          <p class="mini">Linha primeiro, coluna depois: <b>H = 23</b>. Para decifrar, digite os números (ex.: 23 15 31 31 35). Use / para separar palavras.</p>`;
        return;
      }
      const cima = ALFA.split('');
      const baixo = cima.map(l => cifrar(l, tipo === 'inverter' ? 'nada' : tipo, chave, 'c'));
      $('#labAlfa').innerHTML = tipo === 'inverter'
        ? '<p class="mini">Nesta cifra as letras não mudam — só a ordem fica ao contrário!</p>'
        : cima.map((l, i) => `<span class="par"><b>${l}</b><i>↓</i><b class="cif">${baixo[i]}</b></span>`).join('');
    };
    ['#labCifra', '#labModo', '#labChave', '#labIn'].forEach(s => $(s).addEventListener('input', upd));
    upd();
  }

  // ================= DESAFIO (modal) =================
  function abrirDesafio(id) {
    const d = DESAFIOS.find(x => x.id === id);
    if (!d) return;
    const feito = state.me && state.me.resolvidos.includes(d.id);
    const dlg = $('#dlgDesafio');
    $('#dlgDesafioCorpo').innerHTML = `
      <div class="dlg-topo"><span class="d-emoji grande">${d.emoji}</span>
        <div><b class="dlg-titulo">${esc(d.titulo)}</b><div class="d-meta"><span class="tag">${d.nivel}</span><span class="tag">⭐ ${d.pontos} pts</span></div></div></div>
      <p>${d.enunciado}</p>
      ${d.mensagem ? `<div class="mensagem">${esc(d.mensagem)}</div>` : ''}
      ${feito ? '<div class="feedback ok">✔ Você já resolveu este desafio! Mandou bem.</div>' : `
      <form data-responder="${d.id}">
        ${d.opcoes ? `<div class="opcoes">${d.opcoes.map(o => `
          <label class="opcao"><input type="radio" name="resposta" value="${esc(o.charAt(0))}" required><span>${esc(o)}</span></label>`).join('')}</div>`
        : `<input name="resposta" class="resposta" placeholder="Sua resposta…" autocomplete="off" required maxlength="60">`}
        <details class="dica"><summary>💡 Ver dica</summary>${esc(d.dica)}</details>
        <div class="feedback" id="feedback" hidden></div>
        <button class="btn verde largo">${state.me ? 'Enviar resposta' : '🔑 Entrar para responder'}</button>
      </form>`}`;
    dlg.showModal();
    const inp = dlg.querySelector('.resposta');
    if (inp) inp.focus();
  }

  async function responder(form) {
    if (!state.me) { $('#dlgDesafio').close(); abrirLogin(); return; }
    const id = form.dataset.responder;
    const resposta = new FormData(form).get('resposta');
    const btn = form.querySelector('button');
    const fb = form.querySelector('#feedback');
    btn.disabled = true; btn.textContent = 'Conferindo…';
    try {
      const r = await Api.responder(state.codigo, id, resposta);
      fb.hidden = false;
      if (!r.ok) { fb.className = 'feedback erro'; fb.textContent = r.erro || 'Algo deu errado.'; }
      else if (r.correta) {
        fb.className = 'feedback ok';
        fb.textContent = r.jaResolvido ? 'Você já tinha resolvido! ✔' : `🎉 Correto! +${r.pontosGanhos} pontos e +1 bloco para a turma!`;
        confete();
        await Promise.all([carregarAluno(), carregarPublico()]);
        setTimeout(() => { $('#dlgDesafio').close(); render(); }, 1400);
        return;
      } else {
        fb.className = 'feedback erro';
        fb.textContent = '❌ Ainda não… Tente de novo! (Que tal ver a dica?)';
        form.classList.remove('tremer'); void form.offsetWidth; form.classList.add('tremer');
      }
    } catch (e) {
      fb.hidden = false; fb.className = 'feedback erro'; fb.textContent = 'Sem conexão com o servidor.';
    }
    btn.disabled = false; btn.textContent = 'Enviar resposta';
  }

  // ================= LOGIN =================
  function abrirLogin() {
    $('#dlgLogin').showModal();
    $('#dlgLogin input').value = '';
    $('#loginErro').hidden = true;
    $('#dlgLogin input').focus();
  }

  async function entrar(codigo, erroEl) {
    codigo = normalizar(codigo);
    if (!codigo) return false;
    const r = await Api.aluno(codigo).catch(() => ({ ok: false, erro: 'Sem conexão com o servidor.' }));
    if (r.ok) {
      state.codigo = codigo; state.me = r; store.set('cripto_codigo', codigo);
      toast(`Bem-vindo(a), ${r.aluno.nome}! ${r.aluno.avatar}`);
      render();
      return true;
    }
    if (erroEl) { erroEl.hidden = false; erroEl.textContent = r.erro || 'Código não encontrado.'; }
    else toast(r.erro || 'Código não encontrado.', 'erro');
    return false;
  }

  // ================= EFEITOS =================
  function toast(msg, tipo) {
    const t = $('#toast');
    t.textContent = msg; t.className = 'toast show ' + (tipo || '');
    clearTimeout(t._t); t._t = setTimeout(() => t.className = 'toast', 2800);
  }

  function confete() {
    const cores = ['#7ED321', '#FFC12E', '#FF7A59', '#3FA9F5', '#9B6BFF'];
    for (let i = 0; i < 60; i++) {
      const s = document.createElement('i');
      s.className = 'confete';
      s.style.left = Math.random() * 100 + 'vw';
      s.style.background = cores[i % cores.length];
      s.style.animationDelay = Math.random() * 0.4 + 's';
      s.style.setProperty('--x', (Math.random() * 200 - 100) + 'px');
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 2200);
    }
  }

  // ================= EVENTOS =================
  function irPara(v) {
    if (!VIEWS.includes(v)) v = 'painel';
    state.view = v;
    if (location.hash.slice(1) !== v) history.replaceState(null, '', '#' + v);
    render();
    window.scrollTo({ top: 0 });
  }

  document.addEventListener('click', e => {
    const t = e.target.closest('[data-view],[data-ir],[data-abrir],[data-entrar],[data-sair],.flip,[data-fechar]');
    if (!t) return;
    if (t.dataset.view) irPara(t.dataset.view);
    else if (t.dataset.ir) irPara(t.dataset.ir);
    else if (t.dataset.abrir) abrirDesafio(t.dataset.abrir);
    else if (t.hasAttribute('data-entrar')) abrirLogin();
    else if (t.hasAttribute('data-sair')) {
      state.me = null; state.codigo = null; store.del('cripto_codigo');
      toast('Você saiu. Até a próxima! 👋'); render();
    }
    else if (t.hasAttribute('data-fechar')) t.closest('dialog').close();
    else if (t.classList.contains('flip')) t.classList.toggle('virado');
  });

  document.addEventListener('submit', async e => {
    const f = e.target;
    if (f.hasAttribute('data-login')) {
      e.preventDefault();
      const btn = f.querySelector('button'); btn.disabled = true;
      const ok = await entrar(new FormData(f).get('codigo'), f.id === 'formLogin' ? $('#loginErro') : null);
      btn.disabled = false;
      if (ok && f.closest('dialog')) f.closest('dialog').close();
    } else if (f.dataset.responder) {
      e.preventDefault(); responder(f);
    }
  });

  window.addEventListener('hashchange', () => irPara(location.hash.slice(1)));

  // ================= INÍCIO =================
  (async function iniciar() {
    $('#modoDemo').hidden = !MODO_DEMO;
    state.view = VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'painel';
    render();
    await Promise.all([carregarPublico(), carregarAluno()]);
    render();
    setInterval(async () => { await carregarPublico(); if (state.view !== 'aprender' && !$('dialog[open]')) render(); }, 60000);
  })();
})();
