/* 꽃 키우기 — 물뿌리개로 물 주고, 해님을 누르면 쑥쑥!
   - 화분 3개: 씨앗 → 싹 → 봉오리 → 꽃 (꽃 종류는 랜덤) — 물 주기·해님 3번이면 꽃 (예전 4번은 지루해서 줄임, 2026-11-08)
   - 물뿌리개를 끌어다 화분에 겹치게 대면(몸통이든 주둥이든) 물방울이 떨어짐 → 흙이 촉촉해지면 해님 누르기 → 한 단계 자람
   - 꽃이 피면 잠시 그대로 두고 감상(꽃을 콕 → 이름) → 축하 뒤 정원으로
   - 가만히 있으면 반투명 물뿌리개가 목마른 화분까지 날아가 '끌기'를 보여 줌
   - 핀 꽃은 "내 정원"(KP.store "grow:garden")에 영구 저장 → 정원이 날마다 커짐, 🌼 단추로 정원 보기
   - 화분 상태도 저장(KP.store "grow:pots") → 껐다 켜도 이어서 키우기
   - 나비·벌이 날아다님 (꽃이 많을수록 더 많이)
   - (2026-11-09 2라운드) '물→해님' 반복만 하던 것 → 물이 옆 화분으로 퍼져 여러 화분이 함께 자라고,
     꽃 한 번 피울 때마다 돌봄 일이 하나씩 끼어듦(번갈아): ☁️ 구름이 해님을 가림 → 쓱쓱 치우기 / 🐛 봉오리에 애벌레 → 콕 누르면 나비가 되어 날아감
   - (2026-12-24) 씨앗을 아이가 직접 고름(꽃 + 딸기·토마토·사과·옥수수·수박·가지) → 열매는 배고픈 동물 친구가 찾아와 톡톡 따 주면 냠냠
     (무엇이 자랄지 고르고, 다 자란 뒤 할 일이 생김 — 예전엔 늘 정해진 꽃이 피고 끝)
   - (2026-12-25) 점토 장면: 봄 밭 배경(assets/play-clay/seasons/spring.jpg) + 점토 해·구름·벌·나비·꽃·열매·동물(assets/clay).
     화분·물뿌리개·씨앗·싹·줄기·봉오리·덤불(assets/grow/*.webp)은 코드로 빚은 임시 그림 — 코덱스 그림(w01·w02)이 오면 같은 이름으로 바꿔 끼움(자리는 아래 ART 표).
     점토 그림이 아직 없는 꽃(장미·벚꽃·무궁화·히아신스)은 씨앗 고르기에 안 나옴 → assets/clay 에 그림이 생기면 저절로 다시 나옴. 꽃이 피면 무지개가 뜸 */
