(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ALFA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const mod = (n, m) => ((n % m) + m) % m;

  const store = {
    get(k) { try { return sessionStorage.getItem(k); } catch (_) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (_) {} },
    del(k) { try { sessionStorage.removeItem(k); } catch (_) {} },
  };

  const state = {
    codigo: store.get('cripto_codigo'),
    me: null,
    carregando: true,
    ds: null,                 // estado do Deslizando
    cs: { rot: 0 },           // disco de César
    sel: {},                  // etapa selecionada em cada desafio
    rasc: [],                 // rascunho do Quadrado de Políbio
  };

  const desafio = id => DESAFIOS.find(d => d.id === id);
  const JOGOS = {
    relampago: { nome: 'Relâmpago de César', tag: 'Arcade · César', cor: 'coral', icone: 'zap', modulo: () => window.JogoCesar,
      descricao: 'Decifre, cifre e descubra chaves contra o relógio. Combos multiplicam os pontos e cada nível fica mais rápido.' },
    mensageiro: { nome: 'Mensageiro das Tochas', tag: 'Corrida · Políbio', cor: 'blue', icone: 'flame', modulo: () => window.JogoPolibio,
      descricao: 'Corra, pule obstáculos e recolha tochas. Em cada torre de sinais, resolva uma pergunta do Quadrado de Políbio.' },
  };
  const mundo = id => MUNDOS.find(m => m.id === id);
  const desafiosDo = m => DESAFIOS.filter(d => d.mundo === m.id);
  const corDe = d => (mundo(d.mundo) || d).cor;
  const resolvidos = () => new Set(state.me ? state.me.resolvidos : []);

  // ================= DADOS =================
  async function carregarAluno() {
    if (!state.codigo) { state.me = null; return; }
    try {
      const r = await Api.aluno(state.codigo);
      if (r && r.ok) state.me = r;
      else { state.me = null; state.codigo = null; store.del('cripto_codigo'); }
    } catch (e) { toast('Não foi possível carregar seu progresso.', 'erro'); }
  }

  // ================= ROTEAMENTO =================
  function rota() {
    const h = location.hash.replace(/^#\/?/, '');
    const [a, b] = h.split('/');
    if (a === 'desafio' && desafio(b)) return { pagina: 'desafio', id: b };
    if (a === 'mundo' && mundo(b)) return { pagina: 'mundo', mundo: b };
    if (a === 'jogos') return { pagina: 'jogos' };
    if (a === 'jogo' && JOGOS[b]) return { pagina: 'jogo', jogo: b };
    return { pagina: 'mundos' };
  }

  function render() {
    const r = rota();
    renderUser();
    document.querySelectorAll('[data-nav]').forEach(a => a.classList.toggle('ativo',
      a.dataset.nav === (r.pagina === 'jogos' || r.pagina === 'jogo' ? 'jogos' : 'mundos')));
    const main = $('#app');
    // O jogo não é redesenhado enquanto está aberto (para não interromper a partida)
    if (r.pagina === 'jogo' && state.jogoAberto === r.jogo) return;
    if (state.jogoAberto) { JOGOS[state.jogoAberto].modulo().desmontar(); state.jogoAberto = null; }
    if (r.pagina === 'jogos') { main.innerHTML = viewJogos(); return; }
    if (r.pagina === 'jogo') {
      main.innerHTML = `<section class="page narrow"><a class="back" href="#jogos">${icon('arrow-left')}Jogos</a><div id="jogo"></div></section>`;
      JOGOS[r.jogo].modulo().montar($('#jogo')); state.jogoAberto = r.jogo; return;
    }
    if (r.pagina === 'mundos') main.innerHTML = viewMundos();
    else if (r.pagina === 'mundo') main.innerHTML = viewMundo(mundo(r.mundo));
    else if (r.id === 'deslizando') main.innerHTML = viewDeslizando();
    else if (desafio(r.id).tipo === 'etapas') { main.innerHTML = viewEtapas(desafio(r.id)); ligarFerramenta(desafio(r.id)); }
    if (r.id === 'deslizando' && state.ds && state.ds.fase === 'jogo') ligarDeck();
  }

  function renderUser() {
    const me = state.me;
    $('#userArea').innerHTML = me
      ? `<div class="user">
           <span class="avatar">${esc(iniciais(me.aluno.nome))}</span>
           <span class="user-txt"><b>${esc(me.aluno.nome)}</b><small>${me.pontos || 0} pontos</small></span>
           <button class="icon-btn" data-sair title="Sair" aria-label="Sair">${icon('log-out')}</button>
         </div>`
      : `<button class="btn btn-dark btn-sm" data-entrar>${icon('key-round')}Entrar</button>`;
  }

  function iniciais(nome) {
    return String(nome || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0]).join('').toUpperCase();
  }

  // ================= LISTA DE DESAFIOS =================
  function statusDesafio(d) {
    const feitos = resolvidos();
    if (d.tipo === 'vf') {
      const r = state.me && state.me.resultados && state.me.resultados[d.id];
      return r ? { pct: 100, txt: `Concluído · ${r.acertos}/${r.total} acertos`, feito: true }
               : { pct: 0, txt: 'Não iniciado', feito: false };
    }
    const n = d.etapas.filter(e => feitos.has(e.id)).length;
    return { pct: Math.round(n / d.etapas.length * 100),
      txt: n === d.etapas.length ? 'Concluído' : n ? `${n} de ${d.etapas.length} etapas` : 'Não iniciado',
      feito: n === d.etapas.length };
  }

  function pontosDesafio(d) {
    if (!state.me) return 0;
    if (d.tipo === 'vf') { const r = state.me.resultados && state.me.resultados[d.id]; return r ? r.pontos : 0; }
    const feitos = resolvidos();
    return d.etapas.filter(e => feitos.has(e.id)).reduce((s, e) => s + e.pontos, 0);
  }
  function maxPontos(d) {
    return d.tipo === 'vf' ? d.afirmacoes.length * d.pontosPorAcerto : d.etapas.reduce((s, e) => s + e.pontos, 0);
  }

  function metaDesafio(d) {
    if (d.tipo === 'vf') return [
      [icon('list-checks'), `${d.afirmacoes.length} afirmações`],
      [icon('trophy'), `até ${d.afirmacoes.length * d.pontosPorAcerto} pontos`],
    ];
    return [
      [icon('layers'), `${d.etapas.length} etapas`],
      [icon('trophy'), `até ${d.etapas.reduce((s, e) => s + e.pontos, 0)} pontos`],
    ];
  }

  function blocoEntrar() {
    return state.me ? '' : `
      <div class="signin">
        <div class="signin-ic">${icon('lock-keyhole')}</div>
        <div class="signin-txt">
          <b>Entre com seu código para registrar o progresso</b>
          <span>O código é pessoal. Seu progresso individual só aparece para você.</span>
        </div>
        <form class="signin-form" data-login>
          <input name="codigo" placeholder="Código" autocomplete="off" maxlength="12" aria-label="Código">
          <button class="btn btn-dark">Entrar</button>
        </form>
      </div>`;
  }

  function resumoMundo(m) {
    const ds = desafiosDo(m);
    const feitos = ds.filter(d => statusDesafio(d).feito).length;
    const pts = ds.reduce((s, d) => s + pontosDesafio(d), 0);
    const max = ds.reduce((s, d) => s + maxPontos(d), 0);
    return { total: ds.length, feitos, pts, max, pct: max ? Math.round(pts / max * 100) : 0 };
  }

  // ================= MUNDOS (início) =================
  function viewMundos() {
    return `
    <section class="page">
      <header class="page-head">
        <p class="eyebrow">${esc(CONFIG.TEMA)} · ${esc(CONFIG.NOME_TURMA)}</p>
        <h1>Escolha um mundo</h1>
        <p class="lead">Cada mundo explora uma parte da criptografia. Complete os desafios de um mundo para dominar o assunto.</p>
      </header>
      ${blocoEntrar()}
      <div class="worlds">
        ${MUNDOS.map(m => {
          const r = resumoMundo(m);
          return `
          <a class="world ${m.cor}" href="#mundo/${m.id}">
            <span class="world-deco">${icon(m.icone)}</span>
            <div class="world-top">
              <span class="world-ic">${icon(m.icone)}</span>
              <span class="world-tag">Mundo ${m.numero}</span>
            </div>
            <h2>${esc(m.nome)}</h2>
            <p class="world-desc">${esc(m.descricao)}</p>
            <div class="world-foot">
              <div class="world-prog">
                <span>${r.feitos} de ${r.total} ${r.total === 1 ? 'desafio' : 'desafios'}${state.me ? ` · ${r.pts} pts` : ''}</span>
                <span class="meter"><span style="width:${r.pct}%"></span></span>
              </div>
              <span class="world-cta">Entrar${icon('arrow-right')}</span>
            </div>
          </a>`;
        }).join('')}
      </div>
    </section>`;
  }

  // ================= JOGOS =================
  function viewJogos() {
    return `
    <section class="page">
      <header class="page-head">
        <p class="eyebrow">Treino livre · não vale pontos nos mundos</p>
        <h1>Jogos</h1>
        <p class="lead">Partidas rápidas para treinar as cifras até elas ficarem automáticas. Tente bater o seu recorde.</p>
      </header>
      <div class="worlds">
        ${Object.entries(JOGOS).map(([id, j]) => `
        <a class="world game ${j.cor}" href="#jogo/${id}">
          <span class="world-deco">${icon(j.icone)}</span>
          <div class="world-top">
            <span class="world-ic">${icon(j.icone)}</span>
            <span class="world-tag">${esc(j.tag)}</span>
          </div>
          <h2>${esc(j.nome)}</h2>
          <p class="world-desc">${esc(j.descricao)}</p>
          <div class="world-foot">
            <div class="world-prog"><span>${icon('trophy')}Recorde: ${j.modulo().recorde()}</span></div>
            <span class="world-cta">Jogar${icon('play')}</span>
          </div>
        </a>`).join('')}
      </div>
    </section>`;
  }

  // ================= UM MUNDO =================
  function viewMundo(m) {
    const r = resumoMundo(m);
    return `
    <section class="page">
      <a class="back" href="#mundos">${icon('arrow-left')}Mundos</a>
      <header class="world-hero ${m.cor}">
        <span class="world-deco">${icon(m.icone)}</span>
        <span class="world-ic">${icon(m.icone)}</span>
        <div class="wh-txt">
          <span class="world-tag">Mundo ${m.numero}</span>
          <h1>${esc(m.nome)}</h1>
          <p>${esc(m.descricao)}</p>
        </div>
        <div class="wh-stats">
          <div><b>${r.feitos}/${r.total}</b><span>desafios</span></div>
          <div><b>${state.me ? r.pts : '—'}</b><span>de ${r.max} pts</span></div>
        </div>
      </header>
      ${blocoEntrar()}
      <h2 class="section-t">Desafios deste mundo</h2>
      <div class="ch-list">
        ${desafiosDo(m).map(d => {
          const s = statusDesafio(d);
          return `
          <a class="ch-card ${m.cor}" href="#desafio/${d.id}">
            <div class="ch-top">
              <span class="ch-icon">${icon(d.icone)}</span>
              <span class="ch-num">${d.numero}</span>
            </div>
            <p class="ch-sub">${esc(d.subtitulo)}</p>
            <h2>${esc(d.titulo)}</h2>
            <p class="ch-desc">${esc(d.descricao)}</p>
            <ul class="ch-meta">${metaDesafio(d).map(([i, t]) => `<li>${i}${t}</li>`).join('')}</ul>
            <div class="ch-foot">
              <div class="ch-status ${s.feito ? 'feito' : ''}">
                <span>${s.feito ? icon('circle-check') : ''}${s.txt}</span>
                <span class="meter"><span style="width:${s.pct}%"></span></span>
              </div>
              <span class="ch-cta">${s.feito ? 'Rever' : s.pct ? 'Continuar' : 'Começar'}${icon('arrow-right')}</span>
            </div>
          </a>`;
        }).join('')}
      </div>
    </section>`;
  }

  function cabecalhoDesafio(d, extra) {
    return `
    <a class="back" href="#mundo/${d.mundo}">${icon('arrow-left')}${esc(mundo(d.mundo).nome)}</a>
    <header class="ch-head ${corDe(d)}">
      <span class="ch-icon lg">${icon(d.icone)}</span>
      <div>
        <p class="eyebrow">${esc(mundo(d.mundo).nome)} · Desafio ${d.numero}</p>
        <h1>${esc(d.titulo)}</h1>
      </div>
      ${extra || ''}
    </header>`;
  }

  // ================= DESLIZANDO =================
  function novoJogo(d) {
    const ordem = d.afirmacoes.map((_, i) => i);
    for (let i = ordem.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ordem[i], ordem[j]] = [ordem[j], ordem[i]]; }
    return { fase: 'jogo', ordem, pos: 0, respostas: Array(d.afirmacoes.length).fill('') };
  }

  function viewDeslizando() {
    const d = desafio('deslizando');
    const anterior = state.me && state.me.resultados && state.me.resultados[d.id];
    if (anterior) state.ds = { fase: 'resultado', resultado: anterior };
    if (!state.ds) state.ds = { fase: 'intro' };
    const ds = state.ds;

    if (ds.fase === 'intro') {
      return `<section class="page narrow">${cabecalhoDesafio(d)}
        <div class="panel intro">
          <p class="intro-lead">${esc(d.descricao)}</p>
          <div class="rules">
            <div class="rule"><span class="rule-ic f">${icon('arrow-left')}</span><div><b>Falso</b><span>Deslize para a esquerda ou use a tecla ←</span></div></div>
            <div class="rule"><span class="rule-ic v">${icon('arrow-right')}</span><div><b>Verdadeiro</b><span>Deslize para a direita ou use a tecla →</span></div></div>
            <div class="rule"><span class="rule-ic">${icon('target')}</span><div><b>${d.afirmacoes.length} afirmações · ${d.pontosPorAcerto} pontos por acerto</b><span>Não dá para voltar atrás. Só a primeira tentativa vale pontos.</span></div></div>
          </div>
          ${state.me
            ? `<button class="btn btn-dark btn-lg" data-comecar>${icon('play')}Começar</button>`
            : `<button class="btn btn-dark btn-lg" data-entrar>${icon('key-round')}Entrar para começar</button>`}
        </div></section>`;
    }

    if (ds.fase === 'jogo' || ds.fase === 'enviando') {
      const total = ds.ordem.length;
      const cartas = ds.ordem.slice(ds.pos, ds.pos + 3).map((idx, k) => `
        <div class="swipe ${k === 0 ? 'top' : ''}" style="--k:${k}" data-idx="${idx}">
          <span class="swipe-label">Afirmação ${String(ds.pos + k + 1).padStart(2, '0')}</span>
          <p>${esc(d.afirmacoes[idx].texto)}</p>
          <span class="stamp v">${icon('check')}Verdadeiro</span>
          <span class="stamp f">${icon('x')}Falso</span>
        </div>`).reverse().join('');
      return `<section class="page narrow">${cabecalhoDesafio(d)}
        <div class="game">
          <div class="game-bar">
            <span>${Math.min(ds.pos + 1, total)} <small>/ ${total}</small></span>
            <span class="meter"><span style="width:${ds.pos / total * 100}%"></span></span>
          </div>
          <div class="deck">${ds.fase === 'enviando'
            ? `<div class="sending"><span class="spinner"></span>Conferindo suas respostas…</div>` : cartas}</div>
          <div class="game-actions">
            <button class="choice f" data-vf="F" ${ds.fase !== 'jogo' ? 'disabled' : ''}>${icon('x')}<span>Falso</span></button>
            <button class="choice v" data-vf="V" ${ds.fase !== 'jogo' ? 'disabled' : ''}>${icon('check')}<span>Verdadeiro</span></button>
          </div>
        </div></section>`;
    }

    // Resultado
    const r = ds.resultado;
    const pct = r.acertos / r.total;
    const C = 2 * Math.PI * 52;
    const nome = v => v === 'V' ? 'Verdadeiro' : v === 'F' ? 'Falso' : '—';
    return `<section class="page narrow">${cabecalhoDesafio(d)}
      <div class="panel result">
        <svg class="ring" viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="52" class="ring-bg"/>
          <circle cx="60" cy="60" r="52" class="ring-fg" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - pct)}"/>
        </svg>
        <div class="result-num"><b>${r.acertos}</b><span>de ${r.total}</span></div>
        <div class="result-txt">
          <p class="eyebrow">Resultado</p>
          <h2>${pct === 1 ? 'Gabaritou!' : pct >= 0.75 ? 'Muito bem!' : pct >= 0.5 ? 'Bom começo.' : 'Vale revisar os conceitos.'}</h2>
          <p>Você acertou <b>${r.acertos}</b> de ${r.total} afirmações e somou <b>${r.pontos} pontos</b>. Veja abaixo a explicação de cada uma.</p>
        </div>
      </div>
      <ol class="review">
        ${d.afirmacoes.map((a, i) => {
          const ok = r.resposta[i] === r.gabarito[i];
          return `<li class="${ok ? 'ok' : 'erro'}">
            <span class="rv-ic">${icon(ok ? 'circle-check' : 'circle-x')}</span>
            <div>
              <p class="rv-q">${esc(a.texto)}</p>
              <p class="rv-a"><span>Resposta: <b>${nome(r.gabarito[i])}</b></span>${ok ? '' : `<span>Você marcou: ${nome(r.resposta[i])}</span>`}</p>
              <p class="rv-e">${esc(a.explicacao)}</p>
            </div>
          </li>`;
        }).join('')}
      </ol>
      <div class="next"><a class="btn btn-dark btn-lg" href="#mundo/cesar">Próximo: Mundo de César${icon('arrow-right')}</a></div>
    </section>`;
  }

  function ligarDeck() {
    const card = $('.swipe.top');
    if (!card) return;
    let x0 = null, dx = 0, id = null;
    const aplicar = () => {
      card.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`;
      const t = Math.min(1, Math.abs(dx) / 110);
      card.style.setProperty('--v', dx > 0 ? t : 0);
      card.style.setProperty('--f', dx < 0 ? t : 0);
    };
    card.addEventListener('pointerdown', e => {
      x0 = e.clientX; id = e.pointerId; card.setPointerCapture(id); card.classList.add('drag');
    });
    card.addEventListener('pointermove', e => { if (x0 === null) return; dx = e.clientX - x0; aplicar(); });
    const soltar = () => {
      if (x0 === null) return;
      x0 = null; card.classList.remove('drag');
      if (Math.abs(dx) > 110) responderCarta(dx > 0 ? 'V' : 'F');
      else { dx = 0; card.style.transform = ''; card.style.setProperty('--v', 0); card.style.setProperty('--f', 0); }
    };
    card.addEventListener('pointerup', soltar);
    card.addEventListener('pointercancel', soltar);
  }

  let animando = false;
  function responderCarta(v) {
    const ds = state.ds;
    if (!ds || ds.fase !== 'jogo' || animando) return;
    const card = $('.swipe.top');
    if (!card) return;
    animando = true;
    ds.respostas[+card.dataset.idx] = v;
    card.classList.add('saindo');
    card.style.setProperty(v === 'V' ? '--v' : '--f', 1);
    card.style.transform = `translateX(${v === 'V' ? 640 : -640}px) rotate(${v === 'V' ? 24 : -24}deg)`;
    setTimeout(async () => {
      animando = false;
      ds.pos++;
      if (ds.pos >= ds.ordem.length) { ds.fase = 'enviando'; render(); await enviarDeslizando(); }
      else render();
    }, 260);
  }

  async function enviarDeslizando() {
    const ds = state.ds;
    try {
      const r = await Api.responder(state.codigo, 'deslizando', ds.respostas.join(''));
      if (!r.ok) throw new Error(r.erro);
      state.ds = { fase: 'resultado', resultado: r };
      await carregarAluno();
    } catch (e) {
      toast(e.message || 'Não foi possível enviar. Tente de novo.', 'erro');
      ds.fase = 'jogo'; ds.pos = ds.ordem.length - 1;
    }
    render();
  }

  // ================= CIFRA DE CÉSAR =================
  function etapaAtual(d) {
    const feitos = resolvidos();
    const i = d.etapas.findIndex(e => !feitos.has(e.id));
    return i < 0 ? d.etapas.length - 1 : i;
  }

  function viewEtapas(d) {
    const feitos = resolvidos();
    const atual = etapaAtual(d);
    if (state.sel[d.id] == null || state.sel[d.id] > atual) state.sel[d.id] = atual;
    const sel = state.sel[d.id], e = d.etapas[sel];
    const chip = d.ferramenta === 'disco'
      ? `<span class="key-chip ${e.chave == null ? 'unk' : ''}">${icon('key-round')}${e.chave == null ? 'Chave desconhecida' : 'Chave ' + e.chave}</span>`
      : `<span class="key-chip">${icon('grid-3x3')}${esc(e.chip || '')}</span>`;
    const feita = feitos.has(e.id);
    const total = d.etapas.filter(x => feitos.has(x.id)).length;

    return `<section class="page">${cabecalhoDesafio(d, `<span class="head-chip">${total} / ${d.etapas.length} etapas</span>`)}
      <div class="cesar ${corDe(d)}">
        <div class="stages">
          <ol class="stepper">
            ${d.etapas.map((x, i) => {
              const ok = feitos.has(x.id), lock = i > atual;
              return `<li><button class="step ${ok ? 'ok' : ''} ${i === sel ? 'sel' : ''}" data-etapa="${i}" ${lock ? 'disabled' : ''}>
                <span class="step-n">${ok ? icon('check') : lock ? icon('lock-keyhole') : i + 1}</span>
                <span class="step-t">${esc(x.titulo)}<small>${x.pontos} pontos</small></span>
              </button></li>`;
            }).join('')}
          </ol>

          <article class="panel stage">
            <div class="stage-top">
              <p class="eyebrow">Etapa ${sel + 1} de ${d.etapas.length}</p>
              ${chip}
            </div>
            <h2>${esc(e.titulo)}</h2>
            <p class="stage-txt">${esc(e.enunciado)}</p>
            <div class="cipher">${esc(e.mensagem)}</div>
            ${feita ? `
              <div class="feedback ok">${icon('circle-check')}Etapa concluída. +${e.pontos} pontos.</div>
              ${sel < d.etapas.length - 1 ? `<button class="btn btn-dark" data-etapa="${sel + 1}">Próxima etapa${icon('arrow-right')}</button>`
                : `<div class="done-all">${icon('trophy')}<div><b>Desafio concluído</b><span>Você completou todas as etapas de ${esc(d.titulo)}.</span></div></div>`}`
            : state.me ? `
              <form class="answer" data-etapa-form="${e.id}">
                <input name="resposta" placeholder="Digite sua resposta" autocomplete="off" maxlength="80" required>
                <button class="btn btn-dark">Verificar</button>
              </form>
              <div class="feedback" id="fb" hidden></div>
              <details class="hint"><summary>${icon('lightbulb')}Ver dica</summary><p>${esc(e.dica)}</p></details>`
            : `<button class="btn btn-dark" data-entrar>${icon('key-round')}Entrar para responder</button>`}
          </article>
        </div>

        ${d.ferramenta === 'disco' ? ferramentaDisco() : ferramentaQuadrado()}
      </div>
    </section>`;
  }

  function ferramentaDisco() {
    return `
        <aside class="panel wheel-panel">
          <div class="wp-head">
            <h3>Disco de cifra</h3>
            <p>Anel externo: texto claro. Anel interno: texto cifrado.</p>
          </div>
          ${discoSVG()}
          <div class="wheel-ctrl">
            <button class="icon-btn lg" data-girar="-1" aria-label="Diminuir chave">${icon('chevron-left')}</button>
            <span class="key-out">Girar o disco</span>
            <button class="icon-btn lg" data-girar="1" aria-label="Aumentar chave">${icon('chevron-right')}</button>
          </div>
          <div class="strip-wrap"><div class="strip-legend"><span>Claro</span><span class="ci">Cifrado</span></div><div class="strip" id="strip"></div></div>
        </aside>`;
  }

  // ---------- Quadrado de Políbio ----------
  const GRADE = 'ABCDEFGHIJKLMNOPQRSTUVXYZ'; // V e W dividem a casa 52
  const rotulo = l => l === 'V' ? 'V/W' : l;
  const coord = l => { const i = GRADE.indexOf(l); return `${Math.floor(i / 5) + 1}${i % 5 + 1}`; };

  function ferramentaQuadrado() {
    const n = [1, 2, 3, 4, 5];
    return `
        <aside class="panel wheel-panel">
          <div class="wp-head">
            <h3>Quadrado de Políbio</h3>
            <p>Linha primeiro, coluna depois. Toque nas letras para montar um rascunho.</p>
          </div>
          <div class="pgrid" id="pgrid">
            <span></span>${n.map(c => `<span class="pg-h" data-hc="${c}">${c}</span>`).join('')}
            ${n.map(r => `<span class="pg-h" data-hr="${r}">${r}</span>${n.map(c => {
              const l = GRADE[(r - 1) * 5 + (c - 1)];
              return `<button class="pg-cell ${l === 'V' ? 'dupla' : ''}" data-r="${r}" data-c="${c}" data-l="${l}">${rotulo(l)}</button>`;
            }).join('')}`).join('')}
          </div>
          <div class="pg-info" id="pgInfo">Passe o mouse ou toque em uma letra.</div>
          <div class="scratch">
            <div class="scratch-head">
              <span>Rascunho</span>
              <div class="scratch-btns">
                <button class="chip-btn" data-rasc="espaco">Espaço</button>
                <button class="icon-btn" data-rasc="apagar" aria-label="Apagar última" title="Apagar última">${icon('delete')}</button>
                <button class="icon-btn" data-rasc="limpar" aria-label="Limpar rascunho" title="Limpar">${icon('eraser')}</button>
              </div>
            </div>
            <div class="scratch-row"><span class="s-lab">Letras</span><span class="s-val" id="rLet"></span></div>
            <div class="scratch-row"><span class="s-lab">Números</span><span class="s-val mono" id="rNum"></span></div>
          </div>
        </aside>`;
  }

  function atualizarRascunho() {
    const l = $('#rLet'), n = $('#rNum');
    if (!l) return;
    const r = state.rasc;
    l.textContent = r.length ? r.map(x => x === ' ' ? ' ' : x === 'V' ? '(V/W)' : x).join('') : '—';
    n.textContent = r.length ? r.map(x => x === ' ' ? '/' : coord(x)).join(' ') : '—';
  }

  function destacar(cell) {
    const g = $('#pgrid'); if (!g) return;
    g.querySelectorAll('.hl, .on').forEach(x => x.classList.remove('hl', 'on'));
    if (!cell) { $('#pgInfo').textContent = 'Passe o mouse ou toque em uma letra.'; return; }
    const { r, c, l } = cell.dataset;
    g.querySelectorAll(`.pg-cell[data-r="${r}"], .pg-cell[data-c="${c}"]`).forEach(x => x.classList.add('hl'));
    g.querySelector(`[data-hr="${r}"]`).classList.add('on');
    g.querySelector(`[data-hc="${c}"]`).classList.add('on');
    cell.classList.add('on');
    $('#pgInfo').innerHTML = `<b>${rotulo(l)}</b> está na linha <b>${r}</b>, coluna <b>${c}</b> → <b class="mono">${r}${c}</b>`;
  }

  function ligarFerramenta(d) {
    if (d.ferramenta === 'disco') return atualizarDisco();
    atualizarRascunho();
    const g = $('#pgrid');
    g.addEventListener('mouseover', e => { const c = e.target.closest('.pg-cell'); if (c) destacar(c); });
    g.addEventListener('focusin', e => { const c = e.target.closest('.pg-cell'); if (c) destacar(c); });
    g.addEventListener('mouseleave', () => destacar(null));
  }

  function discoSVG() {
    const step = 360 / 26, cx = 160, cy = 160;
    const pos = (i, r) => { const a = i * step * Math.PI / 180; return [cx + r * Math.sin(a), cy - r * Math.cos(a)]; };
    const letras = (r, cls) => [...ALFA].map((l, i) => {
      const [x, y] = pos(i, r);
      return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" class="${cls}" transform="rotate(${(i * step).toFixed(2)} ${x.toFixed(1)} ${y.toFixed(1)})">${l}</text>`;
    }).join('');
    const ticks = (r1, r2, cls) => [...ALFA].map((_, i) => {
      const a = (i + 0.5) * step * Math.PI / 180;
      return `<line x1="${(cx + r1 * Math.sin(a)).toFixed(1)}" y1="${(cy - r1 * Math.cos(a)).toFixed(1)}" x2="${(cx + r2 * Math.sin(a)).toFixed(1)}" y2="${(cy - r2 * Math.cos(a)).toFixed(1)}" class="${cls}"/>`;
    }).join('');
    return `
    <svg class="wheel" viewBox="0 0 320 320" role="img" aria-label="Disco de cifra de César">
      <circle cx="160" cy="160" r="156" class="w-out"/>
      <path d="M ${pos(-0.5, 156).join(' ')} A 156 156 0 0 1 ${pos(0.5, 156).join(' ')} L ${pos(0.5, 74).join(' ')} A 74 74 0 0 0 ${pos(-0.5, 74).join(' ')} Z" class="w-mark"/>
      ${ticks(118, 156, 'w-tick')}
      ${letras(137, 'w-l-out')}
      <g id="wInner" class="w-inner" style="transform: rotate(${-state.cs.rot * step}deg)">
        <circle cx="160" cy="160" r="118" class="w-in"/>
        ${ticks(76, 118, 'w-tick in')}
        ${letras(97, 'w-l-in')}
      </g>
      <circle cx="160" cy="160" r="76" class="w-center"/>
      <text x="160" y="150" class="w-c-small">CHAVE</text>
      <text x="160" y="180" class="w-c-big" id="wKey">${mod(state.cs.rot, 26)}</text>
    </svg>`;
  }

  function atualizarDisco() {
    const k = mod(state.cs.rot, 26);
    const g = $('#wInner'); if (!g) return;
    g.style.transform = `rotate(${-state.cs.rot * 360 / 26}deg)`;
    $('#wKey').textContent = k;
    $('#strip').innerHTML = [...ALFA].map((l, i) => `<span class="pair"><b>${l}</b><i>${ALFA[(i + k) % 26]}</i></span>`).join('');
  }


  async function responderEtapa(form) {
    const id = form.dataset.etapaForm;
    const resposta = new FormData(form).get('resposta');
    const btn = form.querySelector('button'), fb = $('#fb');
    btn.disabled = true; btn.textContent = 'Verificando…';
    try {
      const r = await Api.responder(state.codigo, id, resposta);
      if (!r.ok) throw new Error(r.erro);
      if (r.correta) {
        await carregarAluno();
        toast(`Correto! +${r.pontosGanhos || 0} pontos`);
        render();
        return;
      }
      fb.hidden = false; fb.className = 'feedback erro';
      fb.innerHTML = `${icon('circle-x')}Ainda não está certo. Confira com a ferramenta ao lado e tente novamente.`;
      form.classList.remove('shake'); void form.offsetWidth; form.classList.add('shake');
    } catch (e) {
      fb.hidden = false; fb.className = 'feedback erro'; fb.innerHTML = `${icon('info')}${esc(e.message || 'Sem conexão com o servidor.')}`;
    }
    btn.disabled = false; btn.textContent = 'Verificar';
  }

  // ================= LOGIN =================
  function abrirLogin() {
    const dlg = $('#dlgLogin');
    dlg.showModal();
    dlg.querySelector('input').value = '';
    $('#loginErro').hidden = true;
    dlg.querySelector('input').focus();
  }

  async function entrar(codigo, erroEl) {
    codigo = normalizar(codigo);
    if (!codigo) return false;
    const r = await Api.aluno(codigo).catch(() => ({ ok: false, erro: 'Sem conexão com o servidor.' }));
    if (r.ok) {
      state.codigo = codigo; state.me = r; store.set('cripto_codigo', codigo);
      state.ds = null; state.sel = {};
      toast(`Bem-vindo(a), ${r.aluno.nome}`);
      render();
      return true;
    }
    if (erroEl) { erroEl.hidden = false; erroEl.textContent = r.erro || 'Código não encontrado.'; }
    else toast(r.erro || 'Código não encontrado.', 'erro');
    return false;
  }

  // ================= UTILIDADES =================
  function toast(msg, tipo) {
    const t = $('#toast');
    t.textContent = msg; t.className = 'toast show ' + (tipo || '');
    clearTimeout(t._t); t._t = setTimeout(() => t.className = 'toast', 2600);
  }

  // ================= EVENTOS =================
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-entrar],[data-sair],[data-fechar],[data-comecar],[data-vf],[data-etapa],[data-girar],.pg-cell,[data-rasc]');
    if (!t) return;
    if (t.hasAttribute('data-entrar')) abrirLogin();
    else if (t.hasAttribute('data-sair')) {
      state.me = null; state.codigo = null; state.ds = null; state.sel = {}; store.del('cripto_codigo');
      toast('Você saiu.'); render();
    }
    else if (t.hasAttribute('data-fechar')) t.closest('dialog').close();
    else if (t.hasAttribute('data-comecar')) { state.ds = novoJogo(desafio('deslizando')); render(); }
    else if (t.dataset.vf) responderCarta(t.dataset.vf);
    else if (t.dataset.etapa != null) { state.sel[rota().id] = +t.dataset.etapa; render(); }
    else if (t.classList.contains('pg-cell')) { destacar(t); if (state.rasc.length < 40) state.rasc.push(t.dataset.l); atualizarRascunho(); }
    else if (t.dataset.rasc) {
      if (t.dataset.rasc === 'limpar') state.rasc = [];
      else if (t.dataset.rasc === 'apagar') state.rasc.pop();
      else if (state.rasc.length && state.rasc[state.rasc.length - 1] !== ' ') state.rasc.push(' ');
      atualizarRascunho();
    }
    else if (t.dataset.girar) { state.cs.rot += +t.dataset.girar; atualizarDisco(); }
  });

  document.addEventListener('keydown', e => {
    if ($('dialog[open]') || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
    const r = rota();
    if (r.id === 'deslizando' && state.ds && state.ds.fase === 'jogo') {
      if (e.key === 'ArrowRight') responderCarta('V');
      if (e.key === 'ArrowLeft') responderCarta('F');
    } else if (r.id === 'cesar') {
      if (e.key === 'ArrowRight') { state.cs.rot++; atualizarDisco(); }
      if (e.key === 'ArrowLeft') { state.cs.rot--; atualizarDisco(); }
    }
  });

  document.addEventListener('submit', async e => {
    const f = e.target;
    if (f.hasAttribute('data-login')) {
      e.preventDefault();
      const btn = f.querySelector('button'); btn.disabled = true;
      const ok = await entrar(new FormData(f).get('codigo'), f.id === 'formLogin' ? $('#loginErro') : null);
      btn.disabled = false;
      if (ok && f.closest('dialog')) f.closest('dialog').close();
    } else if (f.dataset.etapaForm) {
      e.preventDefault(); responderEtapa(f);
    }
  });

  window.addEventListener('hashchange', () => { if (rota().id !== 'deslizando' && state.ds && state.ds.fase !== 'resultado') state.ds = null; render(); window.scrollTo({ top: 0 }); });

  // ================= INÍCIO =================
  (async function iniciar() {
    $('#modoDemo').hidden = !MODO_DEMO;
    render();
    await carregarAluno();
    state.carregando = false;
    render();
  })();
})();
