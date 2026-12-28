// Sân đấu loại trực tiếp dùng chung cho 6 trò đối kháng.
import { $, $$, esc, bar, clamp } from './core.js';

const HANDS = ['✊', '✋', '✌️'];
const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const SUITS = ['♠', '♥', '♦', '♣'];
const LABELS = { 2: ['Chung kết'], 4: ['Bán kết', 'Chung kết'], 8: ['Tứ kết', 'Bán kết', 'Chung kết'] };

const placeholder = { rps: '✊', sumo: '🤼', penalty: '⚽', cards: '🂠', dice: '🎲', coin: '🪙' };
const hint = {
  rps: 'Bao búa kéo — ai thắng thì đi tiếp, thua thì rời sân. Trận chung kết là người cuối cùng!',
  sumo: 'Các đô vật đẩy nhau trên võ đài. Ai đẩy văng đối thủ sẽ tiến vào vòng trong.',
  penalty: 'Mỗi cặp đá luân lưu 3 lượt. Đội ghi nhiều bàn hơn sẽ đi tiếp.',
  cards: 'Mỗi bạn rút một lá bài. Lá cao hơn thắng — cùng lúc cả bốn cặp đấu của vòng.',
  dice: 'Mỗi bạn đổ một viên xúc xắc. Ai ra số lớn hơn sẽ đi tiếp.',
  coin: 'Mỗi cặp tung một đồng xu. Mặt nào ngửa lên thì bạn ở phía đó thắng.',
};

function sideHtml(kind, side, entry, hidden = false) {
  const name = hidden ? 'Chờ kết quả' : entry ? esc(entry.name) : '—';
  return `<div class="br-side${hidden ? ' pending' : ''}" data-side="${side}"><span class="br-ico" aria-hidden="true">${hidden ? '?' : placeholder[kind]}</span><span class="br-name">${name}</span></div>`;
}

function buildPlan(entries) {
  const size = entries.length <= 2 ? 2 : entries.length <= 4 ? 4 : 8;
  let slots = [...entries]; while (slots.length < size) slots.push(null);
  const rounds = []; let cur = slots;
  while (cur.length > 1) {
    const ms = [], next = [];
    for (let i = 0; i < cur.length; i += 2) {
      const a = cur[i], b = cur[i + 1];
      let winner;
      if (!a) winner = b; else if (!b) winner = a; else winner = Math.random() < 0.5 ? a : b;
      ms.push({ a, b, winner });
      next.push(winner);
    }
    rounds.push(ms); cur = next;
  }
  return { rounds, champion: rounds[rounds.length - 1][0].winner };
}

function resolveVisual(kind, match, winSide) {
  const loseSide = winSide === 'a' ? 'b' : 'a', w = match[winSide], l = match[loseSide];
  const res = { note: '' };
  if (kind === 'rps') {
    const wi = Math.floor(Math.random() * 3), li = (wi + 2) % 3;
    res[winSide] = HANDS[wi]; res[loseSide] = HANDS[li]; res.note = `${w.name} thắng!`;
  } else if (kind === 'sumo') {
    res[winSide] = '💪'; res[loseSide] = '💫'; res.note = `${w.name} đẩy văng đối thủ!`;
  } else if (kind === 'penalty') {
    const ws = 2 + Math.floor(Math.random() * 2), ls = Math.floor(Math.random() * ws);
    res[winSide] = '⚽'; res[loseSide] = '😵'; res.note = `${ws}–${ls} trên chấm luân lưu`;
  } else if (kind === 'cards') {
    const lv = 2 + Math.floor(Math.random() * 8), wv = lv + 1 + Math.floor(Math.random() * (13 - lv));
    res[winSide] = `${RANKS[wv - 2]}${SUITS[Math.floor(Math.random() * 4)]}`;
    res[loseSide] = `${RANKS[lv - 2]}${SUITS[Math.floor(Math.random() * 4)]}`;
    res.note = `${res[winSide]} thắng ${res[loseSide]}`;
  } else if (kind === 'dice') {
    const lv = 1 + Math.floor(Math.random() * 3), wv = 4 + Math.floor(Math.random() * 3);
    res[winSide] = `<b class="mini-die">${wv}</b>`; res[loseSide] = `<b class="mini-die lost">${lv}</b>`;
    res.note = `${wv} > ${lv} — ${w.name} đi tiếp!`;
  } else {
    const winFace = Math.random() < 0.5 ? 'NGỬA' : 'SẤP', loseFace = winFace === 'NGỬA' ? 'SẤP' : 'NGỬA';
    res[winSide] = `<b class="coin-face">${winFace}</b>`; res[loseSide] = `<b class="coin-face lost">${loseFace}</b>`;
    res.note = `Đồng xu lật mặt ${winFace}`;
  }
  return res;
}

/**
 * Chạy một giải đấu loại trực tiếp.
 * @param {HTMLElement} stage
 * @param {object} ctx
 * @param {'rps'|'sumo'|'penalty'|'cards'|'dice'|'coin'} kind
 */
