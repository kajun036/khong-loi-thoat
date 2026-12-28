// 12 trò: Trí tuệ & câu đố. Mỗi trò là một dạng câu đố khác nhau; giải xong sẽ hiện người lên bảng.
import { $, $$, esc, bar } from './core.js';

const g = (id, cat, name, icon, desc, mount) => ({ id, cat, name, icon, desc, mount });
const uniq = (arr) => [...new Set(arr)];

/** Gắn sự kiện cho các nút [data-opt]; đúng thì gọi người lên bảng, sai thì cho thử lại. */
function wireChoice(ctx, stage, correct, w, st, okText) {
  const target = String(correct);
  let done = false;
  ctx.on(stage, 'click', (e) => {
    const b = e.target.closest('[data-opt]'); if (!b || done || b.disabled) return;
    if (b.dataset.opt === target) {
      done = true; b.classList.add('ok');
      stage.querySelectorAll('[data-opt]').forEach((x) => { x.disabled = true; if (x !== b) x.classList.add('dim'); });
      ctx.sound('ding');
      st.textContent = `${okText} Người lên bảng: ${ctx.candidates[w]}!`;
      ctx.later(() => ctx.finish(w), 1200);
    } else {
      b.classList.add('bad'); b.disabled = true; ctx.sound('buzz');
      st.textContent = 'Chưa đúng rồi! Thử một đáp án khác nhé.';
    }
  });
}
const optsHtml = (values, cls = '') => `<div class="opt-grid ${cls}">${values.map((v) => `<button type="button" class="opt" data-opt="${esc(v)}">${v}</button>`).join('')}</div>`;

