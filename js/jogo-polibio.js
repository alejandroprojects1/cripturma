// MENSAGEIRO DAS TOCHAS — jogo de corrida com perguntas do Quadrado de Políbio.
// O mensageiro corre, pula obstáculos e recolhe tochas. A cada torre de sinais,
// a corrida pausa e surge uma pergunta interativa: acertar reacende uma vida.
(function () {
  const GRADE = 'ABCDEFGHIJKLMNOPQRSTUVXYZ'; // V e W dividem a casa 52
  const VIDAS = 3;
  const CHAVE_RECORDE = 'criptomundo_recorde_mensageiro';
  const DIST_TORRE = 2200;  // distância (px) entre torres de sinais

  const PALAVRAS = {
    3: ['SOL', 'LUZ', 'MAR', 'REI', 'RIO', 'MEL', 'PAZ', 'VOZ', 'SAL', 'COR', 'LUA'],
    4: ['ROMA', 'MAPA', 'FOGO', 'LOBO', 'MESA', 'ONDA', 'VELA', 'DADO', 'NOTA', 'BOLA'],
    5: ['TOCHA', 'TORRE', 'CHAVE', 'SINAL', 'PEDRA', 'PRAIA', 'NOITE', 'VENTO', 'LETRA', 'PLANO'],
  };
  const COM_VW = [['WIFI', 'W'], ['KIWI', 'W'], ['WEB', 'W'], ['VIAGEM', 'V'], ['VOZ', 'V'], ['VELA', 'V'], ['VENTO', 'V']];

  const $ = (s, r = document) => r.querySelector(s);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const idx = l => GRADE.indexOf(l === 'W' ? 'V' : l);
  const coord = l => { const i = idx(l); return `${Math.floor(i / 5) + 1}${i % 5 + 1}`; };
  const cifra = w => [...w].map(coord).join(' ');
  const rotulo = l => l === 'V' ? 'V/W' : l;

  function lerRecorde() { try { return Number(localStorage.getItem(CHAVE_RECORDE)) || 0; } catch (_) { return 0; } }
  function salvarRecorde(v) { try { localStorage.setItem(CHAVE_RECORDE, String(v)); } catch (_) {} }

  // ================= PERGUNTAS =================
  function opcoes(certa, gerar) {
    const s = new Set([certa]); let g = 0;
    while (s.size < 4 && g++ < 80) { const x = gerar(); if (x) s.add(x); }
    return shuffle([...s]);
  }

  const PERGUNTAS = {
    // Toque na letra que está em uma coordenada
    toqueCasa() {
      const i = Math.floor(Math.random() * 25), l = GRADE[i], c = coord(l);
      return { tipo: 'grade', titulo: `Toque na letra da casa <b class="mono">${c}</b>`, alvo: [i],
        explica: `Linha ${c[0]}, coluna ${c[1]} → ${rotulo(l)}` };
    },
    // Qual é o código de uma letra? (a armadilha é inverter linha e coluna)
    codigo() {
      const l = pick([...GRADE.replace('V', '')]), c = coord(l), r = +c[0], k = +c[1];
      const viz = [`${k}${r}`, `${r}${k % 5 + 1}`, `${r % 5 + 1}${k}`, `${(r + 3) % 5 + 1}${k}`, `${r}${(k + 3) % 5 + 1}`];
      return { tipo: 'opcoes', titulo: `Qual é o código da letra <b class="mono">${l}</b>?`, certa: c,
        opcoes: opcoes(c, () => pick(viz)), mono: true, explica: `${l} está na linha ${r}, coluna ${k} → ${c}` };
    },
    // Decifre uma palavra curta
    decifra(nivel) {
      const n = nivel < 3 ? 3 : pick([4, 5]), w = pick(PALAVRAS[n]);
      return { tipo: 'opcoes', titulo: `Decifre a mensagem`, mensagem: cifra(w), certa: w,
        opcoes: opcoes(w, () => pick(PALAVRAS[n])), mono: true, explica: `${cifra(w)} → ${w}` };
    },
    // Envie uma palavra tocando as letras na ordem
    envie(nivel) {
      const w = pick(PALAVRAS[nivel < 4 ? 3 : 4]);
      return { tipo: 'grade', titulo: `Envie a palavra <b class="mono">${w}</b>: toque as letras na ordem`, alvo: [...w].map(idx), palavra: w,
        explica: `${w} = ${cifra(w)}` };
    },
    // V ou W pelo contexto
    vw() {
      const [w, l] = pick(COM_VW);
      return { tipo: 'opcoes', titulo: `Na mensagem abaixo, a casa <b class="mono">52</b> é V ou W?`, mensagem: cifra(w), certa: l,
        opcoes: ['V', 'W'], mono: true, explica: `${cifra(w)} → ${w}` };
    },
  };

  function gerarPergunta(nivel) {
    const tipos = nivel <= 1 ? ['toqueCasa', 'codigo']
      : nivel === 2 ? ['toqueCasa', 'codigo', 'decifra']
      : ['toqueCasa', 'codigo', 'decifra', 'envie', 'vw', 'envie', 'decifra'];
    return PERGUNTAS[pick(tipos)](nivel);
  }

  // ================= ESTADO =================
  let raiz = null, J = null, raf = null, ultimo = 0, ctx = null, cv = null, W = 0, H = 0, teclas = null, onResize = null, onVis = null;

  function novoJogo() {
    return {
      fase: 'jogando', pontos: 0, vidas: VIDAS, tochas: 0, torres: 0, acertos: 0, dist: 0,
      vel: 250, y: 0, vy: 0, noChao: true, invul: 0, passo: 0,
      obst: [], itens: [], torre: null, proxTorre: DIST_TORRE, proxObst: 500, particulas: [], pausa: false,
    };
  }
  const chao = () => H - 46;
  const RUN = { x: 70, w: 24, h: 40 };

  // ================= CICLO =================
  function loop(t) {
    if (!J || J.fase !== 'jogando') return;
    const dt = Math.min(0.033, (t - ultimo) / 1000 || 0);
    ultimo = t;
    if (!J.pausa) atualizar(dt);
    desenharCena();
    raf = requestAnimationFrame(loop);
  }

  function pular() {
    if (!J || J.fase !== 'jogando' || J.pausa) return;
    if (J.noChao) { J.vy = -800; J.noChao = false; }
  }

  function atualizar(dt) {
    const v = J.vel * dt;
    J.dist += v;
    J.vel = Math.min(540, J.vel + 6 * dt);
    J.passo += dt * J.vel / 40;
    J.invul = Math.max(0, J.invul - dt);
    J.pontos += v / 30;

    // física do salto
    J.vy += 2500 * dt; J.y += J.vy * dt;
    if (J.y >= 0) { J.y = 0; J.vy = 0; J.noChao = true; }

    // torre de sinais
    if (!J.torre && J.dist >= J.proxTorre - W) J.torre = { x: W + 40 };
    if (J.torre) {
      J.torre.x -= v;
      if (J.torre.x <= RUN.x + RUN.w + 6) return abrirPergunta();
    }

    // criar obstáculos e tochas (sem obstáculos perto da torre)
    J.proxObst -= v;
    const pertoTorre = J.torre || J.dist > J.proxTorre - W - 300;
    if (J.proxObst <= 0) {
      if (!pertoTorre) {
        const tipo = pick(['coluna', 'coluna', 'vaso', 'muro']);
        const dim = { coluna: [22, 48], vaso: [26, 30], muro: [44, 24] }[tipo];
        J.obst.push({ tipo, x: W + 20, w: dim[0], h: dim[1] });
        if (Math.random() < .55) J.itens.push({ x: W + 20 + rnd(130, 220), alto: Math.random() < .5 });
      }
      J.proxObst = rnd(280, 520) * Math.sqrt(J.vel / 250);
    }
    J.obst.forEach(o => o.x -= v); J.obst = J.obst.filter(o => o.x > -60);
    J.itens.forEach(o => o.x -= v); J.itens = J.itens.filter(o => o.x > -30 && !o.pego);
    J.particulas.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; p.vida -= dt; });
    J.particulas = J.particulas.filter(p => p.vida > 0);

    // colisões
    const rx = RUN.x + 4, ry = chao() + J.y - RUN.h, rw = RUN.w - 8, rh = RUN.h;
    for (const o of J.obst) {
      if (o.batido || J.invul > 0) continue;
      const oy = chao() - o.h;
      if (rx < o.x + o.w - 3 && rx + rw > o.x + 3 && ry + rh > oy + 3) {
        o.batido = true; J.invul = 1.3; perderVida();
        if (J.fase !== 'jogando') return;
      }
    }
    for (const it of J.itens) {
      const iy = chao() - (it.alto ? 96 : 34);
      if (Math.abs(it.x - (RUN.x + RUN.w / 2)) < 22 && Math.abs(iy - (ry + rh / 2)) < 34) {
        it.pego = true; J.tochas++; J.pontos += 15;
        for (let k = 0; k < 8; k++) J.particulas.push({ x: it.x, y: iy, vx: rnd(-90, 90), vy: rnd(-220, -60), vida: .5 });
      }
    }
    atualizarHUD();
  }

  function perderVida() {
    J.vidas--;
    atualizarHUD();
    const p = $('.mt-stage', raiz);
    if (p) { p.classList.remove('treme'); void p.offsetWidth; p.classList.add('treme'); }
    if (J.vidas <= 0) fim();
  }

  // ================= PERGUNTA NA TORRE =================
  function abrirPergunta() {
    J.pausa = true;
    J.torres++;
    const q = gerarPergunta(J.torres);
    J.q = q; J.qPos = 0; J.qDur = Math.max(10, 18 - J.torres) * 1000; J.qT0 = performance.now();
    atualizarHUD();
    const box = $('#mtQ');
    const grade = q.tipo === 'grade' ? `
      <div class="mt-grid">
        <span></span>${[1, 2, 3, 4, 5].map(c => `<span class="mt-h">${c}</span>`).join('')}
        ${[0, 1, 2, 3, 4].map(r => `<span class="mt-h">${r + 1}</span>${[0, 1, 2, 3, 4].map(c => {
          const i = r * 5 + c;
          return `<button class="mt-cell" data-i="${i}">${rotulo(GRADE[i])}</button>`;
        }).join('')}`).join('')}
      </div>
      ${q.palavra ? `<div class="mt-seq" id="mtSeq">${[...q.palavra].map(() => '<span>·</span>').join('')}</div>` : ''}` : '';
    box.innerHTML = `
      <div class="mt-q-card">
        <div class="mt-q-top"><span>${icon('flame')}Torre de sinais ${J.torres}</span><span class="mt-q-timer"><span id="mtQBar"></span></span></div>
        <p class="mt-q-tit">${q.titulo}</p>
        ${q.mensagem ? `<div class="mt-msg">${q.mensagem}</div>` : ''}
        ${grade}
        ${q.tipo === 'opcoes' ? `<div class="mt-opts ${q.opcoes.length === 2 ? 'duas' : ''}">${q.opcoes.map((o, i) =>
          `<button class="mt-opt ${q.mono ? 'mono' : ''}" data-v="${o}"><kbd>${i + 1}</kbd>${o}</button>`).join('')}</div>` : ''}
        <div class="mt-fb" id="mtFb"></div>
      </div>`;
    box.classList.add('show');
    tickPergunta();
  }

  function tickPergunta() {
    if (!J || !J.q || J.q.respondida) return;
    const resta = Math.max(0, 1 - (performance.now() - J.qT0) / J.qDur);
    const b = $('#mtQBar'); if (b) b.style.transform = `scaleX(${resta})`;
    if (resta <= 0) return fecharPergunta(false, 'Tempo esgotado! ');
    J.qRaf = requestAnimationFrame(tickPergunta);
  }

  function tocarCelula(btn) {
    const q = J && J.q;
    if (!q || q.respondida || q.tipo !== 'grade') return;
    const i = +btn.dataset.i;
    if (i === q.alvo[J.qPos]) {
      btn.classList.add('ok');
      if (q.palavra) {
        const s = $('#mtSeq').children[J.qPos];
        s.textContent = q.palavra[J.qPos]; s.classList.add('ok');
        setTimeout(() => btn.classList.remove('ok'), 250);
      }
      J.qPos++;
      if (J.qPos >= q.alvo.length) fecharPergunta(true);
    } else {
      btn.classList.add('erro');
      const certa = raiz.querySelector(`.mt-cell[data-i="${q.alvo[J.qPos]}"]`);
      if (certa) certa.classList.add('ok');
      fecharPergunta(false);
    }
  }

  function escolherOpcao(btn) {
    const q = J && J.q;
    if (!q || q.respondida || q.tipo !== 'opcoes') return;
    const ok = btn.dataset.v === q.certa;
    raiz.querySelectorAll('.mt-opt').forEach(b => { b.disabled = true; if (b.dataset.v === q.certa) b.classList.add('ok'); });
    if (!ok) btn.classList.add('erro');
    fecharPergunta(ok);
  }

  function fecharPergunta(ok, prefixo) {
    const q = J.q; q.respondida = true;
    cancelAnimationFrame(J.qRaf);
    const fb = $('#mtFb');
    if (ok) {
      J.acertos++;
      const bonus = 100 * J.torres;
      J.pontos += bonus;
      const cura = J.vidas < VIDAS;
      if (cura) J.vidas++;
      fb.className = 'mt-fb ok'; fb.innerHTML = `${icon('circle-check')}Sinal enviado! +${bonus}${cura ? ' e uma vida reacesa' : ''}`;
    } else {
      fb.className = 'mt-fb erro'; fb.innerHTML = `${icon('circle-x')}${prefixo || ''}<b class="mono">${q.explica}</b>`;
    }
    atualizarHUD();
    setTimeout(() => {
      if (!J || J.fase !== 'jogando') return;
      $('#mtQ').classList.remove('show');
      J.q = null; J.torre = null; J.proxTorre = J.dist + DIST_TORRE; J.invul = 1;
      if (!ok) { perderVida(); if (!J || J.fase !== 'jogando') return; }
      J.pausa = false; ultimo = performance.now();
    }, ok ? 1100 : 2200);
  }

  function fim() {
    J.fase = 'fim';
    cancelAnimationFrame(raf);
    J.pontos = Math.round(J.pontos);
    const rec = lerRecorde();
    J.novoRecorde = J.pontos > rec;
    if (J.novoRecorde) salvarRecorde(J.pontos);
    setTimeout(desenhar, 500);
  }

  // ================= DESENHO DO CANVAS =================
  function ajustarCanvas() {
    if (!cv) return;
    const r = cv.parentElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    // Escala: a cena "lógica" tem 260 de altura; em telas estreitas garante ~480 de largura visível
    const esc = Math.max(0.75, Math.min(1.6, r.height / 260, r.width / 440));
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
    cv.style.width = r.width + 'px'; cv.style.height = r.height + 'px';
    W = r.width / esc; H = r.height / esc;
    ctx = cv.getContext('2d'); ctx.setTransform(dpr * esc, 0, 0, dpr * esc, 0, 0);
  }

  function desenharCena() {
    if (!ctx) return;
    const g = chao(), d = J.dist;
    // céu
    const ceu = ctx.createLinearGradient(0, 0, 0, H);
    ceu.addColorStop(0, '#141821'); ceu.addColorStop(1, '#232A3A');
    ctx.fillStyle = ceu; ctx.fillRect(0, 0, W, H);
    // estrelas
    ctx.fillStyle = 'rgba(255,255,255,.5)';
    const aleat = n => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };
    for (let i = 0; i < 45; i++) {
      const x = ((aleat(i) * W * 1.5 - d * 0.03) % W + W) % W, y = aleat(i + 99) * (g - 90) + 8;
      const t = i % 4 ? 1 : 2;
      ctx.fillRect(x, y, t, t);
    }
    // colunas ao fundo (paralaxe)
    ctx.fillStyle = '#262D3D';
    for (let i = 0; i < 12; i++) {
      const x = ((i * 140 - d * 0.25) % (W + 140) + W + 140) % (W + 140) - 70, h = 60 + (i * 37) % 50;
      ctx.fillRect(x, g - h, 14, h); ctx.fillRect(x - 4, g - h - 6, 22, 6);
    }
    // chão
    ctx.fillStyle = '#2C3446'; ctx.fillRect(0, g, W, H - g);
    ctx.fillStyle = '#3B465C';
    for (let i = 0; i < W / 40 + 2; i++) { const x = ((i * 40 - d) % 40 + 40) % 40 + i * 40 - 40; ctx.fillRect(x, g + 10, 18, 2); }
    ctx.fillStyle = '#4A566F'; ctx.fillRect(0, g, W, 2);

    // torre de sinais
    if (J.torre) desenharTorre(J.torre.x, g);
    // tochas
    J.itens.forEach(it => desenharTocha(it.x, g - (it.alto ? 96 : 34)));
    // obstáculos
    J.obst.forEach(o => desenharObst(o, g));
    // partículas
    J.particulas.forEach(p => { ctx.fillStyle = `rgba(255,193,46,${Math.max(0, p.vida * 2)})`; ctx.fillRect(p.x, p.y, 3, 3); });
    // mensageiro
    if (!(J.invul > 0 && Math.floor(J.invul * 12) % 2)) desenharCorredor(RUN.x, g + J.y);
  }

  function desenharObst(o, g) {
    const x = o.x, y = g - o.h;
    ctx.fillStyle = '#3FA9F5';
    if (o.tipo === 'coluna') {
      ctx.fillRect(x + 3, y + 6, o.w - 6, o.h - 10);
      ctx.fillRect(x, y, o.w, 6); ctx.fillRect(x, g - 4, o.w, 4);
      ctx.fillStyle = 'rgba(27,31,42,.25)';
      for (let k = 1; k < 3; k++) ctx.fillRect(x + 3 + k * (o.w - 6) / 3 - 1, y + 8, 2, o.h - 14);
    } else if (o.tipo === 'vaso') {
      ctx.beginPath();
      ctx.moveTo(x + 7, y); ctx.lineTo(x + o.w - 7, y);
      ctx.quadraticCurveTo(x + o.w + 4, y + o.h * .55, x + o.w - 6, g);
      ctx.lineTo(x + 6, g); ctx.quadraticCurveTo(x - 4, y + o.h * .55, x + 7, y);
      ctx.fill();
      ctx.fillStyle = 'rgba(27,31,42,.3)'; ctx.fillRect(x + 4, y + o.h * .45, o.w - 8, 3);
    } else {
      ctx.fillRect(x, y, o.w, o.h);
      ctx.fillStyle = 'rgba(27,31,42,.3)';
      ctx.fillRect(x, y + o.h / 2 - 1, o.w, 2); ctx.fillRect(x + o.w / 2 - 1, y, 2, o.h / 2);
    }
  }

  function desenharTocha(x, y) {
    const f = Math.sin(performance.now() / 90 + x) * 2;
    ctx.fillStyle = '#8A6200'; ctx.fillRect(x - 2, y + 4, 4, 14);
    ctx.fillStyle = '#FF7A59';
    ctx.beginPath(); ctx.ellipse(x, y, 6, 9 + f * .5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFC12E';
    ctx.beginPath(); ctx.ellipse(x, y + 2, 3, 5, 0, 0, Math.PI * 2); ctx.fill();
  }

  function desenharTorre(x, g) {
    const w = 70, h = 150, y = g - h;
    ctx.fillStyle = '#2F3A52'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#3FA9F5'; ctx.fillRect(x - 6, y - 8, w + 12, 8);
    for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) {
      ctx.fillStyle = (r + c + Math.floor(performance.now() / 300)) % 4 ? 'rgba(255,193,46,.25)' : '#FFC12E';
      ctx.fillRect(x + 8 + c * 11, y + 14 + r * 13, 8, 9);
    }
    desenharTocha(x + w / 2, y - 26);
  }

  function desenharCorredor(x, base) {
    const p = J.noChao ? Math.sin(J.passo) : 0.6;
    ctx.strokeStyle = '#F6F7F9'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    const quadril = base - 16, ombro = base - 32;
    ctx.beginPath();
    ctx.moveTo(x + 12, quadril); ctx.lineTo(x + 12 + p * 8, base);
    ctx.moveTo(x + 12, quadril); ctx.lineTo(x + 12 - p * 8, base);
    ctx.moveTo(x + 12, quadril); ctx.lineTo(x + 14, ombro);
    ctx.moveTo(x + 14, ombro + 3); ctx.lineTo(x + 22, ombro - 6);
    ctx.moveTo(x + 14, ombro + 3); ctx.lineTo(x + 6 - p * 4, ombro + 10);
    ctx.stroke();
    ctx.fillStyle = '#F6F7F9'; ctx.beginPath(); ctx.arc(x + 15, ombro - 8, 6, 0, Math.PI * 2); ctx.fill();
    desenharTocha(x + 23, ombro - 15);
  }

  // ================= HUD E TELAS =================
  function coracoes() {
    return Array.from({ length: VIDAS }, (_, i) => `<span class="rl-heart ${i < J.vidas ? '' : 'off'}">${icon('heart')}</span>`).join('');
  }
  function atualizarHUD() {
    const p = $('#mtPts'); if (!p) return;
    p.textContent = Math.round(J.pontos);
    $('#mtTochas').textContent = J.tochas;
    $('#mtTorre').textContent = J.torres;
    $('#mtVidas').innerHTML = coracoes();
  }

  function desenhar() {
    if (!raiz) return;
    const rec = lerRecorde();
    if (!J || J.fase === 'inicio') {
      raiz.innerHTML = `
        <div class="rl rl-intro mt">
          <div class="rl-logo mt-logo">${icon('flame')}</div>
          <h2>Mensageiro das Tochas</h2>
          <p>Corra pela Grécia antiga levando mensagens. Pule os obstáculos, recolha tochas e, em cada torre de sinais, resolva uma pergunta do Quadrado de Políbio.</p>
          <ul class="rl-rules">
            <li>${icon('arrow-up-right')}<span><b>Pular</b> — toque na tela, clique ou use Espaço / ↑</span></li>
            <li>${icon('grid-3x3')}<span><b>Torres de sinais</b> — acerte a pergunta para reacender uma vida e ganhar bônus</span></li>
            <li>${icon('heart')}<span><b>3 vidas</b> — bater num obstáculo ou errar na torre custa uma</span></li>
          </ul>
          <button class="btn rl-btn mt-btn" data-mt="jogar">${icon('play')}Correr</button>
          <p class="rl-rec">${icon('trophy')}Seu recorde: <b>${rec}</b></p>
        </div>`;
      return;
    }
    if (J.fase === 'fim') {
      raiz.innerHTML = `
        <div class="rl rl-fim mt">
          <p class="rl-over">Fim da corrida</p>
          ${J.novoRecorde ? `<span class="rl-badge">${icon('medal')}Novo recorde!</span>` : ''}
          <div class="rl-final">${J.pontos}</div>
          <p class="rl-sub">pontos</p>
          <div class="rl-stats">
            <div><b>${Math.round(J.dist / 10)}</b><span>metros</span></div>
            <div><b>${J.tochas}</b><span>tochas</span></div>
            <div><b>${J.acertos}/${J.torres}</b><span>torres acertadas</span></div>
            <div><b>${Math.max(rec, J.pontos)}</b><span>recorde</span></div>
          </div>
          <button class="btn rl-btn mt-btn" data-mt="jogar">${icon('rotate-ccw')}Correr de novo</button>
          <p class="rl-hint">ou pressione Enter</p>
        </div>`;
      return;
    }
    raiz.innerHTML = `
      <div class="rl mt mt-jogo">
        <div class="rl-hud">
          <div class="rl-score"><small>Pontos</small><b id="mtPts">0</b></div>
          <div class="rl-mid">
            <span class="rl-lvl">${icon('flame')}<b id="mtTochas">0</b></span>
            <span class="rl-lvl">Torre <b id="mtTorre">0</b></span>
          </div>
          <div class="rl-vidas" id="mtVidas"></div>
        </div>
        <div class="mt-stage">
          <canvas id="mtCanvas" aria-label="Corrida do mensageiro"></canvas>
          <div class="mt-tap">Toque para pular</div>
          <div class="mt-q" id="mtQ"></div>
        </div>
      </div>`;
    cv = $('#mtCanvas', raiz);
    ajustarCanvas();
    atualizarHUD();
  }

  function comecar() {
    cancelAnimationFrame(raf);
    J = novoJogo();
    desenhar();
    ultimo = performance.now();
    raf = requestAnimationFrame(loop);
  }

  // ================= API =================
  window.JogoPolibio = {
    recorde: lerRecorde,
    estado: () => J, // usado nos testes automáticos
    montar(el) {
      raiz = el; J = { fase: 'inicio' };
      desenhar();
      raiz.addEventListener('click', e => {
        const b = e.target.closest('[data-mt],.mt-cell,.mt-opt');
        if (!b) return;
        if (b.dataset.mt === 'jogar') comecar();
        else if (b.classList.contains('mt-cell')) tocarCelula(b);
        else escolherOpcao(b);
      });
      raiz.addEventListener('pointerdown', e => {
        if (e.target.closest('.mt-q, button')) return;
        if (e.target.closest('.mt-stage')) { e.preventDefault(); pular(); }
      });
      teclas = e => {
        if (!raiz || !document.body.contains(raiz) || document.querySelector('dialog[open]')) return;
        if (J.fase === 'jogando') {
          if (J.q && !J.q.respondida && J.q.tipo === 'opcoes' && /^[1-4]$/.test(e.key)) {
            const b = raiz.querySelectorAll('.mt-opt')[+e.key - 1]; if (b) escolherOpcao(b);
          } else if (e.key === ' ' || e.key === 'ArrowUp') { e.preventDefault(); pular(); }
        } else if (e.key === 'Enter') { e.preventDefault(); comecar(); }
      };
      document.addEventListener('keydown', teclas);
      onResize = () => { if (J && J.fase === 'jogando') ajustarCanvas(); };
      window.addEventListener('resize', onResize);
      // Pausa a corrida quando a aba fica escondida
      onVis = () => {
        if (!J || J.fase !== 'jogando' || J.q) return;
        J.pausa = document.hidden;
        ultimo = performance.now();
      };
      document.addEventListener('visibilitychange', onVis);
    },
    desmontar() {
      cancelAnimationFrame(raf);
      if (J && J.qRaf) cancelAnimationFrame(J.qRaf);
      if (teclas) document.removeEventListener('keydown', teclas);
      if (onResize) window.removeEventListener('resize', onResize);
      if (onVis) document.removeEventListener('visibilitychange', onVis);
      teclas = null; onResize = null; onVis = null; raiz = null; J = null; cv = null; ctx = null;
    },
  };
})();
