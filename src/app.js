// Không Lối Thoát — điều khiển trang, danh sách lớp, thư viện 100 trò và màn hình gọi tên.
import { $, $$, esc, makeCtx } from './core.js';
import { GAMES, CATS, CAT_MAP, validateGames } from './games.js';
import { createSound } from './audio.js';

const STORE_KEY = 'len-bang-v1';
const DEFAULT_ROSTER = [
  'Nguyễn An Nhiên', 'Trần Bảo Long', 'Lê Gia Hân', 'Phạm Hoàng Phúc', 'Hoàng Khánh Linh', 'Vũ Minh Khang',
  'Đặng Ngọc Mai', 'Bùi Nhật Nam', 'Đỗ Phương Thảo', 'Hồ Quốc Bảo', 'Ngô Thanh Trúc', 'Dương Tuấn Kiệt',
  'Lý Uyên Nhi', 'Trịnh Việt Dũng', 'Mai Xuân An', 'Cao Yến Nhi',
];

const $id = (id) => document.getElementById(id);
const els = {
  arena: $id('arena'), gameNo: $id('gameNo'), gameCat: $id('gameCat'), gameTitle: $id('gameTitle'), gameHow: $id('gameHow'),
  stageCard: $('.stage-card'), statPill: $id('statPill'), btnSound: $id('btnSound'), btnClass: $id('btnClass'), btnNextGame: $id('btnNextGame'),
  sideTitle: $id('sideTitle'), calledRing: $id('calledRing'), calledSummary: $id('calledSummary'), repeatToggle: $id('repeatToggle'),
  calledChips: $id('calledChips'), btnResetCalled: $id('btnResetCalled'), historyList: $id('historyList'), histCount: $id('histCount'),
  library: $id('library'), searchInput: $id('searchInput'), catChips: $id('catChips'), gameGrid: $id('gameGrid'), resultCount: $id('resultCount'),
  emptySearch: $id('emptySearch'), btnClearFilter: $id('btnClearFilter'),
  winModal: $id('winModal'), winKicker: $id('winKicker'), winNames: $id('winNames'), winSub: $id('winSub'), winFoot: $id('winFoot'),
  winAgain: $id('winAgain'), winOther: $id('winOther'), winClose: $id('winClose'), confetti: $id('confetti'),
  rosterModal: $id('rosterModal'), rosterText: $id('rosterText'), rosterCount: $id('rosterCount'), rosterError: $id('rosterError'),
  btnSaveRoster: $id('btnSaveRoster'), btnSampleRoster: $id('btnSampleRoster'), btnCancelRoster: $id('btnCancelRoster'), btnCloseRoster: $id('btnCloseRoster'),
  toast: $id('toast'), live: $id('liveAnnounce'),
};

// ---------- Trạng thái ----------
const defaultState = () => ({ roster: [...DEFAULT_ROSTER], called: [], history: [], selectedId: 1, repeat: true, sound: true });
let state = defaultState();
const filter = { q: '', cat: 'all' };
let cleanupGame = () => {};
let winCloseTimer = 0, rosterTimer = 0, toastTimer = 0;
let lastFocus = null;
let sfx = createSound(() => state.sound);

function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    const roster = Array.isArray(data.roster) ? data.roster.map((s) => String(s).trim()).filter(Boolean).slice(0, 60) : defaultState().roster;
    if (!roster.length) roster.push(...DEFAULT_ROSTER);
    const called = Array.isArray(data.called) ? [...new Set(data.called.map(String))].filter((n) => roster.includes(n)) : [];
    const history = Array.isArray(data.history) ? data.history.filter((h) => h && Array.isArray(h.names)).slice(0, 40) : [];
    const selectedId = GAMES.some((g) => g.id === data.selectedId) ? data.selectedId : 1;
    state = { roster, called, history, selectedId, repeat: data.repeat !== false, sound: data.sound !== false };
  } catch { state = defaultState(); }
}
function saveState() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch { /* trình duyệt chặn lưu trữ thì vẫn chạy tiếp */ }
}

