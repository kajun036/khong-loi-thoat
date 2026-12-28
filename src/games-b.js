// 12 trò: Thẻ bài & bí mật.
import { $, $$, esc, bar, button, clamp, lerp, dieFace } from './core.js';

const g = (id, cat, name, icon, desc, mount) => ({ id, cat, name, icon, desc, mount });
const SUITS = ['♠', '♥', '♦', '♣'], RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const gridCols = (k) => (k <= 2 ? 2 : k <= 4 ? 2 : k <= 6 ? 3 : 4);
const short = (name) => { const p = name.trim().split(/\s+/); const s = p[p.length - 1] || name; return s.length > 9 ? s.slice(0, 8) + '…' : s; };

export const gamesB = [
  g(13, 'cards', 'Rút bài tây', '🃏', 'Bộ bài úp trên bàn. Bấm rút một lá, lá bài lật lên sẽ ghi tên người lên bảng.', (stage, ctx) => {
    const w = ctx.ri(ctx.n), suit = SUITS[ctx.ri(4)], rank = RANKS[ctx.ri(13)];
    stage.innerHTML = `<div class="g g-center g-card-game">
      <div class="g-board">
        <div class="deck-fan" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
        <div class="draw-card-wrap"><div class="pcard" data-card>
          <div class="pcard-inner">
            <div class="pcard-face pcard-back"><span class="pcard-pattern">★</span><small>KHÔNG LỐI THOÁT</small></div>
            <div class="pcard-face pcard-front"><span class="pcard-corner">${rank}<b>${suit}</b></span><span class="pcard-name">${esc(ctx.candidates[w])}</span><span class="pcard-corner bottom">${rank}<b>${suit}</b></span></div>
          </div>
        </div></div>
        <p class="g-status" data-st>Rút một lá bài bất kỳ!</p>
      </div>
      ${bar(button('Rút một lá', 'g-btn-primary', 'data-go'))}
    </div>`;
    const go = $('[data-go]', stage), card = $('[data-card]', stage), st = $('[data-st]', stage);
    ctx.on(go, 'click', () => {
      go.disabled = true; st.textContent = 'Lá bài đang được rút…'; ctx.sound('slide');
      card.classList.add('drawn');
      ctx.later(() => { card.classList.add('flipped'); ctx.sound('flip'); }, 420);
      ctx.later(() => { st.textContent = `${rank}${suit} — ${ctx.candidates[w]}`; ctx.sound('ding'); }, 1000);
      ctx.later(() => ctx.finish(w), 1800);
    });
  }),

  g(14, 'cards', 'Lật thẻ trí nhớ', '🃟', 'Các thẻ đang úp. Chọn một thẻ và lật nó lên — tên trên thẻ là người được gọi.', (stage, ctx) => {
    const fin = ctx.finalists(12), k = fin.names.length;
    const deck = ctx.shuffle(fin.names.map((_, i) => i));
    const cards = deck.map((oi, pos) => `<button type="button" class="mcard" data-i="${oi}" aria-label="Thẻ úp số ${pos + 1}"><span class="mcard-inner"><span class="mcard-face mcard-back">${['✦', '✧', '★', '◆'][pos % 4]}</span><span class="mcard-face mcard-front">${esc(fin.names[oi])}</span></span></button>`).join('');
    stage.innerHTML = `<div class="g g-center g-memory-game">
      <div class="g-board">
        <p class="g-status" data-st>${k < ctx.n ? `${k} thẻ vào bàn · ` : ''}Chọn một thẻ để lật.</p>
        <div class="mcard-grid" style="grid-template-columns:repeat(${gridCols(k)},minmax(0,1fr))">${cards}</div>
      </div>
      ${bar(`<span class="g-tip">Mỗi thẻ chỉ lật một lần. Chọn thật may mắn nhé!</span>`)}
    </div>`;
    const st = $('[data-st]', stage);
    let busy = false;
    ctx.on(stage, 'click', (e) => {
      const card = e.target.closest('.mcard'); if (!card || busy) return; busy = true;
      const oi = Number(card.dataset.i);
      stage.querySelectorAll('.mcard').forEach((c) => { c.disabled = true; if (c !== card) c.classList.add('dim'); });
      card.classList.add('flipped'); ctx.sound('flip');
      st.textContent = `Thẻ vừa lật: ${fin.names[oi]}`;
      ctx.later(() => { ctx.sound('ding'); ctx.later(() => ctx.finish(fin.orig[oi]), 650); }, 650);
    });
  }),

  g(15, 'cards', 'Ô cửa bí mật', '🚪', 'Có nhiều cánh cửa, mỗi cánh giấu một cái tên. Chọn một cánh cửa và mở nó ra.', (stage, ctx) => {
    const fin = ctx.finalists(8), k = fin.names.length;
    const doors = fin.names.map((name, i) => `<button type="button" class="door" data-i="${i}" style="--c:${['#ff6b4a', '#2f6fed', '#1f9d74', '#e85b8a', '#f6be3b', '#7b61d9', '#27a6b8', '#f08a24'][i % 8]}">
      <span class="door-inside"><b>${esc(name)}</b><small>mời lên bảng!</small></span>
      <span class="door-leaf"><i class="door-no">${String(i + 1).padStart(2, '0')}</i><i class="door-knob"></i></span>
      <span class="door-frame"></span></button>`).join('');
    stage.innerHTML = `<div class="g g-center g-door-game">
      <div class="g-board">
        <p class="g-status" data-st>${k < ctx.n ? `${k} cánh cửa · ` : ''}Chọn một cánh cửa để mở.</p>
        <div class="door-grid" style="grid-template-columns:repeat(${gridCols(k)},minmax(0,1fr))">${doors}</div>
      </div>
      ${bar(`<span class="g-tip">Không có cửa nào sai — cửa nào cũng có một bạn đang chờ.</span>`)}
    </div>`;
    const st = $('[data-st]', stage);
    let busy = false;
    ctx.on(stage, 'click', (e) => {
      const door = e.target.closest('.door'); if (!door || busy) return; busy = true;
      const i = Number(door.dataset.i);
      stage.querySelectorAll('.door').forEach((d) => { d.disabled = true; if (d !== door) d.classList.add('dim'); });
      door.classList.add('open'); ctx.sound('creak');
      st.textContent = `Cửa số ${i + 1} mở ra: ${fin.names[i]}`;
      ctx.later(() => { ctx.sound('ding'); ctx.later(() => ctx.finish(fin.orig[i]), 800); }, 900);
    });
  }),

  g(16, 'cards', 'Bóc lịch may mắn', '📅', 'Tờ lịch hôm nay giấu một cái tên ở trang sau. Bấm bóc tờ lịch để xem ai được gọi.', (stage, ctx) => {
    const w = ctx.ri(ctx.n), d = new Date();
    const day = d.getDate(), month = d.getMonth() + 1;
    stage.innerHTML = `<div class="g g-center g-cal-game">
      <div class="g-board">
        <div class="cal-pad" data-pad>
          <div class="cal-rings" aria-hidden="true">${'<i></i>'.repeat(9)}</div>
          <div class="cal-page cal-next"><div class="cal-red">Hôm nay gọi tên</div><div class="cal-day">${String(day).padStart(2, '0')}</div><div class="cal-month">tháng ${month}</div><div class="cal-name">${esc(ctx.candidates[w])}</div></div>
          <div class="cal-page cal-top"><div class="cal-red">LỊCH LÊN BẢNG</div><div class="cal-day">${String(day).padStart(2, '0')}</div><div class="cal-month">tháng ${month}</div><div class="cal-note">bóc tờ lịch ↓</div></div>
        </div>
        <p class="g-status" data-st>Một tờ lịch, một cái tên đang chờ.</p>
      </div>
      ${bar(button('Bóc tờ lịch', 'g-btn-primary', 'data-go'))}
    </div>`;
    const go = $('[data-go]', stage), pad = $('[data-pad]', stage), st = $('[data-st]', stage);
    ctx.on(go, 'click', () => {
      go.disabled = true; pad.classList.add('torn'); ctx.sound('paper');
      st.textContent = 'Tờ lịch vừa được bóc…';
      ctx.later(() => { st.textContent = `Trang lịch hôm nay: ${ctx.candidates[w]}`; ctx.sound('ding'); }, 750);
      ctx.later(() => ctx.finish(w), 1700);
    });
  }),

  g(17, 'cards', 'Kéo khăn bí mật', '🧣', 'Có ai đó đang trốn sau tấm khăn. Kéo tấm khăn xuống (hoặc bấm nút) để lộ diện người được gọi.', (stage, ctx) => {
    const w = ctx.ri(ctx.n);
    stage.innerHTML = `<div class="g g-center g-cloth-game">
      <div class="g-board">
        <div class="cloth-stage" data-cloth-stage>
          <div class="cloth-spot"></div>
          <div class="cloth-name"><small>Hôm nay lên bảng là…</small><b>${esc(ctx.candidates[w])}</b></div>
          <div class="cloth" data-cloth><span>KÉO XUỐNG</span><i>✋</i></div>
          <div class="cloth-rod"></div>
        </div>
        <p class="g-status" data-st>Kéo tấm khăn xuống để xem ai bên dưới.</p>
      </div>
      ${bar(button('Kéo khăn', 'g-btn-primary', 'data-go') + `<span class="g-tip">Hoặc dùng chuột / ngón tay kéo trực tiếp tấm khăn.</span>`)}
    </div>`;
    const go = $('[data-go]', stage), cloth = $('[data-cloth]', stage), st = $('[data-st]', stage);
    let drag = null, busy = false;
    const reveal = () => {
      if (busy) return; busy = true; go.disabled = true;
      cloth.style.transform = ''; cloth.classList.add('pulled'); ctx.sound('whoosh');
      st.textContent = `Người bên dưới tấm khăn: ${ctx.candidates[w]}`;
      ctx.later(() => { ctx.sound('ding'); ctx.later(() => ctx.finish(w), 750); }, 650);
    };
    ctx.on(cloth, 'pointerdown', (e) => { if (busy) return; drag = { y: e.clientY, dy: 0 }; cloth.setPointerCapture?.(e.pointerId); cloth.classList.add('grabbing'); });
    ctx.on(cloth, 'pointermove', (e) => { if (!drag || busy) return; drag.dy = Math.max(0, e.clientY - drag.y); cloth.style.transform = `translateY(${Math.min(drag.dy, 150)}px)`; });
    const endDrag = () => { if (!drag) return; cloth.classList.remove('grabbing'); if (drag.dy > 42) reveal(); else cloth.style.transform = ''; drag = null; };
    ctx.on(cloth, 'pointerup', endDrag); ctx.on(cloth, 'pointercancel', endDrag);
    ctx.on(go, 'click', reveal);
  }),

  g(18, 'cards', 'Hộp quà bất ngờ', '🎁', 'Mỗi hộp quà giấu một cái tên. Chọn một hộp, mở nắp và xem ai bật lên từ trong hộp.', (stage, ctx) => {
    const fin = ctx.finalists(6), k = fin.names.length;
    const cols = ['#ff6b4a', '#2f6fed', '#1f9d74', '#e85b8a', '#f6be3b', '#7b61d9'];
    const boxes = fin.names.map((name, i) => `<button type="button" class="gift" data-i="${i}" style="--c:${cols[i % 6]}">
      <span class="gift-pop"><b>${esc(name)}</b><small>lên bảng nhé!</small></span>
      <span class="gift-body"><i class="gift-ribbon-v"></i></span>
      <span class="gift-lid"><i class="gift-bow">🎀</i></span>
      <span class="gift-shadow"></span></button>`).join('');
    stage.innerHTML = `<div class="g g-center g-gift-game">
      <div class="g-board">
        <p class="g-status" data-st>${k < ctx.n ? `${k} hộp quà · ` : ''}Chọn một hộp quà để mở.</p>
        <div class="gift-grid" style="grid-template-columns:repeat(${k <= 3 ? 3 : 3},minmax(0,1fr))">${boxes}</div>
      </div>
      ${bar(`<span class="g-tip">Mở hộp nào cũng có quà — một bạn học sinh!</span>`)}
    </div>`;
    const st = $('[data-st]', stage);
    let busy = false;
    ctx.on(stage, 'click', (e) => {
      const box = e.target.closest('.gift'); if (!box || busy) return; busy = true;
      const i = Number(box.dataset.i);
      stage.querySelectorAll('.gift').forEach((b) => { b.disabled = true; if (b !== box) b.classList.add('dim'); });
      box.classList.add('open'); ctx.sound('pop');
      st.textContent = `Hộp quà vừa mở: ${fin.names[i]}`;
      ctx.later(() => { ctx.sound('ding'); ctx.later(() => ctx.finish(fin.orig[i]), 850); }, 950);
    });
  }),

  g(19, 'cards', 'Bóng bay nổ tên', '🎈', 'Những quả bóng bay lơ lửng, mỗi quả giấu một cái tên. Chạm vào một quả để làm nó nổ tung.', (stage, ctx) => {
    const fin = ctx.finalists(10), k = fin.names.length;
    const cols = k <= 4 ? k : Math.ceil(k / 2), rows = k <= 4 ? 1 : 2;
    const colors = ['#ff6b4a', '#f6be3b', '#2f6fed', '#1f9d74', '#e85b8a', '#7b61d9', '#27a6b8', '#f08a24', '#ff8f6b', '#4e7ff5'];
    const balloons = fin.names.map((name, i) => {
      const row = Math.floor(i / cols), col = i % cols, inRow = row === rows - 1 ? k - row * cols : cols;
      const x = ((col + 0.5) / inRow) * 100 + (Math.random() - 0.5) * 4;
      const y = rows === 1 ? 46 : row === 0 ? 30 : 62;
      return `<button type="button" class="balloon" data-i="${i}" style="left:${x}%;top:${y}%;--c:${colors[i % colors.length]};--d:${(i * 0.37).toFixed(2)}s"><span class="balloon-skin"><i></i></span><span class="balloon-string"></span></button>`;
    }).join('');
    stage.innerHTML = `<div class="g g-center g-balloon-game">
      <div class="g-board" data-board>
        ${balloons}
        <div class="pop-banner" data-banner></div>
        <p class="g-status" data-st>${k < ctx.n ? `${k} quả bóng · ` : ''}Chạm vào một quả bóng!</p>
      </div>
      ${bar(`<span class="g-tip">Bóng nổ rồi mới biết tên — chọn quả nào cũng được.</span>`)}
    </div>`;
    const st = $('[data-st]', stage), banner = $('[data-banner]', stage);
    let busy = false;
    ctx.on(stage, 'click', (e) => {
      const b = e.target.closest('.balloon'); if (!b || busy) return; busy = true;
      const i = Number(b.dataset.i);
      stage.querySelectorAll('.balloon').forEach((x) => { x.disabled = true; if (x !== b) x.classList.add('dim'); });
      b.classList.add('popped'); ctx.sound('pop');
      banner.innerHTML = `<small>Bóng bay vừa nổ!</small><b>${esc(fin.names[i])}</b>`; banner.classList.add('show');
      st.textContent = 'Bạn vừa chọn quả bóng may mắn!';
      ctx.later(() => { ctx.sound('ding'); ctx.later(() => ctx.finish(fin.orig[i]), 1000); }, 700);
    });
  }),

  g(20, 'cards', 'Mảnh ghép bí ẩn', '🧩', 'Một cái tên đang bị che bởi 12 mảnh ghép. Lật 4 mảnh bất kỳ, phần còn lại sẽ tự mở để lộ người được gọi.', (stage, ctx) => {
    const w = ctx.ri(ctx.n), glyphs = ['✦', '✧', '◆', '●', '▲', '■', '★', '✚', '❖', '◈', '✜', '❂'];
    const tiles = ctx.shuffle(glyphs).map((gl, i) => `<button type="button" class="mosaic-tile" data-tile="${i}" style="--c:${['#2f6fed', '#ff6b4a', '#1f9d74', '#f6be3b'][i % 4]}">${gl}</button>`).join('');
    stage.innerHTML = `<div class="g g-center g-mosaic-game">
      <div class="g-board">
        <p class="g-status" data-st>Lật 4 mảnh ghép để xem ai đang trốn sau đó.</p>
        <div class="mosaic-board" data-board>
          <div class="mosaic-name"><small>Người được gọi là…</small><b>${esc(ctx.candidates[w])}</b><i>${starsRow()}</i></div>
          <div class="mosaic-tiles">${tiles}</div>
        </div>
      </div>
      ${bar(button('Lật hết', 'g-btn-ghost', 'data-go'))}
    </div>`;
    const board = $('[data-board]', stage), st = $('[data-st]', stage), go = $('[data-go]', stage);
    let count = 0, done = false;
    const revealAll = () => {
      if (done) return; done = true; go.disabled = true;
      stage.querySelectorAll('.mosaic-tile').forEach((t) => { t.disabled = true; t.classList.add('gone'); });
      board.classList.add('revealed'); ctx.sound('ding');
      st.textContent = `Mảnh ghép cuối cùng: ${ctx.candidates[w]}`;
      ctx.later(() => ctx.finish(w), 1000);
    };
    ctx.on(stage, 'click', (e) => {
      const tile = e.target.closest('.mosaic-tile'); if (!tile || done) return;
      tile.classList.add('gone'); tile.disabled = true; count++; ctx.sound('flip');
      st.textContent = count < 4 ? `Đã lật ${count}/4 mảnh ghép…` : 'Đủ 4 mảnh rồi — mở tất cả!';
      if (count >= 4) ctx.later(revealAll, 320);
    });
    ctx.on(go, 'click', revealAll);
  }),

  g(21, 'cards', 'Điện thoại bí ẩn', '☎️', 'Chiếc điện thoại cổ đang reo. Nhấc máy lên, đầu dây bên kia sẽ cho biết ai lên bảng.', (stage, ctx) => {
    const w = ctx.ri(ctx.n);
    stage.innerHTML = `<div class="g g-center g-phone-game">
      <div class="g-board">
        <div class="phone-scene">
          <div class="old-phone" data-phone>
            <div class="phone-base"><div class="phone-dial">${Array.from({ length: 9 }, (_, i) => `<i>${i + 1}</i>`).join('')}</div><span class="phone-brand">KHÔNG LỐI THOÁT</span></div>
            <div class="phone-handset"><i class="ear"></i><i class="mouth"></i></div>
          </div>
          <div class="phone-bubble" data-bubble><span data-btext>Reng… reng… reng…</span></div>
        </div>
        <p class="g-status" data-st>Điện thoại đang reo! Ai gọi thế nhỉ?</p>
      </div>
      ${bar(button('Nhấc máy', 'g-btn-primary', 'data-go'))}
    </div>`;
    const go = $('[data-go]', stage), phone = $('[data-phone]', stage), bubble = $('[data-bubble]', stage), btext = $('[data-btext]', stage), st = $('[data-st]', stage);
    ctx.on(go, 'click', () => {
      go.disabled = true; phone.classList.remove('ringing'); phone.classList.add('answered'); ctx.sound('click'); ctx.sound('ring');
      bubble.classList.add('picked'); btext.innerHTML = '<span class="dots"><i></i><i></i><i></i></span>';
      st.textContent = 'A lô… a lô… ai đang nghe máy?';
      ctx.later(() => { btext.innerHTML = `A lô! Hôm nay mời <b>${esc(ctx.candidates[w])}</b> lên bảng nhé!`; bubble.classList.add('revealed'); ctx.sound('ding'); st.textContent = `Đầu dây bên kia: ${ctx.candidates[w]}`; }, 1250);
      ctx.later(() => ctx.finish(w), 2450);
    });
  }),

  g(22, 'cards', 'Thẻ cào bí mật', '🎫', 'Dùng chuột hoặc ngón tay cào lớp bạc trên tấm thẻ. Cào đủ nhiều, cái tên bên dưới sẽ hiện ra.', (stage, ctx) => {
    const w = ctx.ri(ctx.n);
    stage.innerHTML = `<div class="g g-center g-scratch-game">
      <div class="g-board">
        <div class="scratch-card" data-card>
          <div class="scratch-fill" aria-hidden="true"><span>CÀO THẺ</span><small>trúng ai thì lên bảng!</small><i>✦</i><i>✦</i><i>✦</i></div>
          <div class="scratch-name"><small>Chúc mừng! Người được gọi là</small><b>${esc(ctx.candidates[w])}</b></div>
          <canvas data-canvas aria-label="Lớp bạc cần cào"></canvas>
        </div>
        <p class="g-status" data-st>Kéo chuột hoặc ngón tay lên thẻ để cào.</p>
      </div>
      ${bar(button('Cào nhanh giúp tôi', 'g-btn-ghost', 'data-go'))}
    </div>`;
    const canvas = $('[data-canvas]', stage), card = $('[data-card]', stage), st = $('[data-st]', stage), go = $('[data-go]', stage);
    let done = false, drawing = false, moved = 0;
    const reveal = () => {
      if (done) return; done = true; go.disabled = true;
      canvas.classList.add('gone'); card.classList.add('revealed'); ctx.sound('ding');
      st.textContent = `Cào ra rồi: ${ctx.candidates[w]}`;
      ctx.later(() => ctx.finish(w), 1100);
    };
    const setup = () => {
      if (done) return;
      const r = card.getBoundingClientRect(); if (!r.width) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
      const c = canvas.getContext('2d');
      const g = c.createLinearGradient(0, 0, canvas.width, canvas.height);
      g.addColorStop(0, '#cfd6e2'); g.addColorStop(0.45, '#f4f7fb'); g.addColorStop(0.55, '#aeb8c8'); g.addColorStop(1, '#e7ecf3');
      c.fillStyle = g; c.fillRect(0, 0, canvas.width, canvas.height);
      c.fillStyle = 'rgba(255,255,255,.55)';
      for (let i = 0; i < 90; i++) { c.beginPath(); c.arc(Math.random() * canvas.width, Math.random() * canvas.height, Math.random() * 2.5 * dpr, 0, 7); c.fill(); }
      c.fillStyle = '#6f7c93'; c.textAlign = 'center'; c.font = `800 ${Math.round(canvas.width * 0.085)}px "Be Vietnam Pro", sans-serif`;
      c.fillText('CÀO THẺ', canvas.width / 2, canvas.height / 2 - 6 * dpr);
      c.fillStyle = '#8b97ab'; c.font = `600 ${Math.round(canvas.width * 0.04)}px "Be Vietnam Pro", sans-serif`;
      c.fillText('trúng ai thì lên bảng!', canvas.width / 2, canvas.height / 2 + 28 * dpr);
    };
    const scratch = (e) => {
      if (!drawing || done) return;
      const r = canvas.getBoundingClientRect(); const c = canvas.getContext('2d');
      const x = (e.clientX - r.left) * canvas.width / r.width, y = (e.clientY - r.top) * canvas.height / r.height;
      c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(x, y, canvas.width * 0.085, 0, 7); c.fill();
      moved++;
      if (moved % 5 === 0) ctx.sound('scratch');
      if (moved % 8 === 0) {
        const data = c.getImageData(0, 0, canvas.width, canvas.height).data; let clear = 0, total = 0;
        for (let i = 3; i < data.length; i += 64) { total++; if (data[i] < 40) clear++; }
        if (clear / total > 0.4) reveal();
      }
    };
    ctx.on(canvas, 'pointerdown', (e) => { drawing = true; canvas.setPointerCapture?.(e.pointerId); scratch(e); });
    ctx.on(canvas, 'pointermove', scratch);
    ctx.on(canvas, 'pointerup', () => { drawing = false; });
    ctx.on(canvas, 'pointercancel', () => { drawing = false; });
    ctx.on(go, 'click', reveal);
    requestAnimationFrame(setup); setTimeout(setup, 80);
  }),

  g(23, 'cards', 'Sách pop-up kỳ diệu', '📖', 'Một cuốn sách đang đóng. Mở bìa sách ra, nhân vật giấy mang tên người được gọi sẽ bật lên.', (stage, ctx) => {
    const w = ctx.ri(ctx.n);
    stage.innerHTML = `<div class="g g-center g-book-game">
      <div class="g-board">
        <div class="book-scene" data-book>
          <div class="book-spread">
            <div class="book-page left"><span>Chương 100</span><i>Những cái tên hay</i><b>★</b></div>
            <div class="book-page right"><div class="book-popup"><small>Hôm nay mời</small><b>${esc(ctx.candidates[w])}</b><i>lên bảng!</i></div></div>
          </div>
          <div class="book-cover"><span class="book-title">MỞ RA<br>NÀO!</span><small>bấm để mở sách</small><i>✦</i></div>
          <div class="book-spine"></div>
        </div>
        <p class="g-status" data-st>Cuốn sách đang đóng. Mở ra để xem điều bất ngờ!</p>
      </div>
      ${bar(button('Mở sách', 'g-btn-primary', 'data-go'))}
    </div>`;
    const go = $('[data-go]', stage), book = $('[data-book]', stage), st = $('[data-st]', stage);
    ctx.on(go, 'click', () => {
      go.disabled = true; book.classList.add('open'); ctx.sound('paper'); st.textContent = 'Lật bìa sách…';
      ctx.later(() => { book.classList.add('pop'); ctx.sound('pop'); st.textContent = `Nhân vật giấy: ${ctx.candidates[w]}`; }, 780);
      ctx.later(() => { ctx.sound('ding'); ctx.later(() => ctx.finish(w), 900); }, 1450);
    });
  }),

  g(24, 'cards', 'Máy đánh chữ bí mật', '⌨️', 'Chiếc máy đánh chữ cũ sẽ gõ ra tên người được gọi, từng chữ một.', (stage, ctx) => {
    const w = ctx.ri(ctx.n), name = ctx.candidates[w];
    const rows = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
    stage.innerHTML = `<div class="g g-center g-type-game">
      <div class="g-board">
        <div class="type-paper"><span class="type-out" data-out></span><i class="type-caret"></i></div>
        <div class="type-machine">
          <div class="type-keys">${rows.map((r) => `<div class="type-row">${[...r].map((ch) => `<i data-key="${ch}">${ch}</i>`).join('')}</div>`).join('')}<div class="type-space"><i></i></div></div>
          <span class="type-badge">KHÔNG LỐI THOÁT</span>
        </div>
        <p class="g-status" data-st>Bấm nút để máy gõ tên!</p>
      </div>
      ${bar(button('Gõ tên!', 'g-btn-primary', 'data-go'))}
    </div>`;
    const go = $('[data-go]', stage), out = $('[data-out]', stage), st = $('[data-st]', stage), keys = $$('[data-key]', stage);
    ctx.on(go, 'click', () => {
      go.disabled = true; st.textContent = 'Tách… tách… tách…'; ctx.sound('click');
      let typing = true, idx = 0, lit = null;
      ctx.every(() => {
        if (!typing) return;
        if (lit) lit.classList.remove('pressed');
        lit = keys[ctx.ri(keys.length)]; lit.classList.add('pressed');
        ctx.sound('type');
      }, 85);
      ctx.every(() => {
        if (!typing || idx >= name.length) return;
        out.textContent += name[idx++]; ctx.sound('tick');
        if (idx >= name.length) {
          typing = false; if (lit) lit.classList.remove('pressed');
          st.textContent = `Máy gõ xong: ${name}`; ctx.sound('bell');
          ctx.later(() => ctx.finish(w), 1300);
        }
      }, 135);
    });
  }),
];

function starsRow() { return '★ ★ ★'; }
