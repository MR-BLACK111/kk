const canvas = document.getElementById("previewCanvas");
const ctx = canvas ? canvas.getContext("2d") : null;
const countdownEl = document.getElementById("countdown");
const imageView = document.getElementById("imageView");
const puzzleView = document.getElementById("puzzleView");
const puzzleContainer = document.getElementById("puzzle");
const startBtn = document.getElementById("startBtn");
const attemptsEl = document.getElementById("attempts");
const puzzleTimerEl = document.getElementById("puzzle-timer");
const finishBtn = document.getElementById("finishBtn");
const skipBtn = document.getElementById("skipBtn"); // may be null

let previewImg = null;
let attempts = 3;
let previewCountdown = 15; 
let previewTimer = null;

let puzzleCountdown = 90;
let puzzleTimer = null;

const names = ["الله","الرحمن","الرحيم","الملك","القدوس","السلام","المؤمن","العزيز","الجبار","الخالق"];

// draw image or fallback with the chosen name, then set previewImg
function drawImageWithName() {
  if (!ctx) return;
  const w = canvas.width, h = canvas.height;
  const img = new Image();

  // مسارات ممكن تجربها بالترتيب — ضع الصورة في ./assets أو بجانب index.html
  const candidates = [
    "./assets/sun_background.jpg",
    "./sun_background.jpg",
    "https://your-cdn.example.com/sun_background.jpg" // اختياري: استبدل برابط خارجي إذا عندك
  ];

  const name = names[Math.floor(Math.random() * names.length)];

  let idx = 0;
  img.onload = () => {
    // عرض الصورة عند التحميل
    ctx.clearRect(0, 0, w, h);
    const ratio = Math.max(w / img.width, h / img.height);
    const iw = img.width * ratio;
    const ih = img.height * ratio;
    const dx = (w - iw) / 2;
    const dy = (h - ih) / 2;
    ctx.drawImage(img, dx, dy, iw, ih);
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.fillRect(0, h * 0.4, w, h * 0.2);
    ctx.font = "bold 60px Cairo, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffd166";
    ctx.fillText(name, w / 2, h / 2);
    previewImg = canvas.toDataURL("image/png");
  };

  img.onerror = () => {
    idx++;
    if (idx < candidates.length) {
      img.src = candidates[idx];
      return;
    }
    // لو كل المسارات فشلت => استخدم الـ fallback الحالي (ارسم خلفية + النص)
    ctx.clearRect(0, 0, w, h);
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, "#222");
    g.addColorStop(1, "#444");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.fillRect(0, h * 0.4, w, h * 0.2);

    ctx.font = "bold 60px Cairo, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffd166";
    ctx.fillText(name, w / 2, h / 2);

    previewImg = canvas.toDataURL("image/png");
  };

  // ابدأ المحاولة بالمصدر الأول
  img.src = candidates[0];
}

// start preview/countdown
function startPreview() {
  if (!imageView || !countdownEl) return;
  document.getElementById("startScreen").classList.add("hidden");
  imageView.classList.remove("hidden");
  puzzleView.classList.add("hidden");

  previewCountdown = 15;
  countdownEl.textContent = previewCountdown;
  if (skipBtn) skipBtn.classList.remove("hidden");

  clearInterval(previewTimer);
  previewTimer = setInterval(() => {
    previewCountdown--;
    countdownEl.textContent = previewCountdown;
    if (previewCountdown <= 0) {
      clearInterval(previewTimer);
      if (skipBtn) skipBtn.classList.add("hidden");
      startPuzzlePhase();
    }
  }, 1000);
}

if (skipBtn) {
  skipBtn.addEventListener("click", () => {
    clearInterval(previewTimer);
    skipBtn.classList.add("hidden");
    startPuzzlePhase();
  });
}

function startPuzzlePhase() {
  if (!puzzleContainer) return;
  imageView.classList.add("hidden");
  puzzleView.classList.remove("hidden");
  buildPuzzle(previewImg);
  startPuzzleTimer();
}

function buildPuzzle(imgSrc) {
  const size = 3;
  puzzleContainer.innerHTML = "";
  finishBtn.classList.add("disabled");

  const pieces = [];
  for (let i = 0; i < size * size; i++) {
    const piece = document.createElement("div");
    piece.className = "piece";
    piece.draggable = true;
    piece.dataset.correct = i;
    const x = (i % size) * (100 / (size - 1));
    const y = Math.floor(i / size) * (100 / (size - 1));
    piece.style.backgroundImage = `url(${imgSrc})`;
    piece.style.backgroundPosition = `${x}% ${y}%`;
    piece.style.backgroundSize = `${size * 100}% ${size * 100}%`;

    piece.addEventListener("dragstart", () => piece.classList.add("dragging"));
    piece.addEventListener("dragend", () => piece.classList.remove("dragging"));

    pieces.push(piece);
  }

  pieces.sort(() => Math.random() - 0.5);
  pieces.forEach(p => puzzleContainer.appendChild(p));

  puzzleContainer.ondrop = e => {
    e.preventDefault();
    const dragging = document.querySelector(".dragging");
    const target = e.target.closest(".piece");
    if (dragging && target && dragging !== target) {
      const draggingNext = dragging.nextSibling;
      const targetNext = target.nextSibling;
      puzzleContainer.insertBefore(dragging, targetNext);
      puzzleContainer.insertBefore(target, draggingNext);
    }
    // enable finish if pieces present
    const all = document.querySelectorAll(".piece");
    if (all.length === size * size) finishBtn.classList.remove("disabled");
  };
  puzzleContainer.ondragover = e => e.preventDefault();
}

