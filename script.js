/* ===== TARGET RUSH - Jogo de Precisão ===== */

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const overlay = document.getElementById('overlay');
const btnPlay = document.getElementById('btnPlay');
const overlayTitle = document.getElementById('overlayTitle');
const overlayMessage = document.getElementById('overlayMessage');
const overlayStats = document.getElementById('overlayStats');

// Elementos de UI
const elScore = document.getElementById('score');
const elTimer = document.getElementById('timer');
const elLevel = document.getElementById('level');
const elHighscore = document.getElementById('highscore');
const elLives = document.getElementById('lives');

// Estado do jogo
let gameState = 'menu'; // menu, playing, gameover
let score = 0;
let highscore = parseInt(localStorage.getItem('targetRushHighscore')) || 0;
let timeLeft = 30;
let level = 1;
let lives = 3;
let combo = 0;
let maxCombo = 0;
let hits = 0;
let misses = 0;
let gameTimer = null;
let targetTimer = null;
let particles = [];
let floatingTexts = [];
let targets = [];

// Configurações do alvo
const BASE_TARGET_RADIUS = 25;
const MIN_TARGET_RADIUS = 12;
let targetRadius = BASE_TARGET_RADIUS;
let targetLifetime = 1500; // ms
let spawnInterval = 1000; // ms

// Cores
const COLORS = {
    targetOuter: '#ff0050',
    targetMiddle: '#ffffff',
    targetInner: '#ff0050',
    targetGlow: 'rgba(255, 0, 80, 0.3)',
    bgGrid: 'rgba(255, 255, 255, 0.03)',
    particleHit: ['#ff0050', '#ff4080', '#ffd700', '#ffffff'],
    combo: '#ffd700'
};

// ===== INICIALIZAÇÃO =====

function init() {
    elHighscore.textContent = highscore;
    createBackgroundParticles();
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    canvas.addEventListener('mousedown', handleClick);
    canvas.addEventListener('touchstart', handleTouch, { passive: false });
    btnPlay.addEventListener('click', startGame);
    requestAnimationFrame(gameLoop);
}

function resizeCanvas() {
    const container = canvas.parentElement;
    const rect = container.getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = rect.height;
}

// ===== PARTICULAS DE FUNDO =====

function createBackgroundParticles() {
    const container = document.getElementById('particles');
    for (let i = 0; i < 30; i++) {
        const p = document.createElement('div');
        p.className = 'particle';
        p.style.left = Math.random() * 100 + '%';
        p.style.animationDuration = (5 + Math.random() * 10) + 's';
        p.style.animationDelay = (Math.random() * 5) + 's';
        p.style.width = (2 + Math.random() * 4) + 'px';
        p.style.height = p.style.width;
        container.appendChild(p);
    }
}

// ===== LOOP PRINCIPAL =====

function gameLoop() {
    if (gameState === 'playing') {
        update();
    }
    render();
    requestAnimationFrame(gameLoop);
}

function update() {
    // Atualiza partículas
    particles = particles.filter(p => p.life > 0);
    particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.life -= p.decay;
        p.vy += 0.05; // gravidade
    });

    // Atualiza textos flutuantes
    floatingTexts = floatingTexts.filter(t => t.life > 0);
    floatingTexts.forEach(t => {
        t.y -= 1.5;
        t.life -= t.decay;
        t.alpha = Math.max(0, t.life);
    });

    // Remove alvos expirados
    const now = Date.now();
    const oldLen = targets.length;
    targets = targets.filter(t => now - t.born < t.lifetime);
    if (targets.length < oldLen) {
        combo = 0;
    }
}

