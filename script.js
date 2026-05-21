/**
 * Come mais, Rapunzel! — script.js
 * Jogo casual: clique nas comidas que caem
 * Meta: 10 pontos → tela de vitória fofa
 */

// ═══════════════════════════════════════
//  CONFIGURAÇÕES
// ═══════════════════════════════════════
const CONFIG = {
  goal:           10,          // pontos para ganhar
  spawnInterval:  1100,        // ms entre cada comida (inicial)
  minFallDuration: 2400,       // ms mínimo para cair
  maxFallDuration: 4000,       // ms máximo (nível 1)
  maxItems:       12,          // máximo de itens simultâneos
};

const FOODS = ['🍕','🍔','🍟','🍓','🍩','🍜','🍪','🌮','🧁','🍣','🥐','🫐'];

// Frases motivacionais mostradas ao clicar
const PHRASES = [
  'Boa, mais uma! 😋',
  'Orgulho de você 💛',
  'Continue assim! 🌟',
  'Que delícia né? 🤤',
  'Você consegue! 💪',
  'Mais um pouquinho 💖',
  'Isso aí Rapunzel! 🎉',
  'Tá gostoso? 😄',
  'Uma de cada vez! 🍀',
  'Que princesa fome! 👑',
];

// ═══════════════════════════════════════
//  ESTADO DO JOGO
// ═══════════════════════════════════════
let score        = 0;
let level        = 1;
let gameRunning  = false;
let spawnTimer   = null;
let phraseTimer  = null;
let activeItems  = 0;   // contador de itens na tela

// ═══════════════════════════════════════
//  ÁUDIO (Web Audio API — tom simples)
// ═══════════════════════════════════════
let audioCtx = null;

function getAudioCtx() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); }
    catch(_) {}
  }
  return audioCtx;
}

/**
 * Toca um bip curto e fofo
 * @param {number} freq  - frequência (Hz)
 * @param {number} dur   - duração (s)
 * @param {'sine'|'triangle'} type
 */
function playTone(freq = 660, dur = 0.12, type = 'sine') {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const osc  = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  gain.gain.setValueAtTime(0.18, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + dur);
}

/** Fanfarra de vitória */
function playWin() {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const notes = [523, 659, 784, 1047]; // C E G C8
  notes.forEach((f, i) => {
    setTimeout(() => playTone(f, 0.22, 'triangle'), i * 130);
  });
}

// ═══════════════════════════════════════
//  NAVEGAÇÃO DE TELAS
// ═══════════════════════════════════════
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}

// ═══════════════════════════════════════
//  DECORAÇÃO DE FUNDO (tela inicial)
// ═══════════════════════════════════════
function buildBgSparkles() {
  const container = document.getElementById('bg-sparkles');
  const colors = ['#ffb3c6','#ffd6a5','#ffe680','#e8d5f5','#c7f2e0'];
  for (let i = 0; i < 18; i++) {
    const span = document.createElement('span');
    const size = 14 + Math.random() * 40;
    const color = colors[Math.floor(Math.random() * colors.length)];
    span.style.cssText = `
      width: ${size}px; height: ${size}px;
      background: ${color};
      left: ${Math.random() * 100}%;
      animation-duration: ${5 + Math.random() * 7}s;
      animation-delay: ${Math.random() * 6}s;
    `;
    container.appendChild(span);
  }
}

// ═══════════════════════════════════════
//  INÍCIO DO JOGO
// ═══════════════════════════════════════
function startGame() {
  // Resetar estado
  score       = 0;
  level       = 1;
  gameRunning = true;
  activeItems = 0;

  // Limpar área de jogo
  document.getElementById('game-area').innerHTML = '';
  document.getElementById('rapunzel-char').innerHTML =
    '<div class="rapunzel-face">👧</div><div class="rapunzel-hair">🟡</div>';

  updateHUD();
  showScreen('screen-game');

  // Iniciar spawn
  scheduleSpawn();
}

// ═══════════════════════════════════════
//  SPAWN DE COMIDAS
// ═══════════════════════════════════════
function scheduleSpawn() {
  if (!gameRunning) return;
  // Intervalo diminui conforme pontuação (fica mais rápido)
  const interval = Math.max(600, CONFIG.spawnInterval - score * 40);
  spawnTimer = setTimeout(() => {
    if (gameRunning && activeItems < CONFIG.maxItems) spawnFood();
    scheduleSpawn();
  }, interval);
}