// ---------- Tiện ích ----------
const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
const pad2 = (n) => String(n).padStart(2, '0');
const gameById = (id) => GAMES.find((g) => g.id === id) || GAMES[0];
const catOf = (game) => CAT_MAP[game.cat] || { label: game.cat, short: game.cat, icon: '🎲' };
const remainingNames = () => state.repeat ? state.roster.filter((n) => !state.called.includes(n)) : [...state.roster];
const fmtTime = (t) => { const d = new Date(t), now = new Date(); const hm = `${pad2(d.getHours())}:${pad2(d.getMinutes())}`; return d.toDateString() === now.toDateString() ? hm : `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)} ${hm}`; };

function toast(msg) {
  if (!els.toast) return;
  els.toast.textContent = msg; els.toast.hidden = false;
  clearTimeout(toastTimer);
  requestAnimationFrame(() => els.toast.classList.add('show'));
  toastTimer = setTimeout(() => { els.toast.classList.remove('show'); setTimeout(() => { els.toast.hidden = true; }, 260); }, 2400);
}

// ---------- Đầu trang trò chơi ----------
function applyGameHeader() {
  const game = gameById(state.selectedId), cat = catOf(game);
  els.gameNo.textContent = `Trò ${pad2(game.id)}/100`;
  els.gameCat.textContent = cat.short;
  els.gameTitle.textContent = game.name;
  els.gameHow.textContent = game.desc;
  els.stageCard.dataset.cat = game.cat;
  els.arena.dataset.cat = game.cat;
  els.arena.tabIndex = -1;
  document.title = `${game.name} · Không Lối Thoát`;
  updateActiveCard();
}

function updateActiveCard() {
  $$('.game-card', els.gameGrid).forEach((card) => {
    const on = Number(card.dataset.id) === state.selectedId;
    card.classList.toggle('active', on);
    card.setAttribute('aria-pressed', on ? 'true' : 'false');
    const flag = $('.gc-open', card); if (flag) flag.hidden = !on;
  });
}

// ---------- Gắn trò chơi vào sân khấu ----------
function mountGame() {
  cleanupGame(); cleanupGame = () => {};
  const game = gameById(state.selectedId);
  els.arena.dataset.cat = game.cat;
  els.arena.innerHTML = '';
  const candidates = remainingNames();

  if (!state.roster.length) {
    els.arena.innerHTML = `<div class="g g-center"><div class="g-board"><div class="arena-state"><span class="state-ico">📋</span><h3>Chưa có học sinh nào</h3><p>Thêm danh sách lớp để bắt đầu gọi tên nhé.</p>${'<button type="button" class="g-btn g-btn-primary" data-open-roster>Nhập danh sách lớp</button>'}</div></div></div>`;
    $('[data-open-roster]', els.arena)?.addEventListener('click', openRoster);
    return;
  }

  if (!candidates.length) {
    els.arena.innerHTML = `<div class="g g-center"><div class="g-board"><div class="arena-state"><span class="state-ico">🎉</span><h3>Cả lớp đã được gọi hết!</h3><p>${state.roster.length} bạn đều đã lên bảng trong lượt này. Làm mới sổ để bắt đầu lượt gọi mới nhé.</p><button type="button" class="g-btn g-btn-primary" data-new-round>Bắt đầu lượt mới</button></div></div></div>`;
    $('[data-new-round]', els.arena)?.addEventListener('click', () => { state.called = []; saveState(); renderSide(); mountGame(); toast('Lượt mới bắt đầu — cả lớp lại vào sân!'); });
    return;
  }

  // Trường hợp đặc biệt: chỉ còn đúng một bạn trong danh sách có thể gọi.
  if (candidates.length === 1) {
    const name = candidates[0], oi = state.roster.indexOf(name);
    els.arena.innerHTML = `<div class="g g-center"><div class="g-board"><div class="single-pick">
      <p class="g-status">${state.repeat ? 'Chỉ còn một bạn chưa được gọi trong lượt này.' : 'Lớp chỉ có một bạn.'}</p>
      <div class="single-card" data-card><span class="single-mark">?</span><b>${esc(name)}</b><small>${state.repeat ? 'Bạn cuối cùng của lượt!' : 'Người duy nhất trong lớp!'}</small></div>
      <p class="g-hintline">Không cần trò nào nữa — bạn ấy chắc chắn lên bảng!</p>
    </div></div>${'<div class="g-bar"><button type="button" class="g-btn g-btn-primary" data-single>Gọi bạn cuối cùng!</button></div>'}</div>`;
    const btn = $('[data-single]', els.arena), card = $('[data-card]', els.arena);
    btn.addEventListener('click', () => {
      btn.disabled = true; card.classList.add('revealed'); sfx('ding');
      setTimeout(() => award([name], game), 950);
    }, { once: true });
    return;
  }

  const numbers = candidates.map((n) => state.roster.indexOf(n) + 1);
  const engine = makeCtx({
    stage: els.arena, candidates, numbers,
    finish: (localIdx) => {
      const names = localIdx.map((i) => candidates[i]);
      cleanupGame(); cleanupGame = () => {};
      award(names, game);
    },
    sound: (name, arg) => sfx(name, arg),
  });
  cleanupGame = engine.dispose;
  try {
    game.mount(els.arena, engine.ctx);
  } catch (err) {
    console.error(`Lỗi ở trò ${game.id} – ${game.name}:`, err);
    engine.dispose(); cleanupGame = () => {};
    els.arena.innerHTML = `<div class="g g-center"><div class="g-board"><div class="arena-state"><span class="state-ico">🛠️</span><h3>Trò này gặp trục trặc nhỏ</h3><p>Bấm thử lại, hoặc chọn một trò khác trong bộ sưu tập bên dưới.</p><button type="button" class="g-btn g-btn-primary" data-retry>Thử lại</button></div></div></div>`;
    $('[data-retry]', els.arena)?.addEventListener('click', mountGame, { once: true });
  }
}

