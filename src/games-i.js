// 5 trò cuối: Nhóm & kết nối.
import { $, $$, esc, bar, button, polar, clamp } from './core.js';

const g = (id, cat, name, icon, desc, mount) => ({ id, cat, name, icon, desc, mount });
const short = (name) => { const p = name.trim().split(/\s+/); const s = p[p.length - 1] || name; return s.length > 9 ? s.slice(0, 8) + '…' : s; };
const initialOf = (name) => {
  const words = name.trim().split(/\s+/); const w = words[words.length - 1] || name;
  let ch = w[0] || '?';
  ch = ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toUpperCase();
  return /[A-Z]/.test(ch) ? ch : '#';
};
const seatPos = (i, k) => {
  if (k === 1) return [50, 50];
  if (k === 2) return i === 0 ? [26, 50] : [74, 50];
  return polar(i, k, 36, 34, 50, 49);
};

export const gamesI = [
  g(96, 'group', 'Chia tổ may mắn', '🎴', 'Cả lớp được chia đều vào các tổ. Chọn một lá bài tổ để lật, rồi xem tia chọn ngẫu nhiên dừng ở bạn nào trong tổ đó.', (stage, ctx) => {
    const n = ctx.n, teamCount = Math.min(4, n), order = ctx.shuffle(ctx.candidates.map((_, i) => i));
    const teams = Array.from({ length: teamCount }, () => []);
    order.forEach((idx, pos) => teams[pos % teamCount].push(idx));
    const cards = teams.map((_, i) => `<button type="button" class="team-card" data-team="${i}" style="--c:${['#ff6b4a', '#2f6fed', '#1f9d74', '#7b61d9'][i % 4]}">
      <span class="team-front"><i>🂠</i><b>TỔ ${i + 1}</b><small>${teams[i].length} thành viên</small></span>
      <span class="team-back"><b>TỔ ${i + 1}</b><span class="team-members">${teams[i].map((idx) => `<i class="team-chip" data-tchip="${idx}">${esc(ctx.candidates[idx])}</i>`).join('')}</span><em data-tnote>Đang chọn người…</em></span>
    </button>`).join('');
    stage.innerHTML = `<div class="g g-center g-team-game">
      <div class="g-board">
        <p class="g-status" data-st>${teamCount} tổ đã được chia đều. Chọn một lá bài để lật tổ của bạn!</p>
        <div class="team-grid" style="grid-template-columns:repeat(${teamCount <= 2 ? 2 : teamCount},minmax(0,1fr))">${cards}</div>
      </div>
      ${bar(`<span class="g-tip">Tổ nào cũng có cơ hội như nhau — lật tổ nào cũng được.</span>`)}
    </div>`;
    const st = $('[data-st]', stage); let busy = false;
    ctx.on(stage, 'click', (e) => {
      const card = e.target.closest('.team-card'); if (!card || busy) return; busy = true;
      const ti = Number(card.dataset.team), members = teams[ti], w = members[ctx.ri(members.length)];
      stage.querySelectorAll('.team-card').forEach((c) => { c.disabled = true; if (c !== card) c.classList.add('dim'); });
      card.classList.add('flipped'); ctx.sound('flip');
      st.textContent = `Tổ ${ti + 1} lên sân khấu! Đang tìm người may mắn trong ${members.length} thành viên…`;
      let cur = -1;
      const id = ctx.every(() => {
        const pick = members[ctx.ri(members.length)];
        if (pick !== cur) { cur = pick; $$('.team-chip.hot', stage).forEach((c) => c.classList.remove('hot')); $(`[data-tchip="${pick}"]`, stage)?.classList.add('hot'); ctx.sound('tick'); }
      }, 95);
      ctx.later(() => {
        clearInterval(id); $$('.team-chip.hot', stage).forEach((c) => c.classList.remove('hot'));
        const chip = $(`[data-tchip="${w}"]`, stage); chip.classList.add('win', 'hot');
        card.classList.add('won'); ctx.sound('ding');
        st.textContent = `Tổ ${ti + 1} chọn ra: ${ctx.candidates[w]}`;
        ctx.later(() => ctx.finish(w), 1300);
      }, 1700);
    });
  }),

  g(97, 'group', 'Chia nhóm ngẫu nhiên', '👥', 'Chọn cỡ nhóm (2–5 bạn), bấm chia nhóm và xem cả lớp được xếp thành từng nhóm. Một nhóm sẽ được khoanh đỏ để cùng lên bảng.', (stage, ctx) => {
    const options = [2, 3, 4, 5].filter((x) => x <= ctx.n);
    stage.innerHTML = `<div class="g g-center g-group-game">
      <div class="g-board">
        <p class="g-status" data-st>Chọn cỡ nhóm rồi bấm “Chia nhóm!”</p>
        <div class="group-grid" data-grid><div class="group-empty"><span>👥</span><p>Các nhóm sẽ xuất hiện ở đây sau khi chia.</p></div></div>
      </div>
      ${bar(`<label class="g-select">Cỡ nhóm <select data-size>${options.map((o) => `<option value="${o}">${o} bạn</option>`).join('')}</select></label>` + button('Chia nhóm!', 'g-btn-primary', 'data-go') + `<span class="g-tip">Nhóm cuối có thể ít hơn một bạn.</span>`)}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), grid = $('[data-grid]', stage), sizeEl = $('[data-size]', stage);
    ctx.on(go, 'click', () => {
      go.disabled = true; sizeEl.disabled = true;
      const size = clamp(Number(sizeEl.value) || 2, 2, ctx.n), order = ctx.shuffle(ctx.candidates.map((_, i) => i)), groups = [];
      for (let i = 0; i < order.length; i += size) groups.push(order.slice(i, i + size));
      grid.innerHTML = groups.map((grp, gi) => `<div class="group-card" data-group="${gi}" style="animation-delay:${gi * 70}ms"><span class="group-no">Nhóm ${gi + 1}</span><div class="group-members">${grp.map((idx) => `<span>${esc(ctx.candidates[idx])}</span>`).join('')}</div></div>`).join('');
      grid.style.gridTemplateColumns = `repeat(${groups.length <= 2 ? groups.length : groups.length <= 4 ? 2 : 3},minmax(0,1fr))`;
      st.textContent = `Đã chia ${groups.length} nhóm. Đang chọn nhóm lên bảng…`; ctx.sound('shuffle');
      const winG = ctx.ri(groups.length);
      ctx.later(() => {
        const el = $(`[data-group="${winG}"]`, stage); el.classList.add('win'); ctx.sound('ding');
        st.textContent = `Nhóm ${winG + 1} được gọi lên bảng: ${groups[winG].map((i) => ctx.candidates[i]).join(', ')}`;
        ctx.later(() => ctx.finish(groups[winG]), 1500);
      }, 1100);
    });
  }),

  g(98, 'group', 'Chuyền nón kỳ diệu', '🎩', 'Các bạn đứng vòng tròn và chuyền nhau chiếc nón theo nhịp trống. Bấm “DỪNG!” khi bạn muốn — ai đang đội nón là người lên bảng.', (stage, ctx) => {
    const fin = ctx.finalists(10), k = fin.names.length;
    const seats = fin.names.map((name, i) => { const [x, y] = seatPos(i, k); return `<span class="pass-seat" data-seat="${i}" style="left:${x}%;top:${y}%">${esc(name)}</span>`; }).join('');
    stage.innerHTML = `<div class="g g-center g-pass-game">
      <div class="g-board">
        <span class="pass-center">CHUYỀN<br>NÓN</span>${seats}<span class="pass-hat" data-hat aria-hidden="true">🎩</span>
        <p class="g-status" data-st>${k < ctx.n ? `${k} bạn vào vòng · ` : ''}Bấm bắt đầu, rồi bấm DỪNG khi muốn chốt người đội nón!</p>
      </div>
      ${bar(button('Bắt đầu chuyền nón!', 'g-btn-primary', 'data-go'))}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), hat = $('[data-hat]', stage), seatEls = $$('.pass-seat', stage);
    let running = false, cur = 0, id = 0;
    const moveHat = (idx) => {
      cur = idx; seatEls.forEach((s, i) => s.classList.toggle('has-hat', i === cur));
      hat.style.left = `${parseFloat(seatEls[cur].style.left)}%`; hat.style.top = `${parseFloat(seatEls[cur].style.top) - 16}%`;
      hat.classList.add('show');
    };
    moveHat(ctx.ri(k));
    const stop = () => {
      if (!running) return; running = false; clearInterval(id); go.disabled = true; go.classList.remove('pulse'); go.textContent = 'Đã dừng!';
      seatEls[cur].classList.add('win'); hat.classList.add('win'); ctx.sound('ding');
      st.textContent = `Chiếc nón dừng lại ở: ${fin.names[cur]}`;
      ctx.later(() => ctx.finish(fin.orig[cur]), 1200);
    };
    ctx.on(go, 'click', () => {
      if (!running) {
        running = true; go.textContent = 'DỪNG!'; go.classList.add('pulse'); st.textContent = 'Nón đang được chuyền… bấm DỪNG khi bạn muốn!'; ctx.sound('drum');
        id = ctx.every(() => { moveHat((cur + 1) % k); ctx.sound('tick'); }, 135);
        ctx.later(() => { if (running) stop(); }, 9000);
      } else stop();
    });
  }),

  g(99, 'group', 'Chữ cái mở đầu', '🔠', 'Hệ thống chọn ngẫu nhiên một chữ cái có trong tên các bạn, rồi chọn ngẫu nhiên một bạn bắt đầu bằng chữ cái đó. Hai vòng quay — một cái tên!', (stage, ctx) => {
    const w = ctx.ri(ctx.n), target = initialOf(ctx.candidates[w]);
    const map = new Map();
    ctx.candidates.forEach((name, i) => { const ch = initialOf(name); if (!map.has(ch)) map.set(ch, []); map.get(ch).push(i); });
    const letters = [...map.keys()];
    const tiles = letters.map((ch) => `<span class="letter-tile" data-letter="${ch}">${ch}</span>`).join('');
    stage.innerHTML = `<div class="g g-center g-initial-game">
      <div class="g-board">
        <p class="g-status" data-st>Bấm quay để chọn chữ cái mở đầu!</p>
        <div class="letter-pool" data-pool>${tiles}</div>
        <div class="initial-stage"><span class="initial-arrow" aria-hidden="true">↓</span><div class="initial-members" data-members><span class="initial-placeholder">Các bạn có tên bắt đầu bằng chữ cái được chọn sẽ hiện ở đây</span></div></div>
      </div>
      ${bar(button('Quay chữ cái!', 'g-btn-primary', 'data-go') + `<span class="g-tip">Vòng 1 chọn chữ cái, vòng 2 chọn bạn trong nhóm chữ cái đó.</span>`)}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), pool = $('[data-pool]', stage), membersEl = $('[data-members]', stage);
    const tileEls = $$('.letter-tile', stage);
    ctx.on(go, 'click', () => {
      go.disabled = true; go.textContent = 'Đang quay chữ cái…'; st.textContent = 'Vòng 1: chữ cái nào sẽ được chọn?'; ctx.sound('click');
      let cur = null;
      const id1 = ctx.every(() => {
        tileEls.forEach((t) => t.classList.remove('hot'));
        cur = tileEls[ctx.ri(tileEls.length)]; cur.classList.add('hot'); ctx.sound('tick');
      }, 85);
      ctx.later(() => {
        clearInterval(id1); tileEls.forEach((t) => t.classList.remove('hot'));
        const tile = $(`[data-letter="${target}"]`, stage); tile.classList.add('picked'); ctx.sound('ding');
        tileEls.forEach((t) => { if (t !== tile) t.classList.add('dim'); });
        st.textContent = `Chữ cái được chọn: ${target}. Vòng 2: ai trong nhóm này sẽ lên bảng?`;
        const group = map.get(target);
        membersEl.innerHTML = group.map((idx) => `<span class="initial-chip" data-ichip="${idx}">${esc(ctx.candidates[idx])}</span>`).join('');
        const chips = $$('.initial-chip', stage);
        go.textContent = 'Đang chọn bạn…';
        let cc = null;
        const id2 = ctx.every(() => {
          chips.forEach((c) => c.classList.remove('hot'));
          cc = chips[ctx.ri(chips.length)]; cc.classList.add('hot'); ctx.sound('tick');
        }, 95);
        ctx.later(() => {
          clearInterval(id2); chips.forEach((c) => c.classList.remove('hot'));
          const chip = $(`[data-ichip="${w}"]`, stage); chip.classList.add('win', 'hot'); ctx.sound('ding');
          go.textContent = 'Đã chọn xong!'; st.textContent = `Chữ ${target} gọi tên: ${ctx.candidates[w]}`;
          ctx.later(() => ctx.finish(w), 1300);
        }, 1150);
      }, 1400);
    });
  }),

  g(100, 'group', 'Đếm vòng tròn', '🔢', 'Các bạn đứng thành vòng tròn. Một bạn được chọn làm điểm bắt đầu, rồi cả vòng cùng đếm theo chiều kim đồng hồ. Ai đứng ở số cuối cùng sẽ lên bảng.', (stage, ctx) => {
    const fin = ctx.finalists(10), k = fin.names.length;
    const seats = fin.names.map((name, i) => { const [x, y] = seatPos(i, k); return `<span class="count-seat" data-seat="${i}" style="left:${x}%;top:${y}%">${esc(name)}</span>`; }).join('');
    stage.innerHTML = `<div class="g g-center g-count-game">
      <div class="g-board">
        <div class="count-ring"><span class="count-center"><b data-num>0</b><small>ĐANG ĐẾM</small></span>${seats}<span class="count-token" data-token aria-hidden="true">🐸</span></div>
        <p class="g-status" data-st>${k < ctx.n ? `${k} bạn vào vòng · ` : ''}Bấm bắt đầu — chú ếch sẽ nhảy quanh vòng tròn và đếm!</p>
      </div>
      ${bar(button('Bắt đầu đếm!', 'g-btn-primary', 'data-go') + `<span class="g-tip">Điểm bắt đầu và số bước đều ngẫu nhiên. Người ở bước cuối cùng lên bảng.</span>`)}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), num = $('[data-num]', stage), token = $('[data-token]', stage), seatEls = $$('.count-seat', stage);
    const place = (idx) => { seatEls.forEach((s, i) => s.classList.toggle('counting', i === idx)); token.style.left = `${parseFloat(seatEls[idx].style.left)}%`; token.style.top = `${parseFloat(seatEls[idx].style.top) - 16}%`; token.classList.add('show'); };
    ctx.on(go, 'click', () => {
      go.disabled = true; const start = ctx.ri(k), steps = 4 + ctx.ri(k + 4);
      place(start); ctx.sound('ribbit'); st.textContent = `Bắt đầu từ ${fin.names[start]}. Cùng đếm ${steps} bước nhé!`;
      for (let s = 1; s <= steps; s++) {
        ctx.later(() => {
          const idx = (start + s) % k; place(idx); num.textContent = s; ctx.sound('hop');
          st.textContent = `Đếm: ${s}… ${s === steps ? 'và dừng!' : ''}`;
          if (s === steps) {
            seatEls[idx].classList.add('win'); token.classList.add('win');
            ctx.later(() => { ctx.sound('ding'); st.textContent = `Bước cuối cùng dừng ở: ${fin.names[idx]}`; ctx.later(() => ctx.finish(fin.orig[idx]), 1200); }, 380);
          }
        }, 380 + s * 210);
      }
    });
  }),
];
