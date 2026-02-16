import './style.css';

// ===== State =====
const state = {
  items: [],
  history: [],
  isDrawing: false,
};

// ===== DOM Elements =====
const $ = (sel) => document.querySelector(sel);
const itemInput = $('#item-input');
const addBtn = $('#add-btn');
const itemsList = $('#items-list');
const itemCount = $('#item-count');
const clearAllBtn = $('#clear-all-btn');
const drawDisplay = $('#draw-display');
const drawBtn = $('#draw-btn');
const removeDrawnCheckbox = $('#remove-drawn');
const historyList = $('#history-list');
const clearHistoryBtn = $('#clear-history-btn');
const confettiCanvas = $('#confetti-canvas');

// ===== Confetti System =====
class ConfettiSystem {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.animationId = null;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  launch(count = 120) {
    const colors = ['#6c63ff', '#8b83ff', '#ff6b9d', '#00d4ff', '#34d399', '#fbbf24', '#f472b6'];
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: Math.random() * this.canvas.width,
        y: this.canvas.height + 10,
        vx: (Math.random() - 0.5) * 8,
        vy: -(Math.random() * 18 + 8),
        w: Math.random() * 8 + 4,
        h: Math.random() * 6 + 3,
        color: colors[Math.floor(Math.random() * colors.length)],
        rotation: Math.random() * 360,
        rotationSpeed: (Math.random() - 0.5) * 12,
        gravity: 0.25 + Math.random() * 0.1,
        opacity: 1,
        decay: 0.003 + Math.random() * 0.005,
      });
    }
    if (!this.animationId) {
      this.animate();
    }
  }

  animate() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    this.particles = this.particles.filter((p) => p.opacity > 0.01);

    for (const p of this.particles) {
      p.x += p.vx;
      p.vy += p.gravity;
      p.y += p.vy;
      p.rotation += p.rotationSpeed;
      p.opacity -= p.decay;
      p.vx *= 0.99;

      this.ctx.save();
      this.ctx.translate(p.x, p.y);
      this.ctx.rotate((p.rotation * Math.PI) / 180);
      this.ctx.globalAlpha = Math.max(0, p.opacity);
      this.ctx.fillStyle = p.color;
      this.ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      this.ctx.restore();
    }

    if (this.particles.length > 0) {
      this.animationId = requestAnimationFrame(() => this.animate());
    } else {
      this.animationId = null;
    }
  }
}

const confetti = new ConfettiSystem(confettiCanvas);

// ===== Presets =====
const presets = {
  numbers: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'],
  yesno: ['はい', 'いいえ'],
  weekdays: ['月曜日', '火曜日', '水曜日', '木曜日', '金曜日', '土曜日', '日曜日'],
};

// ===== Item Management =====
function addItem(text) {
  const trimmed = text.trim();
  if (!trimmed) return false;
  if (state.items.includes(trimmed)) {
    itemInput.classList.add('shake');
    setTimeout(() => itemInput.classList.remove('shake'), 400);
    return false;
  }
  state.items.push(trimmed);
  renderItems();
  updateDrawButton();
  saveState();
  return true;
}

function removeItem(index) {
  state.items.splice(index, 1);
  renderItems();
  updateDrawButton();
  saveState();
}

function clearItems() {
  state.items = [];
  renderItems();
  updateDrawButton();
  saveState();
}

function renderItems() {
  if (state.items.length === 0) {
    itemsList.innerHTML = '<p class="empty-message">項目を追加してください</p>';
    clearAllBtn.style.display = 'none';
  } else {
    itemsList.innerHTML = state.items
      .map(
        (item, i) => `
        <span class="item-chip" style="animation-delay: ${i * 30}ms">
          <span>${escapeHtml(item)}</span>
          <button class="remove-btn" data-index="${i}">&times;</button>
        </span>
      `
      )
      .join('');
    clearAllBtn.style.display = 'block';
  }
  itemCount.textContent = state.items.length;
}

// ===== Draw Logic =====
function updateDrawButton() {
  drawBtn.disabled = state.items.length < 2 || state.isDrawing;
}

