/* 가위바위보 — 곰돌이와 대결! 내 손을 고르면 "가위! 바위! 보!" 박자에 맞춰 손을 흔들다 짠! (2026-12-25 점토 무대로 화면을 다시 만듦)
   - 이긴 손이 진 손을 직접 이겨 보임: 바위는 쿵 찧고, 가위는 싹둑, 보는 덮음 (글·말 없이도 규칙이 보이게)
   - 곰돌이 표정은 assets/icecream/bear-*, 손은 assets/rps(bear·kid × rock·scissors·paper), 응원 친구는 assets/clay/pose
   - 첫 승리와 세 번에 한 번은 곰돌이가 벌러덩 넘어졌다 빼꼼 (콕 누르면 건너뜀)
   - 누가 이겼는지 이유도 말해 줌 ("바위가 가위를 이겨요!")
   - 비기거나 져도 즐겁게!
   1단계: 진짜 가위바위보(운) — 아이가 더 자주 이기게, 2번 이길 때마다 축하(운이라 열쇠 별 없음)
   2단계: '곰돌이를 이겨라' — 곰돌이가 먼저 손을 보여 주면 이기는 손을 골라요(정답 있음 → 틀리면 miss, 이유 문장으로 알려 줌)
     손 단추 귀퉁이에 '이 손이 이기는 손'이 어질어질 넘어져 있음 → 규칙을 몰라도 그림을 보고 고를 수 있음 (3단계는 한 번 틀린 뒤에만 보임)
   3단계: 같은 문제인데 곰돌이 손을 잠깐(2초)만 보여 주고 식탁 뒤로 숨김(❓) — 기억해서 이기는 손 고르기 */
