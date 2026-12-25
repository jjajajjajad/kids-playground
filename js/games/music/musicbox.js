/* 동요 오르골 — 노래 카드 9곡(반짝반짝 작은 별·비행기·나비야·학교종·곰 세 마리·생일 축하합니다·징글벨·기쁨의 노래·런던 다리)
   - 🎧 듣기: 오르골 손잡이가 돌고 음표가 톡톡 튀어나오며 동물 밴드가 춤춤
   - 👆 내가 연주: 화면 아무 데나 누를 때마다 다음 음이 나옴 → 리듬대로 눌러 한 곡 완성하면 축하
     단계: 음 개수 기준 1단계 약 6~10음 → 2단계 약 절반 → 3단계 끝까지. 한 소절 칠 때마다 밴드가 다 같이 춤추며 칭찬
     (아무 데나 누르면 되는 놀이라 열쇠 별은 없음)
     리듬 칭찬: 누른 간격이 음 길이(긴 음은 길게)에 맞으면 🌟 음표, 한 소절 대부분이 맞으면 "박자에 딱딱 맞아요!"
       빠르기는 아이 속도에 맞춤(최근 간격의 가운데 값). 너무 빠른 연타(한 박 반보다 빠름)는 리듬으로 안 셈
   - 가사는 넣지 않음(저작권) — 멜로디만
   - (2026-12-25) 점토 장면: 장난감 가게 탁자(assets/candy/bg.webp) 위의 오르골. 연주가 시작되면 뚜껑이 벌컥 열리고 토끼 인형이 쏙 올라와 음마다 자세를 바꾸며 춤춤,
     곡이 끝나면 쏙 들어가고 뚜껑이 탁. 탁자 위 인형 넷(곰·고양이·강아지·돼지, assets/clay/pose)이 밴드.
     몸통·뚜껑·태엽·받침·음표(assets/musicbox/*.webp)는 코드로 빚은 임시 그림 — 코덱스 그림(m01)이 오면 같은 이름으로 바꿔 끼움(자리는 CSS 의 --ft 와 .mb-lid/.mb-crank 주석) */
