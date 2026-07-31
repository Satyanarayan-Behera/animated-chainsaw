// Simple Pong game
(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');

  const restartBtn = document.getElementById('restartBtn');
  const aiToggle = document.getElementById('aiToggle');
  const scoreEl = document.getElementById('score');

  const W = canvas.width;
  const H = canvas.height;

  // Game settings
  const PADDLE_W = 12;
  const PADDLE_H = 90;
  const PADDLE_SPEED = 6;
  const BALL_RADIUS = 8;
  const INITIAL_BALL_SPEED = 5;
  const SPEED_INCREASE = 1.03; // per paddle hit
  const WIN_SCORE = 10;

  const state = {
    leftScore: 0,
    rightScore: 0,
    playing: true,
    paused: false,
    winner: null,
    ai: false
  };

  const leftPaddle = {
    x: 20,
    y: (H - PADDLE_H) / 2,
    w: PADDLE_W,
    h: PADDLE_H,
    dy: 0
  };

  const rightPaddle = {
    x: W - 20 - PADDLE_W,
    y: (H - PADDLE_H) / 2,
    w: PADDLE_W,
    h: PADDLE_H,
    dy: 0
  };

  const ball = {
    x: W / 2,
    y: H / 2,
    r: BALL_RADIUS,
    speed: INITIAL_BALL_SPEED,
    vx: INITIAL_BALL_SPEED,
    vy: 0
  };

  // Controls
  const keys = {};
  window.addEventListener('keydown', e => {
    keys[e.key.toLowerCase()] = true;
    if (e.key === ' '){ state.paused = !state.paused; }
  });
  window.addEventListener('keyup', e => {
    keys[e.key.toLowerCase()] = false;
  });

  // Restart
  restartBtn.addEventListener('click', () => {
    resetGame();
  });
  aiToggle.addEventListener('change', (e) => {
    state.ai = aiToggle.checked;
  });

  function resetBall(servingToRight = Math.random() > 0.5) {
    ball.x = W / 2;
    ball.y = H / 2;
    ball.speed = INITIAL_BALL_SPEED;
    const angle = (Math.random() * Math.PI / 4) - (Math.PI / 8); // small angle
    ball.vx = (servingToRight ? 1 : -1) * ball.speed * Math.cos(angle);
    ball.vy = ball.speed * Math.sin(angle);
  }

  function resetGame() {
    state.leftScore = 0;
    state.rightScore = 0;
    state.playing = true;
    state.winner = null;
    leftPaddle.y = rightPaddle.y = (H - PADDLE_H) / 2;
    resetBall();
    updateScoreUI();
  }

  function updateScoreUI() {
    scoreEl.textContent = `${state.leftScore} : ${state.rightScore}`;
  }

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function update() {
    if (state.paused || !state.playing) return;

    // Paddle movement - player
    // Left: W/S
    leftPaddle.dy = 0;
    if (keys['w']) leftPaddle.dy = -PADDLE_SPEED;
    if (keys['s']) leftPaddle.dy = PADDLE_SPEED;

    // Right: ArrowUp/ArrowDown (also W/S lowercase)
    rightPaddle.dy = 0;
    if (!state.ai) {
      if (keys['arrowup']) rightPaddle.dy = -PADDLE_SPEED;
      if (keys['arrowdown']) rightPaddle.dy = PADDLE_SPEED;
    }

    // Apply movement & clamp to screen
    leftPaddle.y = clamp(leftPaddle.y + leftPaddle.dy, 0, H - leftPaddle.h);
    if (!state.ai) rightPaddle.y = clamp(rightPaddle.y + rightPaddle.dy, 0, H - rightPaddle.h);

    // AI movement (simple)
    if (state.ai) {
      const targetY = ball.y - (rightPaddle.h / 2);
      // AI difficulty: follow but with max speed
      const diff = targetY - rightPaddle.y;
      const aiSpeed = PADDLE_SPEED * 0.95;
      if (Math.abs(diff) > aiSpeed) rightPaddle.y += Math.sign(diff) * aiSpeed;
      else rightPaddle.y = targetY;
      rightPaddle.y = clamp(rightPaddle.y, 0, H - rightPaddle.h);
    }

    // Ball physics
    ball.x += ball.vx;
    ball.y += ball.vy;

    // Top/bottom collision
    if (ball.y - ball.r <= 0) {
      ball.y = ball.r;
      ball.vy = -ball.vy;
    } else if (ball.y + ball.r >= H) {
      ball.y = H - ball.r;
      ball.vy = -ball.vy;
    }

    // Paddle collisions helper
    function paddleHit(paddle) {
      // AABB vs circle
      const closestX = clamp(ball.x, paddle.x, paddle.x + paddle.w);
      const closestY = clamp(ball.y, paddle.y, paddle.y + paddle.h);
      const dx = ball.x - closestX;
      const dy = ball.y - closestY;
      return dx * dx + dy * dy <= ball.r * ball.r;
    }

    // Left paddle
    if (ball.vx < 0 && paddleHit(leftPaddle)) {
      ball.x = leftPaddle.x + leftPaddle.w + ball.r;
      reflectFromPaddle(leftPaddle);
    }
    // Right paddle
    if (ball.vx > 0 && paddleHit(rightPaddle)) {
      ball.x = rightPaddle.x - ball.r;
      reflectFromPaddle(rightPaddle);
    }

    // Score
    if (ball.x + ball.r < 0) {
      // Right player scores
      state.rightScore += 1;
      updateScoreUI();
      checkWin();
      resetBall(true);
    } else if (ball.x - ball.r > W) {
      // Left scores
      state.leftScore += 1;
      updateScoreUI();
      checkWin();
      resetBall(false);
    }
  }

  function reflectFromPaddle(paddle) {
    // compute relative hit position (-1 top to +1 bottom)
    const relativeIntersectY = (ball.y - (paddle.y + paddle.h / 2)) / (paddle.h / 2);
    const maxBounceAngle = (5 * Math.PI) / 12; // ~75 degrees
    const bounceAngle = relativeIntersectY * maxBounceAngle;

    const direction = (paddle === leftPaddle) ? 1 : -1;
    ball.speed *= SPEED_INCREASE;
    ball.vx = direction * ball.speed * Math.cos(bounceAngle);
    ball.vy = ball.speed * Math.sin(bounceAngle);

    // Slight nudge to avoid sticking
    ball.x += ball.vx * 0.5;
    ball.y += ball.vy * 0.5;
  }

  function checkWin() {
    if (state.leftScore >= WIN_SCORE) {
      state.playing = false;
      state.winner = 'Left Player';
    } else if (state.rightScore >= WIN_SCORE) {
      state.playing = false;
      state.winner = 'Right Player';
    }
  }

  function drawNet() {
    const segH = 12;
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let y = 0; y < H; y += segH * 2) {
      ctx.fillRect(W / 2 - 1, y, 2, segH);
    }
  }

  function draw() {
    // background
    ctx.clearRect(0,0,W,H);

    // panel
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

    // scoreboard and info
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(12, 12, 140, 34);
    ctx.fillRect(W - 152, 12, 140, 34);

    ctx.fillStyle = '#001a14';
    ctx.font = '16px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#00e5a8';
    ctx.fillText(`Left: ${state.leftScore}`, 20, 35);
    ctx.fillText(`Right: ${state.rightScore}`, W - 140, 35);

    if (state.paused) {
      drawCenteredText('Paused', '20px bold system-ui', '#ffffff');
    }

    if (!state.playing && state.winner) {
      drawCenteredText(`${state.winner} wins!`, '28px bold system-ui', '#ffde59');
      drawCenteredText('Click Restart to play again', '14px system-ui', 'rgba(255,255,255,0.7)', 36);
    }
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

  // Primary loop
  function loop() {
    update();
    draw();
    requestAnimationFrame(loop);
  }

  // Initialize
  resetGame();
  loop();

  // Expose click restart by clicking the canvas area when paused/won
  canvas.addEventListener('click', () => {
    if (!state.playing) resetGame();
  });

  // Optional: adjust canvas size on window resize (keeps logical sizes fixed)
  window.addEventListener('resize', () => {
    // nothing for now - canvas is fixed size for pixel-perfect behavior
  });

})();