function startPuzzleTimer() {
  clearInterval(puzzleTimer);
  puzzleCountdown = 90;
  if (puzzleTimerEl) puzzleTimerEl.textContent = puzzleCountdown;
  puzzleTimer = setInterval(() => {
    puzzleCountdown--;
    if (puzzleTimerEl) puzzleTimerEl.textContent = puzzleCountdown;
    if (puzzleCountdown <= 0) {
      clearInterval(puzzleTimer);
      clearInterval(previewTimer);
      disableInteractions();
      // mark wrong pieces
      const pieces = [...document.querySelectorAll(".piece")];
      pieces.forEach((p, i) => {
        if (parseInt(p.dataset.correct, 10) !== i) p.classList.add("incorrect");
      });
      // decrease attempt
      attempts--;
      if (attemptsEl) attemptsEl.textContent = attempts;
      showTemporaryDialog("⏱️", "انتهى الوقت — يعاد تشغيل اللعبة بعد 5 ثوانٍ.", 5000, () => {
        cleanupIncorrect();
        if (attempts <= 0) resetGame(true);
        else resetGame(false);
      });
    }
  }, 1000);
}

function disableInteractions() {
  if (!puzzleContainer) return;
  puzzleContainer.ondrop = null;
  puzzleContainer.ondragover = null;
  document.querySelectorAll(".piece").forEach(p => {
    p.draggable = false;
    p.style.cursor = "default";
  });
  if (finishBtn) finishBtn.classList.add("disabled");
}

// finish button behavior: compare current order to original and act
if (finishBtn) {
  finishBtn.addEventListener("click", () => {
    if (finishBtn.classList.contains("disabled")) return;

    clearInterval(previewTimer);
    clearInterval(puzzleTimer);
    disableInteractions();

    const pieces = [...document.querySelectorAll(".piece")];
    const wrongPieces = pieces.filter((p, i) => parseInt(p.dataset.correct, 10) !== i);

    if (wrongPieces.length === 0) {
      showTemporaryDialog("👏 أحسنت!", "نجحت! افتح مستوى جديد.", 1500, () => {
        // start next round
        drawImageWithName();
        startPreview();
      });
      return;
    }

    // mark wrong pieces
    wrongPieces.forEach(p => p.classList.add("incorrect"));
    // decrement attempts and update UI
    attempts--;
    if (attemptsEl) attemptsEl.textContent = attempts;

    // show message and after 5s restart game (full restart if attempts exhausted)
    showTemporaryDialog("❌", "حاول تاني يعم — ركززز!", 5000, () => {
      cleanupIncorrect();
      if (attempts <= 0) resetGame(true);
      else resetGame(false);
    });
  });
}

function cleanupIncorrect() {
  document.querySelectorAll(".piece.incorrect").forEach(p => p.classList.remove("incorrect"));
}

// show a temporary dialog created on demand, removed after callback
function showTemporaryDialog(title, msg, ms = 3000, cb = null) {
  // create dialog element
  const d = document.createElement("div");
  d.className = "dialog";
  d.style.position = "fixed";
  d.style.left = "50%";
  d.style.top = "50%";
  d.style.transform = "translate(-50%,-50%)";
  d.style.background = "rgba(10,10,10,0.95)";
  d.style.color = "#ffd166";
  d.style.border = "2px solid rgba(255,209,102,0.25)";
  d.style.padding = "18px 22px";
  d.style.borderRadius = "8px";
  d.style.zIndex = "9999";
  d.style.textAlign = "center";
  d.style.maxWidth = "90%";
  d.innerHTML = `<div class="dialog-content"><h2 style="margin:0 0 8px;font-size:18px">${title}</h2><p style="margin:0;font-size:15px;line-height:1.3">${msg}</p></div>`;
  document.body.appendChild(d);
  setTimeout(() => {
    d.remove();
    if (typeof cb === "function") cb();
  }, ms);
}

function resetGame(full = false) {
  clearInterval(puzzleTimer);
  clearInterval(previewTimer);
  // hide puzzle/view
  if (imageView) imageView.classList.add("hidden");
  if (puzzleView) puzzleView.classList.add("hidden");
  if (skipBtn) skipBtn.classList.add("hidden");
  document.getElementById("startScreen").classList.remove("hidden");
  // reset attempts if full reset
  if (full) attempts = 3;
  if (attemptsEl) attemptsEl.textContent = attempts;
  // clear puzzle
  if (puzzleContainer) puzzleContainer.innerHTML = "";
}

// bind start button
if (startBtn) {
  startBtn.addEventListener("click", () => {
    drawImageWithName();
    startPreview();
  });
}