function spawnFood() {
  const area  = document.getElementById('game-area');
  const areaW = area.offsetWidth;

  const emoji = FOODS[Math.floor(Math.random() * FOODS.length)];
  const el    = document.createElement('div');
  el.classList.add('food-item');
  el.textContent = emoji;

  // Posição horizontal aleatória com margem
  const margin = 40;
  const left   = margin + Math.random() * (areaW - margin * 2);
  el.style.left = left + 'px';

  // Duração da queda — fica mais rápido em níveis maiores
  const speedFactor = 1 - (level - 1) * 0.08;
  const fallDur = (
    CONFIG.minFallDuration +
    Math.random() * (CONFIG.maxFallDuration - CONFIG.minFallDuration)
  ) * Math.max(0.55, speedFactor);

  // Rotação leve aleatória
  const spinDeg = (Math.random() > 0.5 ? 1 : -1) * (20 + Math.random() * 60);
  el.style.animationName     = 'fall';
  el.style.animationDuration = fallDur + 'ms';
  el.style.animationTimingFunction = 'linear';

  // Pequena oscilação lateral inline via keyframes de transform
  el.style.setProperty('--spin', spinDeg + 'deg');

  area.appendChild(el);
  activeItems++;

  // Evento de clique
  el.addEventListener('click', () => onFoodClick(el), { once: true });

  // Remove quando sai da tela
  el.addEventListener('animationend', () => {
    if (el.parentNode) {
      el.parentNode.removeChild(el);
      activeItems = Math.max(0, activeItems - 1);
    }
  });
}

// ═══════════════════════════════════════
//  CLIQUE NA COMIDA
// ═══════════════════════════════════════
function onFoodClick(el) {
  if (!gameRunning) return;

  // Som de clique
  playTone(880, 0.1, 'sine');
  setTimeout(() => playTone(1100, 0.08), 80);

  // Animação de pop no item
  el.classList.add('clicked');

  // Partícula de +1
  spawnScorePop(el);

  // Pontuação
  score++;
  activeItems = Math.max(0, activeItems - 1);

  // Atualizar nível
  level = Math.floor(score / 3) + 1;

  updateHUD();
  showPhrase();

  // Verificar vitória
  if (score >= CONFIG.goal) {
    setTimeout(winGame, 400);
    return;
  }

  // Remover item após animação
  setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 360);
}

// ═══════════════════════════════════════
//  PARTÍCULA DE SCORE (+1)
// ═══════════════════════════════════════
function spawnScorePop(el) {
  const area  = document.getElementById('game-area');
  const rect  = el.getBoundingClientRect();
  const aRect = area.getBoundingClientRect();

  const pop = document.createElement('div');
  pop.classList.add('score-pop');
  pop.textContent = '+1 💕';
  pop.style.left = (rect.left - aRect.left + rect.width / 2 - 24) + 'px';
  pop.style.top  = (rect.top  - aRect.top) + 'px';

  area.appendChild(pop);
  pop.addEventListener('animationend', () => pop.remove());
}

// ═══════════════════════════════════════
//  FRASES MOTIVACIONAIS
// ═══════════════════════════════════════
function showPhrase() {
  clearTimeout(phraseTimer);
  const box = document.getElementById('phrase-box');
  box.textContent = PHRASES[Math.floor(Math.random() * PHRASES.length)];
  box.classList.remove('hidden');

  // Reaplicar animação
  box.style.animation = 'none';
  box.offsetHeight; // reflow
  box.style.animation = 'popIn 0.3s ease';

  phraseTimer = setTimeout(() => box.classList.add('hidden'), 2200);
}

// ═══════════════════════════════════════
//  ATUALIZAR HUD
// ═══════════════════════════════════════
function updateHUD() {
  document.getElementById('score-display').textContent  = score;
  document.getElementById('level-display').textContent  = level;
  document.getElementById('progress-text').textContent  = `${score} / ${CONFIG.goal}`;
  document.getElementById('progress-fill').style.width  = `${(score / CONFIG.goal) * 100}%`;
}

// ═══════════════════════════════════════
//  FIM DE JOGO — VITÓRIA
// ═══════════════════════════════════════
function winGame() {
  gameRunning = false;
  clearTimeout(spawnTimer);
  clearTimeout(phraseTimer);
  playWin();
  launchConfetti();
  showScreen('screen-win');
}

// ═══════════════════════════════════════
//  CONFETTI / CORAÇÕES
// ═══════════════════════════════════════
function launchConfetti() {
  const area   = document.getElementById('confetti-area');
  area.innerHTML = '';
  const pieces = ['💖','🌸','✨','🍓','💛','🌺','💕','⭐','🎉','🍀'];

  for (let i = 0; i < 40; i++) {
    const p   = document.createElement('div');
    p.classList.add('confetti-piece');
    p.textContent = pieces[Math.floor(Math.random() * pieces.length)];
    p.style.left     = Math.random() * 100 + 'vw';
    p.style.fontSize = (1 + Math.random() * 1.2) + 'rem';
    const dur = 2.5 + Math.random() * 2.5;
    p.style.animationDuration = dur + 's';
    p.style.animationDelay   = Math.random() * 1.5 + 's';
    area.appendChild(p);
    p.addEventListener('animationend', () => p.remove());
  }
}

// ═══════════════════════════════════════
//  BOTÕES
// ═══════════════════════════════════════
document.getElementById('btn-start').addEventListener('click', () => {
  playTone(660, 0.1);
  startGame();
});

document.getElementById('btn-replay').addEventListener('click', () => {
  playTone(660, 0.1);
  document.getElementById('confetti-area').innerHTML = '';
  startGame();
});

// ═══════════════════════════════════════
//  INICIALIZAÇÃO
// ═══════════════════════════════════════
buildBgSparkles();
showScreen('screen-start');