"use strict";
KP.game({
  id: "musicbox",
  icon: "🎶",
  name: "동요 오르골",
  cat: "music",
  levels: 3,
  setup(ctx) {
    const U = KP.u,
      A = KP.audio;
    KP.css("musicbox", `
      .mb{position:relative;flex:1;min-height:0;display:flex;flex-direction:column;gap:10px;padding:0 12px 12px}
      .mb-songs{flex:0 0 auto;display:grid;grid-template-columns:repeat(9,minmax(0,1fr));gap:8px}
      .mb-card{background:#fff7e3;border-radius:20px;box-shadow:0 5px 0 #d7b783,0 8px 6px rgba(70,35,10,.16);display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 4px;font-size:clamp(14px,1.8vw,18px);line-height:1.15;text-align:center;word-break:keep-all}
      .mb-card .e{font-size:clamp(34px,5.4vh,48px)}
      .mb-card.sel{background:#fff3bf;box-shadow:0 0 0 4px var(--sun),0 6px 0 #d9a000}
      .mb-card:active{transform:scale(.96)}
      .mb-more{display:none}
      .mb-modes{flex:0 0 auto;display:flex;gap:12px;justify-content:center}
      .mb-mode{font-size:clamp(18px,2.4vw,24px);min-height:60px;padding:10px 22px}
      .mb-mode .e{font-size:1.5em}
      .mb-mode.sel{background:var(--cat);color:#fff;box-shadow:0 7px 0 color-mix(in srgb,var(--cat) 60%,#000)}
      .mb-stage{flex:1;min-height:0;position:relative;border-radius:30px;overflow:hidden;box-shadow:var(--shadow);container-type:size;
        background:#f3d9c4 url(assets/candy/bg.webp) 50% 58%/cover no-repeat;touch-action:none}
      .mb-stage::before{content:"";position:absolute;inset:0;background:linear-gradient(rgba(255,248,235,.2),rgba(255,248,235,.05) 60%,rgba(255,248,235,0));pointer-events:none}
      /* 오르골: 폭 --bw, 높이 1.28배 칸. 아래부터 몸통(뒤) → 뚜껑 → 태엽 → 인형 구멍 → 몸통 앞면 */
      .mb-box{--bw:min(60cqh,44cqw);--ft:21%;position:absolute;left:50%;bottom:13cqh;width:var(--bw);height:calc(var(--bw)*1.28);margin-left:calc(var(--bw)/-2);pointer-events:none;transform-origin:50% 100%}
      .mb-box::before{content:"";position:absolute;left:-4%;right:-10%;bottom:-3%;height:9%;border-radius:50%;background:rgba(60,35,15,.3)}
      .mb-box img{position:absolute;display:block}
      .mb-body{left:0;bottom:0;width:100%}
      .mb-front{z-index:3;clip-path:inset(var(--ft) 0 0 0)} /* --ft: 몸통 그림에서 앞면이 시작하는 높이(위에서) — 그 위(벨벳 구멍)는 인형 뒤에 놓임 */
      .mb-lid{left:1%;bottom:49%;width:98%;transform-origin:50% 100%;transform:scaleY(.07);transition:transform .32s cubic-bezier(.5,0,.8,.4)} /* 뚜껑: 아래변이 몸통 뒤쪽 윗변에 닿음 */
      .mb-stage.open .mb-lid{transform:none;transition:transform .34s cubic-bezier(.3,1.7,.5,1)}
      .mb-crank{left:93%;bottom:22%;width:33.6%;transform-origin:14.8% 83.2%} /* 태엽: 축이 그림의 왼쪽 아래(14.8%, 83.2%) */
      .mb-stage.play .mb-crank{animation:mbCrank 1.2s linear infinite}
      @keyframes mbCrank{to{transform:rotate(360deg)}}
      .mb-pit{position:absolute;left:10%;width:80%;bottom:37%;height:60%;overflow:hidden;z-index:2}
      .mb-dancer{position:absolute;left:0;right:0;bottom:0;height:100%;transform:translateY(108%);transition:transform .3s cubic-bezier(.5,0,.8,.4)}
      .mb-stage.open .mb-dancer{transform:none;transition:transform .4s cubic-bezier(.3,1.8,.5,1) .04s}
      .mb-stand{left:22%;bottom:0;width:56%}
      .mb-twirl{position:absolute;left:3%;width:94%;bottom:5%;aspect-ratio:1;transform-origin:50% 92%;transition:transform .18s}
      .mb-twirl.flip{transform:scaleX(-1)}
      .mb-twirl img{left:0;top:0;width:100%;height:100%;opacity:0}
      .mb-twirl img.on{opacity:1}
      .mb-sway{position:absolute;inset:0;transform-origin:50% 92%}
      .mb-stage.play .mb-sway{animation:mbSway .84s ease-in-out infinite}
      @keyframes mbSway{0%,100%{transform:rotate(-6deg)}50%{transform:rotate(6deg) translateY(-3%)}}
      .mb-hopw{position:absolute;inset:0;transform-origin:50% 92%}
      .mb-hop{animation:mbHop .26s ease-out}
      @keyframes mbHop{40%{transform:translateY(-9%) scale(.96,1.05)}}
      /* 밴드: 탁자 앞줄의 인형 넷 */
      .mb-band{position:absolute;inset:0;pointer-events:none;z-index:4}
      .mb-band span{--ds:min(44cqh,19cqw);position:absolute;bottom:calc(1cqh - var(--ds)*.07);width:var(--ds);height:var(--ds);margin-left:calc(var(--ds)/-2);transform-origin:50% 92%;display:block}
      .mb-band span::before{content:"";position:absolute;left:26%;right:26%;bottom:4%;height:8%;border-radius:50%;background:rgba(60,35,15,.28)}
      .mb-band img{position:absolute;left:0;top:0;width:100%;height:100%;display:block}
      .mb-band .hp{opacity:0}
      .mb-band .dance{animation:mbDance .45s cubic-bezier(.3,1.6,.5,1)}
      .mb-band .dance .hp{animation:mbShow .45s}
      .mb-band .dance .st{animation:mbHide .45s}
      @keyframes mbDance{40%{transform:translateY(-14%) rotate(-7deg) scale(1.06,.95)}75%{transform:rotate(6deg)}}
      @keyframes mbShow{0%,99%{opacity:1}100%{opacity:0}} /* 두 그림이 함께 비치지 않게 한 번에 바꿈 */
      @keyframes mbHide{0%,99%{opacity:0}100%{opacity:1}}
      .mb-note{position:absolute;pointer-events:none;width:clamp(30px,9cqh,50px);z-index:5;animation:mbNote 1.4s ease-out forwards}
      .mb-note.rh{width:clamp(40px,13cqh,68px)}
      @keyframes mbNote{from{transform:translate(-50%,-50%) scale(.3);opacity:1}to{transform:translate(calc(-50% + var(--dx)),calc(-50% + var(--dy))) scale(1.2) rotate(var(--rt));opacity:0}}
      .mb-dots{position:absolute;left:50%;transform:translateX(-50%);max-width:94%;width:max-content;top:2.5%;display:flex;flex-wrap:wrap;gap:4px;justify-content:center;pointer-events:none;z-index:6;background:rgba(255,247,227,.92);border-radius:14px;padding:5px 10px;box-shadow:0 3px 0 rgba(150,110,60,.28)}
      .mb-dots:empty{display:none}
      .mb-dots.sm{gap:3px}
      .mb-dots.sm .mb-dot{height:8px}
      .mb-dot{height:12px;border-radius:6px;background:#fff;box-shadow:inset 0 0 0 2px #d9c3a0}
      .mb-dot.done{background:var(--cat);box-shadow:none}
      .mb-dot.now{background:var(--sun);box-shadow:0 0 8px 2px rgba(255,197,49,.8)}
      .mb-dot.ph{margin-left:10px}
      .mb-cheer{position:absolute;left:50%;top:15%;transform:translate(-50%,-50%);font-size:clamp(26px,4.4vh,40px);background:#fff7e3;border-radius:999px;padding:6px 18px;box-shadow:var(--shadow);pointer-events:none;z-index:4;white-space:nowrap;animation:mbCheer 1.1s ease-out forwards}
      @keyframes mbCheer{0%{transform:translate(-50%,-50%) scale(.5);opacity:0}25%{transform:translate(-50%,-50%) scale(1.1);opacity:1}100%{transform:translate(-50%,-110%) scale(1);opacity:0}}
      .mb-tap{position:absolute;left:0;right:0;text-align:center;bottom:2%;z-index:6;font-size:clamp(50px,9vh,80px);pointer-events:none;animation:bob 1.2s ease-in-out infinite;display:none}
      .mb-stage.mine .mb-tap{display:block}
      @media (max-aspect-ratio:1/1){
        /* 세로 화면: 노래 카드는 옆으로 넘기는 한 줄(예전 3줄은 화면 3분의 1을 차지해 오르골이 작았음). 오른쪽 세모를 누르면 다음 카드로 */
        .mb-songs{display:flex;gap:8px;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;touch-action:pan-x;margin:-4px 0;padding:5px 62px 9px 5px}
        .mb-songs::-webkit-scrollbar{display:none}
        .mb-card{flex:0 0 clamp(84px,12vw,120px);min-height:clamp(84px,9vh,112px);justify-content:center;gap:0;padding:6px 4px;font-size:clamp(13px,2vw,18px)}
        .mb-card .e{font-size:clamp(36px,5.4vw,52px);flex:0 0 auto}
        .mb-more{display:flex;align-items:center;justify-content:center;position:absolute;right:12px;top:1px;width:52px;height:clamp(84px,9vh,112px);border:0;padding:0;z-index:2;border-radius:18px;background:var(--cat);box-shadow:0 5px 0 color-mix(in srgb,var(--cat) 60%,#000)}
        .mb-more::before{content:"";width:20px;height:26px;margin-left:4px;background:#fff;clip-path:polygon(0 0,100% 50%,0 100%)}
        .mb-more.back::before{transform:scaleX(-1);margin:0 4px 0 0}
        .mb-more:active{transform:scale(.94)}
        .mb-mode{min-height:64px;padding:8px 14px;font-size:17px}
        .mb-box{--bw:min(60cqh,69cqw);bottom:15cqh;margin-left:calc(var(--bw)/-2 - 4cqw)}
        .mb-band span{--ds:min(36cqh,29cqw)}
      }
      /* 폰 가로: 노래 카드·단추를 왼쪽에 모으고 오르골 무대를 오른쪽에 크게 (예전엔 무대가 띠처럼 납작했음) */
      /* 가로 화면: 노래 카드·단추를 왼쪽에 모으고 오르골 무대를 오른쪽에 화면 높이만큼 크게 (예전엔 무대가 띠처럼 납작했음) */
      @media (orientation:landscape){
        .mb{display:grid;grid-template-columns:minmax(270px,36%) 1fr;grid-template-rows:1fr auto;gap:10px;padding:0 12px 10px}
        .mb-songs{grid-template-columns:repeat(3,minmax(0,1fr));grid-auto-rows:1fr;gap:clamp(6px,1.2vh,12px)}
        .mb-card{min-height:0;justify-content:center;gap:2px;padding:4px 2px;font-size:clamp(12px,2.6vh,20px)}
        .mb-card .e{font-size:clamp(26px,8vh,64px)}
        .mb-modes{gap:8px}
        .mb-mode{min-height:64px;padding:6px 12px;font-size:clamp(16px,2.6vh,22px);flex:1}
        .mb-stage{grid-column:2;grid-row:1/3}
      }
      .mb-sq{animation:mbSq .2s ease-out}
      @keyframes mbSq{35%{transform:scale(1.05,.93)}}
      @media (prefers-reduced-motion:reduce){.mb-stage.play .mb-sway{animation:none}}
      @media (orientation: portrait) and (max-width: 480px){
        .mb{gap:8px;padding:0 8px 8px}
        .mb-more{right:8px}
      }
    `);
    const SONGS = [["twinkle", "⭐"], ["airplane", "✈️"], ["butterfly", "🦋"], ["schoolbell", "🔔"], ["bears", "🐻"], ["birthday", "🎂"], ["jingle", "🛷"], ["joy", "🌻"], ["london", "🌉"]]; // 뒤 3곡은 piano.js 에 있음
    const BAND = ["bear", "cat", "dog", "pig"]; // 탁자 위 밴드(토끼는 오르골 속 춤꾼)
    const MA = "assets/musicbox/",
      PO = "assets/clay/pose/";
    const pic = (src, cls) => {
      const im = U.el("img", cls || "");
      im.alt = "";
      im.draggable = false;
      im.src = src;
      if (im.decode) im.decode().catch(() => {});
      return im;
    };

    const wrap = U.el("div", "mb");
    const songsEl = U.el("div", "mb-songs");
    const modes = U.el("div", "mb-modes");
    const bListen = U.btn(KP.ui("headphones", "🎧") + " 듣기", "btn mb-mode");
    const bMine = U.btn(KP.ui("tap", "👆") + " 내가 연주", "btn mb-mode");
    modes.append(bListen, bMine);
    const stage = U.el("div", "mb-stage");
    const box = U.el("div", "mb-box");
    // 춤꾼: 받침 위 토끼(자세 3장을 겹쳐 두고 음마다 바꿈)
    const pit = U.el("div", "mb-pit"),
      dancer = U.el("div", "mb-dancer"),
      sway = U.el("div", "mb-sway"),
      hopEl = U.el("div", "mb-hopw"),
      twirl = U.el("div", "mb-twirl");
    const DANCERS = ["rabbit", "elephant", "lion", "dino"]; // 곡마다 다른 친구가 올라옴(밴드 넷과 겹치지 않게)
    const POSE3 = ["stand", "wave", "happy"];
    const poses = POSE3.map((k) => pic(PO + "rabbit-" + k + ".webp"));
    let who = "rabbit";
    /** 뚜껑이 닫혀 있을 때만 춤꾼을 바꿈 */
    function setDancer(key) {
      const w = DANCERS[Math.max(0, SONGS.findIndex((x) => x[0] === key)) % DANCERS.length];
      if (w === who) return;
      who = w;
      poses.forEach((im, i) => {
        im.src = PO + w + "-" + POSE3[i] + ".webp";
        if (im.decode) im.decode().catch(() => {});
      });
    }
    poses[0].classList.add("on");
    poses.forEach((im) => twirl.appendChild(im));
    hopEl.appendChild(twirl);
    sway.appendChild(hopEl);
    dancer.append(pic(MA + "stand.webp", "mb-stand"), sway);
    pit.appendChild(dancer);
    box.append(pic(MA + "lid.webp", "mb-lid"), pic(MA + "crank.webp", "mb-crank"), pic(MA + "body.webp", "mb-body"), pit, pic(MA + "body.webp", "mb-body mb-front"));
    let step = 0;
    /** 음 하나에 춤 한 동작: 자세를 바꾸고 폴짝, 네 음마다 돌아섬 */
    function danceStep() {
      step++;
      poses.forEach((im, i) => im.classList.toggle("on", i === step % 3));
      twirl.classList.toggle("flip", (step >> 2) % 2 === 1);
      U.replay(hopEl, "mb-hop");
    }
    function openBox(on, quiet) {
      if (stage.classList.contains("open") === on) return;
      stage.classList.toggle("open", on);
      if (!quiet) A.sfx(on ? "boing" : "snap"); // 내가 연주는 조용히: 첫 음에 '뿅' 소리가 섞이지 않게
      if (!on) {
        step = 0;
        poses.forEach((im, i) => im.classList.toggle("on", i === 0));
        twirl.classList.remove("flip");
      }
    }
    const band = U.el("div", "mb-band");
    const bandEls = BAND.map((k, i) => {
      const sp = U.el("span");
      sp.append(pic(PO + k + "-stand.webp", "st"), pic(PO + k + "-happy.webp", "hp"));
      sp.dataset.i = i;
      band.appendChild(sp);
      return sp;
    });
    const placeBand = () => {
      const tall = stage.clientHeight > stage.clientWidth * 0.8; // 좁은 무대(폰 세로)는 인형을 가장자리로
      (tall ? [11, 31, 69, 89] : [8, 23, 77, 92]).forEach((x, i) => (bandEls[i].style.left = x + "%"));
    };
    addEventListener("resize", () => ctx._active && (placeBand(), showCard()));
    const dots = U.el("div", "mb-dots");
    const tapHint = U.el("div", "mb-tap", KP.E("👆"));
    stage.append(dots, box, band, tapHint);
    wrap.append(songsEl, modes, stage);
    ctx.body.appendChild(wrap);

    let song = KP.store.get("musicbox:song", "twinkle"),
      mode = "listen",
      gen = 0,
      idx = 0,
      notes = [], // 듣기: 곡 전체
      mine = [], // 내가 연주: 이번 단계만큼 (쉼표 뺌)
      phEnd = new Set(); // 소절이 끝나는 자리(mine 기준)
    if (!A.SONGS[song]) song = "twinkle";
    const cards = SONGS.map(([key, em]) => {
      const c = U.btn(KP.E(em) + "<span>" + A.SONGS[key].name + "</span>", "mb-card");
      ctx.tap(c, () => {
        A.sfx("select");
        U.replay(c, "jump");
        pick(key, true);
      });
      songsEl.appendChild(c);
      return [key, c];
    });

    // 세로 화면의 옆으로 넘기는 노래 줄: 세모 단추로 한 쪽씩, 끝이면 처음으로
    const more = U.el("button", "mb-more");
    more.setAttribute("aria-label", "다른 노래 보기");
    const atEnd = () => songsEl.scrollLeft + songsEl.clientWidth >= songsEl.scrollWidth - 8;
    const goto = (x) => (songsEl.scrollTo ? songsEl.scrollTo({ left: x, behavior: "smooth" }) : (songsEl.scrollLeft = x));
    ctx.tap(more, () => {
      A.sfx("tap2");
      goto(atEnd() ? 0 : songsEl.scrollLeft + Math.max(92, songsEl.clientWidth - 150));
    });
    songsEl.addEventListener("scroll", () => more.classList.toggle("back", atEnd()), { passive: true });
    wrap.appendChild(more);
    /** 고른 카드가 보이게 */
    const showCard = () => {
      const c = cards.find(([k]) => k === song)[1];
      if (songsEl.scrollWidth > songsEl.clientWidth + 2) goto(c.offsetLeft - (songsEl.clientWidth - 60 - c.offsetWidth) / 2);
    };

    function pick(key, auto) {
      song = key;
      KP.store.set("musicbox:song", key);
      cards.forEach(([k, c]) => c.classList.toggle("sel", k === key));
      showCard();
      notes = A.SONGS[key].notes;
      stopPlay();
      setDancer(key);
      idx = 0;
      renderDots();
      if (!auto) return;
      if (mode === "listen") {
        KP.voice.say(A.SONGS[key].name + "!");
        const g = gen;
        ctx.after(1100, () => g === gen && mode === "listen" && song === key && listen());
      } else {
        ctx.say(A.SONGS[key].name + "! 화면을 톡톡 눌러서 연주해 봐요.");
      }
    }
    /** 소절 나누기(피아노 따라 치기와 같은 방식: 2박 이상 긴 음이나 쉼표에서 끊음) */
    function phrasesOf(list) {
      const out = [];
      let cur = [];
      list.forEach(([n, b]) => {
        if (n !== "R") cur.push([n, b]);
        if (b >= 2 || n === "R") {
          if (cur.length) out.push(cur);
          cur = [];
        }
      });
      if (cur.length) out.push(cur);
      return out;
    }
    /** 단계별 칠 음 개수(음 개수 기준) — 1단계 약 6~10음 < 2단계 약 절반 < 3단계 끝까지.
        목표 근처(±3음)에서 긴 음·쉼표 뒤를 골라 끊음 (piano·xylo·musicbox 같은 방식) */
    function partLen(list, lv) {
      const seq = []; // 쉼표 뺀 음마다 '뒤에 쉬는 길이'
      list.forEach(([n, b]) => {
        if (n === "R") {
          if (seq.length) seq[seq.length - 1] += b + 1; // 쉼표 앞은 더 좋은 끊는 자리
        } else seq.push(b);
      });
      const N = seq.length;
      if (lv >= 3 || N < 8) return N;
      const cut = (t, lo, hi) => {
        let best = Math.max(lo, Math.min(hi, t)),
          bs = -1e9;
        for (let c = Math.max(lo, t - 3); c <= Math.min(hi, t + 3); c++) {
          const s = seq[c - 1] * 2 - Math.abs(c - t) * 0.6;
          if (s > bs) {
            bs = s;
            best = c;
          }
        }
        return best;
      };
      const c1 = cut(Math.max(6, Math.min(10, Math.round(N * 0.3))), 4, N - 4);
      if (lv === 1) return c1;
      return cut(Math.round(N * 0.5), c1 + 3, N - 2);
    }
    function buildMine() {
      const ph = phrasesOf(notes),
        lv = ctx.level;
      const all = [].concat(...ph),
        take = partLen(notes, lv);
      mine = all.slice(0, take);
      phEnd = new Set();
      let k = 0;
      ph.forEach((p) => {
        k += p.length;
        if (k < take) phEnd.add(k);
      });
      phEnd.add(take); // 이번 단계 끝도 한 소절 끝
      mine.full = take >= all.length;
    }
    function renderDots() {
      dots.innerHTML = "";
      dots.classList.toggle("sm", mode !== "mine"); // 듣기는 곡 전체라 점이 많음 → 작게
      if (mode === "mine") {
        buildMine();
        mine.forEach(([n, b], i) => {
          const d = U.el("i", "mb-dot" + (i > 0 && phEnd.has(i) ? " ph" : ""));
          d.style.width = 8 + b * 9 + "px";
          dots.appendChild(d);
        });
        markDots(idx);
        return;
      }
      notes.forEach(([n, b]) => {
        const d = U.el("i", "mb-dot");
        d.style.width = 5 + b * 5 + "px";
        if (n === "R") d.style.opacity = ".35";
        dots.appendChild(d);
      });
      markDots(-1);
    }
    function markDots(cur) {
      U.$$(".mb-dot", dots).forEach((d, i) => {
        d.classList.toggle("done", cur >= 0 && i < cur);
        d.classList.toggle("now", i === cur);
      });
    }
    function burst(k, good) {
      const r = stage.getBoundingClientRect(),
        br = box.getBoundingClientRect();
      const nt = pic(good ? "assets/clay/star.webp" : U.pick([MA + "note1.webp", MA + "note2.webp", MA + "note1.webp", "assets/clay/star.webp"]), "mb-note" + (good ? " rh" : ""));
      const side = Math.random() < 0.5 ? -1 : 1; // 음표는 뚜껑 양옆에서 바깥으로(춤추는 인형 얼굴을 가리지 않게)
      nt.style.left = br.left - r.left + br.width * (0.5 + side * (0.4 + Math.random() * 0.1)) + "px";
      nt.style.top = br.top - r.top + br.height * 0.4 + "px";
      nt.style.setProperty("--dx", side * Math.random() * r.width * 0.2 + "px");
      nt.style.setProperty("--dy", -(r.height * (0.25 + Math.random() * 0.25)) + "px");
      nt.style.setProperty("--rt", (Math.random() - 0.5) * 80 + "deg");
      stage.appendChild(nt);
      setTimeout(() => nt.remove(), 1400);
      U.replay(bandEls[k % bandEls.length], "dance");
      danceStep();
    }
    const BEAT = 0.42;
    function sound(n, b) {
      A.note(A.hz(n) * 2, { inst: "bell", dur: Math.max(0.4, b * BEAT * 1.8), vol: 0.26 });
    }

    /* ---------- 듣기 ---------- */
    function listen() {
      stopPlay();
      const g = ++gen;
      stage.classList.add("play");
      openBox(true);
      let t = 300; // 누르고 첫 음까지 — 원래 빠르기 그대로(뚜껑·인형이 올라오는 동안 이미 노래가 시작됨)
      notes.forEach(([n, b], i) => {
        ctx.after(t, () => {
          if (g !== gen) return;
          markDots(i);
          if (n === "R") return;
          sound(n, b);
          burst(i);
        });
        t += b * BEAT * 1000;
      });
      ctx.after(t + 400, () => {
        if (g !== gen) return;
        stage.classList.remove("play");
        markDots(notes.length);
        bandEls.forEach((e, k) => ctx.after(k * 90, () => U.replay(e, "dance")));
        ctx.after(900, () => g === gen && openBox(false)); // 토끼가 쏙 들어가고 뚜껑이 탁
        ctx.say("또 듣고 싶으면 듣기, 직접 치고 싶으면 내가 연주를 눌러요!");
        ctx.hint(() => bMine, "내가 연주를 눌러 봐요!");
      });
    }
    function stopPlay() {
      gen++;
      stage.classList.remove("play");
      if (stage.classList.contains("open")) {
        stage.classList.remove("open"); // 조용히 닫음(곡을 바꾸거나 나갈 때)
        step = 0;
        poses.forEach((im, i) => im.classList.toggle("on", i === 0));
        twirl.classList.remove("flip");
      }
    }

    /* ---------- 내가 연주 ---------- */
    let lastTap = 0;
    /** 리듬: 앞 음 길이(박) 대비 실제 간격 비율 → 아이 빠르기(최근 비율의 가운데 값)와 가까우면 '리듬 맞음' */
    const RH = { at: 0, b: 0, b2: 0, rs: [], ph: [0, 0], all: [0, 0], chg: [0, 0] }; // chg: 음 길이가 바뀌는 곳(앞앞 음과 앞 음 길이가 다름)만 센 것
    function rhReset() {
      RH.at = 0;
      RH.b = RH.b2 = 0;
      RH.rs = [];
      RH.ph = [0, 0];
      RH.all = [0, 0];
      RH.chg = [0, 0];
    }
    function rhTap(b) {
      const now = performance.now(),
        iv = now - RH.at,
        prevB = RH.b,
        prev2 = RH.b2;
      RH.at = now;
      RH.b2 = prevB;
      RH.b = b;
      if (!prevB || iv > 2600 || iv < 60) return false; // 첫 음·한참 쉬었다 누름은 안 셈
      const r = iv / (prevB * BEAT * 1000);
      RH.rs.push(r);
      if (RH.rs.length > 6) RH.rs.shift();
      if (RH.rs.length < 3) return false; // 빠르기를 알 때까지
      const m = RH.rs.slice().sort((x, y) => x - y)[RH.rs.length >> 1];
      const good = m >= 0.65 && m <= 2.6 && Math.abs(Math.log(r / m)) < Math.log(1.45);
      RH.ph[1]++;
      RH.all[1]++;
      if (good) RH.ph[0]++, RH.all[0]++;
      if (prev2 && prev2 !== prevB) RH.chg[1]++, good && RH.chg[0]++; // 리듬이 바뀌는 곳 — 일정하게 톡톡 누르면 여기서 틀림
      return good;
    }
    ctx._rh = RH; // 점검용
    ctx.fast(stage, async (e) => {
      if (mode !== "mine") {
        // 듣는 중에 누르면 춤만: 누른 곳에서 가까운 인형이 폴짝, 오르골을 누르면 오르골이 말랑
        const sr = stage.getBoundingClientRect(),
          x = e ? (e.clientX - sr.left) / sr.width : Math.random(),
          br = box.getBoundingClientRect();
        if (e && e.clientX > br.left && e.clientX < br.right && e.clientY > br.top + br.height * 0.3) {
          U.replay(box, "mb-sq");
          A.sfx("tap2");
          return;
        }
        let best = 0;
        bandEls.forEach((b, i) => Math.abs(parseFloat(b.style.left) / 100 - x) < Math.abs(parseFloat(bandEls[best].style.left) / 100 - x) && (best = i));
        U.replay(bandEls[best], "dance");
        A.sfx("boing");
        return;
      }
      if (KP.celebrating || idx >= mine.length) return;
      const [n, b] = mine[idx];
      if (idx === 0) rhReset();
      openBox(true, true);
      U.replay(box, "mb-sq");
      sound(n, b);
      burst(idx, rhTap(b));
      stage.classList.add("play");
      ctx.cancel(lastTap);
      lastTap = ctx.after(Math.max(500, b * BEAT * 1000 + 200), () => stage.classList.remove("play"));
      idx++;
      markDots(idx);
      ctx.hint(null);
      if (idx >= mine.length) {
        stage.classList.remove("play");
        await ctx.wait(700);
        const name = A.SONGS[song].name;
        ctx.noStar ? ctx.noStar() : (ctx._fewChoice = true); // 아무 데나 눌러도 되는 놀이 → 열쇠 별 제외
        const rhy = RH.all[1] >= 4 && RH.all[0] / RH.all[1] >= 0.7 && (RH.chg[1] < 2 || RH.chg[0] / RH.chg[1] >= 0.6); // 노래 리듬대로 눌렀어요
        // (2026-11-09 콜드 리뷰) 일정한 간격으로 톡톡 눌러도 한 박 음이 많은 곡은 64~75% 가 '맞음'이라 곡 칭찬이 나왔음 → 긴 음·짧은 음 다음도 60% 이상 맞아야
        const ok = await ctx.win(Object.assign(mine.full ? { big: true, msg: name + " 완성!" } : { msg: "멋진 연주예요!" }, rhy ? { msg: (mine.full ? name + " 완성! " : "") + "리듬도 딱딱 " + KP.E("🌟"), say: "박자에 딱딱 맞아요!" } : {}));
        if (!ok) return;
        idx = 0;
        openBox(false);
        renderDots(); // 단계가 올랐으면 더 길어짐
        ctx.say("한 번 더 연주해 볼까요? 다른 노래 카드도 골라 봐요!");
      } else {
        if (phEnd.has(idx)) phraseCheer();
        ctx.hint(() => box, "톡톡 눌러서 다음 음을 연주해요!");
      }
    });

    /** 한 소절 끝: 밴드가 다 같이 춤 + 짧은 칭찬 */
    function phraseCheer() {
      ctx.after(Math.max(250, BEAT * 1000), () => {
        if (mode !== "mine" || KP.celebrating) return;
        A.sfx("sparkle");
        bandEls.forEach((e, k) => ctx.after(k * 90, () => U.replay(e, "dance")));
        const c = U.el("div", "mb-cheer", KP.E(U.pick(["⭐", "🌟", "💖"])) + " " + KP.E("👏"));
        stage.appendChild(c);
        ctx.after(1150, () => c.remove());
        const [g, n] = RH.ph;
        KP.voice.say(n >= 3 && g / n >= 0.75 ? "박자에 딱딱 맞아요!" : U.pick(["좋아요!", "멋져요!", "잘했어요!"]));
        RH.ph = [0, 0];
      });
    }
    function setMode(m, speak) {
      mode = m;
      bListen.classList.toggle("sel", m === "listen");
      bMine.classList.toggle("sel", m === "mine");
      stage.classList.toggle("mine", m === "mine");
      stopPlay();
      idx = 0;
      renderDots();
      if (!speak) return;
      if (m === "listen") {
        listen();
        ctx.say(U.josa(A.SONGS[song].name, "을/를") + " 들어 봐요!");
      } else {
        ctx.say("화면을 톡톡 누를 때마다 다음 음이 나와요. 노래에 맞춰 눌러 봐요!");
        ctx.hint(() => box, "화면을 톡톡 눌러요!");
      }
    }
    ctx.tap(bListen, () => {
      A.sfx("select");
      setMode("listen", true);
    });
    ctx.tap(bMine, () => {
      A.sfx("select");
      setMode("mine", true);
    });

    ctx.init = () => {
      placeBand();
      requestAnimationFrame(() => (placeBand(), showCard()));
      setMode("listen");
      pick(song, false);
    };
    ctx.stopPlay = stopPlay;
  },
  start(ctx) {
    ctx.bgmWas = KP.audio.bgm.on;
    if (ctx.bgmWas) KP.audio.bgm.stop();
    ctx.init();
    ctx.say("노래를 골라요! 듣기를 누르면 오르골이 연주하고, 내가 연주를 누르면 직접 칠 수 있어요.");
    ctx.hint(() => ctx.body.querySelector(".mb-mode:not(.sel)"), "내가 연주를 눌러 봐요!");
  },
  stop(ctx) {
    ctx.stopPlay();
    if (ctx.bgmWas && KP.settings.get().bgm) KP.audio.bgm.start();
  },
});
