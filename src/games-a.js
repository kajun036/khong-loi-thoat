// 12 trò đầu tiên: Vòng quay & may mắn.
import { $, $$, esc, bar, button, dieFace, polar, starSvg, clamp, easeOut, lerp } from './core.js';

const g = (id, cat, name, icon, desc, mount) => ({ id, cat, name, icon, desc, mount });
const shortName = (name) => {
  const parts = name.trim().split(/\s+/);
  const s = parts[parts.length - 1] || name;
  return s.length > 9 ? s.slice(0, 8) + '…' : s;
};
const arcPath = (cx, cy, r, a0, a1) => {
  const p0 = polar(0, 1, r, r, cx, cy, a0);
  const p1 = polar(0, 1, r, r, cx, cy, a1);
  const large = a1 - a0 > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${p0[0].toFixed(2)} ${p0[1].toFixed(2)} A ${r} ${r} 0 ${large} 1 ${p1[0].toFixed(2)} ${p1[1].toFixed(2)} Z`;
};
const WHEEL_COLORS = ['#ff6b4a', '#f6be3b', '#2f6fed', '#1f9d74', '#e85b8a', '#7b61d9', '#f08a24', '#27a6b8'];

export const gamesA = [
  g(1, 'wheel', 'Vòng quay may mắn', '🎡', 'Bấm quay, chờ vòng quay dừng lại và xem mũi tên chỉ vào ai.', (stage, ctx) => {
    const fin = ctx.finalists(8), k = fin.names.length;
    const seg = 360 / k;
    const sectors = fin.names.map((_, i) => `<path d="${arcPath(100, 100, 94, i * seg, (i + 1) * seg)}" fill="${WHEEL_COLORS[i % 8]}" stroke="#fff8ec" stroke-width="1.5"/>`).join('');
    const labels = fin.names.map((name, i) => { const a = i * seg + seg / 2, flip = a > 90 && a < 270; return `<text x="100" y="35" text-anchor="middle" transform="rotate(${a} 100 100)${flip ? ' rotate(180 100 35)' : ''}" class="wheel-label">${esc(shortName(name))}</text>`; }).join('');
    stage.innerHTML = `<div class="g g-center g-wheel">
      <div class="g-board">
        <p class="g-status" data-st>${k < ctx.n ? `8 bạn vào vòng quay · bấm để bắt đầu` : 'Bấm quay để bắt đầu'}</p>
        <div class="wheel-box">
          <div class="wheel-pointer" aria-hidden="true"></div>
          <svg viewBox="0 0 200 200" class="wheel-svg" aria-hidden="true">
            <circle cx="100" cy="100" r="96" fill="#23314f"/>
            <g class="wheel-rotor">${sectors}${labels}</g>
            <circle cx="100" cy="100" r="15" fill="#fff8ec" stroke="#23314f" stroke-width="4"/>
            <circle cx="100" cy="100" r="5" fill="#ff6b4a"/>
          </svg>
        </div>
      </div>
      ${bar(button('Quay vòng quay', 'g-btn-primary', 'data-go') + `<span class="g-tip">Mũi tên đỏ là nơi vòng quay dừng.</span>`)}
    </div>`;
    const rotor = $('.wheel-rotor', stage), go = $('[data-go]', stage), st = $('[data-st]', stage);
    ctx.on(go, 'click', () => {
      go.disabled = true;
      const w = ctx.ri(k), center = w * seg + seg / 2;
      const final = 360 * 5 + (360 - center);
      ctx.sound('whoosh');
      let lastTick = 0;
      ctx.raf((now) => {
        const cs = getComputedStyle(rotor).transform;
        if (now - lastTick > 110) { lastTick = now; ctx.sound('tick'); }
        return true;
      });
      rotor.style.transition = 'transform 4.2s cubic-bezier(.12,.7,.08,1)';
      requestAnimationFrame(() => { rotor.style.transform = `rotate(${final}deg)`; });
      ctx.every(() => ctx.sound('tick'), 140);
      st.textContent = 'Vòng quay đang quay…';
      ctx.later(() => { st.textContent = `Dừng ở: ${fin.names[w]}`; ctx.finish(fin.orig[w]); }, 4350);
    });
  }),

  g(2, 'wheel', 'Kim chỉ tay', '🧭', 'Chiếc kim quay tròn liên tục. Bấm “Dừng kim!” đúng lúc bạn muốn — kim sẽ từ từ dừng ở một bạn.', (stage, ctx) => {
    const fin = ctx.finalists(10), k = fin.names.length, seg = 360 / k;
    const tags = fin.names.map((name, i) => { const [x, y] = polar(i, k, 36, 34, 50, 50); return `<span class="dial-tag" style="left:${x}%;top:${y}%">${esc(shortName(name))}</span>`; }).join('');
    stage.innerHTML = `<div class="g g-center">
      <div class="g-board">
        <div class="dial-wrap">
          <div class="dial-face">${tags}<div class="dial-ticks"></div><div class="dial-needle" data-needle></div><div class="dial-hub"></div></div>
        </div>
        <p class="g-status" data-st>Kim đang quay… bấm nút khi bạn sẵn sàng!</p>
      </div>
      ${bar(button('Dừng kim!', 'g-btn-primary', 'data-go'))}
    </div>`;
    const needle = $('[data-needle]', stage), go = $('[data-go]', stage), st = $('[data-st]', stage);
    let rot = 0, stopped = false, last = performance.now();
    ctx.raf((now, dt) => {
      if (stopped) return true;
      rot += dt * 0.48;
      needle.style.transform = `rotate(${rot}deg)`;
      return true;
    });
    ctx.every(() => { if (!stopped && ctx.ri(5) === 0) ctx.sound('tick'); }, 120);
    ctx.on(go, 'click', () => {
      if (stopped) return; stopped = true; go.disabled = true;
      ctx.sound('click');
      const landing = rot + 28;
      const mod = ((landing % 360) + 360) % 360;
      const idx = Math.min(k - 1, Math.floor(mod / seg));
      const targetMod = idx * seg + seg / 2;
      const delta = ((targetMod - mod) + 360) % 360;
      const target = landing + delta + 360 * 2;
      const from = rot, start = performance.now(), dur = 1150;
      ctx.raf((now) => {
        const p = clamp((now - start) / dur, 0, 1);
        const cur = lerp(from, target, easeOut(p));
        needle.style.transform = `rotate(${cur}deg)`;
        if (p >= 1) {
          st.textContent = `Kim dừng ở: ${fin.names[idx]}`;
          ctx.sound('ding');
          ctx.later(() => ctx.finish(fin.orig[idx]), 500);
          return false;
        }
        return true;
      });
    });
  }),

  g(3, 'wheel', 'Xúc xắc nhảy múa', '🎲', 'Lắc ba viên xúc xắc. Khi chúng dừng lại, hệ thống dùng mã may mắn để chọn một bạn.', (stage, ctx) => {
    const w = ctx.ri(ctx.n);
    const k = Math.floor(ctx.ri(800) / ctx.n), v = w + k * ctx.n;
    const d = [Math.floor(v / 36) + 1, Math.floor((v % 36) / 6) + 1, (v % 6) + 1];
    stage.innerHTML = `<div class="g g-center g-dice-game">
      <div class="g-board">
        <p class="g-status" data-st>Ba viên xúc xắc đang chờ được lắc.</p>
        <div class="dice-row">${[0, 1, 2].map((i) => `<div class="die" data-die="${i}">${dieFace((ctx.ri(6) + 1))}</div>`).join('')}</div>
        <div class="dice-code" data-code hidden></div>
      </div>
      ${bar(button('Lắc xúc xắc!', 'g-btn-primary', 'data-go'))}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), code = $('[data-code]', stage), dice = $$('[data-die]', stage);
    ctx.on(go, 'click', () => {
      go.disabled = true; st.textContent = 'Lắc… lắc… lắc…'; ctx.sound('dice');
      dice.forEach((el) => el.classList.add('tumbling'));
      ctx.every(() => { if (dice[0].classList.contains('tumbling')) { dice.forEach((el) => { el.innerHTML = dieFace(ctx.ri(6) + 1); }); ctx.sound('tick'); } }, 95);
      ctx.later(() => {
        dice.forEach((el, i) => { el.classList.remove('tumbling'); el.innerHTML = dieFace(d[i]); el.classList.add('settled'); });
        code.hidden = false;
        code.textContent = `Mã may mắn: ${d[0]} · ${d[1]} · ${d[2]}`;
        st.textContent = 'Xúc xắc đã dừng!';
        ctx.sound('ding');
        ctx.later(() => ctx.finish(w), 1100);
      }, 1500);
    });
  }),

  g(4, 'wheel', 'Ống thăm may mắn', '🎋', 'Xóc ống thăm tre rồi xem lá thăm nào vươn lên cao nhất.', (stage, ctx) => {
    const fin = ctx.finalists(8), k = fin.names.length, w = ctx.ri(k);
    const sticks = fin.names.map((name, i) => {
      const tilt = -10 + i * (20 / Math.max(1, k - 1));
      return `<div class="stick" data-i="${i}" style="--tilt:${tilt}deg; --c:${WHEEL_COLORS[i % 8]}"><span>${esc(shortName(name))}</span></div>`;
    }).join('');
    stage.innerHTML = `<div class="g g-center g-tube-game">
      <div class="g-board">
        <p class="g-status" data-st>${k < ctx.n ? '8 lá thăm vào ống · ' : ''}Bấm xóc ống thăm nhé!</p>
        <div class="tube-scene">
          <div class="tube-sticks">${sticks}</div>
          <div class="tube-body"><span>THĂM</span></div>
        </div>
      </div>
      ${bar(button('Xóc ống thăm', 'g-btn-primary', 'data-go'))}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), tube = $('.tube-scene', stage);
    ctx.on(go, 'click', () => {
      go.disabled = true; tube.classList.add('shaking'); st.textContent = 'Xóc… xóc… xóc…'; ctx.sound('rattle');
      ctx.later(() => {
        tube.classList.remove('shaking');
        const win = $(`.stick[data-i="${w}"]`, stage);
        win.classList.add('up');
        st.textContent = `Lá thăm vươn lên: ${fin.names[w]}`;
        ctx.sound('ding');
        ctx.later(() => ctx.finish(fin.orig[w]), 1000);
      }, 1600);
    });
  }),

  g(5, 'wheel', 'Lồng quay số', '🔮', 'Quay lồng bi, chờ một viên bi rơi xuống khay và mở ra tên người được chọn.', (stage, ctx) => {
    const fin = ctx.finalists(8), k = fin.names.length, w = ctx.ri(k);
    const balls = fin.names.map((_, i) => { const [x, y] = polar(i, k, 11, 11, 50, 54); return `<span class="cage-ball" data-i="${i}" style="left:${x}%;top:${y}%;--c:${WHEEL_COLORS[i % 8]}">${i + 1}</span>`; }).join('');
    stage.innerHTML = `<div class="g g-center g-cage-game">
      <div class="g-board">
        <p class="g-status" data-st>${k < ctx.n ? '8 viên bi vào lồng · ' : ''}Bấm quay lồng số!</p>
        <div class="cage-wrap">
          <div class="cage"><svg viewBox="0 0 200 200" class="cage-wire" aria-hidden="true"><circle cx="100" cy="100" r="92"/><ellipse cx="100" cy="100" rx="92" ry="34"/><ellipse cx="100" cy="100" rx="34" ry="92"/><path d="M30 50 170 150M170 50 30 150"/><path d="M100 8v20M100 172v20M8 100h20M172 100h20"/></svg><div class="cage-balls">${balls}</div></div>
          <div class="cage-chute" aria-hidden="true"></div>
          <div class="cage-tray" data-tray><span data-tray-text>?</span></div>
        </div>
      </div>
      ${bar(button('Quay lồng số', 'g-btn-primary', 'data-go'))}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), cage = $('.cage', stage), tray = $('[data-tray]', stage), trayText = $('[data-tray-text]', stage), ball = $(`.cage-ball[data-i="${w}"]`, stage);
    ctx.on(go, 'click', () => {
      go.disabled = true; cage.classList.add('spinning'); st.textContent = 'Lồng đang quay…';
      ctx.every(() => ctx.sound('tick'), 110);
      ctx.later(() => {
        cage.classList.remove('spinning');
        const br = ball.getBoundingClientRect(), tr = tray.getBoundingClientRect();
        const dy = tr.top - br.top, dx = tr.left + tr.width / 2 - (br.left + br.width / 2);
        ball.style.setProperty('--dx', `${dx}px`); ball.style.setProperty('--dy', `${dy}px`);
        ball.classList.add('dropped');
        ctx.sound('drop');
        ctx.later(() => {
          tray.classList.add('has-ball'); trayText.textContent = fin.names[w]; st.textContent = 'Bi rơi vào khay!';
          ctx.sound('ding');
          ctx.later(() => ctx.finish(fin.orig[w]), 1000);
        }, 800);
      }, 1700);
    });
  }),

  g(6, 'wheel', 'Máy chọn số', '🎰', 'Kéo cần máy chọn số. Bảng số nhảy loạn rồi dừng ở số thứ tự của một bạn trong lớp.', (stage, ctx) => {
    const w = ctx.ri(ctx.n), num = ctx.numbers[w], ww = Math.max(2, String(Math.max(...ctx.numbers)).length);
    const zero = '0'.repeat(ww);
    stage.innerHTML = `<div class="g g-center g-slot-game">
      <div class="g-board">
        <div class="slot-machine">
          <div class="slot-lights" aria-hidden="true">${'<i></i>'.repeat(9)}</div>
          <div class="slot-window"><div class="slot-digits" data-digits>${zero.split('').map((d) => `<span>${d}</span>`).join('')}</div></div>
          <div class="slot-ticket" data-ticket><span>Ai sẽ lên bảng?</span></div>
          <div class="slot-lever" data-lever aria-hidden="true"><i></i><b></b></div>
        </div>
        <p class="g-status" data-st>Kéo cần gạt để bắt đầu.</p>
      </div>
      ${bar(button('Kéo cần gạt', 'g-btn-primary', 'data-go'))}
    </div>`;
    const go = $('[data-go]', stage), lever = $('[data-lever]', stage), digitsEl = $('[data-digits]', stage), ticket = $('[data-ticket]', stage), st = $('[data-st]', stage);
    const show = (n) => { digitsEl.innerHTML = String(n).padStart(ww, '0').split('').map((d) => `<span>${d}</span>`).join(''); };
    ctx.on(go, 'click', () => {
      go.disabled = true; lever.classList.add('pulled'); ctx.sound('lever'); st.textContent = 'Đang quay số…';
      let step = 0; const total = 20;
      const tick = () => {
        step++;
        show(ctx.numbers[ctx.ri(ctx.n)]);
        ctx.sound('tick');
        if (step < total) ctx.later(tick, 45 + step * step * 0.42);
        else {
          show(num); digitsEl.classList.add('locked'); ticket.classList.add('revealed');
          ticket.innerHTML = `<small>Số ${num} thuộc về</small><b>${esc(ctx.candidates[w])}</b>`;
          st.textContent = `Máy chọn số ${num}!`; ctx.sound('ding');
          ctx.later(() => ctx.finish(w), 1400);
        }
      };
      ctx.later(tick, 350);
    });
  }),

  g(7, 'wheel', 'Bi lăn roulette', '🎯', 'Viên bi chạy vòng quanh vành rồi tụt dần vào ô may mắn. Ô sáng lên là người được gọi.', (stage, ctx) => {
    const fin = ctx.finalists(8), k = fin.names.length, seg = 360 / k, w = ctx.ri(k);
    const stops = WHEEL_COLORS.slice(0, 8).map((c, i) => `${c} ${(i * 360) / 8}deg ${((i + 1) * 360) / 8}deg`).join(',');
    const tags = fin.names.map((name, i) => { const [x, y] = polar(i, k, 36, 36, 50, 50); return `<span class="roulette-tag" data-i="${i}" style="left:${x}%;top:${y}%">${esc(shortName(name))}</span>`; }).join('');
    stage.innerHTML = `<div class="g g-center g-roulette-game">
      <div class="g-board">
        <div class="roulette-wrap">
          <div class="roulette-wheel" style="background:conic-gradient(${stops})"></div>
          <div class="roulette-inner"></div>
          ${tags}
          <span class="roulette-ball" data-ball></span>
          <span class="roulette-hub">${starSvg(20)}</span>
        </div>
        <p class="g-status" data-st>${k < ctx.n ? '8 bạn vào bàn roulette · ' : ''}Bấm thả bi!</p>
      </div>
      ${bar(button('Thả bi', 'g-btn-primary', 'data-go'))}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), ball = $('[data-ball]', stage);
    ctx.on(go, 'click', () => {
      go.disabled = true; st.textContent = 'Bi đang lăn quanh vành…'; ctx.sound('whoosh');
      const target = w * seg + seg / 2, turns = 5, startAngle = target - turns * 360, dur = 3900, t0 = performance.now();
      let side = 1;
      ctx.raf((now) => {
        const p = clamp((now - t0) / dur, 0, 1);
        const e = easeOut(p);
        const angle = startAngle + turns * 360 * e;
        const sink = clamp((p - 0.55) / 0.45, 0, 1);
        const rad = lerp(43, 32, sink * sink * (3 - 2 * sink));
        const a = (angle * Math.PI) / 180;
        ball.style.left = `${50 + rad * Math.sin(a)}%`;
        ball.style.top = `${50 - rad * Math.cos(a)}%`;
        if (Math.floor(angle / seg) !== side) { side = Math.floor(angle / seg); ctx.sound('tick'); }
        if (p >= 1) {
          const tag = $(`.roulette-tag[data-i="${w}"]`, stage);
          tag?.classList.add('win'); ball.classList.add('landed');
          st.textContent = `Bi dừng ở ô: ${fin.names[w]}`; ctx.sound('ding');
          ctx.later(() => ctx.finish(fin.orig[w]), 700);
          return false;
        }
        return true;
      });
    });
  }),

  g(8, 'wheel', 'Chai xoay kỳ diệu', '🍾', 'Xoay chai ở giữa bàn. Khi chai dừng, cổ chai chỉ vào tên ai thì bạn đó lên bảng.', (stage, ctx) => {
    const fin = ctx.finalists(10), k = fin.names.length, seg = 360 / k, w = ctx.ri(k);
    const tags = fin.names.map((name, i) => { const [x, y] = polar(i, k, 39, 37, 50, 50); return `<span class="bottle-tag" data-i="${i}" style="left:${x}%;top:${y}%">${esc(shortName(name))}</span>`; }).join('');
    stage.innerHTML = `<div class="g g-center g-bottle-game">
      <div class="g-board">
        <div class="table-mat">${tags}<div class="bottle" data-bottle><span class="bottle-cap"></span><span class="bottle-neck"></span><span class="bottle-body"><i>KHÔNG LỐI THOÁT</i></span></div><span class="mat-ring"></span></div>
        <p class="g-status" data-st>${k < ctx.n ? '10 bạn vào vòng xoay · ' : ''}Bấm xoay chai!</p>
      </div>
      ${bar(button('Xoay chai', 'g-btn-primary', 'data-go'))}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), bottle = $('[data-bottle]', stage);
    ctx.on(go, 'click', () => {
      go.disabled = true; st.textContent = 'Chai đang xoay…'; ctx.sound('whoosh');
      const final = 360 * 5 + (360 - (w * seg + seg / 2));
      bottle.style.transition = 'transform 3.7s cubic-bezier(.12,.72,.1,1)';
      requestAnimationFrame(() => { bottle.style.transform = `rotate(${final}deg)`; });
      ctx.later(() => {
        $(`.bottle-tag[data-i="${w}"]`, stage)?.classList.add('win');
        st.textContent = `Cổ chai chỉ vào: ${fin.names[w]}`; ctx.sound('ding');
        ctx.later(() => ctx.finish(fin.orig[w]), 650);
      }, 3800);
    });
  }),

  g(9, 'wheel', 'Nam châm hút tên', '🧲', 'Di chuột hoặc chạm để kéo nam châm. Bấm vào một thẻ tên — nam châm sẽ hút bạn đó lên bảng.', (stage, ctx) => {
    const fin = ctx.finalists(12), k = fin.names.length;
    const cols = k <= 4 ? 2 : k <= 6 ? 3 : 4, rows = Math.ceil(k / cols);
    const slots = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) slots.push([c, r]);
    const order = ctx.shuffle(slots).slice(0, k);
    const tags = fin.names.map((name, i) => {
      const [c, r] = order[i];
      const x = 12 + ((c + 0.5) / cols) * 76 + (Math.random() - 0.5) * 5;
      const y = 13 + ((r + 0.5) / rows) * 58 + (Math.random() - 0.5) * 6;
      return `<button type="button" class="magnet-tag" data-i="${i}" style="left:${x}%;top:${y}%;--tilt:${(Math.random() * 8 - 4).toFixed(1)}deg">${esc(name)}</button>`;
    }).join('');
    stage.innerHTML = `<div class="g g-center g-magnet-game">
      <div class="g-board">
        <div class="magnet-field">${tags}<span class="magnet" data-magnet aria-hidden="true">🧲</span></div>
        <p class="g-status" data-st>${k < ctx.n ? '12 thẻ tên vào bàn · ' : ''}Chọn một thẻ tên để hút.</p>
      </div>
      ${bar(button('Hút ngẫu nhiên', 'g-btn-ghost', 'data-go'))}
    </div>`;
    const field = $('.magnet-field', stage), magnet = $('[data-magnet]', stage), st = $('[data-st]', stage), go = $('[data-go]', stage);
    let busy = false;
    const moveMagnet = (e) => { const r = field.getBoundingClientRect(); magnet.style.left = `${clamp(e.clientX - r.left, 16, r.width - 16)}px`; magnet.style.top = `${clamp(e.clientY - r.top, 16, r.height - 16)}px`; };
    ctx.on(field, 'pointermove', moveMagnet);
    const grab = (i) => {
      if (busy) return; busy = true; go.disabled = true;
      stage.querySelectorAll('.magnet-tag').forEach((t) => { t.disabled = true; t.classList.add('dim'); });
      const tag = $(`.magnet-tag[data-i="${i}"]`, stage), fr = field.getBoundingClientRect(), tr = tag.getBoundingClientRect();
      magnet.style.left = `${tr.left - fr.left + tr.width / 2}px`; magnet.style.top = `${tr.top - fr.top + tr.height / 2}px`;
      ctx.sound('pull');
      ctx.later(() => { tag.classList.remove('dim'); tag.classList.add('caught'); ctx.sound('zing'); st.textContent = `Nam châm đã hút: ${ctx.candidates[fin.orig[i]]}`; }, 420);
      ctx.later(() => ctx.finish(fin.orig[i]), 1050);
    };
    ctx.on(field, 'click', (e) => { const tag = e.target.closest('.magnet-tag'); if (tag) grab(Number(tag.dataset.i)); });
    ctx.on(go, 'click', () => grab(ctx.ri(k)));
  }),

  g(10, 'wheel', 'Hái hoa dân chủ', '🌼', 'Mỗi cánh hoa là một cái tên. Các cánh hoa rụng dần, cánh hoa cuối cùng còn lại chính là người lên bảng.', (stage, ctx) => {
    const fin = ctx.finalists(10), k = fin.names.length, w = ctx.ri(k);
    const other = ctx.shuffle(fin.names.map((_, i) => i).filter((i) => i !== w));
    const order = [...other, w];
    const petals = fin.names.map((name, i) => `<div class="petal" data-i="${i}" style="--a:${(i * 360) / k}deg;--c:${WHEEL_COLORS[i % 8]}"><span>${esc(shortName(name))}</span></div>`).join('');
    stage.innerHTML = `<div class="g g-center g-flower-game">
      <div class="g-board">
        <div class="flower" data-flower><div class="petal-ring">${petals}</div><div class="flower-center"><span>?</span></div></div>
        <p class="g-status" data-st>${k < ctx.n ? '10 cánh hoa vào vòng · ' : ''}Bấm ngắt cánh hoa nhé!</p>
      </div>
      ${bar(button('Ngắt cánh hoa!', 'g-btn-primary', 'data-go'))}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), flower = $('[data-flower]', stage), ring = $('.petal-ring', stage);
    const fit = () => { const bw = $('.g-board', stage).clientWidth; ring.style.setProperty('--pr', `${Math.min(114, Math.max(74, bw * 0.3))}px`); };
    fit(); setTimeout(fit, 60);
    ctx.on(go, 'click', () => {
      go.disabled = true; flower.classList.add('plucking'); ctx.sound('click');
      order.forEach((idx, step) => {
        ctx.later(() => {
          $(`.petal[data-i="${idx}"]`, stage)?.classList.add('plucked');
          ctx.sound('pluck');
          if (step === order.length - 1) {
            const win = $(`.petal[data-i="${w}"]`, stage);
            win?.classList.add('winner'); st.textContent = `Cánh hoa còn lại: ${fin.names[w]}`;
            flower.classList.add('done'); ctx.sound('ding');
            ctx.later(() => ctx.finish(fin.orig[w]), 900);
          } else st.textContent = `Còn ${k - 1 - step} cánh hoa…`;
        }, 500 + step * Math.max(240, Math.min(420, 2600 / k)));
      });
    });
  }),

  g(11, 'wheel', 'Tia chớp định mệnh', '⚡', 'Mây đen kéo đến. Một tia chớp giáng xuống đúng một tấm bảng tên — đó là người được gọi.', (stage, ctx) => {
    const fin = ctx.finalists(12), k = fin.names.length, w = ctx.ri(k);
    const cols = k <= 4 ? 2 : k <= 8 ? 4 : 4;
    const tiles = fin.names.map((name, i) => `<div class="bolt-tile" data-i="${i}"><span>${esc(name)}</span></div>`).join('');
    stage.innerHTML = `<div class="g g-center g-bolt-game">
      <div class="g-board" data-board>
        <div class="storm-cloud" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
        <svg class="bolt-svg" data-bolt aria-hidden="true"><path data-path d="" fill="none" stroke="#ffe26a" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/></svg>
        <div class="bolt-grid" style="grid-template-columns:repeat(${cols},minmax(0,1fr))">${tiles}</div>
        <p class="g-status" data-st>${k < ctx.n ? '12 tấm bảng vào cơn giông · ' : ''}Bấm gọi sét!</p>
      </div>
      ${bar(button('Gọi sét!', 'g-btn-primary', 'data-go'))}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), board = $('[data-board]', stage), svg = $('[data-bolt]', stage), path = $('[data-path]', stage);
    ctx.on(go, 'click', () => {
      go.disabled = true; board.classList.add('flashing'); ctx.sound('thunder'); st.textContent = 'Trời đang chuyển giông…';
      ctx.later(() => {
        const br = board.getBoundingClientRect(), tr = $(`.bolt-tile[data-i="${w}"]`, stage).getBoundingClientRect();
        svg.setAttribute('viewBox', `0 0 ${br.width} ${br.height}`);
        const tx = tr.left - br.left + tr.width / 2, ty = tr.top - br.top + tr.height / 2;
        const sx = br.width * (0.35 + Math.random() * 0.3), sy = br.height * 0.12;
        const pts = [[sx, sy]];
        const steps = 6;
        for (let i = 1; i < steps; i++) { const t = i / steps; pts.push([lerp(sx, tx, t) + (Math.random() - 0.5) * 70, lerp(sy, ty, t) + (Math.random() - 0.5) * 20]); }
        pts.push([tx, ty]);
        path.setAttribute('d', 'M ' + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' L '));
        const len = path.getTotalLength();
        path.style.strokeDasharray = len; path.style.strokeDashoffset = len;
        svg.classList.add('show'); path.classList.add('strike');
        ctx.later(() => {
          $(`.bolt-tile[data-i="${w}"]`, stage).classList.add('struck');
          board.classList.remove('flashing'); board.classList.add('struck-flash');
          board.querySelectorAll('.bolt-tile').forEach((el, i) => { if (i !== w) el.classList.add('dim'); });
          st.textContent = `Tia chớp giáng xuống: ${fin.names[w]}`;
          ctx.later(() => ctx.finish(fin.orig[w]), 900);
        }, 520);
      }, 650);
    });
  }),

  g(12, 'wheel', 'Ngôi sao băng', '🌠', 'Các ngôi sao mang tên cả lớp lấp lánh trên bầu trời. Một ngôi sao băng bay tới và dừng lại ở ngôi sao may mắn.', (stage, ctx) => {
    const fin = ctx.finalists(12), k = fin.names.length, w = ctx.ri(k);
    const stars = fin.names.map((name, i) => `<button type="button" class="sky-star" data-i="${i}"><span class="sky-star-ic">${starSvg(34)}</span><span class="sky-star-name">${esc(name)}</span></button>`).join('');
    stage.innerHTML = `<div class="g g-center g-sky-game">
      <div class="g-board" data-board>
        <div class="sky-dust" aria-hidden="true"></div>
        <span class="comet" data-comet aria-hidden="true"></span>
        <div class="sky-grid">${stars}</div>
        <p class="g-status" data-st>${k < ctx.n ? '12 ngôi sao sáng nhất · ' : ''}Bấm gọi ngôi sao băng!</p>
      </div>
      ${bar(button('Ước một điều!', 'g-btn-primary', 'data-go'))}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), board = $('[data-board]', stage), comet = $('[data-comet]', stage);
    ctx.on(go, 'click', () => {
      go.disabled = true; st.textContent = 'Ngôi sao băng đang bay…'; ctx.sound('whoosh');
      const br = board.getBoundingClientRect(), tr = $(`.sky-star[data-i="${w}"]`, stage).getBoundingClientRect();
      const tx = tr.left - br.left + tr.width / 2, ty = tr.top - br.top - 6;
      const sx = -40, sy = br.height * 0.12, cx = br.width * 0.55, cy = -60;
      comet.classList.add('show');
      const t0 = performance.now(), dur = 1900;
      ctx.raf((now) => {
        const p = clamp((now - t0) / dur, 0, 1), e = easeOut(p);
        const x = (1 - e) * (1 - e) * sx + 2 * (1 - e) * e * cx + e * e * tx;
        const y = (1 - e) * (1 - e) * sy + 2 * (1 - e) * e * cy + e * e * ty;
        comet.style.transform = `translate(${x}px,${y}px) rotate(28deg)`;
        ctx.sound('tick');
        if (p >= 1) {
          comet.classList.add('landed');
          const star = $(`.sky-star[data-i="${w}"]`, stage);
          star.classList.add('hit');
          st.textContent = `Ngôi sao băng dừng ở: ${fin.names[w]}`; ctx.sound('ding');
          ctx.later(() => ctx.finish(fin.orig[w]), 950);
          return false;
        }
        return true;
      });
    });
  }),
];
