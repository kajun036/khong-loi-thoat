// 10 trò: Thiên nhiên & sinh vật.
import { $, $$, esc, bar, button, clamp, lerp, easeOut, easeInOut, polar } from './core.js';

const g = (id, cat, name, icon, desc, mount) => ({ id, cat, name, icon, desc, mount });
const short = (name) => { const p = name.trim().split(/\s+/); const s = p[p.length - 1] || name; return s.length > 9 ? s.slice(0, 8) + '…' : s; };
const centerIn = (el, board) => { const b = board.getBoundingClientRect(), r = el.getBoundingClientRect(); return [r.left - b.left + r.width / 2, r.top - b.top + r.height / 2]; };

export const gamesG = [
  g(71, 'nature', 'Vườn hoa bốn mùa', '🌷', 'Bốn chậu hoa đang chờ được tưới. Chọn một chậu — cây sẽ lớn lên và nở ra bông hoa mang tên người lên bảng.', (stage, ctx) => {
    const fin = ctx.finalists(4), k = fin.names.length;
    const cols = ['#ff6b8a', '#f6be3b', '#7b61d9', '#2f6fed'];
    const pots = fin.names.map((name, i) => `<button type="button" class="garden-pot" data-pot="${i}" style="--c:${cols[i % 4]}">
      <span class="gp-bloom"><b>${esc(name)}</b></span><span class="gp-stem"><i></i></span><span class="gp-soil"></span><span class="gp-pot"></span><small>Chậu ${i + 1}</small></button>`).join('');
    stage.innerHTML = `<div class="g g-center g-garden-game">
      <div class="g-board">
        <p class="g-status" data-st>${k < ctx.n ? `${k} chậu hoa · ` : ''}Chọn một chậu để tưới!</p>
        <div class="garden-row" style="grid-template-columns:repeat(${k},minmax(0,1fr))">${pots}</div>
      </div>
      ${bar(`<span class="g-tip">Tưới chậu nào, hoa nở ở chậu đó — và đó là người được gọi.</span>`)}
    </div>`;
    const st = $('[data-st]', stage); let busy = false;
    ctx.on(stage, 'click', (e) => {
      const pot = e.target.closest('.garden-pot'); if (!pot || busy) return; busy = true;
      const i = Number(pot.dataset.pot);
      stage.querySelectorAll('.garden-pot').forEach((p) => { p.disabled = true; if (p !== pot) p.classList.add('dim'); });
      pot.classList.add('watered'); ctx.sound('water');
      ctx.later(() => { pot.classList.add('grown'); ctx.sound('bloom'); st.textContent = `Hoa vừa nở: ${fin.names[i]}`; }, 450);
      ctx.later(() => { pot.classList.add('win'); ctx.sound('ding'); ctx.later(() => ctx.finish(fin.orig[i]), 1050); }, 1500);
    });
  }),

  g(72, 'nature', 'Tổ chim may mắn', '🐣', 'Trong tổ có những quả trứng, mỗi quả giấu một cái tên. Chọn một quả và xem chú chim nào sẽ chào đời.', (stage, ctx) => {
    const fin = ctx.finalists(4), k = fin.names.length;
    const eggs = fin.names.map((name, i) => `<button type="button" class="nest-egg" data-egg="${i}" style="--c:${['#ffd9a0', '#bfe3ff', '#ffc7dd', '#c8f0d5'][i % 4]}">
      <span class="egg-name"><small>Chào đời!</small><b>${esc(name)}</b></span><span class="egg-shell"><i></i></span><span class="egg-chick">🐥</span></button>`).join('');
    stage.innerHTML = `<div class="g g-center g-nest-game">
      <div class="g-board">
        <div class="nest-branch" aria-hidden="true">🌿 🪺 🌿</div>
        <p class="g-status" data-st>${k < ctx.n ? `${k} quả trứng · ` : ''}Chọn một quả trứng để ấp!</p>
        <div class="nest-row" style="grid-template-columns:repeat(${k},minmax(0,1fr))">${eggs}</div>
      </div>
      ${bar(`<span class="g-tip">Quả trứng nào cũng có một chú chim đang chờ gọi tên bạn.</span>`)}
    </div>`;
    const st = $('[data-st]', stage); let busy = false;
    ctx.on(stage, 'click', (e) => {
      const egg = e.target.closest('.nest-egg'); if (!egg || busy) return; busy = true;
      const i = Number(egg.dataset.egg);
      stage.querySelectorAll('.nest-egg').forEach((x) => { x.disabled = true; if (x !== egg) x.classList.add('dim'); });
      egg.classList.add('cracking'); ctx.sound('tick');
      ctx.later(() => { egg.classList.add('hatched'); ctx.sound('chirp'); st.textContent = `Chú chim vừa nở: ${fin.names[i]}`; }, 850);
      ctx.later(() => { ctx.sound('ding'); ctx.later(() => ctx.finish(fin.orig[i]), 950); }, 1450);
    });
  }),

  g(73, 'nature', 'Cây táo ước nguyện', '🍎', 'Rung cây táo thật mạnh. Một quả táo sẽ rụng xuống và lăn vào giỏ — trên quả táo ghi tên người lên bảng.', (stage, ctx) => {
    const w = ctx.ri(ctx.n);
    const deco = [[18, 30], [32, 20], [50, 16], [68, 22], [82, 34], [26, 50], [74, 52]].map(([x, y]) => `<i class="tree-apple" style="left:${x}%;top:${y}%">🍎</i>`).join('');
    stage.innerHTML = `<div class="g g-center g-apple-game">
      <div class="g-board">
        <div class="apple-scene" data-scene>
          <div class="apple-tree"><div class="tree-crown">${deco}<i class="tree-apple lucky" data-lucky style="left:52%;top:40%"></i></div><div class="tree-trunk"></div><div class="tree-grass" aria-hidden="true"></div></div>
          <div class="apple-basket" data-basket><span>🧺</span><b data-bname>?</b></div>
        </div>
        <p class="g-status" data-st>Bấm rung cây để xem quả táo nào rụng xuống!</p>
      </div>
      ${bar(button('Rung cây!', 'g-btn-primary', 'data-go') + `<span class="g-tip">Quả táo may mắn sẽ rơi vào chiếc giỏ bên dưới.</span>`)}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), scene = $('[data-scene]', stage), lucky = $('[data-lucky]', stage), bname = $('[data-bname]', stage);
    ctx.on(go, 'click', () => {
      go.disabled = true; scene.classList.add('shaking'); ctx.sound('shake'); st.textContent = 'Cây đang rung… quả nào sắp rụng nhỉ?';
      ctx.later(() => {
        lucky.classList.add('fall'); ctx.sound('fall'); st.textContent = 'Một quả táo vừa rụng!';
        ctx.later(() => {
          lucky.classList.add('landed'); bname.textContent = ctx.candidates[w]; bname.classList.add('show'); ctx.sound('ding');
          st.textContent = `Quả táo may mắn: ${ctx.candidates[w]}`;
          ctx.later(() => ctx.finish(w), 1100);
        }, 800);
      }, 1000);
    });
  }),

  g(74, 'nature', 'Đom đóm dẫn lối', '✨', 'Trong khu vườn đêm, một chú đom đóm bay lượn rồi đậu xuống chiếc lá mang tên người được gọi.', (stage, ctx) => {
    const fin = ctx.finalists(8), k = fin.names.length, w = ctx.ri(k), cols = k <= 4 ? 2 : 4;
    const leaves = fin.names.map((name, i) => `<span class="ff-leaf" data-leaf="${i}">${esc(name)}</span>`).join('');
    stage.innerHTML = `<div class="g g-center g-firefly-game">
      <div class="g-board" data-board>
        <span class="ff-moon" aria-hidden="true">🌙</span>
        <div class="ff-grid" style="grid-template-columns:repeat(${cols},minmax(0,1fr))">${leaves}</div>
        <span class="firefly" data-firefly aria-hidden="true"></span>
        <p class="g-status" data-st>${k < ctx.n ? `${k} chiếc lá · ` : ''}Bấm gọi đom đóm — nó sẽ dẫn lối tới người được gọi!</p>
      </div>
      ${bar(button('Đi theo đom đóm!', 'g-btn-primary', 'data-go'))}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), board = $('[data-board]', stage), fly = $('[data-firefly]', stage);
    ctx.on(go, 'click', () => {
      go.disabled = true; st.textContent = 'Đom đóm đang bay trong vườn đêm…'; ctx.sound('sparkle');
      const [tx, ty] = centerIn($(`[data-leaf="${w}"]`, stage), board);
      const br = board.getBoundingClientRect(), sx = -10, sy = br.height * 0.82, t0 = performance.now(), dur = 2700;
      fly.classList.add('show');
      ctx.raf((now) => {
        const p = clamp((now - t0) / dur, 0, 1), e = easeInOut(p);
        const x = lerp(sx, tx, e) + Math.sin(p * Math.PI * 5) * (1 - p) * 46;
        const y = lerp(sy, ty, e) + Math.sin(p * Math.PI * 7) * (1 - p) * 34 - Math.sin(p * Math.PI) * 40;
        fly.style.transform = `translate(${x}px,${y}px)`;
        if (p >= 1) {
          fly.classList.add('landed'); const leaf = $(`[data-leaf="${w}"]`, stage); leaf.classList.add('win');
          st.textContent = `Đom đóm đậu xuống lá: ${fin.names[w]}`; ctx.sound('ding');
          ctx.later(() => ctx.finish(fin.orig[w]), 1100);
          return false;
        }
        return true;
      });
    });
  }),

  g(75, 'nature', 'Núi lửa phun tên', '🌋', 'Ngọn núi lửa thức giấc, phun những quả cầu lửa lên trời. Một quả rơi trúng tấm bảng tên — đó là người lên bảng.', (stage, ctx) => {
    const fin = ctx.finalists(8), k = fin.names.length, w = ctx.ri(k), cols = k <= 4 ? 2 : 4;
    const tiles = fin.names.map((name, i) => `<span class="lava-tile" data-tile="${i}">${esc(name)}</span>`).join('');
    stage.innerHTML = `<div class="g g-center g-volcano-game">
      <div class="g-board" data-board>
        <div class="lava-tiles" style="grid-template-columns:repeat(${cols},minmax(0,1fr))">${tiles}</div>
        <span class="lava-fireball" data-fire aria-hidden="true"></span>
        <i class="lava-spark s1" aria-hidden="true"></i><i class="lava-spark s2" aria-hidden="true"></i><i class="lava-spark s3" aria-hidden="true"></i>
        <div class="volcano" data-volcano><span class="volcano-crater"></span><span class="volcano-smoke">☁️</span></div>
        <p class="g-status" data-st>${k < ctx.n ? `${k} tấm bảng · ` : ''}Bấm phun lửa để xem quả cầu lửa rơi vào ai!</p>
      </div>
      ${bar(button('Phun lửa!', 'g-btn-primary', 'data-go'))}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), board = $('[data-board]', stage), volcano = $('[data-volcano]', stage), fire = $('[data-fire]', stage);
    ctx.on(go, 'click', () => {
      go.disabled = true; volcano.classList.add('erupting'); ctx.sound('rumble'); st.textContent = 'Núi lửa đang phun trào…';
      const br = board.getBoundingClientRect(), target = $(`[data-tile="${w}"]`, stage), tr = target.getBoundingClientRect();
      const tx = tr.left - br.left + tr.width / 2, ty = tr.top - br.top + tr.height / 2;
      const sx = br.width * 0.5, sy = br.height * 0.64, t0 = performance.now(), dur = 1000;
      ctx.later(() => {
        fire.classList.add('show');
        ctx.raf((now) => {
          const p = clamp((now - t0) / dur, 0, 1);
          const x = lerp(sx, tx, p), y = lerp(sy, ty, p) - Math.sin(p * Math.PI) * br.height * 0.42;
          fire.style.transform = `translate(${x}px,${y}px) rotate(${p * 540}deg)`;
          if (p >= 1) {
            fire.classList.remove('show'); target.classList.add('win'); volcano.classList.remove('erupting'); ctx.sound('boom');
            st.textContent = `Quả cầu lửa rơi trúng: ${fin.names[w]}`; ctx.sound('ding');
            ctx.later(() => ctx.finish(fin.orig[w]), 1000);
            return false;
          }
          return true;
        });
      }, 550);
    });
  }),

  g(76, 'nature', 'Sóng thần kéo tên', '🌊', 'Một con sóng lớn ập vào bãi biển và cuốn đi đúng một lâu đài cát. Lâu đài đó mang tên người lên bảng.', (stage, ctx) => {
    const fin = ctx.finalists(6), k = fin.names.length, w = ctx.ri(k);
    const castles = fin.names.map((name, i) => `<div class="castle" data-castle="${i}" style="left:${12 + (i * 76) / (k - 1)}%"><span class="castle-top">🏰</span><b>${esc(short(name))}</b></div>`).join('');
    stage.innerHTML = `<div class="g g-center g-tidal-game">
      <div class="g-board">
        <div class="tidal-scene" data-scene>
          <div class="tidal-sun" aria-hidden="true">☀️</div><div class="tidal-sea" aria-hidden="true"></div><div class="tidal-sand" aria-hidden="true"></div>
          ${castles}
          <div class="tidal-result" data-result></div>
          <div class="tidal-wave" aria-hidden="true"><i></i><i></i><i></i></div>
        </div>
        <p class="g-status" data-st>${k < ctx.n ? `${k} lâu đài cát · ` : ''}Bấm gọi sóng lớn!</p>
      </div>
      ${bar(button('Sóng lớn kéo đến!', 'g-btn-primary', 'data-go'))}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), scene = $('[data-scene]', stage), result = $('[data-result]', stage), wave = $('.tidal-wave', stage);
    ctx.on(go, 'click', () => {
      go.disabled = true; scene.classList.add('sweeping'); ctx.sound('wave'); st.textContent = 'Sóng đang ập vào bờ…';
      ctx.later(() => {
        const c = $(`.castle[data-castle="${w}"]`, stage); c.classList.add('swept'); ctx.sound('splash');
        st.textContent = 'Sóng cuốn đi một lâu đài cát!';
        ctx.later(() => {
          c.classList.add('win'); result.innerHTML = `<small>Sóng đã cuốn lâu đài của</small><b>${esc(fin.names[w])}</b>`; result.classList.add('show');
          wave.classList.add('done'); st.textContent = `Lâu đài bị cuốn: ${fin.names[w]}`; ctx.sound('ding');
          ctx.later(() => ctx.finish(fin.orig[w]), 1400);
        }, 850);
      }, 950);
    });
  }),

  g(77, 'nature', 'Bồ câu đưa thư', '🕊️', 'Chú bồ câu mang theo một lá thư, bay qua bầu trời rồi đậu xuống hòm thư của một bạn. Lá thư ghi tên người lên bảng.', (stage, ctx) => {
    const fin = ctx.finalists(6), k = fin.names.length, w = ctx.ri(k);
    const boxes = fin.names.map((name, i) => `<div class="mailbox" data-box="${i}" style="left:${10 + (i * 80) / (k - 1)}%"><span class="mailbox-flag"></span><span class="mailbox-box"><i>✉️</i><b>${i + 1}</b></span><small>${esc(short(name))}</small></div>`).join('');
    stage.innerHTML = `<div class="g g-center g-pigeon-game">
      <div class="g-board" data-board>
        <div class="pigeon-sky" aria-hidden="true"><i>☁️</i><i>☁️</i></div>
        <div class="pigeon-street" aria-hidden="true"></div>
        <div class="pigeons">${boxes}</div>
        <span class="pigeon" data-pigeon aria-hidden="true">🕊️</span>
        <span class="pigeon-letter" data-letter aria-hidden="true">✉️</span>
        <p class="g-status" data-st>${k < ctx.n ? `${k} hòm thư · ` : ''}Bấm thả bồ câu để gửi thư!</p>
      </div>
      ${bar(button('Thả bồ câu!', 'g-btn-primary', 'data-go'))}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), board = $('[data-board]', stage), pigeon = $('[data-pigeon]', stage), letter = $('[data-letter]', stage), mailbox = $(`[data-box="${w}"]`, stage);
    ctx.on(go, 'click', () => {
      go.disabled = true; st.textContent = 'Bồ câu đang bay qua bầu trời…'; ctx.sound('flap');
      const br = board.getBoundingClientRect(), bx = mailbox.querySelector('.mailbox-box').getBoundingClientRect();
      const tx = bx.left - br.left + bx.width / 2, ty = bx.top - br.top - 22, sx = 10, sy = br.height * 0.22;
      const cx = br.width * (0.35 + Math.random() * 0.25), cy = -40, t0 = performance.now(), dur = 2400;
      pigeon.classList.add('show'); letter.classList.add('show');
      ctx.raf((now) => {
        const p = clamp((now - t0) / dur, 0, 1), e = easeInOut(p);
        const x = (1 - e) * (1 - e) * sx + 2 * (1 - e) * e * cx + e * e * tx;
        const y = (1 - e) * (1 - e) * sy + 2 * (1 - e) * e * cy + e * e * ty + Math.sin(p * Math.PI * 9) * 10 * (1 - p);
        const flap = Math.sin(p * Math.PI * 16) * 10 * (1 - p);
        pigeon.style.transform = `translate(${x}px,${y}px) scaleX(-1) rotate(${flap}deg)`;
        letter.style.transform = `translate(${x + 6}px,${y + 22}px) rotate(${flap}deg)`;
        if (p >= 1) {
          pigeon.classList.remove('show'); letter.classList.remove('show'); letter.classList.add('delivered');
          mailbox.classList.add('got-mail'); ctx.sound('ding');
          const nameEl = document.createElement('span'); nameEl.className = 'mail-result'; nameEl.textContent = fin.names[w]; mailbox.appendChild(nameEl);
          st.textContent = `Thư đã tới hòm thư của: ${fin.names[w]}`; ctx.sound('ding');
          ctx.later(() => ctx.finish(fin.orig[w]), 1400);
          return false;
        }
        return true;
      });
    });
  }),

  g(78, 'nature', 'Mây mưa kỳ diệu', '🌧️', 'Ba đám mây, mỗi đám giấu một cái tên. Chọn một đám mây — cơn mưa của nó sẽ làm hiện ra người được gọi.', (stage, ctx) => {
    const fin = ctx.finalists(3), k = fin.names.length;
    const clouds = fin.names.map((name, i) => `<button type="button" class="rain-cloud" data-cloud="${i}" style="left:${((i + 0.5) / k) * 100}%">
      <span class="rc-body">☁️</span><span class="rc-rain" aria-hidden="true">${'<i>💧</i>'.repeat(5)}</span></button>`).join('');
    stage.innerHTML = `<div class="g g-center g-rain-game">
      <div class="g-board">
        <div class="rain-sky">${clouds}</div>
        <div class="rain-puddle" data-puddle><div class="rain-result"><small>Cơn mưa vừa gọi tên</small><b data-rname></b></div></div>
        <p class="g-status" data-st>${k < ctx.n ? `${k} đám mây · ` : ''}Chọn một đám mây để gọi mưa!</p>
      </div>
      ${bar(`<span class="g-tip">Mưa từ đám mây nào rơi xuống, tên bạn đó hiện ra từ vũng nước.</span>`)}
    </div>`;
    const st = $('[data-st]', stage), puddle = $('[data-puddle]', stage), rname = $('[data-rname]', stage);
    let busy = false;
    ctx.on(stage, 'click', (e) => {
      const cloud = e.target.closest('.rain-cloud'); if (!cloud || busy) return; busy = true;
      const i = Number(cloud.dataset.cloud);
      stage.querySelectorAll('.rain-cloud').forEach((c) => { c.disabled = true; if (c !== cloud) c.classList.add('dim'); });
      cloud.classList.add('raining'); ctx.sound('rain');
      ctx.later(() => { rname.textContent = fin.names[i]; puddle.classList.add('show'); st.textContent = `Mưa đã gọi tên: ${fin.names[i]}`; ctx.sound('ding'); }, 1000);
      ctx.later(() => ctx.finish(fin.orig[i]), 2200);
    });
  }),

  g(79, 'nature', 'Cá chép vượt vũ môn', '🐟', 'Đàn cá chép thi nhau bơi về cổng rồng. Chú cá nào vượt qua thác nước sẽ hóa rồng và gọi bạn lên bảng.', (stage, ctx) => {
    const fin = ctx.finalists(4), k = fin.names.length, w = ctx.ri(k);
    const colors = ['#ff7a4d', '#ffb23e', '#4d8cff', '#3cc79a'];
    const kois = fin.names.map((name, i) => `<div class="koi" data-koi="${i}" style="--c:${colors[i % 4]};left:${16 + (i * 68) / (k - 1)}%"><span class="koi-fish">🐟</span><b>${esc(short(name))}</b></div>`).join('');
    stage.innerHTML = `<div class="g g-center g-koi-game">
      <div class="g-board">
        <div class="koi-pond" data-pond>
          <div class="koi-falls" aria-hidden="true"><i></i><i></i><i></i></div>
          <span class="koi-gate">CỔNG RỒNG</span>
          ${kois}
          <div class="koi-splash" aria-hidden="true">💦</div>
        </div>
        <p class="g-status" data-st>${k < ctx.n ? `${k} chú cá chép · ` : ''}Bấm bắt đầu — chú cá nào sẽ hóa rồng?</p>
      </div>
      ${bar(button('Bắt đầu cuộc thi!', 'g-btn-primary', 'data-go'))}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), pond = $('[data-pond]', stage), koiEls = $$('.koi', stage);
    ctx.on(go, 'click', () => {
      go.disabled = true; pond.classList.add('racing'); st.textContent = 'Đàn cá chép bơi về phía cổng rồng…'; ctx.sound('splash');
      koiEls.forEach((el, i) => { el.classList.add('swim'); if (i !== w) ctx.later(() => el.classList.add('slide-back'), 800 + ctx.ri(500)); });
      ctx.later(() => { koiEls[w].classList.add('leap'); st.textContent = 'Một chú cá đang vọt lên khỏi mặt nước!'; ctx.sound('whoosh'); }, 1250);
      ctx.later(() => {
        koiEls[w].classList.add('win'); pond.classList.add('dragons'); ctx.sound('cheer');
        st.textContent = `Cá chép hóa rồng: ${fin.names[w]}`;
        ctx.later(() => ctx.finish(fin.orig[w]), 1200);
      }, 2700);
    });
  }),

  g(80, 'nature', 'Ếch con nhảy lá sen', '🐸', 'Chú ếch nhảy từ lá sen này sang lá sen khác. Chiếc lá cuối cùng nó đáp xuống là người được gọi lên bảng.', (stage, ctx) => {
    const fin = ctx.finalists(7), k = fin.names.length, path = ctx.shuffle(fin.names.map((_, i) => i)), winner = path[path.length - 1];
    const padPos = [];
    const pads = fin.names.map((name, i) => {
      const cols = Math.ceil(k / 2), row = i < cols ? 0 : 1, col = row === 0 ? i : i - cols, cnt = row === 0 ? Math.min(k, cols) : k - cols;
      const x = 12 + ((col + 0.5) / cnt) * 76 + (row ? 7 : 0), y = row === 0 ? 34 : 62;
      padPos[i] = [x, y];
      return `<div class="lily-pad" data-pad="${i}" style="left:${x}%;top:${y}%"><span>${esc(name)}</span></div>`;
    }).join('');
    stage.innerHTML = `<div class="g g-center g-frog-game">
      <div class="g-board" data-board>
        <div class="frog-water" aria-hidden="true"></div>
        ${pads}
        <span class="frog" data-frog aria-hidden="true">🐸</span>
        <p class="g-status" data-st>${k < ctx.n ? `${k} chiếc lá sen · ` : ''}Bấm cho ếch nhảy — lá cuối cùng là người lên bảng!</p>
      </div>
      ${bar(button('Cho ếch nhảy!', 'g-btn-primary', 'data-go'))}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), board = $('[data-board]', stage), frog = $('[data-frog]', stage);
    ctx.on(go, 'click', () => {
      go.disabled = true; ctx.sound('ribbit');
      const W = board.clientWidth, H = board.clientHeight;
      const pts = path.map((idx) => [(padPos[idx][0] / 100) * W, (padPos[idx][1] / 100) * H - 6]);
      const start = [W * 0.06, H * 0.14];
      frog.style.opacity = '1'; frog.style.transform = `translate(${start[0]}px,${start[1]}px) translate(-50%,-50%)`;
      const hopDur = 420, all = [{ p: start, t: 0 }];
      path.forEach((idx, step) => all.push({ p: pts[step], t: 250 + step * hopDur, idx }));
      const t0 = performance.now(), total = 250 + k * hopDur + 200;
      let last = -1;
      ctx.raf((now) => {
        const el = now - t0;
        let from = start, to = start, a = 0, b = 0, hopP = 0;
        for (let i = 0; i < all.length; i++) {
          if (i + 1 < all.length && el >= all[i].t && el < all[i + 1].t) {
            from = all[i].p; to = all[i + 1].p; a = all[i].t; b = all[i + 1].t; hopP = (el - a) / (b - a);
            if (last !== i) { last = i; if (i > 0) $(`[data-pad="${path[i - 1]}"]`, stage)?.classList.add('visited'); ctx.sound('hop'); }
            break;
          }
          if (i === all.length - 1 && el >= all[i].t) { from = to = all[i].p; hopP = 1; if (last !== i) { last = i; $(`[data-pad="${path[i - 1]}"]`, stage)?.classList.add('visited'); } break; }
        }
        const e = easeInOut(clamp(hopP, 0, 1));
        const x = lerp(from[0], to[0], e), y = lerp(from[1], to[1], e) - Math.sin(hopP * Math.PI) * 46;
        frog.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) rotate(${Math.sin(hopP * Math.PI) * 14}deg)`;
        st.textContent = last > 0 ? `Ếch đang nhảy qua lá ${last}/${k}…` : 'Ếch chuẩn bị lấy đà…';
        if (el >= total) {
          const winPad = $(`[data-pad="${winner}"]`, stage); winPad.classList.add('win'); frog.classList.add('win');
          st.textContent = `Ếch đáp xuống lá: ${fin.names[winner]}`; ctx.sound('ding');
          ctx.later(() => ctx.finish(fin.orig[winner]), 1100);
          return false;
        }
        return true;
      });
    });
  }),
];
