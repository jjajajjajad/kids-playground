/* 물고기 잡기 — 점토 바닷속. 콕 누르면 뜰채로 쏙! 양동이로 풍덩~
   - 친구마다 헤엄 버릇이 다름: 물고기 휙~ 쉬고, 열대어 지그재그, 복어 부풀기, 거북이 느릿, 돌고래 펄쩍,
     문어·오징어 쭉 솟았다 스르르, 꽃게 옆걸음 뒤 만세
   - 누르기는 바다 전체가 받아 '손가락에서 가장 가까운 친구'를 고름(겹쳐도, 살짝 빗나가도 잡힘)
   - 10마리마다 축하 / 단계: 마릿수·속도
   - 3단계: '부르는 친구만 잡기' — 왼쪽 위 팻말의 친구(예: 🐢 거북이)만 양동이에(5마리마다 다른 친구로 바뀜).
     다른 친구를 누르면 뽀글 하고 도망 + 가벼운 틀림 + "복어! 거북이를 찾아요!" (자연 음성 조각)
   - 그림 assets/fish: bg-l·bg-p(배경 가로·세로), net·bucket·squid·weed·coral·shell. 나머지 친구는 assets/clay */
"use strict";
KP.game({
  id: "fish",
  icon: "🐟",
  art: "clay",
  name: "물고기 잡기",
  cat: "play",
  levels: 3,
  score: "🐟",
  setup(ctx) {
    const U = KP.u,
      A = KP.audio;
    const ART = "assets/fish/";
    const img = (n, c) => '<img class="' + (c || "e") + '" src="' + ART + n + '.webp" alt="" draggable="false">';
    KP.css("fish", `
      .fs-sea{flex:1;min-height:0;position:relative;margin:0 12px 12px;border-radius:24px;overflow:hidden;box-shadow:var(--shadow);touch-action:none;
        background:#3fc4e4 url(assets/fish/bg-l.webp) 50% 100%/cover no-repeat}
      .fs-sea.tall{background-image:url(assets/fish/bg-p.webp);background-size:100% 100%}
      .fs-sea img{pointer-events:none;-webkit-user-drag:none}
      /* 10마리마다 바다 시간이 바뀜: 한낮 → 노을 → 밤, 멀리 지나가는 큰 손님도 바뀜 */
      .fs-tint{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity 1.4s}
      .fs-tint.k1{background:linear-gradient(rgba(255,126,84,.86),rgba(255,122,140,.7) 55%,rgba(255,170,120,.12))}
      .fs-tint.k2{background:linear-gradient(rgba(16,20,92,.8),rgba(24,34,120,.62) 60%,rgba(20,26,90,.42))}
      .fs-sea.s1 .fs-tint.k1,.fs-sea.s2 .fs-tint.k2{opacity:1}
      .fs-sea.s2 .fs-ray{visibility:hidden}
      .fs-guest{position:absolute;left:100%;top:16%;width:var(--gs);height:var(--gs);pointer-events:none;opacity:.42;animation:fs-guest 24s linear 3s infinite backwards}
      .fs-sea.s2 .fs-guest{opacity:.34} /* 밤바다에서는 진해 보여 잡을 친구(돌고래)와 헷갈림 → 더 멀리 있는 듯 흐리게 */
      .fs-guest .e{width:100%;height:100%;display:block}
      .fs-guest .baby{position:absolute;left:86%;top:46%;width:46%;height:46%}
      @keyframes fs-guest{0%{transform:translate(0,0)}35%{transform:translate(calc(var(--gx)*.5),9%)}70%,100%{transform:translate(var(--gx),0)}}
      .fs-guest.hi div{animation:fs-hi .9s cubic-bezier(.3,1.4,.5,1)}
      @keyframes fs-hi{0%,100%{transform:none}25%{transform:scale(1.12,.86)}55%{transform:translateY(-9%) scale(.94,1.1) rotate(7deg)}}
      .fs-ray{position:absolute;top:-8%;width:13%;height:84%;background:linear-gradient(180deg,rgba(255,250,215,.42),rgba(255,250,215,0));-webkit-mask-image:linear-gradient(90deg,transparent,#000 45%,transparent);mask-image:linear-gradient(90deg,transparent,#000 45%,transparent);transform-origin:top;transform:rotate(-24deg);pointer-events:none;animation:fs-ray 5s ease-in-out infinite alternate}
      @keyframes fs-ray{from{opacity:.25}to{opacity:.95}}
      .fs-weed{position:absolute;height:var(--h);aspect-ratio:1;margin-left:calc(var(--h)/-2);transform-origin:50% 97%;pointer-events:none;animation:fs-weed 3.4s ease-in-out infinite alternate}
      @keyframes fs-weed{from{transform:rotate(-4deg) skewX(-3deg)}to{transform:rotate(4deg) skewX(3deg)}}
      .fs-deco{position:absolute;height:var(--h);aspect-ratio:1;margin-left:calc(var(--h)/-2);pointer-events:none}
      .fs-deco::before{content:"";position:absolute;left:8%;right:0;bottom:var(--sb,-3%);height:12%;border-radius:50%;background:radial-gradient(closest-side,rgba(110,70,20,.42),rgba(110,70,20,0))}
      .fs-weed img,.fs-deco img{position:relative;width:100%;height:100%;display:block}
      .fs-bub{position:absolute;bottom:-40px;width:var(--s);height:var(--s);border-radius:50%;pointer-events:none;
        background:radial-gradient(circle at 32% 28%,#fff 0 11%,rgba(255,255,255,.12) 24%,rgba(255,255,255,.1) 56%,rgba(255,255,255,.62) 92%,rgba(255,255,255,0) 100%);
        animation:fs-bub var(--t) linear infinite;animation-delay:var(--dl)}
      @keyframes fs-bub{0%{transform:translate(0,0)}25%{transform:translate(9px,-25vh)}50%{transform:translate(-7px,-50vh)}75%{transform:translate(7px,-75vh)}100%{transform:translate(0,-110vh)}}
      .fs-c{position:absolute;left:0;top:0;width:var(--s);height:var(--s);line-height:1;z-index:2;cursor:pointer;will-change:translate}
      .fs-c.hintGlow{position:absolute;border-radius:50%}
      .fs-i,.fs-m{width:100%;height:100%}
      .fs-i .e{width:100%;height:100%;display:block}
      .fs-c.swim .fs-m{animation:fs-swim .5s ease-in-out infinite alternate;transform-origin:30% 50%}
      @keyframes fs-swim{from{transform:rotate(-4deg) scaleX(1)}to{transform:rotate(4deg) scaleX(.95)}}
      .fs-c.puff .fs-m{animation:fs-puff 1.5s cubic-bezier(.3,1.5,.5,1)}
      @keyframes fs-puff{0%,100%{transform:scale(1)}18%{transform:scale(.9)}40%,70%{transform:scale(1.32)}55%{transform:scale(1.27)}}
      .fs-c.crab.go .fs-m{animation:fs-crab .22s ease-in-out infinite alternate}
      @keyframes fs-crab{from{transform:rotate(-6deg)}to{transform:rotate(6deg) translateY(-5%)}}
      .fs-c.crab.cheer .fs-m{animation:fs-cheer .32s ease-in-out infinite alternate;transform-origin:50% 90%}
      @keyframes fs-cheer{from{transform:scale(1.06,.93)}to{transform:scale(.95,1.1) translateY(-5%)}}
      .fs-c.crab::before{content:"";position:absolute;left:10%;right:6%;bottom:4%;height:16%;border-radius:50%;background:radial-gradient(closest-side,rgba(110,70,20,.45),rgba(110,70,20,0))}
      .fs-c.held{z-index:6}
      .fs-c.held::before{opacity:0}
      .fs-c.held .fs-m{animation:fs-held .16s ease-in-out infinite alternate!important;transform-origin:50% 50%}
      @keyframes fs-held{from{transform:rotate(-9deg) scale(1.02,.88)}to{transform:rotate(9deg) scale(.92,1.04)}}
      .fs-net{position:absolute;width:var(--n);height:var(--n);pointer-events:none;z-index:7;transform-origin:92% 92%;animation:fs-net .4s cubic-bezier(.25,1.3,.5,1) both}
      .fs-net img{width:100%;height:100%;display:block}
      @keyframes fs-net{0%{transform:translate(26%,22%) rotate(38deg);opacity:0}30%{opacity:1}60%{transform:rotate(-7deg)}100%{transform:none}}
      .fs-net.out{animation:fs-netout .3s ease-in forwards}
      @keyframes fs-netout{to{transform:translate(30%,30%) rotate(30deg);opacity:0}}
      .fs-bucket{position:absolute;right:max(10px,2%);bottom:clamp(8px,2.4%,20px);width:var(--bk);height:var(--bk);z-index:5;pointer-events:none}
      .fs-bucket::before{content:"";position:absolute;left:4%;right:-8%;bottom:-5%;height:17%;border-radius:50%;background:radial-gradient(closest-side,rgba(90,55,15,.5),rgba(90,55,15,0))}
      .fs-bucket>img{position:absolute;inset:0;width:100%;height:100%}
      .fs-water{position:absolute;left:12%;width:76%;top:9.5%;height:19%;border-radius:50%;background:radial-gradient(ellipse at 40% 30%,#c9f3ff,#58bde0 70%)}
      /* 양동이 앞벽: 같은 그림에서 앞 테두리 아래만 → 잡힌 친구가 물속에서 고개만 내밂 */
      .fs-front{clip-path:polygon(3% 17%,8% 21.5%,16% 25%,27% 27.5%,39% 28.8%,50% 29.2%,61% 28.8%,73% 27.5%,84% 25%,92% 21.5%,97% 17%,100% 17%,100% 100%,0 100%,0 17%)}
      .fs-peek{position:absolute;left:10%;right:10%;top:-20%;height:46%}
      .fs-peek .pk{position:absolute;width:62%;aspect-ratio:1;animation:fs-pk 1.1s ease-in-out infinite alternate}
      .fs-peek .pk:nth-child(1){left:0;top:0}.fs-peek .pk:nth-child(2){left:42%;top:2%;animation-delay:-.7s}.fs-peek .pk:nth-child(3){left:20%;top:12%;animation-delay:-.35s}
      .fs-peek .pk .e{width:100%;height:100%;display:block}
      @keyframes fs-pk{from{transform:translateY(6%) rotate(-7deg)}to{transform:translateY(-8%) rotate(7deg)}}
      .fs-peek .pk.gag{animation:fs-gag 1.1s cubic-bezier(.3,1.3,.5,1);z-index:2}
      @keyframes fs-gag{0%,100%{transform:none}25%,75%{transform:translateY(-72%) scale(1.18)}45%{transform:translateY(-76%) scale(1.3,1.02)}58%{transform:translateY(-70%) scale(1.08,1.22)}}
      .fs-bucket.plop{animation:fs-plop .45s cubic-bezier(.3,1.4,.5,1)}
      @keyframes fs-plop{0%{transform:none}30%{transform:translateY(3%) scale(1.09,.9)}65%{transform:scale(.97,1.05)}}
      .fs-cnt{position:absolute;left:50%;top:65%;transform:translate(-50%,-50%);z-index:3;min-width:1.75em;height:1.35em;padding:0 .3em;border-radius:.7em;background:#fff7e3;box-shadow:0 3px 0 rgba(50,90,120,.4);
        display:flex;align-items:center;justify-content:center;font-size:clamp(24px,calc(var(--bk)*.23),42px);line-height:1;color:#1f5f9c}
      .fs-want{position:absolute;left:12px;top:12px;z-index:7;display:flex;align-items:center;gap:8px;background:#fff7e3;border-radius:24px;padding:5px 18px 5px 10px;
        box-shadow:0 5px 0 #d9c39a,0 9px 12px rgba(10,60,90,.25);font-size:clamp(22px,3vw,32px);color:var(--ink);pointer-events:none}
      .fs-want[hidden]{display:none}
      .fs-want .e{width:clamp(48px,6.4vw,72px);height:clamp(48px,6.4vw,72px)}
      .fs-want.pop{animation:popBig .4s cubic-bezier(.2,1.6,.4,1)}
      .fs-c.flee .fs-m{animation:fs-flee .5s ease-out}
      @keyframes fs-flee{30%{transform:scale(.85) rotate(-12deg)}60%{transform:scale(1.05) rotate(10deg)}}
      .fs-splash{position:absolute;width:var(--p,12px);height:var(--p,12px);margin:calc(var(--p,12px)/-2);border-radius:50%;z-index:8;pointer-events:none;
        background:radial-gradient(circle at 34% 28%,#fff 0 20%,#c4f0ff 45%,#7fd0ee);animation:fs-splash var(--t,.55s) cubic-bezier(.2,.6,.5,1) forwards}
      @keyframes fs-splash{0%{transform:scale(.5)}60%{opacity:1}100%{transform:translate(var(--dx),var(--dy)) scale(1);opacity:0}}
      .fs-splash.arc{animation:fs-arcx var(--t) linear forwards}
      .fs-splash.arc::after{content:"";position:absolute;inset:0;border-radius:50%;background:inherit;animation:fs-arcy var(--t) cubic-bezier(.3,-.9,.7,1) forwards}
      .fs-splash.arc{background:none}.fs-splash.arc::after{background:radial-gradient(circle at 34% 28%,#fff 0 20%,#c4f0ff 45%,#7fd0ee)}
      @keyframes fs-arcx{to{transform:translateX(var(--dx))}}
      @keyframes fs-arcy{to{transform:translateY(var(--dy))}}
      .fs-ring{position:absolute;width:var(--p);height:var(--p);margin:calc(var(--p)/-2);border-radius:50%;border:4px solid rgba(255,255,255,.85);z-index:4;pointer-events:none;animation:fs-ring .45s ease-out forwards}
      @keyframes fs-ring{from{transform:scale(.3)}to{transform:scale(1.15);opacity:0}}
      @media (prefers-reduced-motion:reduce){.fs-ray,.fs-weed,.fs-bub{animation:none}.fs-bub,.fs-guest{display:none}}
    `);
    const sea = U.el("div", "fs-sea");
    sea.dataset.tap = "1";
    let html = '<div class="fs-ray" style="left:14%"></div><div class="fs-ray" style="left:33%;width:8%;animation-delay:-2.4s"></div>';
    html += '<div class="fs-tint k1"></div><div class="fs-tint k2"></div><div class="fs-guest"><div></div></div>';
    for (let i = 0; i < 9; i++)
      html += '<div class="fs-bub" style="left:' + U.rand(96) + "%;--s:" + (10 + U.rand(18)) + "px;--t:" + (7 + U.rand(7)) + "s;--dl:-" + U.rand(12) + 's"></div>';
    // 꾸밈: 가운데 모래밭에만 (양옆 산호는 배경에 있음)
    html += '<div class="fs-weed w1">' + img("weed") + '</div><div class="fs-weed w2">' + img("weed") + '</div><div class="fs-deco d1">' + img("coral2") + '</div><div class="fs-deco d2">' + img("shell") + '</div><div class="fs-deco d3">' + img("coral") + "</div>";
    sea.innerHTML = html;
    const bucket = U.el("div", "fs-bucket", img("bucket", "b") + '<div class="fs-water"></div><div class="fs-peek"></div>' + img("bucket", "fs-front") + '<div class="fs-cnt">0</div>');
    sea.appendChild(bucket);
    const want = U.el("div", "fs-want");
    want.hidden = true;
    sea.appendChild(want);
    ctx.wantEl = want;
    ctx.body.appendChild(sea);
    ctx.sea = sea;
    ctx.bucket = bucket;

    // [이모지, 이름, 종류, 그림이 보는 방향(-1 왼쪽, 1 오른쪽, 0 정면), 버릇, 크기]
    ctx.KINDS = [
      ["🐟", "물고기", "swim", -1, "dash", 1], ["🐠", "열대어", "swim", -1, "zig", 1], ["🐡", "복어", "swim", -1, "puff", 1], ["🐟", "물고기", "swim", -1, "dash", 1], ["🐠", "열대어", "swim", -1, "zig", 1],
      ["🐢", "거북이", "swim", -1, "slow", 1.28], ["🐬", "돌고래", "swim", -1, "leap", 1.36], ["🐙", "문어", "octo", 0, "jet", 1.1], ["🦀", "꽃게", "crab", 0, "side", 1.1], ["🦑", "오징어", "octo", 0, "jet", 1.18],
    ];
    const pic = (e) => (e === "🦑" ? img("squid") : KP.E(e)); // 오징어는 이 놀이 전용 점토 그림
    /** 바다 시간·큰 손님 차리기 (n: 축하 횟수) */
    const guest = sea.querySelector(".fs-guest");
    ctx.mood = (n) => {
      n %= 3;
      sea.classList.toggle("s1", n === 1);
      sea.classList.toggle("s2", n === 2);
      guest.firstChild.innerHTML = n === 2 ? KP.E("🐳") + KP.E("🐳", "e baby") : KP.E(n ? "🦈" : "🐳"); // 밤에는 엄마 고래와 아기 고래
      guest.style.animation = "none"; // 새 손님은 오른쪽 밖에서부터
      void guest.offsetWidth;
      guest.style.animation = "";
    };
    // 처음 나올 때 멈칫하지 않게 미리 풀어 두기
    ctx.warm = [];
    [ART + "net.webp", ART + "bucket.webp", ART + "squid.webp"].concat([...new Set(ctx.KINDS.map((k) => k[0]))].filter((e) => e !== "🦑").map((e) => KP.esrc(e))).forEach((src) => {
      const im = new Image();
      im.src = src;
      if (im.decode) im.decode().catch(() => {});
      ctx.warm.push(im);
    });

    /** 화면 크기에 맞추기: 배경 고르기, 모래 높이, 꾸밈 자리 */
    ctx.size = () => {
      const W = sea.clientWidth,
        H = sea.clientHeight;
      if (!W || !H) return;
      const tall = H > W;
      sea.classList.toggle("tall", tall);
      ctx.sand = 0.17 * (tall ? H : Math.max(H, (W * 688) / 1024)); // 모래 높이(배경 그림의 83% 아래)
      const m = Math.min(W, H);
      sea.style.setProperty("--bk", Math.round(U.clamp(m * 0.3, 104, 190)) + "px");
      const gs = Math.round(U.clamp(m * 0.62, 190, 380));
      sea.style.setProperty("--gs", gs + "px");
      sea.style.setProperty("--gx", -(W + gs + 20) + "px");
      const put = (c, x, b, h) => {
        const e = sea.querySelector("." + c);
        e.style.cssText = "left:" + x + "%;bottom:" + Math.round(b * ctx.sand) + "px;--h:" + Math.round(h) + "px" + (c === "d2" ? ";--sb:16%" : "");
      };
      put("w1", tall ? 50 : 33, 0.72, U.clamp(H * 0.27, 80, 190));
      put("w2", tall ? 61 : 67, 0.8, U.clamp(H * 0.21, 64, 150));
      put("d1", tall ? 40 : 40.5, 0.62, U.clamp(H * 0.15, 48, 104));
      put("d2", tall ? 30 : 54, tall ? 0.1 : 0.2, U.clamp(m * 0.13, 44, 84));
      put("d3", tall ? 12 : 60.5, tall ? 0.05 : 0.5, U.clamp(H * (tall ? 0.1 : 0.17), 52, 116));
      // 화면을 돌렸을 때: 밖으로 나간 친구를 안으로
      (ctx.fish || []).forEach((f) => {
        if (f.dead) return;
        f.x = U.clamp(f.x, -f.s, W);
        if (f.kind === "crab") f.y = ctx.crabY(f.s);
        else {
          f.y = U.clamp(f.y, 20, Math.max(20, ctx.floor(f.s)));
          if (f.y0 != null) f.y0 = f.yT = f.y;
        }
        ctx.place(f);
      });
    };
    ctx.floor = (s) => sea.clientHeight - Math.min(ctx.sand * 0.75, 90) - s; // 헤엄치는 친구가 내려오는 가장 낮은 자리
    ctx.crabY = (s) => sea.clientHeight - Math.max(ctx.sand * 0.42, 14) - s;
    addEventListener("resize", () => ctx._active && requestAnimationFrame(ctx.size));

    // 바다 전체가 누름을 받아 손가락에서 가장 가까운 친구를 고름 (겹쳐도 · 살짝 빗나가도)
    ctx.fast(sea, (e) => {
      const r = sea.getBoundingClientRect(),
        x = e.clientX - r.left,
        y = e.clientY - r.top;
      // 누르는 범위(친구 크기 대비): 1·2단계는 넉넉히, 3단계는 몸통만 — 그림이 커진 만큼 골라 잡기가 예전보다 쉬워지지 않게
      const HIT = [0.66, 0.6, 0.5][ctx.level - 1];
      let best = null,
        bd = 1;
      for (const f of ctx.fish || []) {
        if (f.dead) continue;
        const d = Math.hypot(x - f.x - f.s / 2, y - f.y - f.s / 2) / Math.max(f.s * HIT, 50);
        if (d > 1) continue;
        const q = d - (ctx.target && f.name === ctx.target[1] ? 0.45 : 0); // 부르는 친구와 겹쳐 있으면 부르는 친구부터
        if (q < bd) (bd = q), (best = f);
      }
      if (best) return ctx.catchIt(best);
      // 멀리 지나가는 큰 손님: 콕 누르면 꿀렁 + 물방울 푸우 (잡히지는 않음)
      const g = guest.getBoundingClientRect(),
        gx = e.clientX - g.left,
        gy = e.clientY - g.top;
      if (gx > 0 && gy > g.height * 0.1 && gx < g.width && gy < g.height * 0.9) {
        if (guest.classList.contains("hi")) return;
        guest.classList.add("hi");
        ctx.after(900, () => guest.classList.remove("hi"));
        A.tone(150, { to: 330, dur: 0.5, vol: 0.16, type: "sine" });
        A.sfx("bubble");
        ctx.drops(g.left - r.left + g.width * 0.4, g.top - r.top + g.height * 0.2, 9, g.width * 0.42, 1);
        return;
      }
      // 빈 물: 물방울만 뽀글
      if (performance.now() - (ctx.lastPop || 0) < 120) return;
      ctx.lastPop = performance.now();
      A.tone(420, { to: 900, dur: 0.09, vol: 0.06, type: "sine" });
      ctx.drops(x, y, 4, 34, 0);
    });
    /** 물방울 튀기기: n개를 r px 만큼 (up 1: 위쪽 반원으로) */
    ctx.drops = (x, y, n, r, up) => {
      for (let i = 0; i < n; i++) {
        const d = U.el("div", "fs-splash");
        const a = up ? Math.PI + ((i + 0.5) / n) * Math.PI : (i / n) * Math.PI * 2 + 0.4;
        const q = r * U.randf(0.75, 1.2);
        d.style.cssText = "left:" + x + "px;top:" + y + "px;--p:" + Math.round(U.randf(8, 18)) + "px;--dx:" + Math.round(Math.cos(a) * q) + "px;--dy:" + Math.round(Math.sin(a) * q * (up ? 1.4 : 1)) + "px";
        sea.appendChild(d);
        ctx.after(570, () => d.remove());
      }
    };

    ctx.spawn = (fromInside, slot) => {
      const W = sea.clientWidth,
        H = sea.clientHeight;
      const lv = ctx.level;
      let k = U.pick(ctx.KINDS);
      // 3단계: 부르는 친구가 절반쯤 나오게 (화면에 하나도 없으면 꼭)
      const tg = ctx.target;
      if (tg && (Math.random() < 0.5 || !ctx.fish.some((f) => !f.dead && f.name === tg[1]))) k = tg;
      if (k[2] === "crab" && ctx.fish.some((f) => f.kind === "crab")) k = ctx.KINDS[0]; // 꽃게는 한 마리씩
      const base = U.clamp(Math.min(W, H) * [0.27, 0.24, 0.2][lv - 1], 84, 158); // 최소 84 → 0.94배여도 79px. 3단계는 일곱이 한꺼번에 나와 0.23 이면 서로 많이 겹침
      const s = Math.round(base * k[5] * U.randf(0.94, 1.06));
      const el = U.el("div", "fs-c " + k[2], '<div class="fs-i"><div class="fs-m">' + pic(k[0]) + "</div></div>");
      el.style.setProperty("--s", s + "px");
      el.dataset.tap = "1";
      const dir = Math.random() < 0.5 ? 1 : -1;
      const sp = [55, 80, 125][lv - 1] * U.randf(0.8, 1.2) * (W / 1000 + 0.5);
      // 3단계: 위아래로 더 크게 출렁이며 헤엄 (누르기 조금 더 어렵게)
      const amp = lv === 3 ? U.randf(22, 42) : U.randf(10, 30);
      const f = { el, s, kind: k[2], face: k[3], name: k[1], habit: k[4], pic: pic(k[0]), dir, sp, ph: Math.random() * 6.28, amp, tilt: 0, dead: false, t: 0, boost: 0 };
      const top = ctx.target ? 60 : 24,
        bottom = Math.max(top, ctx.floor(s));
      if (f.kind === "crab") {
        f.y = ctx.crabY(s);
        f.x = fromInside ? U.randf(0, W - s) : dir > 0 ? -s : W;
        f.sp *= 0.6;
      } else if (f.kind === "octo") {
        f.x = U.randf(s * 0.3, W - 1.3 * s);
        f.y = fromInside ? U.randf(top, bottom) : H;
        f.vx = dir * f.sp * 0.4;
        f.vy = -f.sp * 0.5;
      } else {
        f.x = fromInside ? U.randf(0, W - s) : dir > 0 ? -s : W;
        f.y0 = U.randf(top, Math.max(top, bottom - amp));
        f.yT = f.y0;
        f.y = f.y0;
      }
      // 처음 셋은 화면을 셋으로 나눠 하나씩 (한쪽에 몰려 가운데가 비지 않게)
      if (slot != null) f.x = U.clamp((W * (slot + U.randf(0.25, 0.75))) / 3 - s / 2, 4, W - s - 4);
      sea.insertBefore(el, bucket);
      f.in = el.firstChild;
      f.sq = 1;
      ctx.fish.push(f);
      ctx.place(f);
    };

    ctx.place = (f) => {
      f.el.style.translate = f.x.toFixed(1) + "px " + f.y.toFixed(1) + "px"; // left/top 대신 (다시 칠하지 않고 옮기기만)
      const goingRight = (f.vx != null ? f.vx : f.dir) > 0;
      const flip = f.face !== 0 && (goingRight ? f.face < 0 : f.face > 0) ? -1 : 1;
      // 뒤집힌 친구는 기울기도 거울처럼. 문어·오징어는 솟을 때 길쭉, 가라앉을 때 넓적
      f.in.style.transform = "rotate(" + f.tilt.toFixed(1) + "deg) scale(" + (flip * (2 - f.sq)).toFixed(3) + "," + f.sq.toFixed(3) + ")";
    };

    ctx.catchIt = (f) => {
      if (f.dead) return;
      // 3단계: 부르는 친구가 아니면 뽀글 하고 쌩 도망 (가벼운 틀림, 1번은 봐줌)
      if (ctx.target && f.name !== ctx.target[1]) {
        if (f.fled) return;
        f.fled = true;
        f.boost = 2.6;
        U.replay(f.el, "flee");
        ctx.after(520, () => f.el.classList.remove("flee"));
        ctx.drops(f.x + f.s / 2, f.y + f.s / 2, 5, f.s * 0.6, 0);
        A.sfx("bubble");
        ctx.miss(null, f.name + "! " + U.josa(ctx.target[1], "을/를") + " 찾아요!", { soft: true });
        return;
      }
      // 3단계: 헤엄치는 친구는 가끔(한 번만) 쌩~ 하고 살짝 도망 → 한 번 더 콕 (벌 없음, 다음 콕은 꼭 잡힘)
      // 2단계도 아주 가끔 (2단계 0.15 / 3단계 0.4)
      const dodge = [0, 0.15, 0.4][ctx.level - 1];
      if (f.kind === "swim" && !f.dodged && Math.random() < dodge) {
        f.dodged = true;
        f.boost = 2.4; // 잠깐 빨라짐 (점점 원래 속도로)
        const top = 30,
          bottom = Math.max(top, ctx.floor(f.s) - f.amp);
        f.yT = U.clamp(f.y0 + (Math.random() < 0.5 ? -1 : 1) * U.randf(0.5, 0.9) * f.s, top, bottom);
        U.replay(f.el, "flee");
        ctx.after(520, () => f.el.classList.remove("flee"));
        A.sfx("bubble");
        A.tone(500, { to: 1300, dur: 0.18, vol: 0.1, type: "triangle" });
        // 물방울 퐁퐁
        ctx.drops(f.x + f.s / 2, f.y + f.s / 2, 5, f.s * 0.55, 0);
        if (!ctx.dodgeTalk || performance.now() - ctx.dodgeTalk > 4000) {
          ctx.dodgeTalk = performance.now();
          KP.voice.say(U.pick(["어? 한 번 더!", "한 번 더!"]));
        }
        return;
      }
      f.dead = true;
      // 뜰채: 그림에서 둥근 테 가운데가 (36%, 36%), 테 지름이 70% → 친구를 테 안에 담음
      const n = Math.round((f.s * 1.22) / 0.7),
        net = U.el("div", "fs-net", img("net"));
      const mx = f.x + f.s / 2,
        my = f.y + f.s / 2;
      net.style.cssText = "--n:" + n + "px;left:" + Math.round(mx - n * 0.36) + "px;top:" + Math.round(my - n * 0.36) + "px";
      f.el.classList.remove("puff", "flee", "go", "cheer", "hintGlow");
      f.el.classList.add("held");
      ctx.sea.appendChild(net);
      const ring = U.el("div", "fs-ring");
      ring.style.cssText = "left:" + mx + "px;top:" + my + "px;--p:" + Math.round(f.s * 1.5) + "px";
      ctx.sea.appendChild(ring);
      ctx.after(460, () => ring.remove());
      ctx.drops(mx, my, 7, f.s * 0.85, 0);
      A.sfx("water");
      A.tone(300, { to: 900, dur: 0.15, vol: 0.12 });
      if (ctx.count % 2 === 0) KP.voice.say(U.josa(f.name, "을/를") + " 잡았다!");
      else KP.voice.say(U.pick(["잡았다!", "뜰채로 쏙!", f.name + "!"]));
      ctx.after(380, () => {
        const sr = ctx.sea.getBoundingClientRect(),
          br = ctx.bucket.getBoundingClientRect();
        const bx = br.left - sr.left + br.width / 2,
          by = br.top - sr.top + br.height * 0.16;
        const dx = bx - mx,
          dy = by - my,
          up = Math.max(-my + f.s * 0.3, Math.min(dy, 0) - f.s * 0.9); // 화면 위로 넘치지 않는 만큼만 솟기
        net.classList.add("out");
        ctx.after(320, () => net.remove());
        A.sfx("whoosh");
        const spin = dx > 0 ? 1 : -1;
        const an = f.el.animate(
          [
            { transform: "translate(0,0) scale(1) rotate(0deg)", easing: "cubic-bezier(.2,.6,.5,1)" },
            { transform: "translate(" + dx * 0.55 + "px," + up + "px) scale(.92) rotate(" + spin * 190 + "deg)", easing: "cubic-bezier(.5,0,.8,.5)" },
            { transform: "translate(" + dx + "px," + dy + "px) scale(.45) rotate(" + spin * 360 + "deg)" },
          ],
          { duration: 680, fill: "forwards" }
        );
        an.onfinish = () => {
          if (ctx.fish.indexOf(f) < 0) return; // 날아가는 사이 나갔다 다시 온 판 → 새 판에 세지 않음
          f.gone = true;
          f.el.remove();
          ctx.inBucket(f, bx, by);
        };
      });
    };

    ctx.inBucket = (f, x, y) => {
      if (!ctx._active) return;
      A.noise({ dur: 0.3, vol: 0.14, bp: 1200, bpTo: 400, q: 1 });
      A.note("C6", { inst: "bell", dur: 0.3, vol: 0.1, when: 0.05 });
      ctx.drops(x, y, 9, 62, 1);
      ctx.count++;
      ctx.score.add();
      U.$(".fs-cnt", ctx.bucket).textContent = ctx.count;
      U.replay(ctx.bucket, "plop");
      const peek = U.$(".fs-peek", ctx.bucket);
      ctx.peekList.push(f.pic);
      peek.innerHTML = ctx.peekList
        .slice(-3)
        .map((h) => '<div class="pk">' + h + "</div>")
        .join("");
      if (ctx.count === 1 || ctx.count % 4 === 0) ctx.after(260, () => ctx.gag());
      // 3단계: 5마리마다 부르는 친구 바꾸기 (10마리 축하 때는 축하 뒤에)
      if (ctx.target && ctx.count % 5 === 0 && ctx.count % 10 !== 0) ctx.pickTarget();
      if (ctx.count % 10 === 0) {
        ctx.ms++;
        const big = ctx.ms % 3 === 0;
        // 1·2단계: 누르면 잡히는 진행형(틀림 없음) → 열쇠 별 없음. 3단계는 '골라 잡기' 판이라 별 대상(가벼운 틀림 2번부터 별 없음)
        if (!ctx.target) ctx.noStar();
        ctx.after(1, () => ctx.pickTarget()); // 축하 뒤 다른 친구로
        ctx.win({ big, msg: big ? "{부름} 낚시왕!" : ctx.count + "마리 잡았다!", say: big ? "" : ctx.count <= 100 ? KP.u.numSino(ctx.count) + "! 잡았다!" : "잡았다!" }).then((ok) => ok && (ctx.mood(ctx.ms), ctx.setHint()));
      }
    };

    /** 웃긴 순간: 방금 잡힌 친구가 양동이에서 쑥 올라와 물을 푸우~ (놀이는 멈추지 않음) */
    ctx.gag = () => {
      const pk = ctx.bucket.querySelector(".pk:last-child");
      if (!pk || KP.celebrating) return;
      pk.classList.add("gag");
      A.tone(260, { to: 620, dur: 0.22, vol: 0.12, type: "triangle" });
      const bw = ctx.bucket.clientWidth,
        x = ctx.bucket.offsetLeft + bw * 0.42,
        y = ctx.bucket.offsetTop - bw * 0.16;
      for (let i = 0; i < 9; i++)
        ctx.after(330 + i * 45, () => {
          if (i === 0) A.noise({ dur: 0.45, vol: 0.12, bp: 2200, bpTo: 900, q: 1 });
          const d = U.el("div", "fs-splash arc");
          d.style.cssText = "left:" + x + "px;top:" + y + "px;--p:" + Math.round(U.randf(9, 17)) + "px;--t:.7s;--dx:" + Math.round(-bw * U.randf(0.9, 1.35)) + "px;--dy:" + Math.round(bw * 0.95) + "px";
          ctx.sea.appendChild(d);
          ctx.after(690, () => d.remove());
        });
      ctx.after(1120, () => pk.classList.remove("gag"));
    };

    /** 3단계 부르는 친구 정하기 (1·2단계는 없음) — 바로 앞과 다른 친구, 같은 그림 두 번 든 것(물고기·열대어)은 한 번만 */
    ctx.pickTarget = (q) => {
      if (!ctx._active) return;
      if (ctx.level < 3) {
        ctx.target = null;
        ctx.wantEl.hidden = true;
        return;
      }
      const kinds = ctx.KINDS.filter((k, i) => ctx.KINDS.findIndex((q) => q[1] === k[1]) === i && (!ctx.target || k[1] !== ctx.target[1]));
      const t = (ctx.target = U.pick(kinds));
      ctx.wantEl.innerHTML = pic(t[0]) + "<span>" + t[1] + "</span>";
      ctx.wantEl.hidden = false;
      U.replay(ctx.wantEl, "pop");
      if (!KP.celebrating) ctx.setHint();
      if (!KP.celebrating) ctx.say(t[0] + " " + U.josa(t[1], "을/를") + " 찾아요!", true, { queue: !!q }); // q: 시작 안내 뒤 첫 번째 — 안내를 자르지 않게 줄 세움
      else ctx.after(2600, () => ctx._active && ctx.target === t && ctx.say(t[0] + " " + U.josa(t[1], "을/를") + " 찾아요!"));
    };
    // 손가락 힌트: 축하(ctx.win)가 힌트를 지우므로 축하가 끝나면 다시 설정 (진행형 놀이)
    // 3단계는 부르는 친구(정답)를 가리킴 → 가리킨 판은 열쇠 별 없음(answer)
    ctx.setHint = () =>
      ctx.hint(
        () => {
          const W = ctx.sea.clientWidth;
          const f = ctx.fish.find((f) => !f.dead && f.x > 20 && f.x < W - f.s - 20 && (!ctx.target || f.name === ctx.target[1]));
          return f && f.el;
        },
        ctx.target ? U.josa(ctx.target[1], "을/를") + " 찾아요!" : "헤엄치는 친구를 콕 눌러요!",
        ctx.target ? { answer: true } : undefined
      );

    ctx.frame = (dt, now) => {
      const t = now / 1000;
      const W = ctx.sea.clientWidth;
      const lv = ctx.level;
      const want = [4, 6, 7][lv - 1];
      const alive = ctx.fish.filter((f) => !f.dead);
      ctx.spawnT -= dt;
      if (alive.length < want && ctx.spawnT <= 0) {
        ctx.spawn(false);
        ctx.spawnT = 0.6;
      }
      for (const f of alive) {
        f.t += dt;
        const top = ctx.target ? 60 : 16,
          low = Math.max(top, ctx.floor(f.s));
        if (f.kind === "crab") {
          // 옆걸음 → 멈춰서 집게 만세 → 다시 (가끔 반대로)
          f.rest = (f.rest == null ? U.randf(1.5, 3) : f.rest) - dt;
          if (f.rest < 0) {
            f.stop = !f.stop;
            f.rest = f.stop ? 0.9 : U.randf(1.4, 3);
            if (!f.stop && Math.random() < 0.35) f.dir *= -1;
          }
          if (f.shown !== !!f.stop) {
            f.shown = !!f.stop;
            f.el.classList.toggle("cheer", f.shown);
            f.el.classList.toggle("go", !f.shown);
          }
          if (!f.stop) f.x += f.dir * f.sp * 1.3 * dt;
          if (f.x < -f.s * 1.2 || f.x > W + f.s * 0.2) f.gone = true;
        } else if (f.kind === "octo") {
          // 쭉! 솟고 스르르 가라앉기
          const c = (f.t * 0.62 + f.ph) % 1,
            jet = c < 0.32 ? Math.sin((c / 0.32) * Math.PI) : 0;
          f.sq += ((jet > 0.05 ? 1 + jet * 0.16 : 0.95) - f.sq) * Math.min(1, dt * 12);
          f.x += f.vx * (0.5 + jet * 2.4) * dt;
          f.lift = f.lift == null ? -1 : f.lift; // -1 올라가는 중, 1 내려가는 중
          f.y += (f.lift < 0 ? -jet * f.sp * 2.3 + f.sp * 0.12 : f.sp * 0.42 - jet * f.sp * 0.8) * dt;
          if (f.y < top) f.lift = 1;
          if (f.y > low && f.t > 3) f.lift = -1;
          if (f.x < 0) f.vx = Math.abs(f.vx);
          if (f.x > W - f.s) f.vx = -Math.abs(f.vx);
          f.tilt += ((f.vx > 0 ? 1 : -1) * (6 + jet * 12) - f.tilt) * Math.min(1, dt * 5);
          if (f.t > 14) {
            f.sp += dt * 160; // 다 놀았으면 위로 쭉 (예전엔 제자리에서 뿅 사라졌음)
            f.y -= f.sp * dt;
            if (f.y < -f.s * 1.2) f.gone = true;
          }
        } else {
          let k = 1,
            w = 1.6,
            a = f.amp,
            lean = 0.5;
          if (f.habit === "dash") k = 0.5 + 1.7 * Math.pow(Math.max(0, Math.sin(t * 1.9 + f.ph)), 2); // 휙~ 쉬고 휙~
          else if (f.habit === "zig") (w = 2.7), (a = f.amp * 1.15), (lean = 0.8);
          else if (f.habit === "slow") (k = 0.62 + 0.25 * Math.sin(t * 2.2 + f.ph)), (w = 0.9);
          else if (f.habit === "leap") (k = 1.25), (w = 2.1), (a = f.amp * 1.9), (lean = 0.75);
          else if (f.habit === "puff") {
            f.rest = (f.rest == null ? U.randf(0.8, 3) : f.rest) - dt;
            k = f.rest < -0.1 ? 0.15 : 0.8;
            if (f.rest < 0 && !f.big) (f.big = true), f.el.classList.add("puff");
            if (f.rest < -1.5) (f.rest = U.randf(2.2, 4)), (f.big = false), f.el.classList.remove("puff");
          }
          f.k = (f.k == null ? k : f.k) + (k - (f.k == null ? k : f.k)) * Math.min(1, dt * 6);
          const v = f.dir * f.sp * (f.k + f.boost);
          f.x += v * dt;
          f.boost *= Math.pow(0.15, dt);
          f.y0 += (f.yT - f.y0) * Math.min(1, dt * 7);
          const y = U.clamp(f.y0 + Math.sin(t * w + f.ph) * a, 6, low + 12),
            slope = (Math.atan2(Math.cos(t * w + f.ph) * a * w, Math.max(60, Math.abs(v))) * 180) / Math.PI;
          f.y = y;
          f.tilt = U.clamp(slope * lean, -26, 26) * f.dir; // 가는 쪽으로 고개 들고 숙이기
          if ((f.dir > 0 && f.x > W + 10) || (f.dir < 0 && f.x < -f.s - 10)) f.gone = true;
        }
        if (f.gone) {
          f.dead = true;
          f.el.remove();
          continue;
        }
        ctx.place(f);
      }
      ctx.fish = ctx.fish.filter((f) => !f.gone);
    };
  },
  start(ctx) {
    ctx.sea.querySelectorAll(".fs-c,.fs-splash,.fs-net,.fs-ring").forEach((e) => e.remove());
    ctx.fish = [];
    ctx.count = 0;
    ctx.ms = 0;
    ctx.peekList = [];
    ctx.mood(0);
    ctx.spawnT = 0.5;
    KP.u.$(".fs-cnt", ctx.bucket).textContent = "0";
    KP.u.$(".fs-peek", ctx.bucket).innerHTML = "";
    ctx.target = null;
    ctx.wantEl.hidden = true;
    ctx.say("헤엄치는 친구를 콕! 뜰채로 잡아서 양동이에 쏙! 🪣");
    if (ctx.level === 3) ctx.after(2600, () => ctx.pickTarget(true));
    requestAnimationFrame(() => {
      ctx.size();
      for (let i = 0; i < 3; i++) ctx.spawn(true, i);
      ctx.loop((dt, now) => {
        // 안전망: 힌트가 어디서든 지워졌으면(축하 등) 다시 걸기
        if (!ctx._hint && !KP.celebrating) ctx.setHint();
        ctx.frame(dt, now);
      });
    });
    ctx.setHint();
  },
});
