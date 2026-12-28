// 10 trò: Tốc độ & phản xạ.
import { $, $$, esc, bar, button, clamp, lerp, polar } from './core.js';

const g = (id, cat, name, icon, desc, mount) => ({ id, cat, name, icon, desc, mount });
const short = (name) => { const p = name.trim().split(/\s+/); const s = p[p.length - 1] || name; return s.length > 8 ? s.slice(0, 7) + '…' : s; };

export const gamesF = [
  g(61, 'speed', 'Đèn xanh bắt tên', '🚦', 'Chờ đèn xanh, tên các bạn sẽ lướt qua thật nhanh. Bấm “DỪNG!” đúng lúc — cái tên đang hiện là người lên bảng.', (stage, ctx) => {
    const fin = ctx.finalists(10), k = fin.names.length;
    stage.innerHTML = `<div class="g g-center g-traffic-game">
      <div class="g-board">
        <div class="traffic">
          <div class="traffic-light"><i class="red" data-l="red"></i><i class="yellow" data-l="yellow"></i><i class="green" data-l="green"></i></div>
          <div class="traffic-screen"><small data-sub>SẴN SÀNG?</small><b data-name>— — —</b></div>
        </div>
        <p class="g-status" data-st>${k < ctx.n ? `${k} bạn trong cuộc đua · ` : ''}Bấm bắt đầu, chờ đèn xanh rồi bấm thật nhanh!</p>
      </div>
      ${bar(button('Bắt đầu', 'g-btn-primary', 'data-go') + `<span class="g-tip">Đèn đỏ thì chưa được bấm. Đèn xanh bật lên — bấm “DỪNG!” ngay!</span>`)}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), sub = $('[data-sub]', stage), nameEl = $('[data-name]', stage);
    const light = (c) => stage.querySelectorAll('.traffic-light i').forEach((el) => el.classList.toggle('on', el.dataset.l === c));
    let phase = 'idle', cur = 0, cycleId = 0;
    const stop = () => {
      if (phase !== 'green') return;
      phase = 'stopped'; clearInterval(cycleId); go.disabled = true;
      nameEl.textContent = fin.names[cur]; nameEl.classList.add('locked'); ctx.sound('ding');
      sub.textContent = 'ĐÈN XANH — CHỐT!'; st.textContent = `Cái tên dừng lại: ${fin.names[cur]}`;
      ctx.later(() => ctx.finish(fin.orig[cur]), 1050);
    };
    ctx.on(go, 'click', () => {
      if (phase === 'idle') {
        phase = 'red'; go.disabled = true; go.textContent = 'Chờ đèn xanh…'; light('red'); sub.textContent = 'ĐÈN ĐỎ'; nameEl.textContent = '…'; st.textContent = 'Từ từ nào, đèn xanh sắp bật!';
        ctx.later(() => {
          if (phase !== 'red') return;
          phase = 'green'; light('green'); sub.textContent = 'ĐÈN XANH! BẤM ĐI!'; ctx.sound('go');
          go.disabled = false; go.textContent = 'DỪNG!'; go.classList.add('pulse');
          cycleId = ctx.every(() => { cur = ctx.ri(k); nameEl.textContent = fin.names[cur]; ctx.sound('tick'); }, 72);
          ctx.later(() => { if (phase === 'green') stop(); }, 6000);
        }, 800 + ctx.ri(1400));
      } else if (phase === 'green') stop();
    });
  }),

  g(62, 'speed', 'Đập chuột chũi', '🔨', 'Những chú chuột chũi mang tên học sinh thò lên khỏi hang. Bấm thật nhanh vào một chú trước khi nó trốn mất!', (stage, ctx) => {
    const fin = ctx.finalists(5), k = fin.names.length;
    const holes = fin.names.map((_, i) => `<button type="button" class="mole-hole" data-hole="${i}" aria-label="Hang chuột ${i + 1}"><span class="mole"><i>🐹</i><b></b></span><span class="burrow"></span></button>`).join('');
    stage.innerHTML = `<div class="g g-center g-mole-game">
      <div class="g-board">
        <div class="mole-field">${holes}<span class="mole-grass" aria-hidden="true"></span></div>
        <p class="g-status" data-st>${k < ctx.n ? `${k} chú chuột · ` : ''}Sẵn sàng… chú chuột đầu tiên sắp thò lên!</p>
      </div>
      ${bar(button('Bắt đầu đập chuột!', 'g-btn-primary', 'data-go'))}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), holesEls = $$('.mole-hole', stage);
    let running = false, done = false;
    ctx.on(go, 'click', () => {
      if (running) return; running = true; go.disabled = true; st.textContent = 'Chú ý… chú chuột nào thò lên thì đập ngay!';
      const pop = () => {
        if (done) return;
        const free = holesEls.filter((h) => !h.classList.contains('up'));
        if (free.length) {
          const hole = free[ctx.ri(free.length)], idx = ctx.ri(k), b = hole.querySelector('b');
          const hIdx = Number(hole.dataset.hole);
          hole.dataset.i = idx; hole.dataset.o = fin.orig[idx]; b.textContent = fin.names[idx];
          hole.classList.add('up'); hole.setAttribute('aria-label', `Chuột ${fin.names[idx]}`);
          ctx.sound('squeak');
          ctx.later(() => { if (!hole.classList.contains('caught')) { hole.classList.remove('up'); } }, 950 + ctx.ri(350));
        }
        ctx.later(pop, 420 + ctx.ri(280));
      };
      pop();
    });
    ctx.on(stage, 'click', (e) => {
      const hole = e.target.closest('.mole-hole.up'); if (!hole || done || hole.classList.contains('caught')) return;
      done = true; hole.classList.add('caught'); ctx.sound('bonk');
      const oi = Number(hole.dataset.o);
      st.textContent = `Bốp! Đập trúng chú chuột của ${ctx.candidates[oi]}!`;
      ctx.later(() => ctx.finish(oi), 900);
    });
  }),

  g(63, 'speed', 'Bắt bướm vàng', '🦋', 'Những chú bướm mang tên học sinh bay lượn khắp vườn. Chạm thật nhanh vào một chú để bắt — chú bướm đó sẽ gọi bạn lên bảng.', (stage, ctx) => {
    const fin = ctx.finalists(6), k = fin.names.length;
    const colors = ['#ffd34d', '#ff8f6b', '#7fd8ff', '#c6a4ff', '#8fe3b0', '#ff9ecb'];
    const bflies = fin.names.map((name, i) => `<button type="button" class="bfly" data-i="${i}" style="--c:${colors[i % 6]};left:${24 + (i % 3) * 26}%;top:${36 + Math.floor(i / 3) * 28}%"><i>🦋</i><span>${esc(short(name))}</span></button>`).join('');
    stage.innerHTML = `<div class="g g-center g-bfly-game">
      <div class="g-board" data-board>
        <div class="garden-flowers" aria-hidden="true">🌷 🌻 🌼 🌸</div>
        ${bflies}
        <p class="g-status" data-st>${k < ctx.n ? `${k} chú bướm · ` : ''}Bấm bắt đầu rồi chạm vào một chú bướm thật nhanh!</p>
      </div>
      ${bar(button('Thả bướm!', 'g-btn-primary', 'data-go'))}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), board = $('[data-board]', stage), els = $$('.bfly', stage);
    let busy = false;
    ctx.on(go, 'click', () => {
      go.disabled = true; st.textContent = 'Bướm đang bay! Chạm thật nhanh vào một chú!';
      els.forEach((el) => { el.style.left = '0'; el.style.top = '0'; });
      const W = board.clientWidth, H = board.clientHeight;
      const st8 = els.map((el, i) => ({ x: 50 + (i % 3) * (W * 0.25), y: 110 + Math.floor(i / 3) * 90, vx: (Math.random() - 0.5) * 0.16, vy: (Math.random() - 0.5) * 0.13, ph: Math.random() * 6 }));
      ctx.raf((now, dt) => {
        if (busy) return true;
        st8.forEach((s, i) => {
          s.ph += dt * 0.004;
          s.x += s.vx * dt + Math.sin(s.ph) * 0.9 * (dt / 16);
          s.y += s.vy * dt + Math.cos(s.ph * 1.3) * 0.8 * (dt / 16);
          if (s.x < 40) { s.x = 40; s.vx = Math.abs(s.vx); } if (s.x > W - 40) { s.x = W - 40; s.vx = -Math.abs(s.vx); }
          if (s.y < 96) { s.y = 96; s.vy = Math.abs(s.vy); } if (s.y > H - 76) { s.y = H - 76; s.vy = -Math.abs(s.vy); }
          els[i].style.transform = `translate(${s.x}px,${s.y}px) translate(-50%,-50%) rotate(${Math.sin(s.ph * 2) * 14}deg)`;
          els[i].style.setProperty('--flap', String(Math.abs(Math.sin(s.ph * 5)) * 0.35 + 0.65));
        });
        return true;
      });
    });
    ctx.on(stage, 'click', (e) => {
      const b = e.target.closest('.bfly'); if (!b || busy || go.disabled === false) return;
      busy = true; const i = Number(b.dataset.i);
      b.classList.add('caught'); ctx.sound('sparkle');
      ctx.later(() => { st.textContent = `Bắt được bướm của ${fin.names[i]}!`; ctx.sound('ding'); ctx.later(() => ctx.finish(fin.orig[i]), 800); }, 600);
    });
  }),

  g(64, 'speed', 'Nút bấm trốn tìm', '🔴', 'Nút bấm đỏ cứ chạy trốn mỗi khi con trỏ lại gần. Đuổi theo và tóm lấy nó — nút sẽ gọi một bạn lên bảng!', (stage, ctx) => {
    const w = ctx.ri(ctx.n);
    stage.innerHTML = `<div class="g g-center g-runaway-game">
      <div class="g-board" data-board>
        <span class="run-hint" aria-hidden="true">✨ lêu lêu, bắt được không? ✨</span>
        <button type="button" class="runaway-btn" data-run><span>BẤM<br>ĐI!</span></button>
        <p class="g-status" data-st>Di chuột lại gần nút đỏ — nó sẽ chạy trốn đấy!</p>
      </div>
      ${bar(`<span class="g-tip">Nó chỉ trốn được vài lần rồi… mệt thôi! Chạm hoặc bấm chuột để tóm.</span>`)}
    </div>`;
    const st = $('[data-st]', stage), board = $('[data-board]', stage), run = $('[data-run]', stage);
    let dodges = 0, caught = false, x = 50, y = 50, lastMove = 0;
    const place = (nx, ny) => { x = nx; y = ny; run.style.left = `${x}%`; run.style.top = `${y}%`; };
    place(50, 48);
    ctx.on(board, 'pointermove', (e) => {
      if (caught) return;
      const br = board.getBoundingClientRect(), r = run.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), dist = Math.hypot(dx, dy);
      if (dist < 112 && performance.now() - lastMove > 120) {
        if (dodges >= 4) { run.classList.add('tired'); run.querySelector('span').innerHTML = 'MỆT<br>RỒI…'; st.textContent = 'Nút đã hết hơi! Tóm lấy nó đi!'; return; }
        dodges++; lastMove = performance.now(); run.classList.remove('boing'); void run.offsetWidth; run.classList.add('boing'); ctx.sound('boing');
        for (let tries = 0; tries < 20; tries++) {
          const nx = 12 + Math.random() * 76, ny = 16 + Math.random() * 66;
          const npx = br.left + (nx / 100) * br.width, npy = br.top + (ny / 100) * br.height;
          if (Math.hypot(e.clientX - npx, e.clientY - npy) > 170) { place(nx, ny); break; }
        }
        st.textContent = dodges >= 4 ? 'Nút bắt đầu thở dốc…' : `Nó vừa trốn mất! (${dodges}/4 lần)`;
      }
    });
    ctx.on(run, 'click', () => {
      if (caught) return; caught = true; run.disabled = true; run.classList.add('caught');
      run.querySelector('span').innerHTML = 'BẮT<br>ĐƯỢC!'; ctx.sound('ding');
      st.textContent = 'Tóm được nút bấm rồi!'; ctx.later(() => ctx.finish(w), 1000);
    });
  }),

  g(65, 'speed', 'Thổi bong bóng', '🫧', 'Giữ chuột hoặc ngón tay để thổi bong bóng to dần. Thả ra ở kích thước nào — bong bóng sẽ gọi bạn tương ứng ở ô đó lên bảng.', (stage, ctx) => {
    const fin = ctx.finalists(6), k = fin.names.length;
    const marks = fin.names.map((name, i) => `<span class="bb-mark" data-mark="${i}" style="left:${10 + (i * 80) / k + 40 / k}%">${esc(short(name))}</span>`).join('');
    stage.innerHTML = `<div class="g g-center g-bubble-game">
      <div class="g-board">
        <div class="bb-scale"><div class="bb-bar"><i data-fill></i></div><div class="bb-marks">${marks}</div></div>
        <div class="bb-stage"><div class="bb-balloon" data-balloon><span>?</span></div><div class="bb-knot" aria-hidden="true"></div></div>
        <p class="g-status" data-st>${k < ctx.n ? `${k} mốc kích thước · ` : ''}Giữ nút bên dưới để thổi bong bóng!</p>
      </div>
      ${bar(button('Giữ để thổi bong bóng', 'g-btn-primary', 'data-go') + `<span class="g-tip">Thả nút khi bong bóng chạm vạch tên bạn muốn — càng to càng về cuối hàng.</span>`)}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), balloon = $('[data-balloon]', stage), fill = $('[data-fill]', stage);
    let holding = false, power = 0, done = false, released = false;
    ctx.raf((now, dt) => {
      if (done) return false;
      if (holding) {
        power = Math.min(100, power + dt * 0.062);
        balloon.style.setProperty('--s', String(0.55 + (power / 100) * 0.68));
        fill.style.width = `${power}%`;
        if (power >= 100) release();
      }
      return true;
    });
    const release = () => {
      if (!holding || released || done) return; holding = false; released = true; go.disabled = true;
      const idx = Math.min(k - 1, Math.floor((power / 100) * k));
      balloon.classList.add('released'); ctx.sound('blow');
      ctx.later(() => {
        balloon.classList.add('win'); $(`.bb-mark[data-mark="${idx}"]`, stage)?.classList.add('win');
        balloon.querySelector('span').textContent = fin.names[idx];
        st.textContent = `Bong bóng bay lên: ${fin.names[idx]}`; ctx.sound('ding');
        ctx.later(() => { done = true; ctx.finish(fin.orig[idx]); }, 1000);
      }, 650);
    };
    ctx.on(go, 'pointerdown', (e) => { e.preventDefault(); if (done || released) return; holding = true; go.classList.add('holding'); go.textContent = 'Đang thổi… thả ra để chốt!'; ctx.sound('blow'); });
    ctx.on(go, 'pointerup', release); ctx.on(go, 'pointerleave', () => { if (holding) release(); }); ctx.on(go, 'pointercancel', release);
    ctx.on(go, 'keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); if (!holding && !released) { holding = true; go.classList.add('holding'); go.textContent = 'Đang thổi… thả phím để chốt!'; ctx.sound('blow'); } } });
    ctx.on(go, 'keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); release(); } });
  }),

  g(66, 'speed', 'Vòng tua thần tốc', '⏱️', 'Giữ nút để tăng tốc, thả ra để kim đồng hồ dừng lại. Vùng tốc độ kim chỉ vào sẽ gọi bạn đó lên bảng.', (stage, ctx) => {
    const fin = ctx.finalists(8), k = fin.names.length;
    const marks = fin.names.map((name, i) => { const p = (i + 0.5) / k, a = (180 + p * 180) * Math.PI / 180; return `<span class="rpm-mark" data-mark="${i}" style="left:${50 + 33 * Math.cos(a)}%;top:${76 + 33 * Math.sin(a)}%">${esc(short(name))}</span>`; }).join('');
    stage.innerHTML = `<div class="g g-center g-rpm-game">
      <div class="g-board">
        <div class="rpm-gauge">
          <svg viewBox="0 0 200 120" aria-hidden="true"><path d="M 18 100 A 82 82 0 0 1 182 100" fill="none" stroke="#e7dfcf" stroke-width="14" stroke-linecap="round"/><path d="M 18 100 A 82 82 0 0 1 182 100" fill="none" stroke="#ff6b4a" stroke-width="5" stroke-linecap="round" data-arc stroke-dasharray="258" stroke-dashoffset="258"/></svg>
          ${marks}<span class="rpm-needle" data-needle></span><span class="rpm-hub"></span>
        </div>
        <p class="g-status" data-st>${k < ctx.n ? `${k} vùng tốc độ · ` : ''}Giữ nút để tăng tốc!</p>
      </div>
      ${bar(button('Giữ để tăng tốc', 'g-btn-primary', 'data-go') + `<span class="g-tip">Thả tay khi kim đến vùng có tên bạn muốn gọi.</span>`)}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), needle = $('[data-needle]', stage), arc = $('[data-arc]', stage);
    let holding = false, power = 0, done = false, released = false, lastTick = 0;
    const render = () => { needle.style.transform = `rotate(${-90 + (power / 100) * 180}deg)`; arc.style.strokeDashoffset = String(258 * (1 - power / 100)); };
    render();
    ctx.raf((now, dt) => {
      if (done) return false;
      if (holding) {
        power = Math.min(100, power + dt * 0.058); render();
        if (now - lastTick > 95) { lastTick = now; ctx.sound('tick'); }
        if (power >= 100) release();
      }
      return true;
    });
    const release = () => {
      if (!holding || released || done) return; holding = false; released = true; go.disabled = true;
      const idx = Math.min(k - 1, Math.floor((power / 100) * k));
      $(`.rpm-mark[data-mark="${idx}"]`, stage)?.classList.add('win');
      needle.classList.add('locked'); ctx.sound('ding');
      st.textContent = `Kim dừng ở vùng: ${fin.names[idx]}`;
      ctx.later(() => { done = true; ctx.finish(fin.orig[idx]); }, 1100);
    };
    ctx.on(go, 'pointerdown', (e) => { e.preventDefault(); if (done || released) return; power = 0; holding = true; go.classList.add('holding'); go.textContent = 'Đang tăng tốc… thả ra để chốt!'; });
    ctx.on(go, 'pointerup', release); ctx.on(go, 'pointerleave', () => { if (holding) release(); }); ctx.on(go, 'pointercancel', release);
    ctx.on(go, 'keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); if (!holding && !released) { power = 0; holding = true; go.classList.add('holding'); go.textContent = 'Đang tăng tốc… thả phím để chốt!'; } } });
    ctx.on(go, 'keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); release(); } });
  }),

  g(67, 'speed', 'Phản xạ ánh sáng', '⚡', 'Khi đèn xanh bật lên, bấm thật nhanh! Trò này đo phản xạ của bạn, rồi gọi ngẫu nhiên một bạn lên bảng.', (stage, ctx) => {
    const w = ctx.ri(ctx.n);
    stage.innerHTML = `<div class="g g-center g-reflex-game">
      <div class="g-board">
        <div class="reflex-lamp" data-lamp><span data-face>✋</span></div>
        <div class="reflex-read" data-read>—</div>
        <p class="g-status" data-st>Bấm “Bắt đầu”, chờ đèn xanh rồi bấm thật nhanh!</p>
      </div>
      ${bar(button('Bắt đầu', 'g-btn-primary', 'data-go') + `<span class="g-tip">Đèn đang đỏ thì chưa được bấm. Xanh bật lên — bấm ngay!</span>`)}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), lamp = $('[data-lamp]', stage), face = $('[data-face]', stage), read = $('[data-read]', stage);
    let phase = 'idle', startAt = 0;
    ctx.on(go, 'click', () => {
      if (phase === 'idle') {
        phase = 'wait'; go.disabled = true; go.textContent = 'Chờ đèn xanh…'; lamp.className = 'reflex-lamp red'; face.textContent = '✋'; read.textContent = '…'; st.textContent = 'Khoan đã… đèn xanh sắp bật!';
        ctx.later(() => {
          if (phase !== 'wait') return;
          phase = 'go'; lamp.className = 'reflex-lamp green'; face.textContent = '⚡'; read.textContent = 'BẤM!'; go.disabled = false; go.textContent = 'BẤM NGAY!'; go.classList.add('pulse'); startAt = performance.now(); ctx.sound('go');
        }, 900 + ctx.ri(1800));
      } else if (phase === 'go') {
        phase = 'done'; const ms = Math.round(performance.now() - startAt); go.disabled = true; go.classList.remove('pulse'); go.textContent = 'Đã bấm!';
        read.textContent = `${(ms / 1000).toFixed(3)} giây`;
        const xp = ms < 250 ? 'Nhanh như chớp!' : ms < 400 ? 'Phản xạ cực tốt!' : ms < 600 ? 'Khá lắm!' : 'Từ từ mà bấm nhé!';
        lamp.className = 'reflex-lamp done'; face.textContent = '🎉'; ctx.sound('ding');
        st.textContent = `${xp} Người lên bảng: ${ctx.candidates[w]}!`;
        ctx.later(() => ctx.finish(w), 1500);
      }
    });
  }),

  g(68, 'speed', 'Phi tiêu xoay', '🎯', 'Bảng phi tiêu quay liên tục, mỗi ô một cái tên. Bấm ném khi ô may mắn nằm dưới mũi phi tiêu — hoặc để may mắn quyết định.', (stage, ctx) => {
    const fin = ctx.finalists(8), k = fin.names.length, seg = 360 / k;
    const stops = ['#ff6b4a', '#f6be3b', '#2f6fed', '#1f9d74', '#e85b8a', '#7b61d9', '#27a6b8', '#f08a24'].slice(0, 8).map((c, i) => `${c} ${(i * 360) / 8}deg ${((i + 1) * 360) / 8}deg`).join(',');
    const tags = fin.names.map((name, i) => { const [x, y] = polar(i, k, 34, 34, 50, 50); return `<span class="dart-tag" style="left:${x}%;top:${y}%">${esc(short(name))}</span>`; }).join('');
    stage.innerHTML = `<div class="g g-center g-dart-game">
      <div class="g-board">
        <div class="dart-scene">
          <div class="dart-board" data-board style="background:conic-gradient(${stops})"><span class="dart-inner"></span>${tags}</div>
          <span class="dart-reticle" aria-hidden="true">▼</span>
          <span class="dart-pin" data-pin aria-hidden="true">📍</span>
        </div>
        <p class="g-status" data-st>${k < ctx.n ? `${k} ô tên · ` : ''}Bảng đang quay — bấm ném khi sẵn sàng!</p>
      </div>
      ${bar(button('Ném phi tiêu!', 'g-btn-primary', 'data-go'))}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), board = $('.dart-board', stage), pin = $('[data-pin]', stage);
    let rot = 0, running = true;
    ctx.raf((now, dt) => { if (!running) return false; rot = (rot + dt * 0.075) % 360; board.style.transform = `rotate(${rot}deg)`; return true; });
    ctx.on(go, 'click', () => {
      if (!running) return; running = false; go.disabled = true;
      const under = (((-rot) % 360) + 360) % 360, idx = Math.min(k - 1, Math.floor(under / seg));
      pin.classList.add('fly'); ctx.sound('whoosh');
      ctx.later(() => {
        pin.classList.add('hit'); ctx.sound('thud');
        const tag = $$('.dart-tag', stage)[idx]; tag?.classList.add('win');
        st.textContent = `Phi tiêu cắm vào ô: ${fin.names[idx]}`; ctx.sound('ding');
        ctx.later(() => ctx.finish(fin.orig[idx]), 1000);
      }, 420);
    });
  }),

  g(69, 'speed', 'Câu cá may mắn', '🎣', 'Thả câu xuống hồ cá mang tên học sinh. Khi phao rung lên, bấm “GIẬT!” thật nhanh để câu bạn cá may mắn lên bờ.', (stage, ctx) => {
    const fin = ctx.finalists(6), k = fin.names.length;
    const colors = ['#ff8a5b', '#ffd34d', '#5b9bff', '#52c79a', '#ff8fbd', '#b095ff'];
    const fish = fin.names.map((name, i) => `<span class="pond-fish" data-fish="${i}" style="--c:${colors[i % 6]};--d:${(i * 0.9).toFixed(1)}s;--y:${12 + (i % 4) * 17}%">🐟 <b>${esc(short(name))}</b></span>`).join('');
    stage.innerHTML = `<div class="g g-center g-fish-game">
      <div class="g-board">
        <div class="pond" data-pond>
          ${fish}
          <span class="pond-ripple" aria-hidden="true"></span>
          <span class="pond-bobber" data-bobber aria-hidden="true"></span>
          <span class="pond-line" data-line aria-hidden="true"></span>
          <span class="pond-grass" aria-hidden="true"></span>
        </div>
        <p class="g-status" data-st>${k < ctx.n ? `${k} chú cá · ` : ''}Thả câu đi nào!</p>
      </div>
      ${bar(button('Thả câu!', 'g-btn-primary', 'data-go') + `<span class="g-tip">Khi phao rung và nút đổi thành “GIẬT!”, bấm ngay trong 1 giây!</span>`)}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), bobber = $('[data-bobber]', stage), line = $('[data-line]', stage), fishEls = $$('.pond-fish', stage);
    let phase = 'idle', w = 0, biteTimer = 0, windowTimer = 0;
    const posBob = (left, top) => { bobber.style.left = `${left}%`; bobber.style.top = `${top}%`; line.style.left = `${left}%`; line.style.height = `${top}%`; };
    const cast = () => {
      phase = 'wait'; w = ctx.ri(k); go.disabled = true; go.textContent = 'Đang chờ cá…'; st.textContent = 'Thả câu… chờ cá cắn nhé!';
      posBob(46 + ctx.ri(14), 38 + ctx.ri(14)); bobber.classList.remove('nibble'); bobber.classList.add('show'); line.style.display = 'block'; ctx.sound('splash');
      ctx.later(() => {
        if (phase !== 'wait') return;
        phase = 'bite'; bobber.classList.add('nibble'); go.disabled = false; go.textContent = 'GIẬT!'; go.classList.add('pulse'); st.textContent = 'Cá cắn câu rồi! Bấm GIẬT ngay!'; ctx.sound('bell');
        windowTimer = ctx.later(() => {
          if (phase !== 'bite') return;
          phase = 'idle'; bobber.classList.remove('nibble'); go.classList.remove('pulse'); go.disabled = false; go.textContent = 'Thả câu lại'; st.textContent = 'Cá chạy mất rồi! Thả câu lại nhé.';
        }, 1000);
      }, 1300 + ctx.ri(1600));
    };
    ctx.on(go, 'click', () => {
      if (phase === 'idle') cast();
      else if (phase === 'bite') {
        phase = 'done'; clearTimeout(windowTimer); go.disabled = true; go.classList.remove('pulse'); go.textContent = 'Đã câu được!';
        bobber.classList.remove('nibble'); bobber.classList.add('caught'); ctx.sound('splash');
        const fEl = fishEls[w]; if (fEl) { fEl.classList.add('caught'); fEl.style.left = bobber.style.left; fEl.style.top = bobber.style.top; }
        st.textContent = `Câu được chú cá của ${fin.names[w]}!`; ctx.sound('ding');
        ctx.later(() => ctx.finish(fin.orig[w]), 1300);
      }
    });
  }),

  g(70, 'speed', 'Vỗ tay theo nhịp', '👏', 'Một nốt nhạc nhảy qua các thẻ tên theo nhịp. Bấm “VỖ TAY!” đúng lúc — thẻ đang sáng là người được gọi.', (stage, ctx) => {
    const fin = ctx.finalists(7), k = fin.names.length;
    const cards = fin.names.map((name, i) => `<span class="beat-card" data-beat="${i}">${esc(short(name))}</span>`).join('');
    stage.innerHTML = `<div class="g g-center g-beat-game">
      <div class="g-board">
        <div class="metronome"><span class="metro-body"><i data-arm></i></span><small>♩ = 100</small></div>
        <div class="beat-row" data-row>${cards}</div>
        <p class="g-status" data-st>${k < ctx.n ? `${k} thẻ tên · ` : ''}Bấm bắt đầu rồi vỗ tay theo nhịp!</p>
      </div>
      ${bar(button('Bắt đầu gõ nhịp', 'g-btn-primary', 'data-go') + `<span class="g-tip">Mỗi nhịp, nốt nhạc nhảy sang thẻ kế tiếp. Bấm “VỖ TAY!” khi thẻ bạn muốn đang sáng.</span>`)}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), arm = $('[data-arm]', stage), cardsEl = $$('.beat-card', stage), row = $('[data-row]', stage);
    let idx = ctx.ri(k), running = false;
    const paint = () => { cardsEl.forEach((c, i) => c.classList.toggle('on', i === idx)); row.classList.remove('beat'); void row.offsetWidth; row.classList.add('beat'); arm.classList.remove('swing'); void arm.offsetWidth; arm.classList.add('swing'); };
    const tick = () => { if (!running) return; idx = (idx + 1) % k; paint(); ctx.sound('tick'); };
    ctx.on(go, 'click', () => {
      if (!running) {
        running = true; go.textContent = 'VỖ TAY!'; go.classList.add('pulse'); paint(); st.textContent = 'Nhịp… một… hai… vỗ tay đúng lúc nhé!'; ctx.sound('click');
        ctx.every(tick, 620);
      } else {
        running = false; go.disabled = true; go.classList.remove('pulse'); go.textContent = 'Đã vỗ tay!';
        cardsEl[idx].classList.add('win'); cardsEl.forEach((c, i) => { if (i !== idx) c.classList.add('dim'); });
        st.textContent = `Nhịp dừng ở: ${fin.names[idx]}`; ctx.sound('ding');
        ctx.later(() => ctx.finish(fin.orig[idx]), 1100);
      }
    });
  }),
];
