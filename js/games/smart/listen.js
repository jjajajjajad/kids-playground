/* 소리 듣고 찾기 — 울음소리를 듣고 어떤 동물인지 골라요. 🔊 버튼으로 다시 듣기.
   1단계: 보기 3개(사는 곳이 모두 다른 동물) / 2단계: 3개(같은 곳 1마리 섞임) / 3단계: 4개(같은 곳에 사는 동물 2마리 섞임, 모자라면 다른 곳에서 채움)
   3단계는 판 둘 중 하나가 '숨은 친구': 보기가 까만 그림자(이름 없음)라 모습 대신 소리만 믿고 고르기 → 맞히면 색이 돌아옴
   좁은 세로 화면(폰) 보기 3개는 2+1 (셋째는 가운데) — 한 줄 세로 나열보다 그림이 큼
   점토 장면(2026-12-25): 숲속 덤불 뒤에 누가 숨어 소리를 냄(덤불이 소리에 맞춰 흔들, 눈만 깜빡) → 맞히면 그 친구가 덤불에서 쏙.
   덤불을 누르면 다시 듣기. 한 문제의 그림은 모두 한 화풍 — 정답이 점토면 보기도 점토에서만, 그림자 판은 늘 SVG(또렷한 그림자)
   동물 목록·울음소리·점토 그림은 animals.js 의 KP.smartAnimals 사용 */
