const boardElement = document.querySelector("#board");
const cells = Array.from(document.querySelectorAll(".cell"));
const turnBanner = document.querySelector("#turn-banner");
const turnLabel = document.querySelector("#turn-label");
const turnMark = document.querySelector("#turn-mark");
const winLine = document.querySelector("#win-line");
const winStroke = document.querySelector("#win-stroke");
const confetti = document.querySelector("#confetti");
const modeButtons = Array.from(document.querySelectorAll(".mode-button"));
const soundToggle = document.querySelector("#sound-toggle");

const winningLines = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];
const scores = { X: 0, O: 0, draw: 0 };
let board = Array(9).fill(null);
let currentPlayer = "X";
let mode = "friend";
let roundOver = false;
let soundEnabled = true;
let audioContext;

function playTone(frequency, duration, waveform, volume = 0.045, delay = 0) {
  if (!soundEnabled) return;
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) return;
  audioContext = audioContext || new AudioContextConstructor();
  if (audioContext.state === "suspended") audioContext.resume();

  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  const start = audioContext.currentTime + delay;
  oscillator.type = waveform;
  oscillator.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start(start);
  oscillator.stop(start + duration);
}

function playMoveSound(player) {
  if (player === "X") {
    playTone(570, 0.12, "sine");
    playTone(850, 0.09, "sine", 0.025, 0.035);
  } else {
    playTone(360, 0.16, "triangle");
    playTone(270, 0.11, "sine", 0.025, 0.045);
  }
}

function playWinSound() {
  [523, 659, 784, 1047].forEach((frequency, index) => {
    playTone(frequency, 0.23, "sine", 0.045, index * 0.105);
  });
}

function playDrawSound() {
  playTone(300, 0.16, "triangle", 0.035);
  playTone(240, 0.2, "triangle", 0.03, 0.12);
}

function winningLine() {
  return winningLines.find(([a, b, c]) => board[a] && board[a] === board[b] && board[b] === board[c]);
}

function updateScoreboard() {
  document.querySelector("#score-x").textContent = scores.X;
  document.querySelector("#score-o").textContent = scores.O;
  document.querySelector("#score-draw").textContent = scores.draw;
}

function updateTurn() {
  const isComputerTurn = mode === "computer" && currentPlayer === "O" && !roundOver;
  turnBanner.classList.toggle("is-o", currentPlayer === "O" && !roundOver);
  turnBanner.classList.toggle("is-over", roundOver);
  turnMark.className = `turn-banner__mark mini-mark mini-mark--${currentPlayer.toLowerCase()}`;

  if (roundOver) return;
  turnLabel.textContent = isComputerTurn ? "CPU IS THINKING..." : `PLAYER ${currentPlayer}'S TURN`;
  document.querySelector("#score-card-x").classList.toggle("is-current", currentPlayer === "X" && !roundOver);
  document.querySelector("#score-card-o").classList.toggle("is-current", currentPlayer === "O" && !roundOver);
}

function drawWinningLine(line) {
  const start = line[0];
  const end = line[2];
  const center = (index) => ({
    x: (index % 3) * 100 + 50,
    y: Math.floor(index / 3) * 100 + 50,
  });
  const from = center(start);
  const to = center(end);
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const inset = Math.hypot(dx, dy) > 140 ? 24 : 18;
  const length = Math.hypot(dx, dy);
  const ux = dx / length;
  const uy = dy / length;

  winStroke.setAttribute("x1", from.x + ux * inset);
  winStroke.setAttribute("y1", from.y + uy * inset);
  winStroke.setAttribute("x2", to.x - ux * inset);
  winStroke.setAttribute("y2", to.y - uy * inset);
  const lineLength = Math.hypot(dx - ux * inset * 2, dy - uy * inset * 2);
  winStroke.style.strokeDasharray = lineLength;
  winStroke.style.strokeDashoffset = lineLength;
  winLine.classList.remove("is-visible");
  void winLine.getBoundingClientRect();
  winLine.classList.add("is-visible");
}

function celebrate() {
  confetti.replaceChildren();
  for (let index = 0; index < 24; index += 1) {
    const piece = document.createElement("i");
    const angle = (Math.PI * 2 * index) / 24;
    const distance = 55 + Math.random() * 105;
    piece.style.setProperty("--dx", `${Math.cos(angle) * distance}px`);
    piece.style.setProperty("--dy", `${Math.sin(angle) * distance}px`);
    piece.style.setProperty("--spin", `${Math.random() * 600 - 300}deg`);
    confetti.append(piece);
  }
  window.setTimeout(() => confetti.replaceChildren(), 1000);
}