"use strict";
KP.game({
  id: "grow",
  icon: "🌱",
  name: "꽃 키우기",
  cat: "make",
  art: "clay",
  setup(ctx) {
    const U = KP.u,
      A = KP.audio;
    KP.css("grow", `
      .gr{flex:1;min-height:0;position:relative;margin:0 12px 12px;border-radius:28px;overflow:hidden;box-shadow:var(--shadow);
        background:#bfe3f5 url(assets/play-clay/seasons/spring.jpg) 50% 100%/cover no-repeat}
      .gr-veil{position:absolute;inset:0;pointer-events:none;background:linear-gradient(rgba(255,255,255,.22),rgba(255,255,255,.1) 55%,rgba(255,255,255,0))}
      .gr-sun{position:absolute;right:3%;top:3%;width:clamp(100px,21vh,180px);height:clamp(100px,21vh,180px);display:flex;align-items:center;justify-content:center;z-index:3}
      .gr-sun .e{width:100%;height:100%;animation:grSun 3.4s ease-in-out infinite}
      .gr-sun:active .e{transform:scale(.92)}
      @keyframes grSun{50%{transform:translateY(-4%) rotate(-5deg)}}
      .gr-sun.shine::before{content:"";position:absolute;inset:-60%;border-radius:50%;background:radial-gradient(circle,rgba(255,236,120,.9),rgba(255,236,120,0) 65%);animation:grGlow 1.4s ease-out}
      @keyframes grGlow{from{transform:scale(.4);opacity:1}to{transform:scale(1.6);opacity:0}}
      .gr-beam{position:absolute;pointer-events:none;z-index:1;background:linear-gradient(rgba(255,240,150,.75),rgba(255,240,150,0));transform-origin:top center;animation:grBeam 1.5s ease-out forwards;border-radius:40px}
      @keyframes grBeam{from{opacity:0}25%{opacity:1}to{opacity:0}}
      .gr-cloud{position:absolute;top:8%;font-size:clamp(50px,9vh,90px);opacity:.95;animation:grCloud 40s linear infinite}
      @keyframes grCloud{from{transform:translateX(-30vw)}to{transform:translateX(110vw)}}
      .gr-garden{position:absolute;left:12px;top:12px;z-index:3;display:flex;align-items:center;gap:6px;font-size:clamp(18px,2.4vw,24px);background:#fff7e3;border-radius:22px;padding:8px 14px;box-shadow:0 5px 0 #d7b783,0 8px 6px rgba(70,35,10,.22);min-height:64px}
      .gr-garden .e{font-size:1.6em}
      .gr-garden b{font-weight:400;color:var(--coral)}
      .gr-pots{position:absolute;left:0;right:0;bottom:3%;display:flex;justify-content:space-evenly;align-items:flex-end;z-index:2;pointer-events:none}
      .gr-pots>.gr-pot{pointer-events:auto}
      .gr-pot{position:relative;width:clamp(100px,19vw,200px);aspect-ratio:100/170;transition:transform .2s}
      .gr-pot.over{transform:scale(1.06)}
      /* 화분 한 칸(가로 W, 세로 1.7W): 아래에 화분 그림, 흙 한가운데에서 식물이 올라옴. 식물 칸은 W×W 라 안의 % 가 곧 화분 폭 기준 */
      .gr-pot::after{content:"";position:absolute;left:8%;right:8%;bottom:-2.5%;height:7%;border-radius:50%;background:rgba(60,35,15,.3);z-index:-1}
      .gr-potimg{position:absolute;left:0;bottom:0;width:100%;display:block;pointer-events:none}
      .gr-plant{position:absolute;left:0;width:100%;aspect-ratio:1;bottom:41.5%;pointer-events:none;transform-origin:50% 100%}
      .gr-plant>*{position:absolute;left:50%;transform:translateX(-50%);display:block}
      .gr-plant .e{height:auto;aspect-ratio:1}
      .gr-plant.grow{animation:grGrow .8s cubic-bezier(.3,1.5,.5,1)}
      @keyframes grGrow{from{transform:scaleY(.4) scaleX(.8)}}
      .gr-pot.over .gr-plant{animation:grSip .42s ease-in-out infinite}
      @keyframes grSip{50%{transform:scale(1.07,.93)}}
      .gr-wet{position:absolute;width:9%;pointer-events:none;animation:popIn .3s}
      .gr-need{position:absolute;left:50%;top:76%;margin-left:-.8em;z-index:1;font-size:clamp(24px,3.6vh,38px);background:#fff7e3;border-radius:50%;width:1.6em;height:1.6em;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 0 #d7b783,0 5px 5px rgba(70,35,10,.25);animation:bob 1.6s ease-in-out infinite;pointer-events:none}
      .gr-need .e,.gr-need img{width:.95em;height:.95em;object-fit:contain}
      .gr-can{position:absolute;left:2.5%;top:19%;width:clamp(110px,27vh,220px);z-index:5;touch-action:none;cursor:grab}
      .gr-can::after{content:"";position:absolute;left:6%;right:28%;bottom:-9%;height:14%;border-radius:50%;background:rgba(60,35,15,.26);z-index:-1;transition:opacity .2s,transform .2s}
      .gr-can.drag::after{opacity:.45;transform:translateY(14px) scale(.8)}
      .gr-can img{width:100%;display:block;transition:transform .2s;transform-origin:70% 60%;pointer-events:none}
      .gr-can.drag img{transform:scale(1.08)}
      .gr-can.pour img{transform:rotate(28deg) scale(1.08)}
      .gr-rainbow{position:absolute;left:42%;top:5%;width:min(190px,30vh,44vw);margin-left:calc(min(190px,30vh,44vw) / -2);z-index:1;pointer-events:none;animation:grRainbow 4.2s ease-in-out forwards}
      @keyframes grRainbow{0%{transform:translateY(40%) scale(.3);opacity:0}14%{transform:translateY(-4%) scale(1.08);opacity:1}22%{transform:none}84%{transform:none;opacity:1}100%{transform:translateY(-10%);opacity:0}}
      .gr-can.drag{cursor:grabbing}
      .gr-fx{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:4}
      .gr-bug{position:absolute;left:0;top:0;font-size:clamp(34px,5vh,50px);z-index:3;pointer-events:none}
      /* 돌봄 일: 해님을 가리는 구름, 봉오리의 애벌레 */
      .gr-shade{position:absolute;right:-1%;top:-4%;width:clamp(160px,28vh,250px);height:clamp(160px,28vh,250px);z-index:4;touch-action:none;display:flex;align-items:center;justify-content:center;transition:transform .5s cubic-bezier(.3,1.2,.5,1),opacity .5s}
      .gr-shade .e{width:100%;height:100%;filter:grayscale(.55) brightness(.9);pointer-events:none}
      .gr-shade.in{animation:grShadeIn .9s cubic-bezier(.3,1.2,.5,1)}
      @keyframes grShadeIn{from{transform:translateX(-45vw);opacity:0}}
      .gr-shade.away{transform:translateX(60vw) !important;opacity:0}
      .gr-cat{position:absolute;z-index:4;width:72px;height:72px;display:flex;align-items:center;justify-content:center;font-size:46px;animation:grCrawl 1.1s ease-in-out infinite}
      @keyframes grCrawl{50%{transform:translateX(6px) rotate(8deg)}}
      .gr-cat.fly{animation:grFlyOff 1.5s ease-in forwards;pointer-events:none}
      @keyframes grFlyOff{30%{transform:translateY(-30px) scale(1.2)}100%{transform:translate(30vw,-60vh) scale(.8) rotate(20deg);opacity:0}}
      @media (orientation:landscape) and (max-height:500px){ .gr-shade{width:clamp(110px,38vh,160px);height:clamp(110px,38vh,160px)} }
      /* 씨앗 고르기 · 배고픈 친구 */
      .gr-seeds{position:absolute;left:50%;top:15%;transform:translateX(-50%);z-index:6;display:grid;grid-template-columns:repeat(4,auto);gap:clamp(8px,1.6vw,18px);padding:clamp(8px,1.4vw,16px);background:rgba(255,250,235,.94);border-radius:28px;box-shadow:var(--shadow);animation:popIn .4s cubic-bezier(.2,1.5,.4,1)}
      .gr-seed{width:clamp(84px,11vw,132px);min-height:clamp(96px,19vh,156px);background:linear-gradient(#f2d9a6 0 16%,#fff7e2 16%);border-radius:14px 14px 20px 20px;box-shadow:0 6px 0 #cfa869;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:4px;padding:18% 4px 8px;font-size:clamp(15px,1.7vw,20px);color:var(--ink);animation:itemIn .4s backwards;animation-delay:calc(var(--i) * 80ms)}
      .gr-seed .e{width:62%;height:auto;aspect-ratio:1}
      .gr-seed:active{transform:translateY(4px)}
      .gr-pal{position:absolute;left:64.5%;bottom:5%;transform:translateX(-50%);z-index:2;width:clamp(76px,17vh,140px);height:clamp(76px,17vh,140px);animation:grPalIn .7s cubic-bezier(.3,1.4,.5,1);transition:transform .6s,opacity .6s;pointer-events:none}
      .gr-pal .e{width:100%;height:100%}
      .gr-pal::after{content:"";position:absolute;left:12%;right:12%;bottom:-8%;height:14%;border-radius:50%;background:rgba(60,35,15,.26);z-index:-1}
      .gr-pal.nom .e{animation:grNom .22s ease-in-out 3}
      .gr-pal.bye{transform:translateX(40vw);opacity:0}
      @keyframes grPalIn{from{transform:translateX(40vw)}}
      @keyframes grNom{50%{transform:scale(1.12,.88)}}
      @media (max-aspect-ratio:1/1){ .gr-seeds{top:24%;grid-template-columns:repeat(2,auto)} .gr-seed{width:clamp(104px,30vw,170px);min-height:clamp(96px,14vh,170px);padding-top:12%} .gr-pal{left:17%;bottom:3%;width:min(17vh,29vw);height:min(17vh,29vw);animation-name:grPalInL} .gr-pal.bye{transform:translateX(-70vw)} }
      @keyframes grPalInL{from{transform:translateX(-70vw)}}
      @media (orientation:landscape) and (max-height:500px){ .gr-seeds{top:4%;padding:8px} .gr-seed{width:84px;min-height:92px;padding-top:20px;font-size:14px} .gr-seed .e{width:48px} .gr-pal{width:92px;height:92px} }
      .gr-view{position:absolute;inset:0;z-index:8;display:none;flex-direction:column;background:#8fd0f0 url(assets/play-clay/seasons/summer.jpg) 50% 100%/cover no-repeat}
      .gr-view.show{display:flex;animation:enter .3s}
      .gr-vtop{display:flex;align-items:center;gap:10px;padding:12px 14px;font-size:clamp(20px,3vw,30px)}
      .gr-vtop>div{background:#fff7e3;border-radius:999px;padding:4px 16px;box-shadow:0 4px 0 #d7b783}
      .gr-vtop .btn{font-size:clamp(18px,2.4vw,22px);min-height:64px}
      .gr-vscroll{flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;position:relative;z-index:1}
      .gr-vgrid{margin-top:auto;display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-end;gap:2px clamp(6px,2vw,22px);padding:20px 14px 18px}
      .gr-vgrid .gr-vf{min-width:var(--fs,74px)}
      .gr-vbug{position:absolute;left:0;top:0;font-size:clamp(32px,5vh,46px);pointer-events:none;z-index:2;animation:grFly var(--d,11s) ease-in-out infinite alternate;animation-delay:var(--dl,0s)}
      @keyframes grFly{0%{transform:translate(8vw,42vh) rotate(-8deg)}25%{transform:translate(34vw,30vh) rotate(8deg)}50%{transform:translate(58vw,46vh) rotate(-6deg)}75%{transform:translate(76vw,32vh) rotate(6deg)}100%{transform:translate(86vw,48vh) rotate(-8deg)}}
      .gr-ghost{position:absolute;z-index:6;pointer-events:none;opacity:0;width:clamp(110px,27vh,220px)}
      .gr-ghost img{width:100%;display:block}
      .gr-pot.bloom{animation:grBloom 1.2s ease-in-out infinite}
      @keyframes grBloom{50%{transform:translateY(-4%) rotate(2deg)}}
      .gr-vf{display:flex;flex-direction:column;align-items:center;font-size:var(--fs,74px);line-height:1;animation:itemIn .4s backwards;animation-delay:calc(var(--i) * 18ms)}
      .gr-vf .e{animation:grSway 3s ease-in-out infinite;animation-delay:calc(var(--i) * -0.37s);transform-origin:bottom center}
      .gr-vf small{font-size:12px;color:#2e6b2a;margin-top:2px;background:#fff7e3;border-radius:999px;padding:1px 7px}
      .gr-vgrid.many .e{animation:none} /* 꽃이 아주 많으면 살랑임을 멈춰 부드럽게 */
      @keyframes grSway{50%{transform:rotate(6deg)}}
      .gr-vempty{grid-column:1/-1;width:auto;text-align:center;font-size:22px;color:#2e6b2a;margin-top:40px;background:#fff7e3;border-radius:22px;padding:12px 18px}
      @media (prefers-reduced-motion:reduce){.gr-sun .e,.gr-cloud,.gr-vf .e{animation:none}}
      @media (max-aspect-ratio:1/1){ .gr{margin:0 10px 10px} .gr-can,.gr-ghost{width:min(36vw,25vh)} .gr-can{top:21%}
        /* 세로 화면: 화분 셋을 삼각형으로(가운데가 앞) — 한 줄이면 화분이 작고 가운데가 텅 빔 */
        .gr-pots{--pw:min(37vw,19vh);justify-content:flex-start;bottom:2.5%} .gr-pot{width:var(--pw);flex:0 0 auto}
        .gr-pot:nth-child(odd){margin-bottom:calc(var(--pw)*.92)} .gr-pot:nth-child(2){margin:0 calc((100% - var(--pw)*3)/2);z-index:1}
        .gr-rainbow{left:50%;top:21%} }
      /* 폰 가로(키 작은 가로 화면): 화분 상자가 해님 자리까지 올라가 해님을 덮던 문제(2026-11-09) → 화분·물뿌리개를 높이 기준으로 줄임 */
      @media (orientation:landscape) and (max-height:500px){ .gr-pot{width:min(19vw,25vh)} .gr-sun{width:clamp(80px,24vh,120px);height:clamp(80px,24vh,120px)} .gr-can,.gr-ghost{width:clamp(104px,28vh,130px)} .gr-can{top:27%} }
    `);

    const FLOWERS = [
      ["🌷", "튤립", "#ff5d73"], ["🌻", "해바라기", "#ffc531"], ["🌹", "장미", "#e8253f"], ["🌸", "벚꽃", "#ffb3cf"],
      ["🌼", "데이지", "#fff3a0"], ["🌺", "무궁화", "#ff6fa8"], ["🪻", "히아신스", "#9a73d4"],
      // 열매 (4번째 값 1). 저장된 화분은 번호(kind)로 기억하니 순서를 바꾸지 말고 뒤에만 추가할 것
      ["🍓", "딸기", "#ff5d73", 1], ["🍅", "토마토", "#ff5a3c", 1], ["🍎", "사과", "#e8253f", 1], ["🌽", "옥수수", "#ffd23f", 1], ["🍉", "수박", "#4cbf4a", 1], ["🍆", "가지", "#8a5fc7", 1],
    ];
    const isFruit = (p) => !!FLOWERS[p.kind][3];
    const HUNGRY = [["🐰", "토끼"], ["🐵", "원숭이"], ["🐻", "곰"], ["🐷", "돼지"], ["🐘", "코끼리"], ["🐼", "판다"], ["🐶", "강아지"]];
    const FRUITS = 3; // 화분 하나에 열리는 열매 수
    KP.loadE(FLOWERS.map((f) => f[0]).concat(["🦋", "🐝"]));
    const STAGE_NAMES = ["씨앗", "싹", "잎", "봉오리", "꽃"];
    // "튤립 꽃이 피었어요!" — 꽃 이름 + 공용 꼬리말 조각이라 모두 자연 음성 ("튤립이 피었어요!" 는 해바라기만 녹음돼 있었음, 2026-11-09)
    const bloomMsg = (n) => (n.endsWith("꽃") ? n + "! 꽃이 피었어요!" : n + " 꽃이 피었어요!");
    // 자라는 순서: 씨앗(0) → 싹(1) → 봉오리(3) → 꽃(4). '잎(2)' 단계는 건너뜀 (예전에 저장된 2 는 3 으로)
    const NEXT = { 0: 1, 1: 3, 2: 3, 3: 4 };

    /* ---------- 저장된 상태 ---------- */
    // empty: 아직 씨앗을 안 심은 빈 화분 (씨앗 고르기에서 심음)
    const newPot = () => ({ stage: 0, water: 0, kind: 0, empty: true });
    let pots = KP.store.get("grow:pots", null);
    if (!Array.isArray(pots) || pots.length !== 3) pots = [newPot(), newPot(), newPot()];
    pots = pots.map((p) => (p && FLOWERS[p.kind] ? p : newPot()));
    const savePots = () => KP.store.set("grow:pots", pots);
    const garden = () => KP.store.get("grow:garden", []);

    /* ---------- 화면 ---------- */
    const scene = U.el("div", "gr");
    scene.append(U.el("div", "gr-veil"));
    const cl1 = U.el("div", "gr-cloud", KP.E("☁️")); // 배경에 구름이 이미 있어 떠다니는 것은 하나만
    cl1.style.animationDelay = "-9s";
    scene.append(cl1);
    // 그림 자리표: [파일, 화분 폭을 100 으로 본 폭, 흙에서 올라온 높이] — 코덱스 그림으로 바꿔 끼울 때 여기만 맞추면 됨
    const GA = "assets/grow/";
    const ART = { seed: ["seed", 34, -4], sprout: ["sprout", 54, -1], leaves: ["leaves", 60, -1], bud: ["bud", 60, -1], bush: ["bush", 86, -1] };
    const BUD_TOP = 0.27; // 봉오리 그림에서 색을 입힐 윗부분(그림 높이 비율)
    const part = (k, src) => '<img alt="" draggable="false" src="' + (src || GA + ART[k][0] + ".webp") + '" style="width:' + ART[k][1] + "%;bottom:" + ART[k][2] + '%">';
    /** 봉오리는 크림색 한 장에 꽃 색을 입혀 씀(색마다 한 번만 만들어 둠) */
    const budTint = {};
    let budImg = null;
    function budSrc(col) {
      if (budTint[col]) return budTint[col];
      if (!budImg) {
        budImg = new Image();
        budImg.onload = () => ctx._active && renderAll();
        budImg.src = GA + "bud.webp";
      }
      if (!budImg.complete || !budImg.naturalWidth) return GA + "bud.webp";
      try {
        const c = document.createElement("canvas"),
          w = (c.width = budImg.naturalWidth),
          h = (c.height = budImg.naturalHeight),
          g = c.getContext("2d");
        g.drawImage(budImg, 0, 0);
        g.globalCompositeOperation = "multiply";
        const gr = g.createLinearGradient(0, 0, 0, h * (BUD_TOP + 0.05));
        gr.addColorStop(0, col);
        gr.addColorStop(BUD_TOP / (BUD_TOP + 0.05), col);
        gr.addColorStop(1, "#ffffff");
        g.fillStyle = gr;
        g.fillRect(0, 0, w, h * (BUD_TOP + 0.05));
        g.globalCompositeOperation = "destination-in";
        g.drawImage(budImg, 0, 0);
        return (budTint[col] = c.toDataURL("image/png"));
      } catch (_) {
        return GA + "bud.webp";
      }
    }
    const sun = U.el("button", "gr-sun", KP.E("☀️"));
    const bGarden = U.btn(KP.E("🌼") + "<span>내 정원</span> <b>0</b>", "gr-garden");
    const potsEl = U.el("div", "gr-pots");
    const can = U.el("div", "gr-can");
    can.innerHTML = '<img alt="" draggable="false" src="' + GA + 'can.webp">'; // 주둥이가 오른쪽 위(물 나오는 자리는 spout())
    const fx = U.el("canvas", "gr-fx");
    const view = U.el("div", "gr-view");
    scene.append(sun, bGarden, potsEl, can, fx, view);
    ctx.body.appendChild(scene);
    const fg = fx.getContext("2d");

    /* ---------- 화분 그림 ---------- */
    const pic = (src, style, cls) => '<img alt="" draggable="false"' + (cls ? ' class="' + cls + '"' : "") + ' src="' + src + '" style="' + style + '">';
    function plantHTML(p) {
      const [em, , col] = FLOWERS[p.kind];
      const wet = p.water >= 1,
        st = p.stage;
      let plant = "";
      if (p.empty) plant = "";
      else if (st === 0) plant = part("seed");
      else if (st === 1) plant = part("sprout");
      else if (st === 2) plant = part("leaves");
      else if (st === 3) plant = part("bud", budSrc(col));
      else if (isFruit(p)) {
        // 열매 나무: 둥근 잎 덤불에 열매가 주렁주렁 (딴 만큼 사라짐)
        plant = part("bush");
        [[30, 53], [70, 53], [50, 74]].slice(0, p.left == null ? FRUITS : p.left).forEach(([x, y]) => (plant += pic(KP.esrc(em), "width:29%;left:" + x + "%;bottom:" + y + "%")));
      } else plant = part("leaves") + pic(KP.esrc(em), "width:70%;bottom:50%");
      return (
        pic(GA + "pot.webp", "", "gr-potimg") +
        '<div class="gr-plant">' + plant + "</div>" +
        (wet ? pic(GA + "drop.webp", "left:24%;bottom:17%", "gr-wet") + pic(GA + "drop.webp", "left:63%;bottom:8%;width:7%", "gr-wet") : "")
      );
    }
    const potEls = [0, 1, 2].map((i) => {
      const el = U.el("div", "gr-pot");
      potsEl.appendChild(el);
      ctx.fast(el, () => {
        const p = pots[i];
        U.replay(el, "jump");
        if (seeding) return seedTell();
        if (picking && picking.pots.includes(i)) return pickOne(i);
        if (p.stage >= 4) {
          // 핀 꽃: 이름을 말하고 꽃가루가 퐁
          A.note(A.SCALE[(i * 2 + 3) % 8], { inst: "bell", dur: 0.5, vol: 0.2 });
          A.sfx("sparkle");
          KP.voice.say(FLOWERS[p.kind][1] + "!");
          puff(i, 14);
          return;
        }
        A.sfx("tap2");
        const nm = STAGE_NAMES[p.stage];
        KP.voice.say(p.water >= 1 ? nm + "! 물을 먹었어요. 해님을 눌러요!" : nm + "! 목말라요. 물을 주세요!");
      });
      return el;
    });
    function renderPot(i, grew) {
      const p = pots[i],
        el = potEls[i];
      el.innerHTML = plantHTML(p);
      if (grew) el.querySelector(".gr-plant").classList.add("grow");
      if (p.stage < 4 && !p.empty) el.appendChild(U.el("div", "gr-need", p.water >= 1 ? KP.E("☀️") : pic(GA + "drop.webp", "")));
    }
    const renderAll = () => pots.forEach((_, i) => renderPot(i));
    function updateGardenBtn() {
      bGarden.querySelector("b").textContent = garden().length;
    }

    /* ---------- 물뿌리개 끌기 ---------- */
    let drag = null,
      pourAcc = 0,
      sndAcc = 0,
      saidSun = false;
    const drops = [];
    can.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      A.unlock();
      if (drag) return;
      try {
        can.setPointerCapture(e.pointerId);
      } catch (_) {}
      const r = can.getBoundingClientRect();
      drag = { id: e.pointerId, ox: e.clientX - r.left, oy: e.clientY - r.top, x0: r.left, y0: r.top };
      can.classList.add("drag");
      A.sfx("pick");
    });
    can.addEventListener("pointermove", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      e.preventDefault();
      const dx = e.clientX - drag.ox - drag.x0,
        dy = e.clientY - drag.oy - drag.y0;
      if (Math.hypot(dx, dy) > 12) drag.moved = true;
      can.style.transform = "translate(" + dx + "px," + dy + "px)";
    });
    function release(e) {
      if (!drag || e.pointerId !== drag.id) return;
      const tapped = !drag.moved;
      drag = null;
      if (tapped && !seeding && !busy) showHow(); // 끌지 않고 콕 누르기만 하면 끄는 법을 바로 보여 줌
      can.classList.remove("drag", "pour");
      can.style.transition = "transform .4s cubic-bezier(.3,1.3,.5,1)";
      can.style.transform = "";
      setTimeout(() => (can.style.transition = ""), 420);
      potEls.forEach((p) => p.classList.remove("over"));
    }
    can.addEventListener("pointerup", release);
    can.addEventListener("pointercancel", release);
    function spout() {
      const r = can.getBoundingClientRect(),
        s = scene.getBoundingClientRect();
      // 주둥이 끝: 그림의 오른쪽 위(88%, 26%) — 기울이면(28도) 오른쪽 가운데쯤으로 내려옴
      const pour = can.classList.contains("pour");
      return { x: r.left - s.left + r.width * (pour ? 0.97 : 0.88), y: r.top - s.top + r.height * (pour ? 0.41 : 0.26) };
    }
    /** 물 줄 화분: 주둥이 끝이 화분 위에 있거나, 물뿌리개 몸통이 화분(위쪽 공간 포함)과 겹치면 — 가장 많이 겹친 화분.
        (예전엔 주둥이 끝만 봐서 아이가 몸통을 화분 위에 올리면 물이 안 나왔음) */
    function potUnder() {
      if (!drag || seeding) return -1;
      const sp = spout(),
        s = scene.getBoundingClientRect(),
        c = can.getBoundingClientRect();
      const cx0 = c.left - s.left + c.width * 0.12,
        cx1 = c.left - s.left + c.width * 0.9,
        cy0 = c.top - s.top,
        cy1 = c.top - s.top + c.height * 0.9;
      let best = -1,
        bestA = 0,
        near = -1,
        nearD = 1e9;
      for (let i = 0; i < 3; i++) {
        const r = potEls[i].getBoundingClientRect();
        const x = r.left - s.left,
          y = r.top - s.top;
        // 주둥이가 두 화분에 함께 걸치면(세로 화면은 화분이 겹쳐 섬) 화분 입구가 더 가까운 쪽
        if (sp.x > x - 30 && sp.x < x + r.width + 30 && sp.y < y + r.height * 0.75 && sp.y > y - r.height * 0.9) {
          const d = Math.hypot(sp.x - c.width * 0.24 - x - r.width / 2, sp.y + c.height * 0.15 - y - r.height * 0.3); // 주둥이와 몸통 사이를 기준으로
          if (d < nearD) (nearD = d), (near = i);
        }
        // 화분 + 그 위 공간(화분 높이의 0.9배)과 물뿌리개 몸통이 겹친 넓이
        const ox = Math.min(cx1, x + r.width) - Math.max(cx0, x),
          oy = Math.min(cy1, y + r.height * 0.7) - Math.max(cy0, y - r.height * 0.9);
        const a = ox > 0 && oy > 0 ? ox * oy : 0;
        if (a > bestA) {
          bestA = a;
          best = i;
        }
      }
      if (near >= 0) return near;
      return bestA > c.width * c.height * 0.12 ? best : -1;
    }
    /** 물방울이 나올 자리: 주둥이가 화분 위면 주둥이, 아니면 물뿌리개 아래쪽에서 화분 가운데로 */
    function pourFrom(i) {
      const sp = spout(),
        s = scene.getBoundingClientRect(),
        r = potEls[i].getBoundingClientRect();
      const px = r.left - s.left + r.width / 2;
      if (Math.abs(sp.x - px) < r.width * 0.75) return { x: sp.x, y: sp.y, vx: 30 };
      const c = can.getBoundingClientRect();
      return { x: Math.max(c.left, Math.min(c.right, r.left + r.width / 2)) - s.left, y: c.top - s.top + c.height * 0.8, vx: (px - (c.left - s.left + c.width / 2)) * 0.3 };
    }
    /** 꽃가루 퐁 */
    function puff(i, n) {
      const s2 = scene.getBoundingClientRect(),
        pr = potEls[i].getBoundingClientRect();
      for (let k = 0; k < n; k++) {
        const a = Math.random() * 6.28,
          sp = 80 + Math.random() * 200;
        drops.push({ x: pr.left - s2.left + pr.width / 2, y: pr.top - s2.top + pr.height * 0.15, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 150, life: 1.4, c: U.pick(["#ffd23f", "#ff8fb8", "#ffffff", FLOWERS[pots[i].kind][2]]), s: 3 + Math.random() * 4 });
      }
    }
    let dropsDrawn = false;
    function step(dt) {
      // 물 주기
      const i = potUnder();
      potEls.forEach((p, k) => p.classList.toggle("over", k === i));
      can.classList.toggle("pour", i >= 0);
      if (i >= 0) {
        idle = 0;
        const sp = pourFrom(i);
        for (let k = 0; k < 3; k++) drops.push({ x: sp.x + (Math.random() - 0.3) * 18, y: sp.y + 10, vx: sp.vx + Math.random() * 40, vy: 40 + Math.random() * 60, life: 1 });
        sndAcc += dt;
        if (sndAcc > 0.32) {
          sndAcc = 0;
          A.sfx("water");
        }
        // 물은 옆 화분에도 퍼짐(반 빠르기) → 가운데 화분에 주면 셋이, 끝 화분에 주면 둘이 함께 자람
        for (let k = 0; k < 3; k++) {
          const near = k === i ? 1 : Math.abs(k - i) === 1 ? 0.5 : 0;
          if (!near) continue;
          if (k !== i && Math.random() < 0.5) {
            const r2 = potEls[k].getBoundingClientRect(),
              s2 = scene.getBoundingClientRect();
            drops.push({ x: r2.left - s2.left + r2.width * (0.3 + Math.random() * 0.4), y: r2.top - s2.top + r2.height * 0.2, vx: (Math.random() - 0.5) * 30, vy: 60, life: 0.8 });
          }
          const p = pots[k];
          if (p.stage < 4 && p.water < 1) {
            p.water = Math.min(1, p.water + dt * 0.9 * near);
            if (p.water >= 1) wetDone(k);
          } else if (p.stage === 4 && k === i) pourAcc += dt;
        }
      }
      // 물방울 · 꽃가루 그리기
      const W = fx.width / D,
        H = fx.height / D;
      // 물방울이 없고 지난 장면에도 없었으면 지우지 않음 (매 장면 화면 전체를 지우던 것)
      if (drops.length || dropsDrawn) fg.clearRect(0, 0, W, H);
      dropsDrawn = drops.length > 0;
      for (let k = drops.length - 1; k >= 0; k--) {
        const d = drops[k];
        d.vy += 600 * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.life -= dt * 1.2;
        if (d.life <= 0 || d.y > H) {
          drops.splice(k, 1);
          continue;
        }
        fg.globalAlpha = Math.min(1, d.life * 1.5);
        fg.fillStyle = d.c || "#6cc8f5";
        fg.beginPath();
        if (d.c) fg.arc(d.x, d.y, d.s || 4, 0, 6.28);
        else fg.ellipse(d.x, d.y, 3.2, 5.5, 0, 0, 6.28);
        fg.fill();
      }
      fg.globalAlpha = 1;
      if (drops.length > 400) drops.splice(0, drops.length - 400);
      // 끌기 보여 주기: 9초 넘게 가만히 있고 목마른 화분이 있으면 반투명 물뿌리개가 그 화분까지 날아감
      if (!drag && !busy && !seeding && !view.classList.contains("show")) {
        idle += dt;
        if (idle > 9) {
          idle = 0;
          const k = pots.findIndex((p) => p.stage < 4 && p.water < 1);
          if (k >= 0 && !pots.some((p) => p.stage < 4 && p.water >= 1)) ghostTo(k);
        }
      } else if (drag) idle = 0;
      // 나비·벌
      bugs.forEach((b) => {
        b.t += dt * b.sp;
        const x = (b.cx + Math.sin(b.t * 0.7 + b.ph) * b.ax) * W,
          y = (b.cy + Math.sin(b.t * 1.9 + b.ph) * b.ay) * H;
        b.el.style.transform = "translate(" + x + "px," + y + "px) scaleX(" + (Math.cos(b.t * 0.7 + b.ph) > 0 ? -1 : 1) + ") rotate(" + Math.sin(b.t * 9) * 8 + "deg)";
      });
    }
    /* ---------- 씨앗 고르기 ---------- */
    let seeding = null, // 씨앗 봉투 상자
      seedPrev = [];
    const seedTell = () => {
      U.$$(".gr-seed", seeding).forEach((b) => U.replay(b, "bump"));
      KP.voice.say("씨앗을 콕 심어 봐요!");
    };
    function openSeeds(say) {
      closeSeeds();
      seeding = U.el("div", "gr-seeds");
      // 꽃 2 + 열매 2 (지난번에 나온 것은 빼고)
      // 한 번에 보이는 그림은 한 화풍으로: 점토 그림이 있는 것만(하나도 없으면 전부). 꽃이 모자라면 지난번 것도 다시
      let all = FLOWERS.map((_, i) => i).filter((i) => KP.clayAll([FLOWERS[i][0]]));
      if (all.length < 4) all = FLOWERS.map((_, i) => i);
      const two = (fruit) => {
        const mine = all.filter((i) => !!FLOWERS[i][3] === fruit),
          fresh = mine.filter((i) => !seedPrev.includes(i));
        return fresh.length >= 2 ? U.sample(fresh, 2) : fresh.concat(U.sample(mine.filter((i) => !fresh.includes(i)), 2 - fresh.length));
      };
      const four = U.shuffle(two(false).concat(two(true)));
      seedPrev = four;
      four.forEach((i, k) => {
        const b = U.btn(KP.E(FLOWERS[i][0]) + "<span>" + FLOWERS[i][1] + "</span>", "gr-seed");
        b.style.setProperty("--i", k);
        ctx.tap(b, () => plant(i, b));
        seeding.appendChild(b);
      });
      scene.insertBefore(seeding, view);
      if (say) ctx.say(say);
      setHint();
    }
    function closeSeeds() {
      if (seeding) seeding.remove();
      seeding = null;
    }
    /** 고른 씨앗을 첫 빈 화분에 심음 → 다 심으면 물 주기 */
    function plant(kind, btn) {
      const i = pots.findIndex((p) => p.empty);
      if (i < 0 || !seeding) return;
      pots[i] = { stage: 0, water: 0, kind };
      savePots();
      U.replay(btn, "jump");
      A.sfx("drop");
      A.note(["C5", "E5", "G5"][i], { inst: "marimba", dur: 0.3, vol: 0.22 });
      fly(FLOWERS[kind][0], btn, potEls[i], 0.55);
      ctx.after(450, () => {
        renderPot(i, true);
        U.replay(potEls[i], "jump");
      });
      if (pots.some((p) => p.empty)) {
        KP.voice.say(FLOWERS[kind][1] + "!");
        return setHint();
      }
      closeSeeds();
      ctx.say(FLOWERS[kind][1] + "! 새 씨앗을 심었어요! 물을 주세요!");
      setHint();
      if (!drag) idle = 6; // 3초 뒤 물 주는 시늉(글을 못 읽어도 끌어야 하는 걸 알게)
    }
    /** 그림이 한 곳에서 다른 곳으로 날아감 (단위: 초) */
    function fly(em, from, to, sec) {
      const a = from.getBoundingClientRect(),
        b = to.getBoundingClientRect(),
        z = Math.min(a.width, 70);
      const f = U.el("div", "", KP.E(em));
      Object.assign(f.style, { position: "fixed", left: a.left + a.width / 2 - z / 2 + "px", top: a.top + a.height * 0.25 + "px", fontSize: z + "px", lineHeight: 1, zIndex: 90, pointerEvents: "none", transition: "transform " + sec + "s cubic-bezier(.4,-0.3,.6,1)" });
      document.body.appendChild(f);
      requestAnimationFrame(() => requestAnimationFrame(() => (f.style.transform = "translate(" + (b.left + b.width / 2 - a.left - a.width / 2) + "px," + (b.top + b.height * 0.4 - a.top - a.height * 0.25) + "px) scale(.6)")));
      setTimeout(() => f.remove(), sec * 1000 + 40);
    }

    /* ---------- 열매 따 주기 ---------- */
    let picking = null; // {pots:[번호], pal:요소, res}
    /** 배고픈 친구가 옴 → 열매를 모두 따 주면 끝 */
    function harvest(list) {
      const who = U.pick(HUNGRY);
      const pal = U.el("div", "gr-pal", KP.E(who[0]));
      scene.insertBefore(pal, can);
      A.sfx("boing");
      return new Promise((res) => {
        picking = { pots: list.slice(), pal, res, n: 0 };
        ctx.say(who[1] + "! 배고파요! 열매를 톡 따 주세요!");
        setHint();
      });
    }
    function pickOne(i) {
      const p = pots[i],
        k = picking;
      p.left = (p.left == null ? FRUITS : p.left) - 1;
      const pal = k.pal;
      renderPot(i);
      A.sfx("pop");
      A.note(A.SCALE[Math.min(7, k.n++)], { inst: "marimba", dur: 0.3, vol: 0.22 });
      fly(FLOWERS[p.kind][0], potEls[i], pal, 0.5);
      ctx.after(520, () => {
        U.replay(pal, "nom");
        A.noise({ dur: 0.09, vol: 0.1, bp: 700, q: 1.5 });
      });
      if (p.left <= 0) k.pots = k.pots.filter((x) => x !== i);
      if (k.pots.length) {
        if (k.n % 2) KP.voice.say("냠냠!");
        return setHint();
      }
      picking = null;
      ctx.hint(null);
      ctx.after(620, () => {
        Promise.all([ctx.wait(1300), KP.voice.say("냠냠! 고마워요!")]).then(() => {
          pal.classList.add("bye");
          setTimeout(() => pal.remove(), 700);
          k.res();
        });
      });
    }
    function clearPick() {
      picking = null;
      U.$$(".gr-pal", scene).forEach((e) => e.remove());
    }

    /** 화분 k 가 물을 다 먹음 */
    function wetDone(k) {
      savePots();
      renderPot(k);
      A.note("C6", { inst: "bell", dur: 0.4, vol: 0.15 });
      A.note("G6", { inst: "bell", dur: 0.5, vol: 0.12, when: 0.1 });
      if (picking) return; // 열매 따 주는 중에는 구름·안내 말이 끼어들지 않게 (물 준 것은 그대로 남음)
      // 돌봄 일 ☁️: 이번 꽃의 정해진 차례면 구름이 해님을 가림
      if (plan.cloud && !plan.cloudDone && !shade && pots[k].stage >= plan.cloudAt) {
        showShade();
        ctx.say("꿀꺽꿀꺽! 구름이 몰려와요! 쓱쓱 치워 봐요!");
        saidSun = true;
        setHint();
        return;
      }
      if (shade || catEl) return setHint(); // 돌봄 일이 먼저
      // 말풍선도 바꿈 (소리를 못 들어도 다음 할 일이 보이게)
      // (2026-11-09 콜드 리뷰) 물이 옆 화분으로 퍼져 화분 2~3개가 거의 동시에 다 먹으면 말이 0.1초 간격으로 겹쳐 끊겼음 → 잠깐 모아서 한 번만
      ctx.cancel(wetSayT);
      wetSayT = ctx.after(350, () => {
        if (shade || catEl || busy) return;
        // 옆 화분이 1초쯤 뒤에 마저 젖을 때 방금 한 같은 뜻의 말을 끊고 또 말하던 것 → 말하는 중이면 넘어감
        if (saidSun && KP.voice.busy()) return;
        if (pots.some((q) => q.stage < 4 && q.water < 1)) ctx.say(saidSun ? "꿀꺽꿀꺽! 촉촉해졌어요!" : "꿀꺽꿀꺽! 이제 해님을 눌러 주세요!");
        else ctx.say("꿀꺽꿀꺽! 이제 해님을 눌러 주세요!");
        saidSun = true;
      });
      setHint();
    }
    let wetSayT = 0;

    /* ---------- 돌봄 일 (꽃 한 송이마다 하나 이상: 구름 / 애벌레 / 둘 다 — 직전과 다르게) ---------- */
    let plan = {},
      lastPlan = "",
      shade = null,
      catEl = null;
    function newPlan() {
      const kinds = ["cloud", "bug", "both"].filter((k) => k !== lastPlan);
      const k = U.pick(kinds);
      lastPlan = k;
      plan = { kind: k, cloud: k !== "bug", bug: k !== "cloud", cloudAt: U.pick([0, 1]), cloudDone: false, bugDone: false };
    }
    newPlan();
    function showShade() {
      if (shade) return;
      shade = U.el("div", "gr-shade in", KP.E("☁️"));
      scene.insertBefore(shade, can);
      A.sfx("whoosh");

      let rub = 0,
        last = null,
        taps = 0;
      const push = (d) => {
        rub += d;
        shade.style.transform = "translateX(" + Math.min(70, rub * 0.35) + "px)";
        if (rub > 150 || taps >= 3) clearShade();
      };
      shade.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        A.unlock();
        idle = 0;
        last = [e.clientX, e.clientY];
        taps++;
        A.sfx("rub");
        try {
          shade.setPointerCapture(e.pointerId);
        } catch (_) {}
        push(40);
      });
      shade.addEventListener("pointermove", (e) => {
        if (!last || !shade) return;
        const d = Math.hypot(e.clientX - last[0], e.clientY - last[1]);
        last = [e.clientX, e.clientY];
        if (d > 2) {
          if (Math.random() < 0.15) A.sfx("rub");
          push(d);
        }
      });
      const up = () => (last = null);
      shade.addEventListener("pointerup", up);
      shade.addEventListener("pointercancel", up);
    }
    function clearShade() {
      if (!shade) return;
      const s = shade;
      shade = null;
      plan.cloudDone = true;
      s.classList.add("away");
      setTimeout(() => s.remove(), 600);
      A.sfx("whoosh");
      ["G5", "C6"].forEach((n, i) => A.note(n, { inst: "bell", dur: 0.4, vol: 0.14, when: i * 0.1 }));
      U.replay(sun, "shine");
      ctx.say(pots.some((p) => p.stage < 4 && p.water >= 1) ? "해님이 반짝! 이제 해님을 눌러 주세요!" : "해님이 반짝! 또 물을 주세요!");
      setHint();
    }
    function showCat(i) {
      if (catEl) return;
      catEl = U.btn(KP.E("🐛"), "gr-cat");
      const s = scene.getBoundingClientRect(),
        r = potEls[i].getBoundingClientRect();
      catEl.style.left = r.left - s.left + r.width * 0.5 + "px";
      catEl.style.top = r.top - s.top + r.height * 0.08 + "px";
      scene.insertBefore(catEl, can);
      ctx.fast(catEl, () => {
        if (!catEl || catEl.classList.contains("fly")) return;
        const c = catEl;
        c.innerHTML = KP.E("🦋");
        c.classList.add("fly");
        plan.bugDone = true;
        A.sfx("sparkle");
        A.note("E6", { inst: "bell", dur: 0.5, vol: 0.15 });
        KP.voice.say("우와, 나비가 됐어요! 팔랑팔랑 날아요!");
        setTimeout(() => c.remove(), 1500);
        catEl = null;
        idle = 0;
        ctx.after(2600, () => {
          if (busy || catEl || shade) return;
          if (pots.some((p) => p.stage < 4 && p.water >= 1)) ctx.say("이제 해님을 눌러 주세요!");
          else ctx.say("또 물을 주세요!");
        });
        setHint();
      });
    }
    function clearCare() {
      if (shade) shade.remove();
      if (catEl) catEl.remove();
      shade = catEl = null;

    }
    ctx.growDbg = () => ({ seeding: !!seeding, picking: picking ? picking.pots : null, kinds: pots.map((p) => (p.empty ? null : FLOWERS[p.kind][1])), plan, shade: !!shade, cat: !!catEl, pots: pots.map((p) => [p.stage, Math.floor(p.water * 100) / 100]) }); // 점검용
    ctx.clearShade = clearShade; // 점검용

    let idle = 0;
    /** 목마른 화분까지 반투명 물뿌리개가 날아가 물 주는 법을 보여 줌 */
    function showHow() {
      const k = pots.findIndex((p) => !p.empty && p.stage < 4 && p.water < 1);
      if (k < 0) return;
      idle = 0;
      ghostTo(k);
    }
    const ghost = U.el("div", "gr-ghost", can.innerHTML);
    function ghostTo(k) {
      if (!ghost.animate) return;
      const s = scene.getBoundingClientRect(),
        c = can.getBoundingClientRect(),
        r = potEls[k].getBoundingClientRect();
      const x0 = c.left - s.left,
        y0 = c.top - s.top;
      const x1 = r.left - s.left + r.width * 0.5 - c.width * 0.9,
        y1 = r.top - s.top - c.height * 0.6;
      Object.assign(ghost.style, { left: x0 + "px", top: y0 + "px" });
      ghost.animate(
        [
          { transform: "translate(0,0)", opacity: 0 },
          { transform: "translate(0,0)", opacity: 0.6, offset: 0.15 },
          { transform: "translate(" + (x1 - x0) + "px," + (y1 - y0) + "px)", opacity: 0.6, offset: 0.65 },
          { transform: "translate(" + (x1 - x0) + "px," + (y1 - y0) + "px) rotate(28deg)", opacity: 0.6, offset: 0.75 },
          { transform: "translate(" + (x1 - x0) + "px," + (y1 - y0) + "px) rotate(28deg)", opacity: 0.6, offset: 0.92 },
          { transform: "translate(" + (x1 - x0) + "px," + (y1 - y0) + "px) rotate(28deg)", opacity: 0 },
        ],
        { duration: 2400, easing: "ease-in-out" }
      );
      for (let n = 0; n < 9; n++)
        ctx.after(1750 + n * 60, () => {
          if (!drag) drops.push({ x: r.left - s.left + r.width * (0.44 + Math.random() * 0.16), y: r.top - s.top + r.height * 0.02, vx: 0, vy: 60, life: 0.8 });
        });
      U.replay(can, "wig");
    }
    let D = 1;
    function fit() {
      const r = scene.getBoundingClientRect();
      D = Math.min(devicePixelRatio || 1, 2);
      fx.width = Math.round(r.width * D);
      fx.height = Math.round(r.height * D);
      fg.setTransform(D, 0, 0, D, 0, 0);
    }
    addEventListener("resize", () => ctx._active && fit());

    /* ---------- 나비 · 벌 ---------- */
    let bugs = [];
    function makeBugs() {
      bugs.forEach((b) => b.el.remove());
      const n = Math.min(5, 2 + Math.floor(garden().length / 3) + pots.filter((p) => p.stage >= 3).length);
      bugs = Array.from({ length: n }, (_, i) => {
        const el = U.el("div", "gr-bug", KP.E(i % 2 ? "🐝" : "🦋"));
        scene.insertBefore(el, fx);
        return { el, t: Math.random() * 10, sp: 0.6 + Math.random() * 0.5, ph: Math.random() * 6, cx: 0.2 + Math.random() * 0.6, cy: 0.3 + Math.random() * 0.15, ax: 0.3, ay: 0.1 };
      });
    }

    /* ---------- 해님 ---------- */
    ctx.fast(sun, async () => {
      if (busy) return;
      if (seeding) return seedTell();
      // 돌봄 일이 남았으면 해님이 아직 못 비춤
      if (shade) {
        U.replay(shade, "wig");
        ctx.say("구름이 몰려와요! 쓱쓱 치워 봐요!");
        return;
      }
      if (catEl) {
        U.replay(catEl, "wig");
        ctx.say("애벌레를 콕 눌러 봐요!");
        return;
      }
      U.replay(sun, "shine");
      ["C5", "E5", "G5", "C6"].forEach((n, i) => A.note(n, { inst: "bell", dur: 0.6, vol: 0.14, when: i * 0.07 }));
      const ready = pots.map((p, i) => (p.stage < 4 && p.water >= 1 ? i : -1)).filter((i) => i >= 0);
      if (!ready.length) {
        if (pots.some((p) => p.stage < 4)) ctx.say("해님이 반짝! 그런데 먼저 물을 주세요!");
        else KP.voice.say("해님이 반짝반짝!");
        U.replay(can, "jump");
        return;
      }
      // 햇살
      const s = scene.getBoundingClientRect(),
        sr = sun.getBoundingClientRect();
      ready.forEach((i) => {
        const pr = potEls[i].getBoundingClientRect();
        const x1 = sr.left - s.left + sr.width / 2,
          y1 = sr.top - s.top + sr.height / 2,
          x2 = pr.left - s.left + pr.width / 2,
          y2 = pr.top - s.top + pr.height * 0.3;
        const len = Math.hypot(x2 - x1, y2 - y1),
          ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI - 90;
        const b = U.el("div", "gr-beam");
        Object.assign(b.style, { left: x1 - 40 + "px", top: y1 + "px", width: "80px", height: len + "px", transform: "rotate(" + ang + "deg)" });
        scene.appendChild(b);
        setTimeout(() => b.remove(), 1600);
      });
      busy = true;
      await ctx.wait(700);
      let bloomed = [];
      ready.forEach((i) => {
        const p = pots[i];
        p.stage = NEXT[p.stage] || 4;
        p.water = 0;
        renderPot(i, true);
        if (p.stage === 4) bloomed.push(i);
      });
      savePots();
      A.sfx("levelup");
      makeBugs();
      if (!bloomed.length) {
        const st = pots[ready[0]].stage;
        // 돌봄 일 🐛: 봉오리가 생기면 애벌레가 기어 옴
        const bud = pots.findIndex((p) => p.stage === 3);
        if (plan.bug && !plan.bugDone && bud >= 0) {
          busy = false;
          // (2026-11-09 콜드 리뷰) 예전엔 "봉오리가 생겼어요! 곧 꽃이 필 거예요!" 를 말하는 도중 0.9초 뒤 다음 말이 끊고 들어왔음
          //   → "봉오리가 생겼어요!" 를 다 말한 뒤(최소 0.9초) 애벌레가 오며 "애벌레를 콕 눌러 봐요!"
          const pl = plan;
          Promise.all([ctx.say("봉오리가 생겼어요!"), ctx.wait(900)]).then(() => {
            if (!ctx._active || catEl || plan !== pl || pl.bugDone || pots[bud].stage !== 3) return;
            showCat(bud);
            ctx.say("애벌레를 콕 눌러 봐요!");
            setHint();
          });
          return;
        }
        ctx.say(["", "싹이 났어요!", "잎이 쑥쑥 자랐어요!", "봉오리가 생겼어요! 곧 꽃이 필 거예요!"][st] + " 또 물을 주세요!");
        busy = false;
        setHint();
        return;
      }
      for (const i of bloomed) {
        const p = pots[i];
        const [em, name] = FLOWERS[p.kind];
        const g = garden();
        g.push({ e: em, n: name, d: KP.gate.monthDay(), t: Date.now() });
        KP.store.set("grow:garden", g);
        // 꽃가루 터짐 + 꽃이 살랑살랑
        puff(i, 40);
        potEls[i].classList.add("bloom");
        A.sfx("sparkle");
        updateGardenBtn();
        U.replay(bGarden, "bump");
      }
      rainbow();
      // 여러 송이가 함께 피어도 말은 한 번 (예전엔 송이마다 말해서 앞 말이 바로 끊김 — 2026-11-09 콜드 리뷰)
      const first = pots[bloomed[0]];
      const grown = isFruit(first) ? FLOWERS[first.kind][1] + "! 열매가 열렸어요!" : bloomMsg(FLOWERS[first.kind][1]);
      // 내가 키운 꽃을 볼 시간 (꽃을 콕 누르면 이름을 말함)
      await Promise.all([ctx.wait(3200), ctx.say(grown + " 내 정원에 심었어요.")]);
      const fruits = bloomed.filter((i) => isFruit(pots[i]));
      if (fruits.length) await harvest(fruits);
      ctx.round = (ctx.round || 0) + 1;
      // 바로 앞에서 "… 꽃이 피었어요!" 를 이미 말함 → 축하는 칭찬으로(모두 녹음된 말)
      const ok = await ctx.win({ big: ctx.round % 3 === 0, msg: U.pick(isFruit(first) ? ["참 잘했어요!", "멋져요!", "최고예요!"] : ["우와, 정말 예뻐요!", "참 잘했어요!", "멋져요!"]) });
      if (!ok) return;
      // 핀 꽃은 정원으로 날아가고 빈 화분 → 씨앗 고르기
      for (const i of bloomed) {
        const a = potEls[i].getBoundingClientRect(),
          b = bGarden.getBoundingClientRect();
        const f = U.el("div", "", KP.E(FLOWERS[pots[i].kind][0]));
        Object.assign(f.style, { position: "fixed", left: a.left + a.width * 0.2 + "px", top: a.top - a.height * 0.1 + "px", fontSize: a.width * 0.6 + "px", zIndex: 90, pointerEvents: "none", transition: "transform .9s cubic-bezier(.5,-0.3,.6,1)" });
        document.body.appendChild(f);
        requestAnimationFrame(() => requestAnimationFrame(() => (f.style.transform = "translate(" + (b.left - a.left - a.width * 0.2) + "px," + (b.top - a.top + a.height * 0.1) + "px) scale(.25)")));
        setTimeout(() => f.remove(), 950);
        potEls[i].classList.remove("bloom");
        pots[i] = newPot();
        renderPot(i);
      }
      savePots();
      A.sfx("whoosh");
      // 다음 꽃은 다른 돌봄 일 (남은 돌봄 일은 정리)
      clearCare();
      newPlan();
      busy = false;
      openSeeds("씨앗을 콕 심어 봐요!");
    });
    let busy = false;
    /** 꽃이 피면 하늘에 무지개가 뿅 */
    function rainbow() {
      U.$$(".gr-rainbow", scene).forEach((e) => e.remove());
      const r = U.el("img", "gr-rainbow");
      r.alt = "";
      r.src = "assets/clay/rainbow.webp";
      scene.insertBefore(r, sun);
      ["C5", "E5", "G5", "C6", "E6"].forEach((n, i) => A.note(n, { inst: "bell", dur: 0.5, vol: 0.12, when: 0.25 + i * 0.09 }));
      ctx.after(4300, () => r.remove());
    }

    /* ---------- 내 정원 ---------- */
    ctx.tap(bGarden, () => {
      A.sfx("open");
      const g = garden();
      view.innerHTML = "";
      const top = U.el("div", "gr-vtop");
      const back = U.btn(KP.ui("undo", "↩️") + " 돌아가기", "btn");
      top.append(back, U.el("div", "", KP.E("🌼") + " 내 정원 · " + g.length + "개"));
      // 여름 밭 그림 위의 정원: 꽃은 아래 풀밭부터 크게 심음 (꽃이 많아지면 조금씩 작게, 넘치면 위로 스크롤)
      const gcls = KP.clayCls(g.map((f) => f.e)); // 점토 그림이 없는 꽃이 하나라도 있으면 정원은 모두 같은 화풍으로
      const nb = Math.min(4, 1 + Math.floor(g.length / 4));
      for (let k = 0; k < nb; k++) {
        const b = U.el("div", "gr-vbug", KP.E(k % 2 ? "🐝" : "🦋"));
        b.style.setProperty("--d", 9 + k * 2.5 + "s");
        b.style.setProperty("--dl", -k * 3.1 + "s");
        view.appendChild(b);
      }
      const scroll = U.el("div", "gr-vscroll");
      const grid = U.el("div", "gr-vgrid" + (g.length > 80 ? " many" : ""));
      scroll.appendChild(grid);
      const fs = g.length > 80 ? 48 : g.length > 40 ? 62 : g.length > 16 ? 84 : 112;
      grid.style.setProperty("--fs", fs + "px");
      if (!g.length) grid.appendChild(U.el("div", "gr-vempty", "아직 핀 꽃이 없어요. 물을 주고 해님을 눌러 꽃을 피워요!"));
      requestAnimationFrame(() => (scroll.scrollTop = scroll.scrollHeight));
      g.forEach((f, i) => {
        const c = U.el("div", "gr-vf", KP.E(f.e, gcls) + "<small>" + (f.d || "") + "</small>");
        c.style.setProperty("--i", Math.min(i, 60));
        c.addEventListener("pointerdown", () => {
          U.replay(c, "jump");
          A.note(A.SCALE[i % 8], { inst: "bell", dur: 0.4, vol: 0.2 });
          KP.voice.say(f.n + "!"); // 날짜는 화면에만(숫자 날짜는 자연 음성이 없음)
        });
        grid.appendChild(c);
      });
      view.append(top, scroll);
      view.classList.add("show");
      KP.voice.say(g.length ? "내 정원에 꽃이 피었어요!" : "아직 핀 꽃이 없어요. 꽃을 피워 봐요!"); // 송이 수는 화면 위에
      const close = () => {
        if (!view.classList.contains("show") || back !== view.querySelector(".gr-vtop .btn")) return;
        A.sfx("back");
        view.classList.remove("show");
      };
      back.addEventListener("click", close);
      if (!g.length) {
        // 빈 정원에는 만질 것이 없음 → 아무 데나 누르거나 잠깐 뒤 저절로 화분으로 돌아감 (글을 못 읽는 아이가 갇히지 않게)
        scroll.addEventListener("click", close);
        ctx.after(5200, close);
      }
    });

    function setHint() {
      if (picking) ctx.hint(() => (picking ? potEls[picking.pots[0]] : null), "열매를 톡 따 주세요!");
      else if (seeding) ctx.hint(() => (seeding ? seeding.children[0] : null), "씨앗을 콕 심어 봐요!");
      else if (catEl) ctx.hint(() => catEl, "애벌레를 콕 눌러 봐요!");
      else if (shade) ctx.hint(() => shade, "쓱쓱 치워 봐요!");
      else if (pots.some((p) => p.stage < 4 && p.water >= 1)) ctx.hint(() => sun, "해님을 눌러요!");
      else ctx.hint(() => can, "물뿌리개를 화분으로 끌어 와요!", { dest: () => potEls[pots.findIndex((p) => p.stage < 4 && p.water < 1)] });
    }
    ctx.begin = () => {
      busy = false;
      // 꽃이 핀 직후 나가서 '꽃 핀 상태'로 굳은 화분은 새 씨앗으로 (꽃은 이미 정원에 저장됨)
      if (pots.some((p) => p.stage >= 4)) {
        pots = pots.map((p) => (p.stage >= 4 ? newPot() : p));
        savePots();
      }
      view.classList.remove("show");
      potEls.forEach((el) => el.classList.remove("bloom"));
      clearCare();
      clearPick();
      closeSeeds();
      newPlan();
      // 이미 봉오리까지 자란 화분이 있으면 애벌레 차례는 지나간 것으로
      if (pots.some((p) => p.stage >= 3)) plan.bugDone = true;
      idle = 0;
      if (!ghost.parentNode) scene.insertBefore(ghost, fx);
      renderAll();
      updateGardenBtn();
      requestAnimationFrame(() => {
        fit();
        makeBugs();
        ctx.loop((dt) => step(dt));
      });
      const any = pots.some((p) => p.stage > 0);
      if (pots.some((p) => p.empty)) return openSeeds("씨앗을 콕 심어 봐요!");
      idle = 5;
      ctx.say(any ? "꽃이 자라고 있어요! 물을 주고 해님을 눌러요." : "물뿌리개를 끌어서 화분에 물을 주세요!");
      setHint();
    };
  },
  start(ctx) {
    ctx.begin();
  },
});