// ---------- Gọi tên & màn hình kết quả ----------
function award(names, game) {
  const uniq = [...new Set(names)].filter((n) => state.roster.includes(n));
  if (!uniq.length) return;
  uniq.forEach((n) => { if (!state.called.includes(n)) state.called.push(n); });
  state.history.unshift({ names: uniq, gameId: game.id, gameName: game.name, gameIcon: game.icon, at: Date.now() });
  state.history = state.history.slice(0, 40);
  saveState(); renderSide(); openWin(uniq, game);
}

function buildConfetti() {
  const colors = ['#ff6b4a', '#f6be3b', '#2f6fed', '#1f9d74', '#e85b8a', '#7b61d9', '#27a6b8'];
  els.confetti.innerHTML = Array.from({ length: 42 }, (_, i) => `<i style="--x:${(Math.random() * 100).toFixed(1)}%;--c:${colors[i % colors.length]};--d:${(Math.random() * 0.45).toFixed(2)}s;--t:${(1.5 + Math.random() * 1.3).toFixed(2)}s;--r:${Math.round(Math.random() * 720 - 360)}deg;--w:${6 + Math.round(Math.random() * 6)}px;--h:${9 + Math.round(Math.random() * 8)}px;--round:${i % 3 === 0 ? '50%' : '2px'}"></i>`).join('');
}

function openWin(names, game) {
  const multi = names.length > 1;
  els.winKicker.textContent = multi ? `MỜI ${names.length} BẠN CÙNG LÊN BẢNG` : 'MỜI BẠN LÊN BẢNG';
  els.winNames.innerHTML = names.map((n, i) => `<span class="win-name" style="--i:${i}">${esc(n)}</span>`).join('');
  els.winNames.classList.toggle('multi', multi);
  els.winSub.textContent = `Trò ${pad2(game.id)}/100 · ${game.name}${multi ? ` · ${names.length} bạn cùng lên bảng` : ''}`;
  const left = state.roster.filter((n) => !state.called.includes(n)).length;
  if (!state.repeat) els.winFoot.textContent = 'Đang gọi tự do: bạn đã gọi vẫn có thể được gọi lại ở lượt sau.';
  else if (left === 0) els.winFoot.textContent = 'Đã gọi hết cả lớp trong lượt này! Lần tới sẽ bắt đầu lượt mới.';
  else els.winFoot.textContent = `Còn ${left}/${state.roster.length} bạn chưa gọi trong lượt này.`;
  buildConfetti();
  clearTimeout(winCloseTimer);
  els.winModal.hidden = false;
  requestAnimationFrame(() => els.winModal.classList.add('open'));
  lastFocus = document.activeElement;
  setTimeout(() => { els.winClose.focus({ preventScroll: true }); }, 90);
  els.live.textContent = `Mời ${names.join(', ')} lên bảng.`;
  sfx('win');
}

