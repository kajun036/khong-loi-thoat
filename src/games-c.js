// 12 trò: Vận động & vật lý.
import { $, $$, esc, bar, button, clamp, lerp, easeOut, easeInOut, polar } from './core.js';

const g = (id, cat, name, icon, desc, mount) => ({ id, cat, name, icon, desc, mount });
const short = (name) => { const p = name.trim().split(/\s+/); const s = p[p.length - 1] || name; return s.length > 8 ? s.slice(0, 7) + '…' : s; };
const centerIn = (el, board) => { const b = board.getBoundingClientRect(), r = el.getBoundingClientRect(); return [r.left - b.left + r.width / 2, r.top - b.top + r.height / 2]; };

export const gamesC = [
  g(25, 'physics', 'Đua ốc sên', '🐌', 'Những chú ốc sên mang tên cả lớp bò về đích. Chú nào về nhất sẽ được gọi lên bảng.', (stage, ctx) => {
    const fin = ctx.finalists(6), k = fin.names.length, w = ctx.ri(k);
    const ends = fin.names.map((_, i) => (i === w ? 1 : 0.78 + Math.random() * 0.17));
    const phases = fin.names.map(() => Math.random() * 6);
    const lanes = fin.names.map((name, i) => `<div class="lane" data-lane="${i}"><span class="lane-name">${esc(short(name))}</span><span class="lane-strip"><span class="lane-line"></span><span class="lane-runner" data-runner="${i}">🐌</span></span></div><span class="lane-who" data-who="${i}">${esc(name)}</span>`).join('');
    stage.innerHTML = `<div class="g g-center g-race-game">
      <div class="g-board">
        <div class="race-track" data-track>${lanes}<span class="race-finish" aria-hidden="true">🏁</span></div>
        <p class="g-status" data-st>${k < ctx.n ? `${k} chú ốc vào đường đua · ` : ''}Bấm xuất phát!</p>
      </div>
      ${bar(button('Xuất phát!', 'g-btn-primary', 'data-go'))}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), runners = $$('[data-runner]', stage);
    ctx.on(go, 'click', () => {
      go.disabled = true; st.textContent = 'Các chú ốc đang bò hết tốc lực…'; ctx.sound('whoosh');
      const t0 = performance.now(), dur = 3100;
      ctx.raf((now) => {
        const t = clamp((now - t0) / dur, 0, 1);
        runners.forEach((r, i) => {
          const p = clamp(ends[i] * (0.3 * t + 0.7 * easeInOut(t)) + Math.sin(t * Math.PI * 5 + phases[i]) * 0.022 * (1 - t), 0, 1);
          r.style.left = `${p * 100}%`;
        });
        if (t >= 1) {
          $(`[data-lane="${w}"]`, stage)?.classList.add('won');
          st.textContent = `Về nhất: ${fin.names[w]}!`; ctx.sound('cheer');
          ctx.later(() => ctx.finish(fin.orig[w]), 850);
          return false;
        }
        return true;
      });
    });
  }),

  g(26, 'physics', 'Kéo co vui nhộn', '🪢', 'Cả lớp chia hai đội, dây kéo qua kéo lại. Đội thắng sẽ cử ra một đại diện lên bảng.', (stage, ctx) => {
    const fin = ctx.finalists(8), k = fin.names.length, w = ctx.ri(k), half = Math.floor(k / 2);
    const left = fin.names.slice(0, half), right = fin.names.slice(half);
    const team = (arr, cls) => `<div class="tug-team ${cls}"><div class="tug-members">${arr.map((n) => `<span class="tug-chip" title="${esc(n)}">${esc(short(n))}</span>`).join('')}</div><div class="tug-people">${arr.map(() => '<i>🧑‍🎓</i>').join('')}</div></div>`;
    stage.innerHTML = `<div class="g g-center g-tug-game">
      <div class="g-board">
        <div class="tug-scene" data-scene>
          ${team(left, 'left')}${team(right, 'right')}
          <div class="tug-center-line" aria-hidden="true"></div>
          <div class="tug-rope" aria-hidden="true"><span class="tug-knot" data-knot></span></div>
          <span class="tug-tag left">ĐỘI ĐỎ</span><span class="tug-tag right">ĐỘI XANH</span>
        </div>
        <p class="g-status" data-st>${k < ctx.n ? `${k} bạn vào hai đội · ` : ''}Bấm bắt đầu kéo co!</p>
      </div>
      ${bar(button('Bắt đầu kéo co!', 'g-btn-primary', 'data-go'))}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), knot = $('[data-knot]', stage), scene = $('[data-scene]', stage);
    ctx.on(go, 'click', () => {
      go.disabled = true; scene.classList.add('pulling'); ctx.sound('drum'); st.textContent = 'Kéo… một… hai… kéo!';
      const side = w < half ? 'left' : 'right', finalX = side === 'left' ? -24 : 24;
      const t0 = performance.now(), dur = 2800;
      ctx.raf((now) => {
        const t = clamp((now - t0) / dur, 0, 1);
        const x = finalX * easeInOut(t) + Math.sin(t * Math.PI * 6) * 8 * (1 - t);
        knot.style.left = `${50 + x}%`;
        if (t >= 1) {
          scene.classList.remove('pulling'); $(`.tug-team.${side}`, stage)?.classList.add('won');
          st.textContent = `${side === 'left' ? 'Đội Đỏ' : 'Đội Xanh'} thắng! Đại diện: ${fin.names[w]}`; ctx.sound('cheer');
          ctx.later(() => ctx.finish(fin.orig[w]), 1000);
          return false;
        }
        return true;
      });
    });
  }),

  g(27, 'physics', 'Plinko rơi tự do', '🔻', 'Thả viên bi từ đỉnh bàn Plinko. Bi nảy qua các chốt và rơi vào một ô có tên học sinh.', (stage, ctx) => {
    const fin = ctx.finalists(7), k = fin.names.length, w = ctx.ri(k);
    let pegs = '';
    for (let r = 0; r < 4; r++) { const n = 6; for (let j = 0; j < n; j++) { const x = ((j + 0.5 + (r % 2 ? 0.5 : 0)) / (n + (r % 2 ? 0.5 : 0))) * 100; pegs += `<i class="plinko-peg" style="left:${x}%;top:${15 + r * 15}%"></i>`; } }
    const slots = fin.names.map((name, i) => `<span class="plinko-slot" data-slot="${i}" style="left:${((i + 0.5) / k) * 100}%;--w:${100 / k}%;--c:${['#ff6b4a', '#2f6fed', '#1f9d74', '#f6be3b', '#e85b8a', '#7b61d9', '#27a6b8'][i % 7]}">${esc(name)}</span>`).join('');
    stage.innerHTML = `<div class="g g-center g-plinko-game">
      <div class="g-board">
        <div class="plinko-board" data-board><div class="plinko-pegs">${pegs}</div><span class="plinko-ball" data-ball></span><div class="plinko-slots">${slots}</div></div>
        <p class="g-status" data-st>${k < ctx.n ? `${k} ô tên · ` : ''}Thả bi để xem bi rơi vào ai!</p>
      </div>
      ${bar(button('Thả bi!', 'g-btn-primary', 'data-go'))}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), ball = $('[data-ball]', stage);
    ctx.on(go, 'click', () => {
      go.disabled = true; ctx.sound('drop'); st.textContent = 'Bi đang nảy qua các chốt…';
      const tx = ((w + 0.5) / k) * 100, t0 = performance.now(), dur = 2300, sx = 50;
      let lastT = 0;
      ctx.raf((now) => {
        const p = clamp((now - t0) / dur, 0, 1);
        const y = lerp(3, 80, p * p);
        const x = lerp(sx, tx, easeInOut(p)) + Math.sin(p * Math.PI * 8) * 9 * (1 - p);
        ball.style.left = `${x}%`; ball.style.top = `${y}%`;
        if (p - lastT > 0.13) { lastT = p; ctx.sound('tick'); }
        if (p >= 1) {
          ball.classList.add('landed'); $(`.plinko-slot[data-slot="${w}"]`, stage)?.classList.add('win');
          st.textContent = `Bi rơi vào ô: ${fin.names[w]}`; ctx.sound('ding');
          ctx.later(() => ctx.finish(fin.orig[w]), 750);
          return false;
        }
        return true;
      });
    });
  }),

  g(28, 'physics', 'Mê cung bi lăn', '🌀', 'Viên bi lăn qua mê cung uốn lượn rồi rơi vào một chiếc cốc có tên. Chiếc cốc đó là người lên bảng.', (stage, ctx) => {
    const fin = ctx.finalists(7), k = fin.names.length, w = ctx.ri(k), W = 100, H = 100;
    const cups = fin.names.map((name, i) => `<span class="maze-cup" data-cup="${i}" style="left:${((i + 0.5) / k) * 100}%;--w:${100 / k}%">${esc(name)}</span>`).join('');
    stage.innerHTML = `<div class="g g-center g-maze-game">
      <div class="g-board">
        <div class="maze" data-board>
          <span class="maze-wall gap-right" style="top:23%"></span><span class="maze-wall gap-left" style="top:43%"></span><span class="maze-wall gap-right" style="top:63%"></span>
          <span class="maze-start" aria-hidden="true">THẢ BI</span><span class="maze-cups">${cups}</span>
          <span class="maze-ball" data-ball></span>
        </div>
        <p class="g-status" data-st>${k < ctx.n ? `${k} chiếc cốc · ` : ''}Thả bi vào mê cung!</p>
      </div>
      ${bar(button('Thả bi', 'g-btn-primary', 'data-go'))}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), ball = $('[data-ball]', stage);
    ctx.on(go, 'click', () => {
      go.disabled = true; ctx.sound('drop'); st.textContent = 'Bi đang lăn qua mê cung…';
      const targetX = ((w + 0.5) / k) * 100, gaps = [84, 16, 84], ys = [23, 43, 63];
      const pts = [[50, 4]]; let curX = 50;
      ys.forEach((y, r) => { pts.push([curX, y - 9], [gaps[r], y - 9], [gaps[r], y + 9]); curX = gaps[r]; });
      pts.push([curX, 75], [targetX, 75], [targetX, 82.5]);
      const lens = []; let total = 0;
      for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); lens.push(l); total += l; }
      const t0 = performance.now(), dur = 3300;
      ctx.raf((now) => {
        const p = clamp((now - t0) / dur, 0, 1);
        let d = p * total, pos = pts[0];
        for (let i = 0; i < lens.length; i++) {
          if (d <= lens[i]) { const q = lens[i] ? d / lens[i] : 0; pos = [lerp(pts[i][0], pts[i + 1][0], q), lerp(pts[i][1], pts[i + 1][1], q)]; break; }
          d -= lens[i]; pos = pts[i + 1];
        }
        ball.style.left = `${pos[0]}%`; ball.style.top = `${pos[1]}%`;
        if (p >= 1) {
          ball.classList.add('landed'); $(`.maze-cup[data-cup="${w}"]`, stage)?.classList.add('win');
          st.textContent = `Bi rơi vào cốc: ${fin.names[w]}`; ctx.sound('ding');
          ctx.later(() => ctx.finish(fin.orig[w]), 700);
          return false;
        }
        return true;
      });
    });
  }),

  g(29, 'physics', 'Gắp thú bông', '🧸', 'Móng gắp chạy qua lại trên kệ. Bấm “Thả gắp!” đúng lúc móng ở trên viên capsule bạn muốn — hoặc để may mắn quyết định.', (stage, ctx) => {
    const fin = ctx.finalists(6), k = fin.names.length;
    const xs = fin.names.map((_, i) => (k === 1 ? 50 : 20 + (i * 60) / (k - 1)));
    const caps = fin.names.map((name, i) => `<div class="capsule" data-cap="${i}" style="left:${xs[i]}%"><span class="cap-top"></span><span class="cap-bottom">${i + 1}</span><span class="cap-label">${esc(short(name))}</span></div>`).join('');
    stage.innerHTML = `<div class="g g-center g-claw-game">
      <div class="g-board">
        <div class="claw-machine" data-board>
          <div class="claw-rail"></div>
          <div class="claw-unit" data-claw><i class="claw-rope"></i><span class="claw-head">◆</span><i class="claw-arm l"></i><i class="claw-arm r"></i></div>
          <div class="claw-shelf">${caps}</div>
          <div class="claw-glass" aria-hidden="true"></div>
        </div>
        <p class="g-status" data-st>${k < ctx.n ? `${k} capsule · ` : ''}Bấm “Thả gắp!” khi móng gắp ở phía bạn muốn.</p>
      </div>
      ${bar(button('Thả gắp!', 'g-btn-primary', 'data-go'))}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), claw = $('[data-claw]', stage), board = $('[data-board]', stage);
    let running = true, x = 50;
    ctx.raf((now, dt) => {
      if (!running) return false;
      x = 50 + 34 * Math.sin((now / 2600) * Math.PI * 2);
      claw.style.left = `${x}%`;
      return true;
    });
    ctx.on(go, 'click', () => {
      if (!running) return; running = false; go.disabled = true;
      let idx = 0, best = 1e9;
      xs.forEach((cx, i) => { const d = Math.abs(cx - x); if (d < best) { best = d; idx = i; } });
      claw.style.left = `${xs[idx]}%`;
      ctx.sound('click');
      ctx.later(() => {
        const cap = $(`.capsule[data-cap="${idx}"]`, stage);
        const br = board.getBoundingClientRect(), cr = cap.getBoundingClientRect(), hr = claw.getBoundingClientRect();
        const drop = Math.max(40, cr.top - hr.top + 46);
        claw.style.setProperty('--drop', `${drop}px`);
        claw.classList.add('dropping'); st.textContent = 'Móng gắp đang hạ xuống…';
        ctx.later(() => {
          claw.classList.add('closed'); cap.classList.add('grabbed'); ctx.sound('clack');
          ctx.later(() => { claw.classList.remove('dropping'); claw.classList.add('lifting'); cap.style.setProperty('--lift', `${Math.min(drop * 0.75, cr.top - br.top + 30)}px`); ctx.sound('pull'); }, 180);
          ctx.later(() => {
            cap.classList.add('won'); st.textContent = `Gắp được rồi: ${fin.names[idx]}`; ctx.sound('ding');
            ctx.later(() => ctx.finish(fin.orig[idx]), 900);
          }, 1150);
        }, 600);
      }, 280);
    });
  }),

  g(30, 'physics', 'Nhảy xa đại kiện tướng', '🏃', 'Canh lực thật chuẩn rồi bấm “Nhảy!”. Vận động viên sẽ hạ cánh vào ô cát mang tên một bạn.', (stage, ctx) => {
    const fin = ctx.finalists(7), k = fin.names.length;
    const zoneW = 72 / k, zones = fin.names.map((name, i) => `<div class="lj-zone" data-zone="${i}" style="left:${16 + i * zoneW}%;width:${zoneW}%;--c:${['#ff6b4a', '#f6be3b', '#2f6fed', '#1f9d74', '#e85b8a', '#7b61d9', '#27a6b8'][i % 7]}">${esc(name)}</div>`).join('');
    stage.innerHTML = `<div class="g g-center g-lj-game">
      <div class="g-board">
        <div class="power-row"><span>LỰC</span><div class="power-track"><i data-marker></i></div><span>MAX</span></div>
        <div class="lj-pit">${zones}</div>
        <div class="lj-athlete" data-athlete><span class="lj-figure">🏃</span><span class="lj-shadow"></span></div>
        <span class="lj-board" aria-hidden="true">SÂN NHẢY XA</span>
        <p class="g-status" data-st>${k < ctx.n ? `${k} ô cát · ` : ''}Canh lực rồi bấm Nhảy!</p>
      </div>
      ${bar(button('Nhảy!', 'g-btn-primary', 'data-go'))}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), marker = $('[data-marker]', stage), athlete = $('[data-athlete]', stage), pit = $('[data-pit]', stage);
    let power = 0, running = true;
    ctx.raf((now) => {
      if (!running) return false;
      power = 50 + 50 * Math.sin((now / 1900) * Math.PI * 2 - Math.PI / 2);
      marker.style.left = `${power}%`;
      return true;
    });
    ctx.on(go, 'click', () => {
      if (!running) return; running = false; go.disabled = true;
      const idx = Math.min(k - 1, Math.floor((power / 100) * k));
      const landLeft = 16 + (idx + 0.5) * zoneW;
      athlete.classList.add('jumping'); athlete.style.left = `${landLeft}%`;
      st.textContent = 'Bay lên…'; ctx.sound('whoosh');
      ctx.later(() => {
        $(`.lj-zone[data-zone="${idx}"]`, stage)?.classList.add('win');
        st.textContent = `Hạ cánh ở ô: ${fin.names[idx]}`; ctx.sound('sand');
        ctx.later(() => ctx.finish(fin.orig[idx]), 750);
      }, 800);
    });
  }),

  g(31, 'physics', 'Bắn ná cao su', '🪃', 'Kéo dây ná về phía sau rồi thả ra. Càng kéo mạnh, viên bi bay càng xa — và hạ cánh ở một tấm bia có tên.', (stage, ctx) => {
    const fin = ctx.finalists(7), k = fin.names.length;
    const targets = fin.names.map((name, i) => `<div class="sling-target" data-target="${i}" style="left:${26 + (i * 64) / (k - 1)}%;top:${17 + (i % 2) * 6}%;--c:${['#ff6b4a', '#f6be3b', '#2f6fed', '#1f9d74', '#e85b8a', '#7b61d9', '#27a6b8'][i % 7]}"><span>${esc(name)}</span></div>`).join('');
    stage.innerHTML = `<div class="g g-center g-sling-game">
      <div class="g-board" data-board>
        ${targets}
        <span class="sling-proj" data-proj></span>
        <div class="sling-launcher" data-launcher><i class="sling-post l"></i><i class="sling-post r"></i><i class="sling-band"></i><button type="button" class="sling-pouch" data-pouch aria-label="Kéo dây ná">●</button></div>
        <p class="g-status" data-st>${k < ctx.n ? `${k} tấm bia · ` : ''}Kéo nút đỏ sang trái rồi thả để bắn.</p>
      </div>
      ${bar(button('Bắn ngẫu nhiên', 'g-btn-ghost', 'data-go') + `<span class="g-tip">Hoặc kéo dây ná: kéo càng xa, bi bay càng xa.</span>`)}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), board = $('[data-board]', stage), pouch = $('[data-pouch]', stage), proj = $('[data-proj]', stage), launcher = $('[data-launcher]', stage);
    let busy = false, drag = null;
    const fire = (idx, fromX, fromY) => {
      if (busy) return; busy = true; go.disabled = true; pouch.disabled = true;
      const target = $(`.sling-target[data-target="${idx}"]`, stage), [tx, ty] = centerIn(target, board);
      const br = board.getBoundingClientRect();
      const sx = fromX ?? centerIn(pouch, board)[0], sy = fromY ?? centerIn(pouch, board)[1];
      proj.classList.add('show'); ctx.sound('twang');
      const t0 = performance.now(), dur = 760, apex = 90 + idx * 12;
      ctx.raf((now) => {
        const p = clamp((now - t0) / dur, 0, 1);
        const x = lerp(sx, tx, p), y = lerp(sy, ty, p) - Math.sin(p * Math.PI) * apex;
        proj.style.transform = `translate(${x}px,${y}px) rotate(${p * 720}deg)`;
        if (p >= 1) {
          proj.classList.remove('show'); target.classList.add('hit'); ctx.sound('pop');
          st.textContent = `Bi trúng bia: ${fin.names[idx]}`; ctx.sound('ding');
          ctx.later(() => ctx.finish(fin.orig[idx]), 850);
          return false;
        }
        return true;
      });
    };
    ctx.on(pouch, 'pointerdown', (e) => { if (busy) return; drag = { x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; pouch.setPointerCapture?.(e.pointerId); pouch.classList.add('held'); });
    ctx.on(pouch, 'pointermove', (e) => {
      if (!drag || busy) return;
      drag.dx = Math.min(0, e.clientX - drag.x); drag.dy = clamp(e.clientY - drag.y, -30, 35);
      pouch.style.transform = `translate(${drag.dx * 0.6}px,${drag.dy * 0.5}px)`;
    });
    const release = () => {
      if (!drag || busy) return; pouch.classList.remove('held'); pouch.style.transform = '';
      const maxDrag = board.clientWidth * 0.25, power = clamp(-drag.dx / maxDrag, 0, 0.999);
      const br = board.getBoundingClientRect(), pr = pouch.getBoundingClientRect();
      const sx = pr.left - br.left + pr.width / 2, sy = pr.top - br.top + pr.height / 2;
      drag = null;
      if (power < 0.06) { st.textContent = 'Kéo mạnh hơn một chút nhé!'; return; }
      const idx = Math.min(k - 1, Math.floor(power * k));
      fire(idx, sx, sy);
    };
    ctx.on(pouch, 'pointerup', release); ctx.on(pouch, 'pointercancel', release);
    ctx.on(go, 'click', () => fire(ctx.ri(k)));
  }),

  g(32, 'physics', 'Chuyền bóng chuyền', '🏐', 'Quả bóng chuyền qua lại giữa các thẻ tên. Thẻ cuối cùng chạm bóng trước khi bóng rơi là người được gọi.', (stage, ctx) => {
    const fin = ctx.finalists(6), k = fin.names.length, w = ctx.ri(k);
    const cards = fin.names.map((name, i) => `<div class="volley-card" data-card="${i}"><span>${esc(name)}</span></div>`).join('');
    stage.innerHTML = `<div class="g g-center g-volley-game">
      <div class="g-board" data-board>
        <div class="volley-net" aria-hidden="true"></div>
        <div class="volley-grid" style="grid-template-columns:repeat(${k <= 4 ? 2 : 3},minmax(0,1fr))">${cards}</div>
        <span class="volley-ball" data-ball>🏐</span>
        <p class="g-status" data-st>${k < ctx.n ? `${k} bạn vào sân · ` : ''}Bấm chuyền bóng!</p>
      </div>
      ${bar(button('Chuyền bóng!', 'g-btn-primary', 'data-go'))}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), board = $('[data-board]', stage), ball = $('[data-ball]', stage);
    ctx.on(go, 'click', () => {
      go.disabled = true; ctx.sound('whistle'); st.textContent = 'Bóng đang được chuyền…';
      const others = ctx.shuffle(fin.names.map((_, i) => i).filter((i) => i !== w));
      const path = [...others.slice(0, Math.min(3, others.length)), w];
      ball.style.transition = 'none'; ball.style.opacity = '1';
      const start = centerIn($(`[data-card="${path[0]}"]`, stage), board);
      ball.style.transform = `translate(${start[0]}px,${start[1]}px)`;
      ctx.later(() => { ball.style.transition = 'transform .4s cubic-bezier(.3,.7,.4,1)'; }, 30);
      path.forEach((idx, step) => {
        ctx.later(() => {
          const [x, y] = centerIn($(`[data-card="${idx}"]`, stage), board);
          ball.style.transform = `translate(${x}px,${y - 8}px) rotate(${step * 200}deg)`;
          $(`[data-card="${idx}"]`, stage)?.classList.add('hit'); ctx.sound('bump');
          st.textContent = `Bóng chạm: ${fin.names[idx]}`;
        }, 180 + step * 450);
      });
      const endT = 180 + path.length * 450 + 80;
      ctx.later(() => {
        const [x] = centerIn($(`[data-card="${w}"]`, stage), board);
        ball.style.transform = `translate(${x + 60}px,120%) rotate(${path.length * 200 + 360}deg)`;
        $(`[data-card="${w}"]`, stage)?.classList.add('win');
        st.textContent = `Bóng rơi sau thẻ: ${fin.names[w]}`; ctx.sound('ding');
      }, endT);
      ctx.later(() => ctx.finish(fin.orig[w]), endT + 850);
    });
  }),

  g(33, 'physics', 'Đổ domino', '🁣', 'Các quân domino xếp vòng tròn, mỗi quân một cái tên. Chọn quân đầu tiên — chuỗi đổ sẽ dừng ở quân cuối cùng, và đó là người được gọi.', (stage, ctx) => {
    const fin = ctx.finalists(12), k = fin.names.length;
    const tiles = fin.names.map((name, i) => { const [x, y] = polar(i, k, 39, 35, 50, 49); return `<button type="button" class="domino" data-d="${i}" style="left:${x}%;top:${y}%;--tilt:${(ctx.ri(7) - 3)}deg"><span class="domino-line"></span><b>${esc(short(name))}</b><i>${esc(name)}</i></button>`; }).join('');
    stage.innerHTML = `<div class="g g-center g-domino-game">
      <div class="g-board">
        <span class="domino-center">CHỌN QUÂN<br>ĐẦU TIÊN</span>
        ${tiles}
        <p class="g-status" data-st>${k < ctx.n ? `${k} quân domino · ` : ''}Bấm vào một quân domino để bắt đầu đổ.</p>
      </div>
    </div>`;
    const st = $('[data-st]', stage);
    let busy = false;
    ctx.on(stage, 'click', (e) => {
      const tile = e.target.closest('.domino'); if (!tile || busy) return; busy = true;
      const start = Number(tile.dataset.d);
      stage.querySelectorAll('.domino').forEach((t) => { t.disabled = true; });
      st.textContent = 'Domino bắt đầu đổ…';
      for (let step = 0; step < k; step++) {
        const idx = (start + step) % k;
        ctx.later(() => {
          $(`.domino[data-d="${idx}"]`, stage)?.classList.add('down'); ctx.sound('tick');
          const isLast = step === k - 1;
          if (isLast) {
            const el = $(`.domino[data-d="${idx}"]`, stage); el?.classList.add('win');
            st.textContent = `Quân cuối cùng đổ: ${fin.names[idx]}`; ctx.sound('ding');
            ctx.later(() => ctx.finish(fin.orig[idx]), 1000);
          } else st.textContent = `Đổ ${step + 1}/${k} quân…`;
        }, 160 + step * 270);
      }
    });
  }),

  g(34, 'physics', 'Bowling vui nhộn', '🎳', 'Ném quả bóng bowling vào hàng ki. Tất cả ki đổ trừ một chiếc kiên cường đứng lại — chiếc ki đó mang tên người lên bảng.', (stage, ctx) => {
    const fin = ctx.finalists(10), k = fin.names.length, w = ctx.ri(k);
    const rows = []; let left = k, r = 0;
    while (left > 0) { const c = Math.min(4 - 0, left, r + 1); rows.push(c); left -= c; r++; }
    // chia hàng đều: 1,2,3,4...
    rows.length = 0; left = k;
    for (let rr = 0; left > 0; rr++) { const c = Math.min(left, rr + 1); rows.push(c); left -= c; }
    let idx = 0; const pins = [];
    rows.forEach((count, rr) => {
      for (let j = 0; j < count; j++) {
        const spacing = count === 1 ? 0 : count === 2 ? 16 : count === 3 ? 14 : 12;
        const x = 50 + (j - (count - 1) / 2) * spacing, top = 12 + rr * 15;
        pins.push(`<div class="pin" data-pin="${idx}" style="left:${x}%;top:${top}%;--dx:${(Math.random() * 2 - 1) * 150}px;--dy:${-(Math.random() * 60 + 20)}px;--rot:${(Math.random() * 2 - 1) * 150}deg"><span class="pin-name">${esc(short(fin.names[idx]))}</span><span class="pin-body"></span></div>`); idx++;
      }
    });
    stage.innerHTML = `<div class="g g-center g-bowling-game">
      <div class="g-board">
        <div class="bowling-scene">
          <div class="bowling-lane" aria-hidden="true"></div>
          <div class="pin-deck">${pins.join('')}</div>
          <span class="bowl-ball" data-ball></span>
        </div>
        <p class="g-status" data-st>${k < ctx.n ? `${k} chiếc ki · ` : ''}Ném bóng để xem chiếc ki nào trụ lại!</p>
      </div>
      ${bar(button('Ném bóng!', 'g-btn-primary', 'data-go'))}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), ball = $('[data-ball]', stage);
    ctx.on(go, 'click', () => {
      go.disabled = true; ctx.sound('roll'); st.textContent = 'Bóng đang lăn…'; ball.classList.add('rolling');
      ctx.later(() => {
        $$('.pin', stage).forEach((p) => {
          const i = Number(p.dataset.pin);
          if (i === w) p.classList.add('wobble'); else p.classList.add('knocked');
        });
        ctx.sound('strike'); st.textContent = 'Rầm! Ki đổ gần hết…';
        ctx.later(() => {
          const win = $(`.pin[data-pin="${w}"]`, stage); win.classList.add('win');
          st.textContent = `Chiếc ki trụ lại: ${fin.names[w]}`; ctx.sound('ding');
          ctx.later(() => ctx.finish(fin.orig[w]), 1050);
        }, 900);
      }, 700);
    });
  }),

  g(35, 'physics', 'Lốc xoáy lá tên', '🌪️', 'Một cơn lốc nhỏ cuốn những chiếc lá mang tên học sinh. Khi gió mạnh nhất, một chiếc lá bị hất ra ngoài — đó là người được gọi.', (stage, ctx) => {
    const fin = ctx.finalists(8), k = fin.names.length, w = ctx.ri(k);
    const leaves = fin.names.map((name, i) => `<span class="typhoon-leaf" data-leaf="${i}" style="--c:${['#ff6b4a', '#f6be3b', '#2f6fed', '#1f9d74', '#e85b8a', '#7b61d9', '#27a6b8', '#f08a24'][i % 8]}">${esc(name)}</span>`).join('');
    stage.innerHTML = `<div class="g g-center g-typhoon-game">
      <div class="g-board">
        <div class="typhoon-funnel" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>
        ${leaves}
        <p class="g-status" data-st>${k < ctx.n ? `${k} chiếc lá · ` : ''}Bấm thổi gió để tạo lốc xoáy!</p>
      </div>
      ${bar(button('Thổi gió!', 'g-btn-primary', 'data-go'))}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), els = $$('[data-leaf]', stage);
    const state = els.map((_, i) => ({ ang: (i / k) * Math.PI * 2, rx: 25 + Math.random() * 6, ph: Math.random() * 6, left: 50, top: 45 }));
    let storm = false, goTime = 0, fling = false, flingStart = 0, winFrom = null, finished = false;
    ctx.raf((now, dt) => {
      const t = now / 1000;
      if (fling) {
        const p = clamp((now - flingStart) / 750, 0, 1), e = easeOut(p);
        els[w].style.left = `${lerp(winFrom[0], 50, e)}%`;
        els[w].style.top = `${lerp(winFrom[1], 22, e)}%`;
        els[w].style.setProperty('--scale', String(lerp(1, 1.28, e)));
        if (p >= 1 && !finished) {
          finished = true; els[w].classList.add('win'); st.textContent = `Chiếc lá bay ra: ${fin.names[w]}`; ctx.sound('ding');
          ctx.later(() => ctx.finish(fin.orig[w]), 950);
          return false;
        }
        return true;
      }
      const speed = storm ? lerp(1.6, 7.5, clamp((now - goTime) / 1600, 0, 1)) : 0.55;
      if (storm && !fling && now - goTime >= 1650) {
        fling = true; flingStart = now; winFrom = [state[w].left, state[w].top];
        els.forEach((el, i) => { if (i !== w) el.classList.add('faded'); });
        ctx.sound('gust'); st.textContent = 'Một chiếc lá bị hất ra ngoài!';
        return true;
      }
      els.forEach((el, i) => {
        const s = state[i]; s.ang += (dt / 1000) * speed * (0.9 + i * 0.03);
        s.left = 50 + s.rx * Math.cos(s.ang);
        s.top = 47 + 25 * Math.sin(s.ang * 1.25 + s.ph) * 0.9 + 7 * Math.sin(t * 2 + i);
        el.style.left = `${s.left}%`; el.style.top = `${s.top}%`;
        el.style.setProperty('--rot', `${Math.sin(s.ang * 2) * 14}deg`);
      });
      if (storm && ctx.ri(40) === 0) ctx.sound('wind');
      return true;
    });
    ctx.on(go, 'click', () => { go.disabled = true; storm = true; goTime = performance.now(); st.textContent = 'Gió đang mạnh dần…'; ctx.sound('gust'); });
  }),

  g(36, 'physics', 'Bi ve bắn bi', '🔵', 'Một viên bi thép lao vào cụm bi ve mang tên cả lớp. Viên bi nào văng xa nhất sẽ được gọi lên bảng.', (stage, ctx) => {
    const fin = ctx.finalists(9), k = fin.names.length, w = ctx.ri(k);
    const colors = ['#ff6b4a', '#f6be3b', '#2f6fed', '#1f9d74', '#e85b8a', '#7b61d9', '#27a6b8', '#f08a24', '#8fbf2e'];
    const balls = fin.names.map((name, i) => { const a = (i / k) * Math.PI * 2, x = 50 + 12 * Math.cos(a), y = 57 + 9 * Math.sin(a); return `<span class="ve-marble" data-m="${i}" style="left:${x}%;top:${y}%;--c:${colors[i % 9]}">${esc(short(name))}</span>`; }).join('');
    stage.innerHTML = `<div class="g g-center g-ve-game">
      <div class="g-board" data-board>
        <div class="ve-ring" aria-hidden="true"></div>
        ${balls}
        <span class="ve-marble shooter" data-shooter style="--c:#23314f">BI</span>
        <p class="g-status" data-st>${k < ctx.n ? `${k} viên bi · ` : ''}Bấm bắn bi để xem ai văng xa nhất!</p>
      </div>
      ${bar(button('Bắn bi!', 'g-btn-primary', 'data-go'))}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), board = $('[data-board]', stage), shooter = $('[data-shooter]', stage), ms = $$('[data-m]', stage);
    ctx.on(go, 'click', () => {
      go.disabled = true; ctx.sound('clack'); st.textContent = 'Bi thép lao tới…'; shooter.classList.add('fired');
      ctx.later(() => {
        ctx.sound('clack');
        ms.forEach((m, i) => {
          const mr = m.getBoundingClientRect(), br = board.getBoundingClientRect();
          const cx = mr.left - br.left + mr.width / 2, cy = mr.top - br.top + mr.height / 2;
          let tx, ty;
          if (i === w) { tx = br.width * 0.2; ty = br.height * 0.22; }
          else { const a = Math.random() * Math.PI * 2, dist = (0.22 + Math.random() * 0.17) * Math.min(br.width, br.height); tx = cx + Math.cos(a) * dist; ty = cy + Math.sin(a) * dist * 0.8; }
          tx = clamp(tx, 38, br.width - 38); ty = clamp(ty, 30, br.height - 82);
          m.style.setProperty('--tx', `${tx - cx}px`); m.style.setProperty('--ty', `${ty - cy}px`); m.style.setProperty('--rot', `${(Math.random() * 2 - 1) * 240}deg`);
          m.classList.add('scatter');
        });
        st.textContent = 'Bi văng tung tóe!';
        ctx.later(() => {
          const win = $(`.ve-marble[data-m="${w}"]`, stage); win.classList.add('win');
          st.textContent = `Viên bi văng xa nhất: ${fin.names[w]}`; ctx.sound('ding');
          ctx.later(() => ctx.finish(fin.orig[w]), 1100);
        }, 850);
      }, 380);
    });
  }),
];
