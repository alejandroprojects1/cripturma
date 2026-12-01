// RELÂMPAGO DE CÉSAR — jogo de arcade sobre a Cifra de César.
// Perguntas rápidas contra o relógio, 3 vidas, combos que multiplicam os pontos
// e níveis que ficam mais rápidos e difíceis. O recorde fica salvo no navegador.
(function () {
  const ALFA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const VIDAS = 3;
  const ACERTOS_POR_NIVEL = 5;
  const CHAVE_RECORDE = 'criptomundo_recorde_relampago';

  const PALAVRAS = {
    3: ['SOL', 'LUA', 'MAR', 'CEU', 'REI', 'PAO', 'ASA', 'RIO', 'LEI', 'FIO', 'MEL', 'PAZ', 'VOZ', 'LUZ', 'SAL', 'BOI', 'COR', 'OLA'],
    4: ['CASA', 'GATO', 'ROMA', 'BOLA', 'VELA', 'MAPA', 'DADO', 'FOGO', 'LOBO', 'MESA', 'PATO', 'RATO', 'SAPO', 'TREM', 'NOTA', 'ONDA', 'RODA', 'SINO', 'VIDA', 'ZERO', 'AMOR'],
    5: ['CHAVE', 'SENHA', 'CESAR', 'LIVRO', 'PORTA', 'TIGRE', 'PRAIA', 'NUVEM', 'PEIXE', 'PEDRA', 'CAMPO', 'FESTA', 'NOITE', 'PLANO', 'VENTO', 'TORRE', 'LETRA', 'MUNDO'],
    6: ['CODIGO', 'CIFRAR', 'SEGURO', 'ESCOLA', 'JANELA', 'CAVALO', 'BALEIA', 'ESPADA', 'GIRAFA', 'MACACO', 'PIRATA', 'ESCUDO', 'FLORES', 'MOEDAS'],
    7: ['SEGREDO', 'CASTELO', 'TESOURO', 'PLANETA', 'MOCHILA', 'FOGUETE', 'CADEIRA', 'BATALHA'],
  };

  const $ = (s, r = document) => r.querySelector(s);
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const shuffle = arr => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
  const desloca = (t, k) => [...t].map(c => { const i = ALFA.indexOf(c); return i < 0 ? c : ALFA[((i + k) % 26 + 26) % 26]; }).join('');

  function lerRecorde() { try { return Number(localStorage.getItem(CHAVE_RECORDE)) || 0; } catch (_) { return 0; } }
  function salvarRecorde(v) { try { localStorage.setItem(CHAVE_RECORDE, String(v)); } catch (_) {} }

  // ---------- Geração de perguntas por nível ----------
  function opcoesUnicas(certa, gerar) {
    const s = new Set([certa]);
    let guard = 0;
    while (s.size < 4 && guard++ < 60) { const x = gerar(); if (x) s.add(x); }
    return shuffle([...s]);
  }

  function perguntaLetra(kMax) {
    const k = rnd(1, kMax), plain = pick([...ALFA]), cif = desloca(plain, k);
    // A distração "andar para o lado errado" ensina o erro mais comum
    const armadilhas = [desloca(cif, k), desloca(plain, 1), desloca(plain, -1), desloca(plain, 2), desloca(plain, -2)];
    return { tipo: 'Decifre a letra', chave: k, mostra: cif, certa: plain,
      opcoes: opcoesUnicas(plain, () => pick(armadilhas)), explica: `${cif} volta ${k} → ${plain}` };
  }

  function perguntaDecifrar(tamanhos, kMax) {
    const n = pick(tamanhos), w = pick(PALAVRAS[n]), k = rnd(1, kMax), cif = desloca(w, k);
    return { tipo: 'Decifre a palavra', chave: k, mostra: cif, certa: w,
      opcoes: opcoesUnicas(w, () => pick(PALAVRAS[n])), explica: `${cif} volta ${k} → ${w}` };
  }

  function perguntaCifrar(tamanhos, kMax) {
    const n = pick(tamanhos), w = pick(PALAVRAS[n]), k = rnd(1, kMax), certa = desloca(w, k);
    const erradas = [desloca(w, -k), desloca(w, k + 1), desloca(w, k - 1), desloca(w, k + 2)].filter(x => x !== w);
    return { tipo: 'Cifre a palavra', chave: k, mostra: w, certa,
      opcoes: opcoesUnicas(certa, () => pick(erradas)), explica: `${w} avança ${k} → ${certa}` };
  }

  function perguntaChave(tamanhos, kMax) {
    const n = pick(tamanhos), w = pick(PALAVRAS[n]), k = rnd(1, kMax), cif = desloca(w, k);
    const certa = String(k);
    return { tipo: 'Qual é a chave?', chave: null, mostra: `${w} → ${cif}`, certa, numerica: true,
      // 26 − k é a armadilha de contar para o lado errado
      opcoes: opcoesUnicas(certa, () => { const x = pick([k - 2, k - 1, k + 1, k + 2, k + 3, 26 - k]); return x >= 1 && x <= 25 ? String(x) : null; }),
      explica: `${w[0]} → ${cif[0]}: andou ${k} casas` };
  }

  function gerarPergunta(nivel) {
    if (nivel === 1) return perguntaLetra(3);
    if (nivel === 2) return Math.random() < .5 ? perguntaLetra(6) : perguntaDecifrar([3], 3);
    if (nivel === 3) return pick([() => perguntaDecifrar([3, 4], 6), () => perguntaCifrar([3], 4), () => perguntaLetra(9)])();
    if (nivel === 4) return pick([() => perguntaDecifrar([4, 5], 10), () => perguntaCifrar([3, 4], 8), () => perguntaChave([3, 4], 10)])();
    return pick([() => perguntaDecifrar([5, 6, 7], 25), () => perguntaCifrar([4, 5], 25), () => perguntaChave([4, 5, 6], 25), () => perguntaLetra(25)])();
  }

  function tempoDaPergunta(nivel, p) {
    const base = Math.max(3.5, 9 - (nivel - 1) * 0.9);
    const extra = p.mostra.length > 4 ? 1.5 : 0;
    return (base + extra) * 1000;
  }

  // ---------- Estado e ciclo do jogo ----------
  let raiz = null, J = null, raf = null, teclas = null;

  function novoJogo() {
    return { fase: 'jogando', pontos: 0, vidas: VIDAS, acertos: 0, combo: 0, maiorCombo: 0, nivel: 1, p: null, t0: 0, dur: 0, travado: false };
  }

  const multiplicador = () => Math.min(5, 1 + Math.floor(J.combo / 3));

  function proxima() {
    J.p = gerarPergunta(J.nivel);
    J.dur = tempoDaPergunta(J.nivel, J.p);
    J.t0 = performance.now();
    J.travado = false;
    desenharPergunta();
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(tick);
  }

  function tick(t) {
    if (!J || J.fase !== 'jogando' || J.travado) return;
    const resta = Math.max(0, 1 - (t - J.t0) / J.dur);
    const barra = $('#rlBar');
    if (barra) { barra.style.transform = `scaleX(${resta})`; barra.classList.toggle('urgente', resta < 0.3); }
    if (resta <= 0) return responder(null);
    raf = requestAnimationFrame(tick);
  }

  function responder(opcao, botao) {
    if (!J || J.fase !== 'jogando' || J.travado) return;
    J.travado = true;
    cancelAnimationFrame(raf);
    const certo = opcao === J.p.certa;
    const resta = Math.max(0, 1 - (performance.now() - J.t0) / J.dur);
    const botoes = [...raiz.querySelectorAll('.rl-opt')];
    botoes.forEach(b => { b.disabled = true; if (b.dataset.v === J.p.certa) b.classList.add('certa'); });

    if (certo) {
      J.combo++; J.maiorCombo = Math.max(J.maiorCombo, J.combo); J.acertos++;
      const ganho = Math.round((10 * J.nivel + Math.round(resta * 10)) * multiplicador());
      J.pontos += ganho;
      flutuar(`+${ganho}`, botao);
      const subiu = J.acertos % ACERTOS_POR_NIVEL === 0;
      if (subiu) J.nivel++;
      atualizarHUD(subiu);
      setTimeout(proxima, subiu ? 900 : 380);
    } else {
      if (botao) botao.classList.add('errada');
      J.vidas--; J.combo = 0;
      atualizarHUD();
      const card = $('.rl-card', raiz);
      card.classList.remove('treme'); void card.offsetWidth; card.classList.add('treme');
      $('#rlExplica').innerHTML = `${opcao === null ? 'Tempo esgotado! ' : ''}<b>${J.p.explica}</b>`;
      $('#rlExplica').classList.add('show');
      setTimeout(() => (J.vidas <= 0 ? fim() : proxima()), 1500);
    }
  }

  function fim() {
    J.fase = 'fim';
    const recorde = lerRecorde();
    J.novoRecorde = J.pontos > recorde;
    if (J.novoRecorde) salvarRecorde(J.pontos);
    desenhar();
  }

  function flutuar(txt, alvo) {
    const r = (alvo || $('.rl-card', raiz)).getBoundingClientRect();
    const el = document.createElement('span');
    el.className = 'rl-float';
    el.textContent = txt;
    el.style.left = (r.left + r.width / 2) + 'px';
    el.style.top = (r.top + window.scrollY) + 'px';
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 900);
  }

  // ---------- Desenho ----------
  function coracoes() {
    return Array.from({ length: VIDAS }, (_, i) => `<span class="rl-heart ${i < J.vidas ? '' : 'off'}">${icon('heart')}</span>`).join('');
  }

  function atualizarHUD(subiu) {
    $('#rlPts').textContent = J.pontos;
    $('#rlNivel').textContent = J.nivel;
    $('#rlVidas').innerHTML = coracoes();
    const m = multiplicador(), c = $('#rlCombo');
    c.textContent = `×${m}`;
    c.className = 'rl-combo' + (m > 1 ? ' on m' + m : '');
    if (subiu) {
      const b = $('#rlNivelUp');
      b.textContent = `Nível ${J.nivel}`;
      b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
    }
  }

  function desenharPergunta() {
    const p = J.p;
    $('#rlTipo').textContent = p.tipo;
    $('#rlChave').innerHTML = p.chave == null ? `${icon('key-round')}Descubra` : `${icon('key-round')}Chave ${p.chave}`;
    $('#rlMostra').textContent = p.mostra;
    $('#rlMostra').classList.toggle('longo', p.mostra.length > 9);
    $('#rlExplica').classList.remove('show');
    $('#rlOpts').innerHTML = p.opcoes.map((o, i) =>
      `<button class="rl-opt ${p.numerica ? 'num' : ''}" data-v="${o}"><kbd>${i + 1}</kbd><span>${o}</span></button>`).join('');
    const bar = $('#rlBar'); bar.style.transform = 'scaleX(1)'; bar.classList.remove('urgente');
  }

  function desenhar() {
    if (!raiz) return;
    const recorde = lerRecorde();

    if (!J || J.fase === 'inicio') {
      raiz.innerHTML = `
        <div class="rl rl-intro">
          <div class="rl-logo">${icon('zap')}</div>
          <h2>Relâmpago de César</h2>
          <p>Decifre, cifre e descubra chaves antes que o tempo acabe. Acertos seguidos multiplicam seus pontos; a cada 5 acertos o jogo fica mais rápido.</p>
          <ul class="rl-rules">
            <li>${icon('heart')}<span><b>3 vidas</b> — errar ou deixar o tempo acabar custa uma</span></li>
            <li>${icon('flame')}<span><b>Combo</b> — a cada 3 acertos seguidos, o multiplicador sobe (até ×5)</span></li>
            <li>${icon('keyboard')}<span><b>Teclas 1 a 4</b> escolhem a resposta; Enter começa</span></li>
          </ul>
          <button class="btn rl-btn" data-rl="jogar">${icon('play')}Jogar</button>
          <p class="rl-rec">${icon('trophy')}Seu recorde: <b>${recorde}</b></p>
        </div>`;
      return;
    }

    if (J.fase === 'fim') {
      raiz.innerHTML = `
        <div class="rl rl-fim">
          <p class="rl-over">Fim de jogo</p>
          ${J.novoRecorde ? `<span class="rl-badge">${icon('medal')}Novo recorde!</span>` : ''}
          <div class="rl-final">${J.pontos}</div>
          <p class="rl-sub">pontos</p>
          <div class="rl-stats">
            <div><b>${J.acertos}</b><span>acertos</span></div>
            <div><b>${J.nivel}</b><span>nível</span></div>
            <div><b>${J.maiorCombo}</b><span>maior sequência</span></div>
            <div><b>${Math.max(recorde, J.pontos)}</b><span>recorde</span></div>
          </div>
          <button class="btn rl-btn" data-rl="jogar">${icon('rotate-ccw')}Jogar de novo</button>
          <p class="rl-hint">ou pressione Enter</p>
        </div>`;
      return;
    }

    raiz.innerHTML = `
      <div class="rl rl-jogo">
        <div class="rl-hud">
          <div class="rl-score"><small>Pontos</small><b id="rlPts">0</b></div>
          <div class="rl-mid"><span id="rlCombo" class="rl-combo">×1</span><span class="rl-lvl">Nível <b id="rlNivel">1</b></span></div>
          <div class="rl-vidas" id="rlVidas">${coracoes()}</div>
        </div>
        <div class="rl-timer"><span id="rlBar"></span></div>
        <div class="rl-card">
          <div class="rl-card-top"><span id="rlTipo"></span><span class="rl-chave" id="rlChave"></span></div>
          <div class="rl-mostra" id="rlMostra"></div>
          <div class="rl-explica" id="rlExplica"></div>
        </div>
        <div class="rl-opts" id="rlOpts"></div>
        <div class="rl-nivelup" id="rlNivelUp"></div>
      </div>`;
    atualizarHUD();
  }

  function comecar() {
    J = novoJogo();
    desenhar();
    proxima();
  }

  // ---------- API usada pelo app ----------
  window.JogoCesar = {
    recorde: lerRecorde,
    montar(el) {
      raiz = el;
      J = { fase: 'inicio' };
      desenhar();
      raiz.addEventListener('click', e => {
        const b = e.target.closest('[data-rl],.rl-opt');
        if (!b) return;
        if (b.dataset.rl === 'jogar') comecar();
        else if (b.classList.contains('rl-opt')) responder(b.dataset.v, b);
      });
      teclas = e => {
        if (!raiz || !document.body.contains(raiz) || document.querySelector('dialog[open]')) return;
        if (J.fase === 'jogando' && /^[1-4]$/.test(e.key)) {
          const b = raiz.querySelectorAll('.rl-opt')[+e.key - 1];
          if (b) { e.preventDefault(); responder(b.dataset.v, b); }
        } else if (J.fase !== 'jogando' && e.key === 'Enter') { e.preventDefault(); comecar(); }
      };
      document.addEventListener('keydown', teclas);
    },
    desmontar() {
      cancelAnimationFrame(raf);
      if (teclas) document.removeEventListener('keydown', teclas);
      teclas = null; raiz = null; J = null;
    },
  };
})();