function closeWin() {
  if (els.winModal.hidden) return;
  els.winModal.classList.remove('open');
  clearTimeout(winCloseTimer);
  winCloseTimer = setTimeout(() => { els.winModal.hidden = true; }, 220);
  try { lastFocus?.blur?.(); } catch { /* ignore */ }
  els.arena.focus({ preventScroll: true });
}

function randomGame() {
  const pool = GAMES.filter((g) => g.id !== state.selectedId);
  const game = pool[Math.floor(Math.random() * pool.length)];
  selectGame(game.id, { scroll: true });
  toast(`Đã đổi sang trò ${pad2(game.id)}: ${game.name}`);
}

function selectGame(id, { scroll = true, remount = true } = {}) {
  const game = gameById(id);
  state.selectedId = game.id; saveState();
  applyGameHeader();
  if (remount) mountGame();
  if (scroll) {
    const barH = document.querySelector('.topbar')?.offsetHeight || 0;
    const y = els.stageCard.getBoundingClientRect().top + window.scrollY - barH - 12;
    window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
  }
  els.live.textContent = `Đang mở trò ${game.id}: ${game.name}. ${game.desc}`;
}

// ---------- Sổ gọi tên (cột phải) ----------
function renderSide() {
  const total = state.roster.length;
  const called = state.called.filter((n) => state.roster.includes(n));
  if (called.length !== state.called.length) state.called = called;
  const left = Math.max(0, total - called.length), pct = total ? (called.length / total) * 100 : 0;
  els.statPill.innerHTML = `Sĩ số <b>${total}</b>`;
  els.calledRing.style.setProperty('--p', `${pct.toFixed(1)}%`);
  els.calledRing.querySelector('span').textContent = `${called.length}/${total}`;
  els.calledRing.classList.toggle('full', total > 0 && left === 0);
  els.repeatToggle.checked = state.repeat;
  if (!state.repeat) els.calledSummary.textContent = `Đang gọi tự do — ai cũng có thể được gọi lại. Sổ đã ghi ${called.length} lượt trong phiên này.`;
  else if (!total) els.calledSummary.textContent = 'Chưa có học sinh trong lớp.';
  else if (left === 0) els.calledSummary.textContent = `Đã gọi hết ${total}/${total} bạn trong lượt này. Bấm “Làm mới” để bắt đầu lượt mới.`;
  else els.calledSummary.textContent = `Còn ${left}/${total} bạn chưa được gọi trong lượt này.`;

  els.calledChips.innerHTML = called.length
    ? called.map((n) => `<span class="called-chip">${esc(n)}</span>`).join('')
    : `<span class="called-empty">Chưa gọi bạn nào — sổ đang trống.</span>`;

  els.histCount.textContent = state.history.length ? `${state.history.length} lượt` : '';
  if (!state.history.length) {
    els.historyList.innerHTML = `<li class="hist-empty"><span>📭</span><p>Chưa có lượt gọi nào. Chọn một trò và bấm chơi nhé!</p></li>`;
  } else {
    els.historyList.innerHTML = state.history.slice(0, 8).map((h) => {
      const g = gameById(h.gameId);
      return `<li class="hist-item"><span class="hist-ico" aria-hidden="true">${g.icon || h.gameIcon || '🎲'}</span><div class="hist-main"><b>${esc(h.names.join(', '))}</b><small>Trò ${pad2(h.gameId)} · ${esc(h.gameName || g.name)}</small></div><time>${fmtTime(h.at)}</time></li>`;
    }).join('');
  }
}

// ---------- Thư viện 100 trò ----------
function renderCategoryChips() {
  const counts = Object.fromEntries(CATS.map((c) => [c.id, GAMES.filter((g) => g.cat === c.id).length]));
  els.catChips.innerHTML = `<button type="button" class="cat-chip ${filter.cat === 'all' ? 'active' : ''}" data-cat="all">Tất cả <b>${GAMES.length}</b></button>` +
    CATS.map((c) => `<button type="button" class="cat-chip ${filter.cat === c.id ? 'active' : ''}" data-cat="${c.id}"><span aria-hidden="true">${c.icon}</span>${c.label} <b>${counts[c.id]}</b></button>`).join('');
}

