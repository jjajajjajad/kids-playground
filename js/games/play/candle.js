/* 생일 촛불 끄기 — 오늘의 주인공 동물 친구 생일! 케이크 위 촛불을 콕 눌러 후~
   - 일렁이는 불꽃, 끄면 바람 소리 + 연기 모락모락
   - 다 끄면 방이 환해지고 생일 축하 노래 + "○○야 생일 축하해!", 노래 끝에 케이크 크림이 주인공 코에 철퍼덕(웃긴 순간)
   - 점토 잔칫상(2026-12-25): 배경·케이크 5맛·초 5색은 assets/candle (굽기 tools/out/newgames4/b1-party-bake.py), 친구는 점토 인형 assets/clay/pose 8종
   - 판마다 케이크 맛(색)이 바뀌고, 놀이도 바뀜(round % 3): 그냥 촛불 → 케이크 꾸미기(동그라미를 콕) 먼저 → 노래 뒤 선물 상자 열기
   1단계: 촛불 3~5개, 끌 때마다 같이 세기 (아무거나) / 2단계: 4개 + '숫자 촛불' — 촛불마다 1~4 숫자(자리는 섞임), 1부터 차례로 후~
   3단계: 5개 숫자 촛불 + 장난꾸러기 촛불 2개가 한 번씩 다시 켜짐(다시 켜진 건 아무 때나 후~)
   - 차례가 아닌 촛불은 흔들흔들 + "다음은 둘!"(가벼운 틀림, 1번은 봐줌) → 2·3단계는 열쇠 별 대상
   - 촛불은 한 개당 76px 간격 이상(유아 손가락) — 가로 화면은 넓은 케이크에 한 줄, 세로 화면은 2단 케이크(아래단 앞줄·위단 뒷줄)에 엇갈려 꽂음
   - 노래는 2판에 한 번 전곡, 나머지는 앞 두 소절만(판 사이 기다림 줄이기) */
