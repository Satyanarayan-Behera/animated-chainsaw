// Animated Chainsaw — Pong with procedural audio + FX
(() => {
  // Canvas setup
  const canvas = document.getElementById('game');
  const fxCanvas = document.getElementById('fx');
  const ctx = canvas.getContext('2d');
  const fx = fxCanvas.getContext('2d');

  const restartBtn = document.getElementById('restartBtn');
  const aiToggle = document.getElementById('aiToggle');
  const scoreEl = document.getElementById('score');
  const muteBtn = document.getElementById('muteBtn');

  const W = canvas.width;
  const H = canvas.height;

  // Game settings
  const PADDLE_W = 12;
  const PADDLE_H = 90;
  const PADDLE_SPEED = 6;
  const BALL_RADIUS = 8;
  const INITIAL_BALL_SPEED = 5;
  const SPEED_INCREASE = 1.03;
  const WIN_SCORE = 10;

  const state = {
    leftScore: 0,
    rightScore: 0,
    playing: true,
    paused: false,
    winner: null,
    ai: false
  };

  const leftPaddle = { x: 20, y: (H - PADDLE_H) / 2, w: PADDLE_W, h: PADDLE_H, dy: 0 };
  const rightPaddle = { x: W - 20 - PADDLE_W, y: (H - PADDLE_H) / 2, w: PADDLE_W, h: PADDLE_H, dy: 0 };
  const ball = { x: W / 2, y: H / 2, r: BALL_RADIUS, speed: INITIAL_BALL_SPEED, vx: INITIAL_BALL_SPEED, vy: 0 };

  // Input
  const keys = {};
  window.addEventListener('keydown', e => {
    keys[e.key.toLowerCase()] = true;
    if (e.key === ' ') { state.paused = !state.paused; }
    // first user gesture to unlock audio on many browsers
    if (!audioManager.initialized) audioManager.initOnUserGesture();
  });
  window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });

  restartBtn.addEventListener('click', resetGame);
  aiToggle.addEventListener('change', () => { state.ai = aiToggle.checked; });
  muteBtn.addEventListener('click', () => {
    audioManager.toggleMute();
    updateMuteButton();
  });

  // Score UI
  function updateScoreUI() { scoreEl.textContent = `${state.leftScore} : ${state.rightScore}`; }
  updateScoreUI();

  // Clamp helper
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  // FX: particles + screen shake
  const particles = [];
  let shakeTimer = 0;
  let shakeIntensity = 0;

  function spawnParticles(x, y, color = '#00e5a8', count = 18) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = Math.random() * 3 + 2;
      particles.push({
        x, y,
        vx: Math.cos(a) * (Math.random() * 4 + 1),
        vy: Math.sin(a) * (Math.random() * 4 + 1),
        life: Math.random() * 60 + 40,
        size: Math.random() * 3 + 1,
        color,
      });
    }
  }

  function updateParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.vy += 0.12; // gravity
      p.x += p.vx;
      p.y += p.vy;
      p.life--;
      p.size *= 0.99;
      if (p.life <= 0 || p.size < 0.2) particles.splice(i, 1);
    }
  }

  function drawParticles() {
    fx.save();
    fx.globalCompositeOperation = 'lighter';
    for (const p of particles) {
      fx.fillStyle = p.color;
      fx.beginPath();
      fx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      fx.fill();
    }
    fx.restore();
  }

  function triggerShake(intensity = 6, duration = 12) {
    shakeIntensity = intensity;
    shakeTimer = duration;
  }

  // Ball/paddle collision helper (AABB vs circle)
  function paddleHit(paddle) {
    const closestX = clamp(ball.x, paddle.x, paddle.x + paddle.w);
    const closestY = clamp(ball.y, paddle.y, paddle.y + paddle.h);
    const dx = ball.x - closestX;
    const dy = ball.y - closestY;
    return dx * dx + dy * dy <= ball.r * ball.r;
  }

  function reflectFromPaddle(paddle) {
    const relativeIntersectY = (ball.y - (paddle.y + paddle.h / 2)) / (paddle.h / 2);
    const maxBounceAngle = (5 * Math.PI) / 12;
    const bounceAngle = relativeIntersectY * maxBounceAngle;
    const direction = (paddle === leftPaddle) ? 1 : -1;
    ball.speed *= SPEED_INCREASE;
    ball.vx = direction * ball.speed * Math.cos(bounceAngle);
    ball.vy = ball.speed * Math.sin(bounceAngle);

    // spawn particles and SFX
    spawnParticles(ball.x, ball.y, '#ffde59', 20);
    triggerShake(4, 8);
    audioManager.playHit();
  }

  // Game reset & ball serve
  function resetBall(servingToRight = Math.random() > 0.5) {
    ball.x = W / 2; ball.y = H / 2;
    ball.speed = INITIAL_BALL_SPEED;
    const angle = (Math.random() * Math.PI / 4) - (Math.PI / 8);
    ball.vx = (servingToRight ? 1 : -1) * ball.speed * Math.cos(angle);
    ball.vy = ball.speed * Math.sin(angle);
  }

  function resetGame() {
    state.leftScore = 0; state.rightScore = 0; state.playing = true; state.winner = null;
    leftPaddle.y = rightPaddle.y = (H - PADDLE_H) / 2;
    resetBall();
    updateScoreUI();
    spawnParticles(W/2, H/2, '#00e5a8', 40);
    audioManager.playRestart();
  }

  function checkWin() {
    if (state.leftScore >= WIN_SCORE) {
      state.playing = false; state.winner = 'Left Player';
      onWin('Left');
    } else if (state.rightScore >= WIN_SCORE) {
      state.playing = false; state.winner = 'Right Player';
      onWin('Right');
    }
  }

  // Win/Loss visual + audio
  function onWin(side) {
    // big particle explosion & confetti
    const color = side === 'Left' ? '#00e5a8' : '#ff6b6b';
    for (let i = 0; i < 6; i++) {
      spawnParticles(W/2, H/2, color, 40);
    }
    triggerShake(10, 30);
    audioManager.playWin();
  }

  // AI simple follow
  function aiStep() {
    const targetY = ball.y - (rightPaddle.h / 2);
    const diff = targetY - rightPaddle.y;
    const aiSpeed = PADDLE_SPEED * 0.95;
    if (Math.abs(diff) > aiSpeed) rightPaddle.y += Math.sign(diff) * aiSpeed;
    else rightPaddle.y = targetY;
    rightPaddle.y = clamp(rightPaddle.y, 0, H - rightPaddle.h);
  }

  // Update loop
  function update() {
    if (state.paused || !state.playing) return;

    // player input
    leftPaddle.dy = 0;
    if (keys['w']) leftPaddle.dy = -PADDLE_SPEED;
    if (keys['s']) leftPaddle.dy = PADDLE_SPEED;
    rightPaddle.dy = 0;
    if (!state.ai) {
      if (keys['arrowup']) rightPaddle.dy = -PADDLE_SPEED;
      if (keys['arrowdown']) rightPaddle.dy = PADDLE_SPEED;
    }

    leftPaddle.y = clamp(leftPaddle.y + leftPaddle.dy, 0, H - leftPaddle.h);
    if (!state.ai) rightPaddle.y = clamp(rightPaddle.y + rightPaddle.dy, 0, H - rightPaddle.h);

    if (state.ai) aiStep();

    // ball physics
    ball.x += ball.vx; ball.y += ball.vy;

    if (ball.y - ball.r <= 0) { ball.y = ball.r; ball.vy = -ball.vy; audioManager.playWall(); }
    else if (ball.y + ball.r >= H) { ball.y = H - ball.r; ball.vy = -ball.vy; audioManager.playWall(); }

    // collisions
    if (ball.vx < 0 && paddleHit(leftPaddle)) {
      ball.x = leftPaddle.x + leftPaddle.w + ball.r;
      reflectFromPaddle(leftPaddle);
    }
    if (ball.vx > 0 && paddleHit(rightPaddle)) {
      ball.x = rightPaddle.x - ball.r;
      reflectFromPaddle(rightPaddle);
    }

    // scoring
    if (ball.x + ball.r < 0) {
      state.rightScore += 1; updateScoreUI(); checkWin(); resetBall(true); audioManager.playScore(); spawnParticles(50, H/2, '#ff6b6b', 28);
    } else if (ball.x - ball.r > W) {
      state.leftScore += 1; updateScoreUI(); checkWin(); resetBall(false); audioManager.playScore(); spawnParticles(W-50, H/2, '#00e5a8', 28);
    }

    // update fx
    updateParticles();
    if (shakeTimer > 0) { shakeTimer--; if (shakeTimer === 0) { shakeIntensity = 0; } }
  }

  // Drawing
  function drawNet() {
    const segH = 12;
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let y = 0; y < H; y += segH * 2) {
      ctx.fillRect(W / 2 - 1, y, 2, segH);
    }
  }

  function draw() {
    // apply screen shake
    let shakeX = 0, shakeY = 0;
    if (shakeTimer > 0 && shakeIntensity > 0) {
      const s = (shakeTimer / 6);
      shakeX = (Math.random() - 0.5) * shakeIntensity * s;
      shakeY = (Math.random() - 0.5) * shakeIntensity * s;
    }

    ctx.save();
    ctx.clearRect(0, 0, W, H);
    ctx.translate(shakeX, shakeY);

    // background panel
    ctx.fillStyle = '#081426';
    ctx.fillRect(0, 0, W, H);

    // net
    drawNet();

    // paddles
    ctx.fillStyle = '#00e5a8';
    roundRect(ctx, leftPaddle.x, leftPaddle.y, leftPaddle.w, leftPaddle.h, 6);
    roundRect(ctx, rightPaddle.x, rightPaddle.y, rightPaddle.w, rightPaddle.h, 6);

    // ball
    ctx.beginPath();
    ctx.fillStyle = '#ffffff';
    ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
    ctx.fill();

    // scoreboard panel
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(12, 12, 140, 34);
    ctx.fillRect(W - 152, 12, 140, 34);

    ctx.font = '16px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#00e5a8';
    ctx.fillText(`Left: ${state.leftScore}`, 20, 35);
    ctx.fillText(`Right: ${state.rightScore}`, W - 140, 35);

    if (state.paused) drawCenteredText('Paused', '20px bold system-ui', '#ffffff');

    if (!state.playing && state.winner) {
      drawCenteredText(`${state.winner} wins!`, '28px bold system-ui', '#ffde59');
      drawCenteredText('Click Restart to play again', '14px system-ui', 'rgba(255,255,255,0.7)', 36);
    }

    ctx.restore();

    // fx canvas (particles)
    fx.clearRect(0, 0, W, H);
    drawParticles();
  }

  function drawCenteredText(text, font = '20px system-ui', color = '#fff', yoffset = 0) {
    ctx.save();
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.fillText(text, W / 2, H / 2 + yoffset);
    ctx.restore();
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    ctx.fill();
  }

  // Canvas click restart behavior
  canvas.addEventListener('click', () => {
    if (!state.playing) resetGame();
    if (!audioManager.initialized) audioManager.initOnUserGesture();
  });

  // MAIN LOOP
  function loop() {
    update();
    draw();
    requestAnimationFrame(loop);
  }

  // ---------- Procedural Audio Manager ----------
  const audioManager = {
    ctx: null,
    master: null,
    bgmGain: null,
    sfxGain: null,
    initialized: false,
    muted: false,
    bgmInterval: null,

    initOnUserGesture() {
      if (this.initialized) return;
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.9;
        this.master.connect(this.ctx.destination);

        this.bgmGain = this.ctx.createGain();
        this.bgmGain.gain.value = 0.35;
        this.bgmGain.connect(this.master);

        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = 0.9;
        this.sfxGain.connect(this.master);

        this.initialized = true;
        this.muted = (localStorage.getItem('acs_muted') === '1');
        if (this.muted) this.setMuted(true);

        // start ambient BGM loop
        this.startBgm();

      } catch (e) {
        console.warn('Audio init failed', e);
        this.initialized = false;
      }
    },

    startBgm() {
      if (!this.initialized) return;
      // A minimal looping ambient BGM using two oscillators and a slow LFO
      const ctx = this.ctx;
      const bgmNode = ctx.createGain();
      bgmNode.gain.value = 0.6;
      bgmNode.connect(this.bgmGain);

      // We'll schedule small musical motifs at intervals using setInterval
      const playMotif = () => {
        const t0 = ctx.currentTime;
        // chord-ish pad
        const freqs = [220, 277.18, 329.63]; // A3, C#4, E4-ish
        freqs.forEach((f, i) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = i === 1 ? 'sine' : 'triangle';
          osc.frequency.value = f * (Math.random() * 0.03 + 0.985); // slight detune
          g.gain.value = 0.0001;
          osc.connect(g);
          g.connect(bgmNode);

          const dur = 1.6 + Math.random() * 0.8;
          g.gain.setValueAtTime(0.0001, t0);
          g.gain.exponentialRampToValueAtTime(0.06, t0 + 0.06);
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

          osc.start(t0);
          osc.stop(t0 + dur + 0.05);
        });

        // a light pluck on top
        const pluck = ctx.createOscillator();
        const pg = ctx.createGain();
        pluck.type = 'sine';
        pluck.frequency.value = 880 * (Math.random() > 0.5 ? 1 : 0.5); // A5 or A4
        pg.gain.value = 0.0001;
        pluck.connect(pg); pg.connect(bgmNode);
        pg.gain.setValueAtTime(0.0001, t0);
        pg.gain.exponentialRampToValueAtTime(0.12, t0 + 0.01);
        pg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.25);
        pluck.start(t0);
        pluck.stop(t0 + 0.3);
      };

      // start motif loop
      playMotif();
      this.bgmInterval = setInterval(playMotif, 1700 + Math.random() * 800);
      // store node to allow stopping if needed
      this._bgmNode = bgmNode;
    },

    stopBgm() {
      if (this.bgmInterval) { clearInterval(this.bgmInterval); this.bgmInterval = null; }
      if (this._bgmNode) { try { this._bgmNode.disconnect(); } catch (e) {} this._bgmNode = null; }
    },

    setMuted(v) {
      this.muted = v;
      if (this.master) this.master.gain.value = v ? 0 : 0.9;
      localStorage.setItem('acs_muted', v ? '1' : '0');
    },

    toggleMute() { this.setMuted(!this.muted); },

    playHit() {
      if (!this.initialized) return;
      const ctx = this.ctx;
      const t0 = ctx.currentTime;
      const osc = ctx.createOscillator(); const g = ctx.createGain();
      osc.type = 'square'; osc.frequency.value = 380 + Math.random() * 80;
      g.gain.value = 0.0001;
      osc.connect(g); g.connect(this.sfxGain);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.6, t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.18);
      osc.start(t0); osc.stop(t0 + 0.2);
    },

    playScore() {
      if (!this.initialized) return;
      const ctx = this.ctx;
      const t0 = ctx.currentTime;
      const freqs = [300, 380, 480];
      freqs.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = f * Math.pow(1.08, i);
        g.gain.value = 0.0001;
        osc.connect(g); g.connect(this.sfxGain);
        g.gain.setValueAtTime(0.0001, t0 + i * 0.02);
        g.gain.exponentialRampToValueAtTime(0.28, t0 + i * 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22 + i * 0.03);
        osc.start(t0 + i * 0.02);
        osc.stop(t0 + 0.26 + i * 0.03);
      });
    },

    playWall() {
      if (!this.initialized) return;
      const ctx = this.ctx;
      const t0 = ctx.currentTime;
      const osc = ctx.createOscillator(); const g = ctx.createGain();
      osc.type = 'sawtooth'; osc.frequency.value = 120 + Math.random() * 80;
      g.gain.value = 0.0001;
      osc.connect(g); g.connect(this.sfxGain);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.28, t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.18);
      osc.start(t0); osc.stop(t0 + 0.22);
    },

    playWin() {
      if (!this.initialized) return;
      const ctx = this.ctx;
      const t0 = ctx.currentTime;
      // big descending chord
      const freqs = [880, 660, 440];
      freqs.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = i === 1 ? 'triangle' : 'sawtooth';
        osc.frequency.value = f;
        g.gain.value = 0.0001;
        osc.connect(g); g.connect(this.sfxGain);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.9, t0 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.6);
        osc.start(t0);
        osc.frequency.exponentialRampToValueAtTime(f * 0.5, t0 + 1.6);
        osc.stop(t0 + 1.7);
      });
    },

    playRestart() {
      if (!this.initialized) return;
      const ctx = this.ctx;
      const t0 = ctx.currentTime;
      const osc = ctx.createOscillator(); const g = ctx.createGain();
      osc.type = 'sine'; osc.frequency.value = 520;
      g.gain.value = 0.0001;
      osc.connect(g); g.connect(this.sfxGain);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.25, t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.2);
      osc.start(t0); osc.stop(t0 + 0.24);
    }
  };

  function updateMuteButton() {
    if (audioManager.muted) { muteBtn.textContent = '🔇'; muteBtn.classList.add('muted'); }
    else { muteBtn.textContent = '🔊'; muteBtn.classList.remove('muted'); }
  }
  updateMuteButton();

  // Initialize everything
  resetGame();
  loop();

  // expose click restart by clicking canvas area when paused/won
  canvas.addEventListener('click', () => { if (!state.playing) resetGame(); });

  // Ensure fx canvas matches size (in case of high-DPI adjustments later)
  function resizeCanvases() {
    fxCanvas.width = canvas.width; fxCanvas.height = canvas.height;
  }
  resizeCanvases();

  // Save mute preference on unload
  window.addEventListener('beforeunload', () => {
    localStorage.setItem('acs_muted', audioManager.muted ? '1' : '0');
  });

  // Start audio later if the user interacts (some browsers require gesture)
  // If the user hasn't interacted yet, audioManager.initialized is false.
  // We already call audioManager.initOnUserGesture on first keydown/click.

  // End of script
})();