function renderGrid() {
  const q = norm(filter.q.trim());
  const list = GAMES.filter((game) => {
    if (filter.cat !== 'all' && game.cat !== filter.cat) return false;
    if (!q) return true;
    const hay = norm(`${pad2(game.id)} ${game.name} ${game.desc} ${catOf(game).label} ${catOf(game).short}`);
    return q.split(/\s+/).every((part) => hay.includes(part));
  });
  els.resultCount.textContent = `Hiển thị ${list.length}/100 trò${filter.cat !== 'all' ? ` · ${CAT_MAP[filter.cat].label}` : ''}${filter.q.trim() ? ` · từ khóa “${filter.q.trim()}”` : ''}`;
  els.emptySearch.hidden = list.length > 0;
  els.gameGrid.hidden = list.length === 0;
  els.gameGrid.innerHTML = list.map((game) => {
    const cat = catOf(game), on = game.id === state.selectedId;
    return `<button type="button" class="game-card ${on ? 'active' : ''}" data-id="${game.id}" data-cat="${game.cat}" aria-pressed="${on}" style="--k:${(game.id - 1) % 10}">
      <span class="gc-top"><span class="gc-no">${pad2(game.id)}</span><span class="gc-open" ${on ? '' : 'hidden'}>Đang mở</span><span class="gc-icon" aria-hidden="true">${game.icon}</span></span>
      <span class="gc-cat"><i aria-hidden="true"></i>${cat.short}</span>
      <span class="gc-name">${esc(game.name)}</span>
      <span class="gc-desc">${esc(game.desc)}</span>
      <span class="gc-go">Chơi trò này <span aria-hidden="true">→</span></span>
    </button>`;
  }).join('');
}

// ---------- Hộp thoại danh sách lớp ----------
function parseRoster(text) {
  const raw = text.split(/[\n,;]+/).map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const seen = new Set(), names = [];
  raw.forEach((n) => { const key = n.toLowerCase(); if (!seen.has(key)) { seen.add(key); names.push(n.slice(0, 48)); } });
  return { raw, names };
}
function updateRosterCount() {
  const { names } = parseRoster(els.rosterText.value);
  els.rosterCount.textContent = `${names.length} học sinh${names.length === 1 ? '' : ''} · tối đa 60`;
}
function openRoster() {
  clearTimeout(rosterTimer);
  els.rosterText.value = state.roster.join('\n');
  els.rosterError.hidden = true; els.rosterError.textContent = '';
  updateRosterCount();
  els.rosterModal.hidden = false;
  requestAnimationFrame(() => els.rosterModal.classList.add('open'));
  setTimeout(() => { els.rosterText.focus(); els.rosterText.setSelectionRange(els.rosterText.value.length, els.rosterText.value.length); }, 120);
}
function closeRoster() {
  if (els.rosterModal.hidden) return;
  els.rosterModal.classList.remove('open');
  clearTimeout(rosterTimer);
  rosterTimer = setTimeout(() => { els.rosterModal.hidden = true; }, 220);
  els.arena.focus({ preventScroll: true });
}
function saveRoster() {
  const { raw, names } = parseRoster(els.rosterText.value);
  const showErr = (msg) => { els.rosterError.textContent = msg; els.rosterError.hidden = false; };
  if (!names.length) { showErr('Cần ít nhất một học sinh. Mỗi dòng là một tên nhé.'); return; }
  if (raw.length > 60) { showErr(`Danh sách có ${raw.length} dòng, vượt quá giới hạn 60 học sinh. Hãy rút gọn bớt.`); return; }
  const oldRoster = state.roster;
  const added = names.filter((n) => !oldRoster.includes(n)).length, removed = oldRoster.filter((n) => !names.includes(n)).length;
  state.roster = names;
  state.called = state.called.filter((n) => names.includes(n));
  saveState(); closeRoster(); renderSide(); mountGame();
  const extra = added || removed ? ` (thêm ${added}, bỏ ${removed})` : '';
  toast(`Đã lưu danh sách lớp: ${names.length} học sinh${extra}.`);
  els.live.textContent = `Danh sách lớp đã cập nhật: ${names.length} học sinh.`;
}

function syncSoundUI() {
  els.btnSound.classList.toggle('off', !state.sound);
  els.btnSound.setAttribute('aria-pressed', state.sound ? 'true' : 'false');
  els.btnSound.title = state.sound ? 'Đang bật âm thanh — bấm để tắt' : 'Đang tắt âm thanh — bấm để bật';
}

