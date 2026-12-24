/* 과일 받기 — 나무에서 과일이 대롱대롱 흔들리다 툭! 바구니를 끌어서 받아요
   - 바구니를 손가락으로 좌우로 끌기 (화면 아무 데나 눌러도 그 자리로 이동)
   - 받으면 바구니가 들썩 + 소리, 받은 과일이 바구니에 소복이 쌓임
   - 놓쳐도 벌 없음 (풀밭에 톡 떨어져 데굴) / 10개마다 축하
   - 10개마다 '이번 판'이 바뀜(ctx.SETS): 보통 → 친구 주문(배고픈 친구가 먹고 싶은 과일을 골라 받기) → 과일 비(와르르)
     주문이 아닌 과일을 받아도 틀림 아님(그대로 +1), 주문 과일이면 친구에게 날아가 냠냠 (예전엔 받기만 되풀이라 지루했음)
   1단계: 천천히 1개씩 / 2단계: 2개 / 3단계: 3개·빠르게 + 가끔 🐛 애벌레가 떨어짐 → '피하기'(받으면 애벌레가 폴짝 나가고 가벼운 틀림, 피하면 👍) */
"use strict";
KP.game({
  id: "fruit",
  icon: "🧺",
  name: "과일 받기",
  cat: "play",
  levels: 3,
  score: "🍎",
  setup(ctx) {
    const U = KP.u,
      A = KP.audio;
    KP.css("fruit", `
      .fr-field{flex:1;min-height:0;position:relative;margin:0 12px 12px;border-radius:24px;overflow:hidden;box-shadow:var(--shadow);touch-action:none;
        background:linear-gradient(180deg,#bfe9ff 0%,#e4f7ff 60%,#f6ffe9 100%)}
      .fr-tree{position:absolute;left:-4%;right:-4%;top:-8%;height:30%;pointer-events:none;z-index:1}
      .fr-leaf{position:absolute;border-radius:50%;background:radial-gradient(circle at 40% 35%,#8fe07a,#46b04a 65%,#2f8f3c);box-shadow:inset -6px -8px 0 rgba(0,0,0,.08)}
      .fr-trunk{position:absolute;top:0;width:clamp(26px,3.4vw,40px);height:34%;background:linear-gradient(90deg,#9b6230,#c78a4f,#8a5426);border-radius:0 0 10px 10px;z-index:0;pointer-events:none}
      .fr-grass{position:absolute;left:-5%;right:-5%;bottom:-20px;height:60px;border-radius:50% 50% 0 0/26px 26px 0 0;background:linear-gradient(#8ddc7a,#55b955);pointer-events:none}
      .fr-f{position:absolute;left:0;top:0;width:var(--s);height:var(--s);font-size:var(--s);line-height:1;pointer-events:none;z-index:2;will-change:transform}
      .fr-f .e{width:100%;height:100%;display:block}
      .fr-f.hang .e{animation:fr-hang .25s ease-in-out infinite alternate;transform-origin:50% 0}
      @keyframes fr-hang{from{transform:rotate(-12deg)}to{transform:rotate(12deg)}}
      .fr-basket{position:absolute;left:0;bottom:8px;width:var(--bw);height:calc(var(--bw)*.62);z-index:3;cursor:grab;will-change:transform}
      .fr-in{position:absolute;inset:0}
      .fr-basket.hintGlow{position:absolute;border-radius:30px}
      .fr-handle{position:absolute;left:14%;right:14%;top:-34%;height:70%;border:clamp(7px,1vw,11px) solid #b5793b;border-bottom:none;border-radius:999px 999px 0 0;box-shadow:inset 0 3px 0 rgba(255,255,255,.25)}
      .fr-back{position:absolute;left:4%;right:4%;top:2%;height:22%;border-radius:50%;background:#7b4a1d}
      .fr-pile{position:absolute;left:8%;right:8%;bottom:66%;height:80%}
      .fr-pile .e{position:absolute;width:var(--ps);height:var(--ps);animation:fr-in .35s cubic-bezier(.2,1.6,.4,1)}
      @keyframes fr-in{from{transform:translateY(-40px) scale(1.3)}}
      .fr-front{position:absolute;left:0;right:0;top:12%;bottom:0;clip-path:polygon(0 0,100% 0,88% 100%,12% 100%);
        background:repeating-linear-gradient(90deg,rgba(0,0,0,.1) 0 3px,transparent 3px 22px),repeating-linear-gradient(0deg,#d79a55 0 10px,#c3833f 10px 20px)}
      .fr-rim{position:absolute;left:-2%;right:-2%;top:6%;height:18%;border-radius:12px;background:linear-gradient(#e2a865,#b7793a);box-shadow:0 3px 0 rgba(0,0,0,.12)}
      .fr-bump{animation:fr-bump .35s}
      .fr-bump2{animation:fr-bump2 .35s}
      @keyframes fr-bump{30%{transform:translateY(8px) scale(1.06,.92)}60%{transform:translateY(-6px) scale(.97,1.04)}}
      @keyframes fr-bump2{30%{transform:translateY(8px) scale(1.06,.92)}60%{transform:translateY(-6px) scale(.97,1.04)}}
      .fr-f.bug .e{animation:fr-wig .3s ease-in-out infinite alternate}
      @keyframes fr-wig{from{transform:rotate(-14deg) scaleX(.92)}to{transform:rotate(14deg) scaleX(1.06)}}
      .fr-out{position:absolute;width:var(--s);height:var(--s);font-size:var(--s);line-height:1;pointer-events:none;z-index:6;animation:fr-out .9s ease-out forwards}
      .fr-out .e{width:100%;height:100%;display:block}
      @keyframes fr-out{40%{transform:translate(calc(var(--dx)*.5),-90px) rotate(-30deg)}100%{transform:translate(var(--dx),40px) rotate(-60deg);opacity:0}}
      /* 배고픈 친구 + 먹고 싶은 과일 말풍선 */
      .fr-pal{position:absolute;left:3%;top:27%;z-index:1;display:none;align-items:center;gap:6px;pointer-events:none;--ps2:clamp(64px,13vmin,120px)}
      .fr-pal.on{display:flex;animation:popBig .4s cubic-bezier(.2,1.6,.4,1)}
      .fr-pal .who{width:var(--ps2);height:var(--ps2);font-size:var(--ps2);line-height:1}
      .fr-pal .who .e,.fr-pal .want .e{width:100%;height:100%;display:block}
      .fr-pal .want{width:calc(var(--ps2)*.86);height:calc(var(--ps2)*.86);font-size:calc(var(--ps2)*.6);line-height:1;padding:calc(var(--ps2)*.12);box-sizing:border-box;background:#fff;border-radius:50% 50% 50% 12%;box-shadow:0 4px 0 rgba(0,0,0,.1)}
      .fr-pal .who.jump{animation:jumpA .5s 2}
      .fr-fly{position:absolute;left:0;top:0;width:var(--s);height:var(--s);font-size:var(--s);line-height:1;pointer-events:none;z-index:6}
      .fr-fly .e{width:100%;height:100%;display:block}
      .fr-plus{position:absolute;font-size:clamp(26px,4vw,40px);color:#fff;-webkit-text-stroke:3px #f07a1a;paint-order:stroke;pointer-events:none;z-index:6;animation:fr-plus .8s ease-out forwards}
      @keyframes fr-plus{to{transform:translateY(-70px);opacity:0}}
    `);
    const field = U.el("div", "fr-field");
    field.dataset.tap = "1";
    // 나무 (잎 덩어리 여러 개 + 줄기)
    let tree = '<div class="fr-tree">';
    for (let i = 0; i < 9; i++) {
      const w = 18 + (i % 3) * 5;
      tree += '<div class="fr-leaf" style="left:' + (i * 11.5 - 4) + "%;top:" + (i % 2 ? 30 : 5) + "%;width:" + w + "%;height:" + (60 + (i % 3) * 14) + '%"></div>';
    }
    tree += "</div>";
    field.innerHTML = '<div class="fr-trunk" style="left:8%"></div><div class="fr-trunk" style="right:8%"></div>' + tree + '<div class="fr-grass"></div>';
    const basket = U.el("div", "fr-basket", '<div class="fr-in"><div class="fr-handle"></div><div class="fr-back"></div><div class="fr-pile"></div><div class="fr-front"></div><div class="fr-rim"></div></div>');
    field.appendChild(basket);
    const pal = U.el("div", "fr-pal", '<div class="who"></div><div class="want"></div>');
    field.appendChild(pal);
    ctx.body.appendChild(field);
    ctx.field = field;
    ctx.basket = basket;
    ctx.pile = U.$(".fr-pile", basket);
    ctx.FRUITS = [["🍎", "사과"], ["🍐", "배"], ["🍊", "귤"], ["🍋", "레몬"], ["🍑", "복숭아"], ["🍒", "체리"], ["🍇", "포도"], ["🍓", "딸기"], ["🍌", "바나나"], ["🥝", "키위"]];
    /* 끊김 줄이기(2026-12-24, 재기: tools/out/round3/playa-perf.js):
       - 과일 그림은 처음 한 번만 만들어 두고 베껴 씀(떨어질 때마다 그림을 새로 읽지 않게)
       - 과일·바구니는 transform 으로만 움직이고, 화면 크기는 바뀔 때만 잼(매 프레임 자리 계산을 다시 하지 않게) */
    const PICS = {};
    ctx.FRUITS.concat([["🐛"]]).forEach(([em]) => (PICS[em] = U.el("div", "", KP.E(em)).firstChild));
    const pic = (em) => PICS[em].cloneNode(true);
    let bumpN = 0;
    const bump = () => {
      // 이름만 다른 같은 움직임을 번갈아 → 크기를 다시 재지 않고도 처음부터 다시 재생
      const b = basket.firstElementChild;
      b.classList.remove("fr-bump", "fr-bump2");
      b.classList.add(bumpN++ % 2 ? "fr-bump2" : "fr-bump");
    };

    /* ---------- 바구니 끌기 ---------- */
    let down = false;
    const toX = (e) => {
      const r = field.getBoundingClientRect();
      ctx.tx = U.clamp(e.clientX - r.left, ctx.bw / 2, r.width - ctx.bw / 2);
    };
    ctx.fast(field, (e) => {
      down = true;
      try {
        field.setPointerCapture(e.pointerId);
      } catch (_) {}
      toX(e);
      A.sfx("pick");
    });
    field.addEventListener("pointermove", (e) => {
      if (down || (e.pointerType === "mouse" && e.buttons)) toX(e);
    });
    const up = () => (down = false);
    field.addEventListener("pointerup", up);
    field.addEventListener("pointercancel", up);

    ctx.size = () => {
      const W = field.clientWidth,
        H = field.clientHeight;
      ctx.W = W;
      ctx.H = H;
      ctx.bw = Math.round(U.clamp(Math.min(W * 0.36, H * 0.32), 130, 220));
      basket.style.setProperty("--bw", ctx.bw + "px");
      // 화면을 돌려 좁아졌을 때 바구니가 화면 밖에 남지 않게
      if (ctx.tx != null && W) ctx.tx = U.clamp(ctx.tx, ctx.bw / 2, W - ctx.bw / 2);
      ctx.fs = Math.round(U.clamp(Math.min(W, H) * 0.12, 56, 92));
      ctx.pile.style.setProperty("--ps", Math.round(ctx.bw * 0.26) + "px");
    };
    addEventListener("resize", () => ctx._active && ctx.size());
    // 말풍선이 두 줄이 되면 놀이판 높이만 바뀜(resize 없음) → 그때도 다시 잼
    if (window.ResizeObserver) new ResizeObserver(() => ctx._active && field.clientWidth && ctx.size()).observe(field);

    // 3단계 애벌레 안내 (새 문장 new-voice/fruit.txt — 녹음 전에는 기기 목소리)
    ctx.BUG_TXT = "애벌레는 피해요!";
    /* ---------- 판마다 다른 놀이 ---------- */
    ctx.SETS = ["basic", "order", "rain"];
    ctx.PALS = [["🐰", "토끼"], ["🐵", "원숭이"], ["🐼", "판다"], ["🐶", "강아지"], ["🐷", "돼지"], ["🐸", "개구리"]];
    ctx.newSet = () => {
      ctx.set = ctx.SETS[ctx.ms % ctx.SETS.length];
      ctx.want = null;
      pal.classList.remove("on");
      if (ctx.set === "order") {
        ctx.want = U.pick(ctx.FRUITS.filter((f) => f !== ctx.lastWant));
        ctx.lastWant = ctx.want;
        const who = U.pick(ctx.PALS.filter((p) => p !== ctx.lastPal));
        ctx.lastPal = who;
        U.$(".who", pal).innerHTML = KP.E(who[0]);
        U.$(".want", pal).innerHTML = KP.E(ctx.want[0]);
        pal.classList.add("on");
        ctx.say(who[1] + "가 배고파요! " + ctx.want[0] + " " + ctx.want[1] + " 주세요!", who[1] + "가 배고파요! " + ctx.want[1] + " 주세요!");
        ctx.pause = 2;
      } else if (ctx.set === "rain") ctx.say("과일이 와르르 떨어져요! 🍎🍌🍇", "과일이 와르르 떨어져요!"); // '쏟' 은 앱 글꼴에 없는 글자라 안 씀
      else if (ctx.ms) ctx.say("바구니를 끌어서 떨어지는 과일을 받아요! 🧺");
    };
    /* 주문한 과일을 받음: 바구니에서 친구에게 날아가 냠냠 */
    ctx.feed = (f) => {
      const fr = field.getBoundingClientRect(),
        w = U.$(".who", pal),
        r = w.getBoundingClientRect();
      const o = U.el("div", "fr-fly");
      o.appendChild(pic(f.em));
      o.style.setProperty("--s", f.s + "px");
      field.appendChild(o);
      const x0 = ctx.bx - f.s / 2,
        y0 = ctx.H - ctx.bw * 0.9,
        x1 = r.left - fr.left + r.width / 2 - f.s / 2,
        y1 = r.top - fr.top + r.height / 2 - f.s / 2;
      if (o.animate)
        o.animate(
          [
            { transform: "translate(" + x0 + "px," + y0 + "px)" },
            { transform: "translate(" + (x0 + x1) / 2 + "px," + (Math.min(y0, y1) - 30) + "px) scale(1.1)" },
            { transform: "translate(" + x1 + "px," + y1 + "px) scale(.4)" },
          ],
          { duration: 600, easing: "ease-in-out", fill: "forwards" }
        );
      ctx.after(600, () => {
        o.remove();
        U.replay(w, "jump");
        A.sfx("sparkle");
        if (KP.pfx) KP.pfx.hearts(field, x1 + f.s / 2, y1 + f.s / 2, 4, ctx);
      });
    };
    ctx.spawn = () => {
      const W = ctx.W,
        H = ctx.H;
      // 3단계: 다섯에 하나쯤 애벌레 (연달아 둘은 안 나오게)
      const bug = ctx.level === 3 && !ctx.lastBug && Math.random() < 0.22;
      ctx.lastBug = bug;
      const [em, name] = bug ? ["🐛", "애벌레"] : ctx.want && Math.random() < 0.45 ? ctx.want : U.pick(ctx.FRUITS);
      const s = ctx.fs;
      const el = U.el("div", "fr-f hang" + (bug ? " bug" : ""));
      el.appendChild(pic(em));
      if (bug) {
        ctx.bugSeen++;
        if (!ctx.bugTold) {
          ctx.bugTold = true;
          ctx.say("🐛 " + ctx.BUG_TXT, ctx.BUG_TXT);
        }
      }
      el.style.setProperty("--s", s + "px");
      // 다른 과일과 너무 가깝지 않은 자리
      let x = U.randf(10, W - s - 10);
      for (let k = 0; k < 8 && ctx.fruits.some((f) => Math.abs(f.x - x) < s * 1.3); k++) x = U.randf(10, W - s - 10);
      const f = { el, em, name, s, x, y: H * 0.1, vy: 0, hang: [0.7, 0.55, 0.45][ctx.level - 1] + (bug ? 0.35 : 0), state: "hang", rot: 0, vr: 0, bug };
      el.style.transform = "translate(" + x + "px," + H * 0.1 + "px)";
      field.insertBefore(el, basket);
      ctx.fruits.push(f);
      A.tone(700, { to: 900, dur: 0.06, vol: 0.05 });
    };

    ctx.addToPile = (em) => {
      const n = ctx.pile.children.length;
      if (n >= 14) ctx.pile.firstElementChild.remove();
      const i = ctx.pileN++;
      const row = Math.floor(Math.min(i, 13) / 4.5);
      const img = pic(em);
      const ps = ctx.bw * 0.26;
      img.style.left = U.clamp(((i * 37) % 80) + U.randf(-6, 6), 0, 78) + "%";
      img.style.bottom = ps * 0.3 + row * ps * 0.36 + "px";
      img.style.rotate = U.rand(50) - 25 + "deg";
      ctx.pile.appendChild(img);
    };

    const NOTES = ["C5", "D5", "E5", "G5", "A5", "C6", "D6", "E6", "G6", "A6"];
    ctx.caught = (f) => {
      f.el.remove();
      if (f.bug) {
        // 애벌레를 받았어요: 바구니에서 폴짝 나감 — 가벼운 틀림(1번은 봐줌), 점수 그대로
        const o = U.el("div", "fr-out", KP.E("🐛"));
        o.style.cssText = "--s:" + f.s + "px;--dx:" + (ctx.bx > ctx.W / 2 ? -1 : 1) * 120 + "px;left:" + (ctx.bx - f.s / 2) + "px;top:" + (ctx.H - ctx.bw * 0.9) + "px";
        field.appendChild(o);
        ctx.after(950, () => o.remove());
        bump();
        A.sfx("boing");
        ctx.miss(null, ctx.BUG_TXT, { soft: true });
        return;
      }
      bump();
      A.note(NOTES[ctx.count % 10], { inst: "marimba", dur: 0.35, vol: 0.28 });
      A.noise({ dur: 0.06, vol: 0.08, lp: 1200 });
      // 받는 순간 일이 몰리지 않게: 쌓이는 과일·점수는 바로 다음 장면들에 (눈으로는 같은 순간)
      ctx.after(20, () => ctx.addToPile(f.em));
      ctx.after(45, () => ctx.score.add());
      const p = U.el("div", "fr-plus", "+1");
      p.style.left = ctx.bx - 16 + "px";
      p.style.top = ctx.H - ctx.bw * 0.9 + "px";
      field.appendChild(p);
      ctx.after(820, () => p.remove());
      const wanted = ctx.want && ctx.want[1] === f.name;
      if (wanted) ctx.feed(f);
      KP.voice.say(f.name + (wanted ? "! 냠냠!" : "!"));
      ctx.count++;
      // 5개마다 바구니에서 하트 뿅
      if (ctx.count % 5 === 0 && KP.pfx) KP.pfx.hearts(field, ctx.bx, ctx.H - ctx.bw * 0.7, 4, ctx);
      if (ctx.count % 10 === 0) {
        ctx.ms++;
        const big = ctx.ms % 3 === 0;
        ctx.pause = 2.5;
        ctx.after(300, async () => {
          // 음성은 자연 음성 조각이 있는 말로 ("십! 바구니가 꽉 찼어요!") — "받았다!" 는 조각이 없어 기기 목소리였음
          // 1·2단계: 받기만 하는 진행형(틀림 없음) → 열쇠 별 없음. 3단계는 애벌레가 2번 이상 나온 판만 별 대상(피하기를 한 판)
          if (!(ctx.level === 3 && ctx.bugSeen >= 2)) ctx.noStar();
          ctx.bugSeen = 0;
          const ok = await ctx.win({ big, msg: big ? "{부름} 과일 부자!" : ctx.count + "개 받았다!", say: big ? "" : ctx.count <= 100 ? KP.u.numSino(ctx.count) + "! 바구니가 꽉 찼어요!" : "바구니가 꽉 찼어요!" });
          if (ok) {
            ctx.newSet();
            ctx.setHint();
            // 바구니 비우기
            ctx.pile.innerHTML = "";
            ctx.pileN = 0;
            A.sfx("slide");
          }
        });
      }
    };

    // 손가락 힌트: 축하(ctx.win)가 힌트를 지우므로 축하가 끝나면 다시 설정 (진행형 놀이)
    ctx.setHint = () => ctx.hint(() => ctx.basket, "바구니를 끌어서 과일 밑으로 가요!");

    ctx.frame = (dt) => {
      const H = ctx.H;
      const lv = ctx.level;
      // 바구니 따라가기
      ctx.bx += (ctx.tx - ctx.bx) * Math.min(1, dt * 14);
      const bt = "translate(" + (ctx.bx - ctx.bw / 2).toFixed(1) + "px,0)";
      if (bt !== ctx.bt) basket.style.transform = ctx.bt = bt;
      const bTop = H - 8 - ctx.bw * 0.62 + ctx.bw * 0.06;
      // 떨어뜨리기
      ctx.pause -= dt;
      ctx.spawnT -= dt;
      const active = ctx.fruits.filter((f) => f.state !== "ground").length;
      // 1단계도 기다림이 짧게: 간격 줄이고 한 번에 2개까지 (예전 1개·1.4초 → 과일 하나에 약 4초)
      if (!KP.celebrating && ctx.pause <= 0 && ctx.spawnT <= 0 && active < (ctx.set === "rain" ? [4, 5, 6] : [2, 2, 3])[lv - 1]) {
        ctx.spawn();
        ctx.spawnT = [0.9, 0.7, 0.55][lv - 1] * U.randf(0.8, 1.3) * (ctx.set === "rain" ? 0.45 : 1);
      }
      const g = H / ([3.4, 2.4, 1.8][lv - 1] ** 2) * 1.3; // 떨어지는 데 걸리는 시간에 맞춘 중력
      for (const f of ctx.fruits) {
        if (f.state === "hang") {
          f.hang -= dt;
          if (f.hang <= 0) {
            f.state = "fall";
            f.el.classList.remove("hang");
            A.sfx("whoosh");
          }
        } else if (f.state === "fall") {
          f.vy = Math.min(f.vy + g * dt, H * 0.9);
          f.y += f.vy * dt;
          f.rot += dt * 90;
          const cx = f.x + f.s / 2;
          if (f.y + f.s * 0.6 >= bTop && f.y + f.s * 0.3 < bTop + ctx.bw * 0.3 && Math.abs(cx - ctx.bx) < ctx.bw / 2 + f.s * 0.2) {
            f.state = "done";
            ctx.caught(f);
            continue;
          }
          if (f.y > H - 30 - f.s) {
            // 풀밭에 톡 — 벌 없음 (애벌레는 잘 피했어요 → 👍 하고 기어감)
            if (f.bug) {
              f.state = "done";
              const o = U.el("div", "fr-plus", KP.E("👍"));
              o.style.left = f.x + "px";
              o.style.top = H - 40 - f.s + "px";
              field.appendChild(o);
              ctx.after(820, () => o.remove());
              A.note("E6", { inst: "bell", dur: 0.25, vol: 0.12 });
              continue;
            }
            f.state = "ground";
            f.y = H - 30 - f.s;
            f.vy = -H * 0.35;
            f.vr = (Math.random() < 0.5 ? -1 : 1) * 260;
            f.t = 0;
            A.note("G3", { inst: "marimba", dur: 0.2, vol: 0.2 });
            if (Math.random() < 0.35) KP.voice.say(U.pick(["괜찮아요!", "아이쿠!", "다음 건 받아 보자!"]));
          }
        } else if (f.state === "ground") {
          f.t += dt;
          f.vy += g * dt;
          f.y = Math.min(H - 30 - f.s, f.y + f.vy * dt);
          f.x += f.vr * 0.25 * dt;
          f.rot += f.vr * dt;
          if (f.t > 0.9) f.el.style.opacity = Math.max(0, 1 - (f.t - 0.9) * 2.5);
          if (f.t > 1.4) f.state = "done";
        }
        // 매달려 있는 동안은 자리가 그대로 → 쓰지 않음
        if (f.state !== "hang") f.el.style.transform = "translate(" + f.x.toFixed(1) + "px," + f.y.toFixed(1) + "px) rotate(" + (f.rot % 360).toFixed(1) + "deg)";
      }
      ctx.fruits = ctx.fruits.filter((f) => {
        if (f.state === "done") {
          f.el.remove();
          return false;
        }
        return true;
      });
    };
  },
  start(ctx) {
    ctx.field.querySelectorAll(".fr-f,.fr-plus,.fr-fly,.fr-out").forEach((e) => e.remove());
    ctx.pile.innerHTML = "";
    ctx.pileN = 0;
    ctx.fruits = [];
    ctx.bugSeen = 0;
    ctx.bugTold = false;
    ctx.lastBug = false;
    ctx.count = 0;
    ctx.ms = 0;
    ctx.pause = 0;
    ctx.spawnT = 1.0;
    ctx.newSet();
    ctx.say("바구니를 끌어서 떨어지는 과일을 받아요! 🧺");
    requestAnimationFrame(() => {
      ctx.size();
      ctx.bx = ctx.tx = ctx.field.clientWidth / 2;
      ctx.loop((dt) => {
        // 안전망: 힌트가 어디서든 지워졌으면(축하 등) 다시 걸기
        if (!ctx._hint && !KP.celebrating) ctx.setHint();
        ctx.frame(dt);
      });
    });
    ctx.setHint();
  },
});