export function runBracket(stage, ctx, kind) {
  const fin = ctx.finalists(8);
  const entries = fin.names.map((name, i) => ({ name, orig: fin.orig[i] }));
  const plan = buildPlan(entries);
  const colLabels = LABELS[plan.rounds[0].length * 2] || LABELS[8];
  const R = plan.rounds.length;
  const cols = plan.rounds.map((matches, r) => `<div class="br-col" data-r="${r}">
      <span class="br-col-label">${colLabels[r]}</span>
      <div class="br-matches">${matches.map((m, mi) => `<div class="br-match" data-r="${r}" data-m="${mi}">
        ${sideHtml(kind, 'a', m.a, r > 0)}${sideHtml(kind, 'b', m.b, r > 0)}
        <div class="br-note"></div>
      </div>`).join('')}</div>
    </div>`).join('');
  stage.innerHTML = `<div class="g g-center g-bracket g-br-${kind}">
    <div class="g-board">
      <p class="g-status" data-st>${entries.length < ctx.n ? `${entries.length} bạn vào vòng loại trực tiếp · ` : ''}Bấm bắt đầu để bốc thăm và vào trận!</p>
      <div class="br-scroll"><div class="br-cols" style="--cols:${R}">${cols}</div></div>
    </div>
    ${bar(`<button class="g-btn g-btn-primary" type="button" data-go>Vào trận!</button><span class="g-tip">${hint[kind]}</span>`)}
  </div>`;
  const st = $('[data-st]', stage), go = $('[data-go]', stage);
  const finalMatch = () => $(`.br-match[data-r="${R - 1}"][data-m="0"]`, stage);
  const setSide = (r, m, side, entry) => {
    const el = $(`.br-match[data-r="${r}"][data-m="${m}"] .br-side[data-side="${side}"]`, stage);
    if (!el) return;
    el.querySelector('.br-ico').innerHTML = placeholder[kind];
    el.querySelector('.br-name').textContent = entry ? entry.name : '—';
    el.classList.remove('won', 'lost'); el.classList.add('pending');
  };
  const advance = (r, m, entry) => { if (r + 1 < R) setSide(r + 1, Math.floor(m / 2), m % 2 === 0 ? 'a' : 'b', entry); };

  const runRound = (r) => {
    const isFinal = r === R - 1;
    const matches = plan.rounds[r];
    const els = $$(`.br-match[data-r="${r}"]`, stage);
    $(`.br-col[data-r="${r}"]`, stage)?.classList.add('live');
    st.textContent = isFinal ? 'Trận chung kết bắt đầu!' : `${colLabels[r]} bắt đầu!`;
    ctx.sound(isFinal ? 'drum' : 'whistle');
    const activeDur = isFinal ? 1400 : 1050;
    if (isFinal) els[0]?.classList.add('final-match');

    els.forEach((el, m) => {
      const match = matches[m];
      if (!match.a || !match.b) {
        const wSide = match.a ? 'a' : 'b';
        el.classList.add('bye');
        el.querySelector(`.br-side[data-side="${wSide}"]`)?.classList.add('won');
        el.querySelector('.br-note').textContent = 'Vào thẳng vòng sau';
        advance(r, m, match.winner);
      } else {
        el.classList.add('active');
      }
    });

    ctx.later(() => {
      els.forEach((el, m) => {
        const match = matches[m];
        if (!match.a || !match.b) { if (isFinal) crown(match.winner); return; }
        const winSide = match.winner === match.a ? 'a' : 'b', loseSide = winSide === 'a' ? 'b' : 'a';
        const res = resolveVisual(kind, match, winSide);
        match._res = res;
        el.classList.remove('active');
        el.classList.add('resolved');
        const wEl = el.querySelector(`.br-side[data-side="${winSide}"]`), lEl = el.querySelector(`.br-side[data-side="${loseSide}"]`);
        wEl.classList.remove('pending'); wEl.classList.add('won'); wEl.querySelector('.br-ico').innerHTML = res[winSide];
        lEl.classList.remove('pending'); lEl.classList.add('lost'); lEl.querySelector('.br-ico').innerHTML = res[loseSide];
        el.querySelector('.br-note').textContent = res.note;
        advance(r, m, match.winner);
        ctx.sound('hit');
        if (isFinal) crown(match.winner);
      });
      if (isFinal) {
        st.textContent = `Nhà vô địch: ${plan.champion.name}!`; ctx.sound('cheer');
        ctx.later(() => ctx.finish(plan.champion.orig), 1150);
      } else {
        ctx.later(() => runRound(r + 1), 560);
      }
    }, activeDur);
  };

  function crown(winner) {
    const fm = finalMatch(); if (!fm) return;
    fm.classList.add('champion');
    fm.querySelectorAll('.br-side.won').forEach((s) => s.classList.add('champion-side'));
  }

  ctx.on(go, 'click', () => {
    go.disabled = true;
    runRound(0);
  });
}