// ---------- Gắn sự kiện ----------
function bind() {
  // Thư viện
  els.catChips.addEventListener('click', (e) => {
    const chip = e.target.closest('.cat-chip'); if (!chip) return;
    filter.cat = chip.dataset.cat; renderCategoryChips(); renderGrid();
  });
  let searchTimer = 0;
  els.searchInput.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => { filter.q = els.searchInput.value; renderGrid(); }, 80);
  });
  els.btnClearFilter.addEventListener('click', () => {
    filter.q = ''; filter.cat = 'all'; els.searchInput.value = ''; renderCategoryChips(); renderGrid(); els.library.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  els.gameGrid.addEventListener('click', (e) => {
    const card = e.target.closest('.game-card'); if (!card) return;
    const id = Number(card.dataset.id);
    selectGame(id, { scroll: true });
    try { card.blur(); } catch { /* ignore */ }
  });
  els.btnNextGame.addEventListener('click', () => { randomGame(); try { els.btnNextGame.blur(); } catch { /* ignore */ } });

  // Đầu trang
  els.btnClass.addEventListener('click', openRoster);
  els.btnSound.addEventListener('click', () => {
    state.sound = !state.sound; saveState(); syncSoundUI();
    if (state.sound) sfx('ding');
  });

  // Cột phải
  els.repeatToggle.addEventListener('change', () => {
    state.repeat = els.repeatToggle.checked; saveState(); renderSide(); mountGame();
    toast(state.repeat ? 'Đã bật “Không gọi trùng”. Bạn đã gọi sẽ được nghỉ lượt.' : 'Đã tắt “Không gọi trùng”. Cả lớp lại cùng vào sân.');
  });
  els.btnResetCalled.addEventListener('click', () => {
    if (!state.called.length) { toast('Sổ lượt này đang trống — chưa có ai cần làm mới.'); return; }
    state.called = []; saveState(); renderSide(); mountGame();
    toast('Đã làm mới lượt gọi. Cả lớp lại vào sân!');
  });

  // Kết quả
  els.winClose.addEventListener('click', closeWin);
  els.winModal.querySelector('[data-close-win]')?.addEventListener('click', closeWin);
  els.winAgain.addEventListener('click', () => { closeWin(); mountGame(); els.arena.focus({ preventScroll: true }); });
  els.winOther.addEventListener('click', () => { closeWin(); randomGame(); els.arena.focus({ preventScroll: true }); });

  // Danh sách lớp
  els.btnCloseRoster.addEventListener('click', closeRoster);
  els.btnCancelRoster.addEventListener('click', closeRoster);
  els.rosterModal.querySelector('[data-close-roster]')?.addEventListener('click', closeRoster);
  els.btnSaveRoster.addEventListener('click', saveRoster);
  els.btnSampleRoster.addEventListener('click', () => { els.rosterText.value = DEFAULT_ROSTER.join('\n'); els.rosterError.hidden = true; updateRosterCount(); els.rosterText.focus(); });
  els.rosterText.addEventListener('input', () => { els.rosterError.hidden = true; updateRosterCount(); });
  els.rosterText.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); saveRoster(); } });

  // Bàn phím
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!els.winModal.hidden) { e.preventDefault(); closeWin(); return; }
      if (!els.rosterModal.hidden) { e.preventDefault(); closeRoster(); return; }
    }
    if (e.key === 'Tab') return;
    const t = e.target;
    const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
    if (typing || !els.winModal.hidden || !els.rosterModal.hidden) return;
    if (e.code === 'Space' || e.key === ' ') {
      if (t && (t.closest?.('button') || t.tagName === 'A')) return; // nút đang focus tự xử lý
      const go = els.arena.querySelector('[data-go]:not([disabled]), [data-single]:not([disabled])');
      if (go) { e.preventDefault(); go.click(); }
    } else if ((e.key === 'r' || e.key === 'R') && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault(); randomGame();
    }
  });
}

// ---------- Khởi động ----------
function init() {
  loadState();
  const errors = validateGames();
  if (errors.length) console.warn('Cảnh báo dữ liệu trò chơi:', errors);
  renderCategoryChips(); renderGrid(); renderSide(); syncSoundUI(); bind();
  applyGameHeader(); mountGame();
  // Nếu danh sách mẫu bị thiếu (trường hợp hiếm), vẫn đảm bảo có trò để chơi.
  if (state.roster.length && !state.repeat) state.called = state.called.filter((n) => state.roster.includes(n));
}
init();