"use strict";
KP.game({
  id: "listen",
  icon: "👂",
  name: "소리 듣고 찾기",
  cat: "smart",
  levels: 3,
  score: "⭐",
  art: "clay",
  setup(ctx) {
    const U = KP.u;
    KP.css("listen", `
      .stage.lsWood{background:linear-gradient(rgba(10,60,40,.06),rgba(255,252,226,.14)),url(assets/zoo-bg/bg-A-zoo.jpg) 50% 100%/122% auto}
      @media (max-aspect-ratio:1/1){.stage.lsWood{background-size:cover,auto 150%}}
      .lsTop{position:relative;flex:0 0 auto;display:flex;justify-content:center;align-items:flex-end;height:var(--bh);margin-top:calc(var(--bh)*.27)}
      .lsWood{--bh:clamp(92px,26vh,240px)}
      .lsSpk{position:relative;width:calc(var(--bh)*1.62);height:100%;padding:0;background:none;touch-action:manipulation}
      .lsSpk::before{content:"";position:absolute;left:2%;right:-6%;bottom:-5%;height:22%;background:radial-gradient(closest-side,rgba(10,40,14,.6),rgba(10,40,14,.3) 60%,rgba(10,40,14,0))}
      .lsBush{position:absolute;inset:0;transform-origin:50% 100%;transition:transform .08s}
      .lsSpk:active .lsBush{transform:scale(1.05,.92)}
      .lsBush img{position:absolute;bottom:0;height:62%;width:auto}
      .lsBush img:nth-child(1){left:50%;margin-left:-29%;height:80%}
      .lsBush img:nth-child(2){right:50%;margin-right:-29%;height:80%}
      .lsBush img:nth-child(3){left:-1%;height:52%}
      .lsBush img:nth-child(4){right:-1%;height:52%}
      .lsSpk.on .lsBush{animation:lsRus .26s ease-in-out 4}
      @keyframes lsRus{25%{transform:rotate(-2.5deg) scale(1.03,.96)}75%{transform:rotate(2.5deg) scale(.98,1.04)}}
      /* 덤불 속 눈 — 누군지는 안 보임 */
      .lsEye{position:absolute;left:50%;top:31%;width:26%;height:19%;margin-left:-13%;border-radius:50%;background:radial-gradient(closest-side,#0e2a12 70%,rgba(14,42,18,0))}
      .lsEye i{position:absolute;top:30%;width:22%;height:44%;border-radius:50%;background:radial-gradient(circle at 36% 30%,#fff 0 20%,#2a1a10 24% 52%,#fff 56%);animation:lsBl 3.6s infinite}
      .lsEye i:first-child{left:23%}.lsEye i:last-child{right:23%}
      @keyframes lsBl{0%,91%,100%{transform:none}95%{transform:scaleY(.08)}}
      .lsSpk.out .lsEye{display:none}
      .lsPop{position:absolute;left:50%;bottom:6%;width:64%;height:150%;margin-left:-32%;overflow:hidden;pointer-events:none}
      .lsPop .e{position:absolute;left:50%;bottom:0;width:calc(var(--bh)*.8);height:calc(var(--bh)*.8);margin-left:calc(var(--bh)*-.4)}
      .lsBtn{position:absolute;right:3%;bottom:5%;z-index:2;display:flex;flex-direction:column;align-items:center}
      .lsBtn b{display:flex;align-items:center;justify-content:center;width:calc(var(--bh)*.32);height:calc(var(--bh)*.32);font-size:calc(var(--bh)*.21);border-radius:50%;background:radial-gradient(circle at 34% 28%,#fff0ae,#ffcb3c 60%,#f3b11f);box-shadow:inset 2px 3px 3px rgba(255,255,255,.7),0 4px 0 #bd8300,4px 9px 8px rgba(10,40,14,.4)}
      .lsBtn small{margin-top:7px;font-size:clamp(15px,2vw,19px);line-height:1.35;color:#5b3413;white-space:nowrap;padding:0 .6em;border-radius:999px;background:#fff6dd;box-shadow:0 2px 0 #c98f4e}
      .lsRing{position:absolute;left:50%;top:40%;width:46%;padding-top:46%;margin:-23% 0 0 -23%;border-radius:50%;border:6px solid #fff3a8;opacity:0;pointer-events:none}
      .lsSpk.on .lsRing{animation:lsRing 1s ease-out 2}
      .lsSpk.on .lsRing.b{animation-delay:.35s}
      .lsSpk.on b .e{animation:wig .3s 4}
      @keyframes lsRing{from{transform:scale(.7);opacity:.95}to{transform:scale(1.9);opacity:0}}
      .lsGrid{--sz:var(--szl);flex:1;min-height:0;display:grid;grid-template-columns:repeat(var(--cl),auto);justify-content:center;align-content:center;gap:clamp(12px,2.4vw,28px);padding:10px 12px 14px}
      @media (max-aspect-ratio:1/1){.lsWood{--bh:clamp(120px,21vh,240px)}.lsGrid{--sz:var(--szp);grid-template-columns:repeat(var(--cp),auto)}
        .lsGrid.three>.lsCh:nth-child(3){grid-column:1/-1;justify-self:center}}
      .lsGrid.hide .lsCh .e{filter:brightness(0) opacity(.78);transition:filter .5s}
      .lsGrid.hide .lsCh span{visibility:hidden}
      .lsGrid.hide .lsCh.lsYay .e{filter:none}
      .lsGrid.hide .lsCh.lsYay span{visibility:visible}
      /* 도톰한 흰 점토 카드 */
      .lsWood .lsCh{position:relative;flex-direction:column;gap:2px;border-radius:30px;padding:clamp(8px,1.4vh,14px) clamp(12px,1.6vw,22px) clamp(16px,3vh,26px);background:url(assets/play-clay/table/card.webp) 0 0/100% 100% no-repeat;box-shadow:none;transition:transform .08s}
      .lsWood .lsCh::before{content:"";position:absolute;z-index:-1;left:4%;right:-7%;bottom:-7%;height:24%;background:radial-gradient(closest-side,rgba(10,40,14,.6),rgba(10,40,14,.3) 60%,rgba(10,40,14,0))}
      .lsWood .lsCh.right{background-image:url(assets/play-clay/table/card-ok.webp)}
      .lsWood .lsCh:active{transform:translateY(3px) scale(.95,.92)}
      .lsCh .e{font-size:var(--sz)}
      .lsCh span{font-size:clamp(18px,2.4vw,24px);line-height:1.2}
      /* 들어오기: 그림이 카드 위로 통 / 닿는 순간 꾹 눌렸다 튐 / 틀리면 덤불이 도리도리 */
      .lsCh .e{animation:lsIn .5s backwards cubic-bezier(.3,.7,.4,1);animation-delay:calc(var(--i)*90ms + 80ms)}
      @keyframes lsIn{0%{transform:translateY(-55%) scale(.3);opacity:0}55%{transform:translateY(0) scale(1.16,.84);opacity:1}76%{transform:translateY(-10%) scale(.95,1.06)}}
      .lsCh.lsPk .e{animation:lsSq .34s}
      @keyframes lsSq{0%{transform:scale(1.2,.74)}45%{transform:translateY(-9%) scale(.92,1.1)}75%{transform:scale(1.05,.95)}}
      .lsSpk.lsNo .lsBush{animation:lsNo .52s}
      @keyframes lsNo{20%{transform:rotate(-5deg)}45%{transform:rotate(5deg)}70%{transform:rotate(-3deg)}90%{transform:rotate(2deg)}}
      .lsSpk.lsNo .lsEye i{animation:none;transform:scaleY(.3)}
      .lsEye{animation:lsLook 5.2s 1.2s infinite}
      @keyframes lsLook{0%,58%,100%{transform:none}64%,72%{transform:translateX(-13%)}80%,88%{transform:translateX(13%)}}
      .lsCh.lsYay .e{animation:jumpA .5s 3}
      .lsCh .lsBub{position:absolute;top:-16px;left:50%;transform:translateX(-50%);background:var(--coral);color:#fff;font-size:clamp(18px,2.4vw,24px);padding:4px 12px;border-radius:999px;white-space:nowrap;box-shadow:inset 2px 2px 2px rgba(255,255,255,.4),0 3px 0 rgba(120,30,20,.55);animation:popIn .3s}
    `);
    ctx.top = U.el("div", "lsTop");
    ctx.spk = U.btn('<i class="lsRing"></i><i class="lsRing b"></i><span class="lsPop"></span><span class="lsBush">' + ["fg-l", "fg-r", "fg-l", "fg-r"].map((f) => '<img src="assets/blocks/' + f + '.webp" alt="" draggable="false">').join("") + '<span class="lsEye"><i></i><i></i></span></span><span class="lsBtn"><b>' + KP.ui("speaker", "🔊") + "</b><small>다시 듣기</small></span>", "lsSpk");
    ctx.top.appendChild(ctx.spk);
    ctx.grid = U.el("div", "lsGrid");
    ctx.body.classList.add("lsWood");
    ctx.body.append(ctx.top, ctx.grid);
    ctx.tap(ctx.spk, () => this.play(ctx));
    // 보기에 손이 닿는 순간: 그림이 꾹 눌렸다 튀고 통 소리 (고르기·정답과 무관한 꾸밈)
    ctx.grid.addEventListener("pointerdown", (e) => {
      const b = e.target.closest && e.target.closest(".lsCh");
      if (!b || KP.celebrating) return;
      KP.audio.unlock();
      U.replay(b, "lsPk");
      KP.audio.note(KP.audio.SCALE[2 + (+b.style.getPropertyValue("--i") || 0) * 2], { inst: "marimba", dur: 0.14, vol: 0.12 });
    });
    ctx.round = 0;
  },
  start(ctx) {
    ctx.round = 0;
    this.next(ctx);
  },
  /** 정답 친구가 덤불 뒤에서 쏙! */
  pop(ctx, html) {
    const box = ctx.spk.querySelector(".lsPop");
    box.innerHTML = html;
    ctx.spk.classList.remove("on");
    ctx.spk.classList.add("out");
    KP.u.replay(ctx.spk.querySelector(".lsBush"), "bump");
    const im = box.querySelector(".e");
    if (!im) return;
    const y = "translateY(-52%)";
    if (!im.animate) return void (im.style.transform = y);
    im.animate([{ transform: "translateY(20%) scale(.9)" }, { transform: "translateY(-62%) scale(.92,1.1)", offset: 0.22 }, { transform: y + " scale(1.06,.95)", offset: 0.34 }, { transform: y, offset: 0.44 }, { transform: y + " rotate(-9deg)", offset: 0.58 }, { transform: y + " rotate(9deg)", offset: 0.74 }, { transform: y + " rotate(-6deg)", offset: 0.88 }, { transform: y }], { duration: 1100, fill: "forwards", easing: "ease-out" });
  },
  play(ctx) {
    const U = KP.u;
    const a = ctx.target;
    if (!a || ctx.spk.classList.contains("out")) return; // 맞힌 뒤(친구가 나와 있을 때)는 다시 듣기 쉼
    ctx.spk.classList.remove("on");
    void ctx.spk.offsetWidth;
    ctx.spk.classList.add("on");
    KP.smartAnimals.cry(a[4]);
    ctx.after(850, () => KP.voice.say(a[3] + " " + a[3]));
  },
  next(ctx) {
    const U = KP.u;
    const lv = ctx.level;
    const self = this;
    const Z = KP.smartAnimals;
    let pool = Z.LIST.filter((a) => a[5]);
    let target = U.pick(pool.filter((a) => a !== ctx.target));
    // 3단계 판 둘 중 하나: 숨은 친구(그림자 보기)
    if (lv === 3) ctx.l3 = (ctx.l3 || 0) + 1;
    const hide = lv === 3 && ctx.l3 % 2 === 0;
    // 정답이 점토 그림이면 보기도 점토 그림이 있는 친구에서만 (그림자 판은 늘 SVG 라 모두에서)
    if (!hide && Z.hasClay(target[0])) pool = pool.filter((a) => Z.hasClay(a[0]));
    let others;
    const pickFrom = (list, k, avoid) => U.sample(list.filter((a) => a !== target && !avoid.includes(a)), k);
    if (lv === 1) {
      // 사는 곳이 모두 다른 3마리(정답 + 2) — 쉬운 보기 3개라 1단계도 열쇠 별을 받을 수 있음
      const habs = U.sample([...new Set(pool.map((a) => a[2]))].filter((h) => h !== target[2]), 2);
      others = habs.map((h) => U.pick(pool.filter((a) => a[2] === h)));
    } else if (lv === 2) {
      // 같은 곳 1마리 + 다른 곳 1마리 → 1단계보다 조금 헷갈림
      const same = pickFrom(pool.filter((a) => a[2] === target[2]), 1, []);
      others = same.concat(pickFrom(pool.filter((a) => a[2] !== target[2]), 2 - same.length, same));
    } else {
      // 같은 곳 2마리 + 1마리. 같은 곳 친구가 모자라면(바다 등) 다른 곳에서 채워 늘 보기 4개
      const same = pickFrom(pool.filter((a) => a[2] === target[2]), 2, []);
      others = same.concat(pickFrom(pool, 3 - same.length, same));
    }
    ctx.target = target;
    const list = U.shuffle([target, ...others]);
    ctx.grid.style.setProperty("--cl", list.length);
    ctx.grid.style.setProperty("--cp", 2);
    ctx.grid.classList.toggle("three", list.length === 3);
    const cls = hide ? "flat" : Z.cls(list.map((a) => a[0]));
    ctx.spk.classList.remove("out", "on", "lsNo");
    U.replay(ctx.spk.querySelector(".lsBush"), "bump"); // 새 친구가 숨는 순간 덤불이 들썩
    list.forEach((_, i) => ctx.after(i * 90 + 300, () => KP.audio.note(KP.audio.SCALE[i * 2], { inst: "marimba", dur: 0.1, vol: 0.08 })));
    ctx.spk.querySelector(".lsPop").innerHTML = "";
    ctx.grid.classList.toggle("hide", hide);
    ctx.grid.style.setProperty("--szl", ["", "", "clamp(76px,min(16vw,24vh),180px)", "clamp(76px,min(15vw,24vh),180px)", "clamp(70px,min(13vw,22vh),165px)"][list.length]);
    ctx.grid.style.setProperty("--szp", ["", "", "clamp(80px,min(34vw,17vh),190px)", "clamp(80px,min(31vw,15vh),190px)", "clamp(70px,min(29vw,14vh),180px)"][list.length]);
    const ask = "누구 소리일까요? 잘 들어 봐요!";
    const nat = (...l) => (KP.voice._natUrls && l.find((t) => KP.voice._natUrls(t))) || l[0]; // 같은 뜻 중 자연 음성(이미 있는 조각)이 있는 문장
    ctx.say("👂 " + ask, false);
    const short = ctx.round > 0; // 둘째 판부터는 짧게 묻고 바로 소리 (말이 길어 소리가 늦게 났음)
    let played = false;
    const go = () => {
      if (played || ctx.target !== target) return;
      played = true;
      self.play(ctx);
    };
    KP.voice.say(short ? "누구 소리일까요?" : ask, { onend: () => ctx.after(150, go) });
    ctx.after(short ? 1700 : 2600, go);

    const btns = ctx.choices(ctx.grid, list, {
      cls: "lsCh",
      render: (a) => Z.pic(a[0], cls) + "<span>" + a[1] + "</span>",
      right: (a) => a === target,
      wrongMsg: (a) =>
        nat(
          "이건 " + U.josa(a[1], "이에요/예요") + ". " + U.josa(a[1], "은/는") + " " + a[3] + " 다시 들어 봐요!",
          "이건 " + a[1] + "! " + U.josa(a[1], "은/는") + " " + a[3] + " 다시 들어 봐요!",
          "이건 " + a[1] + "! " + a[3] + " 다시 들어 봐요!"
        ),
      onRight: async (a, b) => {
        b.classList.add("lsYay");
        b.appendChild(U.el("span", "lsBub", a[3].split("!")[0] + "!"));
        KP.smartAnimals.cry(a[4]);
        this.pop(ctx, Z.pic(a[0], cls));
        let talk = null; // 긴 울음 말("고래! 푸우! 물을 뿜어요!")이 다음 문제 말에 잘리지 않게
        ctx.after(500, () => (talk = KP.voice.say(a[1] + "! " + a[3])));
        ctx.score.add();
        ctx.round++;
        await ctx.wait(1700);
        await Promise.race([talk, ctx.wait(2500)]);
        const big = ctx.round % 5 === 0;
        for (let i = 0; big && i < 20 && KP.voice.busy(); i++) await ctx.wait(80); // 큰 축하(칭찬 말이 나옴)만: 끝 소식이 온 뒤에도 소리가 남으면 더 기다림(최대 1.6초) — 축하 말이 "뱀! 쉬이익!" 끝을 잘랐음. 보통 판은 조용한 축하라 기다리지 않음
        const ok = await ctx.win({ big, msg: big ? "{부름} 소리 박사!" : a[1] + "!", quiet: !big });
        if (ok) self.next(ctx);
      },
    });
    // 틀리면 설명 뒤에 정답 소리를 다시 들려주기
    let again = 0;
    btns.forEach((b) => {
      if (!b.dataset.right)
        b.addEventListener("click", (e) => {
          if (KP._ghostTap(e, b)) return; // 축하 화면을 누르던 손가락을 뗀 것 — 새 보기가 저절로 '아니야' 하지 않게 (코어 보기와 같은 검사)
          if (again) ctx.cancel(again);
          // 덤불 속 친구가 '아니야' 도리도리
          ctx.spk.classList.remove("on");
          U.replay(ctx.spk, "lsNo");
          ctx.cancel(ctx.lsNoT);
          ctx.lsNoT = ctx.after(800, () => ctx.spk.classList.remove("lsNo"));
          // 3.2초 뒤, 그리고 방금 한 설명("이건 참새예요… 다시 들어 봐요!")이 끝난 뒤에 — 시간만 기다리면 설명 끝이 소리에 잘렸음
          const said = KP.voice.last,
            n = (ctx.lsAgain = (ctx.lsAgain || 0) + 1);
          again = ctx.after(3200, () => Promise.race([said, ctx.wait(2500)]).then(() => ctx._active && n === ctx.lsAgain && ctx.target === target && self.play(ctx)));
        });
    });
    ctx.hint(() => btns.find((b) => b.dataset.right), "소리를 듣고 동물을 눌러 봐요!");
  },
});
