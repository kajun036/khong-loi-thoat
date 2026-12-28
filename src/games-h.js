// 15 trò: Lễ hội & phiêu lưu.
import { $, $$, esc, bar, button, clamp, lerp, easeOut, easeInOut, polar } from './core.js';

const g = (id, cat, name, icon, desc, mount) => ({ id, cat, name, icon, desc, mount });
const short = (name) => { const p = name.trim().split(/\s+/); const s = p[p.length - 1] || name; return s.length > 9 ? s.slice(0, 8) + '…' : s; };
const centerIn = (el, board) => { const b = board.getBoundingClientRect(), r = el.getBoundingClientRect(); return [r.left - b.left + r.width / 2, r.top - b.top + r.height / 2]; };

export const gamesH = [
  g(81, 'festival', 'Bầu cua tôm cá', '🎲', 'Sáu con vật, sáu cái tên. Đặt cửa một con vật rồi lắc ba viên xúc xắc — con vật xuất hiện nhiều nhất sẽ gọi một bạn lên bảng.', (stage, ctx) => {
    const fin = ctx.finalists(6), k = fin.names.length;
    const MASCOTS = [['🦌', 'Bầu'], ['🐟', 'Cá'], ['🦀', 'Cua'], ['🦐', 'Tôm'], ['🐓', 'Gà'], ['🍐', 'Nai']].slice(0, k);
    const counts = MASCOTS.map(() => 0);
    const cells = MASCOTS.map(([m, label], i) => `<button type="button" class="bc-cell" data-bc="${i}"><span class="bc-mascot">${m}</span><b>${label}</b><small>${esc(fin.names[i])}</small><em data-count="${i}">0</em></button>`).join('');
    stage.innerHTML = `<div class="g g-center g-baucua-game">
      <div class="g-board">
        <div class="bc-dice">${[0, 1, 2].map((i) => `<div class="bc-die" data-die="${i}">?</div>`).join('')}</div>
        <div class="bc-grid" style="grid-template-columns:repeat(${k <= 3 ? 3 : 3},minmax(0,1fr))">${cells}</div>
        <p class="g-status" data-st>${k < ctx.n ? `${k} con vật vào bàn · ` : ''}Chọn một con vật để đặt cửa (không bắt buộc), rồi lắc xúc xắc!</p>
      </div>
      ${bar(button('Lắc bầu cua!', 'g-btn-primary', 'data-go') + `<span class="g-tip">Bạn đặt cửa nào cũng được — con vật về nhất mới là người quyết định.</span>`)}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), diceEls = $$('.bc-die', stage), cellsEls = $$('.bc-cell', stage);
    let bet = -1, busy = false;
    ctx.on(stage, 'click', (e) => {
      const c = e.target.closest('.bc-cell'); if (!c || busy) return;
      bet = Number(c.dataset.bc); cellsEls.forEach((x) => x.classList.toggle('bet', x === c)); st.textContent = `Bạn đặt cửa ${MASCOTS[bet][1]} (${fin.names[bet]}). Lắc xúc xắc thôi!`;
      ctx.sound('click');
    });
    ctx.on(go, 'click', () => {
      if (busy) return; busy = true; go.disabled = true; cellsEls.forEach((c) => { c.disabled = true; });
      st.textContent = 'Lắc… lắc… lắc…'; ctx.sound('dice');
      const faces = [0, 1, 2].map(() => ctx.ri(k));
      ctx.every(() => { if (!diceEls[0].classList.contains('settled')) { diceEls.forEach((d) => { d.textContent = MASCOTS[ctx.ri(k)][0]; }); ctx.sound('tick'); } }, 95);
      ctx.later(() => {
        diceEls.forEach((d, i) => { d.textContent = MASCOTS[faces[i]][0]; d.classList.add('settled'); });
        const cnt = MASCOTS.map((_, i) => faces.filter((f) => f === i).length);
        const max = Math.max(...cnt), tied = cnt.map((v, i) => (v === max ? i : -1)).filter((i) => i >= 0), win = tied[ctx.ri(tied.length)];
        cnt.forEach((v, i) => { const el = $(`[data-count="${i}"]`, stage); el.textContent = v; el.classList.add('show'); });
        cellsEls[win].classList.add('win'); ctx.sound('ding');
        const betMsg = bet < 0 ? '' : bet === win ? ' Bạn đặt cửa trúng rồi! 🎉' : ' Bạn đặt cửa chưa trúng — nhưng may mắn vẫn gọi tên người thắng!';
        st.textContent = `${MASCOTS[win][1]} xuất hiện nhiều nhất (${max} lần).${betMsg}`;
        ctx.later(() => ctx.finish(fin.orig[win]), 1500);
      }, 1600);
    });
  }),

  g(82, 'festival', 'Ném vòng hội chợ', '⭕', 'Những chiếc chai mang tên học sinh xếp thành hàng. Canh vòng ngắm thật chuẩn rồi bấm ném — chiếc chai nào bị vòng trùm lên sẽ gọi bạn đó.', (stage, ctx) => {
    const fin = ctx.finalists(6), k = fin.names.length;
    const xs = fin.names.map((_, i) => 12 + (i * 76) / (k - 1));
    const bottles = fin.names.map((name, i) => `<div class="ring-bottle" data-bottle="${i}" style="left:${xs[i]}%"><span class="rb-body"></span><span class="rb-label">${esc(short(name))}</span></div>`).join('');
    stage.innerHTML = `<div class="g g-center g-ringtoss-game">
      <div class="g-board">
        <div class="rt-shelf">${bottles}<span class="rt-aim" data-aim></span><span class="rt-ring" data-ring aria-hidden="true"></span></div>
        <p class="g-status" data-st>${k < ctx.n ? `${k} chiếc chai · ` : ''}Canh vòng ngắm rồi bấm NÉM!</p>
      </div>
      ${bar(button('Ném vòng!', 'g-btn-primary', 'data-go'))}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), aim = $('[data-aim]', stage), ring = $('[data-ring]', stage);
    let running = true;
    ctx.raf((now) => {
      if (!running) return false;
      const period = 2100, t = (now % period) / period, tri = t < 0.5 ? t * 2 : 2 - t * 2;
      aim.style.left = `${8 + tri * 84}%`;
      return true;
    });
    ctx.on(go, 'click', () => {
      if (!running) return; running = false; go.disabled = true;
      const aimX = parseFloat(aim.style.left), step = 76 / (k - 1);
      const idx = clamp(Math.round((aimX - 12) / step), 0, k - 1);
      const sx = aimX, tx = xs[idx];
      ring.classList.add('show'); ctx.sound('whoosh');
      const br = boardRect(), t0 = performance.now(), dur = 680;
      ctx.raf((now) => {
        const p = clamp((now - t0) / dur, 0, 1), x = lerp(sx, tx, p), arc = Math.sin(p * Math.PI) * 120;
        ring.style.left = `${x}%`; ring.style.top = `${38 - arc}%`; ring.style.transform = `translate(-50%,-50%) rotate(${p * 360}deg) scale(${lerp(0.8, 1, p)})`;
        if (p >= 1) {
          ring.classList.add('caught'); $(`[data-bottle="${idx}"]`, stage).classList.add('win');
          st.textContent = `Vòng trùm trúng chai của: ${fin.names[idx]}`; ctx.sound('ding');
          ctx.later(() => ctx.finish(fin.orig[idx]), 1100);
          return false;
        }
        return true;
      });
      function boardRect() { return $('.g-board', stage).getBoundingClientRect(); }
    });
  }),

  g(83, 'festival', 'Bản đồ kho báu', '🗺️', 'Một tấm bản đồ cũ với những trạm dừng mang tên học sinh. Nhà thám hiểm đi theo con đường bí mật và dừng lại ở kho báu cuối cùng.', (stage, ctx) => {
    const fin = ctx.finalists(7), k = fin.names.length, w = ctx.ri(k);
    const order = [...ctx.shuffle(fin.names.map((_, i) => i).filter((i) => i !== w)), w];
    const pos = fin.names.map((_, i) => [12 + (i * 76) / (k - 1), i % 2 === 0 ? 62 : 30]);
    const spots = fin.names.map((name, i) => `<span class="map-spot" data-spot="${i}" style="left:${pos[i][0]}%;top:${pos[i][1]}%"><i>${i + 1}</i><b>${esc(name)}</b></span>`).join('');
    stage.innerHTML = `<div class="g g-center g-map-game">
      <div class="g-board" data-board>
        <span class="map-compass" aria-hidden="true">🧭</span><span class="map-title" aria-hidden="true">BẢN ĐỒ KHO BẢU</span>
        ${spots}<span class="map-trail" data-trail aria-hidden="true"></span><span class="map-explorer" data-explorer aria-hidden="true">🧑‍🗺️</span>
        <p class="g-status" data-st>${k < ctx.n ? `${k} trạm dừng · ` : ''}Bấm lên đường — nhà thám hiểm sẽ tìm ra kho báu!</p>
      </div>
      ${bar(button('Lên đường!', 'g-btn-primary', 'data-go'))}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), board = $('[data-board]', stage), explorer = $('[data-explorer]', stage);
    ctx.on(go, 'click', () => {
      go.disabled = true; ctx.sound('drum'); st.textContent = 'Nhà thám hiểm bắt đầu lần theo dấu chân…';
      const br = board.getBoundingClientRect(), pts = order.map((idx) => [pos[idx][0] / 100 * br.width, pos[idx][1] / 100 * br.height - 22]);
      const start = [br.width * 0.05, br.height * 0.82], hop = 300, lead = 220, total = lead + order.length * hop;
      explorer.classList.add('show'); const t0 = performance.now(); let curStep = -1;
      ctx.raf((now) => {
        const el = now - t0, step = Math.floor((el - lead) / hop);
        if (step < 0) { explorer.style.transform = `translate(${start[0]}px,${start[1]}px) translate(-50%,-50%)`; }
        else {
          const i = Math.min(step, order.length - 1), p = easeInOut(clamp((el - lead - i * hop) / hop, 0, 1));
          const from = i === 0 ? start : pts[i - 1], to = pts[i];
          explorer.style.transform = `translate(${lerp(from[0], to[0], p)}px,${lerp(from[1], to[1], p) - Math.sin(p * Math.PI) * 16}px) translate(-50%,-50%) rotate(${Math.sin(p * Math.PI) * 8}deg)`;
          if (i !== curStep) {
            curStep = i; ctx.sound('step');
            if (i > 0) $(`[data-spot="${order[i - 1]}"]`, stage)?.classList.add('visited');
            st.textContent = `Đang đi qua trạm ${i + 1}/${order.length}…`;
          }
        }
        if (el >= total) {
          $(`[data-spot="${w}"]`, stage).classList.add('win'); explorer.classList.add('win');
          st.textContent = `Kho báu ở trạm cuối: ${fin.names[w]}`; ctx.sound('ding');
          ctx.later(() => ctx.finish(fin.orig[w]), 1200);
          return false;
        }
        return true;
      });
    });
  }),

  g(84, 'festival', 'Ảo thuật gia', '🎩', 'Vẫy đũa phép ba lần thật đúng điệu. Chiếc mũ ảo thuật sẽ nhả ra tấm thẻ ghi tên người lên bảng.', (stage, ctx) => {
    const w = ctx.ri(ctx.n);
    stage.innerHTML = `<div class="g g-center g-magic-game">
      <div class="g-board">
        <div class="magic-scene" data-scene>
          <span class="magic-stars" aria-hidden="true">✦ ✧ ✦</span>
          <div class="magic-card" data-card><small>Ảo thuật gia mời</small><b>${esc(ctx.candidates[w])}</b><i>lên bảng!</i></div>
          <div class="magic-hat"><span class="hat-top"></span><span class="hat-band"></span><span class="hat-brim"></span></div>
          <span class="magic-wand" data-wand aria-hidden="true">🪄</span>
        </div>
        <p class="g-status" data-st>Vẫy đũa phép 3 lần để chiếc mũ nhả thẻ tên!</p>
      </div>
      ${bar(button('Úm ba la… (0/3)', 'g-btn-primary', 'data-go'))}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), scene = $('[data-scene]', stage), wand = $('[data-wand]', stage);
    let casts = 0, done = false;
    ctx.on(go, 'click', () => {
      if (done) return; casts++; wand.classList.remove('wave'); void wand.offsetWidth; wand.classList.add('wave'); scene.classList.remove('shake'); void scene.offsetWidth; scene.classList.add('shake');
      ctx.sound('magic');
      go.textContent = `Úm ba la… (${casts}/3)`;
      if (casts < 3) { st.textContent = ['Một lần… đũa phép lấp lánh!', 'Hai lần… chiếc mũ bắt đầu rung!'][casts - 1]; return; }
      done = true; go.disabled = true; go.textContent = 'Bùm! Ảo thuật thành công!'; st.textContent = 'Chiếc mũ đang nhả ra tấm thẻ…';
      ctx.later(() => { scene.classList.add('pop'); ctx.sound('pop'); st.textContent = `Tấm thẻ trong mũ: ${ctx.candidates[w]}`; ctx.sound('ding'); }, 500);
      ctx.later(() => ctx.finish(w), 2200);
    });
  }),

  g(85, 'festival', 'Hành tinh may mắn', '🪐', 'Năm hành tinh lấp lánh, mỗi hành tinh giấu một cái tên. Chọn nơi hạ cánh — tên lửa sẽ đưa bạn tới người được gọi.', (stage, ctx) => {
    const fin = ctx.finalists(5), k = fin.names.length;
    const colors = ['#ff8a5b', '#5b9bff', '#f6be3b', '#52c79a', '#c59bff'];
    const arcs = [[14, 26], [42, 16], [76, 22], [82, 52], [32, 50]];
    const planets = fin.names.map((name, i) => `<button type="button" class="planet" data-planet="${i}" style="left:${arcs[i][0]}%;top:${arcs[i][1]}%;--c:${colors[i % 5]}"><span class="planet-ball"><i></i></span><b>Hành tinh ${i + 1}</b><small>${esc(name)}</small></button>`).join('');
    stage.innerHTML = `<div class="g g-center g-planet-game">
      <div class="g-board" data-board>
        <div class="space-dots" aria-hidden="true"></div>
        ${planets}<span class="rocket" data-rocket aria-hidden="true">🚀</span>
        <p class="g-status" data-st>${k < ctx.n ? `${k} hành tinh · ` : ''}Chọn một hành tinh để hạ cánh!</p>
      </div>
      ${bar(`<span class="g-tip">Mỗi hành tinh là một cái tên bí mật — hạ cánh xuống đâu là gọi bạn đó.</span>`)}
    </div>`;
    const st = $('[data-st]', stage), board = $('[data-board]', stage), rocket = $('[data-rocket]', stage);
    let busy = false;
    ctx.on(stage, 'click', (e) => {
      const p = e.target.closest('.planet'); if (!p || busy) return; busy = true;
      const i = Number(p.dataset.planet);
      stage.querySelectorAll('.planet').forEach((x) => { x.disabled = true; if (x !== p) x.classList.add('dim'); });
      p.classList.add('chosen'); rocket.classList.add('show'); ctx.sound('launch');
      const [tx, ty] = centerIn(p.querySelector('.planet-ball'), board), br = board.getBoundingClientRect();
      const sx = br.width * 0.3, sy = br.height * 1.02, t0 = performance.now(), dur = 1700;
      ctx.raf((now) => {
        const q = clamp((now - t0) / dur, 0, 1), e = easeInOut(q), x = lerp(sx, tx, e) + Math.sin(q * Math.PI) * 70, y = lerp(sy, ty, e);
        rocket.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) rotate(${lerp(-40, 135, e)}deg)`;
        if (q >= 1) {
          rocket.classList.remove('show'); p.classList.add('landed'); ctx.sound('land');
          st.textContent = `Hạ cánh an toàn! Hành tinh này thuộc về: ${fin.names[i]}`; ctx.sound('ding');
          ctx.later(() => ctx.finish(fin.orig[i]), 1300);
          return false;
        }
        return true;
      });
    });
  }),

  g(86, 'festival', 'Hang động phiêu lưu', '🕳️', 'Bạn lạc vào hang động có ba ngã ba. Mỗi lần chọn rẽ trái hay rẽ phải, con đường sẽ dẫn tới một căn buồng bí mật ghi tên người lên bảng.', (stage, ctx) => {
    const fin = ctx.finalists(8), k = fin.names.length;
    stage.innerHTML = `<div class="g g-center g-cave-game">
      <div class="g-board">
        <div class="cave-scene" data-scene>
          <span class="cave-torch l" aria-hidden="true">🔥</span><span class="cave-torch r" aria-hidden="true">🔥</span>
          <div class="cave-steps"><span data-step="0">?</span><b>→</b><span data-step="1">?</span><b>→</b><span data-step="2">?</span></div>
          <div class="cave-explorer" data-explorer>🧗</div>
          <div class="cave-reveal" data-reveal><small>Bạn đã tìm thấy căn buồng bí mật!</small><b data-cname></b></div>
        </div>
        <p class="g-status" data-st>${k < ctx.n ? `${k} căn buồng bí mật · ` : ''}Bạn đang ở ngã ba thứ 1/3. Rẽ trái hay rẽ phải?</p>
      </div>
      ${bar(`<button type="button" class="g-btn g-btn-primary" data-dir="L">⬅ Rẽ trái</button><button type="button" class="g-btn g-btn-primary" data-dir="R">Rẽ phải ➡</button>`)}
    </div>`;
    const st = $('[data-st]', stage), scene = $('[data-scene]', stage), explorer = $('[data-explorer]', stage), reveal = $('[data-reveal]', stage), cname = $('[data-cname]', stage), btns = $$('[data-dir]', stage);
    let step = 0, bits = 0, done = false;
    ctx.on(stage, 'click', (e) => {
      const b = e.target.closest('[data-dir]'); if (!b || done) return;
      const right = b.dataset.dir === 'R'; if (right) bits |= (1 << (2 - step));
      $(`[data-step="${step}"]`, stage).textContent = right ? '➡' : '⬅'; $(`[data-step="${step}"]`, stage).classList.add('picked');
      explorer.classList.remove('hop'); void explorer.offsetWidth; explorer.classList.add('hop'); ctx.sound('step');
      step++;
      if (step >= 3) {
        done = true; btns.forEach((x) => { x.disabled = true; }); scene.classList.add('found'); ctx.sound('rumble');
        const idx = bits % k;
        ctx.later(() => {
          cname.textContent = fin.names[idx]; reveal.classList.add('show'); scene.classList.add('lit'); ctx.sound('ding');
          st.textContent = `Căn buồng bí mật: ${fin.names[idx]}`;
          ctx.later(() => ctx.finish(fin.orig[idx]), 1600);
        }, 600);
      } else st.textContent = `Bạn chọn rẽ ${right ? 'phải' : 'trái'}. Đang ở ngã ba thứ ${step + 1}/3…`;
    });
  }),

  g(87, 'festival', 'Ô ăn quan kỳ diệu', '🪨', 'Bàn ô ăn quan có các ô mang tên học sinh. Chọn một ô bắt đầu, rồi xem hạt sỏi được rải vòng quanh và dừng lại ở ô nào.', (stage, ctx) => {
    const fin = ctx.finalists(8), k = fin.names.length, cols = k <= 4 ? k : Math.ceil(k / 2);
    const cells = fin.names.map((name, i) => `<button type="button" class="oan-cell" data-oan="${i}"><span class="oan-stone">●</span><b>${esc(short(name))}</b><small data-stones>5</small></button>`).join('');
    stage.innerHTML = `<div class="g g-center g-oan-game">
      <div class="g-board">
        <p class="g-status" data-st>${k < ctx.n ? `${k} ô · ` : ''}Chọn một ô để bắt đầu rải sỏi!</p>
        <div class="oan-board" style="grid-template-columns:repeat(${cols},minmax(0,1fr))">${cells}</div>
        <span class="oan-note">MỖI Ô 5 HẠT · RẢI THEO CHIỀU KIM ĐỒNG HỒ</span>
      </div>
      ${bar(`<span class="g-tip">Hạt sỏi đi bao nhiêu bước là bí mật — ô cuối cùng nhận hạt sẽ gọi tên bạn đó.</span>`)}
    </div>`;
    const st = $('[data-st]', stage);
    let busy = false;
    ctx.on(stage, 'click', (e) => {
      const cell = e.target.closest('.oan-cell'); if (!cell || busy) return; busy = true;
      const start = Number(cell.dataset.oan), steps = 4 + ctx.ri(k + 3);
      stage.querySelectorAll('.oan-cell').forEach((c) => { c.disabled = true; });
      cell.classList.add('start');
      let step = 0;
      const hop = () => {
        $$('.oan-cell.sowing', stage).forEach((c) => c.classList.remove('sowing'));
        const idx = (start + step) % k;
        // cộng thêm hạt vào ô vừa đi qua cho vui mắt
        const cellEl = $(`.oan-cell[data-oan="${idx}"]`, stage);
        if (step > 0) cellEl.querySelector('[data-stones]').textContent = String(6 + Math.floor(step / k));
        cellEl.classList.add('sowing'); ctx.sound('tick');
        sCount = step + 1; st.textContent = `Đang rải hạt: bước ${sCount}…`;
        step++;
        if (step <= steps) ctx.later(hop, 260);
        else {
          cellEl.classList.remove('sowing'); cellEl.classList.add('win'); ctx.sound('ding');
          st.textContent = `Hạt sỏi dừng ở ô: ${fin.names[idx]}`;
          ctx.later(() => ctx.finish(fin.orig[idx]), 1200);
        }
      };
      let sCount = 0;
      hop();
    });
  }),

  g(88, 'festival', 'Máy bán kẹo may mắn', '🍬', 'Quay tay quay của chiếc máy bán kẹo. Một viên capsule sẽ lăn xuống khay và mở ra tên người được gọi lên bảng.', (stage, ctx) => {
    const w = ctx.ri(ctx.n);
    const balls = Array.from({ length: 16 }, (_, i) => `<i style="--x:${8 + (i % 4) * 24 + (i > 7 ? 10 : 0)}%;--y:${12 + Math.floor(i / 4) * 22}%;--c:${['#ff6b4a', '#f6be3b', '#2f6fed', '#1f9d74', '#e85b8a', '#7b61d9'][i % 6]}"></i>`).join('');
    stage.innerHTML = `<div class="g g-center g-candy-game">
      <div class="g-board">
        <div class="candy-machine" data-machine>
          <div class="cm-dome"><span class="cm-balls">${balls}</span><span class="cm-shine"></span></div>
          <div class="cm-body"><span class="cm-brand">KẸO MAY MẮN</span><div class="cm-crank" data-crank><i></i><b></b></div><div class="cm-chute"><span class="cm-capsule" data-capsule><i></i></span></div><div class="cm-tray"><b data-tray>?</b></div></div>
        </div>
        <p class="g-status" data-st>Quay tay quay để nhận một viên capsule!</p>
      </div>
      ${bar(button('Quay tay quay!', 'g-btn-primary', 'data-go'))}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), machine = $('[data-machine]', stage), crank = $('[data-crank]', stage), capsule = $('[data-capsule]', stage), tray = $('[data-tray]', stage);
    ctx.on(go, 'click', () => {
      go.disabled = true; machine.classList.add('turning'); crank.classList.add('spin'); st.textContent = 'Rắc… rắc… rắc… capsule đang lăn xuống!'; ctx.sound('crank');
      ctx.every(() => { if (crank.classList.contains('spin')) ctx.sound('tick'); }, 130);
      ctx.later(() => { machine.classList.remove('turning'); capsule.classList.add('drop'); ctx.sound('roll'); }, 1300);
      ctx.later(() => {
        capsule.classList.add('open'); tray.textContent = ctx.candidates[w]; tray.classList.add('show'); ctx.sound('ding');
        st.textContent = `Capsule mở ra: ${ctx.candidates[w]}`;
        ctx.later(() => ctx.finish(w), 1400);
      }, 2600);
    });
  }),

  g(89, 'festival', 'Xiếc tung hứng', '🤹', 'Chú hề xiếc tung những quả bóng mang tên học sinh lên không trung. Một quả sẽ rơi khỏi vòng tung — tên trên quả bóng đó là người lên bảng.', (stage, ctx) => {
    const fin = ctx.finalists(7), k = fin.names.length, w = ctx.ri(k);
    const colors = ['#ff6b4a', '#f6be3b', '#2f6fed', '#1f9d74', '#e85b8a', '#7b61d9', '#27a6b8'];
    const arcs = [[14, 30], [32, 14], [52, 8], [72, 14], [88, 30], [78, 52], [22, 52]];
    const balls = fin.names.map((name, i) => `<div class="juggle-ball" data-ball="${i}" style="left:${arcs[i % 7][0]}%;top:${arcs[i % 7][1]}%;--c:${colors[i % 7]};--d:${(i * 0.13).toFixed(2)}s">${esc(short(name))}</div>`).join('');
    stage.innerHTML = `<div class="g g-center g-juggle-game">
      <div class="g-board">
        <div class="juggle-scene" data-scene>
          ${balls}<span class="juggler" aria-hidden="true">🤹</span>
          <div class="juggle-result" data-result><small>Quả bóng rơi xuống!</small><b data-jname></b></div>
        </div>
        <p class="g-status" data-st>${k < ctx.n ? `${k} quả bóng · ` : ''}Bấm tung bóng — quả nào rơi khỏi vòng thì gọi bạn đó!</p>
      </div>
      ${bar(button('Tung bóng!', 'g-btn-primary', 'data-go'))}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), scene = $('[data-scene]', stage), result = $('[data-result]', stage), jname = $('[data-jname]', stage);
    ctx.on(go, 'click', () => {
      go.disabled = true; scene.classList.add('juggling'); ctx.sound('circus'); st.textContent = 'Tung… hứng… tung… hứng…';
      ctx.later(() => {
        const winBall = $(`[data-ball="${w}"]`, stage);
        winBall.classList.remove('flying'); winBall.classList.add('dropped');
        $$('.juggle-ball').forEach((b, i) => { if (i !== w) b.classList.add('dim'); });
        scene.classList.remove('juggling'); scene.classList.add('dropped-one'); ctx.sound('boing');
        st.textContent = 'Ối! Một quả bóng rơi xuống…';
        ctx.later(() => {
          jname.textContent = fin.names[w]; result.classList.add('show'); winBall.classList.add('win'); ctx.sound('ding');
          st.textContent = `Quả bóng rơi: ${fin.names[w]}`;
          ctx.later(() => ctx.finish(fin.orig[w]), 1400);
        }, 800);
      }, 1900);
    });
  }),

  g(90, 'festival', 'Pháo hoa đêm hội', '🎆', 'Bầu trời đêm lễ hội bừng sáng. Loạt pháo hoa rực rỡ nở tung, và chùm pháo cuối cùng viết tên người được gọi.', (stage, ctx) => {
    const w = ctx.ri(ctx.n);
    stage.innerHTML = `<div class="g g-center g-fireworks-game">
      <div class="g-board" data-board>
        <div class="fw-skyline" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
        <div class="fw-name" data-name><small>Chùm pháo cuối cùng gọi tên</small><b>${esc(ctx.candidates[w])}</b></div>
        <span class="fw-caption" data-caption>Bấm bắn pháo hoa!</span>
      </div>
      ${bar(button('Bắn pháo hoa!', 'g-btn-primary', 'data-go'))}
    </div>`;
    const go = $('[data-go]', stage), board = $('[data-board]', stage), nameEl = $('[data-name]', stage), caption = $('[data-caption]', stage);
    const burst = (x, y, colors, size = 8) => {
      const fw = document.createElement('div'); fw.className = 'fw-burst'; fw.style.left = `${x}%`; fw.style.top = `${y}%`;
      for (let i = 0; i < size; i++) { const ray = document.createElement('i'); ray.style.setProperty('--a', `${(i / size) * 360}deg`); ray.style.setProperty('--c', colors[i % colors.length]); ray.style.setProperty('--dist', `${44 + Math.random() * 34}px`); ray.style.animationDelay = `${Math.random() * 0.08}s`; fw.appendChild(ray); }
      board.appendChild(fw); ctx.later(() => fw.remove(), 1400);
    };
    ctx.on(go, 'click', () => {
      go.disabled = true; board.classList.add('night'); ctx.sound('launch'); caption.textContent = 'Vù… vù… vù…';
      const palettes = [['#ffd34d', '#ff8f6b', '#fff'], ['#7fd8ff', '#c6a4ff', '#fff'], ['#8fe3b0', '#ffd34d', '#fff']];
      const spots = [[22, 32], [72, 24], [48, 46], [82, 54], [16, 56]];
      [[0, 0], [1, 1], [2, 2], [3, 1]].forEach(([i, p], n) => ctx.later(() => { burst(spots[i][0], spots[i][1], palettes[p], 10); ctx.sound('pop'); }, 120 + n * 360));
      ctx.later(() => {
        burst(50, 44, ['#ffd34d', '#ff6b4a', '#fff', '#ffd34d'], 18); ctx.sound('boom');
        nameEl.classList.add('show'); caption.textContent = 'Chùm pháo hoa rực rỡ nhất!';
        ctx.later(() => { ctx.sound('cheer'); ctx.later(() => ctx.finish(w), 1100); }, 700);
      }, 1750);
    });
  }),

  g(91, 'festival', 'Tàu lượn siêu tốc', '🎢', 'Đoàn tàu lượn lao qua những khúc cua và dừng lại ở một trạm có tên. Trạm dừng chân đó là người lên bảng.', (stage, ctx) => {
    const fin = ctx.finalists(7), k = fin.names.length, w = ctx.ri(k);
    const D = 'M 20 230 C 90 40, 170 300, 250 170 S 360 30, 430 160 S 560 300, 680 120';
    stage.innerHTML = `<div class="g g-center g-coaster-game">
      <div class="g-board" data-board>
        <svg class="coaster-track" viewBox="0 0 700 300" preserveAspectRatio="none" aria-hidden="true"><path d="${D}" fill="none" stroke="#23314f" stroke-width="10" stroke-linecap="round"/><path d="${D}" fill="none" stroke="#ffd34d" stroke-width="4" stroke-linecap="round" stroke-dasharray="4 14"/></svg>
        <div class="coaster-stations">${fin.names.map((name, i) => `<span class="coaster-station" data-cs="${i}"><i>🚩</i><b>${esc(short(name))}</b></span>`).join('')}</div>
        <span class="coaster-car" data-car aria-hidden="true">🚋</span>
        <p class="g-status" data-st>${k < ctx.n ? `${k} trạm dừng · ` : ''}Bấm phóng tàu — nó sẽ dừng ở trạm may mắn!</p>
      </div>
      ${bar(button('Phóng tàu!', 'g-btn-primary', 'data-go'))}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), board = $('[data-board]', stage), car = $('[data-car]', stage), path = $('.coaster-track path', stage);
    const len = path.getTotalLength();
    const ptAt = (frac) => { const p = path.getPointAtLength(len * clamp(frac, 0, 1)); return [p.x / 700 * 100, p.y / 300 * 100]; };
    const fracs = fin.names.map((_, i) => 0.12 + (i * 0.8) / (k - 1));
    fin.names.forEach((_, i) => { const [x, y] = ptAt(fracs[i]); const el = $(`[data-cs="${i}"]`, stage); el.style.left = `${x}%`; el.style.top = `${y}%`; });
    ctx.on(go, 'click', () => {
      go.disabled = true; st.textContent = 'Tàu lượn bắt đầu lăn bánh…'; ctx.sound('roll');
      const endFrac = fracs[w], t0 = performance.now(), dur = 2900;
      ctx.raf((now) => {
        const p = clamp((now - t0) / dur, 0, 1), e = easeInOut(p), f = endFrac * e;
        const [x, y] = ptAt(f + 0.001), [x0, y0] = ptAt(Math.max(0, f - 0.01));
        const ang = Math.atan2((y - y0) * 3, (x - x0) * 7) * 180 / Math.PI;
        car.style.left = `${x}%`; car.style.top = `${y}%`; car.style.transform = `translate(-50%,-72%) rotate(${ang * 0.5}deg)`;
        if (p < 1) { st.textContent = `Tàu đang lao qua khúc cua ${Math.round(e * 100)}%…`; if (ctx.ri(8) === 0) ctx.sound('tick'); }
        else {
          $(`[data-cs="${w}"]`, stage).classList.add('win'); car.classList.add('stopped'); ctx.sound('bell');
          st.textContent = `Tàu dừng ở trạm: ${fin.names[w]}`; ctx.sound('ding');
          ctx.later(() => ctx.finish(fin.orig[w]), 1200);
          return false;
        }
        return true;
      });
    });
  }),

  g(92, 'festival', 'Nhảy dây tập thể', '🪢', 'Hai bạn quay sợi dây thật đều, lần lượt từng bạn nhảy vào. Ai vấp dây trước khi đồng hồ dừng là người lên bảng.', (stage, ctx) => {
    const fin = ctx.finalists(8), k = fin.names.length;
    const crowd = fin.names.map((name, i) => `<span class="rope-crowd" data-crowd="${i}">${esc(short(name))}</span>`).join('');
    stage.innerHTML = `<div class="g g-center g-jumprope-game">
      <div class="g-board">
        <div class="rope-scene" data-scene>
          <div class="rope-crowd-row">${crowd}</div>
          <div class="rope-skipper"><span data-skip>?</span><i class="rope-person">🧑‍🎓</i></div>
          <div class="rope-arc" aria-hidden="true"></div>
          <div class="rope-posts" aria-hidden="true"><i></i><i></i></div>
          <div class="rope-count" data-count>NHỊP 0</div>
        </div>
        <p class="g-status" data-st>${k < ctx.n ? `${k} bạn vào vòng nhảy · ` : ''}Bấm bắt đầu quay dây — ai vấp dây sẽ được gọi!</p>
      </div>
      ${bar(button('Bắt đầu quay dây!', 'g-btn-primary', 'data-go') + `<span class="g-tip">Mỗi nhịp một bạn nhảy vào. Đến nhịp may mắn, dây sẽ vướng chân một người.</span>`)}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), scene = $('[data-scene]', stage), skip = $('[data-skip]', stage), countEl = $('[data-count]', stage);
    ctx.on(go, 'click', () => {
      go.disabled = true; scene.classList.add('turning'); ctx.sound('whoosh');
      const tripAt = 3 + ctx.ri(5);
      let beat = 0;
      const step = () => {
        beat++; const idx = ctx.ri(k);
        skip.textContent = fin.names[idx]; countEl.textContent = `NHỊP ${beat}`;
        const skipper = $('.rope-skipper', stage); skipper.classList.remove('jump'); void skipper.offsetWidth; skipper.classList.add('jump');
        $$('.rope-person, .rope-skipper i').forEach(() => {});
        ctx.sound('jump');
        if (beat >= tripAt) {
          ctx.later(() => {
            scene.classList.remove('turning'); scene.classList.add('tripped'); skipper.classList.add('trip'); ctx.sound('trip');
            $$('.rope-crowd', stage).forEach((c, i) => c.classList.toggle('win', i === idx));
            st.textContent = `Vấp dây ở nhịp ${beat}! Người được gọi: ${fin.names[idx]}`; ctx.sound('ding');
            ctx.later(() => ctx.finish(fin.orig[idx]), 1500);
          }, 320);
        } else {
          ctx.later(step, 620);
        }
      };
      ctx.later(step, 600);
    });
  }),

  g(93, 'festival', 'Múa lân hái lộc', '🦁', 'Đánh trống ba hồi để chú lân leo cao và giật lấy một lá lộc đang treo. Lá lộc đó ghi tên người lên bảng.', (stage, ctx) => {
    const fin = ctx.finalists(8), k = fin.names.length, w = ctx.ri(k);
    const cols = k <= 4 ? k : Math.ceil(k / 2), rows = k <= 4 ? 1 : 2;
    const cards = fin.names.map((name, i) => {
      const row = Math.floor(i / cols), inRow = row === rows - 1 ? k - row * cols : cols, col = i - row * cols;
      const x = ((col + 0.5) / inRow) * 100, y = rows === 1 ? 22 : row === 0 ? 14 : 32;
      return `<span class="loc-card" data-loc="${i}" style="left:${x}%;top:${y}%"><i>🧧</i><b>${esc(short(name))}</b></span>`;
    }).join('');
    stage.innerHTML = `<div class="g g-center g-lion-game">
      <div class="g-board">
        <div class="lion-scene" data-scene>
          <div class="lion-pole" aria-hidden="true"></div>
          <div class="lion-cards">${cards}</div>
          <div class="lion-head" data-lion><span>🦁</span><i class="lion-body"></i></div>
          <span class="lion-drum" data-drum aria-hidden="true">🥁</span>
        </div>
        <p class="g-status" data-st>${k < ctx.n ? `${k} lá lộc · ` : ''}Đánh trống 3 hồi để chú lân leo lên hái lộc!</p>
      </div>
      ${bar(button('Đánh trống! (0/3)', 'g-btn-primary', 'data-go'))}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), scene = $('[data-scene]', stage), drum = $('[data-drum]', stage), lion = $('[data-lion]', stage), board = $('[data-board]', stage);
    let beats = 0, done = false;
    ctx.on(go, 'click', () => {
      if (done) return; beats++; drum.classList.remove('hit'); void drum.offsetWidth; drum.classList.add('hit'); ctx.sound('drum');
      go.textContent = `Đánh trống! (${beats}/3)`; scene.classList.toggle('shake', beats % 2 === 1);
      st.textContent = ['Tùng! Chú lân vểnh tai lên.', 'Tùng! Chú lân nhún chân lấy đà.', 'Tùng! Chú lân tung mình lên cao!'][beats - 1];
      if (beats < 3) return;
      done = true; go.disabled = true; scene.classList.remove('shake'); scene.classList.add('leaping'); ctx.sound('whoosh');
      const card = $(`[data-loc="${w}"]`, stage), bEl = lion.closest('.g-board'), [tx, ty] = centerIn(card, bEl), [sx, sy] = centerIn(lion, bEl);
      const t0 = performance.now(), dur = 1200;
      ctx.later(() => {
        ctx.raf((now) => {
          const p = clamp((now - t0) / dur, 0, 1), e = easeOut(p);
          const dx = lerp(sx, tx, e) - sx, dy = lerp(sy, ty + 30, e) - sy - Math.sin(p * Math.PI) * 30;
          lion.style.transform = `translate(${dx}px,${dy}px) scale(${lerp(1, 0.78, e)}) rotate(${Math.sin(p * Math.PI) * -12}deg)`;
          if (p >= 1) {
            card.classList.add('win'); card.querySelector('i').textContent = '💎'; lion.classList.add('won'); ctx.sound('ding');
            st.textContent = `Chú lân giật được lá lộc: ${fin.names[w]}`;
            ctx.later(() => ctx.finish(fin.orig[w]), 1400);
            return false;
          }
          return true;
        });
      }, 400);
    });
  }),

  g(94, 'festival', 'Đêm trăng thả đèn', '🏮', 'Những chiếc đèn hoa đăng trôi trên sông, mỗi đèn giấu một cái tên. Chọn một chiếc để thả lên trời — đèn sẽ mang tên người lên bảng.', (stage, ctx) => {
    const fin = ctx.finalists(5), k = fin.names.length;
    const xs = [12, 31, 50, 69, 88].slice(0, k);
    const lanterns = fin.names.map((name, i) => `<button type="button" class="sky-lantern" data-lantern="${i}" style="left:${xs[i]}%;--c:${['#ff8a5b', '#ffd34d', '#ff8fbd', '#c59bff', '#7fd8ff'][i % 5]};--d:${(i * 0.5).toFixed(1)}s"><span class="lantern-body"><i></i></span><span class="lantern-glow"></span><small>Đèn ${i + 1}</small></button>`).join('');
    stage.innerHTML = `<div class="g g-center g-lantern-game">
      <div class="g-board">
        <span class="lantern-moon" aria-hidden="true">🌕</span><span class="lantern-cloud" aria-hidden="true">☁️</span>
        <div class="lantern-row">${lanterns}</div>
        <div class="lantern-river" aria-hidden="true"><i></i><i></i><i></i></div>
        <div class="lantern-result" data-result><small>Chiếc đèn bay lên trời ghi tên</small><b data-lname></b></div>
        <p class="g-status" data-st>${k < ctx.n ? `${k} chiếc đèn · ` : ''}Chọn một chiếc đèn để thả!</p>
      </div>
      ${bar(`<span class="g-tip">Mỗi chiếc đèn là một cái tên bí mật. Thả chiếc nào, gọi bạn đó.</span>`)}
    </div>`;
    const st = $('[data-st]', stage), result = $('[data-result]', stage), lname = $('[data-lname]', stage);
    let busy = false;
    ctx.on(stage, 'click', (e) => {
      const l = e.target.closest('.sky-lantern'); if (!l || busy) return; busy = true;
      const i = Number(l.dataset.lantern);
      stage.querySelectorAll('.sky-lantern').forEach((x) => { x.disabled = true; if (x !== l) x.classList.add('dim'); });
      l.classList.add('flying'); ctx.sound('chime');
      ctx.later(() => { lname.textContent = fin.names[i]; result.classList.add('show'); l.classList.add('win'); ctx.sound('ding'); st.textContent = `Ánh đèn trên bầu trời: ${fin.names[i]}`; }, 1300);
      ctx.later(() => ctx.finish(fin.orig[i]), 2700);
    });
  }),

  g(95, 'festival', 'Vũ hội hóa trang', '🎭', 'Bốn chiếc mặt nạ đang chờ được tháo xuống. Chọn một chiếc — gương mặt thật phía sau sẽ cho biết ai lên bảng.', (stage, ctx) => {
    const fin = ctx.finalists(4), k = fin.names.length;
    const masks = ['🎭', '👺', '👹', '🦹', '🧛', '🥸'];
    const cards = fin.names.map((name, i) => `<button type="button" class="mask-card" data-mask="${i}" style="--c:${['#7b61d9', '#e85b8a', '#2f6fed', '#1f9d74'][i % 4]}">
      <span class="mask-face"><small>Hôm nay lên bảng</small><b>${esc(name)}</b><i>🎉</i></span><span class="mask-cover"><i>${masks[i % masks.length]}</i><small>Mặt nạ ${i + 1}</small></span></button>`).join('');
    stage.innerHTML = `<div class="g g-center g-masquerade-game">
      <div class="g-board">
        <span class="masq-confetti" aria-hidden="true">✦ ✧ ✦ ✧</span>
        <p class="g-status" data-st>${k < ctx.n ? `${k} mặt nạ · ` : ''}Chọn một chiếc mặt nạ để tháo xuống!</p>
        <div class="mask-row" style="grid-template-columns:repeat(${k},minmax(0,1fr))">${cards}</div>
      </div>
      ${bar(`<span class="g-tip">Tháo mặt nạ nào cũng sẽ có một gương mặt thật đang chờ bước lên bảng.</span>`)}
    </div>`;
    const st = $('[data-st]', stage); let busy = false;
    ctx.on(stage, 'click', (e) => {
      const m = e.target.closest('.mask-card'); if (!m || busy) return; busy = true;
      const i = Number(m.dataset.mask);
      stage.querySelectorAll('.mask-card').forEach((x) => { x.disabled = true; if (x !== m) x.classList.add('dim'); });
      m.classList.add('unmasked'); ctx.sound('sparkle');
      ctx.later(() => { m.classList.add('win'); ctx.sound('ding'); st.textContent = `Sau mặt nạ là: ${fin.names[i]}`; }, 850);
      ctx.later(() => ctx.finish(fin.orig[i]), 2000);
    });
  }),
];
