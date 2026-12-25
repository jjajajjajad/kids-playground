/* 같은 색 풍선 — 말해 준 색깔 풍선만 팡! (점토 풍선 한 장을 색마다 한 번 물들여 씀: _toy.js)
   - 다른 색을 누르면 풍선이 통통 튕기며 "이건 ○○색이에요" (벌 없음)
   - 5개 터뜨리면 그 색 풍선 다섯 개를 쥔 곰돌이가 둥실 떠오름 → 축하 후 색깔 바꾸기
   - 색깔 문제라 배경은 옅게, 다른 소품 없음(곰돌이는 고르는 색에 없는 갈색)
   1단계: 2가지 색, 느리게 / 2단계: 3가지 색 / 3단계: 5가지 색, 빠르게 */
"use strict";
KP.game({
  id: "colorpop",
  icon: "🎯",
  name: "같은 색 풍선",
  cat: "play",
  levels: 3,
  score: "⭐",
  setup(ctx) {
    const U = KP.u,
      A = KP.audio;
    KP.css("colorpop", `
      .cp-field{flex:1;min-height:0;position:relative;margin:0 12px 12px;border-radius:24px;overflow:hidden;touch-action:none;
        background:#a3cdec url(assets/balloon/bg-color.webp) 50% 100%/cover no-repeat;box-shadow:var(--shadow)}
      .cp-bear{--fs:clamp(104px,30vmin,230px);right:4%;bottom:4%;z-index:3}
      .cp-bear.away{visibility:hidden}
      .cp-bear.land .ty-in{animation:cp-land .7s cubic-bezier(.3,.7,.4,1)}
      @keyframes cp-land{0%{transform:translateY(-130%)}50%{transform:none}62%{transform:scale(1.14,.82)}80%{transform:translateY(-6%) scale(.97,1.04)}}
      .cp-lift{position:absolute;z-index:5;pointer-events:none;width:var(--fs);height:var(--fs)}
      .cp-lift>div{position:absolute;inset:0;transform-origin:50% -40%;animation:cp-rock .7s ease-in-out infinite alternate}
      @keyframes cp-rock{from{transform:rotate(-7deg)}to{transform:rotate(7deg)}}
      .cp-lift .bear{position:absolute;left:0;bottom:0;width:100%}
      .cp-lift .ty-ball{left:29%;top:-66%;width:42%;transform-origin:50% 100%}
      .cp-lift svg{position:absolute;left:0;top:-14%;width:100%;height:46%;overflow:visible}
      .cp-sign{position:absolute;left:50%;top:10px;transform:translateX(-50%);z-index:6;display:flex;align-items:center;gap:12px;background:linear-gradient(#fffaf0,#fbeccd);border-radius:24px;
        padding:7px 20px 9px 14px;box-shadow:0 6px 0 #d9b98a,0 10px 12px rgba(60,35,15,.2);pointer-events:none}
      .cp-sign>*{flex-shrink:0;white-space:nowrap}
      .cp-mini{position:relative;width:clamp(34px,4.6vw,46px);aspect-ratio:1/1.5}
      .cp-name{font-size:clamp(22px,3.4vw,32px);color:var(--ink)}
      .cp-dots{display:flex;gap:10px}
      .cp-dot{width:clamp(14px,2vw,20px);height:clamp(14px,2vw,20px);border-radius:50%;background:#e3d3b4;transition:transform .2s}
      .cp-dot.on{background:var(--c);transform:scale(1.25);box-shadow:inset 2px 2px 0 rgba(255,255,255,.45),inset -2px -2px 0 rgba(0,0,0,.14)}
      .cp-b{position:absolute;left:0;top:0;width:var(--w);height:calc(var(--w)*1.2);cursor:pointer;z-index:2;will-change:translate,rotate}
      .cp-b.hintGlow{position:absolute;border-radius:50%}
      .cp-body{position:absolute;inset:0;transform-origin:50% 100%}
      .cp-boing .cp-body{animation:cp-boing .55s}
      @keyframes cp-boing{20%{transform:scale(1.18,.78)}45%{transform:scale(.86,1.16)}65%{transform:scale(1.06,.94)}}
      .cp-tag{position:absolute;left:50%;bottom:105%;transform:translateX(-50%);white-space:nowrap;background:#fff7e3;color:var(--ink);border:3px solid var(--c);font-size:clamp(18px,2.6vw,24px);
        padding:3px 12px;border-radius:999px;box-shadow:0 3px 0 rgba(0,0,0,.1);pointer-events:none;animation:cp-tag 1.4s forwards}
      @keyframes cp-tag{0%{opacity:0;transform:translate(-50%,10px) scale(.6)}15%{opacity:1;transform:translate(-50%,0) scale(1.1)}25%{transform:translate(-50%,0) scale(1)}80%{opacity:1}100%{opacity:0}}
      .cp-shard{position:absolute;width:var(--s);height:calc(var(--s)*.8);border-radius:58% 42% 50% 50%/55% 60% 40% 45%;background:linear-gradient(150deg,var(--l),var(--c) 38%,var(--d));pointer-events:none;z-index:4;
        animation:cp-shard .75s cubic-bezier(.2,.7,.4,1) forwards}
      @keyframes cp-shard{70%{opacity:1}100%{transform:translate(var(--dx),var(--dy)) rotate(var(--rt)) scale(.6);opacity:0}}
      .cp-pang{position:absolute;font-size:clamp(28px,4.4vw,46px);color:#fff;-webkit-text-stroke:2px var(--d);paint-order:stroke;text-shadow:0 3px 0 var(--d);pointer-events:none;z-index:5;
        animation:cp-pang .7s cubic-bezier(.2,1.6,.4,1) forwards}
      @keyframes cp-pang{0%{transform:translate(-50%,-50%) scale(.3)}40%{transform:translate(-50%,-80%) scale(1.15)}100%{transform:translate(-50%,-120%) scale(1);opacity:0}}
    `);
    // [이름(꾸밈), 이름(색), 색, 밝은색, 어두운색]
    ctx.COLORS = [
      ["빨간", "빨간색", "#f5363f", "#ffaaa6", "#b8182a"],
      ["노란", "노란색", "#ffd21f", "#fff3b0", "#c99a00"],
      ["초록", "초록색", "#33c76a", "#b9f5cd", "#178a40"],
      ["파란", "파란색", "#2f8cff", "#bfe0ff", "#1559c4"],
      ["보라", "보라색", "#9a5cff", "#ddd0ff", "#6230cf"],
      ["분홍", "분홍색", "#ff70b8", "#ffd0e7", "#d0377f"],
      ["주황", "주황색", "#ff8a1f", "#ffd6a3", "#c45e00"],
    ];
    ctx.COLORS.forEach((c) => KP.toy.tint(c.slice(2)).catch(() => {})); // 색마다 한 번 미리 물들여 둠
    const field = U.el("div", "cp-field");
    const bear = KP.toy.friend("bear", "cp-bear");
    field.appendChild(bear);
    ctx.bear = bear;
    const sign = U.el("div", "cp-sign", '<div class="cp-mini"></div><div class="cp-name"></div><div class="cp-dots"></div>');
    field.appendChild(sign);
    ctx.body.appendChild(field);
    // 하늘·곰돌이를 눌러도 반응 (풍선은 스스로 반응 — 누름이 여기까지 안 옴)
    KP.toy.poke(ctx, field, { friends: () => [bear] });
    ctx.field = field;
    ctx.sign = sign;
    const dots = U.$(".cp-dots", sign);
    for (let i = 0; i < 5; i++) dots.appendChild(U.el("i", "cp-dot"));

    const PENTA = ["C6", "A5", "G5", "E5", "D5", "C5", "A4", "G4"];
    let lastTalk = 0;

    ctx.setTarget = (c) => {
      ctx.target = c;
      sign.style.cssText = "--c:" + c[2] + ";--l:" + c[3] + ";--d:" + c[4];
      U.$(".cp-mini", sign).replaceChildren(KP.toy.ball(c.slice(2)));
      U.$(".cp-name", sign).textContent = c[0] + " 풍선";
      U.$$(".cp-dot", sign).forEach((d) => d.classList.remove("on"));
      U.replay(sign, "pop");
    };

    ctx.make = (c) => {
      const W = field.clientWidth,
        H = field.clientHeight;
      const lv = ctx.level;
      const w = Math.round(U.clamp(Math.min(W, H) * 0.2, 80, 136) * U.randf(0.92, 1.12));
      const el = U.el("div", "cp-b");
      el.dataset.tap = "1";
      el.style.cssText = "--w:" + w + "px;--c:" + c[2] + ";--l:" + c[3] + ";--d:" + c[4];
      el.innerHTML = '<div class="cp-body"></div>';
      el.firstChild.appendChild(KP.toy.ball(c.slice(2)));
      const speed = [45, 62, 85][lv - 1] * U.randf(0.85, 1.2) * (H / 650 + 0.4);
      // 겹치지 않게 x 자리 고르기
      let x0 = U.randf(w * 0.6, W - w * 0.6);
      for (let k = 0; k < 6; k++) {
        if (ctx.balloons.every((o) => o.dead || o.y < H - o.h * 1.6 || Math.abs(o.x0 - x0) > w)) break;
        x0 = U.randf(w * 0.6, W - w * 0.6);
      }
      const b = { el, w, h: w * 1.2, c, x0, y: H + 10, speed, ph: Math.random() * 6.28, amp: U.randf(8, 20), fq: U.randf(0.6, 1.2), x: x0, dead: false, push: 0 };
      ctx.fast(el, (e) => {
        e.stopPropagation();
        ctx.touch(b);
      });
      field.appendChild(el);
      ctx.balloons.push(b);
      return b;
    };

    ctx.burst = (b, cx, cy) => {
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * 6.28 + Math.random() * 0.4,
          d = b.w * U.randf(0.6, 1.1);
        const s = U.el("div", "cp-shard");
        s.style.cssText = "left:" + cx + "px;top:" + cy + "px;--s:" + Math.round(b.w * U.randf(0.12, 0.2)) + "px;--c:" + b.c[2] + ";--l:" + b.c[3] + ";--d:" + b.c[4] +
          ";--dx:" + Math.cos(a) * d + "px;--dy:" + (Math.sin(a) * d + 30) + "px;--rt:" + U.rand(540) + "deg";
        field.appendChild(s);
        ctx.after(750, () => s.remove());
      }
      const t = U.el("div", "cp-pang", "팡!");
      t.style.cssText = "left:" + cx + "px;top:" + cy + "px;--d:" + b.c[4];
      field.appendChild(t);
      ctx.after(800, () => t.remove());
    };

    /* 다섯 개를 다 모음: 곰돌이가 그 색 풍선 다섯 개를 쥐고 둥실~ */
    ctx.lift = (c) => {
      const el = U.el("div", "cp-lift", '<div><svg viewBox="0 0 100 46"><path d="M14 0Q30 24 50 42M32 0Q40 24 50 42M50 0V42M68 0Q60 24 50 42M86 0Q70 24 50 42" fill="none" stroke="#f3e3c4" stroke-width="1.6" stroke-linecap="round"/></svg></div>');
      const s = bear.offsetWidth;
      el.style.cssText = "--fs:" + s + "px;left:" + bear.offsetLeft + "px;top:" + bear.offsetTop + "px";
      [-34, 34, -17, 17, 0].forEach((a) => {
        const im = KP.toy.ball(c.slice(2));
        im.style.transform = "translateX(" + a * 1.5 + "%) translateY(" + Math.abs(a) * 0.35 + "%) rotate(" + a * 0.5 + "deg)";
        el.firstChild.appendChild(im);
      });
      const im = U.el("img", "bear");
      im.alt = "";
      im.src = "assets/blocks/f-bear-cheer.webp";
      el.firstChild.appendChild(im);
      field.appendChild(el);
      bear.classList.add("away");
      const up = bear.offsetTop + s * 1.3;
      if (el.animate)
        el.animate([{ transform: "scale(1.06,.9)" }, { transform: "translateY(" + -s * 0.2 + "px)", offset: 0.22, easing: "ease-in" }, { transform: "translate(" + -s * 0.5 + "px," + -up + "px)" }], { duration: 2300, easing: "ease-out", fill: "forwards" });
      A.tone(320, { to: 980, dur: 0.9, vol: 0.14 });
      ctx.after(2400, () => el.remove());
    };
    ctx.unlift = () => {
      if (!bear.classList.contains("away")) return;
      bear.classList.remove("away");
      U.replay(bear, "land");
      ctx.after(350, () => A.sfx("boing"));
    };

    ctx.touch = async (b) => {
      if (b.dead || ctx.busy) return;
      if (b.c === ctx.target) {
        b.dead = true;
        b.el.remove();
        const k = U.clamp((b.w - 70) / 80, 0, 1);
        A.tone(1400 - k * 700, { to: 420, dur: 0.12, vol: 0.3 });
        A.noise({ dur: 0.08, vol: 0.18, hp: 2200 });
        A.note(PENTA[ctx.got % PENTA.length], { inst: "marimba", dur: 0.35, vol: 0.18, when: 0.03 });
        ctx.burst(b, b.x, b.y + b.h / 2);
        ctx.got++;
        const d = U.$$(".cp-dot", ctx.sign)[ctx.got - 1];
        if (d) d.classList.add("on");
        KP.voice.say(U.NAT[ctx.got] + "!");
        ctx.score.add();
        if (ctx.got >= 5) {
          ctx.busy = true;
          ctx.round++;
          const big = ctx.round % 4 === 0;
          ctx.after(150, () => ctx.lift(ctx.target));
          await ctx.wait(1250); // 둥실 떠오르는 모습을 보고 나서 축하
          const ok = await ctx.win({ big, msg: big ? "{부름} 색깔 박사!" : ctx.target[0] + " 풍선 다섯 개!", say: big ? "" : U.pick(["", "", "우와! ", "멋져요! "]) + ctx.target[0] + " 풍선 다섯 개!" }); // 칭찬 돌려 쓰기: 말에만 앞말을 붙임(녹음된 문장, 화면 글자는 폰에서 두 줄이 되어 그대로)
          if (ok) this.nextColor(ctx);
        } else {
          bear.cheer(ctx, 700);
          this.hint(ctx);
        }
      } else {
        // 다른 색 — 통통 튕기기
        U.replay(b.el, "cp-boing");
        b.push = 260;
        // 가벼운 틀림(soft): 단계엔 안 들어가고, 한 판(5개)에 2번 이상이면 열쇠 별 없음 — 아무 색이나 마구 눌러도 별이 나오던 것 막기
        ctx.miss(null, null, { soft: true });
        const tag = U.el("div", "cp-tag", b.c[1]);
        b.el.appendChild(tag);
        ctx.after(1400, () => tag.remove());
        const now = Date.now();
        if (now - lastTalk > 1800) {
          lastTalk = now;
          KP.voice.say("이건 " + b.c[1] + "이에요. " + ctx.target[0] + " 풍선을 찾아요!");
        }
      }
    };

    ctx.frame = (dt, now) => {
      const t = now / 1000;
      const W = field.clientWidth,
        H = field.clientHeight;
      // 화면을 돌리면 풍선 자리를 새 폭에 맞게 (예전엔 모두 오른쪽 끝에 겹쳐 몰림)
      if (ctx.fw && ctx.fw !== W) ctx.balloons.forEach((b) => (b.x0 *= W / ctx.fw));
      ctx.fw = W;
      const lv = ctx.level;
      const maxN = [5, 7, 8][lv - 1];
      const alive = ctx.balloons.filter((b) => !b.dead);
      ctx.spawnT -= dt;
      if (ctx.spawnT <= 0 && alive.length < maxN) {
        ctx.spawnT = [1.2, 0.95, 0.75][lv - 1] * U.randf(0.7, 1.3);
        const visibleTargets = alive.filter((b) => b.c === ctx.target && b.y > 30).length;
        const useTarget = visibleTargets === 0 || Math.random() < [0.42, 0.48, 0.55][lv - 1]; // 3단계는 풍선이 빨라 목표색을 조금 더 자주
        ctx.make(useTarget ? ctx.target : U.pick(ctx.pool.filter((c) => c !== ctx.target)));
      }
      for (const b of alive) {
        b.push *= Math.pow(0.04, dt);
        b.y -= (b.speed + b.push) * dt;
        b.x = U.clamp(b.x0 + Math.sin(t * b.fq + b.ph) * b.amp, b.w / 2, W - b.w / 2);
        b.el.style.translate = b.x - b.w / 2 + "px " + b.y + "px"; // left/top 대신 (다시 칠하지 않고 옮기기만)
        b.el.style.rotate = Math.sin(t * b.fq * 1.3 + b.ph) * 6 + "deg";
        if (b.y < -b.h * 2.2) {
          b.dead = true;
          b.el.remove();
        }
      }
      ctx.balloons = ctx.balloons.filter((b) => !b.dead);
    };
  },
  start(ctx) {
    ctx.field.querySelectorAll(".cp-b,.cp-shard,.cp-pang,.cp-lift").forEach((e) => e.remove());
    ctx.balloons = [];
    ctx.fw = 0;
    ctx.round = 0;
    ctx.bear.calm();
    ctx.bear.classList.remove("away", "land");
    ctx.prev = null;
    this.nextColor(ctx);
    requestAnimationFrame(() => {
      const H = ctx.field.clientHeight;
      [0.4, 0.7].forEach((p, i) => {
        const b = ctx.make(i === 0 ? ctx.target : U2(ctx));
        b.y = H * p;
        b.x0 = KP.toy.beside(ctx.bear, b.x0, b.w, ctx.field.clientWidth);
      });
      ctx.loop((dt, now) => ctx.frame(dt, now));
    });
    function U2(ctx) {
      return KP.u.pick(ctx.pool.filter((c) => c !== ctx.target));
    }
  },
  nextColor(ctx) {
    const U = KP.u;
    const lv = ctx.level;
    const n = [2, 3, 5][lv - 1];
    const choices = ctx.COLORS.filter((c) => c !== ctx.prev);
    const target = U.pick(choices);
    ctx.prev = target;
    ctx.pool = [target, ...U.sample(ctx.COLORS.filter((c) => c !== target), n - 1)];
    ctx.got = 0;
    ctx.busy = false;
    ctx.setTarget(target);
    ctx.unlift();
    ctx.spawnT = 0.3;
    ctx.say(target[0] + " 풍선만 콕! 터뜨려요!");
    this.hint(ctx);
  },
  hint(ctx) {
    ctx.hint(() => {
      const H = ctx.field.clientHeight;
      const t = ctx.balloons.filter((b) => !b.dead && b.c === ctx.target && b.y > 40 && b.y < H - b.h).sort((a, b) => b.y - a.y);
      return t[0] && t[0].el;
    }, ctx.target[0] + " 풍선을 찾아서 콕 눌러요!", { answer: true }); // 정답 풍선을 가리킴 → 가리킨 판은 열쇠 별 없음
  },
});
