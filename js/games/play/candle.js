/* 생일 촛불 끄기 — 오늘의 주인공 동물 친구 생일! 케이크 위 촛불을 콕 눌러 후~
   - 일렁이는 불꽃, 끄면 바람 소리 + 연기 모락모락
   - 다 끄면 생일 축하 노래 + "○○야 생일 축하해!"
   - 판마다 케이크 맛(색)이 바뀌고, 놀이도 바뀜(round % 3): 그냥 촛불 → 케이크 꾸미기(동그라미를 콕) 먼저 → 노래 뒤 선물 상자 열기
   1단계: 촛불 3~5개, 끌 때마다 같이 세기 (아무거나) / 2단계: 4개 + '숫자 촛불' — 촛불마다 1~4 숫자(자리는 섞임), 1부터 차례로 후~
   3단계: 5개 숫자 촛불 + 장난꾸러기 촛불 2개가 한 번씩 다시 켜짐(다시 켜진 건 아무 때나 후~)
   - 차례가 아닌 촛불은 흔들흔들 + "다음은 둘!"(가벼운 틀림, 1번은 봐줌) → 2·3단계는 열쇠 별 대상
   - 촛불은 한 개당 76px 간격 이상(유아 손가락) — 넓은 화면은 케이크를 옆으로 길게, 좁은 폰은 2층(아래층 앞줄·위층 뒷줄)에 엇갈려 꽂음
   - 노래는 2판에 한 번 전곡, 나머지는 앞 두 소절만(판 사이 기다림 줄이기) */