function render() {
    const w = canvas.width;
    const h = canvas.height;

    // Fundo com gradiente
    const gradient = ctx.createLinearGradient(0, 0, w, h);
    gradient.addColorStop(0, '#1a1a2e');
    gradient.addColorStop(1, '#16213e');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);

    // Grid sutil
    ctx.strokeStyle = COLORS.bgGrid;
    ctx.lineWidth = 1;
    const gridSize = 40;
    for (let x = 0; x < w; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
    }
    for (let y = 0; y < h; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
    }

    // Partículas
    particles.forEach(p => {
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
    });
    ctx.globalAlpha = 1;

    // Alvos
    targets.forEach(t => {
        const age = Date.now() - t.born;
        const progress = age / t.lifetime;
        const pulse = 1 + Math.sin(progress * Math.PI * 4) * 0.08;
        const currentRadius = t.radius * pulse;
        const alpha = progress > 0.7 ? 1 - (progress - 0.7) / 0.3 : 1;

        ctx.globalAlpha = alpha;

        // Glow
        const glow = ctx.createRadialGradient(t.x, t.y, 0, t.x, t.y, currentRadius + 15);
        glow.addColorStop(0, COLORS.targetGlow);
        glow.addColorStop(1, 'transparent');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(t.x, t.y, currentRadius + 15, 0, Math.PI * 2);
        ctx.fill();

        // Círculo externo
        ctx.fillStyle = COLORS.targetOuter;
        ctx.beginPath();
        ctx.arc(t.x, t.y, currentRadius, 0, Math.PI * 2);
        ctx.fill();

        // Círculo do meio
        ctx.fillStyle = COLORS.targetMiddle;
        ctx.beginPath();
        ctx.arc(t.x, t.y, currentRadius * 0.65, 0, Math.PI * 2);
        ctx.fill();

        // Círculo interno
        ctx.fillStyle = COLORS.targetInner;
        ctx.beginPath();
        ctx.arc(t.x, t.y, currentRadius * 0.35, 0, Math.PI * 2);
        ctx.fill();

        // Centro brilhante
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(t.x, t.y, currentRadius * 0.15, 0, Math.PI * 2);
        ctx.fill();

        // Anel de tempo
        ctx.strokeStyle = 'rgba(255,255,255,0.3)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(t.x, t.y, currentRadius + 5, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
        ctx.stroke();
    });
    ctx.globalAlpha = 1;

    // Textos flutuantes
    floatingTexts.forEach(t => {
        ctx.globalAlpha = t.alpha;
        ctx.font = `bold ${t.size}px Orbitron, sans-serif`;
        ctx.fillStyle = t.color;
        ctx.textAlign = 'center';
        ctx.shadowColor = t.color;
        ctx.shadowBlur = 10;
        ctx.fillText(t.text, t.x, t.y);
        ctx.shadowBlur = 0;
    });
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
}

// ===== LÓGICA DO JOGO =====

function startGame() {
    gameState = 'playing';
    score = 0;
    timeLeft = 30;
    level = 1;
    lives = 3;
    combo = 0;
    maxCombo = 0;
    hits = 0;
    misses = 0;
    targetRadius = BASE_TARGET_RADIUS;
    targetLifetime = 1500;
    spawnInterval = 1000;
    targets = [];
    particles = [];
    floatingTexts = [];

    updateUI();
    overlay.classList.add('hidden');

    // Timer principal
    gameTimer = setInterval(() => {
        timeLeft--;
        if (timeLeft <= 0) {
            endGame();
        } else if (timeLeft % 10 === 0) {
            levelUp();
        }
        updateUI();
    }, 1000);

    // Spawner de alvos
    spawnTarget();
    targetTimer = setInterval(spawnTarget, spawnInterval);
}

function spawnTarget() {
    const margin = targetRadius + 10;
    const target = {
        x: margin + Math.random() * (canvas.width - margin * 2),
        y: margin + Math.random() * (canvas.height - margin * 2),
        radius: targetRadius,
        born: Date.now(),
        lifetime: targetLifetime
    };
    targets.push(target);
}

function levelUp() {
    level++;
    targetLifetime = Math.max(600, targetLifetime - 100);
    spawnInterval = Math.max(400, spawnInterval - 80);
    targetRadius = Math.max(MIN_TARGET_RADIUS, targetRadius - 1.5);

    clearInterval(targetTimer);
    targetTimer = setInterval(spawnTarget, spawnInterval);

    showFloatingText(canvas.width / 2, canvas.height / 2, `NÍVEL ${level}!`, '#ffd700', 28);
}

function handleClick(e) {
    if (gameState !== 'playing') return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    processShot(x, y);
}

function handleTouch(e) {
    e.preventDefault();
    if (gameState !== 'playing') return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const touch = e.touches[0];
    const x = (touch.clientX - rect.left) * scaleX;
    const y = (touch.clientY - rect.top) * scaleY;

    processShot(x, y);
}