"use strict";
KP.game({
  id: "rps",
  icon: "✋",
  name: "가위바위보",
  cat: "play",
  levels: 3,
  score: "🏆",
  art: "clay",
  setup(ctx) {
    const U = KP.u;
    KP.css("rps", `
      .rp{flex:1;min-height:0;position:relative;overflow:hidden;border-radius:inherit;background:#9ed0ea;color:#5b3a24;user-select:none;-webkit-user-select:none;touch-action:manipulation}
      .rp img{display:block;pointer-events:none;-webkit-user-drag:none}
      .rp-bg{position:absolute;left:0;right:0;top:0;background:url(assets/zoo-bg/bg-A-zoo.jpg) 50% 24%/cover}
      .rp-bg::after{content:"";position:absolute;inset:0;background:linear-gradient(rgba(255,246,220,.2),rgba(255,240,205,.34))}
      .rp-disc{position:absolute;background:url(assets/roulette/burst.webp) 50%/contain no-repeat}
      .rp-disc.go{animation:rpTurn 2.6s ease-out}
      @keyframes rpTurn{to{transform:rotate(200deg)}}
      .rp-top{position:absolute;left:0;right:0;bottom:0;background:url(assets/play-clay/table/wood-more.webp) 50% 0/cover;box-shadow:inset 0 5px 0 rgba(255,236,210,.75),0 -5px 9px rgba(60,35,15,.25)}
      .rp-sh{position:absolute;pointer-events:none;background:radial-gradient(closest-side,rgba(66,32,12,.46),rgba(66,32,12,.2) 60%,transparent)}
      .rp-bear{position:absolute;pointer-events:none;-webkit-clip-path:inset(-80% -60% 0);clip-path:inset(-80% -60% 0)}
      .rp-bear.np{-webkit-clip-path:inset(-80% -60% 5%);clip-path:inset(-80% -60% 5%)}
      .rp-lean,.rp-body,.rp-body img,.rp-body svg{position:absolute;inset:0;width:100%;height:100%;transform-origin:50% 100%}
      .rp-body{animation:rpBreath 3.4s ease-in-out infinite}
      @keyframes rpBreath{50%{transform:scale(.993,1.018)}}
      .rp-body.laugh{animation:rpLaugh .34s ease-in-out infinite}
      @keyframes rpLaugh{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(3deg) scale(1.02,.97)}}
      .rp-body img,.rp-body svg{opacity:0}
      .rp-body img.on,.rp-body.blink svg{opacity:1}
      .rp-fan{position:absolute;pointer-events:none}
      .rp-fan img{position:absolute;inset:0;width:100%;height:100%;opacity:0}
      .rp-fan img.on{opacity:1}
      .rp-fan.yay{animation:rpYay .42s ease-in-out infinite}
      @keyframes rpYay{50%{transform:translateY(-12%) scale(.98,1.03)}}
      .rp-hand{position:absolute;pointer-events:none;transform-origin:50% 100%}
      .rp-hand.bear{z-index:3}.rp-hand.mine{z-index:4}.rp-hand.front{z-index:6}
      .rp-hand img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:50% 100%}
      .rp-hand.none{opacity:0}
      .rp-spot{position:absolute;pointer-events:none;border-radius:50%;background:rgba(255,247,227,.5);box-shadow:inset 0 3px 5px rgba(90,45,15,.3),0 0 0 4px rgba(255,247,227,.75)}
      .rp-spot.wait{animation:rpSpot 1.6s ease-in-out infinite}
      @keyframes rpSpot{50%{opacity:.45}}
      .rp-q{position:absolute;z-index:5;pointer-events:none;border-radius:50%;background:radial-gradient(circle at 36% 28%,#fff 0,#fffaf0 45%,#f4e6cb 100%);box-shadow:0 5px 0 #e3cda6,0 9px 9px rgba(60,35,15,.25);display:flex;align-items:center;justify-content:center;color:#a86a3a;line-height:1;transform:scale(0);transition:transform .28s cubic-bezier(.3,1.5,.5,1)}
      .rp-q.on{transform:none}
      .rp-plate{position:absolute;z-index:2;transform:translateX(-50%);display:flex;align-items:center;gap:.45em;background:#fff7e3;border-radius:16px;padding:.12em .3em .1em .7em;line-height:1.3;white-space:nowrap;pointer-events:none;box-shadow:0 4px 0 #dcbd8d,0 7px 7px rgba(60,35,15,.22),inset 0 2px 0 #fff}
      .rp-pts{min-width:1.5em;text-align:center;border-radius:12px;background:#c25a2c;color:#fff;padding:0 .3em}
      .rp-plate.me .rp-pts{background:#2f78b7}
      .rp-word{position:absolute;z-index:7;pointer-events:none;left:0;right:0;text-align:center;line-height:1.1;color:#fff;-webkit-text-stroke:.17em #b8442a;paint-order:stroke;text-shadow:0 .09em 0 #8a2f1b;white-space:nowrap}
      .rp-word.show{animation:popBig .35s cubic-bezier(.2,1.6,.4,1)}
      .rp-res{position:absolute;z-index:7;pointer-events:none;left:50%;transform:translateX(-50%);background:#fff7e3;border-radius:16px;padding:.2em .8em .15em;line-height:1.3;box-shadow:0 4px 0 #dcbd8d,0 7px 7px rgba(60,35,15,.22);white-space:nowrap}
      .rp-res:empty{display:none}
      .rp-b{position:absolute;border-radius:20%;z-index:5;padding:0;border:0;background:none;color:#5b3a24;line-height:1;-webkit-tap-highlight-color:transparent;transition:transform .09s,opacity .2s}
      .rp-b .pad{position:absolute;left:0;right:0;bottom:0;top:0;background:url(assets/play-clay/table/card.webp) 0 0/100% 100%}
      .rp-b > .rp-sh{left:3%;right:-7%;bottom:-7%;height:24%}
      .rp-b .hd{position:absolute;left:12%;right:12%;top:7%;bottom:30%}
      .rp-b .hd img{width:100%;height:100%;object-fit:contain;object-position:50% 50%}
      .rp-b > span{position:absolute;left:0;right:0;bottom:12%;text-align:center}
      .rp-b:active{transform:scale(.93)}
      .rp-b.sel .pad{background-image:url(assets/play-clay/table/card-ok.webp)}
      .rp-b.sel .hd{opacity:.25}
      .rp-btns.off .rp-b:not(.sel){opacity:.45}
      /* 이 손이 이기는 손 (어질어질 넘어진 곰돌이 손) */
      .rp-beat{position:absolute;right:-13%;top:-13%;width:50%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 36% 28%,#fff,#fffaf0 50%,#f6e8cc);box-shadow:0 0 0 3px #ffc531,0 4px 5px rgba(60,35,15,.25);display:none;pointer-events:none}
      .rp.tall .rp-beat{right:-5%}
      .rp-btns.beats .rp-beat{display:block;animation:popBig .35s cubic-bezier(.2,1.6,.4,1)}
      .rp-beat img{position:absolute;left:12%;top:16%;width:74%;height:74%;object-fit:contain;transform:rotate(100deg)}
      .rp-beat img.st{left:58%;top:-6%;width:38%;height:38%;transform:none}
      .rp-btns.beats .rp-b .hd{right:26%;left:4%}
      .rp-fx{position:absolute;left:0;top:0;z-index:8;pointer-events:none}
      .rp-tear{border-radius:50% 50% 50% 50%/62% 62% 38% 38%;background:radial-gradient(circle at 36% 34%,#d9f3ff,#6fc0ee 60%,#4a9fd6)}
      .rp-bit{border-radius:22%;box-shadow:inset -2px -2px 3px rgba(60,20,0,.22)}
    `);
    const H = "assets/rps/", B = "assets/icecream/bear-", P = "assets/clay/pose/";
    ctx.HANDS = [
      { k: "rock", em: "✊", name: "바위", beats: "scissors" },
      { k: "scissors", em: "✌️", name: "가위", beats: "paper" },
      { k: "paper", em: "✋", name: "보", beats: "rock" },
    ];
    const img = (src, cls = "", p = "") => '<img src="' + src + '.webp" class="' + cls + '" data-p="' + p + '" alt="" draggable="false">';
    const stage = U.el("div", "rp");
    stage.innerHTML =
      '<div class="rp-bg"></div><div class="rp-disc"></div><div class="rp-top"></div>' +
      '<div class="rp-sh s0"></div><div class="rp-bear"><div class="rp-lean"><div class="rp-body">' + ["wait", "open", "wow", "yum"].map((p) => img(p === "yum" ? H + "bear-laugh" : B + p, "", p)).join("") +
      '<svg viewBox="0 0 100 114.8"><g fill="#b3734f"><ellipse cx="31.6" cy="55.4" rx="7.1" ry="7.6"/><ellipse cx="68.9" cy="55.4" rx="7.1" ry="7.6"/></g><path d="M26 56 Q31.6 62.4 37.3 56 M63.2 56 Q68.9 62.4 74.6 56" fill="none" stroke="#4a2c20" stroke-width="1.5" stroke-linecap="round"/></svg></div></div></div>' +
      '<div class="rp-sh f0"></div><div class="rp-sh f1"></div><div class="rp-fan a">' + ["stand", "happy", "wave"].map((p) => img(P + "rabbit-" + p, "", p)).join("") + '</div><div class="rp-fan b">' + ["stand", "happy", "wave"].map((p) => img(P + "dino-" + p, "", p)).join("") + "</div>" +
      '<div class="rp-spot"></div><div class="rp-sh h0"></div><div class="rp-sh h1"></div><div class="rp-hand bear"></div><div class="rp-hand mine none"></div><div class="rp-q">?</div>' +
      '<div class="rp-plate be"><span>곰돌이</span><span class="rp-pts bp">0</span></div><div class="rp-plate me"><span>나</span><span class="rp-pts mp">0</span></div>' +
      '<div class="rp-word"></div><div class="rp-res"></div><div class="rp-btns"></div>';
    ctx.body.appendChild(stage);
    const $ = (s) => U.$(s, stage);
    Object.assign(ctx, {
      stage, btnsEl: $(".rp-btns"), bear: $(".rp-bear"), lean: $(".rp-lean"), bearBody: $(".rp-body"), bh: $(".rp-hand.bear"), mh: $(".rp-hand.mine"), word: $(".rp-word"), res: $(".rp-res"),
      bp: $(".bp"), mp: $(".mp"), q: $(".rp-q"), spotEl: $(".rp-spot"), disc: $(".rp-disc"), fans: U.$$(".rp-fan", stage), anims: [], turn: 0,
    });
    /* 손: 세 모양을 미리 넣어 두고 보일 것만 켬 (바꿀 때 깜빡이지 않게) */
    for (const [el, who] of [[ctx.bh, "bear-"], [ctx.mh, "kid-"]]) el.innerHTML = ctx.HANDS.map((h) => img(H + who + h.k, "", h.k)).join("");
    ctx.hand = (el, k) => {
      U.$$("img", el).forEach((im) => (im.style.visibility = im.dataset.p === k ? "" : "hidden"));
      el.dataset.k = k;
    };
    ctx.pose = (p) => {
      U.$$("img", ctx.bearBody).forEach((im) => im.classList.toggle("on", im.dataset.p === p));
      ctx.bearBody.classList.remove("blink", "laugh");
      ctx.bear.classList.toggle("np", p !== "wait" && p !== "open");
      ctx.mood = p;
    };
    ctx.fan = (p) =>
      ctx.fans.forEach((f) => {
        U.$$("img", f).forEach((im) => im.classList.toggle("on", im.dataset.p === p));
        f.classList.toggle("yay", p === "happy");
      });
    /** 움직임 (다음 판에 모두 거둠) */
    ctx.run = (el, frames, opt) => {
      if (!el.animate) return;
      const a = el.animate(frames, Object.assign({ fill: "forwards" }, opt));
      ctx.anims.push(a);
      return a;
    };
    ctx.at = (x, y, s = 1, r = 0) => `translate(${x}px,${y}px) scale(${s}) rotate(${r}deg)`;
    ctx.fx = (cls, bg, size, frames, opt) => {
      const e = cls === "img" ? U.el("img", "rp-fx") : U.el("i", "rp-fx " + cls);
      if (cls === "img") Object.assign(e, { src: bg, alt: "" });
      else if (bg) e.style.background = bg;
      Object.assign(e.style, { width: size + "px", height: size + "px", marginLeft: -size / 2 + "px", marginTop: -size / 2 + "px" });
      stage.appendChild(e);
      const end = () => e.remove();
      if (e.animate) e.animate(frames, Object.assign({ fill: "both" }, opt)).onfinish = end;
      else end();
    };
    ctx.size = () => {
      const W = stage.clientWidth, HH = stage.clientHeight;
      if (!W || !HH) return;
      const tall = W / HH < 1.05, low = HH < 330, G = (ctx.G = {});
      stage.classList.toggle("tall", tall);
      const place = (el, x, y, w, h) => Object.assign(el.style, { left: x + "px", top: y + "px", width: w + "px", height: h + "px" });
      const edge = Math.round(HH * (tall ? (HH / W > 1.6 ? 0.38 : 0.33) : 0.5)), fs = U.clamp(Math.min(W, HH * 1.5) * 0.031, 14, 27);
      $(".rp-bg").style.height = edge + 8 + "px";
      $(".rp-top").style.top = edge + "px";
      stage.style.fontSize = fs + "px";
      // 고르기: 점토 판 위의 내 손 셋
      const n = 3, ph = tall ? Math.min(HH * (HH / W > 1.6 ? 0.21 : 0.185), (W / n) * 0.98) : U.clamp(HH * 0.33, 84, 230), pw = ph * 0.93, gap = tall ? (W - pw * n) / (n + 0.6) : Math.max(pw * 0.32, 22), px = (W - pw * n - gap * (n - 1)) / 2, py = HH - ph - (low ? 6 : HH * 0.022);
      (ctx.choiceBtns || []).forEach((b, i) => {
        place(b, px + i * (pw + gap), py, pw, ph);
        b.style.fontSize = U.clamp(ph * 0.17, 15, 28) + "px";
      });
      // 곰돌이와 손
      const bH = tall ? Math.min(edge * 0.8, W * 0.56) : edge * 0.95, bW = (bH * 418) / 480, sit = edge * 0.05;
      const hs = tall ? Math.min(edge * 0.62, W * 0.42) : edge * 0.78, base = edge + (tall ? HH * 0.025 : (py - edge) * 0.55), base2 = tall ? py - HH * 0.045 : base + (py - edge) * 0.12;
      const bx = W * (tall ? 0.31 : 0.235), hx = W * (tall ? 0.76 : 0.43), mx = W * (tall ? 0.5 : 0.61);
      place(ctx.bear, bx - bW / 2, edge + sit - bH, bW, bH);
      place($(".s0"), bx - bW * 0.45, edge + sit - bH * 0.06, bW, bH * 0.12);
      const hw = (hs * 420) / 413, wf = tall ? Math.min(W * 0.14, HH * 0.09) : U.clamp(HH * 0.125, 34, 84), ms = tall ? Math.min(hs * 1.22, base2 - (edge + sit + fs * 2.1 + wf * 1.2)) : hs * 1.1, mw = (ms * 370) / 420;
      place(ctx.bh, hx - hw / 2, base - hs, hw, hs);
      place($(".h0"), hx - hs * 0.3, base - hs * 0.08, hs * 0.66, hs * 0.16);
      place(ctx.mh, mx - mw / 2, base2 - ms, mw, ms);
      place($(".h1"), mx - ms * 0.3, base2 - ms * 0.08, ms * 0.66, ms * 0.16);
      place(ctx.spotEl, mx - ms * 0.27, base2 - ms * 0.11, ms * 0.54, ms * 0.17);
      place(ctx.q, hx - hs * 0.27, base - hs * 0.82, hs * 0.54, hs * 0.54);
      ctx.q.style.fontSize = hs * 0.36 + "px";
      const dd = tall ? W * 0.8 : edge * 1.16;
      place(ctx.disc, tall ? hx - dd * 0.5 : (hx + mx) / 2 - dd / 2, tall ? edge * 0.52 - dd / 2 : edge * 0.54 - dd / 2, dd, dd);
      // 응원 친구
      const f = tall ? Math.min(hs * 1.3, W * 0.56) : edge * 0.92, fy = tall ? base2 : edge + sit + (low ? 4 : HH * 0.03);
      ctx.fans.forEach((e, i) => {
        const fx = tall ? W * (i ? 0.84 : 0.16) : W * (i ? 0.89 : 0.78), y = fy + (tall || !i ? 0 : HH * 0.02);
        place(e, fx - f / 2, y - f * 0.92, f, f);
        place($(".f" + i), fx - f * 0.2, y - f * 0.05, f * 0.46, f * 0.1);
      });
      const pl = (el, x, y) => Object.assign(el.style, { left: x + "px", top: y + "px" });
      pl($(".rp-plate.be"), bx, edge + sit + (low ? 2 : fs * 0.4));
      if (tall) pl($(".rp-plate.me"), W * 0.84, base2 - f * 0.76 - fs * 2);
      else pl($(".rp-plate.me"), W * 0.835, fy + HH * 0.035);
      Object.assign(ctx.word.style, { fontSize: wf + "px", top: (tall ? edge + sit + fs * 2.1 : HH * 0.02) + "px", paddingLeft: tall ? 0 : W * 0.04 + "px" });
      Object.assign(ctx.res.style, { top: (tall ? base2 + fs * 0.35 : low ? base2 - fs * 0.9 : base2 + fs * 0.1) + "px", left: tall ? "50%" : (hx + mx) / 2 + "px", fontSize: fs * (low ? 1 : 1.08) + "px" });
      Object.assign(G, { hs, ms, dx: mx - hx, dy: base2 - base, bH, edge });
    };
    if (window.ResizeObserver) new ResizeObserver(ctx.size).observe(stage);
    else addEventListener("resize", () => ctx._active && ctx.size());
    stage.addEventListener("pointerdown", () => ctx.skip && ctx.skip());
    // 탁자·곰돌이·응원 친구를 눌러도 반응 (손을 고르기 전에만). 빈 곳을 거듭 누르면 손 단추가 살짝 흔들림
    KP.toy.poke(ctx, stage, { skip: ".rp-b", off: () => ctx.busy || !!ctx.skip, friends: () => [...stage.querySelectorAll(".rp-fan,.rp-body")], nudge: () => ctx.choiceBtns });
    // 고르기 단추 (한 번만 만듦)
    ctx.choiceBtns = ctx.HANDS.map((h) => {
      const b = U.el("button", "rp-b", '<div class="rp-sh"></div><div class="pad"></div><div class="hd">' + img(H + "kid-" + h.k) + "</div><span>" + h.name + '</span><div class="rp-beat">' + img(H + "bear-" + h.beats) + img("assets/clay/star", "st") + "</div>");
      // 고를 수 있게 된 뒤에 새로 누른 것만 받음 (앞 판 끝에 누르고 있던 손가락을 떼면 다음 문제의 답으로 들어가던 것)
      b.addEventListener("pointerdown", () => (b._down = performance.now()));
      ctx.tap(b, () => {
        const d = b._down;
        b._down = null;
        if (d != null && d < ctx.readyAt) return;
        this.play(ctx, h, b);
      });
      ctx.btnsEl.appendChild(b);
      return b;
    });
    U.$$("img", stage).forEach((im) => im.decode && im.decode().catch(() => 0));
  },
  start(ctx) {
    ctx.wins = 0;
    ctx.bearPts = 0;
    ctx.myPts = 0;
    ctx.falls = 0;
    ctx.quizBear = null;
    ctx.bp.textContent = "0";
    ctx.mp.textContent = "0";
    ctx.size();
    this.blink(ctx);
    this.reset(ctx, true);
  },
  stop(ctx) {
    ctx.turn++;
    ctx.skip = null;
  },
  blink(ctx) {
    ctx.after(KP.u.randf(2600, 5200), () => {
      if (ctx.mood === "wait") {
        ctx.bearBody.classList.add("blink");
        ctx.after(140, () => ctx.bearBody.classList.remove("blink"));
      }
      this.blink(ctx);
    });
  },
  clear(ctx) {
    ctx.anims.splice(0).forEach((a) => a.cancel());
    KP.u.$$(".rp-fx", ctx.stage).forEach((e) => e.remove());
    ctx.bh.classList.remove("front", "none");
    ctx.mh.classList.remove("front");
    ctx.disc.classList.remove("go");
  },
  /** 내 손을 치우고 자리만 보이게 */
  noMine(ctx, on = true) {
    ctx.mh.classList.toggle("none", on);
    ctx.spotEl.classList.toggle("wait", on);
    KP.u.$(".h1", ctx.stage).style.opacity = on ? 0 : 1;
  },
  reset(ctx, first) {
    ctx.turn++;
    ctx.busy = false;
    ctx.readyAt = performance.now();
    ctx.wrongN = 0;
    this.clear(ctx);
    ctx.pose("wait");
    ctx.fan(first ? "wave" : "stand");
    if (first) ctx.after(1600, () => !ctx.busy && ctx.fan("stand"));
    ctx.hand(ctx.bh, "rock");
    ctx.q.classList.remove("on");
    this.noMine(ctx);
    ctx.word.textContent = "";
    ctx.res.textContent = "";
    ctx.btnsEl.classList.remove("off");
    ctx.choiceBtns.forEach((b) => b.classList.remove("sel", "hintGlow"));
    ctx.btnsEl.classList.toggle("beats", ctx.level === 2);
    if (ctx.level >= 2) return this.quizSet(ctx, first);
    ctx.say(first ? "곰돌이랑 가위바위보! 내 손을 골라요 ✊✌️✋" : "또 해 볼까? 골라 봐요! ✊✌️✋", true);
    ctx.hint(() => KP.u.pick(ctx.choiceBtns), "가위, 바위, 보 중에 하나를 콕!");
  },
  /** 손이 식탁에서 쑥 올라오며 모양이 바뀜 */
  show(ctx, el, k) {
    ctx.hand(el, k);
    ctx.run(el, [{ transform: "translateY(18%) scale(.7,.6)" }, { transform: "scale(1.14,1.18)", offset: 0.5 }, { transform: "scale(.96,.94)", offset: 0.76 }, { transform: "none" }], { duration: 330, easing: "ease-out" });
  },
  /** 고른 손이 단추에서 날아와 자리에 */
  fly(ctx, btn, k, ms = 300) {
    ctx.hand(ctx.mh, k);
    this.noMine(ctx, false);
    const a = KP.u.$(".hd", btn).getBoundingClientRect(), b = ctx.mh.getBoundingClientRect(), s = a.height / b.height;
    ctx.run(ctx.mh, [{ transform: `translate(${a.left + a.width / 2 - b.left - b.width / 2}px,${a.bottom - b.bottom}px) scale(${s})` }, { transform: "translateY(-7%) scale(1.08)", offset: 0.66 }, { transform: "scale(1.06,.92)", offset: 0.84 }, { transform: "none" }], { duration: ms, easing: "ease-out" });
  },
  /** 이긴 손이 진 손을 이기는 모습: 바위 쿵 / 가위 싹둑 / 보 덮기. 약 0.9초 */
  async clash(ctx, win, lose, k) {
    const U = KP.u, A = KP.audio, { hs, dx, dy } = ctx.G, mine = win === ctx.mh, sx = mine ? -dx : dx, sy = mine ? -dy : dy, turn = ctx.turn;
    const r = lose.getBoundingClientRect(), o = ctx.stage.getBoundingClientRect(), X = r.left - o.left + r.width / 2, Y = r.top - o.top + r.height * 0.45;
    const T = (x, y, more = "") => `translate(${sx * x}px,${sy * x + y * hs}px) ${more}`;
    const alive = () => turn === ctx.turn && ctx._active;
    const bits = (n, col, sz = 0.07) => {
      for (let i = 0; i < n; i++) {
        const a = U.randf(-Math.PI, 0.1), d = hs * U.randf(0.35, 0.75), rr = U.randf(-260, 260);
        ctx.fx("rp-bit", U.pick(col), hs * U.randf(sz * 0.7, sz * 1.3), [{ transform: ctx.at(X, Y) }, { transform: ctx.at(X + Math.cos(a) * d, Y + Math.sin(a) * d, 1, rr), offset: 0.5, easing: "ease-in" }, { transform: ctx.at(X + Math.cos(a) * d * 1.2, Y + hs * 0.5, 0.8, rr * 1.4), opacity: 0 }], { duration: 760, easing: "ease-out" });
      }
    };
    win.classList.add("front");
    if (k === "rock") {
      // 쿵! 위에서 내리찧음 → 가위가 납작
      ctx.run(win, [{ transform: "none" }, { transform: T(0.8, -0.62, "rotate(" + (mine ? -10 : 10) + "deg)"), offset: 0.5, easing: "cubic-bezier(.7,0,1,.6)" }, { transform: T(0.98, -0.2, "scale(1.1,.95)"), offset: 0.72 }, { transform: T(0.98, -0.28), offset: 0.84 }, { transform: T(0.98, -0.2) }], { duration: 560, easing: "ease-out" });
      await ctx.wait(400);
      if (!alive()) return;
      A.kick({ vol: 0.4 });
      A.sfx("drop");
      ctx.run(lose, [{ transform: "none" }, { transform: "scale(1.42,.26)", offset: 0.25 }, { transform: "scale(1.28,.4)", offset: 0.55 }, { transform: "scale(1.34,.32)" }], { duration: 420 });
      for (let i = 0; i < 4; i++) ctx.fx("img", "assets/clay/star.webp", hs * 0.2, [{ transform: ctx.at(X, Y + hs * 0.2, 0.3) }, { transform: ctx.at(X + (i - 1.5) * hs * 0.42, Y - hs * (0.3 + 0.12 * (i % 2)), 1, i * 60) , offset: 0.6 }, { transform: ctx.at(X + (i - 1.5) * hs * 0.5, Y - hs * 0.3, 0.6, i * 90), opacity: 0 }], { duration: 800, easing: "ease-out" });
      await ctx.wait(420);
    } else if (k === "scissors") {
      // 싹둑싹둑! 옆으로 누워 가위질 → 보가 기우뚱 넘어감
      const lay = mine ? -68 : 68;
      ctx.run(win, [{ transform: "none" }, { transform: T(0.42, -0.12, `rotate(${lay}deg)`), offset: 0.3 }, { transform: T(0.6, -0.12, `rotate(${lay}deg) scale(.72,1.05)`), offset: 0.45 }, { transform: T(0.55, -0.12, `rotate(${lay}deg) scale(1.08,1)`), offset: 0.6 }, { transform: T(0.68, -0.12, `rotate(${lay}deg) scale(.7,1.05)`), offset: 0.76 }, { transform: T(0.5, -0.08, `rotate(${lay}deg)`) }], { duration: 760, easing: "ease-in-out" });
      for (const w of [0.32, 0.55]) A.noise({ hp: 2600, dur: 0.07, vol: 0.2, when: w });
      await ctx.wait(330);
      if (!alive()) return;
      const col = mine ? ["#b3683a", "#c98150", "#e0b070"] : ["#f6b48c", "#ffd0ae", "#6fa8dc"];
      bits(5, col);
      ctx.run(lose, [{ transform: "none" }, { transform: "rotate(6deg) scale(.96,1)", offset: 0.25 }, { transform: "rotate(-5deg)", offset: 0.5 }, { transform: `rotate(${mine ? -74 : 74}deg) scale(.86)` }], { duration: 520, easing: "ease-in" });
      await ctx.wait(240);
      if (!alive()) return;
      bits(5, col);
      await ctx.wait(290);
    } else {
      // 폭! 보가 바위를 덮음
      ctx.run(win, [{ transform: "none" }, { transform: T(0.86, -0.66, "scale(1.12)"), offset: 0.48, easing: "cubic-bezier(.6,0,.9,.6)" }, { transform: T(1, -0.02, "scale(1.22,1.02)"), offset: 0.72 }, { transform: T(1, -0.05, "scale(1.12,1.1)") }], { duration: 600, easing: "ease-out" });
      await ctx.wait(420);
      if (!alive()) return;
      A.sfx("snap");
      ctx.run(lose, [{ transform: "none" }, { transform: "translateY(4%) scale(.72,.66)" }], { duration: 160 });
      ctx.run(win, [0, 5, -5, 4, 0].map((d) => ({ transform: T(1, -0.05, `scale(1.12,1.1) rotate(${d}deg)`) })), { duration: 420, delay: 200, fill: "none" });
      await ctx.wait(420);
    }
  },
  /** 진 곰돌이: 눈물이 뿅뿅. long 이면 벌러덩 넘어졌다가 빼꼼 (콕 누르면 건너뜀) */
  async bearLost(ctx, long) {
    const U = KP.u, A = KP.audio, turn = ctx.turn, r = ctx.bear.getBoundingClientRect(), o = ctx.stage.getBoundingClientRect(), h = ctx.G.bH, X = r.left - o.left, Y = r.top - o.top;
    let over = false, skip;
    const p = new Promise((q) => (skip = q)), wait = (ms) => Promise.race([ctx.wait(ms), p]), go = () => !over && turn === ctx.turn && ctx._active;
    if (long) ctx.skip = () => ((over = true), skip());
    ctx.pose("wow");
    for (let i = 0; i < 10; i++)
      ctx.after(i * 70, () => {
        if (!go()) return;
        const s = i % 2 ? 1 : -1, x = X + r.width * (s < 0 ? 0.29 : 0.71), y = Y + r.height * 0.52, d = h * U.randf(0.22, 0.42);
        ctx.fx("rp-tear", "", h * U.randf(0.05, 0.08), [{ transform: ctx.at(x, y, 0.5) }, { transform: ctx.at(x + s * d * 0.6, y - d * 0.5), offset: 0.4, easing: "ease-in" }, { transform: ctx.at(x + s * d, y + h * 0.4), opacity: 0.2 }], { duration: 620, easing: "ease-out" });
      });
    ctx.run(ctx.lean, [0, -4, 4, -4, 4, 0].map((d) => ({ transform: `rotate(${d}deg)` })), { duration: 640 });
    await wait(long ? 620 : 560);
    if (long && go()) {
      A.tone(700, { to: 160, dur: 0.42, vol: 0.12, type: "sine" });
      ctx.run(ctx.lean, [{ transform: "none" }, { transform: "rotate(-9deg) scale(1,1.05)", offset: 0.3 }, { transform: "translateY(112%) rotate(26deg)" }], { duration: 460, easing: "ease-in" });
      await wait(470);
      if (go()) {
        A.kick({ vol: 0.35 });
        ctx.run(ctx.stage, [{ transform: "none" }, { transform: "translateY(5px)" }, { transform: "translateY(-3px)" }, { transform: "none" }], { duration: 200, fill: "none" });
        for (const b of ctx.choiceBtns) ctx.run(b, [{ transform: "none" }, { transform: "translateY(-9%)", offset: 0.35 }, { transform: "none" }], { duration: 300, fill: "none" });
        await wait(430);
      }
      if (go()) {
        // 빼꼼
        ctx.pose("open");
        ctx.run(ctx.lean, [{ transform: "translateY(112%)" }, { transform: "translateY(58%)", offset: 0.3 }, { transform: "translateY(58%) rotate(4deg)", offset: 0.68, easing: "cubic-bezier(.3,1.5,.5,1)" }, { transform: "none" }], { duration: 900 });
        ctx.after(620, () => go() && A.sfx("boing"));
        await wait(920);
      }
    }
    ctx.skip = null;
    if (over && turn === ctx.turn) ctx.run(ctx.lean, [{ transform: "none" }, { transform: "none" }], { duration: 1 });
    if (turn === ctx.turn) ctx.pose("open");
  },
  /** 하던 말이 끝나길 잠깐 더 기다림 (소리 파일을 처음 받을 때는 늦게 시작함) */
  async hush(ctx, n = 25) {
    for (let i = 0; i < n && ctx._active && KP.voice.busy(); i++) await ctx.wait(80);
  },
  /** 이긴 뒤 함께 하는 것: 점수·원판·응원 */
  cheer(ctx, why) {
    const U = KP.u;
    // 글자·점수를 먼저 한꺼번에 바꾸고 움직임은 그 뒤에 켬 (바꿀 때마다 자리를 다시 재서 이기는 순간 멈칫했음)
    ctx.word.textContent = "이겼다!";
    ctx.res.textContent = why;
    ctx.myPts++;
    ctx.mp.textContent = ctx.myPts;
    ctx.fan("happy");
    for (const [el, c] of [[ctx.word, "show"], [ctx.mp, "bump"], [ctx.disc, "go"]]) el.classList.remove(c);
    void ctx.word.offsetWidth;
    for (const [el, c] of [[ctx.word, "show"], [ctx.mp, "bump"], [ctx.disc, "go"]]) el.classList.add(c);
    KP.audio.sfx("good");
    ctx.after(60, () => ctx.score.add());
  },
  why: (a, b) => KP.u.josa(a.name, "이/가") + " " + KP.u.josa(b.name, "을/를") + " 이겨요!",
  /* ---------- 2·3단계: 곰돌이를 이기는 손 고르기 ---------- */
  quizSet(ctx, first) {
    const U = KP.u;
    const lv = ctx.level;
    // 곰돌이 손: 바로 앞 판과 다르게
    const bear = U.pick(ctx.HANDS.filter((h) => h !== ctx.quizBear));
    ctx.quizBear = bear;
    ctx.quizWin = ctx.HANDS.find((h) => h.beats === bear.k);
    this.show(ctx, ctx.bh, bear.k);
    ctx.word.textContent = bear.name + "!";
    U.replay(ctx.word, "show");
    KP.audio.sfx("pop");
    // 말: "곰돌이 바위!"(자연 음성 조각) + "무엇을 내야 이길까요?"
    const Q = "무엇을 내야 이길까요?";
    ctx.say((first ? "곰돌이를 이겨라! " : "") + "곰돌이는 " + bear.em + " " + bear.name + "! " + Q, "곰돌이 " + bear.name + "! " + Q);
    if (lv >= 3) {
      // 3단계: 2초 뒤 곰돌이 손을 식탁 뒤로 숨김 → 기억해서 고르기
      const tok = (ctx.quizTok = (ctx.quizTok || 0) + 1);
      ctx.after(2000, () => {
        if (ctx.quizTok !== tok || ctx.busy || !ctx._active) return;
        ctx.run(ctx.bh, [{ transform: "none", opacity: 1 }, { transform: "scale(1.05,1.08)", opacity: 1, offset: 0.3 }, { transform: "translateY(10%) scale(.5,.1)", opacity: 0 }], { duration: 300, easing: "ease-in" });
        ctx.q.classList.add("on");
        ctx.word.textContent = "";
        ctx.say("곰돌이 손은 뭐였지? 무엇을 내야 이길까요? 🤔", false); // 말풍선 글자만 (답이 보이지 않게)
        KP.audio.sfx("whoosh");
      });
    }
    // 이기는 손(정답)을 가리킴 → 가리킨 판은 열쇠 별 없음
    ctx.hint(() => ctx.choiceBtns[ctx.HANDS.indexOf(ctx.quizWin)], this.why(ctx.quizWin, bear), { answer: true });
  },
  async quiz(ctx, mine, btn) {
    const U = KP.u;
    if (ctx.busy) return;
    ctx.busy = true;
    ctx.quizTok = (ctx.quizTok || 0) + 1; // 가리기 예약 취소
    ctx.hint(null);
    const bear = ctx.quizBear, right = ctx.quizWin, turn = ctx.turn;
    const gone = () => !ctx._active || turn !== ctx.turn;
    btn.classList.add("sel");
    ctx.btnsEl.classList.add("off");
    KP.audio.sfx("select");
    // 짠! 둘 다 보여 주기
    if (ctx.q.classList.contains("on")) {
      ctx.q.classList.remove("on");
      this.show(ctx, ctx.bh, bear.k);
    }
    this.fly(ctx, btn, mine.k);
    await ctx.wait(400);
    if (gone()) return;
    if (mine === right) {
      const why = this.why(mine, bear);
      this.cheer(ctx, why);
      const said = KP.voice.say("이겼다! " + why);
      await this.clash(ctx, ctx.mh, ctx.bh, mine.k);
      if (gone()) return;
      await Promise.all([this.bearLost(ctx, ctx.falls++ % 3 === 0), said]);
      await this.hush(ctx);
      if (gone()) return;
      ctx.round = (ctx.round || 0) + 1;
      const big = ctx.round % 4 === 0;
      const ok = await ctx.win({ big, msg: big ? "가위바위보 챔피언!" : "곰돌이를 이겼어요!", say: big ? "" : "{부름} 최고!" });
      if (ok && ctx._active) this.reset(ctx);
      return;
    }
    // 틀림: 곰돌이가 깔깔 + 이기는 까닭을 말해 줌 (곰돌이 손은 그대로, 다시 고르기)
    ctx.wrongN++;
    ctx.btnsEl.classList.add("beats"); // 3단계도 한 번 틀리면 '이기는 손' 그림을 보여 줌
    ctx.word.textContent = mine === bear ? "비겼다!" : "곰돌이가 이겼다!";
    U.replay(ctx.word, "show");
    ctx.res.textContent = this.why(right, bear);
    ctx.miss(btn, (mine === bear ? "똑같네! " : "") + this.why(right, bear));
    if (mine === bear) this.bump(ctx);
    else {
      this.clash(ctx, ctx.bh, ctx.mh, bear.k);
      ctx.pose("yum");
      ctx.bearBody.classList.add("laugh");
    }
    await ctx.wait(2300);
    await this.hush(ctx); // 이기는 까닭을 끝까지 듣고 다시 물음 (2.3초에 끊으면 "…이겨요!"가 0.7~1.4초 잘렸음)
    if (gone()) return;
    // 5번 틀려 1단계(운 판)로 내려갔으면: 문제 화면을 걷고 1단계로 (예전엔 '이기는 손' 안내가 남은 채 다음 누름이 운 판이 됨)
    if (ctx.level < 2) return this.reset(ctx);
    this.clear(ctx);
    ctx.pose("wait");
    ctx.hand(ctx.bh, bear.k);
    this.noMine(ctx);
    ctx.word.textContent = bear.name + "!";
    ctx.res.textContent = "";
    ctx.btnsEl.classList.remove("off");
    ctx.choiceBtns.forEach((b) => b.classList.remove("sel"));
    const rb = ctx.choiceBtns[ctx.HANDS.indexOf(right)];
    ctx.busy = false;
    ctx.readyAt = performance.now();
    ctx.say("곰돌이는 " + bear.em + " " + bear.name + "! 무엇을 내야 이길까요?", "곰돌이 " + bear.name + "! 무엇을 내야 이길까요?");
    ctx.hint(() => rb, this.why(right, bear), { answer: true });
    if (ctx.wrongN >= 2) {
      // 두 번 헷갈리면 이기는 손을 살짝 반짝 (이번 판 열쇠 별 없음). ctx.hint 가 반짝임을 지우므로 그 뒤에 켬
      ctx._hinted = true;
      rb.classList.add("hintGlow");
      ctx.after(3000, () => rb.classList.remove("hintGlow"));
    }
  },
  /** 비김: 두 손이 가운데서 콩! */
  bump(ctx) {
    const { dx, dy, hs } = ctx.G, go = (el, s) => ctx.run(el, [{ transform: "none" }, { transform: `translate(${-s * dx * 0.08}px,0) rotate(${-s * 5}deg)`, offset: 0.25 }, { transform: `translate(${s * dx * 0.25}px,${s * dy * 0.3 - hs * 0.06}px) rotate(${s * 9}deg)`, offset: 0.5 }, { transform: `translate(${s * dx * 0.12}px,0)`, offset: 0.68 }, { transform: `translate(${s * dx * 0.22}px,${s * dy * 0.26}px) rotate(${s * 6}deg)`, offset: 0.84 }, { transform: "none" }], { duration: 760, easing: "ease-in-out" });
    go(ctx.bh, 1);
    go(ctx.mh, -1);
    // 비김은 진 것과 다르게 보이게: 곰돌이는 깔깔 웃지 않고 '어?' 하고 갸웃, 두 손이 만난 곳에 별이 톡
    ctx.pose("open");
    ctx.run(ctx.lean, [{ transform: "none" }, { transform: "rotate(-6deg)", offset: 0.3 }, { transform: "rotate(5deg)", offset: 0.65 }, { transform: "none" }], { duration: 900, delay: 300, easing: "ease-in-out", fill: "none" });
    const turn = ctx.turn;
    ctx.after(370, () => {
      if (turn !== ctx.turn || !ctx._active) return;
      KP.audio.sfx("snap");
      const a = ctx.bh.getBoundingClientRect(), b = ctx.mh.getBoundingClientRect(), o = ctx.stage.getBoundingClientRect();
      const X = (a.left + a.right + b.left + b.right) / 4 - o.left, Y = (a.top + a.height * 0.4 + b.top + b.height * 0.4) / 2 - o.top;
      for (let i = 0; i < 3; i++) ctx.fx("img", "assets/clay/star.webp", hs * 0.2, [{ transform: ctx.at(X, Y, 0.3) }, { transform: ctx.at(X + (i - 1) * hs * 0.34, Y - hs * (i === 1 ? 0.42 : 0.28), 1, i * 70), offset: 0.6 }, { transform: ctx.at(X + (i - 1) * hs * 0.42, Y - hs * 0.3, 0.6, i * 100), opacity: 0 }], { duration: 760, easing: "ease-out" });
    });
  },
  async play(ctx, mine, btn) {
    const U = KP.u,
      A = KP.audio;
    if (ctx.level >= 2) return this.quiz(ctx, mine, btn);
    if (ctx.busy) return;
    ctx.busy = true;
    ctx.hint(null);
    const turn = ctx.turn, gone = () => !ctx._active || turn !== ctx.turn;
    btn.classList.add("sel");
    ctx.btnsEl.classList.add("off");
    A.sfx("select");
    // 곰돌이 손 정하기 (1단계: 아이가 더 자주 이김)
    const [pw, pd] = [0.55, 0.25];
    const r = Math.random();
    const want = r < pw ? "win" : r < pw + pd ? "draw" : "lose";
    const bear =
      want === "draw" ? mine : want === "win" ? ctx.HANDS.find((h) => h.k === mine.beats) : ctx.HANDS.find((h) => h.beats === mine.k);
    // 주먹을 쥐고 가위! 바위! 보!
    this.fly(ctx, btn, "rock", 260);
    KP.voice.say("가위, 바위, 보!", { rate: 1.05 });
    // 박자는 녹음에 맞춤: 가위 0초 · 바위 1.0초 · 보 2.1초 (예전 0.42초 박자는 "보!"가 나오기 전에 다음 말이 잘랐음)
    const WORDS = ["가위!", "바위!", "보!"];
    for (let i = 0; i < 3; i++) {
      ctx.word.textContent = WORDS[i];
      U.replay(ctx.word, "show");
      if (i < 2) {
        const f = [{ transform: "none" }, { transform: "translateY(-24%) rotate(-5deg) scale(.98,1.04)", offset: 0.45 }, { transform: "scale(1.09,.88)", offset: 0.8 }, { transform: "none" }];
        ctx.run(ctx.bh, f, { duration: 620, fill: "none" });
        ctx.run(ctx.mh, f, { duration: 620, fill: "none", delay: i ? 0 : 60 });
        ctx.run(ctx.lean, [{ transform: "none" }, { transform: "scale(.99,1.03)", offset: 0.45 }, { transform: "scale(1.03,.96)", offset: 0.8 }, { transform: "none" }], { duration: 620, fill: "none" });
      }
      A.kick({ vol: 0.25 });
      A.note(["C5", "E5", "G5"][i], { inst: "marimba", dur: 0.25, vol: 0.25 });
      await ctx.wait(i < 2 ? 950 : 180);
      if (gone()) return;
    }
    // 짠! 공개
    this.show(ctx, ctx.bh, bear.k);
    this.show(ctx, ctx.mh, mine.k);
    ctx.pose("open");
    A.sfx("pop");
    await ctx.wait(600);
    await this.hush(ctx, 12);
    if (gone()) return;
    const result = mine.k === bear.k ? "draw" : mine.beats === bear.k ? "win" : "lose";
    if (result === "win") {
      const why = this.why(mine, bear);
      this.cheer(ctx, why);
      const said = Promise.resolve(KP.voice.say("이겼다! " + why));
      await this.clash(ctx, ctx.mh, ctx.bh, mine.k);
      if (gone()) return;
      ctx.wins++;
      const cry = said.then(() => !gone() && KP.voice.say("으앙, 졌다~ {부름} 최고!"));
      await Promise.all([this.bearLost(ctx, ctx.falls++ % 3 === 0), cry]);
      await this.hush(ctx);
      if (gone()) return;
      if (ctx.wins % 2 === 0) {
        // 2번 이길 때마다 축하 (예전 3번 → 1단계 한 판 35~44초)
        const big = ctx.wins % 6 === 0;
        ctx.noStar(); // 가위바위보 결과는 운 → 열쇠 별 없음 (축하·단계는 그대로)
        const ok = await ctx.win({ big, msg: big ? "가위바위보 챔피언!" : "곰돌이를 이겼어요!" });
        if (!ok) return;
      } else {
        KP.confetti(50, innerWidth * 0.75, innerHeight * 0.4);
        await ctx.wait(500);
      }
    } else if (result === "draw") {
      ctx.word.textContent = "비겼다!";
      U.replay(ctx.word, "show");
      ctx.res.textContent = "똑같은 " + mine.name + "!";
      A.sfx("boing");
      this.bump(ctx);
      await Promise.all([ctx.wait(1900), KP.voice.say("똑같네! 비겼다! 하하")]);
    } else {
      ctx.word.textContent = "곰돌이가 이겼다!";
      U.replay(ctx.word, "show");
      ctx.res.textContent = this.why(bear, mine);
      ctx.bearPts++;
      ctx.bp.textContent = ctx.bearPts;
      U.replay(ctx.bp, "bump");
      A.note("E5", { inst: "pluck", dur: 0.2, vol: 0.2 });
      A.note("C5", { inst: "pluck", dur: 0.3, vol: 0.2, when: 0.18 });
      const said = KP.voice.say("내가 이겼다~ " + this.why(bear, mine) + " 한 번 더 할까?");
      this.clash(ctx, ctx.bh, ctx.mh, bear.k);
      ctx.pose("yum");
      ctx.bearBody.classList.add("laugh");
      await Promise.all([ctx.wait(2400), said]);
    }
    await this.hush(ctx);
    if (!gone()) this.reset(ctx);
  },
});