async function draw() {
  if (state.items.length < 2 || state.isDrawing) return;

  state.isDrawing = true;
  updateDrawButton();
  drawBtn.querySelector('.draw-btn-text').textContent = '抽選中...';

  // Spinning animation phase
  drawDisplay.classList.remove('result');
  drawDisplay.classList.add('spinning');

  const shuffleDuration = 1500;
  const shuffleInterval = 70;
  const startTime = Date.now();

  await new Promise((resolve) => {
    const timer = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const randomItem = state.items[Math.floor(Math.random() * state.items.length)];
      drawDisplay.innerHTML = `<span class="draw-shuffle-text">${escapeHtml(randomItem)}</span>`;

      if (elapsed >= shuffleDuration) {
        clearInterval(timer);
        resolve();
      }
    }, shuffleInterval);
  });

  // Slow down phase
  const slowItems = 5;
  for (let i = 0; i < slowItems; i++) {
    await wait(150 + i * 80);
    const randomItem = state.items[Math.floor(Math.random() * state.items.length)];
    drawDisplay.innerHTML = `<span class="draw-shuffle-text">${escapeHtml(randomItem)}</span>`;
  }

  // Final result
  await wait(300);
  const resultIndex = Math.floor(Math.random() * state.items.length);
  const result = state.items[resultIndex];

  drawDisplay.classList.remove('spinning');
  drawDisplay.classList.add('result');
  drawDisplay.innerHTML = `<span class="draw-result-text">${escapeHtml(result)}</span>`;

  // Confetti
  confetti.launch(150);

  // Add to history
  state.history.unshift({
    text: result,
    time: new Date().toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' }),
  });
  renderHistory();

  // Remove drawn item if option checked
  if (removeDrawnCheckbox.checked) {
    state.items.splice(resultIndex, 1);
    renderItems();
  }

  state.isDrawing = false;
  updateDrawButton();
  drawBtn.querySelector('.draw-btn-text').textContent = 'くじを引く';
  saveState();
}

// ===== History =====
function renderHistory() {
  if (state.history.length === 0) {
    historyList.innerHTML = '<p class="empty-message">まだくじを引いていません</p>';
    clearHistoryBtn.style.display = 'none';
  } else {
    historyList.innerHTML = state.history
      .map(
        (entry, i) => `
        <div class="history-item" style="animation-delay: ${i * 50}ms">
          <span class="history-number">${state.history.length - i}</span>
          <span class="history-text">${escapeHtml(entry.text)}</span>
          <span class="history-time">${entry.time}</span>
        </div>
      `
      )
      .join('');
    clearHistoryBtn.style.display = 'block';
  }
}

function clearHistory() {
  state.history = [];
  renderHistory();
  saveState();
}

// ===== Persistence =====
function saveState() {
  try {
    localStorage.setItem(
      'kuji-state',
      JSON.stringify({
        items: state.items,
        history: state.history,
      })
    );
  } catch {
    // localStorage unavailable
  }
}

function loadState() {
  try {
    const saved = localStorage.getItem('kuji-state');
    if (saved) {
      const parsed = JSON.parse(saved);
      state.items = parsed.items || [];
      state.history = parsed.history || [];
    }
  } catch {
    // localStorage unavailable or corrupt data
  }
}

// ===== Utility =====
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ===== Event Listeners =====
addBtn.addEventListener('click', () => {
  if (addItem(itemInput.value)) {
    itemInput.value = '';
    itemInput.focus();
  }
});

itemInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    if (addItem(itemInput.value)) {
      itemInput.value = '';
    }
  }
});

itemsList.addEventListener('click', (e) => {
  const removeBtn = e.target.closest('.remove-btn');
  if (removeBtn) {
    const index = parseInt(removeBtn.dataset.index, 10);
    removeItem(index);
  }
});

clearAllBtn.addEventListener('click', clearItems);

drawBtn.addEventListener('click', draw);

clearHistoryBtn.addEventListener('click', clearHistory);

// Preset buttons
document.querySelectorAll('.btn-preset').forEach((btn) => {
  btn.addEventListener('click', () => {
    const presetKey = btn.dataset.preset;
    const presetItems = presets[presetKey];
    if (presetItems) {
      state.items = [...presetItems];
      renderItems();
      updateDrawButton();
      saveState();
    }
  });
});

// ===== Initialize =====
loadState();
renderItems();
renderHistory();
updateDrawButton();