function processShot(x, y) {
    let hit = false;

    for (let i = targets.length - 1; i >= 0; i--) {
        const t = targets[i];
        const dist = Math.sqrt((x - t.x) ** 2 + (y - t.y) ** 2);

        if (dist <= t.radius) {
            hit = true;
            hits++;
            combo++;
            if (combo > maxCombo) maxCombo = combo;

            // Pontuação baseada no combo
            const basePoints = 10;
            const comboMultiplier = Math.min(combo, 10);
            const points = basePoints * comboMultiplier;
            score += points;

            // Efeito de partículas
            createExplosion(t.x, t.y, COLORS.particleHit);

            // Texto flutuante
            let text = `+${points}`;
            let color = '#fff';
            let size = 18;
            if (combo >= 3) {
                text = `+${points} x${combo} COMBO!`;
                color = '#ffd700';
                size = 22;
            }
            showFloatingText(t.x, t.y - 20, text, color, size);

            // Remove o alvo
            targets.splice(i, 1);
            break;
        }
    }

    if (!hit) {
        misses++;
        combo = 0;
        lives--;
        showFloatingText(x, y, '❌', '#ff4444', 20);

        // Efeito de erro
        canvas.style.animation = 'shake 0.3s ease';
        setTimeout(() => canvas.style.animation = '', 300);

        if (lives <= 0) {
            endGame();
        }
    }

    updateUI();
}

function createExplosion(x, y, colors) {
    for (let i = 0; i < 15; i++) {
        const angle = (Math.PI * 2 / 15) * i + Math.random() * 0.5;
        const speed = 2 + Math.random() * 4;
        particles.push({
            x: x,
            y: y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 1,
            decay: 0.02 + Math.random() * 0.02,
            size: 2 + Math.random() * 4,
            color: colors[Math.floor(Math.random() * colors.length)]
        });
    }
}

function showFloatingText(x, y, text, color, size) {
    floatingTexts.push({
        x: x,
        y: y,
        text: text,
        color: color,
        size: size,
        life: 1,
        alpha: 1,
        decay: 0.015
    });
}

function endGame() {
    gameState = 'gameover';
    clearInterval(gameTimer);
    clearInterval(targetTimer);

    if (score > highscore) {
        highscore = score;
        localStorage.setItem('targetRushHighscore', highscore);
    }

    overlayTitle.textContent = score >= highscore && score > 0 ? '🏆 NOVO RECORDE!' : 'FIM DE JOGO';
    overlayMessage.textContent = score >= highscore && score > 0
        ? `Parabéns! Você alcançou ${score} pontos!`
        : `Você fez ${score} pontos. Tente bater seu recorde!`;

    overlayStats.innerHTML = `
        <div class="overlay-stat">
            <span class="os-label">Pontuação</span>
            <span class="os-value">${score}</span>
        </div>
        <div class="overlay-stat">
            <span class="os-label">Maior Combo</span>
            <span class="os-value">x${maxCombo}</span>
        </div>
        <div class="overlay-stat">
            <span class="os-label">Acertos</span>
            <span class="os-value">${hits}</span>
        </div>
        <div class="overlay-stat">
            <span class="os-label">Nível</span>
            <span class="os-value">${level}</span>
        </div>
    `;

    btnPlay.textContent = '▶ JOGAR NOVAMENTE';
    overlay.classList.remove('hidden');
    updateUI();
}

function updateUI() {
    elScore.textContent = score;
    elTimer.textContent = timeLeft;
    elLevel.textContent = level;
    elHighscore.textContent = highscore;

    const hearts = '❤️'.repeat(Math.max(0, lives));
    elLives.textContent = hearts || '💀';

    // Animação de pop nos números
    [elScore, elTimer, elLevel].forEach(el => {
        el.classList.remove('pop');
        void el.offsetWidth;
        el.classList.add('pop');
    });
}

// ===== CSS DINÂMICO PARA SHAKE =====
const shakeStyle = document.createElement('style');
shakeStyle.textContent = `
@keyframes shake {
    0%, 100% { transform: translateX(0); }
    20% { transform: translateX(-8px); }
    40% { transform: translateX(8px); }
    60% { transform: translateX(-4px); }
    80% { transform: translateX(4px); }
}
`;
document.head.appendChild(shakeStyle);

// ===== INICIAR =====
init();