"use strict";
KP.game({
  id: "candle",
  icon: "🎂",
  name: "생일 촛불 끄기",
  cat: "play",
  levels: 3,
  score: "🎂",
  setup(ctx) {
    const U = KP.u;
    KP.css("candle", `
      .cd-room{flex:1;min-height:0;position:relative;margin:0 12px 12px;border-radius:24px;overflow:hidden;box-shadow:var(--shadow);
        background:radial-gradient(circle at 50% 40%,#fff6e8,#ffe2ec 70%,#f7cde0);display:flex;flex-direction:column;align-items:center;justify-content:flex-end;transition:filter .8s}
      .cd-room.dark{filter:brightness(.82) saturate(.9)}
      .cd-flags{position:absolute;left:0;right:0;top:0;height:clamp(40px,8vh,64px);display:flex;justify-content:space-around;pointer-events:none}
      .cd-flags::before{content:"";position:absolute;left:-5%;right:-5%;top:6px;height:30px;border-bottom:3px solid #c98ab0;border-radius:0 0 50% 50%}
      .cd-flags i{width:clamp(22px,3.4vw,38px);height:clamp(28px,4.4vw,48px);clip-path:polygon(0 0,100% 0,50% 100%);margin-top:clamp(10px,2vh,18px);background:var(--c)}
      .cd-banner{position:absolute;top:clamp(46px,9vh,74px);left:14px;font-size:clamp(22px,3.6vw,36px);color:#fff;background:#ff6fb5;padding:4px 22px;border-radius:999px;
        box-shadow:0 5px 0 #d0377f;white-space:nowrap;z-index:2}
      .cd-wrap{position:relative;width:var(--cw,var(--ck));margin-bottom:clamp(10px,3vh,30px)}
      .cd-hero{position:absolute;left:50%;bottom:calc(var(--ck)*.8);width:calc(var(--ck)*.5);height:calc(var(--ck)*.5);margin-left:calc(var(--ck)*-.25);font-size:calc(var(--ck)*.5);line-height:1;z-index:0}
      .cd-hero .e{width:100%;height:100%;display:block}
      .cd-hero.happy{animation:cd-happy .5s ease-in-out infinite alternate}
      @keyframes cd-happy{from{transform:rotate(-5deg) translateY(0)}to{transform:rotate(5deg) translateY(-8px)}}
      .cd-hat{position:absolute;left:58%;top:-26%;width:30%;height:40%;transform:rotate(18deg);z-index:1;
        background:repeating-linear-gradient(135deg,#ffd84a 0 10px,#ff6fb5 10px 20px);clip-path:polygon(50% 0,100% 100%,0 100%)}
      .cd-hat::after{content:"";position:absolute}
      .cd-pom{position:absolute;left:calc(58% + 15% - 9%);top:-34%;width:18%;height:18%;border-radius:50%;background:#fff;box-shadow:0 0 0 3px #ffd84a;transform:rotate(18deg);z-index:2}
      .cd-cake{position:relative;z-index:1;width:100%;height:calc(var(--ck)*.62)}
      .cd-plate{position:absolute;left:-6%;right:-6%;bottom:-4%;height:16%;border-radius:50%;background:linear-gradient(#fff,#dfe3ef);box-shadow:0 6px 0 rgba(0,0,0,.08)}
      .cd-t1{position:absolute;left:4%;right:4%;bottom:4%;height:46%;border-radius:18px;background:linear-gradient(90deg,var(--k1,#f39ac0),var(--k2,#ffc3dc) 40%,var(--k1,#f39ac0))}
      .cd-t2{position:absolute;left:12%;right:12%;bottom:47%;height:34%;border-radius:16px;background:linear-gradient(90deg,var(--k3,#fff1d6),var(--k4,#fffaf0) 40%,var(--k3,#f6e2bd))}
      .cd-drip{position:absolute;left:0;right:0;top:0;height:42%;border-radius:16px 16px 0 0;
        background:radial-gradient(circle at 10% 100%,var(--f) 0 9%,transparent 9.5%) 0 0/20% 100% repeat-x,linear-gradient(var(--f),var(--f)) 0 0/100% 62% no-repeat}
      .cd-t1 .cd-drip{--f:var(--d1,#fff)}
      .cd-t2 .cd-drip{--f:var(--d2,#ff8ac0)}
      /* 케이크 꾸미기: 아래층 동그라미 자리 3개 */
      .cd-tops{position:absolute;left:4%;right:4%;bottom:4%;height:46%;display:flex;justify-content:space-evenly;align-items:center;z-index:4;pointer-events:none}
      .cd-top{position:relative;width:clamp(56px,calc(var(--ck)*.2),88px);aspect-ratio:1;border-radius:50%;border:4px dashed #fff;background:rgba(255,255,255,.45);box-sizing:border-box;pointer-events:auto;cursor:pointer;font-size:clamp(40px,calc(var(--ck)*.15),66px);line-height:1;display:flex;align-items:center;justify-content:center}
      .cd-top::before{content:"";position:absolute;inset:-12px}
      .cd-top.on{border-color:transparent;background:none;pointer-events:none}
      .cd-top.on .e{animation:popBig .4s cubic-bezier(.2,1.6,.4,1)}
      /* 선물 상자 */
      .cd-gift{position:absolute;left:76%;top:46%;width:clamp(130px,30vmin,230px);aspect-ratio:1;transform:translate(-50%,-50%);z-index:8;cursor:pointer;font-size:clamp(110px,26vmin,200px);line-height:1;display:flex;align-items:center;justify-content:center}
      .cd-gift>span{display:block;animation:cd-happy .5s ease-in-out infinite alternate}
      .cd-gift.open>span{animation:popBig .5s cubic-bezier(.2,1.6,.4,1)}
      .cd-gift.open::before{content:"";position:absolute;inset:-22%;border-radius:50%;background:radial-gradient(circle,#fff 0 45%,rgba(255,240,170,0) 70%);z-index:-1}
      .cd-dots{position:absolute;left:6%;right:6%;bottom:14%;height:30%;background:radial-gradient(circle,#ff5b6e 0 3px,transparent 4px) 0 0/24px 20px,radial-gradient(circle,#3aa0ff 0 3px,transparent 4px) 12px 10px/24px 20px}
      .cd-berry{position:absolute;bottom:72%;font-size:calc(var(--ck)*.09);line-height:1;z-index:3}
      .cd-candles{position:absolute;inset:0;z-index:2;pointer-events:none}
      .cd-c{position:absolute;bottom:78%;height:calc(var(--ck)*.42);min-width:64px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;cursor:pointer;pointer-events:auto;z-index:2}
      .cd-c.front{bottom:50%;height:calc(var(--ck)*.3);z-index:3}
      .cd-c::before{content:"";position:absolute;left:0;right:0;top:-12px;bottom:0}
      .cd-c.hintGlow{border-radius:20px}
      .cd-stick{width:calc(var(--ck)*.055);height:48%;border-radius:5px 5px 2px 2px;background:repeating-linear-gradient(160deg,var(--c1) 0 7px,#fff 7px 12px);box-shadow:inset -3px 0 0 rgba(0,0,0,.08)}
      .cd-wick{width:3px;height:6%;background:#4a3a2a;border-radius:2px}
      .cd-fl{position:absolute;left:50%;bottom:52%;width:calc(var(--ck)*.06);height:34%;margin-left:calc(var(--ck)*-.03);transform-origin:50% 100%;transition:transform .35s,opacity .35s}
      .cd-glow{position:absolute;left:50%;top:50%;width:260%;height:220%;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(circle,rgba(255,220,120,.6),rgba(255,200,80,0) 65%);animation:cd-glow 1.2s ease-in-out infinite alternate}
      .cd-flame{position:absolute;inset:0;border-radius:50% 50% 50% 50%/62% 62% 38% 38%;background:radial-gradient(ellipse at 50% 72%,#fff 0 18%,#fff2a0 30%,#ffb020 60%,#ff6a2e 85%);
        animation:cd-flick .18s ease-in-out infinite alternate;transform-origin:50% 100%}
      @keyframes cd-flick{from{transform:scale(1,1) skewX(-3deg)}to{transform:scale(.92,1.08) skewX(4deg)}}
      @keyframes cd-glow{to{opacity:.6;transform:translate(-50%,-50%) scale(.9)}}
      .cd-c.out .cd-fl{transform:scale(.1,0);opacity:0}
      .cd-c.blow .cd-fl{transform:skewX(-35deg) scale(.7,.8)}
      .cd-smoke{position:absolute;left:50%;bottom:58%;width:22px;height:22px;margin-left:-11px;border-radius:50%;background:rgba(150,150,165,.55);pointer-events:none;filter:blur(2px);
        animation:cd-smoke 1.6s ease-out forwards;animation-delay:var(--dl)}
      @keyframes cd-smoke{0%{transform:translate(0,0) scale(.4);opacity:.8}50%{transform:translate(var(--dx),-50px) scale(1.2)}100%{transform:translate(calc(var(--dx)*-1),-110px) scale(1.8);opacity:0}}
      .cd-num{position:absolute;left:50%;bottom:6%;width:clamp(30px,calc(var(--ck)*.11),44px);height:clamp(30px,calc(var(--ck)*.11),44px);margin-left:calc(clamp(30px,calc(var(--ck)*.11),44px)*-.5);
        border-radius:50%;background:#fff;color:#c2185b;box-shadow:0 0 0 3px var(--c1),0 3px 0 rgba(0,0,0,.15);display:flex;align-items:center;justify-content:center;
        font-size:clamp(20px,calc(var(--ck)*.08),30px);line-height:1;pointer-events:none;z-index:4}
      .cd-c.out .cd-num{opacity:.45}
      .cd-c.nope{animation:cd-nope .4s}
      @keyframes cd-nope{25%{transform:rotate(-8deg)}75%{transform:rotate(8deg)}}
      .cd-hoo{position:absolute;left:50%;bottom:100%;transform:translateX(-50%);font-size:clamp(20px,3vw,30px);color:#4a7ab8;text-shadow:0 0 6px #fff,0 0 3px #fff;white-space:nowrap;pointer-events:none;z-index:5;animation:cd-hoo .8s ease-out forwards}
      @keyframes cd-hoo{from{opacity:0;transform:translate(10%,10px)}30%{opacity:1}to{opacity:0;transform:translate(-90%,-10px)}}
      .cd-note{position:absolute;font-size:clamp(26px,4vw,42px);pointer-events:none;animation:cd-note 2s ease-out forwards;z-index:4}
      @keyframes cd-note{to{transform:translate(var(--dx),-160px) rotate(20deg);opacity:0}}
    `);
    const room = U.el("div", "cd-room");
    const COLS = ["#ff5b6e", "#ffc531", "#3fd17a", "#33b7ff", "#8a63ee", "#ff7ac6"];
    room.innerHTML = '<div class="cd-flags">' + Array.from({ length: 12 }, (_, i) => '<i style="--c:' + COLS[i % COLS.length] + '"></i>').join("") + '</div><div class="cd-banner"></div>';
    const wrap = U.el("div", "cd-wrap");
    wrap.innerHTML =
      '<div class="cd-hero"><span class="hero"></span><div class="cd-hat"></div><div class="cd-pom"></div></div>' +
      '<div class="cd-cake"><div class="cd-plate"></div><div class="cd-t1"><div class="cd-drip"></div><div class="cd-dots"></div></div>' +
      '<div class="cd-t2"><div class="cd-drip"></div></div>' +
      '<div class="cd-berry" style="left:22%">' + KP.E("🍓") + '</div><div class="cd-berry" style="right:22%">' + KP.E("🍓") + "</div>" +
      '<div class="cd-candles"></div></div>';
    room.appendChild(wrap);
    ctx.body.appendChild(room);
    Object.assign(ctx, { room, wrap, hero: U.$(".cd-hero", wrap), heroImg: U.$(".hero", wrap), candlesEl: U.$(".cd-candles", wrap), banner: U.$(".cd-banner", room) });
    ctx.HEROES = [
      ["🐶", "강아지"], ["🐱", "고양이"], ["🐰", "토끼"], ["🐻", "곰돌이"], ["🐼", "판다"], ["🦁", "사자"], ["🐯", "호랑이"],
      ["🐨", "코알라"], ["🐷", "돼지"], ["🐵", "원숭이"], ["🦊", "여우"], ["🐸", "개구리"], ["🦄", "유니콘"],
    ];
    // 케이크 맛: [아래층 진한색, 밝은색, 위층 진한색, 밝은색, 아래 크림, 위 크림]
    ctx.CAKES = [
      ["#f39ac0", "#ffc3dc", "#f6e2bd", "#fffaf0", "#fff", "#ff8ac0"], // 딸기
      ["#8a5636", "#b57a50", "#f1d9b5", "#fff3dd", "#fff3dd", "#6d3f25"], // 초코
      ["#8fc56a", "#c3e6a4", "#f5efcf", "#fffdf0", "#fff", "#79b356"], // 멜론
      ["#7ea6ee", "#b9d2ff", "#efe6ff", "#fbf8ff", "#fff", "#8a7be0"], // 블루베리
      ["#f7b53c", "#ffdc87", "#fff0cf", "#fffaf0", "#fff", "#ff9c2e"], // 망고
    ];
    ctx.TOPS = ["🍓", "🍒", "🍫", "🍪", "🍬", "🥝", "🍊", "🍇"];
    ctx.GIFTS = [["🚂", "기차!"], ["🧸", "곰 인형!"], ["⚽", "공!"], ["🎈", "풍선!"], ["🚗", "자동차!"], ["🤖", "로봇!"], ["✈️", "비행기!"], ["🦖", "공룡!"]];
    ctx.CCOL = ["#ff5b6e", "#3aa0ff", "#3fd17a", "#ffb020", "#8a63ee"];
    ctx.size = () => {
      const W = room.clientWidth,
        H = room.clientHeight;
      const ck = Math.round(U.clamp(Math.min(W * 0.8, (H - 130) / 1.36), 200, 460));
      // 촛불 간격(가운데~가운데) SP 이상 — 한 줄에 다 안 들어가면 케이크를 옆으로 늘리고, 그래도 안 되면 2층에 나눠 꽂기
      const n = ctx.nC || 3,
        SP = 76,
        maxW = W * 0.94;
      let rows = 1,
        cw = Math.max(ck, (n * SP) / 0.72);
      if (cw > maxW) {
        rows = 2;
        cw = Math.max(ck, ((n - 1) * SP) / 2 / 0.76); // 엇갈려 꽂으면 옆 촛불(다른 줄)과 SP/2, 같은 줄끼리 SP
      }
      cw = Math.round(Math.min(Math.max(cw, ck), Math.max(maxW, ck)));
      wrap.style.setProperty("--ck", ck + "px");
      wrap.style.setProperty("--cw", cw + "px");
      // 자리 잡기: 1줄 = 위층(14~86%)에 고르게
      //   2줄 = 12~88% 에 고르게 놓고 앞줄(아래층)·뒷줄(위층)을 엇갈리게 — 5개: 앞 0·2·4 / 뒤 1·3, 4개: 앞 0·3 / 뒤 1·2
      //   (앞뒤가 겹쳐 서지 않게. 뒷줄 촛불은 앞줄 위로 솟은 윗부분을 누름)
      const cs = Array.from(ctx.candlesEl.children),
        m = cs.length;
      cs.forEach((c, i) => {
        let x, w, front;
        if (rows === 1) {
          front = false;
          x = 14 + ((i + 0.5) * 72) / m;
          w = (cw * 0.72) / m;
        } else {
          front = m === 4 ? i === 0 || i === 3 : i % 2 === 0;
          const step = 76 / Math.max(1, m - 1);
          x = m === 4 ? [12, 35, 65, 88][i] : 12 + i * step; // 4개: 뒷줄 둘 사이를 조금 더 벌림
          w = (cw * step * 2) / 100;
        }
        w = Math.round(Math.min(w, Math.max(ck * 0.34, 80)));
        c.classList.toggle("front", front);
        c.style.left = x + "%";
        c.style.width = w + "px";
        c.style.marginLeft = -w / 2 + "px";
      });
    };
    addEventListener("resize", () => ctx._active && ctx.size());
  },
  start(ctx) {
    ctx.round = 0;
    ctx.lastHero = null;
    this.next(ctx);
  },
  next(ctx) {
    const U = KP.u,
      A = KP.audio;
    const lv = ctx.level;
    const n = lv === 1 ? 3 + (ctx.round % 3) : [3, 4, 5][lv - 1]; // 1단계도 3→4→5개로 바뀜 (같이 세기)
    const kind = ctx.round % 3; // 0 그냥 / 1 케이크 꾸미기 먼저 / 2 노래 뒤 선물
    const cake = ctx.CAKES[ctx.round % ctx.CAKES.length];
    ["--k1", "--k2", "--k3", "--k4", "--d1", "--d2"].forEach((v, i) => ctx.wrap.style.setProperty(v, cake[i]));
    U.$$(".cd-tops,.cd-gift,.cd-note", ctx.room).forEach((e) => e.remove());
    const hero = U.pick(ctx.HEROES.filter((h) => h !== ctx.lastHero));
    ctx.lastHero = hero;
    ctx.heroImg.innerHTML = KP.E(hero[0]);
    ctx.hero.classList.remove("happy");
    ctx.room.classList.remove("dark");
    ctx.banner.textContent = hero[1] + " 생일";
    ctx.candlesEl.innerHTML = "";
    ctx.candlesEl.style.display = ""; // 케이크 꾸미기 도중 나갔다 들어왔을 때
    ctx.nC = n;
    // 3단계: 장난꾸러기 촛불 2개 (끄면 한 번씩 다시 켜짐)
    const trick = new Set(lv === 3 ? U.sample(Array.from({ length: n }, (_, i) => i), 2) : []);
    let left = n,
      busy = false;
    // 2·3단계 숫자 촛불: 자리마다 섞인 1..n, 차례(next)대로 끄기
    const numbered = lv >= 2;
    const nums = numbered ? U.shuffle(Array.from({ length: n }, (_, i) => i + 1)) : [];
    let next = 1;
    const relit = new Set(); // 다시 켜진 장난꾸러기 촛불 (아무 때나 끄기)
    const ORDER_TXT = "1부터 차례로 후~ 불어 줘요!"; // 새 문장 new-voice/candle.txt — 녹음 전에는 기기 목소리
    const intro = () => {
      if (numbered) ctx.say("오늘은 " + hero[1] + " 생일! 숫자 " + ORDER_TXT + " 🎂", "오늘은 " + hero[1] + " 생일! " + ORDER_TXT);
      else ctx.say("오늘은 " + hero[1] + " 생일! 촛불을 콕 눌러서 후~ 불어 줘요 🎂");
    };
    const candles = Array.from({ length: n }, (_, i) => {
      const c = U.el("div", "cd-c");
      c.style.setProperty("--c1", ctx.CCOL[i % ctx.CCOL.length]);
      c.dataset.tap = "1";
      c.innerHTML = '<div class="cd-fl"><div class="cd-glow"></div><div class="cd-flame"></div></div><div class="cd-wick"></div><div class="cd-stick"></div>' + (numbered ? '<div class="cd-num">' + nums[i] + "</div>" : "");
      ctx.candlesEl.appendChild(c);
      ctx.fast(c, () => blow(c, i));
      return c;
    });
    ctx.size();
    const blow = (c, i) => {
      // 'blow'(끄는 중 0.22초)도 막음 — 빠른 두 번 톡이 left 를 두 번 줄여(1단계: 켜진 촛불이 남은 채 노래) / 숫자 판에선 가짜 '다음은 둘!' 틀림이 됐음
      if (busy || c.classList.contains("out") || c.classList.contains("blow")) return;
      if (numbered && !relit.has(i) && nums[i] !== next) {
        // 차례가 아닌 숫자: 흔들흔들 (가벼운 틀림)
        U.replay(c, "nope");
        A.note("C4", { inst: "soft", dur: 0.2, vol: 0.12 });
        ctx.miss(null, "다음은 " + U.NAT[next] + "!", { soft: true });
        return;
      }
      if (numbered && !relit.has(i)) {
        next++;
        KP.voice.say(U.NAT[nums[i]] + "!"); // 하나! 둘! (같이 세기)
      }
      if (!numbered) KP.voice.say(U.NAT[n - left + 1] + "!"); // 1단계도 같이 세기
      relit.delete(i);
      c.classList.add("blow");
      // 후~ 바람 소리
      A.noise({ dur: 0.55, vol: 0.2, bp: 700, bpTo: 1500, q: 0.7, attack: 0.05 });
      const h = U.el("div", "cd-hoo", "후~");
      c.appendChild(h);
      ctx.after(800, () => h.remove());
      ctx.after(220, () => {
        c.classList.remove("blow");
        c.classList.add("out");
        A.note(A.SCALE[7 - left] || "C5", { inst: "bell", dur: 0.4, vol: 0.14 });
        for (let s = 0; s < 3; s++) {
          const sm = U.el("div", "cd-smoke");
          sm.style.cssText = "--dl:" + s * 0.18 + "s;--dx:" + U.randf(-14, 14) + "px";
          c.appendChild(sm);
          ctx.after(2000, () => sm.remove());
        }
      });
      left--;
      // 장난꾸러기 촛불: 한 번 다시 켜지기
      if (trick.has(i)) {
        trick.delete(i);
        ctx.after(1400, () => {
          if (!ctx._active || busy) return;
          c.classList.remove("out");
          relit.add(i);
          left++;
          A.sfx("boing");
          KP.voice.say("어? 다시 켜졌네! 한 번 더 후~");
          U.replay(c, "jump");
          hint();
        });
      }
      if (left === 0) ctx.after(1500, () => left === 0 && party());
      else hint();
    };
    // 숫자 촛불은 차례인 촛불(정답)을 가리킴 → 가리킨 판은 열쇠 별 없음(answer)
    const hint = () =>
      numbered
        ? ctx.hint(() => candles.find((c, k) => !c.classList.contains("out") && (relit.has(k) || nums[k] === next)), "다음은 " + U.NAT[Math.min(next, n)] + "!", { answer: true })
        : ctx.hint(() => candles.find((c) => !c.classList.contains("out")), "촛불을 콕 눌러서 후~ 불어요!");
    /* 케이크 꾸미기: 동그라미 3개를 콕콕 → 그다음 촛불이 꽂힘 (틀림 없음) */
    const decorate = () => {
      const box = U.el("div", "cd-tops");
      const pool = U.sample(ctx.TOPS, 3);
      let put = 0;
      ctx.candlesEl.style.display = "none";
      const spots = pool.map((em) => {
        const t = U.el("div", "cd-top");
        t.dataset.tap = "1";
        ctx.fast(t, () => {
          if (t.classList.contains("on")) return;
          t.classList.add("on");
          t.innerHTML = KP.E(em);
          put++;
          A.sfx("pop");
          A.note(A.SCALE[put * 2], { inst: "marimba", dur: 0.3, vol: 0.22 });
          KP.voice.say(U.NAT[put] + "!");
          if (put < 3) return;
          ctx.hint(null);
          A.sfx("sparkle");
          ctx.after(1100, () => {
            ctx.candlesEl.style.display = "";
            ctx.size();
            candles.forEach((c) => U.replay(c, "jump"));
            intro();
            hint();
          });
        });
        box.appendChild(t);
        return t;
      });
      U.$(".cd-cake", ctx.wrap).appendChild(box);
      ctx.say("케이크를 꾸며요! 동그라미를 콕 눌러요! 🍓", "케이크를 꾸며요! 동그라미를 콕 눌러요!");
      ctx.hint(() => spots.find((t) => !t.classList.contains("on")), "동그라미를 콕 눌러요!");
    };
    if (kind === 1) decorate();
    else {
      intro();
      hint();
    }
    /* 선물 상자: 콕 누르면 장난감이 짜잔 (누를 때까지 기다림) */
    const openGift = () =>
      new Promise((done) => {
        const gift = U.pick(ctx.GIFTS.filter((g) => g !== ctx.lastGift));
        ctx.lastGift = gift;
        const g = U.el("div", "cd-gift", "<span>" + KP.E("🎁") + "</span>");
        g.dataset.tap = "1";
        ctx.room.appendChild(g);
        ctx.say("선물이다! 선물을 열어 봐요! 🎁", "선물이다! 선물을 열어 봐요!");
        ctx.hint(() => g, "선물을 열어 봐요!");
        ctx.fast(g, () => {
          if (g.classList.contains("open")) return;
          ctx.hint(null);
          g.classList.add("open");
          g.innerHTML = "<span>" + KP.E(gift[0]) + "</span>";
          A.sfx("sparkle");
          KP.voice.say("짜잔! " + gift[1]);
          ctx.after(2000, () => {
            g.remove();
            done();
          });
        });
      });
    const party = async () => {
      if (busy) return;
      busy = true;
      ctx.hint(null);
      ctx.room.classList.add("dark");
      ctx.hero.classList.add("happy");
      KP.voice.say("다 껐다! 다 같이 노래해요!");
      await ctx.wait(1500);
      // 2판에 한 번은 전곡, 나머지는 앞 두 소절만 (판 사이 기다림 줄이기)
      const song = A.SONGS.birthday.notes;
      const len = A.melody(ctx.round % 2 === 1 ? song : song.slice(0, 12), /* 첫 판은 짧게(열 때마다 9초 전곡 대기였음), 2·4번째 판에 전곡 */ { beat: 0.36, inst: "bell", vol: 0.22 }) || 1;
      // 음표가 둥실둥실
      const notes = ["🎵", "🎶", "🎈", "🎉"];
      for (let k = 0; k < 10; k++)
        ctx.after(k * len * 100, () => {
          const e = U.el("div", "cd-note", KP.E(U.pick(notes)));
          e.style.cssText = "left:" + U.randf(10, 85) + "%;top:" + U.randf(45, 75) + "%;--dx:" + U.randf(-40, 40) + "px";
          ctx.room.appendChild(e);
          ctx.after(2100, () => e.remove());
        });
      await ctx.wait(len * 1000 + 300);
      ctx.room.classList.remove("dark");
      if (kind === 2) await openGift();
      ctx.score.add();
      ctx.round++;
      const big = ctx.round % 4 === 0;
      if (!numbered) ctx.noStar(); // 1단계: 누르기만 하면 꺼지는 촛불(틀릴 수 없음) → 열쇠 별 없음 (2·3단계는 숫자 차례)
      const ok = await ctx.win({ big, msg: U.josa(hero[1], "아/야") + " 생일 축하해!", say: "생일 축하해!" });
      if (ok) this.next(ctx);
    };
  },
});
