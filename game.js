const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const WIDTH = 400;
const HEIGHT = 700;

// ---------- IMAGES ----------
const cowImg = new Image(); cowImg.src = "cow.png";
const grassImg = new Image(); grassImg.src = "grass.png";
const mudImg = new Image(); mudImg.src = "mud.png";
const groundImg = new Image(); groundImg.src = "ground.png";
const dayBg = new Image(); dayBg.src = "day.png";
const eveningBg = new Image(); eveningBg.src = "evening.png";
const nightBg = new Image(); nightBg.src = "night.png";

// ---------- AUDIO ----------
const bgMusic = new Audio("music.mp3");
bgMusic.loop = true;
bgMusic.volume = 0.4;

const mooSound = new Audio("moo.mp3");
mooSound.volume = 0.8;

const pointSound = new Audio("point.mp3");
pointSound.volume = 0.7;

let audioUnlocked = false;

// ---------- AUDIO UNLOCK ----------
function unlockAudio() {
  if (audioUnlocked) return;
  audioUnlocked = true;

  [bgMusic, mooSound, pointSound].forEach(s => {
    s.play().then(() => {
      s.pause();
      s.currentTime = 0;
    }).catch(() => {});
  });
}

// ---------- GAME STATE ----------
let gameStarted = false;
let gameOver = false;

// ---------- OBJECTS ----------
let cow = { x: 80, y: 260, w: 80, h: 60, vy: 0 };

// ---------- FLAPPY BIRD PHYSICS ----------
const gravity = 0.45;
const jump = -8.5;
const MAX_FALL = 9;

const PIPE_SPEED = 2.2;
const PIPE_GAP = 230;
const PIPE_WIDTH = 80;
const groundHeight = 90;

let pipes = [];
let grass = { x: WIDTH + 200, y: 300, w: 40, h: 40 };
let groundX = 0;

let score = 0;
let highScore = parseInt(localStorage.getItem("highScore")) || 0;
let startTime = Date.now();

// ---------- HELPERS ----------
function hit(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

function createPipe(x) {
  return { x, top: 130 + Math.random() * 240 };
}

// ---------- GAME CONTROL ----------
function startGame() {
  gameStarted = true;
  gameOver = false;
  score = 0;
  pipes = [];
  cow.y = 260;
  cow.vy = 0;
  startTime = Date.now();
}

function flap() {
  if (!gameStarted || gameOver) return;
  cow.vy = jump;
}

function restartGame() {
  startGame();
}

// ---------- INPUT ----------
canvas.addEventListener("click", handleInput);
canvas.addEventListener("touchstart", e => {
  e.preventDefault();
  handleInput();
}, { passive: false });

document.addEventListener("keydown", e => {
  if (e.code === "Space") handleInput();
});

function handleInput() {
  unlockAudio();

  // START GAME
  if (!gameStarted) {
    startGame();

    bgMusic.currentTime = 0;
    bgMusic.play().catch(() => {});
  }
  // RESTART GAME
  else if (gameOver) {
    restartGame();

    bgMusic.currentTime = 0;
    bgMusic.play().catch(() => {});
  }
  // FLAP
  else {
    flap();
  }
}

// ---------- GAME LOOP ----------
function draw() {

  // Background
  let t = Math.floor((Date.now() - startTime) / 1000) % 30;
  let bg = t < 10 ? dayBg : t < 20 ? eveningBg : nightBg;
  ctx.drawImage(bg, 0, 0, WIDTH, HEIGHT);

  // ---------- START SCREEN ----------
  if (!gameStarted) {
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = "white";
    ctx.font = "30px Arial";
    ctx.textAlign = "center";
    ctx.fillText("Flappy Cow", WIDTH / 2, HEIGHT / 2 - 40);
    ctx.font = "18px Arial";
    ctx.fillText("Tap to Start", WIDTH / 2, HEIGHT / 2);
    requestAnimationFrame(draw);
    return;
  }

  // ---------- GAME LOGIC ----------
  if (!gameOver) {

    // Physics
    cow.vy += gravity;
    if (cow.vy > MAX_FALL) cow.vy = MAX_FALL;
    cow.y += cow.vy;

    // Ground collision
    const groundY = HEIGHT - groundHeight - cow.h;
    if (cow.y >= groundY) {
      cow.y = groundY;
      gameOver = true;
      bgMusic.pause();
      mooSound.currentTime = 0;
      mooSound.play().catch(() => {});
    }

    if (cow.y < 0) cow.y = 0;

    // Pipes
    if (pipes.length === 0) {
      pipes.push(createPipe(WIDTH));
      pipes.push(createPipe(WIDTH + 260));
    }

    pipes.forEach(p => {
      p.x -= PIPE_SPEED;

      const topMud = { x: p.x, y: 0, w: PIPE_WIDTH, h: p.top };
      const bottomMud = {
        x: p.x,
        y: p.top + PIPE_GAP,
        w: PIPE_WIDTH,
        h: HEIGHT
      };

      if (hit(cow, topMud) || hit(cow, bottomMud)) {
        gameOver = true;
        bgMusic.pause();
        mooSound.currentTime = 0;
        mooSound.play().catch(() => {});
      }
    });

    if (pipes[0].x < -PIPE_WIDTH) {
      pipes.shift();
      pipes.push(createPipe(WIDTH + 260));
      score++;
      pointSound.currentTime = 0;
      pointSound.play().catch(() => {});
    }

    // Grass bonus
    grass.x -= PIPE_SPEED;
    if (grass.x < -grass.w) {
      grass.x = WIDTH + 200;
      grass.y = 160 + Math.random() * 320;
    }

    if (hit(cow, grass)) {
      score += 2;
      grass.x = WIDTH + 200;
      pointSound.currentTime = 0;
      pointSound.play().catch(() => {});
    }

    // Ground scroll
    groundX -= PIPE_SPEED;
    if (groundX <= -WIDTH) groundX = 0;
  }

  // ---------- DRAW ----------
  pipes.forEach(p => {
    ctx.drawImage(mudImg, p.x, 0, PIPE_WIDTH, p.top);
    ctx.drawImage(mudImg, p.x, p.top + PIPE_GAP, PIPE_WIDTH, HEIGHT);
  });

  ctx.drawImage(grassImg, grass.x, grass.y, grass.w, grass.h);

  for (let i = 0; i < 3; i++) {
    ctx.drawImage(
      groundImg,
      groundX + i * WIDTH,
      HEIGHT - groundHeight,
      WIDTH,
      groundHeight
    );
  }

  ctx.drawImage(cowImg, cow.x, cow.y, cow.w, cow.h);

  // ---------- SCORE ----------
  ctx.fillStyle = "white";
  ctx.font = "22px Arial";
  ctx.textAlign = "left";
  ctx.fillText("Score: " + score, 20, 40);
  ctx.fillText("High: " + highScore, 20, 70);

  // ---------- GAME OVER ----------
  if (gameOver) {
    if (score > highScore) {
      highScore = score;
      localStorage.setItem("highScore", highScore);
    }

    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = "white";
    ctx.font = "28px Arial";
    ctx.textAlign = "center";
    ctx.fillText("Game Over", WIDTH / 2, HEIGHT / 2 - 20);
    ctx.font = "18px Arial";
    ctx.fillText("Tap to Restart", WIDTH / 2, HEIGHT / 2 + 20);
  }

  requestAnimationFrame(draw);
}

// ---------- START ----------
draw();