function finishRound(line) {
  roundOver = true;
  cells.forEach((cell) => {
    cell.classList.add("is-locked");
    cell.disabled = true;
  });
  if (line) {
    line.forEach((index) => cells[index].classList.add("is-winning"));
    scores[currentPlayer] += 1;
    turnLabel.textContent = mode === "computer" && currentPlayer === "O" ? "CPU WINS THIS ROUND!" : `PLAYER ${currentPlayer} WINS!`;
    drawWinningLine(line);
    celebrate();
    playWinSound();
  } else {
    scores.draw += 1;
    turnLabel.textContent = "IT'S A TIE — GOOD GAME!";
    playDrawSound();
  }
  updateScoreboard();
  updateTurn();
}

function makeMove(index, player) {
  if (board[index] || roundOver) return false;
  board[index] = player;
  const cell = cells[index];
  cell.classList.add(`is-${player.toLowerCase()}`, "is-filled");
  cell.setAttribute("aria-label", `Row ${Math.floor(index / 3) + 1}, column ${(index % 3) + 1}, ${player}`);
  cell.disabled = true;
  playMoveSound(player);

  const line = winningLine();
  if (line || board.every(Boolean)) {
    finishRound(line);
  } else {
    currentPlayer = player === "X" ? "O" : "X";
    updateTurn();
  }
  return true;
}

function minimax(state, player, depth = 0) {
  const line = winningLines.find(([a, b, c]) => state[a] && state[a] === state[b] && state[b] === state[c]);
  if (line) return { score: state[line[0]] === "O" ? 10 - depth : depth - 10 };
  if (state.every(Boolean)) return { score: 0 };

  const moves = [];
  state.forEach((cell, index) => {
    if (cell) return;
    const next = [...state];
    next[index] = player;
    moves.push({ index, score: minimax(next, player === "O" ? "X" : "O", depth + 1).score });
  });
  const best = player === "O"
    ? Math.max(...moves.map((move) => move.score))
    : Math.min(...moves.map((move) => move.score));
  const bestMoves = moves.filter((move) => move.score === best);
  return bestMoves[Math.floor(Math.random() * bestMoves.length)];
}

function playComputerTurn() {
  if (mode !== "computer" || currentPlayer !== "O" || roundOver) return;
  window.setTimeout(() => {
    if (mode !== "computer" || currentPlayer !== "O" || roundOver) return;
    const move = minimax(board, "O");
    if (move) makeMove(move.index, "O");
  }, 460);
}

function resetRound() {
  board = Array(9).fill(null);
  currentPlayer = "X";
  roundOver = false;
  cells.forEach((cell, index) => {
    cell.className = "cell";
    cell.setAttribute("aria-label", `Row ${Math.floor(index / 3) + 1}, column ${(index % 3) + 1}, empty`);
    cell.disabled = false;
  });
  winLine.classList.remove("is-visible");
  winStroke.setAttribute("x1", 0);
  winStroke.setAttribute("y1", 0);
  winStroke.setAttribute("x2", 0);
  winStroke.setAttribute("y2", 0);
  confetti.replaceChildren();
  updateTurn();
}

boardElement.addEventListener("click", (event) => {
  const cell = event.target.closest("[data-cell]");
  if (!cell || !boardElement.contains(cell) || roundOver) return;
  if (mode === "computer" && currentPlayer === "O") return;
  if (makeMove(Number(cell.dataset.cell), currentPlayer)) playComputerTurn();
});

modeButtons.forEach((button) => {
  button.addEventListener("click", () => {
    if (mode === button.dataset.mode) return;
    mode = button.dataset.mode;
    modeButtons.forEach((modeButton) => {
      const active = modeButton === button;
      modeButton.classList.toggle("is-active", active);
      modeButton.setAttribute("aria-pressed", String(active));
    });
    document.querySelector("#opponent-label").textContent = mode === "computer" ? "CPU" : "PLAYER O";
    resetRound();
  });
});

document.querySelector("#reset-round").addEventListener("click", resetRound);
document.querySelector("#reset-score").addEventListener("click", () => {
  scores.X = 0;
  scores.O = 0;
  scores.draw = 0;
  updateScoreboard();
  resetRound();
});

soundToggle.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  soundToggle.setAttribute("aria-pressed", String(soundEnabled));
  soundToggle.setAttribute("aria-label", soundEnabled ? "Mute sounds" : "Enable sounds");
  if (soundEnabled) playTone(620, 0.08, "sine", 0.025);
});

updateTurn();
