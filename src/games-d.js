// 12 trò: Đấu trường & loại trực tiếp.
import { $, $$, esc, bar, button, polar, clamp, lerp } from './core.js';
import { runBracket } from './bracket.js';

const g = (id, cat, name, icon, desc, mount) => ({ id, cat, name, icon, desc, mount });
const short = (name) => { const p = name.trim().split(/\s+/); const s = p[p.length - 1] || name; return s.length > 8 ? s.slice(0, 7) + '…' : s; };

export const gamesD = [
  g(37, 'arena', 'Oẳn tù tì sinh tồn', '✊', 'Giải đấu oẳn tù tì: bốn cặp đấu cùng lúc, thắng đi tiếp, thua rời sân, còn lại một nhà vô địch.', (stage, ctx) => runBracket(stage, ctx, 'rps')),
  g(38, 'arena', 'Đấu vật sumo', '🤼', 'Các đô vật sumo tí hon so tài. Ai đẩy đối thủ văng khỏi võ đài sẽ bước tiếp.', (stage, ctx) => runBracket(stage, ctx, 'sumo')),
  g(39, 'arena', 'Luân lưu bóng đá', '⚽', 'Mỗi cặp đấu đá luân lưu 3 lượt. Đội ghi nhiều bàn hơn đi tiếp, chung kết tìm ra người lên bảng.', (stage, ctx) => runBracket(stage, ctx, 'penalty')),
  g(40, 'arena', 'Bài cao thấp', '♠️', 'Mỗi bạn rút một lá bài. Lá cao hơn thắng và đi tiếp — đơn giản, nhanh, đầy may mắn.', (stage, ctx) => runBracket(stage, ctx, 'cards')),
  g(41, 'arena', 'Xúc xắc đối kháng', '🎲', 'Mỗi bạn đổ một viên xúc xắc. Ai ra số lớn hơn sẽ tiến vào vòng trong.', (stage, ctx) => runBracket(stage, ctx, 'dice')),
  g(42, 'arena', 'Tung đồng xu vàng', '🪙', 'Mỗi cặp tung một đồng xu. Mặt ngửa gọi tên người thắng — và cứ thế đến chung kết.', (stage, ctx) => runBracket(stage, ctx, 'coin')),

  g(43, 'arena', 'Vua ngọn đồi', '👑', 'Một bạn giữ ngọn đồi, lần lượt từng thách đấu viên leo lên. Ai trụ vững đến cuối cùng là vua.', (stage, ctx) => {
    const fin = ctx.finalists(5), k = fin.names.length;
    let king = ctx.ri(k);
    const queue = ctx.shuffle(fin.names.map((_, i) => i).filter((i) => i !== king));
    stage.innerHTML = `<div class="g g-center g-hill-game">
      <div class="g-board">
        <div class="hill-scene" data-scene>
          <div class="hill-sun" aria-hidden="true"></div>
          <div class="hill" aria-hidden="true"></div>
          <div class="hill-king" data-king><span>👑</span><b>${esc(fin.names[king])}</b><small>Vua ngọn đồi</small></div>
          <div class="hill-challenger" data-challenger><span>🧗</span><b></b><small>Thách đấu viên</small></div>
          <div class="hill-fallen" data-fallen></div>
        </div>
        <p class="g-status" data-st>${k < ctx.n ? `${k} bạn leo đồi · ` : ''}Bấm bắt đầu để tìm vua ngọn đồi!</p>
      </div>
      ${bar(button('Bắt đầu leo đồi!', 'g-btn-primary', 'data-go') + `<span class="g-tip">Mỗi trận: vua so tài với một thách đấu viên, ai thắng thì ngồi lại trên đồi.</span>`)}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), scene = $('[data-scene]', stage), kingEl = $('[data-king]', stage), chEl = $('[data-challenger]', stage), fallenEl = $('[data-fallen]', stage);
    const fallen = [];
    ctx.on(go, 'click', () => {
      go.disabled = true;
      let step = 0;
      const nextDuel = () => {
        if (step >= queue.length) {
          kingEl.classList.add('win'); st.textContent = `Vua ngọn đồi: ${fin.names[king]}!`; ctx.sound('cheer');
          ctx.later(() => ctx.finish(fin.orig[king]), 1100);
          return;
        }
        const ch = queue[step++];
        chEl.querySelector('b').textContent = fin.names[ch]; chEl.querySelector('span').textContent = '🧗';
        chEl.className = 'hill-challenger climbing';
        scene.classList.add('dueling'); ctx.sound('drum');
        st.textContent = `${fin.names[ch]} đang leo lên thách đấu ${fin.names[king]}…`;
        ctx.later(() => {
          const kingWins = ctx.ri(2) === 0;
          scene.classList.remove('dueling');
          if (kingWins) {
            chEl.className = 'hill-challenger fell'; chEl.querySelector('span').textContent = '💫';
            fallen.push(fin.names[ch]);
            kingEl.classList.remove('bump'); void kingEl.offsetWidth; kingEl.classList.add('bump');
            st.textContent = `${fin.names[king]} trụ vững! ${fin.names[ch]} trượt xuống đồi.`;
          } else {
            const old = king; king = ch;
            chEl.className = 'hill-challenger fell'; chEl.querySelector('span').textContent = '👑';
            fallen.push(fin.names[old]);
            kingEl.querySelector('b').textContent = fin.names[king]; kingEl.classList.remove('bump'); void kingEl.offsetWidth; kingEl.classList.add('bump');
            st.textContent = `${fin.names[king]} soán ngôi vua! ${fin.names[old]} trượt xuống đồi.`;
          }
          fallenEl.innerHTML = fallen.map((n) => `<span>${esc(short(n))}</span>`).join('');
          ctx.sound('hit');
          ctx.later(() => { chEl.classList.remove('climbing', 'fell'); nextDuel(); }, 520);
        }, 1050);
      };
      nextDuel();
    });
  }),

  g(44, 'arena', 'Đấu ngón tay', '👆', 'Hai bạn vào võ đài. Chạm thật nhanh vào phía bạn cổ vũ để đẩy thanh sức mạnh về phía đó — ai bị đẩy hết là người lên bảng.', (stage, ctx) => {
    const fin = ctx.finalists(2), names = fin.names, orig = fin.orig;
    stage.innerHTML = `<div class="g g-center g-tap-game">
      <div class="g-board">
        <p class="g-status" data-st>Chạm liên tục vào một trong hai bạn để đẩy đối thủ ra khỏi võ đài!</p>
        <div class="tap-arena">
          <button type="button" class="tap-fighter left" data-side="0"><span class="tap-ava">🧑‍🎓</span><b>${esc(names[0])}</b><small>CHẠM ĐỂ ĐẨY →</small></button>
          <div class="tap-meter"><span class="tap-track"><i data-marker></i></span><em>VS</em></div>
          <button type="button" class="tap-fighter right" data-side="1"><span class="tap-ava">🧑‍🎓</span><b>${esc(names[1])}</b><small>← CHẠM ĐỂ ĐẨY</small></button>
        </div>
      </div>
      ${bar(button('Để may mắn chọn', 'g-btn-ghost', 'data-auto'))}
    </div>`;
    const st = $('[data-st]', stage), marker = $('[data-marker]', stage), arena = $('.tap-arena', stage), fighters = $$('.tap-fighter', stage), auto = $('[data-auto]', stage);
    let v = 0, done = false;
    const update = () => { marker.style.left = `${50 + v / 2}%`; };
    const win = (i) => {
      if (done) return; done = true; auto.disabled = true; fighters.forEach((f) => { f.disabled = true; });
      const wSide = i < 2 ? i : ctx.ri(2); // i: 0 = bạn bên trái bị đẩy ra, 1 = bạn bên phải bị đẩy ra, 2 = ngẫu nhiên
      const w = wSide;
      v = wSide === 0 ? -100 : 100; update();
      fighters[w].classList.add('win'); fighters[1 - w].classList.add('lose');
      st.textContent = `${names[w]} bị đẩy khỏi võ đài — mời lên bảng!`; ctx.sound('cheer');
      ctx.later(() => ctx.finish(orig[w]), 1000);
    };
    // Chạm bên trái thì đẩy thanh sang phải; ai bị đẩy hết về phía mình thì lên bảng.
    ctx.on(fighters[0], 'click', () => { if (done) return; v = clamp(v + 10, -100, 100); update(); fighters[0].classList.remove('tap'); void fighters[0].offsetWidth; fighters[0].classList.add('tap'); ctx.sound('tick'); if (v >= 100) win(1); });
    ctx.on(fighters[1], 'click', () => { if (done) return; v = clamp(v - 10, -100, 100); update(); fighters[1].classList.remove('tap'); void fighters[1].offsetWidth; fighters[1].classList.add('tap'); ctx.sound('tick'); if (v <= -100) win(0); });
    ctx.on(auto, 'click', () => win(2));
  }),

  g(45, 'arena', 'Sinh tồn trên băng', '🧊', 'Cả nhóm đứng trên tảng băng trôi. Từng bạn trượt chân rơi xuống nước cho đến khi chỉ còn một người trụ lại.', (stage, ctx) => {
    const fin = ctx.finalists(8), k = fin.names.length, order = ctx.shuffle(fin.names.map((_, i) => i)), winner = order[order.length - 1];
    const chips = fin.names.map((name, i) => `<div class="ice-chip" data-i="${i}"><span>🧑‍🎓</span><b>${esc(name)}</b></div>`).join('');
    stage.innerHTML = `<div class="g g-center g-ice-game">
      <div class="g-board">
        <div class="ice-scene"><div class="ice-water" aria-hidden="true"></div><div class="ice-floe" data-floe>${chips}</div></div>
        <p class="g-status" data-st>${k < ctx.n ? `${k} bạn trên tảng băng · ` : ''}Bấm bắt đầu — tảng băng bắt đầu nứt!</p>
      </div>
      ${bar(button('Bắt đầu trượt băng!', 'g-btn-primary', 'data-go'))}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), floe = $('[data-floe]', stage);
    ctx.on(go, 'click', () => {
      go.disabled = true; ctx.sound('ice'); floe.classList.add('cracking'); st.textContent = 'Tảng băng kêu răng rắc…';
      order.forEach((idx, step) => {
        ctx.later(() => {
          const chip = $(`.ice-chip[data-i="${idx}"]`, stage);
          ctx.sound('splash');
          if (step === order.length - 1) {
            chip.classList.add('win'); floe.classList.remove('cracking'); st.textContent = `Người trụ lại cuối cùng: ${fin.names[idx]}!`; ctx.sound('cheer');
            ctx.later(() => ctx.finish(fin.orig[idx]), 1050);
          } else {
            chip.classList.add('falling'); st.textContent = `${fin.names[idx]} trượt chân! Còn ${order.length - 1 - step} bạn trên băng…`;
          }
        }, 600 + step * 680);
      });
    });
  }),

  g(46, 'arena', 'Lọ bi loại dần', '🫙', 'Mỗi viên bi trong lọ mang một cái tên. Lần lượt từng viên được bốc ra, viên cuối cùng còn lại trong lọ là người lên bảng.', (stage, ctx) => {
    const fin = ctx.finalists(8), k = fin.names.length, order = ctx.shuffle(fin.names.map((_, i) => i)), winner = order[order.length - 1];
    const balls = fin.names.map((name, i) => `<div class="jar-ball" data-i="${i}" style="--c:${['#ff6b4a', '#f6be3b', '#2f6fed', '#1f9d74', '#e85b8a', '#7b61d9', '#27a6b8', '#f08a24'][i % 8]}">${esc(short(name))}</div>`).join('');
    stage.innerHTML = `<div class="g g-center g-jar-game">
      <div class="g-board">
        <div class="jar-scene"><div class="jar-lid" aria-hidden="true"></div><div class="jar" data-jar>${balls}</div><span class="jar-taken" data-taken></span></div>
        <p class="g-status" data-st>${k < ctx.n ? `${k} viên bi trong lọ · ` : ''}Bấm bốc bi — viên cuối cùng sẽ là người lên bảng!</p>
      </div>
      ${bar(button('Bốc bi!', 'g-btn-primary', 'data-go'))}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), taken = $('[data-taken]', stage), jar = $('[data-jar]', stage);
    ctx.on(go, 'click', () => {
      go.disabled = true; st.textContent = 'Tay đang với vào lọ…'; ctx.sound('glass');
      order.forEach((idx, step) => {
        ctx.later(() => {
          const ball = $(`.jar-ball[data-i="${idx}"]`, stage);
          if (step === order.length - 1) {
            ball.classList.add('win'); jar.classList.add('won'); st.textContent = `Viên bi cuối cùng: ${fin.names[idx]}!`; ctx.sound('ding');
            ctx.later(() => ctx.finish(fin.orig[idx]), 1100);
          } else {
            ctx.sound('pop');
            taken.textContent = fin.names[idx]; taken.classList.remove('show'); void taken.offsetWidth; taken.classList.add('show');
            ball.classList.add('removed'); st.textContent = `Bốc ra: ${fin.names[idx]} — trong lọ còn ${order.length - 1 - step} viên.`;
          }
        }, 600 + step * 640);
      });
    });
  }),

  g(47, 'arena', 'Ghế âm nhạc', '🪑', 'Nhạc vang lên, các bạn đi quanh hàng ghế. Khi nhạc dừng, ai không kịp ngồi sẽ rời cuộc chơi. Còn một ghế — một người!', (stage, ctx) => {
    const fin = ctx.finalists(6), k = fin.names.length, order = ctx.shuffle(fin.names.map((_, i) => i)), winner = order[order.length - 1];
    const chairs = fin.names.map((name, i) => { const [x, y] = polar(i, k, 36, 34, 50, 48); return `<div class="mchair" data-i="${i}" style="left:${x}%;top:${y}%"><span class="mchair-ico">🪑</span><b>${esc(short(name))}</b></div>`; }).join('');
    stage.innerHTML = `<div class="g g-center g-chairs-game">
      <div class="g-board">
        <div class="chairs-ring" data-ring>${chairs}<span class="chairs-center" data-center>🎵<small>NHẠC NỔI LÊN</small></span></div>
        <p class="g-status" data-st>${k < ctx.n ? `${k} bạn, ${k} chiếc ghế · ` : ''}Bấm bật nhạc — chơi đến khi còn một ghế!</p>
      </div>
      ${bar(button('Bật nhạc!', 'g-btn-primary', 'data-go'))}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), ring = $('[data-ring]', stage), center = $('[data-center]', stage);
    ctx.on(go, 'click', () => {
      go.disabled = true; ring.classList.add('playing'); ctx.sound('music');
      const alive = fin.names.map((_, i) => i);
      let lightId = 0;
      const round = (r) => {
        if (r >= order.length - 1) return;
        const target = order[r];
        center.innerHTML = `🎵<small>NHẠC ĐANG CHƠI</small>`;
        ctx.sound('music');
        let cur = -1;
        lightId = ctx.every(() => {
          const pick = alive[ctx.ri(alive.length)];
          if (pick !== cur) { $$('.mchair.hot', stage).forEach((c) => c.classList.remove('hot')); cur = pick; $(`.mchair[data-i="${pick}"]`, stage)?.classList.add('hot'); }
        }, 90);
        ctx.sound('tick');
        ctx.later(() => {
          clearInterval(lightId);
          $$('.mchair.hot', stage).forEach((c) => c.classList.remove('hot'));
          $(`.mchair[data-i="${target}"]`, stage)?.classList.add('hot');
          center.innerHTML = `🔇<small>NHẠC DỪNG!</small>`; ctx.sound('bell');
          st.textContent = `Nhạc dừng! ${fin.names[target]} chưa kịp ngồi…`;
          ctx.later(() => {
            const chair = $(`.mchair[data-i="${target}"]`, stage);
            chair.classList.remove('hot'); chair.classList.add('out');
            const pos = alive.indexOf(target); if (pos >= 0) alive.splice(pos, 1);
            st.textContent = `Còn ${alive.length} bạn và ${alive.length} chiếc ghế…`;
            ctx.later(() => round(r + 1), 520);
          }, 480);
        }, 850);
      };
      ctx.later(() => {
        if (k <= 2) {
          // với 2 bạn: một vòng là đủ
          round(0);
          return;
        }
        round(0);
      }, 650);
      // kết thúc khi chỉ còn 1
      const check = () => {
        const outs = $$('.mchair.out', stage).length;
        if (outs >= order.length - 1) {
          const winEl = $(`.mchair[data-i="${winner}"]`, stage);
          if (winEl && !winEl.classList.contains('win')) {
            winEl.classList.add('win'); ring.classList.remove('playing'); center.innerHTML = `🏆<small>NGƯỜI THẮNG</small>`;
            st.textContent = `Chiếc ghế cuối cùng thuộc về: ${fin.names[winner]}!`; ctx.sound('cheer');
            ctx.later(() => ctx.finish(fin.orig[winner]), 1100);
            return;
          }
        }
        ctx.later(check, 220);
      };
      ctx.later(check, 800);
    });
  }),

  g(48, 'arena', 'Đèn sân khấu thu nhỏ', '🔦', 'Sân khấu tối dần, đèn rọi lần lượt tắt từng cái tên. Cái tên cuối cùng còn sáng là người được gọi lên bảng.', (stage, ctx) => {
    const fin = ctx.finalists(10), k = fin.names.length, cols = k <= 5 ? k : Math.ceil(k / 2), order = ctx.shuffle(fin.names.map((_, i) => i)), winner = order[order.length - 1];
    const tiles = fin.names.map((name, i) => `<div class="spot-tile" data-i="${i}">${esc(name)}</div>`).join('');
    stage.innerHTML = `<div class="g g-center g-spot-game">
      <div class="g-board" data-board>
        <div class="spot-stage"><div class="spot-grid" style="grid-template-columns:repeat(${cols},minmax(0,1fr))">${tiles}</div><span class="spot-light" data-light></span></div>
        <p class="g-status" data-st>${k < ctx.n ? `${k} bạn trên sân khấu · ` : ''}Bấm bật đèn — đèn sẽ lần lượt rời từng người!</p>
      </div>
      ${bar(button('Bật đèn sân khấu!', 'g-btn-primary', 'data-go'))}
    </div>`;
    const go = $('[data-go]', stage), st = $('[data-st]', stage), board = $('[data-board]', stage), light = $('[data-light]', stage);
    ctx.on(go, 'click', () => {
      go.disabled = true; board.classList.add('showtime'); ctx.sound('whoosh');
      const moveLight = (idx) => {
        const tile = $(`.spot-tile[data-i="${idx}"]`, stage), br = board.getBoundingClientRect(), tr = tile.getBoundingClientRect();
        light.style.left = `${tr.left - br.left + tr.width / 2}px`; light.style.top = `${tr.top - br.top + tr.height / 2}px`;
      };
      const first = order[0]; moveLight(first); st.textContent = 'Đèn sân khấu đang di chuyển…';
      order.forEach((idx, step) => {
        ctx.later(() => {
          moveLight(idx);
          ctx.later(() => {
            const tile = $(`.spot-tile[data-i="${idx}"]`, stage);
            if (step === order.length - 1) {
              tile.classList.add('win'); light.classList.add('win'); board.classList.add('finale');
              st.textContent = `Cái tên còn sáng: ${fin.names[idx]}!`; ctx.sound('cheer');
              ctx.later(() => ctx.finish(fin.orig[idx]), 1200);
            } else {
              tile.classList.add('off'); ctx.sound('light'); st.textContent = `Đèn rời khỏi ${fin.names[idx]}… còn ${order.length - 1 - step} bạn.`;
            }
          }, 380);
        }, 420 + step * 640);
      });
    });
  }),
];