"use strict";
KP.game({
  id: "candle",
  icon: "🎂",
  name: "생일 촛불 끄기",
  cat: "play",
  levels: 3,
  score: "🎂",
  art: "clay",
  setup(ctx) {
    const U = KP.u;
    const DIR = "assets/candle/";
    const im = (f, cls) => '<img class="' + cls + '" src="' + f + '" alt="" draggable="false">';
    KP.css("candle", `
      .cd-room{flex:1;min-height:0;position:relative;margin:0 12px 12px;border-radius:24px;overflow:hidden;box-shadow:var(--shadow);background:#eeb393}
      .cd-room img{-webkit-user-drag:none;user-select:none}
      .cd-bg{position:absolute;max-width:none;pointer-events:none}
      /* 촛불 켜는 동안은 방을 살짝 어둑하게 → 다 끄면 환해짐 (필터 대신 덮개의 투명도만) */
      .cd-dim{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 55%,rgba(74,30,58,.08) 0 24%,rgba(84,34,50,.36) 88%);transition:opacity .9s;pointer-events:none}
      .cd-room.party .cd-dim{opacity:0}
      .cd-gar{position:absolute;top:-4px;pointer-events:none;display:none}
      .cd-room.tall .cd-gar{display:block;width:56%}
      .cd-gar.a{left:-4%}.cd-gar.b{right:-4%}
      .cd-banner{position:absolute;top:clamp(6px,1.8vh,16px);left:50%;transform:translateX(-50%);font-size:clamp(20px,3.2vw,34px);color:#7a4326;background:#fff3dc;padding:5px 22px;border-radius:20px;
        box-shadow:inset 0 3px 0 rgba(255,255,255,.9),0 5px 0 #dcb58a,0 9px 10px rgba(90,40,20,.22);white-space:nowrap;z-index:1}
      .cd-room.tall .cd-banner{left:10px;transform:none;top:clamp(46px,8.5vh,112px)}
      /* 식탁 뒤 친구들: 식탁 끝선에서 잘림 */
      .cd-back{position:absolute;left:0;right:0;top:0;overflow:hidden;pointer-events:none}
      .cd-pal{position:absolute;transform-origin:50% 90%}
      .cd-pal .br{position:absolute;inset:0;transform-origin:50% 90%;animation:cd-br 3.4s ease-in-out infinite alternate}
      .cd-pal:nth-child(2) .br{animation-delay:-1.3s}.cd-pal:nth-child(3) .br{animation-delay:-2.2s}
      @keyframes cd-br{to{transform:scale(1.012,.985)}}
      .cd-pal .p0,.cd-pal .p1{position:absolute;inset:0;width:100%;height:100%}
      .cd-pal .p1{opacity:0}.cd-pal.yay .p1{opacity:1}.cd-pal.yay .p0{opacity:0}
      .cd-pal.dance{animation:cd-dance .42s ease-in-out infinite alternate}
      .cd-pal.dance:nth-child(2){animation-delay:-.2s}.cd-pal.dance:nth-child(3){animation-delay:-.4s}
      @keyframes cd-dance{from{transform:rotate(-4deg)}to{transform:rotate(4deg) translateY(-4%)}}
      .cd-pal.hoo{animation:cd-puff .5s}
      @keyframes cd-puff{25%{transform:scale(1.05,.94)}55%{transform:rotate(var(--lean,5deg)) scale(.97,1.03)}}
      .cd-pal.hee{animation:cd-hee .5s}
      @keyframes cd-hee{30%{transform:translateY(-6%) scale(.98,1.03)}70%{transform:scale(1.04,.95)}}
      .cd-pal.bonk{animation:cd-bonk .7s}
      @keyframes cd-bonk{20%{transform:rotate(-9deg) scale(1.06,.92)}50%{transform:rotate(6deg)}75%{transform:rotate(-3deg)}}
      .cd-pal .cd-hat{position:absolute;left:41%;width:20%;top:calc(var(--ht)*100% - 21.5%);transform:rotate(7deg);transform-origin:50% 100%;transition:top .12s}
      .cd-pal.yay .cd-hat{top:calc(var(--ht)*100% - 26.5%)}
      .cd-pal.bonk .cd-hat{animation:cd-hatup .7s}
      @keyframes cd-hatup{35%{transform:translateY(-55%) rotate(-16deg)}70%{transform:rotate(12deg)}}
      /* 웃긴 순간: 케이크 크림이 날아와 코에 철퍼덕 */
      .cd-splat{position:absolute;left:43%;width:14%;top:calc(var(--ns)*100% - 9.5%);z-index:3;animation:cd-fly .5s linear}
      .cd-splat img{width:100%;display:block;animation:cd-flat .3s .5s ease-out}
      @keyframes cd-fly{0%{transform:translate(var(--dx),var(--dy)) rotate(0) scale(.5)}50%{transform:translate(calc(var(--dx)*.5),calc(var(--dy)*.5 - 130%)) rotate(200deg) scale(1.1)}100%{transform:none}}
      @keyframes cd-flat{35%{transform:scale(1.6,.6)}70%{transform:scale(.9,1.12)}}
      /* 케이크 */
      .cd-wrap{position:absolute;left:0;right:0;bottom:0;top:0;pointer-events:none;z-index:2}
      .cd-wrap>*{position:absolute}
      .cd-sh{border-radius:50%;background:radial-gradient(ellipse,rgba(80,35,20,.42) 40%,rgba(80,35,20,0) 70%)}
      .cd-plate{overflow:hidden}.cd-plate img{position:absolute;left:0;top:0;width:100%}
      .cd-c1,.cd-c2{max-width:none}
      .cd-wrap.boing .cd-c1{animation:cd-squash .35s;transform-origin:50% 100%}
      @keyframes cd-squash{35%{transform:scale(1.03,.94)}70%{transform:scale(.99,1.02)}}
      .cd-trim img{position:absolute;transform:translate(-50%,-100%)}
      /* 케이크 꾸미기: 옆면 동그라미 자리 3개 */
      .cd-tops{display:flex;justify-content:space-evenly;align-items:center;z-index:4}
      .cd-top{position:relative;width:var(--ts);aspect-ratio:1;border-radius:50%;border:4px dashed #fff;background:rgba(255,246,226,.5);box-shadow:inset 0 4px 6px rgba(90,40,20,.25);box-sizing:border-box;pointer-events:auto;cursor:pointer;font-size:calc(var(--ts)*.95);line-height:1;display:flex;align-items:center;justify-content:center}
      .cd-top::before{content:"";position:absolute;inset:-12px}
      .cd-top.on{border-color:transparent;background:none;box-shadow:none;pointer-events:none}
      .cd-top.on .e{animation:cd-stamp .34s ease-out;flex:none;width:1em;height:1em}
      @keyframes cd-stamp{0%{transform:scale(1.5)}45%{transform:scale(1.16,.84)}75%{transform:scale(.95,1.05)}}
      /* 선물 상자 */
      .cd-gift{position:absolute;aspect-ratio:1;z-index:8;cursor:pointer;animation:cd-drop .45s ease-in}
      @keyframes cd-drop{0%{transform:translateY(-160%)}62%{transform:none}78%{transform:scale(1.08,.9)}}
      .cd-gift>*{position:absolute}
      .cd-gift .sh{left:-6%;right:-6%;bottom:-9%;height:24%}
      .cd-gift .gb{left:4%;width:92%;bottom:0}
      .cd-gift .gf{clip-path:inset(27% 0 0 0)}
      .cd-gift .gl{left:0;width:100%;bottom:44%;transform-origin:50% 90%;animation:cd-peek .7s ease-in-out infinite alternate}
      @keyframes cd-peek{from{transform:rotate(-3deg)}to{transform:rotate(3deg) translateY(-7%)}}
      .cd-gift .gt{left:16%;width:68%;bottom:24%;font-size:0;opacity:0}
      .cd-gift .gt .e{width:100%;height:auto;display:block}
      .cd-gift .gg{inset:-45%;border-radius:50%;background:radial-gradient(circle,rgba(255,250,214,.95) 0 28%,rgba(255,236,150,0) 68%);opacity:0;transition:opacity .3s}
      .cd-gift.open .gg{opacity:1}
      .cd-gift.open .gl{animation:cd-lid .7s ease-out forwards}
      @keyframes cd-lid{0%{transform:scale(1.06,.85)}40%{transform:translate(45%,-120%) rotate(50deg)}100%{transform:translate(105%,10%) rotate(112deg);opacity:0}}
      .cd-gift.open .gt{opacity:1;animation:cd-toy .75s cubic-bezier(.3,1.5,.5,1) forwards}
      @keyframes cd-toy{from{transform:translateY(20%) scale(.5)}to{transform:translateY(-62%) scale(1.22)}}
      /* 촛불 */
      .cd-candles{inset:0;z-index:3}
      .cd-c{position:absolute;height:calc(var(--kh) + var(--fh)*.94);cursor:pointer;pointer-events:auto;z-index:2;transform-origin:50% 100%}
      .cd-c.front{z-index:3}
      .cd-c>*{pointer-events:none} /* 옆 촛불의 넓은 불빛이 손가락을 가로채지 않게 */
      .cd-c::before{content:"";position:absolute;left:0;right:0;top:-12px;bottom:0}
      .cd-c.hintGlow{border-radius:20px}
      .cd-stick{position:absolute;left:50%;bottom:0;height:var(--kh);width:calc(var(--kh)*.39);margin-left:calc(var(--kh)*-.195);transform-origin:50% 100%}
      .cd-foot{position:absolute;left:50%;bottom:calc(var(--kh)*-.05);width:calc(var(--kh)*.62);height:calc(var(--kh)*.16);margin-left:calc(var(--kh)*-.31);border-radius:50%;background:rgba(90,45,20,.22)}
      .cd-c.blow .cd-stick{animation:cd-press .22s}
      @keyframes cd-press{40%{transform:scale(1.12,.88)}}
      .cd-fl{position:absolute;left:50%;bottom:calc(var(--kh)*.94);height:var(--fh);width:calc(var(--fh)*.72);margin-left:calc(var(--fh)*-.36);transform-origin:50% 100%;transition:transform .2s,opacity .25s}
      .cd-glow{position:absolute;left:50%;top:55%;width:calc(var(--fh)*2.9);height:calc(var(--fh)*2.9);margin:calc(var(--fh)*-1.45) 0 0 calc(var(--fh)*-1.45);border-radius:50%;background:radial-gradient(circle,rgba(255,236,150,.85) 0 12%,rgba(255,206,96,.36) 38%,rgba(255,190,80,0) 68%);animation:cd-glow 1.2s ease-in-out infinite alternate}
      .cd-flame{position:absolute;inset:0;width:100%;height:100%;animation:cd-flick .34s ease-in-out infinite alternate;transform-origin:50% 100%}
      .cd-c:nth-child(2n) .cd-flame{animation-delay:-.2s}.cd-c:nth-child(3n) .cd-flame{animation-delay:-.11s}
      @keyframes cd-flick{from{transform:scale(1.03,.97) rotate(-3deg)}to{transform:scale(.93,1.08) rotate(3deg)}}
      @keyframes cd-glow{to{opacity:.65;transform:scale(.92)}}
      .cd-c.out .cd-fl{transform:scale(.1,0);opacity:0}
      .cd-c.out .cd-glow,.cd-c.out .cd-flame{animation:none}
      .cd-c.blow .cd-fl{transform:rotate(calc(var(--wd,1)*42deg)) scale(.7,.85)}
      .cd-smoke{position:absolute;left:50%;bottom:var(--kh);width:calc(var(--kh)*.32);margin-left:calc(var(--kh)*-.16);opacity:0;pointer-events:none;animation:cd-smoke 1.6s ease-out forwards;animation-delay:var(--dl)}
      @keyframes cd-smoke{0%{transform:scale(.35);opacity:.9}100%{transform:translate(var(--dx),-85%) scale(1.25,1.4);opacity:0}}
      /* 숫자는 점토가 아니라 또렷한 글자로 */
      .cd-num{position:absolute;left:50%;bottom:calc(var(--kh)*.2);width:var(--nb);height:var(--nb);margin-left:calc(var(--nb)*-.5);
        border-radius:50%;background:#fffdf6;color:#8c1d4a;box-shadow:0 0 0 3px var(--c1),0 4px 0 2px rgba(80,35,20,.28);display:flex;align-items:center;justify-content:center;
        font-size:calc(var(--nb)*.76);line-height:1;pointer-events:none;z-index:4}
      .cd-c.out .cd-num{opacity:.5}
      .cd-c.nope{animation:cd-nope .4s}
      @keyframes cd-nope{25%{transform:rotate(-8deg)}75%{transform:rotate(8deg)}}
      .cd-hoo{position:absolute;left:50%;bottom:96%;font-size:clamp(22px,3vw,32px);color:#7a4326;background:#fff3dc;border-radius:16px;padding:1px 12px;box-shadow:0 3px 0 #dcb58a;white-space:nowrap;pointer-events:none;z-index:5;animation:cd-hoo .8s ease-out forwards}
      @keyframes cd-hoo{from{opacity:0;transform:translate(-50%,10px)}30%{opacity:1}to{opacity:0;transform:translate(calc(-50% + var(--wd,1)*46px),-10px)}}
      /* 폰 가로: 높이가 낮아 이름판·"후~"를 줄여 서로 겹치지 않게 */
      .cd-room.low .cd-banner{font-size:18px;padding:3px 16px;top:4px}
      .cd-room.low .cd-hoo{font-size:18px;padding:0 9px;animation-name:cd-hoo2}
      @keyframes cd-hoo2{from{opacity:0;transform:translate(-50%,8px)}30%{opacity:1}to{opacity:0;transform:translate(calc(-50% + var(--wd,1)*46px),0)}}
      .cd-note{position:absolute;font-size:clamp(34px,5vw,58px);line-height:1;pointer-events:none;animation:cd-note 2.2s ease-out forwards;z-index:4}
      @keyframes cd-note{0%{transform:scale(.4);opacity:0}15%{transform:none;opacity:1}75%{opacity:1}100%{transform:translate(var(--dx),-200px) rotate(18deg);opacity:0}}
    `);
    const room = U.el("div", "cd-room");
    room.innerHTML =
      im(DIR + "bg.webp", "cd-bg") + '<div class="cd-dim"></div>' + im(DIR + "garland.webp", "cd-gar a") + im(DIR + "garland.webp", "cd-gar b") +
      '<div class="cd-back"></div><div class="cd-banner"></div>';
    const wrap = U.el("div", "cd-wrap");
    wrap.innerHTML =
      '<div class="cd-sh"></div><div class="cd-plate">' + im(DIR + "plate.webp", "") + "</div>" + im(DIR + "big-straw.webp", "cd-c1") + im(DIR + "small-mango.webp", "cd-c2") +
      '<div class="cd-trim"></div><div class="cd-candles"></div>';
    room.appendChild(wrap);
    ctx.body.appendChild(room);
    // 케이크·친구·벽을 눌러도 반응 (촛불·토핑·선물은 스스로 반응). 빈 곳을 거듭 누르면 남은 촛불이 살짝 흔들림
    KP.toy.poke(ctx, room, { skip: ".cd-c,.cd-top,.cd-tops,.cd-gift", friends: () => [...room.querySelectorAll(".cd-pal")], nudge: () => [...room.querySelectorAll(".cd-c:not(.out)")] });
    Object.assign(ctx, { room, wrap, back: U.$(".cd-back", room), candlesEl: U.$(".cd-candles", wrap), banner: U.$(".cd-banner", room) });
    // 점토 인형: [이름, 그림, 머리 꼭대기 자리(고깔), 코 자리(크림)] — 자리는 그림 높이에 대한 비율
    ctx.HEROES = [
      ["강아지", "dog", 0.225, 0.49], ["고양이", "cat", 0.24, 0.51], ["토끼", "rabbit", 0.37, 0.54], ["곰돌이", "bear", 0.225, 0.44],
      ["사자", "lion", 0.25, 0.49], ["돼지", "pig", 0.235, 0.5], ["코끼리", "elephant", 0.35, 0.52], ["공룡", "dino", 0.27, 0.5],
    ];
    // 케이크 맛: 딸기 · 초코 · 멜론 · 블루베리 · 망고 (아래층 = 이번 맛, 위층 = 두 칸 뒤 맛)
    ctx.CAKES = ["straw", "choco", "melon", "blue", "mango"];
    ctx.TOPS = ["🍓", "🍒", "🍩", "🍪", "🍬", "🥝", "🍊", "🍇"]; // 모두 점토 그림 있음 (초콜릿은 점토가 없어 도넛으로)
    ctx.GIFTS = [["🚂", "기차!"], ["🧸", "곰 인형!"], ["⚽", "공!"], ["🎈", "풍선!"], ["🚗", "자동차!"], ["🚀", "로켓!"], ["✈️", "비행기!"], ["🦖", "공룡!"]];
    ctx.CCOL = ["#ff5b6e", "#3aa0ff", "#3fd17a", "#ffb020", "#8a63ee"];
    const px = (el, o) => {
      for (const k in o) el.style[k] = Math.round(o[k] * 10) / 10 + "px";
    };
    /* 자리 잡기 (방 크기 W×H 기준, 위에서부터 px)
       가로 화면: 케이크 가운데 한 단에 촛불 한 줄, 주인공은 왼쪽·친구 둘은 오른쪽
       세로 화면: 2단 케이크에 촛불을 앞뒤로 엇갈려 꽂고, 주인공은 케이크 바로 뒤 */
    ctx.size = () => {
      const W = room.clientWidth,
        H = room.clientHeight;
      if (!W || !H) return;
      const n = ctx.nC || 3,
        SP = 76; // 촛불 간격(가운데~가운데)
      const tall = H > W * 1.05;
      room.classList.toggle("tall", tall);
      room.classList.toggle("low", !tall && H < 340);
      // 케이크·접시
      let cw, ch;
      if (tall) {
        cw = Math.min(W * 0.9, H * 0.52, 620);
        ch = cw * 0.58;
      } else {
        cw = Math.min(Math.max((n * SP) / 0.8, Math.min(W * 0.42, H * 0.8)), W * 0.64);
        ch = Math.min(cw * 0.6, H * 0.4);
      }
      const pw = cw * 1.2,
        ph = pw * 0.61 * Math.min(1, (ch / (cw * 0.697)) * 0.95); // 접시(납작하게 누름)
      const below = ph * 0.355 - ch * 0.16; // 케이크 밑변보다 접시가 더 내려오는 만큼
      const base = H - Math.max(8, H * (tall ? 0.05 : 0.025)) - below;
      const top = base - ch,
        cx = W / 2,
        L = cx - cw / 2;
      px(U.$(".cd-c1", wrap), { left: L, top, width: cw, height: ch });
      const pc = base - ch * 0.16; // 접시 가운데
      px(U.$(".cd-plate", wrap), { left: cx - pw / 2, top: pc - ph * 0.225, width: pw, height: ph * 0.58 });
      U.$(".cd-plate img", wrap).style.height = ph + "px";
      px(U.$(".cd-sh", wrap), { left: cx - pw * 0.56, top: pc - ph * 0.1, width: pw * 1.18, height: ph * 0.62 });
      const c2 = U.$(".cd-c2", wrap);
      c2.style.display = tall ? "" : "none";
      const sw = cw * 0.56,
        sh = sw * 0.78,
        sTop = top + ch * 0.2 - sh;
      if (tall) px(c2, { left: cx - sw / 2, top: sTop, width: sw, height: sh });
      // 크림 두르기: 밑변 앞쪽 둥근 선을 따라 (크림·딸기 번갈아)
      const tr = U.$(".cd-trim", wrap),
        N = 9;
      if (!tr.firstChild) tr.innerHTML = Array.from({ length: N }, (_, i) => (i % 2 ? KP.E("🍓") : im(DIR + "cream.webp", ""))).join("");
      Array.from(tr.children).forEach((e, i) => {
        const u = ((i + 0.5) / N) * 2 - 1,
          w = cw * (i % 2 ? 0.075 : 0.105);
        px(e, { left: cx + u * cw * 0.5, top: base - ch * 0.16 * (1 - Math.sqrt(1 - u * u)) + cw * 0.018, width: w, height: w * (i % 2 ? 1 : 0.92) });
      });
      // 꾸미기 자리
      const box = U.$(".cd-tops", wrap);
      wrap.style.setProperty("--ts", Math.round(U.clamp(ch * 0.36, 56, 104)) + "px");
      if (box) px(box, { left: L + cw * 0.06, top: top + ch * 0.36, width: cw * 0.88, height: ch * 0.48 });
      // 촛불
      const surf = top + ch * 0.15,
        kh = tall ? U.clamp(H * 0.13, 72, 150) : U.clamp(H * 0.23, 62, 150),
        fh = kh * 0.52;
      wrap.style.setProperty("--kh", Math.round(kh) + "px");
      wrap.style.setProperty("--fh", Math.round(fh) + "px");
      wrap.style.setProperty("--nb", Math.round(U.clamp(kh * 0.38, 30, 54)) + "px");
      const cs = Array.from(ctx.candlesEl.children),
        m = cs.length;
      const step = tall ? (cw * 0.78) / Math.max(1, m - 1) : Math.max(SP, Math.min((cw * 0.8) / m, 120));
      cs.forEach((c, i) => {
        // 세로: 5개 앞 0·2·4 / 뒤 1·3, 4개 앞 0·3 / 뒤 1·2, 3개 앞 0·2 / 뒤 1
        const front = tall && (m === 4 ? i === 0 || i === 3 : i % 2 === 0);
        let x, y, w;
        if (tall) {
          x = m === 4 ? [-0.39, -0.135, 0.135, 0.39][i] * cw : (i - (m - 1) / 2) * step;
          if (!front && m === 5) x *= 0.72;
          y = !front ? sTop + sh * 0.14 : Math.abs(x) < 2 ? top + ch * 0.27 : surf + ch * 0.02;
          w = front ? Math.min(cw * 0.36, 150) : m === 3 ? sw * 0.8 : cw * 0.27;
        } else {
          x = (i - (m - 1) / 2) * step;
          y = surf + (i % 2 ? -1 : 1) * ch * 0.025;
          w = step;
        }
        c.classList.toggle("front", front);
        px(c, { left: cx + x - w / 2, width: w, top: y - kh - fh * 0.94 });
      });
      // 식탁 뒤 끝선: 세로 화면은 손님 얼굴이 앞줄 불꽃 위로 보이게 맞춤
      const S2t = W * 0.62,
        fTop = surf - kh - fh;
      const tableY = tall ? U.clamp(fTop + S2t * 0.27, H * 0.42, H * 0.62) : H * 0.76;
      // 배경: 식탁 뒤 끝선(그림의 69.5%)을 tableY 에 맞춤
      const s = Math.max(W / 1024, tableY / 478, (H - tableY) / 210);
      px(U.$(".cd-bg", room), { width: 1024 * s, height: 688 * s, left: (W - 1024 * s) / 2, top: tableY - 478 * s });
      // 식탁 뒤 친구들: 발은 식탁에 가려짐
      ctx.back.style.height = tableY + "px";
      // headY = 머리 꼭대기 자리. 다리가 짧은 인형(토끼·코끼리)도 발이 보이지 않게 floor 아래까지 내림
      const place = (e, x, headY, S, floor) => e && px(e, { left: x - S / 2, top: Math.max(headY - S * +e.dataset.ht, floor - S * 0.82), width: S, height: S });
      const [h, a, b] = ctx.back.children;
      const side = (W - cw * 1.1) / 2;
      if (tall) {
        const hy = Math.max(H * 0.135, 84),
          cut = Math.min(sTop + sh * 0.12, tableY); // 케이크 위층에 발이 가려짐
        place(h, cx, hy, U.clamp((cut - hy) / 0.575, W * 0.5, W * 1.05), cut);
        place(a, W * 0.11, fTop - S2t * 0.3, S2t, tableY);
        place(b, W * 0.89, fTop - S2t * 0.3, S2t, tableY);
      } else {
        const S = Math.min((tableY * 0.72) / 0.62, side * 1.6);
        const S2 = Math.min(S * 0.86, side * 1.6);
        place(h, side * 0.54, tableY - S * 0.62, S, tableY);
        place(a, W - side * 0.8, tableY - S2 * 0.58, S2, tableY);
        place(b, W - side * 0.3, tableY - S2 * 0.5, S2, tableY);
      }
      // 선물 상자
      const g = U.$(".cd-gift", room);
      if (g) {
        const gs = tall ? Math.min(W * 0.46, H * 0.26) : Math.min(H * 0.42, side * 0.8, 250);
        px(g, { width: gs, left: tall ? cx - gs / 2 : W - side * 0.55 - gs / 2, top: H - gs * 1.12 });
      }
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
    const k5 = ctx.CAKES.length;
    U.$(".cd-c1", ctx.wrap).src = "assets/candle/big-" + ctx.CAKES[ctx.round % k5] + ".webp";
    U.$(".cd-c2", ctx.wrap).src = "assets/candle/small-" + ctx.CAKES[(ctx.round + 2) % k5] + ".webp";
    U.$$(".cd-tops,.cd-gift,.cd-note", ctx.room).forEach((e) => e.remove());
    const hero = U.pick(ctx.HEROES.filter((h) => h !== ctx.lastHero));
    ctx.lastHero = hero;
    // 주인공(고깔) + 손님 둘 — 자세 두 장(기다림·만세)을 겹쳐 두고 바꿔 보임
    const pals = [hero].concat(U.sample(ctx.HEROES.filter((h) => h !== hero), 2)).map((h, i) => {
      const p = (k, c) => '<img class="' + c + '" src="assets/clay/pose/' + h[1] + "-" + k + '.webp" alt="" draggable="false">';
      const e = U.el("div", "cd-pal", '<div class="br">' + p(i ? "wave" : "stand", "p0") + p("happy", "p1") + (i ? "" : '<img class="cd-hat" src="assets/candle/hat.webp" alt="" draggable="false">') + "</div>");
      e.dataset.ht = h[2];
      e.style.setProperty("--ht", h[2]);
      e.style.setProperty("--ns", h[3] - 0.045); // 만세 그림은 조금 위
      return e;
    });
    ctx.back.replaceChildren(...pals);
    ctx.room.classList.remove("party");
    ctx.banner.textContent = hero[0] + " 생일";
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
      if (numbered) ctx.say("오늘은 " + hero[0] + " 생일! 숫자 " + ORDER_TXT + " 🎂", "오늘은 " + hero[0] + " 생일! " + ORDER_TXT);
      else ctx.say("오늘은 " + hero[0] + " 생일! 촛불을 콕 눌러서 후~ 불어 줘요 🎂");
    };
    const candles = Array.from({ length: n }, (_, i) => {
      const c = U.el("div", "cd-c");
      c.style.setProperty("--c1", ctx.CCOL[i % ctx.CCOL.length]);
      c.dataset.tap = "1";
      c.innerHTML = '<div class="cd-foot"></div><img class="cd-stick" src="assets/candle/candle' + (i % 5) + '.webp" alt="" draggable="false"><div class="cd-fl"><div class="cd-glow"></div><img class="cd-flame" src="assets/candle/flame.webp" alt="" draggable="false"></div>' + (numbered ? '<div class="cd-num">' + nums[i] + "</div>" : "");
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
      // 주인공이 볼을 부풀려 후~ (바람은 주인공 반대쪽으로), 손님은 폴짝
      const tall = ctx.room.classList.contains("tall");
      c.style.setProperty("--wd", tall ? (i % 2 ? -1 : 1) : 1);
      pals[0].style.setProperty("--lean", tall ? "0deg" : "6deg");
      U.replay(pals[0], "hoo");
      U.replay(pals[1 + (left % 2)], "hee");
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
        for (let s = 0; s < 2; s++) {
          const sm = U.el("img", "cd-smoke");
          sm.src = "assets/candle/smoke.webp";
          sm.alt = "";
          sm.style.cssText = "--dl:" + s * 0.35 + "s;--dx:" + U.randf(-14, 14) + "px";
          c.appendChild(sm);
          ctx.after(2100, () => sm.remove());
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
          U.replay(ctx.wrap, "boing");
          U.replay(pals[put % 3], "hee");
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
      ctx.wrap.appendChild(box);
      ctx.size();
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
        const gi = (f, c) => '<img class="' + c + '" src="assets/candle/' + f + '.webp" alt="" draggable="false">';
        // 상자 뒤 → 장난감 → 상자 앞면 → 뚜껑 순서로 겹쳐서 안에서 솟아오르게
        const g = U.el("div", "cd-gift", '<div class="cd-sh sh"></div><div class="gg"></div>' + gi("gift-box", "gb") + '<div class="gt">' + KP.E(gift[0]) + "</div>" + gi("gift-box", "gb gf") + gi("gift-lid", "gl"));
        g.dataset.tap = "1";
        ctx.room.appendChild(g);
        ctx.size();
        ctx.after(280, () => A.sfx("drop"));
        ctx.say("선물이다! 선물을 열어 봐요! 🎁", "선물이다! 선물을 열어 봐요!");
        ctx.hint(() => g, "선물을 열어 봐요!");
        ctx.fast(g, () => {
          if (g.classList.contains("open")) return;
          ctx.hint(null);
          g.classList.add("open");
          pals.forEach((p) => U.replay(p, "hee"));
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
      ctx.room.classList.add("party");
      pals.forEach((p) => {
        p.classList.remove("hoo", "hee");
        p.classList.add("yay", "dance");
      });
      KP.voice.say("다 껐다! 다 같이 노래해요!");
      await ctx.wait(1500);
      // 2판에 한 번은 전곡, 나머지는 앞 두 소절만 (판 사이 기다림 줄이기)
      const song = A.SONGS.birthday.notes;
      const len = A.melody(ctx.round % 2 === 1 ? song : song.slice(0, 12), /* 첫 판은 짧게(열 때마다 9초 전곡 대기였음), 2·4번째 판에 전곡 */ { beat: 0.36, inst: "bell", vol: 0.22 }) || 1;
      // 풍선·별·사탕이 둥실둥실
      const notes = ["🎈", "⭐", "🍬", "🎈"];
      for (let k = 0; k < 8; k++)
        ctx.after(k * len * 125, () => {
          const e = U.el("div", "cd-note", KP.E(U.pick(notes)));
          e.style.cssText = "left:" + U.randf(10, 85) + "%;top:" + U.randf(45, 75) + "%;--dx:" + U.randf(-40, 40) + "px";
          ctx.room.appendChild(e);
          ctx.after(2300, () => e.remove());
        });
      await ctx.wait(len * 1000 + 300);
      // 웃긴 순간: 케이크 크림이 날아와 주인공 코에 철퍼덕 → 고깔이 들썩, 손님은 까르르
      pals.forEach((p) => p.classList.remove("dance"));
      const hr = pals[0].getBoundingClientRect(),
        kr = U.$(".cd-c1", ctx.wrap).getBoundingClientRect();
      const sp = U.el("div", "cd-splat", '<img src="assets/candle/cream.webp" alt="" draggable="false">');
      sp.style.setProperty("--dx", Math.round(kr.left + kr.width * 0.3 - (hr.left + hr.width / 2)) + "px");
      sp.style.setProperty("--dy", Math.round(kr.top - (hr.top + hr.height * (hero[3] - 0.045))) + "px");
      U.$(".br", pals[0]).appendChild(sp);
      A.sfx("whoosh");
      ctx.after(500, () => {
        A.sfx("boing");
        U.replay(pals[0], "bonk");
        U.replay(pals[1], "hee");
        U.replay(pals[2], "hee");
      });
      await ctx.wait(1250);
      if (kind === 2) await openGift();
      ctx.score.add();
      ctx.round++;
      const big = ctx.round % 4 === 0;
      if (!numbered) ctx.noStar(); // 1단계: 누르기만 하면 꺼지는 촛불(틀릴 수 없음) → 열쇠 별 없음 (2·3단계는 숫자 차례)
      const alt = !big && ctx.round % 2 === 0; // 칭찬 돌려 쓰기: 두 판에 한 번은 "생일 축하합니다!"(녹음된 문장)
      const ok = await ctx.win({ big, msg: alt ? "생일 축하합니다!" : U.josa(hero[0], "아/야") + " 생일 축하해!", say: alt ? "생일 축하합니다!" : "생일 축하해!" });
      if (ok) this.next(ctx);
    };
  },
});