export const gamesE = [
  g(49, 'brain', 'Dãy số bí ẩn', '🔢', 'Tìm số còn thiếu trong dãy. Có 4 lựa chọn — giải đúng sẽ biết ai lên bảng.', (stage, ctx) => {
    const w = ctx.ri(ctx.n);
    const type = ctx.ri(3);
    let seq = [], ans = 0, rule = '';
    if (type === 0) { const s = 2 + ctx.ri(9), d = 2 + ctx.ri(7); seq = [s, s + d, s + 2 * d, s + 3 * d]; ans = s + 4 * d; rule = 'mỗi số cộng thêm ' + d; }
    else if (type === 1) { const s = 1 + ctx.ri(4), r = 2 + ctx.ri(2); seq = [s, s * r, s * r * r, s * r * r * r]; ans = s * r ** 4; rule = 'mỗi số gấp ' + r + ' lần số trước'; }
    else { const s = 1 + ctx.ri(6), a = 2 + ctx.ri(4), b = a + 1 + ctx.ri(4); seq = [s, s + a, s + a + b, s + 2 * a + b, s + 2 * a + 2 * b]; ans = s + 3 * a + 2 * b; rule = `lần lượt cộng ${a}, rồi cộng ${b}`; }
    const options = ctx.shuffle(uniq([ans, ans + 1 + ctx.ri(3), ans - 1 - ctx.ri(3), ans + 4 + ctx.ri(5)])).filter((x) => x > 0).slice(0, 4);
    if (!options.includes(ans)) options[0] = ans;
    stage.innerHTML = `<div class="g g-center g-quiz-game">
      <div class="g-board">
        <p class="g-status" data-st>Tìm số còn thiếu trong dãy sau:</p>
        <div class="seq-row">${seq.map((n) => `<span class="seq-chip">${n}</span>`).join('')}<span class="seq-chip ask">?</span></div>
        ${optsHtml(ctx.shuffle(options))}
        <p class="g-hintline">Gợi ý: ${type === 1 ? 'nhân lên đều đặn' : type === 0 ? 'cộng đều đặn' : 'hai phép cộng luân phiên'}.</p>
      </div>
      ${bar('<span class="g-tip">Chọn đáp án đúng — sai vẫn được chọn lại.</span>')}
    </div>`;
    wireChoice(ctx, stage, ans, w, $('[data-st]', stage), `Chính xác! Quy luật: ${rule}.`);
  }),

  g(50, 'brain', 'Sudoku 4x4', '🧮', 'Mỗi hàng, mỗi cột và mỗi ô vuông 2×2 phải có đủ số 1–4. Ô trống là số nào?', (stage, ctx) => {
    const w = ctx.ri(ctx.n);
    let grid;
    do {
      const base = [[1, 2, 3, 4], [3, 4, 1, 2], [2, 1, 4, 3], [4, 3, 2, 1]];
      const digits = ctx.shuffle([1, 2, 3, 4]);
      grid = base.map((r) => r.map((v) => digits[v - 1]));
      const swapBands = ctx.ri(2) === 1;
      let rows = ctx.shuffle([0, 1]).concat(ctx.shuffle([2, 3])); if (swapBands) rows = rows.slice(2).concat(rows.slice(0, 2));
      grid = rows.map((r) => grid[r]);
      const colsL = ctx.shuffle([0, 1]), colsR = ctx.shuffle([2, 3]); const cols = (ctx.ri(2) ? colsR.concat(colsL) : colsL.concat(colsR));
      grid = grid.map((r) => cols.map((c) => r[c]));
      // xác nhận hợp lệ
    } while (!validSudoku(grid));
    const r = ctx.ri(4), c = ctx.ri(4), ans = grid[r][c];
    const wrong = ctx.shuffle([1, 2, 3, 4].filter((d) => d !== ans)).slice(0, 2);
    const options = ctx.shuffle([ans, ...wrong]);
    const cells = grid.map((row, ri) => row.map((v, ci) => `<span class="sdk-cell ${ri === r && ci === c ? 'missing' : ''} ${(ri === 1 || ri === 3) && ci % 2 === 1 ? 'br' : ''}">${ri === r && ci === c ? '?' : v}</span>`).join('')).join('');
    stage.innerHTML = `<div class="g g-center g-quiz-game">
      <div class="g-board">
        <p class="g-status" data-st>Điền số còn thiếu vào ô vàng:</p>
        <div class="sdk-wrap"><div class="sdk-grid">${cells}</div></div>
        ${optsHtml(options, 'opt-row')}
      </div>
      ${bar('<span class="g-tip">Hàng ngang, cột dọc và mỗi khối 2×2 đều có 1, 2, 3, 4 — không trùng.</span>')}
    </div>`;
    wireChoice(ctx, stage, ans, w, $('[data-st]', stage), 'Chính xác! Ô trống là số ' + ans + '.');
  }),

  g(51, 'brain', 'Phép tính nhanh', '➗', 'Một phép tính hiện ra, bốn đáp án. Tính thật nhanh để tìm ra người kế tiếp lên bảng!', (stage, ctx) => {
    const w = ctx.ri(ctx.n);
    const type = ctx.ri(4), a = 2 + ctx.ri(9), b = 2 + ctx.ri(9), c = 2 + ctx.ri(8);
    let text, ans;
    if (type === 0) { text = `${a} × ${b} + ${c}`; ans = a * b + c; }
    else if (type === 1) { const aa = Math.max(a, b), bb = Math.min(a, b); text = `${aa} × ${bb} − ${c}`; ans = aa * bb - c; }
    else if (type === 2) { text = `(${a} + ${b}) × ${c}`; ans = (a + b) * c; }
    else { text = `${a} + ${b} × ${c}`; ans = a + b * c; }
    const options = ctx.shuffle(uniq([ans, ans + 1, ans - 2, ans + c, ans - 1, ans + b])).slice(0, 4);
    if (!options.includes(ans)) options[0] = ans;
    stage.innerHTML = `<div class="g g-center g-quiz-game">
      <div class="g-board">
        <p class="g-status" data-st>Tính giá trị của phép tính:</p>
        <div class="math-big">${text} <span>= ?</span></div>
        ${optsHtml(ctx.shuffle(options))}
      </div>
      ${bar('<span class="g-tip">Nhân chia trước, cộng trừ sau; có ngoặc thì làm trong ngoặc trước.</span>')}
    </div>`;
    wireChoice(ctx, stage, ans, w, $('[data-st]', stage), `Chính xác! ${text} = ${ans}.`);
  }),

  g(52, 'brain', 'Ký hiệu lạc loài', '🔍', 'Trong lưới ký hiệu có duy nhất một ký hiệu khác với những ký hiệu còn lại. Tìm nó thật nhanh!', (stage, ctx) => {
    const w = ctx.ri(ctx.n);
    const pairs = [['B', '8'], ['O', 'Q'], ['M', 'W'], ['E', 'F'], ['P', 'R'], ['6', '9'], ['●', '○'], ['▲', '△'], ['★', '☆'], ['◆', '◇'], ['♥', '♡'], ['♣', '♠']];
    const [common, odd] = pairs[ctx.ri(pairs.length)], cols = 5, total = 20, oddPos = ctx.ri(total);
    const cells = Array.from({ length: total }, (_, i) => `<button type="button" class="odd-cell" data-odd="${i === oddPos ? '1' : '0'}" style="--rot:${(ctx.ri(7) - 3) * 2}deg">${i === oddPos ? odd : common}</button>`).join('');
    stage.innerHTML = `<div class="g g-center g-quiz-game">
      <div class="g-board">
        <p class="g-status" data-st>Ký hiệu nào không giống những ký hiệu còn lại?</p>
        <div class="odd-grid" style="grid-template-columns:repeat(${cols},minmax(0,1fr))">${cells}</div>
      </div>
      ${bar('<span class="g-tip">Bấm đúng ký hiệu lạ — bấm nhầm thì ô đó sẽ khóa lại.</span>')}
    </div>`;
    const st = $('[data-st]', stage);
    let done = false;
    ctx.on(stage, 'click', (e) => {
      const b = e.target.closest('.odd-cell'); if (!b || done || b.disabled) return;
      if (b.dataset.odd === '1') {
        done = true; b.classList.add('ok'); ctx.sound('ding');
        stage.querySelectorAll('.odd-cell').forEach((x) => { x.disabled = true; if (x !== b) x.classList.add('dim'); });
        st.textContent = `Chính xác! Ký hiệu lạ là “${odd}”. Người lên bảng: ${ctx.candidates[w]}!`;
        ctx.later(() => ctx.finish(w), 1200);
      } else { b.classList.add('bad'); b.disabled = true; ctx.sound('buzz'); st.textContent = 'Chưa phải ký hiệu lạ. Thử ô khác nhé!'; }
    });
  }),

  g(53, 'brain', 'Tìm bóng đúng', '🕶️', 'Một chiếc bóng đen xuất hiện. Trong ba hình, hình nào tạo ra chiếc bóng này?', (stage, ctx) => {
    const w = ctx.ri(ctx.n);
    const pool = ['🦋', '🐞', '🐢', '🐘', '🦒', '🐬', '🐙', '🦀', '🌻', '🍄', '🚀', '🚲', '⚓', '🎈', '🎸', '☂️', '🐧', '🦉', '🐸', '🐳', '🦕', '🦚', '🐿️', '🦩'];
    const picks = ctx.shuffle(pool).slice(0, 3), correct = picks[ctx.ri(3)];
    stage.innerHTML = `<div class="g g-center g-quiz-game">
      <div class="g-board">
        <p class="g-status" data-st>Chiếc bóng này thuộc về hình nào?</p>
        <div class="shadow-target" aria-label="Bóng đen bí ẩn"><span style="filter:brightness(0) saturate(0);opacity:.86">${correct}</span></div>
        <div class="opt-grid opt-three">${picks.map((p) => `<button type="button" class="opt opt-emoji" data-opt="${p}">${p}</button>`).join('')}</div>
      </div>
      ${bar('<span class="g-tip">Nhìn đường viền của bóng để đoán hình.</span>')}
    </div>`;
    wireChoice(ctx, stage, correct, w, $('[data-st]', stage), `Chính xác! Bóng của ${correct}.`);
  }),

  g(54, 'brain', 'Giải mã Morse', '📡', 'Mỗi chấm và gạch là một chữ cái trong mã Morse. Giải mã tín hiệu sau để biết ai lên bảng.', (stage, ctx) => {
    const w = ctx.ri(ctx.n);
    const MORSE = { A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..' };
    const keys = ctx.shuffle(Object.keys(MORSE)).slice(0, 4), correct = keys[ctx.ri(4)];
    const beads = MORSE[correct].split('').map((ch) => `<span class="morse-bead ${ch === '.' ? 'dot' : 'dash'}"></span>`).join('<i></i>');
    stage.innerHTML = `<div class="g g-center g-quiz-game">
      <div class="g-board">
        <p class="g-status" data-st>Tín hiệu Morse này là chữ cái nào?</p>
        <div class="morse-code" data-code>${beads}</div>
        ${optsHtml(keys, 'opt-row opt-letters')}
      </div>
      ${bar('<span class="g-tip">Chấm tròn là “tích”, gạch ngang là “tè”. Một chữ cái có tối đa 4 tín hiệu.</span>')}
    </div>`;
    wireChoice(ctx, stage, correct, w, $('[data-st]', stage), `Chính xác! ${correct} = ${MORSE[correct].replace(/\./g, '•').replace(/-/g, '—')}.`);
  }),

  g(55, 'brain', 'Đếm hình vuông', '⬜', 'Trong lưới ô vuông này có tất cả bao nhiêu hình vuông, kể cả hình lớn ghép từ nhiều ô nhỏ?', (stage, ctx) => {
    const w = ctx.ri(ctx.n), n = 3 + ctx.ri(3), ans = (n * (n + 1) * (2 * n + 1)) / 6;
    const options = ctx.shuffle(uniq([ans, ans + n, ans - n, n * n, ans + n + 2, ans - 2]).filter((x) => x > 0)).slice(0, 4);
    if (!options.includes(ans)) options[0] = ans;
    stage.innerHTML = `<div class="g g-center g-quiz-game">
      <div class="g-board">
        <p class="g-status" data-st>Có tất cả bao nhiêu hình vuông trong lưới ${n}×${n}?</p>
        <div class="square-grid" style="grid-template-columns:repeat(${n},1fr)">${'<i></i>'.repeat(n * n)}</div>
        ${optsHtml(ctx.shuffle(options), 'opt-row opt-nums')}
      </div>
      ${bar(`<span class="g-tip">Đừng quên các hình vuông lớn ghép từ 4 ô, 9 ô… nhé!</span>`)}
    </div>`;
    wireChoice(ctx, stage, ans, w, $('[data-st]', stage), `Chính xác! ${Array.from({ length: n }, (_, i) => (n - i) ** 2).join(' + ')} = ${ans} hình vuông.`);
  }),

  g(56, 'brain', 'Ô chữ mất chữ', '🔤', 'Một chữ cái đã bị xóa khỏi từ. Đọc gợi ý và chọn chữ còn thiếu để hoàn thành ô chữ.', (stage, ctx) => {
    const w = ctx.ri(ctx.n);
    const bank = [['MÈO', 'Con vật kêu meo meo'], ['CHÓ', 'Con vật trung thành, giữ nhà'], ['CÁ', 'Sống dưới nước, bơi bằng vây'], ['SÁCH', 'Dùng để đọc và học'], ['BÚT', 'Dùng để viết'], ['TRỐNG', 'Dụng cụ gõ trong giờ học'], ['MƯA', 'Nước rơi từ mây xuống'], ['NẮNG', 'Ánh sáng ấm áp ban ngày'], ['HOA', 'Nở rực rỡ trong vườn'], ['BÀN', 'Đồ dùng để ngồi học'], ['GHẾ', 'Đồ dùng để ngồi'], ['SÔNG', 'Dòng nước chảy dài'], ['NÚI', 'Cao và lớn, thường có rừng'], ['BIỂN', 'Rộng mênh mông, có sóng'], ['TRĂNG', 'Sáng vào đêm rằm'], ['SAO', 'Lấp lánh trên bầu trời đêm'], ['ĐÈN', 'Bật lên là sáng'], ['GIÀY', 'Mang ở chân khi đi học'], ['TÀU', 'Chạy trên đường ray'], ['CHIM', 'Bay lượn trên trời'], ['BƯỚM', 'Có đôi cánh sặc sỡ'], ['LÁ', 'Mọc trên cành cây'], ['CỬA', 'Đi qua để vào phòng'], ['MÂY', 'Trắng xốp, trôi trên trời']];
    const [word, clue] = bank[ctx.ri(bank.length)];
    const pos = ctx.ri(word.length), correct = word[pos];
    const alphabet = 'AĂÂBCDĐEÊGHIKLMNOÔƠPQRSTUƯVXY'.split('').filter((c) => c !== correct);
    const options = ctx.shuffle([correct, ...ctx.shuffle(alphabet).slice(0, 3)]);
    const display = [...word].map((ch, i) => `<span class="word-cell ${i === pos ? 'blank' : ''}">${i === pos ? '?' : ch}</span>`).join('');
    stage.innerHTML = `<div class="g g-center g-quiz-game">
      <div class="g-board">
        <p class="g-status" data-st>Gợi ý: <b>${clue}</b></p>
        <div class="word-row">${display}</div>
        ${optsHtml(options, 'opt-row opt-letters')}
      </div>
      ${bar('<span class="g-tip">Chọn chữ cái còn thiếu để lấp đầy ô trống.</span>')}
    </div>`;
    wireChoice(ctx, stage, correct, w, $('[data-st]', stage), `Chính xác! Từ hoàn chỉnh là “${word}”.`);
  }),

  g(57, 'brain', 'Cờ caro thắng nhanh', '⭕', 'Bàn cờ caro 3×3, quân X sắp đi. Chỉ có vài nước đi giúp X thắng ngay — tìm và bấm đúng ô đó!', (stage, ctx) => {
    const w = ctx.ri(ctx.n);
    const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
    let b;
    do {
      b = Array(9).fill('');
      const line = LINES[ctx.ri(8)], ei = ctx.ri(3), empty = line[ei];
      line.forEach((c, i) => { if (i !== ei) b[c] = 'X'; });
      const outside = ctx.shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8].filter((c) => !line.includes(c)));
      b[outside[0]] = 'X';
      b[outside[1]] = 'O'; b[outside[2]] = 'O'; b[outside[3]] = 'O';
      if (LINES.some((l) => l.every((c) => b[c] === 'O'))) continue;
    } while (!b || LINES.some((l) => l.every((c) => b[c] === 'O')) || !LINES.some((l) => { const e = l.filter((c) => b[c] === ''); return e.length === 1 && l.filter((c) => b[c] === 'X').length === 2; }));
    const isWin = (cell) => LINES.some((l) => l.includes(cell) && l.every((c) => b[c] === 'X' || c === cell));
    const cells = b.map((v, i) => `<button type="button" class="ttt-cell ${v === 'X' ? 'x' : v === 'O' ? 'o' : ''}" data-cell="${i}" ${v ? 'disabled' : ''}>${v || ''}</button>`).join('');
    stage.innerHTML = `<div class="g g-center g-quiz-game">
      <div class="g-board">
        <p class="g-status" data-st>Quân X đi trước. Bấm vào ô trống để X thắng ngay lập tức!</p>
        <div class="ttt-board">${cells}</div>
      </div>
      ${bar('<span class="g-tip">Tìm hàng ngang, cột dọc hoặc đường chéo đang có hai quân X.</span>')}
    </div>`;
    const st = $('[data-st]', stage);
    let done = false;
    ctx.on(stage, 'click', (e) => {
      const cell = e.target.closest('.ttt-cell'); if (!cell || done || cell.disabled) return;
      const i = Number(cell.dataset.cell);
      if (isWin(i)) {
        done = true; cell.textContent = 'X'; cell.classList.add('x', 'win');
        stage.querySelectorAll('.ttt-cell').forEach((c) => { c.disabled = true; });
        ctx.sound('ding'); st.textContent = `X thắng ngay! Ba quân X tạo thành một hàng. Người lên bảng: ${ctx.candidates[w]}!`;
        ctx.later(() => ctx.finish(w), 1400);
      } else { cell.classList.add('bad'); cell.disabled = true; ctx.sound('buzz'); st.textContent = 'Nước này chưa thắng ngay. Tìm hàng khác có hai quân X nhé!'; }
    });
  }),

  g(58, 'brain', 'Quy luật hình mẫu', '🔁', 'Các hình xếp theo một quy luật. Hình nào sẽ xuất hiện tiếp theo trong dãy?', (stage, ctx) => {
    const w = ctx.ri(ctx.n), pool = ['🍎', '🌙', '⭐', '🌼', '🐟', '🍀', '🎈', '🔺', '🟦', '🟡', '❤️', '☀️', '🍄', '🐞'];
    const kind = ctx.ri(4), arr = ctx.shuffle(pool);
    let shown = [], ans = '', explain = '';
    if (kind === 0) { const [a, b] = arr; shown = [a, b, a, b, a]; ans = b; explain = 'hai hình lặp lại luân phiên'; }
    else if (kind === 1) { const [a, b] = arr; shown = [a, a, b, b, a]; ans = a; explain = 'mỗi hình lặp lại hai lần'; }
    else if (kind === 2) { const [a, b, c] = arr; shown = [a, b, c, a, b]; ans = c; explain = 'ba hình lặp lại theo vòng'; }
    else { shown = ['➡️', '⬇️', '⬅️', '⬆️']; ans = '➡️'; explain = 'mũi tên xoay 90° theo chiều kim đồng hồ'; pool.splice(0, pool.length, '⬆️', '➡️', '⬇️', '⬅️'); }
    const choices = ctx.shuffle([ans, ...ctx.shuffle(pool.filter((x) => x !== ans)).slice(0, 3)]);
    stage.innerHTML = `<div class="g g-center g-quiz-game">
      <div class="g-board">
        <p class="g-status" data-st>Hình nào điền vào dấu chấm hỏi?</p>
        <div class="pattern-row">${shown.map((s) => `<span class="pattern-chip">${s}</span>`).join('')}<span class="pattern-chip ask">?</span></div>
        <div class="opt-grid opt-four">${choices.map((p) => `<button type="button" class="opt opt-emoji" data-opt="${p}">${p}</button>`).join('')}</div>
      </div>
      ${bar('<span class="g-tip">Đọc to dãy hình và đoán xem quy luật lặp lại là gì.</span>')}
    </div>`;
    wireChoice(ctx, stage, ans, w, $('[data-st]', stage), `Chính xác! Quy luật: ${explain}.`);
  }),

  g(59, 'brain', 'Từ khác nhóm', '🗂️', 'Ba từ cùng thuộc một nhóm, một từ không cùng nhóm. Tìm từ “lạc loài” để mở lời mời lên bảng.', (stage, ctx) => {
    const w = ctx.ri(ctx.n);
    const groups = [
      ['Con vật', ['Mèo', 'Chó', 'Thỏ', 'Gà', 'Vịt']],
      ['Trái cây', ['Táo', 'Cam', 'Chuối', 'Xoài', 'Nho']],
      ['Đồ dùng học tập', ['Bút', 'Thước', 'Tẩy', 'Vở', 'Phấn']],
      ['Phương tiện', ['Xe đạp', 'Ô tô', 'Tàu hỏa', 'Máy bay', 'Thuyền']],
      ['Màu sắc', ['Đỏ', 'Xanh', 'Vàng', 'Tím', 'Trắng']],
      ['Món ăn', ['Cơm', 'Phở', 'Bánh mì', 'Cháo', 'Bún']],
      ['Thiên nhiên', ['Núi', 'Sông', 'Biển', 'Mây', 'Mưa']],
    ];
    const gi = ctx.shuffle(groups.map((_, i) => i)), [gA, itemsA] = groups[gi[0]], [gB, itemsB] = groups[gi[1]];
    const pickedA = ctx.shuffle(itemsA).slice(0, 3), odd = ctx.shuffle(itemsB)[0];
    const words = ctx.shuffle([...pickedA, odd]);
    stage.innerHTML = `<div class="g g-center g-quiz-game">
      <div class="g-board">
        <p class="g-status" data-st>Từ nào không cùng nhóm với ba từ còn lại?</p>
        <div class="oddword-grid">${words.map((word) => `<button type="button" class="opt word-opt" data-opt="${esc(word)}">${esc(word)}</button>`).join('')}</div>
      </div>
      ${bar('<span class="g-tip">Ba từ kia cùng thuộc một nhóm — từ còn lại thì không.</span>')}
    </div>`;
    wireChoice(ctx, stage, odd, w, $('[data-st]', stage), `Chính xác! “${odd}” thuộc nhóm ${gB}, còn ba từ kia là ${gA.toLowerCase()}.`);
  }),

  g(60, 'brain', 'Toán hình vui', '🍎', 'Các hình vui che những con số. Từ hai phép tính, hãy tìm giá trị của hình còn thiếu.', (stage, ctx) => {
    const w = ctx.ri(ctx.n);
    const pool = ctx.shuffle(['🍎', '🍌', '🍓', '⭐', '🍀', '🎈', '🐟', '🍩', '🌻', '🚗', '🐝', '🍇']), [A, B] = pool;
    const x = 2 + ctx.ri(8), y = 2 + ctx.ri(8), options = ctx.shuffle(uniq([y, y + 1, y - 1, y + 2, x, y + 3]).filter((v) => v > 0)).slice(0, 4);
    if (!options.includes(y)) options[0] = y;
    stage.innerHTML = `<div class="g g-center g-quiz-game">
      <div class="g-board">
        <p class="g-status" data-st>${B} bằng bao nhiêu?</p>
        <div class="emoji-eq"><div><span>${A}</span><b>+</b><span>${A}</span><b>=</b><em>${2 * x}</em></div><div><span>${A}</span><b>+</b><span>${B}</span><b>=</b><em>${x + y}</em></div></div>
        ${optsHtml(ctx.shuffle(options), 'opt-row opt-nums')}
      </div>
      ${bar('<span class="g-tip">Tìm giá trị của hình đầu tiên, rồi thay vào phép tính thứ hai.</span>')}
    </div>`;
    wireChoice(ctx, stage, y, w, $('[data-st]', stage), `Chính xác! ${A} = ${x} nên ${B} = ${y}.`);
  }),
];

function validSudoku(grid) {
  for (let r = 0; r < 4; r++) if (new Set(grid[r]).size !== 4) return false;
  for (let c = 0; c < 4; c++) if (new Set(grid.map((r) => r[c])).size !== 4) return false;
  for (const [r0, c0] of [[0, 0], [0, 2], [2, 0], [2, 2]]) {
    const box = []; for (let r = r0; r < r0 + 2; r++) for (let c = c0; c < c0 + 2; c++) box.push(grid[r][c]);
    if (new Set(box).size !== 4) return false;
  }
  return true;
}
