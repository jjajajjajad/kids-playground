/* 자동 생성 — tools/build.js 묶음. 고치려면 원본(15개)을 고치고 다시 빌드 */

/* ==== js/games/bigkid/colororder.js ==== */
/* =====================================================================
   🎨 색 주문 맞추기 (도전 놀이)
   - 동물 손님이 견본 색 카드를 들고 "이런 색 주세요!"
   - 물감 작업대(KP.paint.studio: 물감 통 + 젓는 그릇)로 섞어서 맞춤
   - "점점 비슷해져요" 막대: 그릇 전체 색과 목표 색의 거리(Lab)로 0~100%
   - 🤲 드리기: 허용 거리 안이면 성공. 아니면 한 방울씩 더 넣어 보는 계산으로
     가장 가까워지는 물감을 찾아 그 통을 가리키며 알려 줌. 되돌릴 수 없으면 "비우고 다시"
   - 단계: 1) 두 물감 1:1 + 분홍·하늘색(빨강/파랑 1 + 하양 2) 2) 두 물감 2:1·1:2  3) 하양·검정이 들어간 색
   - 1단계는 쉽게: 통을 한 번 누르면 한 방울만(꾹 눌러 계속 붓기 없음 → 1:1 이 쉽게 안 틀어짐),
     조금만 저어도(고른 정도 0.5) 드릴 수 있음. 덜 저은 채 드리기를 누르면 곰돌이가 빙글빙글 저어 주고 바로 봄
     → 한 판이 1분 안쪽
   - 2026-12-24: 2단계도 한 번 누르면 한 방울(꾹 누르면 4~5방울이 쏟아져 2:1 을 맞출 수 없었음), 덜 저은 채 드리면 어느 단계나 바로 저어 줌,
     틀리면 손님 말풍선에 물감 방울을 더 보여 줌(2단계: 몇 방울인지, 3단계: 무슨 물감 → 몇 방울인지), 1단계에 회색(하양+검정)
   - 점토 화면(2026-12-25): 물감 작업실 탁자(P.stageBg)·나무 쟁반(assets/colororder)·앞발을 올린 점토 손님. 견본 색·방울·섞은 색은 코드 색 그대로
     맞으면 만든 물감이 손님 머리에 철퍽 → 첫 판과 3판에 한 번은 푸르르 털어 냄
   - 손님 말풍선 안에 '넣기 → 젓기 → 드리기' 그림 진행표(✔) — 글 없이 다음 할 일이 보이게.
     말풍선을 누르면 주문을 다시 들려줌
===================================================================== */
"use strict";
KP.game({
  id: "colororder",
  icon: "🎨",
  name: "색 주문 맞추기",
  cat: "bigkid",
  badge: "NEW",
  levels: 3,
  score: "⭐",
  bubble: false,
  setup(ctx) {
    const U = KP.u,
      P = KP.paint;
    KP.css("colororder", `
      .coW{flex:1;min-height:0;display:grid;gap:8px;padding:8px 10px 10px;margin:0 12px 12px;border-radius:24px;overflow:hidden;position:relative;box-shadow:var(--shadow);background:#c98b4e;
        --ah:clamp(74px,11.5vh,128px);--cream:linear-gradient(#fffaf0,#fbeccd);
        grid-template-areas:"cust" "bowl" "jars" "acts";grid-template-rows:auto minmax(0,1fr) auto auto;grid-template-columns:minmax(0,1fr);justify-items:center;align-items:center}
      .coSide{display:contents}
      .coBowlCell{grid-area:bowl;min-height:0;width:100%;height:100%;display:flex;align-items:center;justify-content:center;position:relative}
      .coBowlCell .psMeter{display:none}
      /* 물감 통은 나무 점토 쟁반 위 */
      .coJarsCell{grid-area:jars;position:relative;z-index:2;border:16px solid transparent;border-image:url(assets/colororder/tray.webp) 46 fill/22px;border-radius:22px;box-shadow:5px 8px 9px rgba(70,35,10,.34);padding:2px 4px 4px}
      .coCust{grid-area:cust;width:100%;max-width:560px;display:grid;grid-template-columns:auto minmax(0,1fr);grid-template-areas:"ani card" "meter meter";gap:0 10px;padding:8px 14px 12px;align-items:center;position:relative;z-index:3}
      .coCust::before{content:"";position:absolute;inset:0;border-radius:26px;background:var(--cream);box-shadow:0 7px 0 #d9b98a,4px 13px 14px rgba(70,35,10,.32)}
      .coCust>*{position:relative}
      /* 손님: 점토 친구가 앞발을 주문판에 올리고 기다림 (표정 두 장) */
      .coAni{grid-area:ani;width:calc(var(--ah)*1.02);height:var(--ah);align-self:end;cursor:pointer;z-index:1}
      .coAni .in{position:absolute;inset:0;transform-origin:50% 100%;will-change:transform;animation:coBr 3.4s ease-in-out infinite}
      @keyframes coBr{50%{transform:scale(1.012,1.028)}}
      .coAni img{position:absolute;left:50%;bottom:0;height:calc(var(--ah)*var(--k));width:auto;max-width:none;transform:translateX(-50%);pointer-events:none;-webkit-user-drag:none}
      .coAni .w,.coAni.yay .s{opacity:0}
      .coAni.yay .w{opacity:1}
      .coAni.in{animation:coIn .55s cubic-bezier(.3,1.4,.6,1)}
      @keyframes coIn{from{transform:translateX(120%) rotate(18deg);opacity:0}}
      .coAni.out{transition:transform .45s,opacity .45s;transform:translateX(-140%) rotate(-14deg);opacity:0}
      /* 받은 물감이 머리에 철퍽 — 색은 아이가 만든 색 그대로 */
      .coHat{position:absolute;left:50%;top:var(--ht,2%);width:74%;margin-left:-37%;z-index:2;transform-origin:50% 60%;animation:coHat .5s cubic-bezier(.3,.6,.4,1);pointer-events:none}
      .coHat svg{display:block;width:100%;overflow:visible;filter:drop-shadow(1px 3px 1px rgba(50,25,10,.35))}
      .coHat .dr{animation:coDr 1.2s ease-out both;transform-box:fill-box;transform-origin:50% 0}
      @keyframes coDr{0%,15%{transform:scaleY(.25)}100%{transform:none}}
      @keyframes coHat{0%{transform:translateY(-60%) scale(.6)}35%{transform:scale(1.35,.55)}65%{transform:scale(.92,1.14)}100%{transform:none}}
      .coHat.off{transition:transform .35s,opacity .35s;transform:translateY(-40%) scale(1.3);opacity:0}
      .coAni.shake .in{animation:coShake .14s linear 5}
      @keyframes coShake{25%{transform:rotate(-8deg)}75%{transform:rotate(8deg)}}
      .coSpat{position:absolute;left:50%;top:22%;width:var(--s);height:var(--s);border-radius:52% 48% 55% 45%;z-index:4;pointer-events:none;box-shadow:inset -2px -3px 0 rgba(0,0,0,.13);animation:coSpat .75s cubic-bezier(.2,.6,.6,1) forwards}
      @keyframes coSpat{70%{opacity:1}100%{transform:translate(var(--dx),var(--dy)) scale(.5);opacity:0}}
      .coSay{grid-area:card;position:relative;justify-self:start;display:flex;align-items:center;gap:10px;padding:4px 2px}
      .coCard{width:clamp(76px,11vh,118px);aspect-ratio:5/4;border-radius:18px;border:5px solid #fff;box-shadow:0 5px 0 #e0c69a,2px 9px 8px rgba(70,35,10,.2);background:var(--t);position:relative;overflow:hidden;flex:0 0 auto}
      .coCard.pop{animation:popBig .5s}
      .coRec{display:flex;align-items:center;gap:4px;font-size:22px;color:var(--ink2)}
      .coDrop{width:24px;height:30px;border-radius:50% 50% 50% 50%/60% 60% 40% 40%;background:var(--c);box-shadow:inset -3px -4px 0 rgba(0,0,0,.12),0 0 0 2px rgba(110,75,40,.4)}
      .coRec.many{gap:2px;font-size:16px}
      .coRec.many .coDrop{width:17px;height:22px}
      .coRec .q{font-size:30px;color:#a8916a;padding:0 4px}
      .coSay{cursor:pointer;flex-wrap:wrap}
      .coSteps{display:flex;align-items:center;gap:4px;flex-basis:100%;justify-content:center}
      .coStep{position:relative;width:34px;height:34px;border-radius:50%;background:#fff;box-shadow:0 2px 0 #e0c69a;display:flex;align-items:center;justify-content:center;font-size:21px;line-height:1;opacity:.45;transition:opacity .25s,transform .25s}
      .coStep.now{opacity:1;transform:scale(1.15);box-shadow:0 0 0 3px var(--sun),0 2px 0 #e0c69a}
      .coStep.ok{opacity:1}
      .coStep.ok:after{content:"✔";position:absolute;right:-5px;bottom:-5px;width:17px;height:17px;border-radius:50%;background:#2fb466;color:#fff;font-size:11px;line-height:17px;text-align:center}
      .coStepA{color:#b89f76;font-size:13px}
      @media (orientation:portrait),(max-height:499px){.coSteps{flex-basis:auto}.coStep{width:30px;height:30px;font-size:18px}}
      .coMeter{grid-area:meter;display:flex;align-items:center;gap:8px;width:100%;margin-top:4px}
      .coDot{flex:0 0 auto;width:34px;height:34px;border-radius:50%;border:4px solid #fff;box-shadow:0 3px 0 #e0c69a;background:#eef1f7;position:relative}
      .coDot.goal .e{position:absolute;right:-10px;top:-12px;font-size:20px}
      .coBar{flex:1;height:20px;border-radius:999px;background:#ead6b0;box-shadow:inset 0 3px 4px rgba(100,60,20,.28);overflow:hidden;position:relative}
      .coBar i{display:block;height:100%;width:0;border-radius:999px;background:linear-gradient(90deg,#ffb3c7,#ffd166,#06d6a0);transition:width .35s}
      .coBar.near{box-shadow:0 0 0 3px var(--sun),inset 0 2px 4px rgba(0,0,0,.1);animation:none}
      /* 굵은 빛 테두리는 막대 옆 한 장(coRing)에 그려 두고 밝기만 바꿈 (매번 다시 칠하면 저가 태블릿이 버벅임).
         막대(coBar)는 overflow:hidden 이라 안쪽 장식은 잘리므로, 감싸개(coBarW) 안의 형제로 둠 */
      .coBarW{flex:1;min-width:0;position:relative;display:flex;align-items:center}
      .coRing{position:absolute;inset:0;border-radius:999px;pointer-events:none;box-shadow:0 0 0 5px #ffe28a;opacity:0}
      .coBar.near+.coRing{animation:coGlow 1s ease-in-out infinite alternate}
      @keyframes coGlow{to{opacity:1}}
      .coActs{grid-area:acts;display:flex;gap:14px;justify-content:center;width:100%;max-width:560px;position:relative;z-index:2}
      /* 비우기 = 행주, 드리기 = 점토 종 */
      .coB{background:var(--cream);border-radius:22px;box-shadow:0 6px 0 #d9b98a,3px 11px 10px rgba(70,35,10,.28);display:flex;flex-direction:row;align-items:center;justify-content:center;gap:8px;padding:4px 12px;min-height:72px;font-size:19px;line-height:1.1;flex:1;color:var(--ink);white-space:nowrap}
      .coB img{height:52px;width:auto;max-width:64px;object-fit:contain;pointer-events:none}
      .coB:active{transform:translateY(5px) scale(.97)}
      .coB.main{background:linear-gradient(#36ab61,#248a49);color:#fff;box-shadow:0 6px 0 #17672f,3px 11px 10px rgba(70,35,10,.28);flex:1.5;font-size:23px}
      .coB.main img{height:60px;max-width:70px}
      .coFly{position:fixed;z-index:80;width:70px;height:62px;border-radius:52% 48% 55% 45%/56% 60% 40% 44%;pointer-events:none;box-shadow:inset -5px -7px 0 rgba(0,0,0,.12),inset 6px 6px 0 rgba(255,255,255,.25),0 6px 10px rgba(60,30,10,.3)}
      .coHeart{position:absolute;pointer-events:none;width:38px;animation:coHeart 1.1s ease-out forwards;z-index:3}
      @keyframes coHeart{from{transform:translate(-50%,0) scale(.4);opacity:1}to{transform:translate(-50%,-90px) scale(1.2);opacity:0}}
      @media (max-width:420px){
        .psJars{gap:6px}
        .coJarsCell .psJar{width:64px;height:82px}
      }
      /* 폰 세로(360~420px 폭): 3단계 물감 통 5개가 두 줄로 넘어가 그릇(최소 140px)이 통 줄과 겹쳤음 →
         옆 여백·통 사이를 줄여 한 줄로, 손님 칸·단추를 조금 낮게 */
      @media (orientation:portrait) and (max-width:420px){
        .coW{padding:6px 2px 8px;gap:6px;margin:0 4px 6px}
        .coCust,.coActs{width:calc(100% - 10px)}
        .coJarsCell{border-width:8px 4px;border-image-width:16px;padding:0}
        .coJarsCell .psJars{gap:2px;flex-wrap:nowrap}
        .coJarsCell .psJar{height:76px}
        .coB{min-height:66px}
      }
      @media (orientation:portrait) and (max-height:700px){
        .coW{--ah:clamp(56px,10vh,72px)}
        .coCard{width:clamp(64px,10vh,90px)}
        .coCust{padding:4px 10px 8px}
        .coB{min-height:64px}
      }
      @media (orientation:portrait) and (max-width:374px){.coJarsCell{border-width:8px 1px}.coJarsCell .psJars{gap:0}}
      @media (orientation:portrait) and (min-width:700px){.coJarsCell .psJars{gap:16px}.coJarsCell .psJar{width:96px;height:124px}}
      /* 세로 태블릿: 주문판·방울·진행표·단추를 크게 (폰 크기 그대로라 800×1334 에서 작았음) */
      @media (orientation:portrait) and (min-width:700px) and (min-height:900px){
        .coW{--ah:clamp(150px,14vh,200px)}
        .coCust,.coActs{max-width:680px}
        .coCust{padding:10px 20px 16px}
        .coCard{width:clamp(130px,12.5vh,170px)}
        .coRec{font-size:30px;gap:6px}
        .coDrop{width:36px;height:45px}
        .coRec.many{font-size:22px;gap:3px}
        .coRec.many .coDrop{width:26px;height:33px}
        .coRec .q{font-size:46px}
        .coStep{width:48px;height:48px;font-size:29px}
        .coStepA{font-size:18px}
        .coDot{width:46px;height:46px}
        .coBar{height:28px}
        .coB{min-height:96px;font-size:26px}
        .coB.main{font-size:30px}
        .coB img{height:68px;max-width:84px}
        .coB.main img{height:78px;max-width:92px}
      }
      @media (orientation:landscape) and (min-height:500px){
        .coW{--ah:clamp(120px,25vh,216px);grid-template-areas:"jars bowl side";grid-template-columns:auto minmax(0,1fr) minmax(270px,26vw);grid-template-rows:minmax(0,1fr);padding:10px 18px 16px;gap:16px}
        .coSide{grid-area:side;display:flex;flex-direction:column;gap:16px;align-self:stretch;justify-content:center;width:100%}
        .coCust{grid-template-columns:minmax(0,1fr);grid-template-areas:"ani" "card" "meter";justify-items:center;padding:0 16px 16px;gap:8px}
        .coCust::before{top:calc(var(--ah)*.93)}
        .coSay{justify-self:center;flex-direction:column;padding:8px 10px 2px}
        .coCard{width:clamp(110px,17vh,150px)}
        .coJarsCell .psJars{display:grid;gap:8px}
        .coJarsCell .psJar{width:calc(var(--jh,100px)*.8);height:var(--jh,100px)}
        .coB{min-height:84px}
        /* 가로 태블릿: 넣을 물감 방울·진행표가 글 못 읽는 아이의 길잡이라 조금 크게 */
        .coRec{font-size:26px}
        .coDrop{width:32px;height:40px}
        .coRec.many{font-size:18px}
        .coRec.many .coDrop{width:22px;height:28px}
        .coStep{width:40px;height:40px;font-size:25px}
      }
      /* 폰 가로(높이 500 미만): 물감 통 | 그릇 | 손님·단추 — 위아래로 쌓으면 그릇이 통·막대에 가려짐 */
      @media (orientation:landscape) and (max-height:499px){
        .coW{--ah:clamp(66px,21vh,92px);grid-template-areas:"jars bowl side";grid-template-columns:auto minmax(0,1fr) minmax(250px,36vw);grid-template-rows:minmax(0,1fr);padding:6px 10px 10px;gap:10px}
        .coSide{grid-area:side;display:flex;flex-direction:column;gap:12px;align-self:stretch;justify-content:center;width:100%;min-height:0}
        .coCust{padding:4px 10px 8px;gap:2px 8px}
        .coSay{padding:4px 0;gap:6px}
        .coCard{width:clamp(60px,17vh,84px);border-width:4px}
        .coDot{width:30px;height:30px}
        .coJarsCell{border-width:10px;border-image-width:16px;padding:0}
        .coJarsCell .psJars{display:grid;grid-template-columns:repeat(2,auto);gap:4px 6px;align-items:end}
        .coJarsCell .psJar{width:64px;height:clamp(74px,21vh,88px)}
        .coB{min-height:66px}
      }
      @media (prefers-reduced-motion:reduce){.coAni .in{animation:none}}
    `);
    const W = U.el("div", "coW");
    const bowlCell = U.el("div", "coBowlCell");
    const jarsCell = U.el("div", "coJarsCell");
    const side = U.el("div", "coSide");
    const cust = U.el("div", "coCust");
    const ani = U.el("div", "coAni");
    const say = U.el("div", "coSay");
    const card = U.el("div", "coCard");
    const rec = U.el("div", "coRec");
    // 할 일 진행표: 💧 넣기 → 🥄 젓기 → 🤲 드리기
    const steps = U.el("div", "coSteps");
    const stepEls = ["💧", "🥄", "🤲"].map((em, i) => {
      if (i) steps.appendChild(U.el("span", "coStepA", "▶"));
      const e = U.el("span", "coStep", KP.E(em));
      steps.appendChild(e);
      return e;
    });
    say.append(card, rec, steps);
    const meter = U.el("div", "coMeter");
    const nowDot = U.el("span", "coDot");
    const bar = U.el("span", "coBar", "<i></i>");
    const goalDot = U.el("span", "coDot goal", KP.E("⭐"));
    const barW = U.el("span", "coBarW"); // 막대 + 빛 테두리(coRing) 감싸개
    barW.append(bar, U.el("span", "coRing"));
    meter.append(nowDot, barW, goalDot);
    cust.append(ani, say, meter);
    const acts = U.el("div", "coActs");
    const mk = (src, label, cls = "") => U.btn('<img alt="" draggable="false" src="' + src + '"><span>' + label + "</span>", "coB " + cls);
    const bGive = mk("assets/icecream/bell.webp", "드리기", "main");
    const bDrain = mk(P.ART + "cloth.png", "비우기");
    acts.append(bDrain, bGive);
    side.append(cust, acts);
    W.append(bowlCell, jarsCell, side);
    ctx.body.appendChild(W);

    const studio = P.studio({
      ctx,
      capacity: 40,
      tilt: 0.78, // 탁자 위에 놓인 그릇처럼 살짝 납작하게
      // 1·2단계: 통을 한 번 누르면 한 방울만 (꾹 눌러도 계속 붓지 않음) — 누를 때마다 지금 단계를 물음
      hold: () => ctx.order ? ctx.order.lv > 2 : ctx.level > 2,
      onPour: () => {
        if (!ctx.poured) ctx.hint(() => studio.bowl.cv, "숟가락으로 빙글빙글 저어 봐요!");
        ctx.poured = true;
        ctx.nearTold = false;
        ctx.dirty = true;
      },
      onStir: () => (ctx.dirty = true),
    });
    jarsCell.appendChild(studio.jarsEl);
    bowlCell.appendChild(studio.bowlEl);
    Object.assign(ctx, { studio, ani, card, rec, bar, nowDot, goalDot, bGive, bDrain, cust, stepEls });

    const bg = P.stageBg(W); // 점토 물감 작업실 — 그림 속 팔레트가 그릇 밑에 오게
    ctx.fitBowl = () => {
      // 가로 태블릿: 물감 통을 쟁반 한 줄에 다 들어가는 만큼 크게(3개면 크게, 5개면 작게)
      const n = [...studio.jarsEl.children].filter((j) => j.style.display !== "none").length;
      jarsCell.style.setProperty("--jh", Math.floor(U.clamp((W.clientHeight - 66) / n - 8, 84, 148)) + "px");
      const r = bowlCell.getBoundingClientRect();
      studio.fit(Math.min(r.width * 0.96, (r.height - 14) / 0.78, 560));
      requestAnimationFrame(align);
    };
    // 배경 맞추기: 놀이가 열리는 움직임(살짝 커짐) 중에는 크기가 다르게 재어지므로 잠깐 뒤 한 번 더
    const align = () => bg.align(studio.bowl.cv.getBoundingClientRect(), W.getBoundingClientRect());
    ctx.alignSoon = () => ctx.after(650, align);
    addEventListener("resize", () => ctx._active && requestAnimationFrame(ctx.fitBowl));

    ctx.tap(bGive, () => this.give(ctx));
    ctx.tap(bDrain, async () => {
      if (ctx.busy) return;
      if (studio.bowl.volume() < 0.05) return KP.voice.say("그릇이 벌써 비어 있어요!");
      ctx.busy = true;
      KP.voice.say("쏴아! 비웠어요. 다시 섞어 봐요.");
      await studio.drain();
      ctx.poured = false;
      ctx.busy = false;
      ctx.dirty = true;
      ctx.nearTold = false;
      this.hintFirst(ctx);
    });
    ani.addEventListener("click", () => {
      U.replay(ani, "jump");
      KP.audio.sfx("boing");
      if (ctx.order) KP.voice.say("이런 색 주세요! " + ctx.order.name + "!");
    });
    // 말풍선(견본 카드 포함)을 누르면 주문을 다시 들려줌 (화면 위 말풍선을 끈 놀이라 여기가 말풍선 역할)
    say.addEventListener("click", () => {
      U.replay(card, "pop");
      if (ctx.order) KP.voice.say(ctx.order.ask);
    });
  },

  /* ---------- 단계별 주문 ---------- */
  RECIPES: {
    // 1단계: 주황·초록·보라 + 분홍·하늘색(하양을 넣으면 밝아져요) — 하양 통은 그 판에만 나옴
    1: [[1, 1, 0, 0, 0], [0, 1, 1, 0, 0], [1, 0, 1, 0, 0], [1, 0, 0, 2, 0], [0, 0, 1, 2, 0], [0, 0, 0, 1, 1]],
    2: [[1, 2, 0, 0, 0], [2, 1, 0, 0, 0], [0, 2, 1, 0, 0], [0, 1, 2, 0, 0], [2, 0, 1, 0, 0]],
    3: [[0, 0, 1, 2, 0], [1, 0, 1, 2, 0], [1, 1, 0, 3, 0], [0, 0, 0, 2, 1], [0, 0, 2, 0, 1], [0, 1, 0, 3, 0], [0, 1, 1, 0, 1], [3, 0, 1, 3, 0], [1, 1, 1, 0, 0]],
  },
  /* 허용 거리: 각 물감 양을 단계별 비율(1단계 ±30%, 2단계 ±25%, 3단계 ±20%)만큼 바꿨을 때의
     평균 색 차이를 쓰고, 단계별 범위로 자름 → 예민한 색(청록 등)과 둔한 색(귤색 등)의 공정성 맞춤 */
  TOL: { 1: [0.3, 12, 18], 2: [0.25, 8, 14], 3: [0.2, 6, 10] },
  // 이만큼 고르게 저어야 드릴 수 있음 (1단계는 조금만 저어도 됨)
  EVEN: { 1: 0.5, 2: 0.72, 3: 0.72 },
  evenNeed(ctx) {
    return this.EVEN[ctx.level] || 0.72;
  },
  tolFor(v, lv) {
    const P = KP.paint;
    const [s, lo, hi] = this.TOL[lv];
    const t = P.mix(v);
    let sum = 0,
      n = 0;
    v.forEach((x, i) => {
      if (!x) return;
      for (const k of [1 + s, 1 / (1 + s)]) {
        const w = v.slice();
        w[i] = x * k;
        sum += P.dist(P.mix(w), t);
        n++;
      }
    });
    return KP.u.clamp(sum / n, lo, hi);
  },
  // [그림 앞부분, 이름, 기다림, 놀람, 높이 배율(그림 위 빈칸 보정), 머리 꼭대기 자리]
  ANIMALS: [["icecream/bear", "곰", "wait", "wow", 1, "6%"], ["pizza/rabbit", "토끼", "wait", "wow", 1.12, "16%"], ["blocks/f-cat", "고양이", "peek", "peek-wow", 1.42, "2%"], ["icecream/dog", "강아지", "wait", "wow", 1, "-4%"],
    ["pizza/lion", "사자", "wait", "wow", 1.06, "4%"], ["pizza/elephant", "코끼리", "wait", "wow", 0.98, "-2%"], ["blocks/f-pig", "돼지", "peek", "peek-wow", 1.42, "0%"]],
  MORE: ["빨갛게", "노랗게", "파랗게", "밝게", "어둡게"],

  start(ctx) {
    ctx.busy = false;
    ctx.giveWait = 0;
    ctx.round = 0;
    ctx.studio.setEnabled(true);
    ctx.studio.bowl.clear();
    ctx.alignSoon();
    requestAnimationFrame(() => {
      ctx.fitBowl();
      let acc = 0,
        stirTold = 0;
      ctx.loop((dt, now) => {
        ctx.studio.tick(dt);
        acc += dt;
        if (acc < 0.25) return;
        acc = 0;
        this.updateMeter(ctx);
        const st = ctx.studio.state,
          vol = ctx.studio.bowl.volume();
        // 넣고 가만히 있으면 젓기 안내
        if (!ctx.busy && ctx.poured && vol > 0.6 && st.even < this.evenNeed(ctx) && now - st.lastPourAt > 3000 && now - st.lastStirAt > 3000 && now - stirTold > 10000) {
          stirTold = now;
          KP.voice.say("숟가락으로 빙글빙글 저어요!");
        }
      });
    });
    this.next(ctx, true);
  },

  next(ctx, first) {
    const U = KP.u,
      P = KP.paint;
    const lv = ctx.level;
    const list = this.RECIPES[lv];
    // 최근 2판과 다른 주문 (주문이 5가지 이상이면)
    const recent = (ctx.recentV = ctx.recentV || []);
    let v;
    do v = U.pick(list);
    while ((list.length > 1 && ctx.order && v === ctx.order.v) || (list.length > 3 && recent.includes(v)));
    recent.push(v);
    while (recent.length > 2) recent.shift();
    const target = P.mix(v);
    const name = P.nameOf(target).n;
    let an;
    do an = U.pick(this.ANIMALS);
    while (ctx.order && an[0] === ctx.order.an[0]);
    ctx.order = { v, target, name, hex: P.hex(target), tol: this.tolFor(v, lv), an, lv };
    ctx.poured = false;
    ctx.nearTold = false;
    ctx.dirty = true;
    ctx.busy = false;
    ctx.studio.setEnabled(true);
    ctx.studio.bowl.clear();
    // 하양·검정은 3단계에서만 (1단계 분홍·하늘색 판은 하양만)
    [3, 4].forEach((id) => (ctx.studio.jar(id).style.display = lv >= 3 || v[id] > 0 ? "" : "none"));
    ctx.fitBowl();
    // 손님 등장
    ctx.ani.classList.remove("out");
    ctx.ani.classList.remove("yay", "shake");
    ctx.ani.style.setProperty("--k", an[4]);
    ctx.ani.style.setProperty("--ht", an[5]);
    ctx.ani.innerHTML = '<div class="in">' + [2, 3].map((k) => '<img class="' + (k === 2 ? "s" : "w") + '" alt="" draggable="false" src="assets/' + an[0] + "-" + an[k] + '.webp">').join("") + "</div>";
    U.replay(ctx.ani, "in");
    ctx.card.style.setProperty("--t", ctx.order.hex);
    ctx.goalDot.style.background = ctx.order.hex;
    U.replay(ctx.card, "pop");
    // 레시피 힌트: 1단계 = 넣을 물감과 양, 2단계 = 넣을 물감만, 3단계 = 비밀
    ctx.order.show = lv === 1 ? 2 : lv === 2 ? 1 : 0;
    this.drawRec(ctx);
    // 소리: "진초록이에요." 처럼 자연 음성이 없는 색 이름은 "진초록!" 으로 (조각마다 자연 음성)
    const nat = (t) => !KP.voice._natUrls || !!KP.voice._natUrls(t);
    // 인사도 같은 방식: "안녕! 나는 펭귄이에요." 통째 음성이 없으면 "안녕! 나는 펭귄!" (조각마다 자연 음성)
    const helloFull = "안녕! 나는 " + U.josa(an[1], "이에요/예요") + ". ";
    const hello = first ? helloFull : "";
    const helloSay = !first ? "" : nat(helloFull.trim()) ? helloFull : "안녕! 나는 " + an[1] + "! ";
    const nameSay = nat(U.josa(name, "이에요/예요") + ".") ? U.josa(name, "이에요/예요") + "." : name + "!";
    ctx.order.ask = "이런 색 물감 주세요! " + nameSay;
    ctx.say(hello + "이런 색 물감 주세요! " + U.josa(name, "이에요/예요") + ".", helloSay + ctx.order.ask);
    this.hintFirst(ctx);
  },
  /** 말풍선 속 물감 방울: show 0 = ?, 1 = 무슨 물감인지, 2 = 몇 방울인지까지(분홍 = 빨강 방울 1 + 하양 방울 2) */
  drawRec(ctx) {
    const U = KP.u,
      R = ctx.rec,
      { v, show } = ctx.order;
    R.innerHTML = "";
    if (!show) return R.appendChild(U.el("span", "q", "?"));
    R.classList.toggle("many", show === 2 && v.reduce((a, x) => a + x, 0) > 4);
    v.forEach((x, i) => {
      if (!x) return;
      if (R.childNodes.length) R.appendChild(U.el("span", "", "+"));
      for (let k = 0; k < (show === 2 ? x : 1); k++) {
        const d = U.el("span", "coDrop");
        d.style.setProperty("--c", KP.paint.BASE[i].hex);
        R.appendChild(d);
      }
    });
  },
  /** 틀렸을 때 물감 방울을 한 단계 더 보여 줌 */
  showMore(ctx) {
    if (ctx.order.show >= 2) return;
    ctx.order.show++;
    this.drawRec(ctx);
    requestAnimationFrame(ctx.fitBowl); // 방울이 늘어 주문판이 커지면 그릇 자리도 다시
    KP.u.replay(ctx.rec, "pop");
  },
  hintFirst(ctx) {
    const o = ctx.order;
    if (!o) return;
    const first = o.v.findIndex((x) => x > 0);
    ctx.hint(() => ctx.studio.jar(first), "물감 통을 눌러 그릇에 넣어요!");
  },

  /** 비슷한 정도 0~100 (허용 거리 안 = 85% 이상) */
  closeness(d, tol) {
    if (d <= tol) return 85 + 15 * (1 - d / tol);
    return 85 * Math.max(0, 1 - (d - tol) / 55);
  },
  updateMeter(ctx) {
    if (!ctx.order) return;
    const P = KP.paint,
      bowl = ctx.studio.bowl;
    const vol = bowl.volume();
    let pct = 0;
    if (vol > 0.3) {
      const c = bowl.color();
      ctx.nowDot.style.background = P.hex(c);
      const d = P.dist(c, ctx.order.target);
      pct = this.closeness(d, ctx.order.tol);
      ctx.lastD = d;
    } else ctx.nowDot.style.background = "#eef1f7";
    ctx.bar.firstChild.style.width = Math.round(pct) + "%";
    const near = pct >= 85;
    ctx.bar.classList.toggle("near", near);
    // 진행표: 넣기(물감이 들어감) → 젓기(고르게) → 드리기
    const poured = vol > 0.5,
      stirred = poured && ctx.studio.state.even >= this.evenNeed(ctx);
    const stage = ctx.busy && ctx.order && ctx.order.served ? 3 : stirred ? 2 : poured ? 1 : 0;
    ctx.stepEls.forEach((e, i) => {
      e.classList.toggle("ok", i < stage);
      e.classList.toggle("now", i === stage);
    });
    if (near && !ctx.nearTold && !ctx.busy && ctx.studio.state.even >= this.evenNeed(ctx) && performance.now() - ctx.studio.state.lastPourAt > 700) {
      ctx.nearTold = true;
      KP.audio.sfx("sparkle");
      KP.voice.say("거의 똑같아요! 드리기를 눌러요!");
      ctx.hint(() => ctx.bGive, "드리기를 눌러요!");
    }
  },

  /**
   * 도움말 계산
   * 1) 그릇이 넘치기 전에 허용 거리 안으로 갈 길이 있는지: 주문 레시피 비율로 맞추려면
   *    각 물감을 얼마나 더 넣어야 하는지(부족분) 를 양을 늘려 가며 찾음 (다른 색이 섞였으면 묽혀서)
   * 2) 부족한 물감들 중에서 '한 방울 더 넣었을 때 거리가 가장 줄어드는' 물감을 고름
   *    (한 방울만 보는 방식은 하늘색에 노랑을 권하는 등 엉뚱한 길로 빠질 때가 있어 부족분 안에서만 고름)
   * → {id, lot} 또는 null(되돌릴 수 없음 → 비우고 다시)
   */
  advice(ctx, tot) {
    const o = ctx.order;
    return KP.paint.advise(tot, o.v, o.target, o.tol, ctx.studio.bowl.capacity); // 공용(paint.js) — 색깔 섞기도 같이 씀
  },

  async give(ctx) {
    const U = KP.u,
      P = KP.paint;
    if (ctx.busy || !ctx.order) return;
    const o = ctx.order,
      studio = ctx.studio,
      bowl = studio.bowl;
    const vol = bowl.volume() + studio.state.pending;
    if (vol < 0.5) {
      ctx.miss(ctx.bGive, "먼저 물감을 넣어요!", { soft: true });
      return this.hintFirst(ctx);
    }
    if (studio.state.pending > 0.01 || performance.now() - studio.state.lastPourAt < 400) {
      // 방울이 아직 떨어지는 중 → 잠깐 뒤에 다시 봄
      if (!ctx.giveWait) ctx.giveWait = ctx.after(450, () => ((ctx.giveWait = 0), this.give(ctx)));
      return;
    }
    if (studio.state.even < this.evenNeed(ctx)) {
      // 대신 빙글빙글 저어 주고 바로 봄 — 한 판이 너무 길어지지 않게
      return this.autoStir(ctx);
    }
    const tot = bowl.total();
    const d = P.dist(P.mix(tot), o.target);
    if (d <= o.tol) return this.success(ctx);
    // 도움말
    U.replay(ctx.card, "pop");
    this.showMore(ctx);
    const best = this.advice(ctx, tot);
    if (best) {
      const p = P.BASE[best.id];
      const lot = best.lot;
      const tail = lot ? "많이 넣어 봐요!" : "조금 더 넣어 봐요!";
      // "노랑을 조금 더 넣어 봐요!" 통째 음성이 없으면 "노랑! 조금 더 넣어 봐요!" (조각마다 자연 음성)
      const tipFull = U.josa(p.n, "을/를") + " " + tail;
      const tip = !KP.voice._natUrls || KP.voice._natUrls(tipFull) ? tipFull : p.n + "! " + tail;
      ctx.miss(null, null, { soft: true });
      KP.voice.say("음, 조금 달라요. " + (lot ? "훨씬 더 " : "조금 더 ") + this.MORE[best.id] + " 해 볼까요? " + tip);
      U.replay(ctx.ani, "wig");
      ctx.hint(() => studio.jar(best.id), tip);
    } else {
      ctx.miss(null, null, { soft: true });
      KP.voice.say("앗, 물감이 너무 많이 들어갔어요. 비우고 다시 해 볼까요?");
      U.replay(ctx.ani, "wig");
      ctx.hint(() => ctx.bDrain, "비우기를 누르고 다시 해 봐요!");
    }
  },

  /** 대신 저어 주기: 그릇 가운데를 빙글빙글 (공용 bowl.stir 로 손가락 젓기와 같은 계산) → 고르게 되면 드리기 */
  async autoStir(ctx) {
    const studio = ctx.studio,
      bowl = studio.bowl;
    ctx.busy = true;
    ctx.autoStirs = (ctx.autoStirs || 0) + 1; // 점검용
    ctx.hint(null);
    const talk = KP.voice.say("먼저 빙글빙글 섞어 볼까요?"); // 자연 음성 있는 문장
    const sess = ctx._session,
      need = this.evenNeed(ctx);
    let t = 0,
      last = null;
    await new Promise((res) => {
      ctx.loop((dt) => {
        if (ctx._session !== sess) return res(), false;
        t += dt;
        const S = bowl.size(),
          a = t * 7.5,
          r = S * (0.18 + 0.1 * Math.sin(t * 2.3));
        const p = { x: S / 2 + Math.cos(a) * r, y: S / 2 + Math.sin(a) * r };
        if (last) bowl.stir(p.x, p.y, p.x - last.x, p.y - last.y);
        last = p;
        studio.state.lastStirAt = performance.now();
        // 1.2초 이상 젓고 고르게 됐으면 끝 (최대 4초)
        if ((t > 1.2 && studio.state.even >= need) || t > 4) return res(), false;
      });
    });
    await Promise.race([talk, ctx.wait(2500)]); // 앞말이 결과 말에 잘리지 않게
    if (ctx._session !== sess || !ctx._active) return;
    ctx.busy = false;
    if (studio.state.even < need) studio.state.even = need; // 4초 저었으면 고르게 된 걸로
    this.give(ctx);
  },

  async success(ctx) {
    const U = KP.u,
      P = KP.paint;
    const o = ctx.order;
    ctx.busy = true;
    o.served = true;
    this.updateMeter(ctx);
    ctx.hint(null);
    ctx.studio.setEnabled(false);
    const sess = ctx._session;
    // 그릇에서 손님에게 물감이 날아감
    const a = ctx.studio.bowl.cv.getBoundingClientRect(),
      b = ctx.ani.getBoundingClientRect();
    const fly = U.el("div", "coFly");
    const made = P.hex(ctx.studio.bowl.color());
    fly.style.background = made;
    fly.style.left = a.left + a.width / 2 - 35 + "px";
    fly.style.top = a.top + a.height / 2 - 31 + "px";
    document.body.appendChild(fly);
    const dx = b.left + b.width / 2 - a.left - a.width / 2,
      dy = b.top + b.height * 0.18 - a.top - a.height / 2;
    if (fly.animate) {
      const f = [0, 0.25, 0.5, 0.75, 1].map((k) => ({ transform: "translate(" + dx * k + "px," + (dy * k - 150 * 4 * k * (1 - k)) + "px) rotate(" + 300 * k + "deg)" }));
      fly.animate([{ transform: "scale(1.25,.7)" }].concat(f.slice(1)), { duration: 560, fill: "forwards" });
    }
    setTimeout(() => fly.remove(), 560);
    KP.audio.sfx("whoosh");
    await ctx.wait(560);
    if (ctx._session !== sess) return;
    // 머리에 철퍽! (웃긴 장면: 첫 판과 3판에 한 번은 푸르르 털어 냄)
    const long = ctx.round % 3 === 0;
    ctx.ani.classList.add("yay");
    const hat = U.el("div", "coHat", '<svg viewBox="0 0 200 110" fill="' + made + '"><path class="dr" d="M34 48h20v40a10 10 0 0 1-20 0z"/><path class="dr" d="M84 48h18v52a9 9 0 0 1-18 0z"/><path class="dr" d="M144 48h22v32a11 11 0 0 1-22 0z"/><path d="M8 62C0 34 40 30 48 18 62-6 100 0 112 8c22-10 44 4 48 20 26 2 40 22 30 38-8 12-24 6-34 4-14 10-30 8-40 2-16 10-34 8-46-2-14 10-50 12-62-8z"/><path d="M52 28c10-12 26-14 36-10" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="8" stroke-linecap="round"/></svg>');
    U.$(".in", ctx.ani).appendChild(hat);
    const spat = (n, r) => {
      for (let i = 0; i < n; i++) {
        const t = Math.PI * (1 + i / (n - 1)),
          d = U.el("i", "coSpat");
        d.style.cssText = "background:" + made + ";--dx:" + Math.round(Math.cos(t) * r * U.randf(0.7, 1.2)) + "px;--dy:" + Math.round(Math.sin(t) * r * U.randf(0.4, 0.9) + 20) + "px";
        d.style.setProperty("--s", 10 + U.rand(12) + "px");
        ctx.ani.appendChild(d);
        ctx.after(760, () => d.remove());
      }
    };
    KP.audio.noise({ dur: 0.16, vol: 0.2, bp: 420, bpTo: 180, q: 1.4 });
    KP.audio.sfx("good");
    spat(7, b.width * 0.7);
    if (long) {
      await ctx.wait(850);
      if (ctx._session !== sess) return;
      U.replay(ctx.ani, "shake");
      for (let i = 0; i < 5; i++) KP.audio.tone(300 + (i % 2) * 90, { to: 220, dur: 0.12, vol: 0.12, when: i * 0.13 });
      spat(11, b.width);
      hat.classList.add("off");
      await ctx.wait(600);
      if (ctx._session !== sess) return;
    }
    U.replay(ctx.ani, "jump");
    for (let i = 0; i < 3; i++) {
      const h = U.el("img", "coHeart");
      h.alt = "";
      h.src = "assets/bubble/heart.webp";
      h.style.left = 30 + i * 22 + "%";
      h.style.top = "10%";
      h.style.animationDelay = i * 0.15 + "s";
      ctx.cust.appendChild(h);
      setTimeout(() => h.remove(), 1500);
    }
    const isNew = P.discover(o.name);
    // "도감에 보라가 생겼어요!" 통째 음성이 없으면 "보라! 도감에 생겼어요!" (조각마다 자연 음성)
    const newTxt = () => {
      const full = " 도감에 " + U.josa(o.name, "이/가") + " 생겼어요!";
      return KP.voice._natUrls && !KP.voice._natUrls(full) ? " " + o.name + "! 도감에 생겼어요!" : full;
    };
    const said = KP.voice.say(U.pick(["와, 똑같아요! 고마워요!", "딱 이 색이에요! 고마워요!", "우와, 정말 예뻐요! 고마워요!"]) + (isNew ? newTxt() : ""));
    ctx.score.add(1);
    ctx.round++;
    // 고맙다는 말이 "완성!" 에 잘리지 않게 끝까지 기다림(최대 6초). 0.9초 뒤부터 화면을 새로 콕 누르면 건너뜀
    const W = ctx.cust.closest(".coW");
    let skip;
    const tapped = new Promise((r) => (skip = r));
    ctx.after(900, () => W.addEventListener("pointerdown", skip, { once: true }));
    await Promise.race([Promise.all([ctx.wait(1400), said]), ctx.wait(6000), tapped]);
    W.removeEventListener("pointerdown", skip);
    if (ctx._session !== sess) return;
    const ok = await ctx.win({ msg: o.name + " 완성!", big: ctx.round % 4 === 0 });
    if (!ok) return;
    ctx.ani.classList.add("out");
    await ctx.studio.drain();
    if (!ctx._active || ctx._session !== sess) return;
    this.next(ctx);
  },
});

;

/* ==== js/games/bigkid/connect.js ==== */
/* 짝 잇기 — 왼쪽 그림에서 오른쪽 짝까지 손가락으로 선을 그어 연결
   주제: 엄마와 아기, 동물과 먹이, 동물과 집, 탈것과 길, 짝꿍 물건
   1단계: 3쌍 (쉬운 주제)  2단계: 4쌍  3단계: 5쌍 (모든 주제) — 화면이 낮으면(폰 가로) 들어가는 만큼만
   짝 설명 말: [그림, 짝, 설명, 자연 음성 조각 문장] — 설명 문장에 자연 음성이 없으면 조각 문장("원숭이는 바나나 냠냠!")으로
   그림을 집으면 이름을 말해 주고, 같은 그림을 두 번 틀리면 그 짝이 통통 뛰어 알려 줌(그 판은 이미 틀린 판이라 열쇠 별 없음)
   (선 긋기가 어려우면 왼쪽 → 오른쪽 차례로 톡톡 눌러도 이어진다)
   점토 장면(2026-12-25): 냇가 풀밭 양쪽에 선 나무 판자, 그 위 점토 카드의 못(단추) 사이를 꼬인 점토 끈으로 잇기(조금 처졌다가 팽 하고 떨림).
   다 이으면 첫 판과 3판에 한 번 왼쪽 친구들이 끈을 타고 짝에게 주르륵(콕 누르면 건너뜀).
   한 판의 그림은 한 화풍 — '먹이'는 점토 그림이 있는 짝으로 자주 뽑고, 그림자 주제는 늘 SVG(또렷한 그림자, 맞히면 색이 돌아옴) */
"use strict";
KP.game({
  id: "connect",
  icon: "🔗",
  name: "짝 잇기",
  cat: "bigkid",
  levels: 3,
  hardMiss: 3, // 한 판에 여러 번 답하므로 3번 틀려야 "힘든 판"
  score: "⭐",
  art: "clay",
  setup(ctx) {
    const U = KP.u;
    KP.css("connect", `
      .cnBoard{flex:1;min-height:0;position:relative;margin:clamp(6px,1.6vh,14px) clamp(6px,1.4vw,20px) clamp(10px,2.2vh,20px);border-radius:34px;touch-action:none;overflow:hidden;
        background:#cfe3a8}
      .cnTable .cnBoard{margin:0;border-radius:0}
      /* 냇물이 흐르는 풀밭(좌우를 뒤집어 씀) — 끈이 또렷하게 옅게 */
      .cnBoard::before{content:"";position:absolute;inset:0;transform:scaleX(-1);background:linear-gradient(rgba(255,252,232,.34),rgba(255,252,232,.34)),url(assets/fruit/bg.webp) 50% 60%/cover}
      .cnSvg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3}
      .cnCol{position:absolute;top:0;bottom:0;padding:clamp(4px,1vh,10px) 0;display:flex;flex-direction:column;justify-content:space-evenly;align-items:center;z-index:2;width:44%}
      .cnCol.l{left:0}.cnCol.r{right:0}
      /* 카드가 놓인 나무 판자 */
      .cnCol::before{content:"";position:absolute;top:0;bottom:0;left:50%;width:calc(var(--w,140px) + 34px);transform:translateX(-50%);
        background:linear-gradient(90deg,rgba(255,236,196,.6),rgba(255,236,196,0) 8%,rgba(120,66,20,0) 88%,rgba(120,66,20,.45)),url(assets/play-clay/table/wood-add.webp) 30% 50%/auto 130%;box-shadow:inset 3px 0 2px rgba(255,244,214,.7),7px 0 0 -1px #a86f38,15px 0 14px rgba(50,50,10,.38)}
      .cnItem{--s:min(clamp(80px,min(16vw,21vh),180px),var(--fs,999px));width:var(--s);height:var(--s);background:url(assets/play-clay/table/card.webp) 0 0/100% 100% no-repeat;display:flex;align-items:center;justify-content:center;font-size:calc(var(--s)*.72);line-height:1;position:relative;isolation:isolate;touch-action:none;transition:transform .1s;animation:itemIn .4s backwards cubic-bezier(.2,1.4,.4,1);animation-delay:calc(var(--i,0)*70ms)}
      .cnItem::before{content:"";position:absolute;z-index:-1;left:4%;right:-8%;bottom:-6%;height:26%;background:radial-gradient(closest-side,rgba(70,35,5,.6),rgba(70,35,5,.3) 60%,rgba(70,35,5,0))}
      .cnItem::after{content:"";position:absolute;inset:-5px -5px -1px;border-radius:24%;border:7px solid var(--sun);opacity:0;pointer-events:none}
      .cnIn{display:block;margin-top:-6%}
      .cnIn .e{display:block}
      .cnArt{object-fit:contain}
      .cnItem.sel{transform:scale(1.1)}
      .cnItem.sel::after,.cnItem.here::after{opacity:1}
      .cnItem.done{background-image:url(assets/play-clay/table/card-ok.webp)}
      .cnItem.near{transform:scale(1.12)}
      .cnItem.here{animation:cnHere .8s ease-in-out infinite}
      .cnItem.here.done{animation:none}
      .cnItem.here.done::after{opacity:0}
      @keyframes cnHere{50%{transform:translateY(-7%) scale(1.08)}}
      .cnBam{width:1em;height:1em;display:block}
      .cnItem .shade .e{filter:brightness(0) opacity(.6);transition:filter .5s}
      .cnItem.done .shade .e{filter:none}
      .cnItem .baby{display:block;font-size:.62em;margin-top:22%}
      /* 끈을 거는 점토 못 */
      .cnDot{position:absolute;top:46%;width:30px;height:30px;margin-top:-15px;border-radius:50%;background:radial-gradient(circle at 34% 28%,rgba(255,255,255,.85) 0 10%,rgba(255,255,255,0) 34%),radial-gradient(circle at 40% 36%,var(--pc,#f2a640) 45%,rgba(0,0,0,.25) 130%),var(--pc,#f2a640);box-shadow:0 3px 0 rgba(90,50,10,.55),3px 6px 5px rgba(70,35,5,.4)}
      .cnCol.l .cnDot{right:-13px}.cnCol.r .cnDot{left:-13px;--dc:#5aaeea}
      .cnCol.r .cnItem{--pc:#5aaeea}
      /* 꼬인 점토 끈: 그림자 → 어두운 테두리 → 몸통 → 꼬임 → 윗면 빛 */
      .cnRope path{fill:none;stroke-linecap:round;stroke-linejoin:round}
      .cnRope .s{stroke:rgba(80,45,10,.3);stroke-width:17;transform:translate(5px,9px)}
      .cnRope .d{stroke:var(--c2);stroke-width:18}
      .cnRope .b{stroke:var(--c1);stroke-width:13}
      .cnRope .t{stroke:var(--c2);stroke-width:13;stroke-dasharray:3 10;stroke-linecap:butt;opacity:.75}
      .cnRope .h{stroke:rgba(255,255,255,.6);stroke-width:3.4;transform:translate(-1.5px,-3.5px);stroke-dasharray:7 6}
      .cnRope circle{fill:var(--c1);stroke:var(--c2);stroke-width:4}
      .cnRope.bad{transition:opacity .4s ease-in .3s,transform .5s ease-in .25s}
      .cnRope.bad.off{opacity:0;transform:translateY(70px)}
      @media (orientation:portrait){.cnItem{--s:min(clamp(80px,min(28vw,15vh),190px),var(--fs,999px))}.cnCol{width:46%}.cnCol::before{width:calc(var(--w,140px) + 20px)}.cnDot{width:26px;height:26px;margin-top:-13px}}
      @media (max-height:500px){.cnDot{width:20px;height:20px;margin-top:-10px}.cnCol.l .cnDot{right:-14px}.cnCol.r .cnDot{left:-14px}}
      .cnSpark{position:absolute;z-index:4;pointer-events:none;font-size:clamp(26px,4vw,40px);line-height:1;margin:-.5em 0 0 -.5em;animation:cnSpark .9s ease-out forwards}
      @keyframes cnSpark{0%{transform:scale(.2);opacity:0}30%{transform:scale(1.2);opacity:1}100%{transform:translate(var(--dx),var(--dy)) scale(.6);opacity:0}}
      .cnGo{position:absolute;left:0;top:0;z-index:5;pointer-events:none;line-height:1}
      .cnGo .e{display:block}
    `);
    ctx.THEMES = [
      { name: "먹이", easy: 1, say: "동물 친구가 좋아하는 먹이를 이어 주세요!", pairs: [["🐰", "🥕", "토끼는 당근을 냠냠"], ["🐵", "🍌", "원숭이는 바나나를 냠냠", "원숭이는 바나나 냠냠!"], ["🐶", "🦴", "강아지는 뼈다귀를 좋아해요", "강아지는 뼈다귀 좋아해요!"], ["🐱", "🐟", "고양이는 생선을 좋아해요", "고양이는 생선 좋아해요!"], ["🐿️", "🌰", "다람쥐는 도토리를 냠냠", "다람쥐! 도토리 냠냠!"], ["🐼", "bamboo", "판다는 대나무를 냠냠", "판다! 대나무 냠냠!"], ["🐭", "🧀", "생쥐는 치즈를 좋아해요", "생쥐! 치즈 좋아해요!"], ["🐝", "🌻", "꿀벌은 꽃에서 꿀을 모아요", "꿀벌은 윙윙! 꽃!"]] },
      { name: "탈것", easy: 1, say: "탈것이 다니는 길을 이어 주세요!", pairs: [["🚗", "🛣️", "자동차는 도로를 달려요", "자동차! 우와, 달려간다!"], ["⛵", "🌊", "배는 바다에 떠요"], ["✈️", "☁️", "비행기는 하늘을 날아요", "비행기! 하늘!"], ["🚂", "🛤️", "기차는 기찻길을 달려요", "기차! 칙칙폭폭!"], ["🚀", "🌙", "로켓은 우주로 슝"], ["🚒", "🔥", "소방차는 불을 꺼요", "소방차! 물을 뿜어요!"], ["🚌", "🏫", "버스 타고 유치원에 가요", "버스! 유치원에 가요"], ["🚑", "🏥", "구급차는 병원으로 가요", "구급차 출발!"]], apart: ["🚗", "🚒🚌🚑"] }, // 8쌍 — 3단계(5쌍)도 판마다 달라짐. apart: 소방차·버스·구급차도 도로(🛣️)를 달려 정답이 둘이 되므로 자동차와 한 판에 같이 안 나옴
      { name: "엄마", easy: 1, say: "엄마와 아기를 이어 주세요!", pairs: [["🐔", "🐥", "엄마 닭과 아기 병아리", "엄마 닭! 아기 병아리!"], ["🐘", "baby:🐘", "엄마 코끼리와 아기 코끼리", "엄마 코끼리! 아기 코끼리!"], ["🦒", "baby:🦒", "엄마 기린과 아기 기린", "엄마 기린! 아기 기린!"], ["🐧", "baby:🐧", "엄마 펭귄과 아기 펭귄", "엄마 펭귄! 아기 펭귄!"], ["🐳", "baby:🐳", "엄마 고래와 아기 고래", "엄마 고래! 아기 고래!"], ["🐢", "baby:🐢", "엄마 거북이와 아기 거북이", "엄마 거북이! 아기 거북이!"]] },
      { name: "집", say: "동물 친구가 사는 곳을 이어 주세요!", pairs: [["🐦", "🪺", "새는 둥지에 살아요"], ["🐟", "🌊", "물고기는 물속에 살아요", "바다에 사는 건 물고기!"], ["🐧", "🧊", "펭귄은 얼음 나라에 살아요", "펭귄! 얼음!"], ["🐫", "🏜️", "낙타는 사막에 살아요"], ["🐒", "🌳", "원숭이는 나무 위에 살아요", "원숭이! 나무!"], ["🐶", "🏠", "강아지는 집에서 살아요", "강아지! 집!"]] },
      { name: "짝꿍", say: "같이 쓰는 짝꿍 물건을 이어 주세요!", pairs: [["🔒", "🔑", "자물쇠는 열쇠로 철컥"], ["🧦", "👟", "양말 신고 운동화 신어요"], ["🥄", "🥣", "숟가락으로 그릇 속 밥을 떠요"], ["⚽", "🥅", "공을 골대에 뻥"], ["🖌️", "🎨", "붓으로 물감을 콕콕"], ["🪥", "🦷", "칫솔로 이를 닦아요"]] },
    ];
    // 그림자 짝: 같은 그림의 검은 그림자 (모양이 서로 많이 다른 것만)
    const SH = [["🐘", "코끼리"], ["🦒", "기린"], ["🐢", "거북이"], ["🦀", "꽃게"], ["🚲", "자전거"], ["✈️", "비행기"], ["🚂", "기차"], ["🐙", "문어"], ["🦋", "나비"], ["🍌", "바나나"], ["☂️", "우산"], ["🍇", "포도"]];
    ctx.THEMES.push({ name: "그림자", easy: 1, say: "그림자를 찾아요!", pairs: SH.map(([e, n]) => [e, "shade:" + e, n]) });
    // 집었을 때 말할 이름
    ctx.NAME = { "🐰": "토끼", "🐵": "원숭이", "🐶": "강아지", "🐱": "고양이", "🐿️": "다람쥐", "🐼": "판다", "🐭": "생쥐", "🐝": "꿀벌", "🚗": "자동차", "⛵": "배", "✈️": "비행기", "🚂": "기차", "🚀": "로켓", "🚒": "소방차", "🚌": "버스", "🚑": "구급차", "🐔": "엄마 닭", "🐘": "엄마 코끼리", "🦒": "엄마 기린", "🐧": "펭귄", "🐳": "엄마 고래", "🐢": "엄마 거북이", "🐦": "새", "🐟": "물고기", "🐫": "낙타", "🐒": "원숭이", "🔒": "자물쇠", "🧦": "양말", "🥄": "숟가락", "⚽": "공", "🖌️": "붓", "🪥": "칫솔" };
    ctx.COLORS = ["#ff7452", "#2f95f5", "#2fb466", "#8a63ee", "#ff5d8f"]; // 끈 색
    ctx.DARK = { "#ff7452": "#b53a1c", "#2f95f5": "#145fae", "#2fb466": "#157540", "#8a63ee": "#5230ac", "#ff5d8f": "#b82457", "#c9b9ae": "#8d7a6d" };
    ctx.body.classList.add("cnTable");
    ctx.board = U.el("div", "cnBoard");
    ctx.svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    ctx.svg.setAttribute("class", "cnSvg");
    ctx.colL = U.el("div", "cnCol l");
    ctx.colR = U.el("div", "cnCol r");
    ctx.board.append(ctx.svg, ctx.colL, ctx.colR);
    ctx.body.appendChild(ctx.board);
    ctx.round = 0;
    ctx.token = 0;
    // 화면을 돌리면 그림 크기 상한(--fs)도 다시 (n개가 세로로 들어가게)
    ctx.fitN = (n) => {
      const bh = ctx.board.clientHeight;
      if (bh) ctx.board.style.setProperty("--fs", Math.max(64, Math.floor(((bh - 20) / n) * 0.84)) + "px");
      const it = ctx.board.querySelector(".cnItem");
      if (it) ctx.board.style.setProperty("--w", it.offsetWidth + "px");
    };
    addEventListener("resize", () => {
      if (!ctx._active) return;
      if (ctx.cnN) ctx.fitN(ctx.cnN);
      if (ctx.redraw) requestAnimationFrame(() => ctx._active && ctx.redraw());
    });
  },
  start(ctx) {
    ctx.round = 0;
    ctx.lastTheme = null;
    this.next(ctx);
  },
  /** 공용 점토 소품에 없는 짝 그림 (assets/connect 는 이 놀이 전용) */
  ART: { bamboo: "connect/bamboo", "🦴": "connect/bone", "🛣️": "connect/road", "🛤️": "connect/rail", "🔥": "candle/flame" },
  hasClay(list) {
    return list.every((e) => (this.ART[e] ? KP.clayAll("🐰") : KP.clayAll(e)));
  },
  pic(e, cls) {
    if (cls !== "flat" && this.ART[e]) {
      const slug = (KP.EMAP || {})[e] || (KP.EMAP || {})[e.replace(/\uFE0F/g, "")];
      return '<img class="e cnArt"' + (slug ? ' data-clay="' + slug + '"' : "") + ' src="assets/' + this.ART[e] + '.webp" alt="" draggable="false">';
    }
    if (e === "bamboo")
      return '<svg class="cnBam" viewBox="0 0 100 100" stroke="#2c6b2a" stroke-width="4" stroke-linejoin="round"><rect x="24" y="6" width="18" height="28" rx="4" fill="#7fd05a"/><rect x="24" y="34" width="18" height="28" rx="4" fill="#6cc24a"/><rect x="24" y="62" width="18" height="30" rx="4" fill="#5ab03c"/><rect x="54" y="20" width="16" height="34" rx="4" fill="#8edb68"/><rect x="54" y="54" width="16" height="38" rx="4" fill="#6cc24a"/><path d="M42 34 Q60 6 84 10 Q72 32 42 34Z M70 54 Q84 34 98 42 Q90 58 70 54Z M24 62 Q4 60 4 42 Q22 44 24 62Z" fill="#58c04a"/></svg>';
    if (e.startsWith("shade:")) return '<span class="shade">' + KP.E(e.slice(6), "flat") + "</span>";
    return e.startsWith("baby:") ? '<span class="baby">' + KP.E(e.slice(5), cls) + "</span>" : KP.E(e, cls);
  },
  next(ctx) {
    const U = KP.u,
      A = KP.audio;
    const lv = ctx.level;
    const tok = ++ctx.token;
    // 한 판 3~5쌍. 화면이 낮으면 그림이 64px 아래로 작아지지 않는 만큼만
    let n = lv + 2;
    const bh = ctx.board.clientHeight;
    if (bh) {
      while (n > 3 && bh / n < 64 / 0.84) n--;
    }
    ctx.cnN = n;
    ctx.fitN(n); // 세로로 n개가 들어가는 크기 상한
    // 3단계는 '엄마' 주제를 뺌 — 아기가 같은 그림의 작은 버전이라 그림만 맞추면 됨
    const theme = U.pick(ctx.THEMES.filter((t) => (lv === 1 ? t.easy : true) && !(lv === 3 && t.name === "엄마") && t !== ctx.lastTheme));
    ctx.lastTheme = theme;
    const clay = theme.name === "그림자" ? [] : theme.pairs.filter((p) => this.hasClay(p.slice(0, 2).map((e) => e.replace("baby:", ""))));
    // 점토 그림이 있는 짝이 넉넉하면 5판에 3판은 그 짝으로만 (나머지는 모든 짝에서)
    const pool = clay.length >= n + (theme.apart ? 1 : 0) && Math.random() < 0.6 ? clay : theme.pairs;
    let pairs = U.sample(pool, n);
    // apart: [a, "bcd"] — a 와 b·c·d 는 한 판에 같이 안 나옴 (둘 다 맞는 짝이 생기지 않게)
    const clash = (ps) => theme.apart && ps.some((p) => p[0] === theme.apart[0]) && ps.some((p) => theme.apart[1].includes(p[0]));
    for (let g = 0; g < 40 && clash(pairs); g++) pairs = U.sample(pool, n);
    const cls = pairs.every((p) => clay.includes(p)) ? "" : "flat"; // 한 판은 한 화풍
    let order = U.shuffle(pairs.map((_, i) => i));
    if (n > 1) while (order.every((v, i) => v === i)) order = U.shuffle(order);

    ctx.colL.innerHTML = "";
    ctx.colR.innerHTML = "";
    ctx.svg.innerHTML = "";
    ctx.board.querySelectorAll(".cnGo,.cnSpark").forEach((x) => x.remove()); // 끈 타는 도중에 나갔다 온 경우
    ctx.say(theme.say);
    const L = pairs.map((p, i) => {
      const b = U.el("div", "cnItem", '<span class="cnIn">' + this.pic(p[0], cls) + '</span><span class="cnDot"></span>');
      b.dataset.k = i;
      b.dataset.side = "l";
      b.style.setProperty("--i", i);
      ctx.colL.appendChild(b);
      return b;
    });
    const R = order.map((i, k) => {
      const b = U.el("div", "cnItem", '<span class="cnIn">' + this.pic(pairs[i][1], cls) + '</span><span class="cnDot"></span>');
      b.dataset.k = i;
      b.dataset.side = "r";
      b.style.setProperty("--i", k + 0.5);
      ctx.colR.appendChild(b);
      return b;
    });
    const all = [...L, ...R];
    ctx.fitN(n);
    const done = []; // [k, color]
    const missBy = {}; // 그림마다 틀린 횟수
    let lastOk = 0,
      talk = null; // 마지막 짝 설명이 축하 말에 잘리지 않게
    // 집었을 때 이름 (방금 맞힌 짝 설명은 끊지 않게)
    const sayName = (el) => {
      if (Date.now() - lastOk < 1800) return;
      const p = pairs[+el.dataset.k],
        nm = el.dataset.side === "l" && (theme.name === "그림자" ? p[2] : ctx.NAME[p[0]]);
      if (nm && KP.voice._natUrls && KP.voice._natUrls(nm + "!")) KP.voice.say(nm + "!");
    };
    const NS = "http://www.w3.org/2000/svg";
    // 끈 끝 = 점토 못 가운데 (그림이 튀는 동안에도 흔들리지 않게 offset 으로 잼)
    const anchor = (el) => {
      const d = el.querySelector(".cnDot"),
        c = el.offsetParent;
      return { x: c.offsetLeft + el.offsetLeft + d.offsetLeft + d.offsetWidth / 2, y: c.offsetTop + el.offsetTop + d.offsetTop + d.offsetHeight / 2 };
    };
    // 가운데가 조금 처지는 끈
    const pathD = (a, b, sag) => {
      const dx = b.x - a.x,
        f = (v) => v.toFixed(1);
      return "M" + f(a.x) + " " + f(a.y) + " C" + f(a.x + dx * 0.33) + " " + f(a.y + (b.y - a.y) * 0.2 + sag) + " " + f(a.x + dx * 0.67) + " " + f(a.y + (b.y - a.y) * 0.8 + sag) + " " + f(b.x) + " " + f(b.y);
    };
    const SAG = () => Math.min(34, ctx.board.clientHeight * 0.05);
    const mkRope = (cls, color, knob) => {
      const g = document.createElementNS(NS, "g");
      g.setAttribute("class", "cnRope " + cls);
      g.style.setProperty("--c1", color);
      g.style.setProperty("--c2", ctx.DARK[color]);
      const ps = ["s", "d", "b", "t", "h"].map((k) => {
        const p = document.createElementNS(NS, "path");
        p.setAttribute("class", k);
        g.appendChild(p);
        return p;
      });
      const ball = knob && g.appendChild(document.createElementNS(NS, "circle"));
      if (ball) ball.setAttribute("r", 13);
      ctx.svg.appendChild(g);
      return {
        g,
        body: ps[2],
        draw(a, b, sag) {
          const d = pathD(a, b, sag);
          ps.forEach((p) => p.setAttribute("d", d));
          if (ball) ball.setAttribute("cx", b.x), ball.setAttribute("cy", b.y);
        },
      };
    };
    ctx.redraw = () => {
      if (tok !== ctx.token) return;
      done.forEach(([k, , rope]) => rope.draw(anchor(L[k]), anchor(R.find((x) => +x.dataset.k === k)), SAG()));
    };

    let from = null,
      live = null,
      pid = null,
      moved = false,
      selected = null,
      busy = false;
    const pick = (x, y, side) => {
      let best = null,
        bd = 1e9;
      for (const el of all) {
        if (el.dataset.side !== side || el.classList.contains("done")) continue;
        const r = el.getBoundingClientRect();
        const pad = 26;
        if (x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad) {
          const d = U.dist(x, y, r.left + r.width / 2, r.top + r.height / 2);
          if (d < bd) {
            bd = d;
            best = el;
          }
        }
      }
      return best;
    };
    const other = (s) => (s === "l" ? "r" : "l");
    const connect = (a, b) => {
      // a, b: 서로 다른 쪽 그림
      const l = a.dataset.side === "l" ? a : b,
        r = l === a ? b : a;
      if (l.dataset.k === r.dataset.k) {
        const k = +l.dataset.k;
        lastOk = Date.now();
        r.classList.remove("here");
        const color = ctx.COLORS[done.length % ctx.COLORS.length];
        const rope = mkRope("ok", color);
        const pa = anchor(l),
          pb = anchor(r);
        rope.draw(pa, pb, 0);
        // 팽! 떨리다가 살짝 처진 채로 멈춤
        let tt = 0;
        ctx.loop((dt) => {
          tt += dt;
          const end = tt > 0.8;
          if (tok !== ctx.token) return false;
          rope.draw(end ? anchor(l) : pa, end ? anchor(r) : pb, SAG() * (end ? 1 : 1 - Math.exp(-tt * 5) * Math.cos(tt * 34) * 1.3));
          return !end;
        });
        [l, r].forEach((x) => x.style.setProperty("--pc", color));
        done.push([k, color, rope]);
        l.classList.add("done");
        r.classList.add("done");
        U.replay(l, "jump");
        U.replay(r, "jump");
        A.sfx("snap");
        A.note(A.SCALE[4 + done.length], { inst: "bell", dur: 0.5, vol: 0.22 });
        // 설명 문장에 자연 음성이 없으면 조각 문장으로 (기기 목소리보다 자연 음성 우선)
        const full = pairs[k][2] + "!";
        talk = KP.voice.say(pairs[k][3] && !(KP.voice._natUrls && KP.voice._natUrls(full)) ? pairs[k][3] : full);
        spark(anchor(l), anchor(r));
        if (done.length === n) finish();
        else hint();
        return true;
      }
      // 틀림: 선을 잠깐 보여 주고 사라짐
      const bad = mkRope("bad", "#c9b9ae");
      bad.draw(anchor(l), anchor(r), SAG() * 1.6);
      ctx.after(60, () => bad.g.classList.add("off"));
      ctx.after(850, () => bad.g.remove());
      ctx.miss(b, "음, 짝이 아니에요. 다른 그림을 찾아볼까?");
      // 같은 그림을 두 번 틀리면 그 짝을 알려 줌
      const mk = l.dataset.k;
      missBy[mk] = (missBy[mk] || 0) + 1;
      if (missBy[mk] >= 2) R.find((x) => x.dataset.k === mk).classList.add("here");
      return false;
    };
    // 맞춘 선 위로 반짝이 ✨
    const spark = (a, b) => {
      for (let i = 0; i < 4; i++) {
        const t = (i + 1) / 5;
        const sp = U.el("div", "cnSpark", KP.E("⭐", cls));
        sp.style.left = a.x + (b.x - a.x) * t + "px";
        sp.style.top = a.y + (b.y - a.y) * t + "px";
        sp.style.setProperty("--dx", U.randf(-30, 30) + "px");
        sp.style.setProperty("--dy", U.randf(-50, -20) + "px");
        sp.style.animationDelay = i * 70 + "ms";
        ctx.board.appendChild(sp);
        ctx.after(1100 + i * 70, () => sp.remove());
      }
      A.sfx("sparkle");
    };
    const clearSel = () => {
      if (selected) selected.classList.remove("sel");
      selected = null;
    };
    // 폴짝·집는 순간 멈춤·연타 막기는 공용 KP.poke(js/games/_shared/poke.js)
    // 빈 곳을 콕 눌러도 반응: 아직 안 이은 그림들이 폴짝 (누를 것을 알려 줌) — 누름 처리(onDown) 안에서 부름
    const poke = KP.poke(ctx, ctx.board, {
      listen: false,
      step: 50,
      hop: () => [...ctx.board.querySelectorAll(".cnItem:not(.done):not(.sel)")],
      ok: (c) => !c.classList.contains("done"),
    });
    const onDown = (e) => {
      if (busy || pid !== null || tok !== ctx.token) return;
      const el = e.target.closest(".cnItem");
      if (!el) {
        poke(e);
        return;
      }
      if (el.classList.contains("done")) return;
      e.preventDefault();
      A.unlock();
      // 톡톡 모드: 이미 고른 그림이 반대쪽에 있으면 바로 잇기
      if (selected && selected.dataset.side !== el.dataset.side) {
        const s = selected;
        clearSel();
        connect(s, el);
        return;
      }
      clearSel();
      pid = e.pointerId;
      try {
        ctx.board.setPointerCapture(pid);
      } catch (_) {}
      from = el;
      moved = false;
      from.classList.add("sel");
      A.sfx("pick");
      sayName(el);
      live = mkRope("live", ctx.COLORS[done.length % ctx.COLORS.length], true);
      const a = anchor(from);
      live.draw(a, a, 0);
    };
    const onMove = (e) => {
      if (e.pointerId !== pid || !from) return;
      e.preventDefault();
      const br = ctx.svg.getBoundingClientRect();
      const a = anchor(from);
      const p = { x: e.clientX - br.left, y: e.clientY - br.top };
      if (U.dist(a.x, a.y, p.x, p.y) > 30) moved = true;
      const t = pick(e.clientX, e.clientY, other(from.dataset.side));
      all.forEach((x) => x.classList.toggle("near", x === t));
      live.draw(a, p, Math.max(0, SAG() * 1.6 - Math.abs(p.x - a.x) * 0.04));
      if (Math.random() < 0.12) A.sfx("rub");
    };
    const onUp = (e) => {
      if (e.pointerId !== pid) return;
      pid = null;
      all.forEach((x) => x.classList.remove("near"));
      if (live) live.g.remove();
      live = null;
      const f = from;
      from = null;
      if (!f) return;
      f.classList.remove("sel");
      const t = pick(e.clientX, e.clientY, other(f.dataset.side));
      if (t) connect(f, t);
      else if (moved) KP.voice.say("그림에서 짝까지 손가락으로 쭉 선을 그어요!");
      else {
        // 그냥 톡 눌렀으면 골라 둔 상태로
        selected = f;
        f.classList.add("sel");
        KP.voice.say("이제 짝을 콕 눌러요!", { queue: true });
      }
    };
    ctx.board.onpointerdown = onDown;
    ctx.board.onpointermove = onMove;
    ctx.board.onpointerup = onUp;
    ctx.board.onpointercancel = onUp;

    const hint = () => {
      const l = L.find((x) => !x.classList.contains("done"));
      // 첫 힌트는 왼쪽 그림만, 두 번째부터는 손가락이 그 짝까지 쭉 움직여 보여 줌(정답을 보여 준 판은 열쇠 별 없음)
      ctx.hint(() => l, "그림에서 짝까지 손가락으로 쭉 선을 그어요!", {
        dest: () => {
          ctx._hinted = true;
          return R.find((x) => x.dataset.k === l.dataset.k);
        },
      });
    };
    hint();
    /** 왼쪽 친구들이 끈을 타고 짝에게 주르륵 → 콩. 콕 누르면 건너뜀 */
    const ride = () =>
      new Promise((res) => {
        const ses = ctx._session,
          gone = [];
        const end = () => {
          ctx.board.removeEventListener("pointerdown", end);
          if (ses !== ctx._session || !ctx._active) return;
          gone.forEach((g) => g.remove());
          L.forEach((x) => (x.querySelector(".cnIn").style.opacity = ""));
          res();
        };
        const step = 260,
          ms = 720;
        done.forEach(([k, , rope], i) =>
          ctx.after(i * step, () => {
            if (tok !== ctx.token || gone.over) return;
            const l = L[k],
              r = R.find((x) => +x.dataset.k === k),
              inn = l.querySelector(".cnIn"),
              S = l.offsetWidth * 0.62;
            const g = U.el("div", "cnGo", this.pic(pairs[k][0], cls));
            g.style.fontSize = S + "px";
            ctx.board.appendChild(g);
            gone.push(g);
            inn.style.opacity = "0";
            const len = rope.body.getTotalLength ? rope.body.getTotalLength() : 0;
            const pts = [...Array(13)].map((_, q) => (len ? rope.body.getPointAtLength((len * q) / 12) : anchor(q < 6 ? l : r)));
            const at = (p, rot, sx, sy) => "translate(" + (p.x - S / 2).toFixed(1) + "px," + (p.y - S * 0.86).toFixed(1) + "px) rotate(" + rot + "deg) scale(" + sx + "," + sy + ")";
            if (g.animate) g.animate(pts.map((p, q) => ({ transform: at(p, q === 12 ? 0 : 10 + (q % 2 ? 6 : -6), q === 12 ? 1.2 : 1, q === 12 ? 0.8 : 1) })), { duration: ms, easing: "cubic-bezier(.45,.05,.75,.75)", fill: "forwards" });
            A.sfx("slide");
            ctx.after(ms, () => {
              if (gone.over) return;
              U.replay(r, "jump");
              A.sfx("boing");
              A.note(A.SCALE[Math.min(A.SCALE.length - 1, i * 2)], { inst: "marimba", dur: 0.3, vol: 0.25 });
            });
          })
        );
        ctx.after(350, () => ctx.board.addEventListener("pointerdown", () => ((gone.over = true), end()), { once: true }));
        ctx.after((done.length - 1) * step + ms + 420, () => gone.over || end());
      });
    const finish = async () => {
      busy = true;
      ctx.hint(null);
      await Promise.all([ctx.wait(1200), Promise.race([talk, ctx.wait(5000)])]);
      if (tok !== ctx.token) return;
      ctx.score.add();
      ctx.round++;
      if (ctx.round === 1 || ctx.round % 3 === 0) {
        await ride();
        if (tok !== ctx.token || !ctx._active) return;
      } else all.forEach((x, i) => ctx.after(i * 60, () => U.replay(x, "jump")));
      const big = ctx.round % 4 === 0;
      const ok = await ctx.win({ big, msg: big ? "{부름} 짝꿍 박사!" : ["모두 짝을 찾았어요!", "참 잘했어요!", "멋져요!"][((ctx.prN = (ctx.prN || 0) + 1) - 1) % 3] });
      if (ok && tok === ctx.token) this.next(ctx);
    };
  },
});

;

/* ==== js/games/bigkid/dotdot.js ==== */
/* 점 잇기 — 숫자 점을 1부터 차례로 이어서 그림 완성!
   1단계: 점 5~6개(별·집·물고기·보석·배·아이스크림·텐트·나뭇잎), 다음에 누를 점이 살짝 커지고 반짝
   2단계: 점 8개(하트·로켓·왕관·반짝별·레몬·우산·사과·달)
   3단계: 점 12개(나비·열대어·로켓·하트·나무·고양이·자동차·집·토끼·고래·비행기·컵·오리·당근 — 뒤 6개는 2026-12-24)
   - 점을 차례로 콕콕 눌러도 되고, 손가락으로 쭉 그어도 이어짐
   - 다 이으면 색이 채워지고 진짜 그림으로 변신하며 이름을 말해요 */
"use strict";
KP.game({
  id: "dotdot",
  art: "clay", // 완성 그림만 점토로(점·번호·선은 캔버스에 그대로) — 점토 그림이 없는 모양은 예전 그림
  icon: "📍",
  name: "점 잇기",
  cat: "bigkid",
  levels: 3,
  score: "⭐",
  setup(ctx) {
    const U = KP.u,
      A = KP.audio;
    // 점토 책상: 종이(점·번호·선은 그대로)를 책상에 올려놓고 옆 띠에서 친구가 지켜봄
    ctx.desk = KP.clayDesk(ctx, { who: "cat", strip: true });
    KP.css("dotdot", `
      .ddBoard{background:radial-gradient(circle at 50% 45%,rgba(255,255,255,.92),rgba(255,255,255,0) 72%),linear-gradient(rgba(150,190,230,.2) 2px,transparent 2px) 0 0/34px 34px,linear-gradient(90deg,rgba(150,190,230,.2) 2px,transparent 2px) 0 0/34px 34px,#f6fbff}
      .board .ddSpot{position:absolute;width:64px;height:64px;margin:-32px 0 0 -32px;border-radius:50%;pointer-events:none;left:0;top:0}
    `);
    const board = U.el("div", "board ddBoard");
    const cv = U.el("canvas");
    const spot = U.el("div", "ddSpot");
    board.append(cv, spot);
    ctx.body.appendChild(board);
    const cx = cv.getContext("2d");

    const poly = (n, r1, r2, rot = -90, c = [50, 52]) =>
      Array.from({ length: n }, (_, k) => {
        const r = k % 2 ? r2 : r1,
          a = ((rot + (k * 360) / n) * Math.PI) / 180;
        return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r];
      });
    // 오각별(한 붓 그리기 별): 오각형 꼭짓점을 두 칸씩 건너 잇기
    const pent = poly(5, 46, 46, -90, [50, 54]);
    const star5 = [0, 2, 4, 1, 3].map((k) => pent[k]);
    function heart(n) {
      const dense = [];
      for (let k = 0; k <= 400; k++) {
        const t = (k / 400) * Math.PI * 2;
        dense.push([16 * Math.pow(Math.sin(t), 3), -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]);
      }
      let L = 0;
      const acc = [0];
      for (let k = 1; k < dense.length; k++) acc.push((L += Math.hypot(dense[k][0] - dense[k - 1][0], dense[k][1] - dense[k - 1][1])));
      const out = [];
      for (let i = 0; i < n; i++) {
        const want = (L * i) / n;
        let k = acc.findIndex((v) => v >= want);
        out.push([50 + dense[k][0] * 2.7, 46 + dense[k][1] * 2.7]);
      }
      return out;
    }
    ctx.SHAPES = [
      [
        { name: "별", em: "⭐", color: "#ffd23f", pts: star5 },
        { name: "집", em: "🏠", color: "#ff8a65", pts: [[50, 8], [92, 46], [92, 92], [8, 92], [8, 46]] },
        { name: "물고기", em: "🐟", color: "#4fc3f7", pts: [[6, 50], [40, 20], [94, 78], [94, 22], [40, 80]] },
        { name: "보석", em: "💎", color: "#7fdbff", pts: [[28, 16], [72, 16], [94, 40], [50, 94], [6, 40]] },
        { name: "배", em: "⛵", color: "#4dabf7", pts: [[54, 4], [90, 64], [78, 92], [22, 92], [8, 64]] },
        { name: "아이스크림", em: "🍦", color: "#ffb3c7", pts: [[50, 96], [18, 42], [30, 12], [70, 12], [82, 42]] },
        { name: "텐트", em: "⛺", color: "#ff922b", pts: [[50, 6], [94, 90], [62, 90], [50, 62], [38, 90], [6, 90]] },
        { name: "나뭇잎", em: "🍃", color: "#69db7c", pts: [[50, 4], [84, 36], [74, 80], [50, 96], [26, 80], [16, 36]] },
      ],
      [
        { name: "하트", em: "❤️", color: "#ff5d8f", pts: [[50, 28], [68, 10], [90, 16], [94, 40], [50, 92], [6, 40], [10, 16], [32, 10]] },
        { name: "로켓", em: "🚀", color: "#ff7452", pts: [[50, 4], [68, 28], [68, 62], [86, 90], [50, 78], [14, 90], [32, 62], [32, 28]] },
        { name: "왕관", em: "👑", color: "#ffc531", pts: [[8, 84], [8, 26], [30, 54], [50, 14], [70, 54], [92, 26], [92, 84], [50, 84]] },
        { name: "반짝별", em: "✨", color: "#ffe066", pts: poly(8, 47, 15, -90, [50, 50]) },
        { name: "레몬", em: "🍋", color: "#ffd43b", pts: [[6, 50], [22, 26], [50, 16], [78, 26], [94, 50], [78, 74], [50, 84], [22, 74]] },
        { name: "우산", em: "☂️", color: "#9775fa", pts: [[50, 4], [86, 18], [98, 48], [56, 48], [50, 94], [44, 48], [2, 48], [14, 18]] },
        { name: "사과", em: "🍎", color: "#ff6b6b", pts: [[50, 24], [72, 12], [92, 34], [84, 76], [50, 94], [16, 76], [8, 34], [28, 12]] },
        { name: "달", em: "🌙", color: "#ffd43b", pts: [[62, 4], [28, 14], [10, 50], [28, 86], [62, 96], [42, 76], [36, 50], [42, 24]] },
      ],
      [
        { name: "나비", em: "🦋", color: "#b388ff", pts: [[50, 30], [80, 6], [94, 42], [62, 52], [84, 82], [58, 92], [50, 66], [42, 92], [16, 82], [38, 52], [6, 42], [20, 6]] },
        { name: "열대어", em: "🐠", color: "#ffa94d", pts: [[6, 50], [20, 28], [42, 18], [62, 24], [76, 42], [94, 22], [90, 50], [94, 78], [76, 58], [62, 76], [42, 82], [20, 72]] },
        { name: "로켓", em: "🚀", color: "#ff7452", pts: [[50, 2], [66, 22], [70, 56], [92, 80], [92, 96], [64, 84], [50, 98], [36, 84], [8, 96], [8, 80], [30, 56], [34, 22]] },
        { name: "하트", em: "💖", color: "#ff5d8f", pts: heart(12) },
        { name: "나무", em: "🌲", color: "#43a047", pts: [[50, 2], [76, 34], [62, 34], [88, 68], [58, 68], [58, 96], [50, 96], [42, 96], [42, 68], [12, 68], [38, 34], [24, 34]] },
        { name: "고양이", em: "🐱", color: "#ffa94d", pts: [[20, 4], [36, 26], [50, 24], [64, 26], [80, 4], [86, 36], [94, 60], [80, 86], [50, 96], [20, 86], [6, 60], [14, 36]] },
        { name: "자동차", em: "🚗", color: "#ff6b6b", pts: [[6, 72], [8, 52], [26, 46], [36, 22], [66, 22], [80, 46], [94, 52], [94, 72], [76, 72], [66, 82], [34, 82], [24, 72]] },
        { name: "집", em: "🏡", color: "#ff8a65", pts: [[50, 4], [66, 18], [66, 8], [76, 8], [76, 28], [94, 44], [84, 44], [84, 94], [50, 94], [16, 94], [16, 44], [6, 44]] },
        { name: "토끼", em: "🐰", color: "#ffc9de", pts: [[34, 42], [22, 6], [40, 6], [50, 38], [60, 6], [78, 6], [66, 42], [84, 66], [72, 90], [50, 96], [28, 90], [16, 66]] },
        { name: "고래", em: "🐳", color: "#74c0fc", pts: [[94, 56], [86, 32], [62, 20], [38, 28], [26, 48], [20, 28], [32, 10], [16, 16], [4, 6], [6, 54], [26, 80], [72, 82]] },
        { name: "비행기", em: "✈️", color: "#91a7ff", pts: [[50, 2], [60, 18], [60, 38], [96, 62], [96, 74], [60, 62], [58, 82], [74, 96], [26, 96], [42, 82], [40, 62], [4, 74]] },
        { name: "컵", em: "☕", color: "#e8a87c", pts: [[8, 16], [38, 16], [70, 16], [72, 28], [94, 28], [96, 48], [90, 62], [70, 64], [64, 88], [40, 92], [16, 88], [10, 52]] },
        { name: "오리", em: "🦆", color: "#ffe066", pts: [[24, 38], [4, 34], [22, 24], [36, 8], [54, 18], [54, 42], [74, 50], [96, 36], [90, 68], [70, 90], [34, 90], [18, 66]] },
        { name: "당근", em: "🥕", color: "#ffa94d", pts: [[50, 30], [28, 8], [46, 14], [52, 2], [58, 14], [78, 8], [62, 28], [76, 40], [68, 66], [50, 98], [32, 66], [26, 40]] },
      ],
    ];
    KP.loadE(ctx.SHAPES.flat().map((s) => s.em));
    const COUNT = ["", "하나", "둘", "셋", "넷", "다섯", "여섯", "일곱", "여덟", "아홉", "열", "열하나", "열둘"];

    let W = 0,
      H = 0;
    const st = (ctx.dd = { ready: false });
    function fit() {
      const d = Math.min(devicePixelRatio || 1, 2);
      W = board.clientWidth;
      H = board.clientHeight;
      if (!W || !H) return;
      cv.width = W * d;
      cv.height = H * d;
      cx.setTransform(d, 0, 0, d, 0, 0);
      lastSig = ""; // 크기를 다시 넣으면 그림이 지워지므로 다음 장면은 꼭 다시 그림
      st._half = false;
      if (st.ready) layout();
    }
    ctx.ddFit = fit;
    addEventListener("resize", () => ctx._active && fit());
    function layout() {
      st.dr = U.clamp(Math.min(W, H) * 0.036, 19, 27);
      const m = Math.max(st.dr * 1.5, Math.min(W, H) * 0.05);
      st.S = Math.min(W - 2 * m, H - 2 * m);
      // 길쭉한 화면에서는 남는 방향으로 조금 늘려서 점 사이를 넓게
      st.Sx = Math.min(W - 2 * m, st.S * 1.2);
      st.Sy = Math.min(H - 2 * m, st.S * 1.2);
      st.ox = (W - st.Sx) / 2;
      st.oy = (H - st.Sy) / 2;
      st.hitR = Math.max(st.dr * 1.9, 38);
    }
    const X = (p) => st.ox + (p[0] / 100) * st.Sx,
      Y = (p) => st.oy + (p[1] / 100) * st.Sy;

    // 바뀐 게 없으면 다시 그리지 않음 (가만히 있어도 매 장면 점·숫자를 다시 그려 저가 태블릿이 버벅였음)
    // 움직이는 중(1단계 두근두근·반짝·톡·흔들·완성 장면)에는 계속 그림
    let lastSig = "";
    function draw(now) {
      if (!W || !st.ready) return;
      const t = now / 1000;
      const pts = st.shape.pts,
        N = pts.length;
      const moving = st.done || (st.lv === 1 && st.next < N) || st.flashUntil > now || (st.closeK > 0 && st.closeK < 1) || st.pop.some((v) => v > 0) || st.shake.some((v) => v > 0);
      const sig = moving ? "" : [cv.width, cv.height, W, H, st.ox, st.oy, st.Sx, st.dr, st.shape.em, N, st.next, st.closeK, st.rubber ? st.rubber.x + "," + st.rubber.y : "-", document.fonts ? document.fonts.status : ""].join("|");
      if (sig && sig === lastSig) return;
      lastSig = sig;
      // 1단계에서 다음 점 두근두근만 움직일 때는 한 장 걸러 그림 (느린 움직임이라 30장/초로도 부드러움)
      const onlyPulse = !sig && !st.done && !st.rubber && !(st.flashUntil > now) && !(st.closeK > 0 && st.closeK < 1) && !st.pop.some((v) => v > 0) && !st.shake.some((v) => v > 0);
      if (onlyPulse && (st._half = !st._half)) return;
      cx.clearRect(0, 0, W, H);
      cx.lineCap = "round";
      cx.lineJoin = "round";
      // 완성: 색 채우기 → 그림으로 변신
      let fillA = 0,
        emA = 0;
      if (st.done) {
        const e = (now - st.doneAt) / 1000;
        fillA = U.clamp(e / 0.6, 0, 1);
        emA = U.clamp((e - 0.8) / 0.7, 0, 1);
      }
      if (fillA > 0) {
        cx.beginPath();
        pts.forEach((p, k) => (k ? cx.lineTo(X(p), Y(p)) : cx.moveTo(X(p), Y(p))));
        cx.closePath();
        cx.globalAlpha = fillA * (1 - emA * 0.75);
        cx.fillStyle = st.shape.color;
        cx.fill("nonzero");
        cx.globalAlpha = 1;
      }
      // 이은 선
      const lw = Math.max(6, st.dr * 0.42);
      if (st.next > 1) {
        cx.beginPath();
        cx.moveTo(X(pts[0]), Y(pts[0]));
        for (let k = 1; k < st.next; k++) cx.lineTo(X(pts[k]), Y(pts[k]));
        if (st.closeK > 0) {
          const a = pts[N - 1],
            b = pts[0],
            c = Math.min(1, st.closeK);
          cx.lineTo(X(a) + (X(b) - X(a)) * c, Y(a) + (Y(b) - Y(a)) * c);
        }
        cx.globalAlpha = 1 - emA * 0.8;
        cx.strokeStyle = "#2f3a66";
        cx.lineWidth = lw;
        cx.stroke();
        // 끈처럼 가운데 밝은 줄 (그림만)
        cx.strokeStyle = "rgba(255,255,255,.28)";
        cx.lineWidth = lw * 0.3;
        cx.stroke();
        cx.globalAlpha = 1;
      }
      // 고무줄 선
      if (st.rubber && st.next > 0 && !st.done) {
        const a = pts[st.next - 1];
        cx.beginPath();
        cx.moveTo(X(a), Y(a));
        cx.lineTo(st.rubber.x, st.rubber.y);
        cx.strokeStyle = "rgba(47,58,102,.35)";
        cx.lineWidth = lw * 0.8;
        cx.setLineDash([lw, lw * 1.2]);
        cx.stroke();
        cx.setLineDash([]);
      }
      // 점
      if (emA < 1) {
        cx.globalAlpha = 1 - emA;
        pts.forEach((p, k) => {
          const isNext = k === st.next && !st.done;
          let r = st.dr;
          if (isNext && st.lv === 1) r *= 1.3 + 0.08 * Math.sin(t * 5);
          if (st.pop[k]) {
            st.pop[k] = Math.max(0, st.pop[k] - 0.04);
            r *= 1 + 0.35 * Math.sin(st.pop[k] * Math.PI);
          }
          let dx = 0;
          if (st.shake[k]) {
            st.shake[k] = Math.max(0, st.shake[k] - 0.035);
            dx = Math.sin(st.shake[k] * 30) * 6 * st.shake[k];
          }
          const flash = isNext && st.flashUntil > now;
          if ((isNext && st.lv === 1) || flash) {
            cx.fillStyle = "rgba(255,197,49," + (flash ? 0.55 + 0.3 * Math.sin(t * 10) : 0.35) + ")";
            cx.beginPath();
            cx.arc(X(p) + dx, Y(p), r * (flash ? 1.9 : 1.6), 0, 7);
            cx.fill();
          }
          const done = k < st.next;
          // 점토 알처럼: 아래 그림자 → 알 → 왼쪽 위 반짝 (점 크기 r·누르는 범위 hitR 은 그대로)
          cx.fillStyle = "rgba(60,50,90,.2)";
          cx.beginPath();
          cx.arc(X(p) + dx, Y(p) + r * 0.2, r * 1.04, 0, 7);
          cx.fill();
          cx.fillStyle = done ? st.shape.color : "#fff";
          cx.strokeStyle = done ? "#2f3a66" : isNext ? "#ff7452" : "#6a76a3";
          cx.lineWidth = 4;
          cx.beginPath();
          cx.arc(X(p) + dx, Y(p), r, 0, 7);
          cx.fill();
          cx.stroke();
          cx.strokeStyle = "rgba(255,255,255,.75)";
          cx.lineWidth = Math.max(2.5, r * 0.14);
          cx.beginPath();
          cx.arc(X(p) + dx, Y(p), r * 0.68, Math.PI * 1.08, Math.PI * 1.45);
          cx.stroke();
          cx.fillStyle = done ? "#2f3a66" : isNext ? "#ff7452" : "#2f3a66";
          cx.font = Math.round(r * (k >= 9 ? 0.95 : 1.15)) + "px Jua, sans-serif";
          cx.textAlign = "center";
          cx.textBaseline = "middle";
          cx.fillText(String(k + 1), X(p) + dx, Y(p) + r * 0.08);
        });
        cx.globalAlpha = 1;
      }
      if (emA > 0) {
        const c = st.center;
        const sz = st.S * 0.72 * (0.6 + 0.4 * emA) * (1 + 0.03 * Math.sin(t * 4));
        cx.globalAlpha = emA;
        KP.drawE(cx, st.shape.em, c.x, c.y, sz);
        cx.globalAlpha = 1;
      }
      if (st.next < N && !st.done) {
        spot.style.left = X(pts[st.next]) + "px";
        spot.style.top = Y(pts[st.next]) + "px";
      }
      if (st.closeK > 0 && st.closeK < 1) st.closeK = Math.min(1, st.closeK + 0.06);
    }

    /* ---------- 손가락 ---------- */
    const P = (e) => {
      const r = cv.getBoundingClientRect();
      return { x: ((e.clientX - r.left) * W) / r.width, y: ((e.clientY - r.top) * H) / r.height };
    };
    function nearest(q) {
      let best = -1,
        bd = 1e9;
      st.shape.pts.forEach((p, k) => {
        const d = Math.hypot(X(p) - q.x, Y(p) - q.y);
        if (d < bd) {
          bd = d;
          best = k;
        }
      });
      return { k: best, d: bd };
    }
    const nextHit = (q) => st.next < st.shape.pts.length && Math.hypot(X(st.shape.pts[st.next]) - q.x, Y(st.shape.pts[st.next]) - q.y) <= st.hitR;
    let pid = null,
      lastTalk = 0;
    function connect() {
      const k = st.next;
      st.pop[k] = 1;
      st.next++;
      A.note(A.SCALE[Math.min(A.SCALE.length - 1, k)] || "C6", { inst: "marimba", dur: 0.35, vol: 0.28 });
      KP.voice.say(COUNT[k + 1] || String(k + 1));
      st.flashUntil = 0;
      if (st.next >= st.shape.pts.length) finish();
      else setHint();
    }
    cv.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      A.unlock();
      if (!st.ready || st.done || pid !== null) return;
      const q = P(e);
      pid = e.pointerId;
      try {
        cv.setPointerCapture(pid);
      } catch (_) {}
      if (nextHit(q)) {
        connect();
        st.rubber = q;
        return;
      }
      const n = nearest(q);
      if (n.d <= st.hitR && n.k < st.next) {
        // 이미 이은 점: 거기서 끌어서 이어 가기
        st.rubber = q;
        return;
      }
      if (n.d <= st.hitR) {
        st.shake[n.k] = 1;
        // 차례가 아닌 점: 가벼운 실수(단계엔 안 셈, 1번까지는 열쇠 별 그대로 — 마구 누르기만 별 제외)
        ctx.miss(null, null, { soft: true });
      }
      st.flashUntil = performance.now() + 1800;
      const now = performance.now();
      if (now - lastTalk > 3000) {
        lastTalk = now;
        KP.voice.say(st.next === 0 ? "1번 점부터 시작해요!" : "다음은 " + KP.u.numNative(st.next + 1) + "!");
      }
    });
    cv.addEventListener("pointermove", (e) => {
      if (e.pointerId !== pid || st.done) return;
      e.preventDefault();
      const q = P(e);
      if (st.rubber) {
        st.rubber = q;
        if (nextHit(q)) connect();
      }
    });
    const up = (e) => {
      if (e.pointerId !== pid) return;
      pid = null;
      st.rubber = null;
    };
    cv.addEventListener("pointerup", up);
    cv.addEventListener("pointercancel", up);

    function setHint() {
      ctx.hint(() => spot, st.next === 0 ? "1번 점부터 차례로 이어 봐요!" : KP.u.numNative(st.next + 1) + "! 찾아 봐요!");
    }
    async function finish() {
      st.rubber = null;
      pid = null;
      st.closeK = 0.01;
      ctx.hint(null);
      await ctx.wait(450);
      if (!ctx._active) return;
      st.done = true;
      st.doneAt = performance.now();
      A.sfx("sparkle");
      await ctx.wait(900);
      if (!ctx._active) return;
      const nm = st.shape.name;
      const last = nm.charCodeAt(nm.length - 1);
      const batchim = last >= 0xac00 && last <= 0xd7a3 && (last - 0xac00) % 28 !== 0;
      // "우와! 집이에요!" 통째 자연 음성이 없으면 "우와! 집!" (조각마다 자연 음성)
      const full = "우와! " + nm + (batchim ? "이에요!" : "예요!");
      KP.voice.say(KP.voice._natUrls && !KP.voice._natUrls(full) ? "우와! " + nm + "!" : full);
      ctx.score.add();
      ctx.round++;
      await ctx.wait(1500);
      if (!ctx._active) return;
      const big = ctx.round % 4 === 0;
      const ok = await ctx.win({ big, msg: big ? "{부름} 점 잇기 박사!" : st.shape.em + " " + nm + " 완성!" });
      if (ok) ctx.def.next(ctx);
    }
    ctx.ddBuild = (shape, lv) => {
      st.shape = shape;
      st.lv = lv;
      st.next = 0;
      st.done = false;
      st.closeK = 0;
      st.rubber = null;
      st.flashUntil = 0;
      st.pop = shape.pts.map(() => 0);
      st.shake = shape.pts.map(() => 0);
      const xs = shape.pts.map((p) => p[0]),
        ys = shape.pts.map((p) => p[1]);
      fit();
      st.ready = true;
      layout();
      st.center = { x: X([(Math.min(...xs) + Math.max(...xs)) / 2, 0]), y: Y([0, (Math.min(...ys) + Math.max(...ys)) / 2]) };
      setHint();
    };
    ctx.ddDraw = draw;
  },
  start(ctx) {
    // 정답 직후 바로 나갔다 오면 구석 친구가 '만세' 그림으로 남던 것 되돌리기 (만세를 푸는 타이머가 나갈 때 지워짐)
    try {
      ctx.desk && ctx.desk.crowd.reset();
    } catch (e) {}
    ctx.round = 0;
    ctx.bag = {};
    this.next(ctx);
    ctx.loop((dt, now) => ctx.ddDraw(now));
  },
  next(ctx) {
    const U = KP.u,
      lv = ctx.level;
    if (!ctx.bag[lv] || !ctx.bag[lv].length) {
      ctx.bag[lv] = U.shuffle([...ctx.SHAPES[lv - 1]]);
      // 다시 채운 주머니의 첫 모양이 바로 앞 판과 같으면 뒤로 (같은 모양 연달아 방지)
      if (ctx.bag[lv].length > 1 && ctx.bag[lv][0] === ctx.lastShape) ctx.bag[lv].push(ctx.bag[lv].shift());
    }
    const shape = ctx.bag[lv].shift();
    ctx.lastShape = shape;
    ctx.ddBuild(shape, lv);
    // 화면: "1번부터 8번까지 차례로 이어요…" / 소리: 자연 음성이 있는 "1번 점부터 차례로 이어 봐요! 무슨 그림이 나올까?"
    const full = "하나부터 " + KP.u.numNative(shape.pts.length) + "까지 차례로 이어요. 무슨 그림이 나올까?";
    ctx.say("1번부터 " + shape.pts.length + "번까지 차례로 이어요. 무슨 그림이 나올까?", KP.voice._natUrls && !KP.voice._natUrls(full) ? "1번 점부터 차례로 이어 봐요! 무슨 그림이 나올까?" : full);
  },
});

;

/* ==== js/games/bigkid/dress.js ==== */
/* 날씨 옷 입히기 — 오늘 날씨를 보고 곰돌이에게 알맞은 옷·소품을 끌어다 입히기
   날씨: 더움 ☀️ / 비 🌧️ / 눈 ❄️ / 쌀쌀함 🍂
   1단계: 1개 입히기 (보기 3개 — 틀린 2개는 '확실히 안 맞는 것'만)   2단계: 2개 (보기 4개)   3단계: 3개 (보기 5개)
   말은 자연 음성 조각으로: "모자! 썼어요!", "곰돌이한테 맞는 옷을 끌어다 입혀요!" (화면 문장과 소리 문장을 따로)
   집으면(콕 눌러도) 옷 이름을 말해 줌. 곰돌이가 아니라 장면 어디에 놓아도 입혀 줌(예전엔 몸을 벗어나면 말없이 돌아왔음)
   안 맞는 옷은 "비 오는 날엔 젖어요!" 하고 돌아오고(곰이 땀 뻘뻘·흠뻑·덜덜), 다 입으면 밖에 나가 신나게 논다.
   (2026-12-25) 점토 장면: 사계절 밭 배경 + 점토 곰(자세 6장) + 곰 몸에 맞춘 옷 그림. 옷 그림은 아직 임시(코덱스 d01~d03 를 기다림) — setup 주석 참고 */
"use strict";
KP.game({
  id: "dress",
  icon: "👕",
  name: "날씨 옷 입히기",
  cat: "bigkid",
  levels: 3,
  score: "⭐",
  setup(ctx) {
    const U = KP.u;
    /* ---- 점토 장면 (2026-12-25) ----
       배경: 사계절 밭 4장(assets/play-clay/seasons) — 더움=여름, 비=봄+비 구름, 눈=겨울, 쌀쌀=가을
       곰: assets/dress/bear-<자세>.webp 6장(494×644, 발이 밑변·가로 가운데) — wait hot wet puzzled 는 몸이 같아 옷이 그대로 맞고,
           cold(손 모음)·happy(만세)는 팔이 달라 소매 옷·장갑·목도리를 안 입었을 때만 씀
       옷: assets/dress/<이름>.webp — 지금은 코드로 빚은 임시 그림(tools/out/newgames4/b2-fable-make/bake.js).
           코덱스 그림(d01~d03)이 오면 같은 이름으로 바꿔 넣고, 아래 ITEMS 의 자리(곰 그림 494×644 안의 x,y,w,h)만 맞추면 됨.
           plate-<이름>.webp 는 접시 위에서만 쓰는 그림(자리 맞춤 없음, PLATE 목록) */
    KP.css("dress", `
      .drWrap{flex:1;min-height:0;display:flex;padding:0 12px 10px}
      /* 방(room) 하나에 장면이 가득, 옷 선반은 그 위에 얹음(가로: 오른쪽, 세로: 아래). 다 입으면(.out) 선반이 빠지고 장면이 화면 가득 넓어짐
         --it 접시, --tw/--th 선반 폭/높이, --ox/--oy 곰을 선반 없는 쪽으로 비키는 양, --base 곰 발 높이 */
      .drRoom{flex:1;min-width:0;min-height:0;position:relative;container-type:size}
      .drRoom>*{--tw:28cqw;--th:0px;--rows:3;--it:min(calc((100cqh - 44px)/var(--rows)),calc((var(--tw) - 34px)/2));--ox:calc(var(--tw)/-2);--oy:0px;--base:5cqh;--bmax:min(76cqh,100cqw)}
      .drRoom.n3>*,.drRoom.n4>*{--rows:2}
      .drRoom.umb>*{--bmax:min(67cqh,100cqw)}
      .drScene{position:absolute;inset:0;border-radius:28px;overflow:hidden;box-shadow:var(--shadow);background:#b9d9a0}
      .drBg{position:absolute;left:0;top:0;width:calc(100cqw - var(--tw));height:100cqh;background:50% 100%/cover no-repeat;transform-origin:50% 90%;transition:transform .6s ease-in-out}
      .drScene.hot .drBg{background-image:url(assets/play-clay/seasons/summer.jpg)}
      .drScene.rain .drBg{background-image:url(assets/play-clay/seasons/spring.jpg)}
      .drScene.snow .drBg{background-image:url(assets/play-clay/seasons/winter.jpg)}
      .drScene.cool .drBg{background-image:url(assets/play-clay/seasons/autumn.jpg)}
      .drRoom.out .drBg{transform:translateX(calc(var(--tw)/2)) scale(1.4)}
      .drZone{position:absolute;left:0;top:0;width:calc(100cqw - var(--tw));height:100cqh;border-radius:28px;pointer-events:none;z-index:1}
      .drZone.dropHover{outline-offset:-10px}
      .drTint{position:absolute;inset:0;pointer-events:none;background:linear-gradient(rgba(255,255,255,.2),rgba(255,255,255,.06) 60%,rgba(255,255,255,0))}
      .drScene.rain .drTint{background:linear-gradient(rgba(70,92,130,.62),rgba(86,108,140,.34) 70%,rgba(86,108,140,.2))}
      .drSky{position:absolute;left:3cqw;top:3cqh;display:flex;align-items:center;gap:1.2cqw;background:#fff7e3;border-radius:999px;padding:.8cqh 2.6cqw .8cqh 1cqw;box-shadow:0 5px 0 rgba(120,80,40,.22);z-index:6}
      .drSky .e{width:min(11cqh,11cqw);height:min(11cqh,11cqw);display:block}
      .drSky .tx{font-size:min(6cqh,6cqw);color:var(--ink)}
      .drProp{position:absolute;pointer-events:none;display:block}
      .drCloud{top:1cqh;left:24cqw;width:min(30cqh,26cqw,180px);z-index:1;animation:drBob 4s ease-in-out infinite}
      .drCloud+.drCloud{left:49cqw}
      @keyframes drBob{50%{transform:translateY(-5%) rotate(-3deg)}}
      .drFx{position:absolute;inset:0;pointer-events:none;z-index:1}
      .drFx i{position:absolute;top:-12%;display:block}
      .drScene.rain .drFx i{width:3px;height:6cqh;background:linear-gradient(transparent,rgba(255,255,255,.9));border-radius:2px;animation:drFall linear infinite}
      .drScene.snow .drFx i{width:1.8cqh;height:1.8cqh;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#dbe8f6);animation:drSnow linear infinite}
      .drScene.cool .drFx i{width:5.5cqh;height:5.5cqh;background:50% 50%/contain no-repeat;animation:drSnow linear infinite}
      @keyframes drFall{to{transform:translateY(125cqh)}}
      @keyframes drSnow{0%{transform:translate(0,0) rotate(0)}50%{transform:translate(3cqw,62cqh) rotate(180deg)}100%{transform:translate(-2cqw,125cqh) rotate(360deg)}}
      /* 곰돌이: 그림 한 장 + 그 위(아래)에 옷 그림을 곰 그림 좌표대로 */
      .drBear{--bh:var(--bmax);position:absolute;left:50%;bottom:var(--base);height:var(--bh);width:calc(var(--bh)*.767);z-index:3;transform:translate(calc(-50% + var(--ox) + var(--bx,0px)),var(--oy));transition:transform .7s ease-in-out;pointer-events:none}
      .drRoom.out .drBear{--ox:0px;--oy:0px}
      .drShadow{position:absolute;left:14%;right:14%;bottom:-2.2%;height:7%;border-radius:50%;background:rgba(60,35,15,.3)}
      .drBob{position:absolute;inset:0;transform-origin:50% 100%;animation:drBreath 3.6s ease-in-out infinite}
      @keyframes drBreath{50%{transform:scale(1.008,.985)}}
      .drBob.hop{animation:drHop .52s ease-in-out infinite}
      @keyframes drHop{0%,100%{transform:scale(1.05,.94)}45%{transform:translateY(-13%) scale(.97,1.04)}}
      .drBob.shiver{animation:drShiver .09s linear infinite}
      @keyframes drShiver{0%,100%{transform:translateX(-1.4%)}50%{transform:translateX(1.4%)}}
      .drBob.oops{animation:drOops .5s ease-in-out 3}
      @keyframes drOops{50%{transform:rotate(-3deg) scale(1.02,.97)}}
      .drBob.got{animation:drGot .45s cubic-bezier(.3,1.5,.5,1)}
      @keyframes drGot{0%{transform:scale(1.07,.9)}45%{transform:translateY(-7%) scale(.96,1.05)}}
      .drPose{position:absolute;left:0;top:0;width:100%;height:100%;opacity:0;display:block}
      .drPose.on{opacity:1}
      .drUnder,.drOver{position:absolute;inset:0}
      .drWear{position:absolute}
      .drWear.mir{transform:scaleX(-1)}
      .drWear img{display:block;width:100%;height:100%;animation:drPut .38s cubic-bezier(.2,1.6,.4,1)}
      @keyframes drPut{from{transform:scale(1.35);opacity:0}}
      .drFly{position:absolute;pointer-events:none;z-index:5;width:3.4cqh;animation:drFly .8s ease-out forwards}
      @keyframes drFly{from{transform:translate(0,0);opacity:1}to{transform:translate(var(--dx),var(--dy)) rotate(var(--dr,0deg));opacity:0}}
      .drFun{bottom:var(--base);z-index:2;animation:popBig .6s cubic-bezier(.2,1.6,.4,1)}
      .drFun.kick{animation:drKick 1s cubic-bezier(.2,.7,.4,1) forwards}
      @keyframes drKick{to{transform:translate(95cqw,-55cqh) rotate(900deg)}}
      .drFun.wig{animation:drWig .5s ease-in-out infinite}
      @keyframes drWig{50%{transform:rotate(7deg) translateY(-4%)}}
      /* 옷 선반: 나무 쟁반 위 크림색 접시 */
      .drTray{position:absolute;right:0;top:0;bottom:0;width:var(--tw);z-index:2;display:flex;gap:8px;justify-content:center;align-content:center;align-items:center;flex-wrap:wrap;border-radius:24px;padding:10px 6px 16px;transition:transform .45s ease-in;
        background:linear-gradient(#d99a5e,#c77f4a 60%,#b86f3d);box-shadow:inset 0 3px 0 rgba(255,225,180,.55),inset 0 -6px 0 #8a5229,-6px 0 10px rgba(60,30,10,.28)}
      .drRoom.out .drTray{transform:translateX(112%);pointer-events:none}
      .drItem{position:relative;width:var(--it);height:var(--it);border-radius:50%;background:radial-gradient(circle at 38% 30%,#fffdf4,#fff1d2 62%,#f0d9ae);box-shadow:0 5px 0 #d7b783,0 8px 6px rgba(70,35,10,.28);display:flex;align-items:center;justify-content:center}
      .drItem img{width:80%;height:80%;object-fit:contain;display:block;pointer-events:none}
      .drItem:active{transform:scale(.93)}
      .drItem.used{visibility:hidden} /* 자리는 남김: 남은 옷이 손 밑에서 옮겨 다니지 않게 */
      .drItem.off{opacity:.4;pointer-events:none;filter:grayscale(.6)}
      /* 세로 화면: 선반이 아래. 3·4벌은 두 줄로 크게, 5벌은 3+2 */
      @media (orientation:portrait){
        .drWrap{padding:0 6px 8px}
        .drRoom>*,.drRoom.n3>*,.drRoom.n4>*{--tw:0px;--cols:3;--it:min(calc((100cqw - 32px)/var(--cols)),17cqh);--th:calc(var(--it)*2 + 34px);--ox:0px;--base:10cqh;--oy:calc(var(--base) - var(--th) - 2cqh);--bmax:min(112cqw,calc(90cqh - var(--th)))}
        .drRoom.n3>*,.drRoom.n4>*{--cols:2}
        .drRoom.umb>*{--bmax:min(100cqw,calc((95cqh - var(--th))*.775))}
        .drTray{left:0;top:auto;width:auto;height:var(--th);padding:8px 6px 16px;gap:8px;box-shadow:inset 0 3px 0 rgba(255,225,180,.55),inset 0 -6px 0 #8a5229,0 -5px 10px rgba(60,30,10,.22)}
        .drRoom.n3 .drTray,.drRoom.n4 .drTray{padding-left:calc(50cqw - var(--it) - 8px);padding-right:calc(50cqw - var(--it) - 8px)}
        .drRoom.out .drTray{transform:translateY(112%)}
        .drBg{height:calc(100cqh - var(--th) + 24px);transform-origin:50% 100%}
        .drRoom.out .drBg{transform:translateY(calc(var(--th) - 24px)) scale(1.7)}
        .drZone{height:calc(100cqh - var(--th))}
        .drSky{top:1cqh;left:2cqw;padding:3px 14px 3px 5px;gap:4px}
        .drSky .e{width:min(6cqh,10cqw);height:min(6cqh,10cqw)}
        .drSky .tx{font-size:min(4cqh,5.4cqw)}
        .drCloud{left:52cqw}.drCloud+.drCloud{left:74cqw}
      }
      @media (prefers-reduced-motion:reduce){.drBob,.drCloud{animation:none}.drBg,.drBear,.drTray{transition:none}.drFx{display:none}}
    `);
    ctx.WEATHER = {
      hot: { em: "☀️", tx: "더워요", say: "오늘은 해님이 쨍쨍, 아주 더워요!", wrong: "더운 날엔 땀이 뻘뻘 나요! 시원한 걸 골라 볼까?", fun: "공놀이하자! 공을 골대에 뻥!", fx: 0, oops: "hot" },
      rain: { em: "🌧️", tx: "비가 와요", say: "오늘은 주룩주룩 비가 와요!", wrong: "비 오는 날엔 다 젖어요! 다른 걸 골라 볼까?", fun: "물웅덩이에서 첨벙첨벙!", fx: 22, oops: "wet" },
      snow: { em: "❄️", tx: "눈이 와요", say: "오늘은 하얀 눈이 펑펑 와요. 추워요!", wrong: "눈 오는 날엔 추워서 덜덜 떨려요! 따뜻한 걸 골라 볼까?", fun: "눈사람 만들자!", fx: 18, oops: "cold" },
      cool: { em: "🍂", tx: "쌀쌀해요", say: "오늘은 바람이 쌀쌀해요!", wrong: "쌀쌀한 날엔 감기 걸려요! 따뜻한 걸 골라 볼까?", fun: "낙엽 밟기, 바스락바스락!", fx: 8, oops: "cold" },
    };
    const DIR = "assets/dress/";
    ctx.src = (f) => DIR + f + ".webp";
    // 접시 위에서는 따로 그린 그림을 씀: 입은 모습 그대로 놓으면 샌들은 핫도그, 긴바지는 반바지처럼 보여 만 3세가 못 고름(2026-12-25 검사)
    const PLATE = ["sandal", "furboot", "rainboot", "pants", "shorts", "raincoat", "padding", "jumper", "cap", "umbrella"];
    ctx.plate = (f) => ctx.src((PLATE.includes(f) ? "plate-" : "") + f);
    // [그림 파일, 이름, 자리, 맞는 날씨, 곰 그림(494×644) 안의 자리 x,y,w,h] — 신발·장갑은 왼쪽 한 짝(오른쪽은 뒤집어 씀), 우산은 곰 뒤에
    ctx.ITEMS = [
      ["cap", "모자", "hat", ["hot"], [108, 8, 278, 159]],
      ["sunglasses", "선글라스", "eyes", ["hot"], [113, 155, 271, 114]],
      ["tshirt", "반팔 티셔츠", "body", ["hot"], [61, 329, 372, 186]],
      ["shorts", "반바지", "legs", ["hot"], [113, 471, 268, 113]],
      ["sandal", "샌들", "feet", ["hot"], [107, 583, 145, 64]],
      ["umbrella", "우산", "umb", ["rain"], [102, -185, 442, 659]],
      ["rainboot", "장화", "feet", ["rain"], [108, 523, 146, 127]],
      ["raincoat", "노란 우비", "body", ["rain"], [31, 303, 432, 259]],
      ["scarf", "목도리", "neck", ["snow", "cool"], [135, 315, 224, 156]],
      ["mitten", "장갑", "hands", ["snow", "cool"], [7, 387, 135, 137]], // 쌀쌀한 날도 장갑 → 3단계 쌀쌀 판이 4가지 조합 (말: "장갑! 꼈어요!" 자연 음성)
      ["padding", "두꺼운 패딩", "body", ["snow"], [25, 314, 444, 240]],
      ["furboot", "털부츠", "feet", ["snow"], [106, 521, 162, 129]],
      ["jumper", "점퍼", "body", ["cool"], [37, 331, 420, 206]],
      ["pants", "긴바지", "legs", ["cool", "snow", "rain"], [113, 471, 268, 143]], // 비 오는 날도 긴바지(3단계 비 판이 늘 같은 3개였음)
    ];
    ctx.byName = {};
    ctx.ITEMS.forEach((it) => (ctx.byName[it[1]] = it));
    ctx.LAYER = { umb: 0, legs: 2, feet: 3, body: 4, neck: 5, hands: 6, eyes: 7, hat: 8 }; // 겹치는 차례(작을수록 아래, 0 은 곰 뒤)
    ctx.ARMS = ["body", "hands", "neck"]; // 이 자리에 입은 게 있으면 팔이 다른 자세(cold·happy)를 못 씀
    // 날씨별 틀린 보기 (확실히 안 맞는 것만)
    ctx.WRONG = {
      hot: [["목도리"], ["장갑"], ["두꺼운 패딩"], ["털부츠"]],
      rain: [["선글라스", "비 오는 날엔 해님이 없어요!"], ["샌들", "샌들을 신으면 발이 다 젖어요!"], ["모자", "모자는 비에 젖어요! 우산이 필요해요."]],
      snow: [["반바지"], ["샌들"], ["반팔 티셔츠"], ["선글라스", "선글라스는 해님 쨍쨍한 날에 써요!"]],
      cool: [["반바지"], ["샌들"], ["우산", "오늘은 비가 안 와요!"], ["선글라스", "선글라스는 해님 쨍쨍한 날에 써요!"]],
    };
    // 곰 자세 6장은 한 번만 만들어 두고 판마다 다시 붙임(자세를 바꿀 때 깜빡이지 않게 미리 풀어 둠)
    ctx.POSES = {};
    ["wait", "hot", "wet", "cold", "puzzled", "happy"].forEach((k) => {
      const im = U.el("img", "drPose");
      im.alt = "";
      im.draggable = false;
      im.src = ctx.src("bear-" + k);
      if (im.decode) im.decode().catch(() => {});
      ctx.POSES[k] = im;
    });
    ctx.ITEMS.forEach((it) => {
      new Set([ctx.src(it[0]), ctx.plate(it[0])]).forEach((u) => {
        const im = new Image();
        im.src = u;
        if (im.decode) im.decode().catch(() => {});
      });
    });
    ctx.wrap = U.el("div", "drWrap");
    ctx.scene = U.el("div", "drScene");
    ctx.tray = U.el("div", "drTray");
    ctx.room = U.el("div", "drRoom");
    ctx.zone = U.el("div", "drZone"); // 옷을 놓는 곳: 선반을 뺀 장면 전체
    ctx.room.append(ctx.scene, ctx.zone, ctx.tray);
    ctx.wrap.appendChild(ctx.room);
    ctx.body.appendChild(ctx.wrap);
    ctx.round = 0;
    ctx.token = 0;
    // 곰을 콕 누르면 말랑 찌그러지며 웃음(기다리는 동안 눌러 볼 거리)
    ctx.scene.addEventListener("pointerdown", (e) => ctx.poke && ctx.poke(e));
    // 곰·옷이 아닌 빈 곳을 콕 눌러도 반응: 선반의 옷들이 폴짝 (끌 것을 알려 줌)
    // 폴짝·집는 순간 멈춤·연타 막기는 공용 KP.poke(js/games/_shared/poke.js)
    KP.poke(ctx, ctx.room, {
      skip: ".drItem",
      grab: ".drItem",
      step: 70,
      off: (e) => {
        const br = ctx.room.querySelector(".drBear"),
          r = br && br.getBoundingClientRect();
        return !!(r && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom); // 곰은 poke 가 받음
      },
      hop: () => [...ctx.tray.querySelectorAll(".drItem:not(.used)")],
      ok: (p) => !p.classList.contains("used"),
    });
  },
  start(ctx) {
    ctx.round = 0;
    ctx.lastW = null;
    this.next(ctx);
  },
  next(ctx) {
    const U = KP.u,
      A = KP.audio;
    const lv = ctx.level;
    const tok = ++ctx.token;
    const wk = U.pick(Object.keys(ctx.WEATHER).filter((k) => k !== ctx.lastW));
    ctx.lastW = wk;
    const W = ctx.WEATHER[wk];
    const need = lv;
    const nWrong = 2; // 1단계도 보기 3개(찍어서 반반 맞히기 방지) — 틀린 보기는 WRONG(확실히 안 맞는 것)에서만
    const img = (src, cls) => {
      const im = U.el("img", cls || "");
      im.alt = "";
      im.draggable = false;
      im.src = src;
      return im;
    };

    // 장면: 배경 → 하늘 소품 → 날씨 알갱이 → 곰(뒤 옷 · 곰 · 앞 옷) → 날씨 이름표
    const sc = ctx.scene;
    sc.className = "drScene " + wk;
    sc.innerHTML = "";
    sc.append(U.el("div", "drBg"), U.el("div", "drTint"));
    // 더운 날의 해님은 여름 배경 그림에 이미 있음(점토 해를 또 놓으면 해가 둘)
    if (wk === "rain")
      [0, -1.6].forEach((d) => {
        const c = img("assets/clay/cloud-with-rain.webp", "drProp drCloud");
        c.style.animationDelay = d + "s";
        sc.appendChild(c);
      });
    sc.appendChild(U.el("div", "drSky", KP.E(W.em, "flat") + '<span class="tx">' + W.tx + "</span>"));
    const fx = U.el("div", "drFx");
    for (let i = 0; i < W.fx; i++) {
      const p = U.el("i");
      if (wk === "cool") p.style.backgroundImage = "url(" + ctx.src(i % 2 ? "leaf-red" : "leaf-gold") + ")";
      p.style.left = U.randf(0, 100) + "%";
      p.style.animationDuration = (wk === "rain" ? U.randf(0.6, 1.1) : U.randf(4, 8)) + "s";
      p.style.animationDelay = -U.randf(0, 8) + "s";
      fx.appendChild(p);
    }
    sc.appendChild(fx);
    const bear = U.el("div", "drBear"),
      bob = U.el("div", "drBob"),
      under = U.el("div", "drUnder"),
      over = U.el("div", "drOver");
    bob.appendChild(under);
    Object.values(ctx.POSES).forEach((im) => bob.appendChild(im));
    bob.appendChild(over);
    bear.append(U.el("div", "drShadow"), bob);
    sc.appendChild(bear);
    const pose = (k) => Object.keys(ctx.POSES).forEach((n) => ctx.POSES[n].classList.toggle("on", n === k));
    pose("wait");
    const worn = []; // 입은 자리
    const armsFree = () => !worn.some((s) => ctx.ARMS.includes(s));

    // 보기
    // 맞는 옷: 같은 자리(발·몸 등)는 하나만 — 장화+운동화처럼 겹치지 않게
    const good = [];
    U.shuffle(ctx.ITEMS.filter((it) => it[3].includes(wk))).forEach((it) => good.length < need && !good.some((g) => g[2] === it[2]) && good.push(it));
    const bad = U.sample(ctx.WRONG[wk], nWrong).map(([n, msg]) => ({ f: ctx.byName[n][0], n, msg, ok: false }));
    const list = U.shuffle([...good.map(([f, n, slot, , box]) => ({ f, n, slot, box, ok: true })), ...bad]);
    ctx.tray.innerHTML = "";
    ctx.room.className = "drRoom n" + list.length + (good.some((g) => g[2] === "umb") ? " umb" : "");
    let left = need,
      done = false,
      reactT = 0,
      talk = null; // 방금 한 말(마지막 옷 말이 다음 말에 잘리지 않게)
    // 화면: "알맞은 옷 두 가지를 입혀 줘요!" / 소리: 자연 음성이 있는 조각들로
    ctx.say(
      W.say + " 곰돌이한테 " + (need === 1 ? "알맞은 옷을 하나" : "알맞은 옷 " + U.cntWord(need) + " 가지를") + " 입혀 줘요!",
      W.say + " 곰돌이한테 맞는 옷을 끌어다 입혀요!" + (need === 2 ? " 두 개!" : need === 3 ? " 세 가지가 필요해요!" : "")
    );
    /** 곰 몸에서 알갱이(땀·물방울)가 튐 */
    const spray = (n, up) => {
      for (let i = 0; i < n; i++) {
        const d = img(ctx.src("drop"), "drFly");
        d.style.left = 50 + U.randf(-22, 22) + "%";
        d.style.bottom = (up ? 66 : 8) + U.randf(-5, 10) + "%";
        d.style.setProperty("--dx", U.randf(-16, 16) + "cqw");
        d.style.setProperty("--dy", (up ? U.randf(-18, -6) : U.randf(-26, -10)) + "cqh");
        d.style.animationDelay = i * 60 + "ms";
        bear.appendChild(d);
        ctx.after(900 + i * 60, () => d.remove());
      }
    };
    /** 안 맞는 옷을 가져오면 곰이 몸으로 보여 줌: 더우면 땀 뻘뻘, 비 오면 흠뻑, 추우면 덜덜 */
    const react = () => {
      if (done) return;
      const k = W.oops === "cold" && !armsFree() ? "puzzled" : W.oops;
      pose(k);
      bob.classList.remove("got", "shiver", "oops");
      void bob.offsetWidth;
      bob.classList.add(W.oops === "cold" ? "shiver" : "oops");
      if (W.oops !== "cold") spray(5, true);
      ctx.cancel(reactT);
      reactT = ctx.after(1700, () => {
        if (done || tok !== ctx.token) return;
        bob.classList.remove("shiver", "oops");
        pose("wait");
      });
    };
    const els = list.map((it, i) => {
      const b = U.el("div", "drItem item");
      b.appendChild(img(ctx.plate(it.f)));
      b.style.animation = "itemIn .4s backwards cubic-bezier(.2,1.4,.4,1)";
      b.style.animationDelay = 200 + i * 80 + "ms";
      ctx.tray.appendChild(b);
      const d = KP.drag(b, {
        targets: () => [ctx.zone],
        pad: 0,
        snap: false,
        onPick: () => {
          A.sfx("pick");
          KP.voice.say(it.n + "!");
        },
        accept: () => it.ok,
        onReject: () => {
          ctx.miss(b, it.msg || W.wrong);
          react();
          ctx.after(550, () => b.classList.add("off")); // 안 맞는 옷은 흐려짐(같은 것 되풀이 방지)
        },
        onDrop: (t) => {
          if (!t) return;
          d.lock();
          b.style.transform = "";
          b.classList.add("used");
          wear(it);
          left--;
          if (left === 0) finish();
          else hint();
        },
      });
      b._it = it;
      return b;
    });
    const wear = (it) => {
      const pair = it.slot === "feet" || it.slot === "hands";
      const [x, y, w, h] = it.box;
      (pair ? [0, 1] : [0]).forEach((mir) => {
        const el = U.el("div", "drWear" + (mir ? " mir" : ""));
        Object.assign(el.style, { left: ((mir ? 492 - x - w : x) / 494) * 100 + "%", top: (y / 644) * 100 + "%", width: (w / 494) * 100 + "%", height: (h / 644) * 100 + "%", zIndex: ctx.LAYER[it.slot] });
        el.appendChild(img(ctx.src(it.f)));
        (ctx.LAYER[it.slot] ? over : under).appendChild(el);
      });
      worn.push(it.slot);
      ctx.cancel(reactT);
      pose("wait");
      bob.classList.remove("shiver", "oops", "got");
      void bob.offsetWidth;
      bob.classList.add("got");
      A.sfx("snap");
      A.sfx("sparkle");
      const verb = it.slot === "umb" ? "썼어요" : it.slot === "feet" ? "신었어요" : it.slot === "hat" || it.slot === "eyes" ? "썼어요" : it.slot === "hands" ? "꼈어요" : it.slot === "neck" ? "둘렀어요" : "입었어요";
      // "우산을 썼어요!" 처럼 통째로 자연 음성이 있으면 그것, 없으면 "모자! 썼어요!" (조각마다 자연 음성)
      const full = U.josa(it.n, "을/를") + " " + verb + "!";
      const more = left > 1 ? " 하나 더!" : "";
      talk = KP.voice.say((KP.voice._natUrls && KP.voice._natUrls(full) ? full : it.n + "! " + verb + "!") + more);
    };
    ctx.poke = (e) => {
      if (tok !== ctx.token) return;
      const r = bear.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
      A.unlock();
      A.sfx("boing");
      if (bob.classList.contains("hop") || bob.classList.contains("shiver")) return;
      bob.classList.remove("got", "oops");
      void bob.offsetWidth;
      bob.classList.add("got");
    };
    const hint = () => {
      const b = els.find((x) => x._it.ok && !x.classList.contains("used"));
      ctx.hint(() => b, W.tx + "! 곰돌이한테 맞는 옷을 끌어다 입혀요!");
    };
    hint();

    /** 밖에서 놀기(긴 장면): 날씨마다 다른 놀이. 끝나면 resolve */
    const play = () => {
      const prop = (src, cls, left, w) => {
        const im = img(src, "drProp drFun " + (cls || ""));
        im.style.left = left;
        im.style.width = w;
        sc.insertBefore(im, bear);
        return im;
      };
      const tall = ctx.room.clientHeight > ctx.room.clientWidth; // 세로 화면은 곰이 화면 폭을 다 써서 조금만 움직임(팔이 잘리지 않게)
      const go = (n) => bear.style.setProperty("--bx", (tall ? n * 0.4 : n) + "cqw");
      bob.classList.remove("got");
      bob.classList.add("hop");
      if (wk === "hot") {
        const ball = prop("assets/clay/soccer-ball.webp", "", "16%", "min(24cqh,17cqw,180px)");
        go(-16);
        ctx.after(950, () => {
          if (tok !== ctx.token) return;
          ball.classList.add("kick");
          A.sfx("boing");
          A.sfx("whoosh");
          go(6);
        });
        ctx.after(2100, () => go(0));
      } else if (wk === "rain") {
        prop(ctx.src("puddle"), "", "calc(50% - min(26cqh,24cqw))", "min(52cqh,48cqw)").style.bottom = "calc(var(--base) - 4cqh)";
        const sp = ctx.every(520, () => {
          if (tok !== ctx.token) return ctx.cancel(sp);
          A.sfx("water");
          spray(6, false);
        });
        ctx.after(3300, () => ctx.cancel(sp));
      } else if (wk === "snow") {
        const man = prop("assets/clay/snowman-without-snow.webp", "", "20%", "min(34cqh,22cqw,190px)");
        A.sfx("pop");
        ctx.after(620, () => man.classList.add("wig"));
        go(9);
        ctx.after(1700, () => go(3));
      } else {
        const leaves = [0, 1, 2, 3, 4, 5, 6].map((i) => {
          const l = prop(ctx.src(i % 2 ? "leaf-red" : "leaf-gold"), "", 22 + i * 3.4 + "%", "min(12cqh,9cqw)");
          l.style.bottom = "calc(var(--base) + " + ((i % 3) * 2.2 - 2) + "cqh)";
          l.style.zIndex = i % 2 ? 4 : 2;
          return l;
        });
        go(-14);
        const burst = () => {
          if (tok !== ctx.token) return;
          A.noise({ dur: 0.18, vol: 0.12, bp: 2400, q: 0.8 });
          leaves.forEach((l, i) => {
            l.style.animation = "none";
            l.style.transition = "transform .7s cubic-bezier(.2,.8,.4,1)";
            l.style.transform = "translate(" + U.randf(-9, 9) + "cqw," + -U.randf(8, 34) + "cqh) rotate(" + U.randf(-200, 200) + "deg)";
            ctx.after(720, () => {
              l.style.transition = "transform .6s ease-in";
              l.style.transform = "translate(" + U.randf(-6, 6) + "cqw,0) rotate(" + U.randf(-60, 60) + "deg)";
            });
          });
        };
        ctx.after(900, burst);
        ctx.after(2300, burst);
      }
      A.melody(
        [["C5", 1], ["E5", 1], ["G5", 1], ["E5", 1], ["C5", 1], ["D5", 1], ["E5", 2]],
        { beat: 0.16, inst: "marimba", vol: 0.22 }
      );
    };

    const finish = async () => {
      ctx.hint(null);
      done = true;
      ctx.cancel(reactT);
      await Promise.all([ctx.wait(1000), Promise.race([talk, ctx.wait(4000)])]);
      if (tok !== ctx.token) return;
      ctx.room.classList.add("out"); // 선반이 빠지고 장면이 넓어짐
      bob.classList.remove("shiver", "oops", "got");
      if (armsFree()) pose("happy"); // 만세는 소매 옷·장갑·목도리가 없을 때만(팔 모양이 달라 옷이 안 맞음)
      // 밖에 나가 노는 긴 장면은 첫 판과 세 판에 한 번만. 평소에는 폴짝 뛰고 바로 축하. 긴 장면도 콕 누르면 건너뜀
      const long = ctx.round % 3 === 0;
      if (long) {
        const out = ctx.say("다 입었다! 밖에 나가서 놀자! " + W.fun);
        play();
        let skip;
        const skipP = new Promise((r) => (skip = r));
        const t0 = performance.now();
        const onDown = () => performance.now() - t0 > 500 && skip();
        sc.addEventListener("pointerdown", onDown);
        await Promise.race([Promise.all([ctx.wait(3400), Promise.race([out, ctx.wait(9000)])]), skipP]);
        sc.removeEventListener("pointerdown", onDown);
      } else {
        bob.classList.add("hop");
        A.sfx("boing");
        await Promise.all([ctx.wait(650), Promise.race([KP.voice.say("다 입었다!"), ctx.wait(2500)])]);
      }
      if (tok !== ctx.token) return;
      ctx.score.add();
      ctx.round++;
      const big = ctx.round % 4 === 0;
      const ok = await ctx.win({ big, msg: big ? "{부름} 옷 입기 박사!" : "날씨에 딱 맞아요!" });
      if (ok && tok === ctx.token) this.next(ctx);
    };
  },
});

;

/* ==== js/games/bigkid/emotion.js ==== */
/* 기분 알아보기 — 상황 그림 + 짧은 이야기를 듣고 친구의 기분(표정) 고르기
   1단계: 기뻐요 / 슬퍼요 문제 (보기 3개: 기뻐요·슬퍼요 + 화나요/놀라요 중 하나 — 찍어서 반은 안 되게)
   2단계: + 화나요 / 놀라요 (3개 중 고르기)
   3단계: + 무서워요 / 부끄러워요 (4개 중 고르기). 헷갈리기 쉬운 장면(lv:3)은 3단계에만
   맞히면 친구 얼굴에 표정이 생기고, "슬플 땐 꼭 안아줘요" 같은 따뜻한 한마디(말이 끝나면 바로 다음).
   장면을 누르면 이야기를 다시 읽어 줌(🔊 표시). 1단계는 상황 그림(💧 같은 작은 단서)을 더 크게.
   맞힌 뒤 나오는 돌봄 그림(🙌 🫂 💨 …)은 '따라 해 봐요' 단추 — 누르면 박수·토닥·후~ 같은 소리와 하트(누르지 않아도 다음으로 넘어감)
   2단계 화난 장면 2개 추가(과자·새치기) — 이야기 문장은 녹음 대기(tools/out/new-voice/emotion.txt), 그전엔 기기 목소리
   3차 보강: 동화책 그림 장면(BOOK_SCENES, 말도 책에 녹음된 문장 그대로) — 얼굴이 보이는 큰 그림이라 이모지 장면보다 알아보기 쉬움. 둘을 번갈아 냄
   틀리면 배우기: ① 고른 얼굴 이름을 말하고 그 보기는 흐려짐(같은 것 또 누르기 방지) + 친구 얼굴에 표정이 생김(책 그림은 얼굴로 가까이) → 이야기 다시
   ② 두 번째 틀리면 맞는 보기가 빛남(ctx.choices 공용)
   보기는 이야기를 들려준 뒤에 나옴(듣기 전에 아무거나 누르지 않게) */
"use strict";
KP.game({
  id: "emotion",
  icon: "😊",
  name: "기분 알아보기",
  cat: "smart",
  levels: 3,
  score: "⭐",
  setup(ctx) {
    const U = KP.u;
    KP.css("emotion", `
      .emWrap{flex:1;min-height:0;display:flex;flex-direction:column;padding:0 12px 6px;gap:6px}
      .emBox{flex:1;min-height:0;container-type:size;display:flex;align-items:center;justify-content:center}
      .emScene{width:min(100cqw,160cqh);aspect-ratio:16/10;container-type:size;position:relative;border-radius:28px;overflow:hidden;box-shadow:var(--shadow);background:var(--bg,linear-gradient(#cfeeff,#f2fbff 62%,#bfe6a0 62.3%,#a6d985))}
      @media (orientation:portrait){.emScene{width:min(100cqw,100cqh);aspect-ratio:1}}
      .emScene.item{animation:popIn .4s}
      .emIt{position:absolute;line-height:1;transform:translate(-50%,-50%) rotate(var(--emr,0deg));font-size:var(--s,16cqw)}
      .emIt.float{animation:emFloat 2.4s ease-in-out infinite}
      @keyframes emFloat{50%{transform:translate(-50%,-62%) rotate(var(--emr,0deg))}}
      .emIt.shake{animation:emShake .5s ease-in-out infinite}
      @keyframes emShake{25%{transform:translate(-53%,-50%) rotate(var(--emr,0deg))}75%{transform:translate(-47%,-50%) rotate(var(--emr,0deg))}}
      .emIt.hop{animation:emHop .8s ease-in-out infinite}
      @keyframes emHop{50%{transform:translate(-50%,-70%) rotate(var(--emr,0deg))}}
      .emIt.flash{animation:emFlash 1.2s steps(2) infinite}
      @keyframes emFlash{50%{opacity:.25}}
      .emIt.run{animation:emRun 2.6s ease-in-out infinite}
      @keyframes emRun{50%{transform:translate(-20%,-50%) rotate(var(--emr,0deg))}}
      .emHero{position:absolute;left:var(--hx,26%);top:var(--hy,56%);transform:translate(-50%,-50%);width:26cqw;height:34cqw}
      .emHead{position:absolute;left:50%;top:0;width:19cqw;height:19cqw;transform:translateX(-50%);border-radius:50%;background:radial-gradient(circle at 40% 35%,#ffe1a8,#ffc66e);box-shadow:inset 0 -1cqw 0 rgba(0,0,0,.08);z-index:2}
      .emHead:before{content:"";position:absolute;left:-4%;right:-4%;top:-6%;height:46%;border-radius:50% 50% 30% 30%/80% 80% 20% 20%;background:#6b4a2b}
      .emEye{position:absolute;top:50%;width:2.2cqw;height:2.6cqw;border-radius:50%;background:#3a2b20}
      .emEye.l{left:30%}.emEye.r{right:30%}
      .emMouth{position:absolute;left:50%;top:74%;transform:translate(-50%,-50%);width:4.4cqw;height:.9cqw;border-radius:1cqw;background:#c0603a}
      .emShirt{position:absolute;left:50%;top:16cqw;width:20cqw;height:16cqw;transform:translateX(-50%);border-radius:7cqw 7cqw 3cqw 3cqw;background:linear-gradient(#5aaeea,#3f8fd6);z-index:1}
      .emShirt:before,.emShirt:after{content:"";position:absolute;top:2cqw;width:5cqw;height:11cqw;border-radius:3cqw;background:#ffc66e;z-index:-1}
      .emShirt:before{left:-3.4cqw;transform:rotate(14deg)}.emShirt:after{right:-3.4cqw;transform:rotate(-14deg)}
      .emQ{position:absolute;right:-8%;top:-8%;font-size:6cqw;width:10cqw;height:10cqw;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;color:var(--cat);box-shadow:0 4px 0 rgba(0,0,0,.1);animation:emFloat 1.6s ease-in-out infinite;z-index:3}
      .emHero .face{position:absolute;left:50%;top:-.5cqw;margin-left:-10cqw;font-size:20cqw;line-height:1;z-index:4;animation:popBig .5s cubic-bezier(.2,1.6,.4,1)}
      .emHero.got .emQ,.emHero.got .emHead{visibility:hidden}
      .emCare{position:absolute;right:4%;top:6%;font-size:16cqw;line-height:1;padding:2cqw;border-radius:50%;background:rgba(255,255,255,.55);animation:popBig .5s cubic-bezier(.2,1.6,.4,1),emDo 1.4s .6s ease-in-out infinite;filter:drop-shadow(0 4px 4px rgba(0,0,0,.15));z-index:6;min-width:72px;min-height:72px;display:flex;align-items:center;justify-content:center;box-sizing:border-box}
      @keyframes emDo{50%{transform:scale(1.1)}}
      .emCare.did{animation:popBig .4s}
      .emHeart{position:absolute;font-size:7cqw;pointer-events:none;z-index:7;animation:emHeart 1.2s ease-out forwards}
      @keyframes emHeart{from{transform:translate(-50%,0) scale(.4);opacity:1}to{transform:translate(calc(-50% + var(--dx)),-22cqw) scale(1.1);opacity:0}}
      .emDark{--bg:linear-gradient(#1f2a55,#33407a 62%,#2a3463 62.3%,#222b52)}
      .emSnow{--bg:linear-gradient(#dfefff,#f6fbff 62%,#ffffff 62.3%,#e8f1fb)}
      .emIn{--bg:linear-gradient(#fff3dc,#ffe9c4 62%,#e5c193 62.3%,#d6ab78)}
      .emSnd{position:absolute;left:3%;top:4%;font-size:7cqw;line-height:1;opacity:.75;pointer-events:none;z-index:5}
      .book .emSnd{background:rgba(255,255,255,.85);border-radius:50%;padding:1.6cqw;opacity:.95}
      .emScene.say .emSnd{animation:popIn .4s}
      .emAns .choice{flex-direction:column;gap:2px;padding:8px 12px 6px;min-width:clamp(84px,14vw,150px)}
      .emFace{font-size:clamp(48px,7.4vw,92px);line-height:1}
      .emAns.wait{visibility:hidden}
      .emAns .choice.off{opacity:.35;pointer-events:none;filter:grayscale(.6)}
      .emScr{width:1em;height:1em;display:block;overflow:visible}
      /* 틀렸을 때 친구 얼굴에 생기는 표정(보기 얼굴과 같은 빛깔·모양) */
      .emHead,.emMouth,.emEye{transition:all .4s}
      .emBrow{position:absolute;top:43%;width:3.6cqw;height:.9cqw;border-radius:1cqw;background:#4a2f18;opacity:0;transition:opacity .4s}
      .emBrow.l{left:23%}.emBrow.r{right:23%}
      .emTear{position:absolute;left:24%;top:62%;width:2.4cqw;height:3.4cqw;border-radius:60% 60% 50% 50%/80% 80% 40% 40%;background:#4db7ff;opacity:0}
      .emTear.r{left:auto;right:24%}
      .emCheek{position:absolute;top:62%;width:4.6cqw;height:3cqw;border-radius:50%;background:#ff7f8d;opacity:0;transition:opacity .4s}
      .emCheek.l{left:11%}.emCheek.r{right:11%}
      .emHero[class*=" f-"] .emQ{display:none}
      .f-joy .emMouth{width:8cqw;height:4.4cqw;border-radius:0 0 5cqw 5cqw;background:#b3352e}
      .f-joy .emEye{height:1.2cqw;border-radius:1.4cqw 1.4cqw 0 0}.f-joy .emCheek{opacity:.7}
      .f-sad .emMouth{width:6cqw;height:3cqw;background:none;border:.9cqw solid #a34a2c;border-bottom:0;border-radius:4cqw 4cqw 0 0;box-sizing:border-box;top:80%}
      .f-sad .emBrow{opacity:1;top:40%}.f-sad .emBrow.l{transform:rotate(-20deg)}.f-sad .emBrow.r{transform:rotate(20deg)}
      .f-sad .emTear{opacity:1;animation:emTear 1.1s ease-in infinite}.f-sad .emTear.r{animation-delay:.5s}
      @keyframes emTear{from{transform:translateY(0) scale(.6)}to{transform:translateY(6cqw);opacity:0}}
      .f-angry .emHead{background:radial-gradient(circle at 40% 35%,#ffb48a,#f0703c)}
      .f-angry .emMouth{width:6cqw;height:2.6cqw;background:none;border:.9cqw solid #7a2a12;border-bottom:0;border-radius:4cqw 4cqw 0 0;box-sizing:border-box;top:80%}
      .f-angry .emBrow{opacity:1;height:1.2cqw;top:44%}.f-angry .emBrow.l{transform:rotate(24deg)}.f-angry .emBrow.r{transform:rotate(-24deg)}
      .f-surprise .emMouth{width:4.6cqw;height:6cqw;border-radius:50%;background:#7a2a3a;top:78%}
      .f-surprise .emEye{width:3.4cqw;height:4cqw;box-shadow:inset .9cqw .9cqw 0 #fff}
      .f-surprise .emBrow{opacity:1;top:36%}
      .f-fear .emHead{background:radial-gradient(circle at 40% 35%,#d6ecff,#86bdf2)}
      .f-fear .emMouth{width:7cqw;height:2.6cqw;border-radius:.8cqw;background:repeating-linear-gradient(90deg,#fff 0 1.1cqw,#4d5d86 1.1cqw 1.4cqw);box-shadow:0 0 0 .5cqw #4d5d86;top:79%}
      .f-fear .emEye{width:3cqw;height:3.4cqw;box-shadow:inset .8cqw .8cqw 0 #fff}
      .f-fear .emBrow{opacity:1;top:38%}.f-fear .emBrow.l{transform:rotate(-16deg)}.f-fear .emBrow.r{transform:rotate(16deg)}
      .f-shy .emCheek{opacity:1}.f-shy .emMouth{width:3.4cqw;height:1.2cqw}.f-shy .emHead{transform:translateX(-50%) rotate(-10deg)}
      .f-fear,.f-angry{animation:emTrem .3s linear 4}
      @keyframes emTrem{25%{margin-left:-.6cqw}75%{margin-left:.6cqw}}
      .emHero.f-joy{animation:emJoy .6s ease-in-out 3}
      @keyframes emJoy{50%{margin-top:-3cqw}}
      /* 동화책 그림 장면 */
      .emScene.book{width:min(100cqw,133cqh);aspect-ratio:4/3;background:#fff3dc}
      .emPic{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform-origin:var(--fx,50%) var(--fy,40%);transition:transform .8s cubic-bezier(.3,1,.4,1)}
      .emPic.near{transform:scale(1.75)}
      .emRing{position:absolute;left:var(--fx);top:var(--fy);width:34cqw;height:34cqw;margin:-17cqw 0 0 -17cqw;border-radius:50%;border:1.1cqw dashed #fff;box-shadow:0 0 0 .5cqw rgba(242,166,64,.8);box-sizing:border-box;pointer-events:none;animation:emRing 2.6s ease-in-out forwards}
      @keyframes emRing{0%{transform:scale(1.4);opacity:0}25%,75%{transform:none;opacity:1}100%{transform:scale(1.08);opacity:0}}
      .emBig{position:absolute;left:3%;bottom:4%;font-size:24cqw;line-height:1;z-index:4;animation:popBig .5s cubic-bezier(.2,1.6,.4,1);filter:drop-shadow(0 4px 5px rgba(0,0,0,.25))}
      .emLbl{font-size:clamp(15px,2vw,20px);color:var(--ink2)}
      /* 좁은 세로(폰)만 단추를 좁힘 — 세로 태블릿(820px)은 기본 크기(약 115px) 그대로 */
      @media (orientation:portrait) and (max-width:600px){.emAns{gap:10px}.emAns .choice{min-width:76px;padding:8px 6px 6px}}
      /* 폰 가로: 장면 왼쪽 | 보기 2줄 오른쪽 — 위아래로 쌓으면 장면이 너무 작음 */
      @media (orientation:landscape) and (max-height:499px){.emWrap{flex-direction:row;gap:10px;align-items:stretch}.emAns{flex:0 0 270px;box-sizing:border-box;padding:0;display:flex;flex-wrap:wrap;align-content:center;justify-content:center;gap:12px 10px}.emAns .choice{width:116px;min-width:0;box-sizing:border-box}}
      @media (orientation:portrait) and (min-width:601px){.emAns .choice{min-height:clamp(120px,15vw,150px)}}
      /* 점토 방: 장면 그림(동화책 그림·이모지 장면)과 표정 얼굴은 그대로. 방 배경, 도톰한 액자, 점토 카드 보기, 옆에서 지켜보는 곰만 */
      .stage.emOn{background:linear-gradient(rgba(255,248,236,.2),rgba(255,248,236,.2)),#e8c9a0 url(assets/candy/bg.webp) 50% 60%/cover no-repeat;overflow:hidden}
      .emOn .emWrap{position:relative;z-index:1;padding-top:8px;padding-bottom:10px}
      .emOn .emScene{border:clamp(5px,.9vw,9px) solid #fff8ea;box-sizing:border-box;box-shadow:0 0 0 2px #e6cfa6,0 7px 0 #d2b78a,8px 18px 16px rgba(60,35,15,.34)}
      .emOn .emAns .choice{position:relative;border-radius:28px;padding:8px 12px 16px;background:url(assets/play-clay/table/card.webp) 0 0/100% 100% no-repeat;box-shadow:none;transition:transform .08s,opacity .2s}
      .emOn .emAns .choice::before{content:"";position:absolute;z-index:-1;left:6%;right:-6%;bottom:-6%;height:22%;background:radial-gradient(closest-side,rgba(60,35,15,.5),rgba(60,35,15,.24) 60%,rgba(60,35,15,0))}
      .emOn .emAns .choice.right{background-image:url(assets/play-clay/table/card-ok.webp)}
      .emOn .emAns .choice:active{transform:translateY(3px) scale(.95,.92)}
      .emOn .emLbl{color:#5b3a1c}
      @media (orientation:portrait) and (max-width:600px){.emOn .emAns .choice{padding:8px 6px 14px}}
      /* 폰 세로: 아래 빈 자리가 많은데 보기가 76px 로 작았음 → 두 줄(2×2)로 크게 */
      @media (orientation:portrait) and (max-width:600px){.emAns{flex-wrap:wrap;gap:12px}.emAns .choice{width:calc(50% - 6px);max-width:170px;min-width:0;box-sizing:border-box}.emAns .emFace{font-size:clamp(60px,18vw,76px)}.emAns .emLbl{font-size:18px}}
      .emPal{position:absolute;z-index:0;left:clamp(0px,1.4vw,22px);bottom:clamp(2px,1.6vh,14px);width:var(--pw);height:var(--pw);--pw:min(30vh,20vw,250px);pointer-events:none}
      .emPal::before{content:"";position:absolute;left:22%;right:16%;bottom:3.5%;height:11%;background:radial-gradient(closest-side,rgba(60,30,15,.42),rgba(60,30,15,0))}
      .emPal div{position:absolute;inset:0;transform-origin:50% 92%;animation:emBr 3.8s ease-in-out infinite}
      .emPal img{position:absolute;inset:0;width:100%;height:100%}
      .emPal img+img,.emPal.yay img{visibility:hidden}
      .emPal.yay img+img{visibility:visible}
      .emPal.yay div{animation:emYay .5s ease-in-out 3}
      @keyframes emBr{50%{transform:scale(1.008,1.022)}}
      @keyframes emYay{50%{transform:translateY(-9%) scale(.97,1.05)}}
      @media (prefers-reduced-motion:reduce){.emPal div{animation:none}}
      @media (max-width:600px),(max-height:500px){.emPal{display:none}}
    `);
    ctx.stage.classList.add("emOn");
    ctx.pal = U.el("div", "emPal", '<div><img alt="" draggable="false" src="assets/clay/pose/bear-stand.webp"><img alt="" draggable="false" src="assets/clay/pose/bear-happy.webp"></div>');
    U.$$("img", ctx.pal).forEach((im) => im.decode && im.decode().catch(() => {}));
    ctx.stage.prepend(ctx.pal);
    ctx.FEEL = {
      joy: { face: "😊", name: "기뻐요", adj: "기쁜", care: "기쁠 땐 활짝 웃어요! 친구랑 같이 기뻐해요.", icon: "🙌" },
      sad: { face: "😢", name: "슬퍼요", adj: "슬픈", care: "슬플 땐 어떻게 할까? 꼭 안아 줘요. 토닥토닥.", icon: "🫂" },
      angry: { face: "😠", name: "화나요", adj: "화난", care: "화가 날 땐 숨을 크게 후~ 쉬어요. 그리고 말로 싫어! 해요.", icon: "💨" },
      surprise: { face: "😲", name: "놀라요", adj: "놀란", care: "깜짝 놀랐지? 가슴을 토닥토닥 해요.", icon: "💓" },
      fear: { face: "😨", name: "무서워요", adj: "무서운", care: "무서울 땐 엄마 아빠 손을 꼭 잡아요. 괜찮아요.", icon: "🤝" },
      shy: { face: "😳", name: "부끄러워요", adj: "부끄러운", care: "부끄러워도 괜찮아요. 작게 해도 멋져요!", icon: "🌟" },
    };
    // 낙서 줄(그림 위에 겹침)
    const SCRIB = '<svg class="emScr" viewBox="0 0 100 100" fill="none" stroke="#e0357a" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M8 62 L30 18 L36 78 L56 14 L60 84 L82 22 L90 70"/><path d="M14 40 Q50 96 92 38" stroke="#5b3fd0"/></svg>';
    // 크게 짖는 큰 개 — 공용 🐕 그림은 웃고 있어 "기뻐요"로 보임. 입 벌리고 짖는 모습 + 소리 줄 (이빨·사나운 눈은 없음)
    const BARK = '<svg class="emScr" viewBox="0 0 100 100" stroke="#451a03" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">' +
      '<path d="M84 60Q96 52 93 38" fill="none" stroke-width="9"/><path d="M84 60Q96 52 93 38" fill="none" stroke="#a9652d" stroke-width="4.5"/>' +
      '<path d="M55 64h9v28q-5 3-9 0zM70 64h9v28q-5 3-9 0z" fill="#8a4f20"/>' +
      '<path d="M42 50Q62 44 80 52Q92 60 86 76Q62 84 44 76Q36 62 42 50Z" fill="#b87333"/>' +
      '<path d="M43 66h11v27q-6 3-11 0zM76 66h11v27q-6 3-11 0z" fill="#b87333"/>' +
      '<path d="M40 56Q50 60 60 52" fill="none" stroke-width="8"/><path d="M40 56Q50 60 60 52" fill="none" stroke="#3f8fd6" stroke-width="4.5"/>' +
      '<path d="M42 10Q60 12 60 32Q60 54 42 54Q34 54 30 50L18 56Q12 52 16 46L26 38L12 34Q8 24 18 22L28 20Q32 10 42 10Z" fill="#b87333"/>' +
      '<path d="M12 34L28 38L16 46Q12 52 18 56L31 49Q38 42 32 36Z" fill="#7a2338"/><path d="M19 51Q22 44 31 45L30 49L20 54Z" fill="#ff7f8d" stroke="none"/>' +
      '<ellipse cx="13" cy="24" rx="5" ry="4" fill="#2b1a10"/>' +
      '<circle cx="35" cy="25" r="3.6" fill="#2b1a10" stroke="none"/><circle cx="34" cy="23.8" r="1.2" fill="#fff" stroke="none"/><path d="M30 17L39 18" stroke-width="3"/>' +
      '<path d="M46 14Q60 8 65 24Q67 40 58 42Q50 40 49 28Z" fill="#74401a"/></svg>';
    const WAVE = '<svg class="emScr" viewBox="0 0 100 100" fill="none" stroke="#f2762e" stroke-width="11" stroke-linecap="round"><path d="M76 30Q62 50 76 70M52 18Q32 50 52 82M28 6Q2 50 28 94"/></svg>';
    // 장면: [그림, x%, y%, 크기(cqw), 꾸밈, 회전]
    ctx.SCENES = [
      { f: "joy", t: "생일 선물을 받았어요!", no: ["surprise"], it: [["🎁", 66, 60, 24, "hop"], ["🎈", 84, 26, 13, "float"], ["🎀", 52, 30, 10, "float"]] },
      { f: "joy", t: "강아지가 꼬리를 흔들며 달려왔어요!", no: ["surprise", "fear"], it: [["🐶", 68, 60, 22, "hop"], ["💛", 82, 30, 10, "float"], ["🐾", 50, 82, 8]] },
      { f: "joy", t: "엄마가 맛있는 케이크를 만들어 줬어요!", no: ["surprise"], bg: "emIn", it: [["🍰", 68, 60, 22], ["✨", 82, 36, 10, "float"]] },
      { f: "joy", t: "놀이터에서 미끄럼틀을 슝 탔어요!", no: ["surprise", "fear"], it: [["🛝", 68, 56, 30], ["☀️", 86, 16, 12, "float"]] },
      { f: "joy", t: "오늘은 하얀 눈이 펑펑 와요.", no: ["surprise"], bg: "emSnow", it: [["⛄", 68, 60, 24, "hop"], ["❄️", 84, 22, 10, "float"], ["❄️", 54, 30, 8, "float"]] },
      { f: "joy", t: "스티커를 받았어요!", no: ["surprise"], bg: "emIn", it: [["🌟", 66, 50, 22, "hop"], ["✨", 84, 26, 10, "float"], ["💛", 52, 28, 9, "float"]] },
      { f: "joy", t: "다 같이 노래해요!", no: ["shy"], it: [["🎵", 64, 34, 14, "float"], ["🎶", 82, 52, 14, "float"], ["🐻", 72, 68, 18, "hop"]] },
      { f: "joy", t: "잘 만들었어요!", no: ["surprise"], it: [["🏰", 68, 58, 24], ["✨", 84, 28, 10, "float"], ["🚩", 70, 26, 9]] },
      { f: "sad", t: "아이스크림을 땅에 툭 떨어뜨렸어요.", no: ["surprise", "angry"], it: [["🍦", 64, 78, 18, "", 160], ["💧", 52, 40, 8, "float"]] },
      { f: "sad", t: "풍선이 하늘로 날아가 버렸어요.", no: ["surprise", "angry"], it: [["🎈", 72, 22, 16, "float"], ["☁️", 88, 12, 12]] },
      { f: "sad", t: "아끼는 장난감 자동차가 부서졌어요.", no: ["angry"], bg: "emIn", it: [["🚗", 66, 68, 20, "", 30], ["⚙️", 82, 80, 8, "", 20], ["💧", 50, 38, 8, "float"]] },
      { f: "sad", t: "넘어져서 무릎이 아파요.", no: ["surprise", "fear"], it: [["🩹", 66, 64, 18, "", -20], ["💧", 50, 38, 8, "float"], ["🪨", 82, 82, 10]] },
      { f: "sad", t: "비가 와서 밖에서 못 놀아요.", no: ["angry"], bg: "emIn", it: [["🌧️", 72, 26, 20, "float"], ["🛝", 76, 68, 18], ["💧", 50, 38, 8, "float"]] },
      { f: "angry", lv: 3, t: "친구가 내 장난감을 확 뺏어 갔어요!", no: ["sad", "surprise"], it: [["🏃", 76, 56, 20, "run"], ["🧸", 66, 50, 11, "run"]] },
      { f: "angry", t: "열심히 쌓은 블록 탑을 누가 쾅 무너뜨렸어요!", no: ["sad", "surprise"], bg: "emIn", it: [["🧱", 62, 80, 12, "", 30], ["🧱", 76, 76, 12, "", -20], ["🧱", 70, 60, 11, "", 60], ["💥", 72, 40, 14]] },
      { f: "angry", t: "동생이 내 과자를 몰래 다 먹었어요!", no: ["sad", "surprise"], bg: "emIn", it: [["👶", 74, 58, 20, "hop"], ["🍪", 60, 80, 10, "", 20], ["🥣", 86, 78, 12]] },
      { f: "angry", t: "줄을 서 있는데 친구가 새치기했어요!", no: ["sad", "surprise"], it: [["🏃", 62, 56, 18, "run"], ["🐻", 82, 58, 18]] },
      { f: "angry", t: "동생이 내 그림에 마구 낙서를 했어요!", no: ["sad", "surprise"], bg: "emIn", it: [["🖼️", 64, 50, 26], [SCRIB, 64, 50, 22], ["👶", 88, 62, 17, "hop"], ["🖍️", 78, 80, 11, "shake", -30]] },
      { f: "surprise", t: "문을 열었더니 깜짝 생일 파티!", no: ["joy"], bg: "emIn", it: [["🎉", 66, 34, 16, "shake"], ["🎂", 70, 66, 20], ["🎈", 88, 30, 12, "float"]] },
      { f: "surprise", t: "상자를 열었더니 개구리가 폴짝 튀어나왔어요!", no: ["fear", "joy"], it: [["📦", 68, 72, 20], ["🐸", 68, 40, 14, "hop"], ["❗", 50, 24, 10, "shake"]] },
      { f: "surprise", t: "풍선이 갑자기 펑 터졌어요!", no: ["fear", "sad"], it: [["💥", 70, 42, 22, "shake"], ["🎈", 86, 72, 9, "", 70], ["❗", 48, 22, 10, "shake"]] },
      { f: "fear", t: "우르르 쾅쾅! 천둥 번개가 쳐요.", no: ["surprise"], bg: "emDark", it: [["⛈️", 70, 26, 24], ["⚡", 62, 56, 14, "flash"], ["⚡", 84, 60, 12, "flash"]] },
      { f: "fear", t: "깜깜한 밤에 혼자 방에 있어요.", no: ["sad"], bg: "emDark", it: [["🌙", 78, 22, 14], ["🛏️", 70, 74, 22]] },
      { f: "fear", t: "커다란 개가 멍멍 크게 짖어요!", no: ["surprise", "angry"], it: [[BARK, 76, 56, 42, "shake"], [WAVE, 49, 46, 10, "float"]] },
      { f: "shy", t: "친구들 앞에서 혼자 노래를 해요.", no: ["fear", "joy"], bg: "emIn", it: [["🎤", 44, 48, 12, "", -20], ["👀", 72, 50, 12], ["👀", 86, 64, 11], ["👀", 70, 78, 11]] },
      { f: "shy", lv: 3, t: "선생님이 모두 앞에서 이름을 불러 칭찬했어요.", no: ["joy", "surprise"], bg: "emIn", it: [["⭐", 48, 24, 12, "float"], ["👀", 74, 48, 11], ["👀", 86, 70, 11], ["👏", 66, 74, 12, "shake"]] },
    ];
    // 동화책 그림 장면: img = 책/쪽, at = 그 친구 얼굴 자리(%). 말은 그 쪽에 이미 녹음된 문장
    ctx.BOOK_SCENES = [
      { f: "joy", img: "stop/12", at: [46, 43], t: "차례차례 슝! 같이 타니 신나요.", no: ["surprise"] },
      { f: "joy", img: "doctor/12", at: [48, 37], t: "반짝반짝 칭찬 스티커를 받았어요.", no: ["surprise"] },
      { f: "joy", img: "lose/10", at: [74, 37], t: "고마워! 우리 또 같이 놀자!" },
      { f: "joy", img: "dress/12", at: [44, 43], t: "거울 앞에서 짠! 내가 혼자 입었어요!", no: ["surprise"] },
      { f: "joy", img: "sled/11", at: [60, 30], t: "슈우웅! 큰 언덕도 쌩쌩!", no: ["surprise"] },
      { f: "joy", img: "lost/11", at: [46, 43], t: "저기서 엄마가 달려왔어요! 엄마가 꼭 안아 줬어요." },
      { f: "joy", img: "birthday/05", at: [70, 45], t: "엄마가 케이크를 들고 와요. 촛불이 반짝반짝!", no: ["surprise"] },
      { f: "sad", img: "tears/02", at: [71, 43], t: "으앙! 눈물이 뚝뚝 떨어져요.", no: ["fear"] },
      { f: "sad", img: "sled/05", at: [25, 43], t: "꽈당! 뽀글이가 눈에 굴렀어요. 엉엉, 다시는 안 탈래.", no: ["fear", "surprise"] },
      { f: "sad", img: "share/06", at: [25, 45], t: "고슴도치는 시무룩해졌어요.", no: ["shy"] },
      { f: "sad", img: "tears/08", at: [30, 37], t: "앗, 풍선이 훨훨 날아갔어요.", no: ["surprise", "fear"] },
      { f: "sad", img: "farm/10", at: [39, 43], t: "어느새 집에 갈 시간이에요.", no: ["angry", "shy"] },
      { f: "sad", img: "lose/05", at: [30, 48], t: "나도 이기고 싶었는데! 으앙!", no: ["angry"] },
      { f: "sad", img: "baby/07", at: [21, 38], t: "아기가 응애응애 울어요. 엄마가 바빠서 조금 기다려야 해요.", no: ["angry", "fear"] },
      { f: "sad", img: "tidy/04", at: [50, 62], t: "장난감들이 울고 있어요.", no: ["fear"] },
      { f: "angry", img: "makeup/04", at: [33, 30], t: "흥! 너랑 안 놀아!", no: ["sad"] },
      { f: "angry", img: "stop/08", at: [25, 33], t: "싫어, 밀지 마! 그래도 동동이는 자꾸 밀어요.", no: ["sad", "fear"] },
      { f: "angry", img: "stop/03", at: [22, 37], t: "어, 내 트럭! 서로 잡아당겨요.", no: ["sad", "surprise"] },
      { f: "angry", img: "share/05", at: [30, 40], t: "싫어! 다 내 거야!", no: ["sad"] },
      { f: "angry", img: "angry/04", at: [37, 47], t: "소리 질러! 발을 쾅쾅!", no: ["sad", "surprise"] },
      { f: "surprise", img: "angry/02", at: [80, 33], t: "쿵! 탑이 와르르 무너졌어요.", no: ["sad", "angry", "fear"] },
      { f: "surprise", img: "oops/02", at: [61, 30], t: "앗! 우유가 주르륵 넘쳤어요.", no: ["sad", "fear"] },
      { f: "surprise", img: "oops/08", at: [30, 30], t: "그때 보리가 팔에 폴짝! 크레파스가 쭈욱, 삐뚤빼뚤!", no: ["sad", "angry", "fear"] },
      { f: "fear", img: "lost/05", at: [47, 33], t: "구경하다 돌아보니 엄마가 없어요!", no: ["sad", "surprise"] },
      { f: "fear", img: "haircut/02", at: [62, 47], t: "가위는 무서워!", no: ["sad", "angry", "surprise"] },
      { f: "fear", img: "errand/03", at: [32, 43], t: "혼자 갈 수 있을까?", no: ["sad", "shy", "surprise"] },
      { f: "shy", img: "shy/03", at: [41, 53], t: "얼굴이 화끈화끈.", no: ["joy", "fear"] },
      { f: "shy", img: "together/03", at: [23, 38], t: "나도 하고 싶은데…", no: ["joy", "sad", "fear"] },
    ];
    ctx.wrap = U.el("div", "emWrap");
    ctx.box = U.el("div", "emBox");
    ctx.scene = U.el("div", "emScene");
    ctx.box.appendChild(ctx.scene);
    ctx.ans = U.el("div", "qAns emAns");
    ctx.wrap.append(ctx.box, ctx.ans);
    ctx.body.appendChild(ctx.wrap);
    ctx.tap(ctx.scene, () => {
      if (!ctx.cur || ctx.scene.classList.contains("done")) return;
      U.replay(ctx.scene, "say");
      KP.voice.say(ctx.cur.t + " 친구는 어떤 기분일까요?");
    });
    ctx.round = 0;
    ctx.token = 0;
  },
  start(ctx) {
    ctx.round = 0;
    ctx.cur = null;
    ctx.noBook = false;
    this.next(ctx);
  },
  /** 돌봄 동작: 기쁨=박수, 슬픔=토닥토닥, 화남=후~, 놀람=두근두근, 무서움=손 꼭, 부끄러움=반짝
      말("토닥토닥." "후~")은 queue — 돌봄 한마디("슬플 땐 꼭 안아줘요")를 끊지 않고 그 뒤에 */
  doCare(ctx, f, care, scene) {
    const U = KP.u,
      A = KP.audio;
    U.replay(care, "did");
    if (f === "joy") [0, 0.22, 0.44].forEach((w) => A.noise({ dur: 0.07, vol: 0.22, bp: 1800, q: 0.8, when: w }));
    else if (f === "sad") {
      [0, 0.35].forEach((w) => A.noise({ dur: 0.09, vol: 0.12, lp: 500, when: w }));
      if (!ctx.careSaid) KP.voice.say("토닥토닥.", { queue: true });
    } else if (f === "angry") {
      A.noise({ dur: 1.1, vol: 0.1, bp: 900, bpTo: 400, q: 0.6 });
      if (!ctx.careSaid) KP.voice.say("후~", { queue: true });
    } else if (f === "surprise") [0, 0.18, 0.6, 0.78].forEach((w, i) => A.tone(i % 2 ? 70 : 90, { dur: 0.12, vol: 0.22, type: "sine", when: w }));
    else A.melody([["E5", 1], ["G5", 1], ["C6", 2]], { beat: 0.12, inst: "bell", vol: 0.18 });
    ctx.careSaid = true;
    for (let i = 0; i < 4; i++) {
      const h = U.el("span", "emHeart", KP.E(i % 2 ? "💖" : "❤️"));
      h.style.left = 30 + i * 8 + "%";
      h.style.top = "48%";
      h.style.setProperty("--dx", (i - 1.5) * 6 + "cqw");
      h.style.animationDelay = i * 0.1 + "s";
      scene.appendChild(h);
      ctx.after(1500, () => h.remove());
    }
  },
  next(ctx) {
    const U = KP.u,
      A = KP.audio;
    const lv = ctx.level;
    let missN = 0;
    ctx.careSaid = false;
    const tok = ++ctx.token;
    let solved = false;
    const pool = lv === 1 ? ["joy", "sad"] : lv === 2 ? ["joy", "sad", "angry", "surprise"] : ["joy", "sad", "angry", "surprise", "fear", "shy"];
    const nC = lv < 3 ? 3 : 4; // 보기는 1단계부터 3개 이상 (열쇠 별 규칙)
    // 같은 장면·같은 기분 연속 피하기 (최근 8장면은 다시 안 나오게)
    // 그림책 장면과 이모지 장면을 번갈아 (부끄러워요·무서워요는 장면이 적어 섞어서)
    ctx.bookTurn = !ctx.bookTurn;
    const src = ctx.bookTurn && !ctx.noBook ? ctx.BOOK_SCENES : ctx.SCENES;
    const cand = src.filter((s) => pool.includes(s.f) && (s.lv || 1) <= lv);
    ctx.recent = ctx.recent || [];
    let sc,
      guard = 0;
    do sc = U.pick(cand);
    while (guard++ < 40 && ((ctx.cur && (sc === ctx.cur || (sc.f === ctx.cur.f && Math.random() < 0.6))) || ctx.recent.includes(sc)));
    ctx.recent = [sc, ...ctx.recent].slice(0, 8);
    ctx.cur = sc;
    const F = ctx.FEEL[sc.f];

    // 장면 그리기
    const el = ctx.scene;
    ctx.pal.classList.remove("yay");
    el.className = "emScene item " + (sc.img ? "book" : sc.bg || "");
    el.innerHTML = "";
    let pic = null;
    if (sc.img) {
      el.style.setProperty("--fx", sc.at[0] + "%");
      el.style.setProperty("--fy", sc.at[1] + "%");
      pic = U.el("img", "emPic");
      pic.alt = "";
      pic.draggable = false;
      // 그림을 못 열면(받기 전·인터넷 없음) 이번엔 이모지 장면으로
      pic.addEventListener("error", () => {
        if (tok !== ctx.token || !ctx._active || missN || solved) return;
        ctx.noBook = true;
        this.next(ctx);
      });
      pic.src = "assets/books/" + sc.img + ".webp";
      el.append(pic, U.el("div", "emRing")); // 동그라미: 누구 마음을 묻는지
    }
    (sc.it || []).forEach(([e, x, y, s, cls, r]) => {
      const it = U.el("div", "emIt " + (cls || ""), e[0] === "<" ? e : KP.E(e));
      it.style.left = x + "%";
      it.style.top = y + "%";
      // 1단계: 작은 단서 그림(💧 💢 ❗ 같은 것)을 더 크게 보여 줌
      it.style.setProperty("--s", (lv === 1 && s < 14 ? Math.round(s * 1.5) : s) + "cqw");
      if (r) it.style.setProperty("--emr", r + "deg");
      el.appendChild(it);
    });
    const hero = U.el("div", "emHero", '<div class="emShirt"></div><div class="emHead"><i class="emCheek l"></i><i class="emCheek r"></i><i class="emBrow l"></i><i class="emBrow r"></i><i class="emEye l"></i><i class="emEye r"></i><b class="emMouth"></b><i class="emTear"></i><i class="emTear r"></i></div><span class="emQ">?</span>');
    if (!sc.img) el.appendChild(hero);
    el.appendChild(U.el("span", "emSnd", KP.E("🔊")));

    ctx.say(sc.t + " 친구는 어떤 기분일까요?");
    // 보기: 같은 단계의 기분에서 먼저 고르고, 모자라면(헷갈리는 기분은 빼므로) 다음 단계 기분으로 채움
    const no = sc.no || [];
    const okF = (f) => f !== sc.f && !no.includes(f);
    let others = U.shuffle(pool.filter(okF));
    if (lv === 1) others = [...others, ...U.shuffle(["angry", "surprise"].filter(okF))];
    others = [...others, ...U.shuffle(Object.keys(ctx.FEEL).filter((f) => okF(f) && !others.includes(f)))];
    const opts = U.shuffle([sc.f, ...others.slice(0, nC - 1)]);
    // 보기는 이야기가 끝나고 "어떤 기분일까요?" 할 때쯤 나옴
    ctx.ans.classList.add("wait");
    ctx.after(U.clamp(sc.t.length * 105, 1400, 2800), () => {
      if (tok !== ctx.token) return;
      ctx.ans.classList.remove("wait");
      btns.forEach((b) => U.replay(b, "pop"));
      A.sfx("pop");
    });
    // 틀린 뒤 도움: 친구 표정을 보여 주고 이야기를 다시
    const help = (f) => {
      const b = btns[opts.indexOf(f)];
      const n = ++missN;
      ctx.after(550, () => b.classList.add("off"));
      ctx.after(700, () => {
        if (tok !== ctx.token || solved) return;
        if (pic) pic.classList.add("near");
        else hero.className = "emHero f-" + sc.f;
        if (n === 1) KP.voice.say(sc.t, { queue: true });
      });
    };
    const btns = ctx.choices(ctx.ans, opts, {
      cls: "emCh",
      render: (f) => '<span class="emFace">' + KP.E(ctx.FEEL[f].face) + '</span><span class="emLbl">' + ctx.FEEL[f].name + "</span>",
      right: (f) => f === sc.f,
      wrongMsg: (f) => {
        help(f);
        const look = "친구 얼굴을 잘 봐요!";
        return "이건 " + ctx.FEEL[f].adj + " 얼굴이에요. " + (KP.voice._natUrls && KP.voice._natUrls(look) ? look : "친구 마음을 다시 생각해 볼까?");
      },
      onRight: async (f, b) => {
        solved = true;
        ctx.hint(null);
        if (pic) el.appendChild(U.el("div", "emBig", KP.E(F.face)));
        else {
          hero.className = "emHero got";
          hero.appendChild(U.el("span", "face", KP.E(F.face)));
        }
        ctx.pal.classList.add("yay"); // 옆의 곰이 만세
        el.classList.add("done"); // 돌봄 말을 이야기 다시 듣기가 자르지 않게
        A.sfx("good");
        ctx.after(500, () => {
          const care = U.el("div", "emCare", KP.E(F.icon));
          // 따라 해 봐요: 누르면 기분에 맞는 소리 + 하트 (장면 다시 읽기와 겹치지 않게 막음)
          care.addEventListener("click", (e) => e.stopPropagation());
          ctx.fast(care, (e) => {
            e.stopPropagation();
            this.doCare(ctx, sc.f, care, el);
          });
          el.appendChild(care);
          A.sfx("sparkle");
        });
        const talk = ctx.say(F.name + "! " + F.care);
        // 돌봄 말이 끝나면 바로 다음으로 (최소 1.8초, 최대 예전 길이)
        await Promise.all([ctx.wait(1800), Promise.race([talk, ctx.wait(12000)])]);
        if (tok !== ctx.token) return;
        ctx.score.add();
        ctx.round++;
        const big = ctx.round % 4 === 0;
        const ok = await ctx.win({ big, msg: big ? "{부름} 마음 박사!" : ["친구 마음을 알았어요!", "맞았어요!", "참 잘했어요!"][((ctx.prN = (ctx.prN || 0) + 1) - 1) % 3] });
        if (ok && tok === ctx.token) this.next(ctx);
      },
    });
    ctx.hint(() => btns.find((b) => b.dataset.right), sc.t + " 이럴 땐 어떤 얼굴일까?");
  },
});

;

/* ==== js/games/bigkid/jigsaw.js ==== */
/* 조각 퍼즐 — 진짜 직소 조각을 끌어다 맞추기
   - 바탕판에 흐린 밑그림과 조각 자리 선, 맞는 자리 근처에 놓으면 착!
   - 크기 2×2 / 3×3 / 4×4 : 단계와 연동(1→2×2, 2→3×3, 3→4×4), 버튼으로도 고를 수 있음
   - 그림: 📷 내 사진(영구 저장) + 🎨 내 작품(그림 그리기·색칠 놀이에서 저장한 그림) + 내장 장면 6개
   - 📚 동화책 그림(2026-12-24): 끝까지 읽은 책의 표지가 그림 목록에 생김(storybook:done). 책 끝의 🧩 단추로 바로 시작(KP.pendingPuzzle = "book:<책id>")
   - 내 작품 화면의 "🧩 퍼즐로" 단추로 바로 그 그림 퍼즐 시작 (KP.pendingPuzzle)
   - 조각은 볼록/오목 탭이 있는 직소 모양, 완성하면 경계선이 스르륵 사라지며 큰 축하
   점토 장면(2026-12-25): 나무 탁자 위 나무 액자와 펠트 쟁반, 옆면이 보이는 도톰한 조각(그림자까지 미리 구워 둠 — 끄는 동안 흐림 계산 없음).
   그림 나라는 점토 장면 10개(CLAY: 이미 있는 배경·친구 그림을 고를 때 그 자리에서 겹쳐 그림, 새 그림 파일 없음).
   점토를 못 쓰는 기기는 예전 SVG 장면 6개. 다 맞추면 빈 쟁반에서 친구가 만세 */
"use strict";
KP.game({
  id: "jigsaw",
  icon: "🧩",
  name: "조각 퍼즐",
  cat: "bigkid",
  levels: 3,
  score: "⭐",
  art: "clay",
  setup(ctx) {
    const U = KP.u,
      A = KP.audio;
    KP.css("jigsaw", `
      .stage.jgTable{background:linear-gradient(rgba(255,240,214,.1),rgba(120,60,10,.12)),url(assets/play-clay/table/wood-count.webp) 50% 50%/cover}
      .jgPal{position:absolute;z-index:3;overflow:hidden;pointer-events:none;border-radius:0 0 22px 22px}
      .jgPal img{position:absolute;left:50%;bottom:-2%;height:min(100%,340px);transform:translate(-50%,110%)}
      .jgTools{padding-top:8px!important;display:flex;gap:clamp(6px,1.4vw,12px);justify-content:center;align-items:center;padding:2px 10px 8px;flex:0 0 auto;flex-wrap:nowrap}
      .jgSize{min-width:clamp(72px,9vw,90px);height:clamp(64px,7.4vw,72px);border-radius:18px;background:linear-gradient(160deg,#fffdf4,#fbe9c8);box-shadow:inset 2px 2px 2px #fff,inset -2px -3px 4px rgba(150,95,35,.25),0 5px 0 #b9803f,3px 9px 8px rgba(70,35,5,.3);transition:transform .08s;display:flex;align-items:center;justify-content:center;padding:6px}
      .jgSize:active,.jgPicBtn:active{transform:translateY(3px) scale(.96)}
      .jgSize.sel{background:linear-gradient(160deg,#fff3a8,#ffc93a);box-shadow:inset 2px 2px 2px #fffbe0,inset -2px -3px 4px rgba(170,110,0,.3),0 5px 0 #c98a00,3px 9px 8px rgba(70,35,5,.3)}
      .jgGrid{display:grid;gap:2px;width:clamp(30px,4.2vw,40px);height:clamp(30px,4.2vw,40px)}
      .jgGrid i{background:#6a76a3;border-radius:2px}
      .jgSize.sel .jgGrid i{background:#2f3a66}
      .jgPicBtn{height:clamp(64px,7.4vw,66px);border-radius:18px;background:linear-gradient(160deg,#fffdf4,#fbe9c8);box-shadow:inset 2px 2px 2px #fff,inset -2px -3px 4px rgba(150,95,35,.25),0 5px 0 #b9803f,3px 9px 8px rgba(70,35,5,.3);display:flex;align-items:center;gap:6px;padding:5px 12px 5px 5px;font-size:clamp(17px,2.4vw,22px)}
      .jgPicBtn img.th{height:100%;aspect-ratio:1;border-radius:12px;object-fit:cover}
      .jgPicBtn .e{font-size:1.4em}
      .stage>.jgBoard{background:none;box-shadow:none;border:0}
      .board .jgSpot{position:absolute;pointer-events:none;border-radius:16px;left:0;top:0}
      .jgPick{position:absolute;inset:0;z-index:20;background:rgba(255,247,227,.97);display:none;flex-direction:column;padding:10px 14px 14px;border-radius:24px}
      .jgPick.on{display:flex;animation:popIn .3s}
      .jgPickTop{display:flex;justify-content:space-between;align-items:center;font-size:clamp(20px,3vw,28px);padding:0 4px 8px}
      .jgPickList{flex:1;min-height:0;overflow-y:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(clamp(100px,16vw,160px),1fr));gap:clamp(10px,1.8vw,18px);grid-auto-rows:max-content;align-content:start;padding:6px;-webkit-overflow-scrolling:touch;touch-action:pan-y}
      .jgTh{position:relative;aspect-ratio:1;border-radius:20px;overflow:hidden;background:#fff;box-shadow:0 6px 0 rgba(47,58,102,.14);border:4px solid #fff}
      .jgTh>img{width:100%;aspect-ratio:1;object-fit:cover;display:block}
      .jgTh .badge img,.jgTh .del img{width:1em;height:1em;display:block}
      .jgTh.add>img{width:52%;height:auto;aspect-ratio:auto}
      .jgTh.cur{border-color:var(--sun)}
      .jgTh.add{display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:clamp(36px,5.4vw,56px);gap:2px;background:#e9f6ff;padding:4px}
      .jgTh.add span{font-size:clamp(17px,2.4vw,22px);color:var(--ocean)}
      .jgTh .del{position:absolute;right:6px;top:6px;width:48px;height:48px;border-radius:50%;background:#fff;font-size:28px;display:none;align-items:center;justify-content:center;box-shadow:0 3px 0 rgba(0,0,0,.15)}
      .jgTh.armed .del{display:flex}
      .jgTh .badge{position:absolute;left:6px;bottom:6px;font-size:26px;line-height:1}
      .jgSec{grid-column:1/-1;font-size:clamp(17px,2.3vw,21px);color:#6a5a3a;padding:6px 4px 0}
      .jgPicBtn .lb{white-space:nowrap}
      @media (max-width:520px){.jgPicBtn .lb{display:none}}
      @media (orientation: portrait) and (max-width: 480px), (orientation: landscape) and (max-height: 500px){.jgPicBtn{flex:0 0 auto;min-width:64px;min-height:64px;padding:5px}.jgPicBtn img.th{width:52px;height:52px;flex:0 0 auto}}
    `);

    /* ---------- 화면 ---------- */
    const tools = U.el("div", "jgTools");
    const board = U.el("div", "board jgBoard");
    const cv = U.el("canvas");
    const spot = U.el("div", "jgSpot");
    // 놓을 곳 표시(힌트 두 번째부터 손가락이 쟁반 조각 → 이 자리로 움직임 — 공용 힌트의 끌기 '놓을 곳' 안내를 캔버스 조각에도)
    const spotTo = U.el("div", "jgSpot");
    spot._kpDragDest = () => spotTo;
    const pick = U.el("div", "jgPick");
    board.append(cv, spot, spotTo);
    ctx.body.classList.add("jgTable");
    ctx.body.append(tools, board, pick);
    ctx.body.style.position = "relative";
    const cx = cv.getContext("2d");

    const sizeBtns = [2, 3, 4].map((n) => {
      const b = U.btn('<div class="jgGrid" style="grid-template-columns:repeat(' + n + ',1fr)">' + "<i></i>".repeat(n * n) + "</div>", "jgSize");
      b.dataset.n = n;
      ctx.tap(b, () => {
        A.sfx("select");
        U.replay(b, "pop");
        ctx.sizePick = n;
        KP.voice.say(["", "", "네 조각!", "아홉 조각!", "열여섯 조각!"][n]);
        ctx.def.next(ctx, true);
      });
      tools.appendChild(b);
      return b;
    });
    const picBtn = U.btn("", "jgPicBtn");
    tools.appendChild(picBtn);
    ctx.tap(picBtn, () => {
      A.sfx("open");
      openPicker();
    });

    /* ---------- 내장 장면 그리기 ---------- */
    const SZ = 800;
    const SCENES = [
      {
        name: "농장",
        em: ["☀️", "🏠", "🌳", "🐄", "🐷", "🐥", "🚜", "🌼"],
        draw(g) {
          sky(g, "#8fd8ff", "#e4f7ff", 0.62);
          cloud(g, 300, 120, 1);
          cloud(g, 560, 230, 0.7);
          g.fillStyle = "#86d36e";
          g.beginPath();
          g.moveTo(0, 470);
          g.quadraticCurveTo(260, 390, 520, 460);
          g.quadraticCurveTo(700, 500, 800, 440);
          g.lineTo(800, 800);
          g.lineTo(0, 800);
          g.fill();
          g.fillStyle = "#6cc257";
          g.fillRect(0, 640, 800, 160);
          E(g, "☀️", 660, 120, 170);
          E(g, "🏠", 190, 400, 230);
          E(g, "🌳", 640, 400, 230);
          E(g, "🐄", 390, 590, 230);
          E(g, "🐷", 650, 680, 170);
          E(g, "🐥", 140, 700, 130);
          E(g, "🌼", 280, 730, 80);
          E(g, "🌼", 500, 760, 70);
        },
      },
      {
        name: "바다",
        em: ["⛵", "☀️", "🐳", "🐠", "🐙", "🦀", "🐬", "🐚"],
        draw(g) {
          sky(g, "#bfeaff", "#e9f8ff", 0.25);
          const sea = g.createLinearGradient(0, 200, 0, 800);
          sea.addColorStop(0, "#38b6ff");
          sea.addColorStop(1, "#1a5fc4");
          g.fillStyle = sea;
          g.fillRect(0, 200, 800, 600);
          g.fillStyle = "rgba(255,255,255,.5)";
          for (let x = 0; x < 800; x += 80) {
            g.beginPath();
            g.arc(x + 40, 205, 40, Math.PI, 0);
            g.fill();
          }
          g.fillStyle = "#f6d68e";
          g.beginPath();
          g.moveTo(0, 720);
          g.quadraticCurveTo(400, 650, 800, 730);
          g.lineTo(800, 800);
          g.lineTo(0, 800);
          g.fill();
          E(g, "☀️", 120, 90, 130);
          E(g, "⛵", 600, 120, 170);
          E(g, "🐳", 250, 360, 250);
          E(g, "🐠", 620, 330, 140);
          E(g, "🐬", 560, 510, 170);
          E(g, "🐙", 230, 610, 180);
          E(g, "🦀", 640, 720, 130);
          E(g, "🐚", 420, 735, 90);
        },
      },
      {
        name: "우주",
        em: ["🌙", "🚀", "🪐", "🛸", "🌍", "⭐"],
        draw(g) {
          sky(g, "#141a4d", "#3b2b80", 1);
          for (let k = 0; k < 120; k++) {
            g.fillStyle = "rgba(255,255,255," + (0.4 + Math.random() * 0.6) + ")";
            g.beginPath();
            g.arc(Math.random() * 800, Math.random() * 800, 1 + Math.random() * 2.5, 0, 7);
            g.fill();
          }
          E(g, "🌙", 650, 140, 190);
          E(g, "🚀", 220, 300, 250, -0.4);
          E(g, "🪐", 590, 460, 220);
          E(g, "🛸", 230, 630, 190);
          E(g, "🌍", 640, 700, 150);
          E(g, "⭐", 420, 170, 80);
          E(g, "⭐", 420, 560, 60);
          E(g, "⭐", 90, 470, 60);
        },
      },
      {
        name: "공룡 나라",
        em: ["🌋", "🦖", "🦕", "🌴", "🥚", "☁️"],
        draw(g) {
          sky(g, "#ffc98a", "#fff1d6", 0.6);
          E(g, "🌋", 590, 270, 300);
          g.fillStyle = "#9fd36a";
          g.beginPath();
          g.moveTo(0, 480);
          g.quadraticCurveTo(400, 420, 800, 490);
          g.lineTo(800, 800);
          g.lineTo(0, 800);
          g.fill();
          g.fillStyle = "#86c257";
          g.fillRect(0, 690, 800, 110);
          E(g, "☁️", 220, 110, 150);
          E(g, "🌴", 110, 360, 230);
          E(g, "🦕", 590, 580, 270);
          E(g, "🦖", 260, 560, 270);
          E(g, "🥚", 430, 730, 100);
          E(g, "🥚", 500, 750, 80);
        },
      },
      {
        name: "자동차 마을",
        em: ["🚒", "🚓", "🚌", "🚁", "☀️", "🌳"],
        draw(g) {
          sky(g, "#9fdcff", "#eaf8ff", 0.6);
          const cols = ["#ff8a80", "#ffd54f", "#81d4fa", "#a5d6a7", "#ce93d8"];
          let x = 0;
          for (let k = 0; x < 800; k++) {
            const w = 110 + (k % 3) * 30,
              h = 200 + ((k * 73) % 160);
            g.fillStyle = cols[k % cols.length];
            g.fillRect(x, 480 - h, w - 8, h);
            g.fillStyle = "rgba(255,255,255,.75)";
            for (let yy = 480 - h + 20; yy < 450; yy += 44) for (let xx = x + 14; xx < x + w - 34; xx += 34) g.fillRect(xx, yy, 20, 24);
            x += w;
          }
          g.fillStyle = "#7cc96b";
          g.fillRect(0, 470, 800, 60);
          g.fillStyle = "#5b6475";
          g.fillRect(0, 530, 800, 270);
          g.fillStyle = "#fff";
          for (let xx = 20; xx < 800; xx += 110) g.fillRect(xx, 660, 60, 12);
          E(g, "☀️", 680, 90, 130);
          E(g, "🚁", 230, 120, 170);
          E(g, "🌳", 740, 440, 120);
          E(g, "🚌", 600, 590, 200);
          E(g, "🚒", 200, 600, 210);
          E(g, "🚓", 420, 730, 160);
        },
      },
      {
        name: "동물원",
        em: ["🦁", "🐘", "🦒", "🐒", "🌴", "🦜", "☀️"],
        draw(g) {
          sky(g, "#b6ecff", "#f2fbff", 0.55);
          g.fillStyle = "#e9c46a";
          g.beginPath();
          g.moveTo(0, 520);
          g.quadraticCurveTo(400, 470, 800, 520);
          g.lineTo(800, 800);
          g.lineTo(0, 800);
          g.fill();
          E(g, "☀️", 110, 100, 130);
          E(g, "🌴", 700, 330, 240);
          E(g, "🦒", 160, 400, 300);
          E(g, "🦜", 640, 150, 120);
          E(g, "🐘", 440, 520, 260);
          E(g, "🦁", 220, 680, 200);
          E(g, "🐒", 640, 680, 180);
        },
      },
    ];
    function sky(g, a, b, frac) {
      const gr = g.createLinearGradient(0, 0, 0, SZ * frac);
      gr.addColorStop(0, a);
      gr.addColorStop(1, b);
      g.fillStyle = gr;
      g.fillRect(0, 0, SZ, SZ);
    }
    function cloud(g, x, y, k) {
      g.fillStyle = "rgba(255,255,255,.95)";
      [[0, 0, 50], [45, -20, 42], [85, 5, 40], [-40, 10, 34]].forEach(([dx, dy, r]) => {
        g.beginPath();
        g.arc(x + dx * k, y + dy * k, r * k, 0, 7);
        g.fill();
      });
    }
    function E(g, em, x, y, size, rot) {
      g.save();
      g.shadowColor = "rgba(0,0,0,.18)";
      g.shadowBlur = 10;
      g.shadowOffsetY = 6;
      KP.drawE(g, em, x, y, size, rot || 0, "flat"); // 예전 장면은 늘 SVG
      g.restore();
    }

    /* ---------- 점토 장면: 이미 있는 배경 + 친구를 겹쳐 그림 ----------
       bg: 배경 파일, crop: [가운데 x, 가운데 y, 한 변](배경 높이 비율), put: [그림, x, 바닥 y, 크기, 좌우 뒤집기, 풀숲] (800 칸 기준) */
    const CL = (n) => "clay/" + n,
      F = (n) => "blocks/f-" + n;
    const CLAY = [
      { name: "농장", bg: "zoo-bg/bg-D-farm.jpg", crop: [0.6, 0.46, 0.92], put: [[CL("tractor"), 610, 420, 210], [CL("cow-face"), 150, 470, 210, 0, 1], [CL("ewe"), 380, 440, 170, 0, 1], [F("dog"), 245, 740, 270], [F("pig-wow"), 545, 735, 260], [CL("chicken"), 725, 610, 150, 0, 1], [CL("front-facing-baby-chick"), 400, 775, 110], [CL("duck"), 85, 765, 130, 1]] },
      { name: "바다", bg: "animals/sea.webp", crop: [0.42, 0.5, 1], put: [[CL("spouting-whale"), 230, 330, 300], [CL("dolphin"), 610, 270, 230], [CL("tropical-fish"), 430, 460, 160], [CL("shark"), 640, 510, 190], [CL("octopus"), 420, 745, 200], [CL("turtle"), 190, 610, 160], [CL("crab"), 640, 750, 160]] },
      { name: "우주", paint: "space", put: [[CL("crescent-moon"), 650, 260, 210], [CL("rocket"), 300, 470, 300], [CL("star"), 420, 160, 90], [CL("star"), 90, 610, 80], [CL("star"), 480, 690, 80], [F("cat-wow"), 610, 790, 210]] },
      { name: "공룡 나라", bg: "play-clay/seasons/summer.jpg", crop: [0.89, 0.5, 1], put: [["blocks/dino-wave", 560, 560, 330], ["egg/nest", 220, 730, 250], ["egg/baby-t-rex", 220, 690, 190], ["egg/nest-front", 220, 730, 250], ["egg/baby-sauropod", 90, 470, 170, 0, 1], ["egg/egg", 420, 750, 110], ["egg/egg", 710, 740, 130]] },
      { name: "자동차 마을", bg: "blocks/bg-l.webp", crop: [0.62, 0.5, 1], paint: "road", put: [[CL("helicopter"), 220, 250, 190], [CL("airplane"), 600, 200, 170], [CL("bus"), 600, 610, 230], [CL("fire-engine"), 220, 620, 240], [CL("police-car"), 610, 780, 210], [CL("automobile"), 230, 785, 200, 1]] },
      { name: "동물원", bg: "zoo-bg/bg-C-zoo.jpg", crop: [0.95, 0.5, 1], put: [[CL("giraffe"), 150, 470, 240, 0, 1], [CL("elephant"), 420, 450, 230, 0, 1], [CL("monkey-face"), 660, 460, 180, 0, 1], [F("lion"), 260, 760, 300], [CL("penguin"), 500, 760, 180], [CL("panda"), 690, 740, 180, 0, 1]] },
      { name: "생일 잔치", bg: "candle/bg.webp", crop: [0.95, 0.5, 1], put: [[F("bear-cheer"), 165, 610, 300], [F("rabbit-cheer"), 640, 610, 300], ["candle/plate", 400, 792, 520], ["candle/big-straw", 400, 750, 340], ["candle/candle2", 400, 552, 90, 0, 0, 1], [CL("wrapped-gift"), 700, 780, 130], [CL("cupcake"), 100, 780, 120]] },
      { name: "눈 나라", bg: "play-clay/seasons/winter.jpg", crop: [0.89, 0.5, 1], put: [[CL("snowman-without-snow"), 400, 600, 350], [CL("penguin"), 150, 740, 230], [F("rabbit-wow"), 640, 770, 270]] },
      { name: "음악 무대", bg: "play-clay/band/bg.jpg", crop: [0.89, 0.5, 1], put: [[F("cat-wow"), 200, 580, 250], [F("dog-wow"), 600, 580, 250], [F("lion-cheer"), 400, 540, 260], ["play-clay/band/drum.png", 400, 690, 200], ["play-clay/band/guitar.png", 190, 700, 160], ["play-clay/band/piano.png", 620, 700, 180]] },
      { name: "피자 가게", bg: "pizza/bg-p.webp", crop: [0.336, 0.36, 0.672], put: [["pizza/lion-yum", 170, 440, 270], ["pizza/elephant-wow", 640, 440, 270], ["pizza/board", 400, 790, 460], [CL("pizza"), 400, 740, 330]] },
    ];
    /* 장면에 쓸 그림 한 장 → 미리 풀어 둔 그림(ImageBitmap). 파일을 받아 화면 밖에서 풀기 때문에 캔버스에 그릴 때 멈칫하지 않음
       (img 로 불러 그리면 그리는 순간 한꺼번에 풀어 느린 태블릿에서 0.1초 넘게 멈춤). 큰 배경이 메모리에 남지 않게 모아 두지 않고 그린 뒤 바로 놓아 줌 */
    const img = (f) => {
      const u = "assets/" + (/\.\w+$/.test(f) ? f : f + ".webp");
      const old = () =>
        new Promise((res) => {
          const im = new Image();
          im.onload = () => res(im);
          im.onerror = () => res(null);
          im.src = u;
        });
      if (!window.createImageBitmap || !window.fetch) return old();
      return fetch(u)
        .then((r) => (r.ok ? r.blob() : Promise.reject()))
        .then((b) => createImageBitmap(b))
        .catch(old);
    };
    const PAINT = {
      space(g) {
        const gr = g.createRadialGradient(260, 200, 60, 400, 400, 640);
        gr.addColorStop(0, "#4a3f9e");
        gr.addColorStop(1, "#171b52");
        g.fillStyle = gr;
        g.fillRect(0, 0, SZ, SZ);
        for (let k = 0; k < 90; k++) {
          g.fillStyle = "rgba(255,248,214," + (0.45 + ((k * 37) % 50) / 100) + ")";
          g.beginPath();
          g.arc((k * 197) % 800, (k * 331 + 60) % 800, 1.4 + (k % 4), 0, 7);
          g.fill();
        }
        // 점토 별나라 둘: 왼쪽 위 빛
        const ball = (x, y, r, a, b) => {
          const q = g.createRadialGradient(x - r * 0.4, y - r * 0.45, r * 0.1, x, y, r);
          q.addColorStop(0, a);
          q.addColorStop(1, b);
          g.fillStyle = q;
          g.beginPath();
          g.arc(x, y, r, 0, 7);
          g.fill();
        };
        ball(170, 690, 95, "#9fe3c0", "#2f8f7c");
        const ring = (from, to) => {
          g.save();
          g.translate(620, 470);
          g.rotate(-0.3);
          g.scale(1, 0.3);
          g.lineWidth = 26;
          g.strokeStyle = "#ffd58a";
          g.beginPath();
          g.arc(0, 0, 135, from, to);
          g.stroke();
          g.restore();
        };
        ring(Math.PI, Math.PI * 2);
        ball(620, 470, 88, "#ffc09a", "#d9663f");
        ring(0, Math.PI);
      },
      road(g) {
        const q = g.createLinearGradient(0, 560, 0, 800);
        q.addColorStop(0, "#8b8f9c");
        q.addColorStop(1, "#666a78");
        g.fillStyle = "#e8cf9a";
        g.fillRect(0, 540, SZ, 260);
        g.fillStyle = q;
        g.fillRect(0, 554, SZ, 246);
        g.fillStyle = "#fff6dd";
        for (let x = 20; x < SZ; x += 130) g.beginPath(), g.ellipse(x + 40, 668, 40, 8, 0, 0, 7), g.fill();
      },
    };
    /** 장면 하나를 800×800 으로 그림 → Promise<canvas> */
    async function clayScene(sc) {
      const [bg, tuft, ...ims] = await Promise.all([sc.bg ? img(sc.bg) : null, img("fruit/grass"), ...sc.put.map((p) => img(p[0]))]);
      const c = document.createElement("canvas");
      c.width = c.height = SZ;
      const g = c.getContext("2d");
      g.imageSmoothingQuality = "high";
      if (bg) {
        const h = bg.height,
          k = Math.min(sc.crop[2] * h, bg.width, h),
          x = Math.max(0, Math.min(bg.width - k, sc.crop[0] * h - k / 2)),
          y = Math.max(0, Math.min(h - k, sc.crop[1] * h - k / 2));
        g.drawImage(bg, x, y, k, k, 0, 0, SZ, SZ);
      }
      if (sc.paint) PAINT[sc.paint](g);
      sc.put.forEach(([f, x, y, size, flip, grass], i) => {
        const im = ims[i];
        if (!im) return;
        const w = im.width >= im.height ? size : (size * im.width) / im.height,
          h = (w * im.height) / im.width;
        // 닿은 자리 그림자 (하늘·바다·우주에 뜬 것은 빼고)
        if (sc.name !== "바다" && sc.name !== "우주" && y > 380 && !/front|candle\/candle/.test(f)) {
          const q = g.createRadialGradient(0, 0, 0, 0, 0, w * 0.52);
          q.addColorStop(0, "rgba(30,30,10,.42)");
          q.addColorStop(0.6, "rgba(30,30,10,.2)");
          q.addColorStop(1, "rgba(30,30,10,0)");
          g.save();
          g.translate(x + w * 0.06, y - h * (/^clay/.test(f) ? 0.09 : 0.03)); // 공용 소품은 그림 아래에 여백이 있음
          g.scale(1, 0.24);
          g.fillStyle = q;
          g.fillRect(-w, -w, w * 2, w * 2);
          g.restore();
        }
        g.save();
        g.translate(x, y - h / 2);
        if (flip) g.scale(-1, 1);
        g.drawImage(im, -w / 2, -h / 2, w, h);
        g.restore();
        if (grass && tuft) [-0.3, 0.28].forEach((d, j) => g.drawImage(tuft, x + d * w - w * 0.36, y - w * 0.25 + j * 4, w * 0.72, w * 0.36));
      });
      // 여기서 한 번 실제로 그려 두고(캔버스는 읽을 때 한꺼번에 그림) 한 박자 쉼 → 조각 만들기와 한 장면에 몰리지 않게
      try {
        g.getImageData(0, 0, 1, 1);
      } catch (e) {}
      new Set([bg, tuft, ...ims]).forEach((b) => b && b.close && b.close());
      await new Promise((r) => setTimeout(r, 0));
      return c;
    }
    const mini = (c) => {
      const t = document.createElement("canvas");
      t.width = t.height = 220;
      t.getContext("2d").drawImage(c, 0, 0, 220, 220);
      return t.toDataURL("image/jpeg", 0.8);
    };
    function clayPic(sc) {
      const o = { id: "scene:" + sc.name, kind: "scene", name: sc.name, src: null, thumb: "" };
      o.load = () =>
        o.src
          ? Promise.resolve(o)
          : clayScene(sc).then((c) => {
              o.src = c;
              return o;
            });
      // 작은 그림은 쓸 때 만듦 — 큰 그림을 그린 바로 그 순간에 같이 만들면 여는 순간이 멈칫함
      o.mini = () => o.thumb || (o.src ? (o.thumb = mini(o.src)) : "");
      return o;
    }

    ctx.pics = [];
    ctx.picIdx = 0;
    const BLANK = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
    const thumbOf = (p) => (p.kind === "book" ? p.thumb : KP.safeImg(p.thumb)); // 책 표지는 앱 안 파일 (safeImg 는 data: 그림만 통과)
    const allEm = SCENES.flatMap((s) => s.em);
    const useClay = KP.clayAll("🐻");
    ctx.picsReady = (useClay ? Promise.resolve() : KP.loadE(allEm, "flat")).then(async () => {
      if (useClay) CLAY.forEach((sc) => ctx.pics.push(clayPic(sc)));
      else SCENES.forEach((sc) => {
        const c = document.createElement("canvas");
        c.width = c.height = SZ;
        sc.draw(c.getContext("2d"));
        ctx.pics.push({ id: "scene:" + sc.name, kind: "scene", name: sc.name, src: c, thumb: c.toDataURL("image/jpeg", 0.7) });
      });
      const photos = (await KP.db.all("photos")).filter((p) => p.kind === "jigsaw");
      for (const p of photos) ctx.pics.push(await photoPic(p));
    });
    /** 내 작품(4:3 등)은 잘리지 않게 흰 종이 가운데에 맞춰 정사각형으로 — 고를 때 만듦(메모리 절약) */
    function artPic(m) {
      const o = { id: "art:" + m.id, kind: "art", name: "내 작품", src: null, thumb: "", meta: m }; // 목록은 가벼운 색인(KP.works), 큰 그림은 고를 때만 읽음
      o.load = () =>
        o.src
          ? Promise.resolve(o)
          : new Promise((res) => {
              const im = new Image();
              im.onload = () => {
                const c = document.createElement("canvas");
                c.width = c.height = SZ;
                const g = c.getContext("2d");
                g.fillStyle = "#fffdf6";
                g.fillRect(0, 0, SZ, SZ);
                const k = Math.min(SZ / im.width, SZ / im.height);
                g.drawImage(im, (SZ - im.width * k) / 2, (SZ - im.height * k) / 2, im.width * k, im.height * k);
                o.src = c;
                if (!o.thumb) {
                  const t = document.createElement("canvas"); // '그림 바꾸기' 단추에 보일 작은 그림
                  t.width = t.height = 160;
                  t.getContext("2d").drawImage(c, 0, 0, 160, 160);
                  o.thumb = t.toDataURL("image/jpeg", 0.8);
                }
                res(o);
              };
              im.onerror = () => res(null);
              KP.db.get("art", m.id).then((a) => {
                const u = a && KP.safeImg(a.img);
                if (u) im.src = u;
                else res(null);
              });
            });
      return o;
    }
    /** 내 작품 목록 새로 고침 (다른 놀이에서 새로 저장했을 수 있음) */
    ctx.jgRefreshArt = async () => {
      let arts = [];
      try {
        arts = (await KP.works.metas()).filter((x) => x.kind !== "zoo");
      } catch (e) {}
      const have = new Set(ctx.pics.filter((p) => p.kind === "art").map((p) => p.id));
      const ids = new Set(arts.map((a) => "art:" + a.id));
      const cur = ctx.pics[ctx.picIdx];
      ctx.pics = ctx.pics.filter((p) => p.kind !== "art" || ids.has(p.id)); // 지운 작품 빼기
      [...arts].reverse().forEach((a) => !have.has("art:" + a.id) && ctx.pics.push(artPic(a)));
      const i = cur ? ctx.pics.indexOf(cur) : -1;
      ctx.picIdx = i >= 0 ? i : 0;
    };
    /** 동화책 표지(4:3)는 가운데를 정사각형으로 잘라 씀 — 고를 때 만듦 */
    function bookPic(b) {
      const o = { id: "book:" + b.id, kind: "book", name: b.title, src: null, thumb: "assets/books/" + b.id + "/t.webp" };
      o.load = () =>
        o.src
          ? Promise.resolve(o)
          : new Promise((res) => {
              const im = new Image();
              im.onload = () => {
                const c = document.createElement("canvas");
                c.width = c.height = SZ;
                const k = Math.max(SZ / im.width, SZ / im.height);
                c.getContext("2d").drawImage(im, (SZ - im.width * k) / 2, (SZ - im.height * k) / 2, im.width * k, im.height * k);
                o.src = c;
                res(o);
              };
              im.onerror = () => res(null);
              im.src = "assets/books/" + b.id + "/00.webp";
            });
      return o;
    }
    /** 읽은 책만 목록에 (want: 방금 책에서 🧩 를 누른 그림) */
    ctx.jgRefreshBooks = (want) => {
      const done = KP.store.get("storybook:done", {}) || {};
      (KP.BOOKS || []).forEach((b) => {
        const id = "book:" + b.id;
        if ((done[b.id] || id === want) && !ctx.pics.some((p) => p.id === id)) ctx.pics.push(bookPic(b));
      });
    };
    function photoPic(p) {
      return new Promise((res) => {
        const im = new Image();
        const o = { id: p.id, kind: "photo", name: "내 사진", src: im, thumb: p.img };
        im.onload = () => res(o);
        im.onerror = () => res(o);
        im.src = p.img;
      });
    }

    /* ---------- 그림 고르기 ---------- */
    // 이름까지 녹음이 있으면 "농장 퍼즐!", 없으면 "퍼즐!"
    const sceneSay = (n) => (!KP.voice._natUrls || KP.voice._natUrls(n + " 퍼즐!") ? n + " 퍼즐!" : "퍼즐!");
    async function openPicker() {
      await ctx.jgRefreshArt();
      if (!ctx._active) return;
      ctx.jgRefreshBooks();
      pick.innerHTML = "";
      const top = U.el("div", "jgPickTop", "<span>" + KP.Ef("🖼️") + " 어떤 그림으로 할까요?</span>");
      const close = U.btn(KP.ui("close", "✖️"), "barBtn");
      ctx.tap(close, () => {
        A.sfx("back");
        pick.classList.remove("on");
      });
      top.appendChild(close);
      const list = U.el("div", "jgPickList");
      const add = U.el("button", "jgTh add", KP.ui("camera", "📷") + "<span>내 사진</span>");
      ctx.tap(add, async () => {
        A.sfx("tap");
        const got = await KP.pickPhotos(false, 800);
        if (!got || !got.length) return;
        if (!ctx._active) return;
        const rec = { id: KP.newId(), kind: "jigsaw", img: got[0], t: Date.now() };
        const saved = await KP.db.put("photos", rec);
        if (saved === false) KP.toast("사진을 저장하지 못했어요. 이번에만 쓸 수 있어요.");
        KP.persist && KP.persist();
        const p = await photoPic(rec);
        ctx.pics.push(p);
        pick.classList.remove("on");
        ctx.picIdx = ctx.pics.length - 1;
        KP.voice.say("내 사진 퍼즐이에요!");
        ctx.def.next(ctx, true);
      });
      list.appendChild(add);
      const SEC = { photo: KP.Ef("📷") + " 내 사진", art: KP.Ef("🎨") + " 내가 그린 그림", book: KP.Ef("📚") + " 읽은 동화책", scene: KP.Ef("🖼️") + " 그림 나라" };
      const order = ["photo", "art", "book", "scene"];
      const sorted = ctx.pics.map((p, k) => [p, k]).sort((a, b) => order.indexOf(a[0].kind) - order.indexOf(b[0].kind) || a[1] - b[1]);
      let lastKind = "";
      const thumbs = [];
      sorted.forEach(([p, k]) => {
        if (p.kind !== lastKind) {
          lastKind = p.kind;
          if (p.kind !== "photo") list.appendChild(U.el("div", "jgSec", SEC[p.kind]));
        }
        const th = U.el("button", "jgTh" + (k === ctx.picIdx ? " cur" : ""), '<img src="' + (thumbOf(p) || BLANK) + '" alt="" draggable="false">');
        if (p.kind === "photo") {
          th.appendChild(U.el("span", "badge", KP.Ef("📷")));
          // 어른용: 1초 꾹 누르면 지우기 버튼
          const del = U.el("span", "del", KP.ui("trash", "🗑️"));
          th.appendChild(del);
          let hold = 0;
          th.addEventListener("pointerdown", () => (hold = setTimeout(() => (th.classList.add("armed"), A.sfx("pop")), 1000)));
          ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => th.addEventListener(ev, () => clearTimeout(hold)));
          del.addEventListener("click", async (e) => {
            e.stopPropagation();
            // 지우기에 실패하면(false) 목록에서 빼지 않음 — 다음에 열면 다시 나타나는 일 방지
            if ((await KP.db.del("photos", p.id)) === false) {
              th.classList.remove("armed");
              return KP.toast("지우지 못했어요. 다시 해 주세요.");
            }
            const i = ctx.pics.indexOf(p);
            ctx.pics.splice(i, 1);
            if (ctx.picIdx >= ctx.pics.length) ctx.picIdx = 0;
            A.sfx("whoosh");
            openPicker();
          });
        }
        if (p.kind === "art") {
          th.appendChild(U.el("span", "badge", KP.Ef("🎨")));
          if (!p.thumb)
            KP.works.thumb(p.meta).then((u) => {
              if (!(p.thumb = KP.safeImg(u))) return th.remove(); // 그림이 없는 작품은 목록에서 뺌
              th.firstChild.src = p.thumb;
            });
        }
        // 점토 장면의 작은 그림은 그림 고르기를 처음 열 때 하나씩 만듦 (큰 그림은 지금 맞추는 것만 남김)
        if (p.kind === "scene" && !p.thumb) thumbs.push([p, th.firstChild]);
        ctx.tap(th, () => {
          if (th.classList.contains("armed")) return;
          A.sfx("select");
          ctx.picIdx = k;
          pick.classList.remove("on");
          KP.voice.say(p.kind === "photo" ? "내 사진 퍼즐!" : p.kind === "art" ? "내가 그린 그림 퍼즐!" : p.kind === "book" ? "동화책 퍼즐!" : sceneSay(p.name));
          ctx.def.next(ctx, true);
        });
        list.appendChild(th);
      });
      pick.append(top, list);
      pick.classList.add("on");
      for (const [p, el] of thumbs) {
        if (!ctx._active || !el.isConnected) return;
        const had = p.src;
        await p.load();
        await ctx.wait(30);
        if (!ctx._active) return;
        el.src = p.mini();
        if (!had && st.img !== p.src) p.src = null;
        await ctx.wait(20);
      }
    }
    ctx.jgClosePicker = () => pick.classList.remove("on");

    /* ---------- 조각 모양 ---------- */
    // 탭(볼록) 모양: 가장자리 방향 u(0..1), 바깥 방향 v(칸 크기 비율)
    const TAB = [
      ["L", 0.34, 0],
      ["C", 0.4, 0, 0.43, 0.04, 0.4, 0.1],
      ["C", 0.35, 0.2, 0.42, 0.28, 0.5, 0.28],
      ["C", 0.58, 0.28, 0.65, 0.2, 0.6, 0.1],
      ["C", 0.57, 0.04, 0.6, 0, 0.66, 0],
      ["L", 1, 0],
    ];
    const PADR = 0.32; // 조각 그림 여백(탭이 튀어나올 자리)
    function piecePath(pc, s) {
      const p = new Path2D();
      const C = [[0, 0], [s, 0], [s, s], [0, s]];
      const NRM = [[0, -1], [1, 0], [0, 1], [-1, 0]];
      p.moveTo(0, 0);
      for (let e = 0; e < 4; e++) {
        const [ax, ay] = C[e],
          [bx, by] = C[(e + 1) % 4],
          [nx, ny] = NRM[e],
          t = pc.edges[e];
        const m = (u, v) => [ax + (bx - ax) * u + nx * s * v * t, ay + (by - ay) * u + ny * s * v * t];
        if (!t) {
          p.lineTo(bx, by);
          continue;
        }
        for (const sg of TAB) {
          if (sg[0] === "L") p.lineTo(...m(sg[1], sg[2]));
          else p.bezierCurveTo(...m(sg[1], sg[2]), ...m(sg[3], sg[4]), ...m(sg[5], sg[6]));
        }
      }
      p.closePath();
      return p;
    }

    /* ---------- 상태 · 배치 ---------- */
    let W = 0,
      H = 0;
    const st = (ctx.jg = { pieces: [], n: 2, ready: false });
    function fit() {
      const d = Math.min(devicePixelRatio || 1, 2);
      W = board.clientWidth;
      H = board.clientHeight;
      if (!W || !H) return;
      cv.width = W * d;
      cv.height = H * d;
      cx.setTransform(d, 0, 0, d, 0, 0);
      lastSig = ""; // 크기를 다시 넣으면 그림이 지워지므로 다음 장면은 꼭 다시 그림
      if (st.ready) layout(true);
    }
    ctx.jgFit = fit;
    addEventListener("resize", () => ctx._active && fit());

    function layout(keep) {
      const n = st.n;
      const land = W >= H * 1.05;
      const gap = 14;
      let F;
      if (land) {
        F = Math.min(H - gap * 2, W * 0.56);
        st.fx = gap + Math.max(0, (W * 0.58 - F) / 2);
        st.fy = (H - F) / 2;
        st.tray = { x: st.fx + F + gap, y: gap, w: W - (st.fx + F + gap) - gap, h: H - gap * 2 };
      } else {
        // 세로 화면: 3×3 이상은 그림 판을 조금 줄이고(56% → 48%) 쟁반을 넓혀 쟁반 조각을 크게 (폰 3단계 조각이 42~58px 로 작았음)
        F = Math.min(W - gap * 2, H * (n >= 3 && W < 600 ? 0.48 : 0.56));
        st.fx = (W - F) / 2;
        st.fy = gap;
        st.tray = { x: gap, y: st.fy + F + gap, w: W - gap * 2, h: H - (st.fy + F + gap) - gap };
      }
      st.F = F;
      const s = (st.s = F / n);
      // 조각 그림 만들기
      const pad = s * PADR,
        full = s + pad * 2,
        d = Math.min(devicePixelRatio || 1, 2);
      st.pieces.forEach((pc) => {
        pc.path = piecePath(pc, s);
        const mk = (fn) => {
          const c = document.createElement("canvas");
          c.width = c.height = Math.ceil(full * d);
          const g = c.getContext("2d");
          g.setTransform(d, 0, 0, d, 0, 0);
          g.translate(pad, pad);
          g.lineJoin = "round";
          fn(g);
          return c;
        };
        const face = (g) => {
          g.save();
          g.clip(pc.path);
          g.drawImage(st.img, -pc.i * s, -pc.j * s, F, F);
          g.restore();
        };
        // 판에 끼운 조각: 그림 + 얇은 경계선 — 끼울 때 만듦(cvOf). 처음부터 다 만들면 여는 순간 캔버스가 조각 수만큼 더 늘어 멈칫함
        pc.cv = null;
        pc.mkCv = () =>
          mk((g) => {
            face(g);
            g.strokeStyle = "rgba(255,255,255,.7)";
            g.lineWidth = 3;
            g.stroke(pc.path);
            g.strokeStyle = "rgba(60,50,40,.45)";
            g.lineWidth = 1.4;
            g.stroke(pc.path);
          });
        // 쟁반 조각: 나무색 옆면 → 그림 → 둥근 모서리 빛(왼쪽 위 밝게, 오른쪽 아래 어둡게)
        const th = U.clamp(s * 0.05, 3, 9);
        pc.cvL = mk((g) => {
          g.fillStyle = g.strokeStyle = "#b98549";
          g.lineWidth = 2;
          for (let q = th; q > 0; q--) {
            g.save();
            g.translate(q * 0.35, q);
            g.fill(pc.path);
            if (q === th) g.stroke(pc.path);
            g.restore();
          }
          face(g);
          g.save();
          g.clip(pc.path);
          const w = U.clamp(s * 0.045, 3, 7);
          g.lineWidth = w;
          g.translate(-w * 0.35, -w * 0.4);
          g.strokeStyle = "rgba(70,35,10,.36)";
          g.stroke(pc.path);
          g.translate(w * 0.8, w * 0.9);
          g.strokeStyle = "rgba(255,255,255,.62)";
          g.stroke(pc.path);
          g.restore();
          g.strokeStyle = "rgba(80,50,25,.4)";
          g.lineWidth = 1.2;
          g.stroke(pc.path);
        });
        // 그림자도 미리 한 번만 (작은 캔버스를 늘려 그려 부드럽게)
        pc.sh = document.createElement("canvas");
        pc.sh.width = pc.sh.height = 48;
        const sg = pc.sh.getContext("2d");
        sg.setTransform(48 / full, 0, 0, 48 / full, 0, 0);
        sg.translate(pad, pad);
        sg.fillStyle = "rgba(70,35,8,.5)";
        sg.fill(pc.path);
        pc.full = full;
        pc.cx = st.fx + (pc.i + 0.5) * s;
        pc.cy = st.fy + (pc.j + 0.5) * s;
      });
      // 바구니(쟁반) 자리
      const T = st.tray,
        loose = st.pieces.filter((p) => !p.placed);
      const cnt = st.pieces.length;
      let best = { c: 0, cols: 1, rows: 1 };
      for (let cols = 1; cols <= cnt; cols++) {
        const rows = Math.ceil(cnt / cols);
        const c = Math.min(T.w / cols, T.h / rows);
        if (c > best.c) best = { c, cols, rows };
      }
      // 쟁반 조각 크기: 조각 몸통(s)만 보면 탭(튀어나온 부분)끼리 겹침 → 탭 몫(PADR)까지 넣어 계산
      // (탭은 조각마다 들쭉날쭉이라 양쪽 다 튀어나오는 일은 드물어 full 전체 대신 s×(1+PADR))
      st.ts = Math.min(1, (best.c * 0.9) / (s * (1 + PADR)));
      const slots = [];
      for (let k = 0; k < cnt; k++) {
        const col = k % best.cols,
          row = Math.floor(k / best.cols);
        slots.push({
          x: T.x + (T.w - best.c * best.cols) / 2 + (col + 0.5) * best.c,
          y: T.y + (T.h - best.c * best.rows) / 2 + (row + 0.5) * best.c,
        });
      }
      // 4×4 이상은 테두리 조각을 쟁반 앞쪽(위·왼쪽)에 — 가장자리부터 맞추면 쉬워서 한 판이 짧아짐
      const edge = (p) => p.i === 0 || p.j === 0 || p.i === n - 1 || p.j === n - 1;
      const order = keep ? loose : n >= 4 ? U.shuffle(loose.filter(edge)).concat(U.shuffle(loose.filter((p) => !edge(p)))) : U.shuffle([...loose]);
      order.forEach((pc, k) => {
        const sl = slots[k];
        pc.hx = sl.x + U.randf(-0.06, 0.06) * best.c;
        pc.hy = sl.y + U.randf(-0.06, 0.06) * best.c;
        if (!keep || !pc.moved) {
          pc.x = pc.hx;
          pc.y = pc.hy;
        } else {
          pc.x = U.clamp(pc.x, 0, W);
          pc.y = U.clamp(pc.y, 0, H);
        }
        pc.sc = st.ts;
        pc.tsc = st.ts;
      });
      st.pieces.filter((p) => p.placed).forEach((pc) => {
        pc.x = pc.tx = pc.cx;
        pc.y = pc.ty = pc.cy;
        pc.sc = pc.tsc = 1;
      });
      drawBack();
      lastSig = "";
      if (st.done) palAt();
    }

    /* 탁자 위 나무 액자(파인 자리에 흐린 밑그림)와 펠트 쟁반 — 크기가 바뀔 때만 한 번 그림 */
    let back = null,
      grain = null;
    function drawBack() {
      const d = cv.width / W;
      back = document.createElement("canvas");
      back.width = cv.width;
      back.height = cv.height;
      const g = back.getContext("2d");
      g.setTransform(d, 0, 0, d, 0, 0);
      const box = (x, y, w, h, r) => {
        g.beginPath();
        g.moveTo(x + r, y);
        g.arcTo(x + w, y, x + w, y + h, r);
        g.arcTo(x + w, y + h, x, y + h, r);
        g.arcTo(x, y + h, x, y, r);
        g.arcTo(x, y, x + w, y, r);
        g.closePath();
      };
      const tex = () => {
        if (!grain || !grain.naturalWidth) return;
        g.fillStyle = g.createPattern(grain, "repeat");
        g.fill();
      };
      const { fx, fy, F } = st,
        T = st.tray,
        m = 12;
      // 쟁반
      const slab = (x, y, w, h, r, top, edge, dy) => {
        g.save();
        g.shadowColor = "rgba(70,35,5,.42)";
        g.shadowBlur = 14 * d;
        g.shadowOffsetX = 5 * d;
        g.shadowOffsetY = 9 * d;
        g.fillStyle = edge;
        box(x, y + dy, w, h, r);
        g.fill();
        g.restore();
        g.fillStyle = top;
        box(x, y, w, h, r);
        g.fill();
      };
      slab(T.x, T.y, T.w, T.h - 5, 24, "#a9dccb", "#74b29d", 5);
      tex();
      g.strokeStyle = "rgba(255,255,255,.55)";
      g.lineWidth = 3;
      box(T.x + 2, T.y + 2, T.w - 4, T.h - 9, 22);
      g.stroke();
      g.setLineDash([12, 9]);
      g.strokeStyle = "rgba(255,253,240,.85)";
      box(T.x + 9, T.y + 9, T.w - 18, T.h - 23, 17);
      g.stroke();
      g.setLineDash([]);
      // 액자
      const wd = g.createLinearGradient(fx - m, fy - m, fx + F + m, fy + F + m);
      wd.addColorStop(0, "#f0bd7a");
      wd.addColorStop(0.5, "#d9974f");
      wd.addColorStop(1, "#bd7836");
      slab(fx - m, fy - m, F + m * 2, F + m * 2 - 5, 16, wd, "#8f5522", 5);
      tex();
      g.strokeStyle = "rgba(255,238,205,.75)";
      g.lineWidth = 2.5;
      box(fx - m + 2, fy - m + 2, F + m * 2 - 4, F + m * 2 - 9, 14);
      g.stroke();
      // 파인 자리
      g.fillStyle = "#fffaf0";
      g.fillRect(fx, fy, F, F);
      g.globalAlpha = st.n === 2 ? 0.36 : 0.28;
      g.drawImage(st.img, fx, fy, F, F);
      g.globalAlpha = 1;
      [[0, 0, F, 9, 0, 9], [0, 0, 9, F, 9, 0]].forEach(([x, y, w, h, gx, gy]) => {
        const q = g.createLinearGradient(fx, fy, fx + gx, fy + gy);
        q.addColorStop(0, "rgba(90,50,15,.42)");
        q.addColorStop(1, "rgba(90,50,15,0)");
        g.fillStyle = q;
        g.fillRect(fx + x, fy + y, w, h);
      });
    }
    const gr0 = new Image();
    gr0.onload = () => {
      grain = gr0;
      if (st.ready && ctx._active) drawBack(), (lastSig = "");
    };
    gr0.src = "assets/play-clay/table/clay-tile.webp";

    const cvOf = (pc) => pc.cv || (pc.cv = pc.mkCv());
    /* ---------- 그리기 ---------- */
    // 바뀐 게 없으면 다시 그리지 않음 (그림자 그리기가 무거워 가만히 있어도 저가 태블릿이 버벅임)
    let lastSig = "";
    function draw(now, dt) {
      if (!W || !st.ready) return;
      const moving = st.done || st.order.some((pc) => pc.anim || pc.flash > 0 || Math.abs(pc.tsc - pc.sc) > 1e-3);
      const sig = moving ? "" : [cv.width, cv.height, W, H, st.fx, st.fy, st.F, st.drag ? st.drag.i + "," + st.drag.j : "-"].concat(st.order.map((pc) => pc.x + "," + pc.y + "," + pc.sc + (pc.placed ? "p" : ""))).join("|");
      if (sig && sig === lastSig) return;
      lastSig = sig;
      cx.clearRect(0, 0, W, H);
      const { fx, fy, F, s } = st;
      if (back) cx.drawImage(back, 0, 0, W, H);
      cx.save();
      cx.translate(fx, fy);
      cx.strokeStyle = "rgba(90,55,20,.4)";
      cx.lineWidth = 2;
      cx.setLineDash([6, 6]);
      st.pieces.forEach((pc) => {
        if (pc.placed) return;
        cx.save();
        cx.translate(pc.i * s, pc.j * s);
        cx.stroke(pc.path);
        cx.restore();
      });
      cx.restore();
      // 조각 (움직임 보간)
      const k = Math.min(1, dt * 14);
      for (const pc of st.order) {
        if (pc.anim) {
          pc.x += (pc.tx - pc.x) * k;
          pc.y += (pc.ty - pc.y) * k;
          if (Math.hypot(pc.tx - pc.x, pc.ty - pc.y) < 0.6) {
            pc.x = pc.tx;
            pc.y = pc.ty;
            pc.anim = false;
          }
        }
        pc.sc += (pc.tsc - pc.sc) * k;
        if (st.done && pc.placed) continue;
        const size = pc.full * pc.sc;
        if (!pc.placed || pc.anim) {
          const o = (pc === st.drag ? 0.11 : 0.045) * st.s * pc.sc;
          cx.drawImage(pc.sh, pc.x - size / 2 + o * 0.7, pc.y - size / 2 + o * 1.5, size, size);
        }
        cx.drawImage(pc.placed && !pc.anim ? cvOf(pc) : pc.cvL, pc.x - size / 2, pc.y - size / 2, size, size);
        if (pc.flash > 0) {
          pc.flash -= dt * 2;
          cx.save();
          cx.globalAlpha = Math.max(0, pc.flash) * 0.6;
          cx.translate(pc.x - (s * pc.sc) / 2, pc.y - (s * pc.sc) / 2);
          cx.scale(pc.sc, pc.sc);
          cx.fillStyle = "#fff";
          cx.fill(pc.path);
          cx.restore();
        }
      }
      // 완성: 경계선이 사라지며 온전한 그림으로
      if (st.done) {
        const a = Math.min(1, (now - st.doneAt) / 900);
        st.order.forEach((pc) => {
          if (!pc.placed) return;
          const size = pc.full;
          cx.globalAlpha = 1 - a;
          cx.drawImage(cvOf(pc), pc.x - size / 2, pc.y - size / 2, size, size);
        });
        cx.globalAlpha = a;
        cx.drawImage(st.img, fx, fy, F, F);
        cx.globalAlpha = 1;
        // 반짝 지나가기
        const sw = ((now - st.doneAt) / 1200) % 1.6;
        if (sw < 1) {
          cx.save();
          cx.beginPath();
          cx.rect(fx, fy, F, F);
          cx.clip();
          const gx = fx - F * 0.3 + sw * F * 1.6;
          const gr = cx.createLinearGradient(gx - F * 0.15, fy, gx + F * 0.15, fy + F * 0.2);
          gr.addColorStop(0, "rgba(255,255,255,0)");
          gr.addColorStop(0.5, "rgba(255,255,255,.55)");
          gr.addColorStop(1, "rgba(255,255,255,0)");
          cx.fillStyle = gr;
          cx.fillRect(fx, fy, F, F);
          cx.restore();
        }
      }
      // 힌트 자리 표시
      const hp = st.order.find((p) => !p.placed);
      if (hp) {
        spot.style.left = hp.x + "px";
        spot.style.top = hp.y + "px";
        spot.style.width = spot.style.height = s * hp.sc + "px";
        spot.style.margin = (-s * hp.sc) / 2 + "px 0 0 " + (-s * hp.sc) / 2 + "px";
        spotTo.style.left = hp.cx + "px";
        spotTo.style.top = hp.cy + "px";
        spotTo.style.width = spotTo.style.height = s + "px";
        spotTo.style.margin = -s / 2 + "px 0 0 " + -s / 2 + "px";
      }
    }
    ctx.jgDraw = draw;
    ctx.jgLayout = layout;

    /* ---------- 손가락 ---------- */
    const P = (e) => {
      const r = cv.getBoundingClientRect();
      return { x: ((e.clientX - r.left) * W) / r.width, y: ((e.clientY - r.top) * H) / r.height };
    };
    let pid = null,
      off = { x: 0, y: 0 },
      lastTalk = 0;
    cv.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      A.unlock();
      if (!st.ready || st.done || pid !== null) return;
      const q = P(e);
      for (let k = st.order.length - 1; k >= 0; k--) {
        const pc = st.order[k];
        if (pc.placed) continue;
        const half = (st.s * pc.sc) / 2 + st.s * 0.12 * pc.sc;
        if (Math.abs(q.x - pc.x) <= half && Math.abs(q.y - pc.y) <= half) {
          pid = e.pointerId;
          try {
            cv.setPointerCapture(pid);
          } catch (_) {}
          st.drag = pc;
          pc.anim = false;
          pc.tsc = 1;
          off = { x: pc.x - q.x, y: pc.y - q.y };
          // 확대될 때 손가락 아래에 머물도록
          off.x /= Math.max(pc.sc, 0.01);
          off.y /= Math.max(pc.sc, 0.01);
          st.order.splice(k, 1);
          st.order.push(pc);
          A.sfx("pick");
          return;
        }
      }
    });
    cv.addEventListener("pointermove", (e) => {
      if (e.pointerId !== pid || !st.drag) return;
      e.preventDefault();
      const q = P(e),
        pc = st.drag;
      pc.x = q.x + off.x * pc.sc;
      pc.y = q.y + off.y * pc.sc;
      pc.moved = true;
    });
    const up = (e) => {
      if (e.pointerId !== pid) return;
      pid = null;
      const pc = st.drag;
      st.drag = null;
      if (!pc) return;
      const near = Math.hypot(pc.x - pc.cx, pc.y - pc.cy) < st.s * 0.42;
      const inFrame = pc.x > st.fx && pc.x < st.fx + st.F && pc.y > st.fy && pc.y < st.fy + st.F;
      if (near) {
        pc.placed = true;
        pc.tx = pc.cx;
        pc.ty = pc.cy;
        pc.anim = true;
        pc.tsc = 1;
        pc.flash = 1;
        // 맞춘 조각은 아래층으로
        st.order.splice(st.order.indexOf(pc), 1);
        st.order.unshift(pc);
        A.sfx("snap");
        const left = st.pieces.filter((p) => !p.placed).length;
        if (left === 0) finish();
        else {
          if (Math.random() < 0.5) KP.voice.say(U.pick(["딱 맞아요!", "좋아요!", "맞았다!"])) // ("착!"은 자연 음성이 없어 뺌);
          setHint();
        }
      } else if (inFrame) {
        // 다른 자리: 부드럽게 쟁반으로 돌아가기
        pc.tx = pc.hx;
        pc.ty = pc.hy;
        pc.anim = true;
        pc.tsc = st.ts;
        pc.moved = false;
        A.sfx("boing");
        // 틀린 자리: 가벼운 실수로 기록(열쇠 별은 1번까지 봐줌, 조각 퍼즐은 이리저리 대 보는 게 자연스러워 단계는 안 내림)
        const now = performance.now();
        let msg = null;
        if (now - lastTalk > 3500) {
          lastTalk = now;
          msg = U.pick(["여기는 아니에요. 흐린 그림을 잘 봐요!", "다른 자리일까? 다시 해 봐요!", "아깝다! 그림이 이어지는 곳을 찾아봐요."]);
        }
        ctx.miss(null, msg, { soft: true });
      } else {
        // 쟁반 위: 놓은 자리에 그대로
        pc.hx = U.clamp(pc.x, st.s * 0.3, W - st.s * 0.3);
        pc.hy = U.clamp(pc.y, st.s * 0.3, H - st.s * 0.3);
        pc.tx = pc.hx;
        pc.ty = pc.hy;
        pc.anim = true;
        pc.tsc = st.ts;
        A.sfx("drop");
      }
    };
    cv.addEventListener("pointerup", up);
    cv.addEventListener("pointercancel", up);

    function setHint() {
      ctx.hint(() => spot, "조각을 끌어서 그림 자리에 맞춰 봐요!");
    }
    ctx.jgSetHint = setHint;

    /* 다 맞추면 빈 쟁반에서 친구가 쑥 올라와 만세 (다음 판을 차릴 때 치움) */
    let pal = null;
    function palAt() {
      if (pal) Object.assign(pal.style, { left: st.tray.x + "px", top: st.tray.y + "px", width: st.tray.w + "px", height: st.tray.h - 5 + "px" });
    }
    ctx.jgPalOff = () => {
      if (pal) pal.remove();
      pal = null;
    };
    async function palUp() {
      ctx.jgPalOff();
      const w = (pal = U.el("div", "jgPal"));
      const im = U.el("img");
      im.alt = "";
      im.src = "assets/blocks/f-" + U.pick(["bear", "cat", "dog", "lion", "pig", "rabbit"]) + "-cheer.webp";
      w.appendChild(im);
      palAt();
      board.appendChild(w);
      try {
        im.decode && (await im.decode());
      } catch (e) {}
      if (pal !== w || !ctx._active) return;
      const m = (y, r, a, b) => ({ transform: "translate(-50%," + y + "%) rotate(" + r + "deg) scale(" + a + "," + b + ")" });
      if (!im.animate) return void (im.style.transform = "translate(-50%,0)");
      A.sfx("boing");
      im.animate([m(110, 0, 1, 1), m(-8, 0, 0.93, 1.1), m(4, 0, 1.08, 0.92), m(0, 0, 1, 1), m(-9, -6, 1, 1), m(0, 0, 1.05, 0.95), m(-9, 6, 1, 1), m(0, 0, 1, 1)], { duration: 1500, easing: "ease-out", fill: "forwards" });
    }

    async function finish() {
      st.done = true;
      st.doneAt = performance.now() + 250;
      ctx.hint(null);
      await ctx.wait(450);
      A.sfx("sparkle");
      palUp();
      const said = KP.voice.say("와! 그림이 완성됐어요!");
      ctx.score.add();
      ctx.round++;
      // 이 말(1.8초)이 끝난 뒤에 축하 — 1.3초만 기다리면 "퍼즐 완성!"에 늘 잘렸음
      await Promise.all([ctx.wait(1300), Promise.race([said, ctx.wait(3000)])]);
      if (!ctx._active) return;
      const ok = await ctx.win({ big: true, msg: ctx.round % 4 === 0 ? "{부름} 퍼즐 박사!" : "퍼즐 완성!" });
      if (ok) {
        ctx.picIdx = (ctx.picIdx + 1) % ctx.pics.length;
        ctx.def.next(ctx);
      }
    }

    ctx.jgUpdateTools = () => {
      sizeBtns.forEach((b) => b.classList.toggle("sel", +b.dataset.n === st.n));
      const p = ctx.pics[ctx.picIdx];
      picBtn.innerHTML = (p ? '<img class="th" src="' + (thumbOf(p) || BLANK) + '" alt="">' : "") + KP.Ef("🖼️") + '<span class="lb">그림 바꾸기</span>';
    };
  },
  start(ctx) {
    ctx.round = 0;
    ctx.sizePick = 0;
    ctx.jgClosePicker();
    ctx.jg.ready = false;
    ctx.picsReady
      .then(() => ctx.jgRefreshArt())
      .then(() => {
        if (!ctx._active) return;
        const want = KP.pendingPuzzle;
        KP.pendingPuzzle = null;
        const book = /^book:/.test(want || "");
        ctx.jgRefreshBooks(want);
        if (want) {
          const i = ctx.pics.findIndex((p) => p.id === (book ? want : "art:" + want));
          if (i >= 0) ctx.picIdx = i;
        }
        this.next(ctx);
        if (want) KP.voice.say(book ? "동화책 퍼즐! 조각을 끌어다 그림을 맞춰 봐요!" : "내가 그린 그림 퍼즐이에요!");
      });
    ctx.loop((dt, now) => ctx.jgDraw(now, dt));
  },
  next(ctx, manual) {
    const U = KP.u;
    const st = ctx.jg;
    if (!ctx.pics.length) return;
    ctx.lastLevel = ctx.lastLevel || ctx.level;
    if (ctx.level !== ctx.lastLevel) {
      ctx.sizePick = 0; // 단계가 바뀌면 단계 크기로
      ctx.lastLevel = ctx.level;
    }
    // 폰(짧은 쪽 500px 미만)에서는 단계 크기를 3×3 까지만 — 4×4 는 쟁반 조각이 45px 정도로 너무 작아짐 (직접 고른 크기는 그대로)
    const small = Math.min(innerWidth, innerHeight) < 500;
    const n = ctx.sizePick || Math.min(ctx.level + 1, small ? 3 : 4);
    st.n = n;
    const pic = ctx.pics[ctx.picIdx % ctx.pics.length];
    if (!pic.src) {
      // 내 작품: 처음 고를 때 정사각형 그림으로 만들기
      pic.load().then((o) => {
        if (!ctx._active) return;
        if (!o) {
          ctx.pics.splice(ctx.pics.indexOf(pic), 1);
          ctx.picIdx = 0;
        }
        this.next(ctx, manual);
      });
      return;
    }
    // 지난 점토 장면의 큰 그림은 놓아 줌 (다시 고르면 그때 다시 그림)
    ctx.pics.forEach((p) => p !== pic && p.kind === "scene" && p.load && (p.src = null));
    ctx.jgPalOff();
    st.img = pic.src;
    st.done = false;
    st.drag = null;
    const H = [],
      V = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      H[j * n + i] = U.pick([1, -1]); // 오른쪽 가장자리
      V[j * n + i] = U.pick([1, -1]); // 아래 가장자리
    }
    st.pieces = [];
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const top = j === 0 ? 0 : -V[(j - 1) * n + i],
          right = i === n - 1 ? 0 : H[j * n + i],
          bottom = j === n - 1 ? 0 : V[j * n + i],
          left = i === 0 ? 0 : -H[j * n + i - 1];
        st.pieces.push({ i, j, edges: [top, right, bottom, left], placed: false, flash: 0 });
      }
    st.order = [...st.pieces];
    ctx.jgFit();
    st.ready = true;
    ctx.jgLayout(false);
    ctx.jgUpdateTools();
    if (!manual) ctx.say("조각을 끌어다 그림을 맞춰 봐요!");
    else ctx.say("조각을 끌어다 그림을 맞춰 봐요!", false);
    ctx.jgSetHint();
    // '그림 바꾸기' 단추의 작은 그림은 조각을 다 차린 뒤 한가할 때
    if (pic.mini && !pic.thumb) {
      if (ctx.jgMiniT) ctx.cancel(ctx.jgMiniT);
      ctx.jgMiniT = ctx.after(450, () => ctx.pics[ctx.picIdx % ctx.pics.length] === pic && pic.mini() && ctx.jgUpdateTools());
    }
  },
});

;

/* ==== js/games/bigkid/maze.js ==== */
/* 미로 탈출 — 캐릭터를 손가락으로 끌어 길을 따라 목표까지!
   - 미로는 격자 기반 자동 생성(깊이 우선 탐색 → 막다른 길이 있는 미로) + 작은 고리(갈림길) 1~2개
   - 1단계 3×3(긴 화면은 3×4·3×5) / 2단계 4×5 / 3단계 6×7 (가로 화면이면 가로·세로를 바꿔 넓게,
     폰 세로는 칸 크기 그대로 아래를 줄로 채움 — 2단계 최대 7줄, 3단계 최대 9줄)
   - 점토 미로판: 벽은 도톰한 점토(그림자·본색·하이라이트), 길은 눌러 만든 홈(벽 두께가 아래로 보이는 가짜 2.5D).
     미로판은 판이 바뀔 때 한 번만 그려 둠(매 프레임은 그림 한 장 + 작은 그림 몇 개)
   - 테마 4종(잔디 정원·바다·겨울·우주): 동물 짝에 맞춰 자동 선택. 막다른 길 끝 벽 위에 소품
   - 벽에 닿으면 더 못 가고 살짝 튕김(벌칙 없음), 지나온 길에 발자국, 끌면 가는 쪽으로 살짝 기울기
   - 길 위 모으기(별·과일, 막다른 길 우선) → 도착하면 모은 것으로 소풍(냠냠). 안 모아도 도착하면 이김
   - 특수 칸 공통 틀: st.items (칸 번호 → {kind, e, done, ...}) — star·fruit·bubble·bush·friend
   - 친구 구하기(2·3단계 일부 판): 길 중간 친구를 지나가면 졸졸 따라와 함께 도착
   - 2·3단계 '술래 도전': 출발점 옆 둥지에서 낮잠 → 아이가 출발하면 깨서 셋 세고 출발.
     손을 떼면 술래도 앉아 쉼. 가까우면 따뜻한 두근두근(웃는 얼굴). 잡히면 간지럼 놀이 후 둥지로.
     비눗방울을 밟으면 뱅글뱅글, 덤불에 숨으면 앞에서 ❓ 두리번. 도착하면 술래도 와서 같이 축하.
     술래 속도는 단계별로 기억(잡히면 조금 느리게, 한 번도 안 잡히고 이기면 조금 빠르게)
   - 점토 질감(2026-12-25): 땅·벽·길은 이어 붙는 구운 무늬(assets/maze/<테마>-bg·wall·floor.webp), 공용 점토에 없는 친구·목표는 assets/maze 의 구운 그림(ART).
     판마다 layer 에 한 번만 그림(매 화면은 그림 한 장). 그림 굽기: tools/out/newgames4/b2-shapes/bake-maze.py */
"use strict";
KP.game({
  id: "maze",
  icon: "🌀",
  name: "미로 탈출",
  cat: "bigkid",
  levels: 3,
  score: "⭐",
  art: "clay",
  setup(ctx) {
    const U = KP.u,
      A = KP.audio;
    KP.css("maze", `
      .mzBoard{background:#9cc656;margin:0;border-radius:0}
      .board .mzSpot{position:absolute;border-radius:50%;pointer-events:none;left:0;top:0}
      .mzBoard::after{content:"";position:absolute;inset:0;pointer-events:none;opacity:0;border-radius:inherit;
        box-shadow:inset 0 0 0 7px rgba(255,200,90,.8),inset 0 0 30px 10px rgba(255,170,120,.45)}
      .mzBoard.near::after{animation:mzPulse .5s ease-in-out infinite alternate}
      @keyframes mzPulse{from{opacity:.1}to{opacity:.85}}
      .mzRight{position:absolute;right:10px;top:8px;z-index:3;display:flex;flex-direction:column;align-items:flex-end;gap:10px}
      .mzBoard.tall .mzRight{flex-direction:row-reverse;align-items:flex-start}
      .mzMe{height:64px;min-width:64px;padding:0 8px;border-radius:999px;display:flex;align-items:center;justify-content:center;font-size:32px;line-height:1;
        background:rgba(255,255,255,.92);box-shadow:0 4px 0 rgba(0,0,0,.14)}
      .mzMe img{width:50px;height:50px;border-radius:50%;object-fit:cover;border:3px solid #fff;box-shadow:0 0 0 2px #ffd54a;display:block}
      .mzPick{position:absolute;inset:0;z-index:8;background:rgba(29,34,70,.55);display:flex;align-items:center;justify-content:center;padding:12px}
      .mzPickBox{background:#fff;border-radius:26px;padding:16px 18px 18px;max-width:min(560px,94%);max-height:94%;overflow:auto;box-shadow:0 8px 0 rgba(0,0,0,.15);text-align:center}
      .mzPickBox h3{margin:0 0 12px;font-size:clamp(22px,3vw,28px);font-weight:400;color:var(--ink)}
      .mzPickGrid{display:flex;flex-wrap:wrap;gap:14px;justify-content:center}
      .mzPickT{position:relative;width:92px;display:flex;flex-direction:column;align-items:center;gap:4px;font-size:15px;color:var(--ink2)}
      .mzPickT .ph{width:84px;height:84px;border-radius:50%;background:#f1f4fb;display:flex;align-items:center;justify-content:center;font-size:46px;overflow:hidden;box-shadow:0 4px 0 rgba(47,58,102,.15)}
      .mzPickT .ph img{width:100%;height:100%;object-fit:cover;display:block;pointer-events:none}
      .mzPickT.now .ph{box-shadow:0 0 0 5px #ffd54a,0 4px 0 rgba(47,58,102,.15)}
      .mzPickT:active .ph{transform:scale(.94)}
      .mzPickDel{position:absolute;top:-6px;right:0;width:30px;height:30px;border-radius:50%;background:#ff7b54;color:#fff;font-size:15px;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 0 rgba(0,0,0,.2)}
      .mzPickNote{margin-top:12px;font-size:13px;color:var(--ink2)}
      .mzChase{position:relative;height:64px;min-width:96px;padding:0 12px;border-radius:999px;
        display:flex;align-items:center;justify-content:center;gap:2px;font-size:32px;line-height:1;
        background:rgba(255,255,255,.92);box-shadow:0 4px 0 rgba(0,0,0,.14)}
      .mzChase .e:last-child{font-size:24px;width:24px;height:24px;opacity:.85}
      .mzChase.on{background:#ffd54a;animation:bump .4s}
      .mzBag{position:absolute;left:10px;top:8px;z-index:3;height:52px;padding:0 12px;border-radius:999px;display:flex;align-items:center;gap:4px;
        font-size:30px;line-height:1;background:rgba(255,255,255,.88);box-shadow:0 4px 0 rgba(0,0,0,.12);pointer-events:none}
      .mzBag .mzI{opacity:.28;filter:grayscale(1)}
      .mzBag .mzI.got{opacity:1;filter:none;animation:bump .4s}
    `);
    const board = U.el("div", "board mzBoard");
    const cv = U.el("canvas");
    const spot = U.el("div", "mzSpot");
    const bChase = U.btn("", "mzChase");
    const bMe = U.btn("", "mzMe"); // 누구로 할까? (동물 친구 / 내 얼굴 사진)
    bMe.setAttribute("aria-label", "누구로 할까요");
    const right = U.el("div", "mzRight");
    right.append(bChase, bMe);
    const bag = U.el("div", "mzBag");
    board.append(cv, spot, bag, right);
    ctx.bChase = bChase;
    ctx.mzBag = bag;
    ctx.mzRight = right;
    ctx.body.appendChild(board);
    const cx = cv.getContext("2d");

    // [캐릭터, 이름, 목표, 목표 이름, 테마]
    ctx.PAIRS = [
      ["🐶", "강아지", "🦴", "뼈다귀", "garden"],
      ["🐰", "토끼", "🥕", "당근", "garden"],
      ["🐭", "생쥐", "🧀", "치즈", "space"],
      ["🐝", "꿀벌", "🌻", "해바라기", "garden"],
      ["🐵", "원숭이", "🍌", "바나나", "sea"],
      ["🐧", "펭귄", "🐟", "물고기", "snow"],
      ["🐻", "곰", "🍯", "꿀", "snow"],
      ["🐿️", "다람쥐", "🌰", "도토리", "garden"],
      ["🦖", "공룡", "🥚", "알", "sea"],
      ["🐱", "고양이", "🥛", "우유", "space"],
    ];
    // 술래(같이 놀자며 쫓아오는 친구) — 짝마다
    ctx.CHASERS = {
      강아지: ["🐱", "아기 고양이"], 토끼: ["🦊", "아기 여우"], 생쥐: ["🐱", "아기 고양이"], 꿀벌: ["🐻", "아기 곰"], 원숭이: ["🐯", "아기 호랑이"],
      펭귄: ["🦭", "아기 물개"], 곰: ["🐝", "꿀벌"], 다람쥐: ["🦉", "아기 부엉이"], 공룡: ["🐊", "아기 악어"], 고양이: ["🐶", "강아지"],
    };
    // 테마: 무늬를 못 읽었을 때의 바탕·벽 색, 벽 옆면·조약돌 색, 막다른 길 소품, 벽 꼭짓점 장식(없으면 달돌)
    const THEMES = {
      garden: { bg: "linear-gradient(180deg,#bdeaa3,#8ed173)", side: "#2e7a2b", wall: "#55ad48", floor: "#fff3cf", shade: "#e6cd98", props: ["🌼", "🌷", "🦋"], deco: ["🌼"] },
      sea: { bg: "linear-gradient(180deg,#a6e8f7,#5fc4e8)", side: "#1d6aa0", wall: "#3d98d6", floor: "#ffeec2", shade: "#e8cd94", props: ["🐚", "🦀", "🐠"], deco: ["🐚"] },
      snow: { bg: "linear-gradient(180deg,#f3f8ff,#cfe3f6)", tint: "rgba(35,100,190,.24)", side: "#557fae", wall: "#86b4e2", floor: "#ffffff", shade: "#d7e5f3", props: ["⛄", "❄️", "🎁"], deco: ["❄️"] },
      space: { bg: "linear-gradient(180deg,#3b3192,#1f1a55)", side: "#2b2178", wall: "#6a5cd0", floor: "#f1ecff", shade: "#d2c7f6", props: ["🌙", "🚀"], deco: [] },
    };
    // 공용 점토에 없는 그림: 이 놀이에서 구운 것(이름만) 또는 다른 놀이의 점토 그림(경로)
    const ART = {};
    const art = (e, f) => {
      const im = new Image();
      im.src = f.includes("/") ? f : "assets/maze/" + f + ".webp";
      ART[e] = im;
      return im.decode ? im.decode().catch(() => {}) : new Promise((r) => (im.onload = im.onerror = r));
    };
    const ready = (im) => im && im.complete && im.naturalWidth;
    const artLoad = Object.entries({
      "🐭": "mouse", "🐿️": "squirrel", "🦭": "seal", "🦴": "bone", "🧀": "cheese", "🍯": "honey", "🌰": "acorn", "🥚": "egg", "🥛": "milk", "🫧": "bubble",
      "🦉": "assets/egg/baby-owl.webp", "🐊": "assets/egg/baby-crocodile.webp", "🐚": "assets/wipe/shell.webp", "❄️": "assets/wipe/flake.webp", "🐾": "assets/wipe/paw.webp",
      mat: "mat", nest: "assets/egg/nest.webp", nestF: "assets/egg/nest-front.webp",
    }).map(([e, f]) => art(e, f));
    // 테마 무늬(땅·벽·길·덤불)는 그 테마가 나올 때 읽음 — 열 때 네 테마 12장을 한꺼번에 풀지 않게. 1.5초 안에 못 읽으면 본색으로 구움
    const TEX = {};
    const texLoad = (t) => {
      if (!TEX[t]) {
        const p = (TEX[t] = Promise.race([Promise.all(["bg", "wall", "floor", "bush"].map((k) => art(t + k, k === "bush" ? "bush-" + t : t + "-" + k))), new Promise((r) => setTimeout(r, 1500))]).then(() => (p.ok = true)));
      }
      return TEX[t];
    };
    const texOk = (t) => !!(TEX[t] && TEX[t].ok);
    /** 그림 하나: 구운 그림이 있으면 그것, 없으면 점토·SVG 이모지. 가운데 맞춤, 비율 그대로 */
    function dr(g, e, x, y, size, rot) {
      const im = ART[e];
      if (!im) {
        const q = KP.eImage(e);
        if (q && !q.complete) return; // 아직 읽는 중인 그림은 건너뜀 — 기기 글자 그림으로 그리면 느리고(글꼴 읽기) 화풍이 섞임
        return KP.drawE(g, e, x, y, size, rot);
      }
      if (!ready(im)) return;
      const k = size / Math.max(im.naturalWidth, im.naturalHeight),
        w = im.naturalWidth * k,
        h = im.naturalHeight * k;
      if (!rot) return void g.drawImage(im, x - w / 2, y - h / 2, w, h);
      g.save();
      g.translate(x, y);
      g.rotate(rot);
      g.drawImage(im, -w / 2, -h / 2, w, h);
      g.restore();
    }
    /** 단추 안 그림 (KP.E 와 같은 자리) */
    const pic = (ctx.mzPic = (e) => (ART[e] ? '<img class="e" alt="" src="' + ART[e].getAttribute("src") + '">' : KP.E(e)));
    const FRUITS = ["🍓", "🍎", "🍇", "🍒", "🍊"];
    const FRIENDS = ["🐥", "🐷", "🐨", "🐼", "🐸"];
    const preload = Promise.all([
      ...artLoad,
      KP.loadE(
        ctx.PAIRS.flatMap((p) => [p[0], p[2]])
          .concat(["✨", "💕", "💤", "💨", "❓", "💫", "😆", "🎵", "👋", "⭐", "🫧"], FRUITS, FRIENDS, Object.values(ctx.CHASERS).map((c) => c[0]))
          .concat(...Object.values(THEMES).map((t) => t.props))
          .filter((e) => !ART[e])
      ),
    ]);

    const N = 1, E = 2, S = 4, W_ = 8;
    const DIRS = [
      [N, 0, -1, S],
      [E, 1, 0, W_],
      [S, 0, 1, N],
      [W_, -1, 0, E],
    ];
    const M = 0.14; // 벽 두께(칸 비율, 양쪽)
    const R = 0.2; // 캐릭터 충돌 반지름(칸 비율)

    let W = 0,
      H = 0,
      s = 0,
      ox = 0,
      oy = 0,
      dep = 0, // 벽 두께가 아래로 보이는 높이(px)
      fo = 0, // 길 바닥이 그만큼 아래에 보이므로 길 위 그림도 살짝 내려 그림(px)
      layer = null,
      trail = null; // 발자국은 찍을 때 한 번만 그려 두는 판 (매 화면 다시 그리지 않음)
    const st = (ctx.mz = { ready: false, items: new Map(), fx: [] });

    /* ---------- 미로 만들기 ---------- */
    function gen(cols, rows) {
      const open = new Array(cols * rows).fill(0);
      const seen = new Array(cols * rows).fill(false);
      const stack = [[U.rand(cols), U.rand(rows)]];
      seen[stack[0][1] * cols + stack[0][0]] = true;
      while (stack.length) {
        const [x, y] = stack[stack.length - 1];
        const nb = DIRS.filter(([, dx, dy]) => {
          const nx = x + dx,
            ny = y + dy;
          return nx >= 0 && ny >= 0 && nx < cols && ny < rows && !seen[ny * cols + nx];
        });
        if (!nb.length) {
          stack.pop();
          continue;
        }
        const [b, dx, dy, ob] = U.pick(nb);
        const nx = x + dx,
          ny = y + dy;
        open[y * cols + x] |= b;
        open[ny * cols + nx] |= ob;
        seen[ny * cols + nx] = true;
        stack.push([nx, ny]);
      }
      return open;
    }
    const deg = (o) => (o & 1 ? 1 : 0) + (o & 2 ? 1 : 0) + (o & 4 ? 1 : 0) + (o & 8 ? 1 : 0);
    /** 벽 n개를 더 열어 작은 고리(갈림길)를 만듦. 막다른 길은 되도록 남기고, 2×2 빈 마당은 안 만듦 */
    function braid(open, cols, rows, n) {
      const cand = [];
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < cols; i++) {
          const c = j * cols + i;
          if (i + 1 < cols && !(open[c] & E)) cand.push([c, E, c + 1, W_]);
          if (j + 1 < rows && !(open[c] & S)) cand.push([c, S, c + cols, N]);
        }
      const dead = (x) => (deg(open[x[0]]) < 2 || deg(open[x[2]]) < 2 ? 1 : 0);
      const order = U.shuffle(cand).sort((x, y) => dead(x) - dead(y));
      const plaza = (c) => {
        const ci = c % cols,
          cj = (c / cols) | 0;
        for (let j = cj - 1; j <= cj; j++)
          for (let i = ci - 1; i <= ci; i++) {
            if (i < 0 || j < 0 || i + 1 >= cols || j + 1 >= rows) continue;
            const a = j * cols + i;
            if (open[a] & E && open[a] & S && open[a + 1] & S && open[a + cols] & E) return true;
          }
        return false;
      };
      let done = 0;
      for (const [a, b, c2, ob] of order) {
        if (done >= n) break;
        open[a] |= b;
        open[c2] |= ob;
        if (plaza(a) || plaza(c2)) {
          open[a] &= ~b;
          open[c2] &= ~ob;
          continue;
        }
        done++;
      }
    }
    /** 칸 a → 칸 b 최단 경로 (칸 번호 배열) */
    function solve(a, b) {
      const { cols, rows, open } = st;
      const prev = new Array(cols * rows).fill(-1);
      const q = [a];
      prev[a] = a;
      while (q.length) {
        const c = q.shift();
        if (c === b) break;
        const x = c % cols,
          y = (c / cols) | 0;
        for (const [bit, dx, dy] of DIRS) {
          if (!(open[c] & bit)) continue;
          const n = (y + dy) * cols + (x + dx);
          if (prev[n] < 0) {
            prev[n] = c;
            q.push(n);
          }
        }
      }
      const out = [];
      for (let c = b; c !== a && c >= 0; c = prev[c]) out.unshift(c);
      out.unshift(a);
      return out;
    }

    /* ---------- 길 판정 ---------- */
    function inPath(px, py) {
      const { cols, rows, open } = st;
      const i = Math.floor(px),
        j = Math.floor(py);
      if (i < 0 || j < 0 || i >= cols || j >= rows) return false;
      const u = px - i,
        v = py - j,
        o = open[j * cols + i];
      const inU = u >= M && u <= 1 - M,
        inV = v >= M && v <= 1 - M;
      if (inU && inV) return true;
      if (inV) return u < M ? !!(o & W_) : !!(o & E);
      if (inU) return v < M ? !!(o & N) : !!(o & S);
      return false;
    }
    const RING = [
      [1, 0], [-1, 0], [0, 1], [0, -1], [0.72, 0.72], [-0.72, 0.72], [0.72, -0.72], [-0.72, -0.72],
    ];
    function ok(x, y) {
      if (!inPath(x, y)) return false;
      for (const [a, b] of RING) if (!inPath(x + a * R, y + b * R)) return false;
      return true;
    }
    /** 손가락 쪽으로 조금씩 이동 (벽에서는 미끄러지고, 모퉁이는 살짝 도와줌) */
    function moveToward(tx, ty) {
      const p = st.p;
      let blocked = false;
      const STEP = 0.05;
      for (let k = 0; k < 50; k++) {
        if (k) touchItems(); // 빠르게 끌어도 지나친 별·과일·친구를 놓치지 않게 (한 번에 여러 칸 이동)
        const dx = tx - p.x,
          dy = ty - p.y,
          d = Math.hypot(dx, dy);
        if (d < 0.01) break;
        const L = Math.min(STEP, d);
        if (ok(p.x + (dx / d) * L, p.y + (dy / d) * L)) {
          p.x += (dx / d) * L;
          p.y += (dy / d) * L;
          continue;
        }
        let done = false;
        const axes = Math.abs(dx) >= Math.abs(dy) ? ["x", "y"] : ["y", "x"];
        for (const a of axes) {
          const comp = a === "x" ? dx : dy;
          if (Math.abs(comp) < 0.004) continue;
          const sv = Math.sign(comp) * Math.min(STEP, Math.abs(comp));
          const nx = a === "x" ? p.x + sv : p.x,
            ny = a === "y" ? p.y + sv : p.y;
          if (ok(nx, ny)) {
            p.x = nx;
            p.y = ny;
            done = true;
            break;
          }
          // 모퉁이 도움: 가운데 줄로 살짝 당겨서 꺾을 수 있게
          const c = a === "x" ? Math.floor(p.y) + 0.5 : Math.floor(p.x) + 0.5;
          const cur = a === "x" ? p.y : p.x;
          if (Math.abs(c - cur) > 0.004) {
            const nudge = Math.sign(c - cur) * Math.min(STEP, Math.abs(c - cur));
            const ax2 = a === "x" ? p.x : p.x + nudge,
              ay2 = a === "x" ? p.y + nudge : p.y;
            const fx = a === "x" ? p.x + sv : c,
              fy = a === "x" ? c : p.y + sv;
            if (ok(ax2, ay2) && ok(fx, fy)) {
              p.x = ax2;
              p.y = ay2;
              done = true;
              break;
            }
          }
        }
        if (!done) {
          blocked = true;
          break;
        }
      }
      return blocked;
    }

    /* ---------- 그리기 ---------- */
    function fit() {
      const d = Math.min(devicePixelRatio || 1, 2);
      W = board.clientWidth;
      H = board.clientHeight;
      st.W = W;
      st.H = H;
      if (!W || !H) return;
      cv.width = W * d;
      cv.height = H * d;
      cx.setTransform(d, 0, 0, d, 0, 0);
      if (st.ready) layout();
    }
    ctx.mzFit = fit;
    addEventListener("resize", () => ctx._active && fit());
    // 그림이 다 불러와지면 미로판(소품 포함)을 한 번 다시 그림 (처음엔 글자 그림으로 그려질 수 있어서)
    // 그림을 다 읽기 전에는 판을 굽지 않음 — 처음 열 때 (읽기 전 1번 + 읽은 뒤 1번) 두 번 굽던 것을 한 번으로. 1.5초가 지나면 읽은 것만으로 구움
    let pre = false;
    const preDone = () => {
      if (pre) return;
      pre = true;
      ctx._active && st.ready && layout();
    };
    preload.then(preDone);
    setTimeout(preDone, 1500);

    /** 판마다 같은 무늬가 나오게 하는 작은 난수 (화면 회전으로 다시 그려도 장식이 그대로) */
    function rng(seed) {
      let a = seed >>> 0;
      return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }

    let patC = {};
    function layout() {
      const th = st.theme;
      board.style.background = th.bg;
      const { cols, rows, open } = st;
      // 세로 화면은 위쪽에 버튼(모은 것·술래) 자리를 비워 둠, 가로 화면은 옆 빈 곳에 버튼
      board.classList.toggle("tall", H > W * 1.08); // 세로 화면: 오른쪽 버튼(술래·내 얼굴)을 가로로 나란히
      const top = H > W * 1.08 ? Math.min(70, H * 0.09) : 0;
      const pad = Math.max(12, Math.min(W, H) * 0.025);
      s = Math.min((W - Math.max(pad, st.side || 0) * 2) / (cols + 0.4), (H - top - pad * 2) / (rows + 0.6)); // 넓힌 3단계는 양옆 버튼 자리를 비움
      dep = Math.max(4, Math.min(26, s * 0.13));
      fo = dep * 0.7;
      ox = (W - s * cols) / 2;
      oy = top + (H - top - s * rows - dep * 1.3) / 2;
      st.s = s;
      st.ox = ox;
      st.oy = oy;
      st.fo = fo;
      spot.style.width = spot.style.height = s * 0.8 + "px";
      spot.style.margin = -s * 0.4 + "px 0 0 " + -s * 0.4 + "px";
      if (!pre || !texOk(st.themeId)) {
        layer = trail = null;
        return;
      }
      // 고정된 미로 그림은 한 번만 그려 둔다
      const d = Math.min(devicePixelRatio || 1, 2);
      const rnd = rng(st.seed);
      layer = document.createElement("canvas");
      layer.width = W * d;
      layer.height = H * d;
      const g = layer.getContext("2d");
      g.setTransform(d, 0, 0, d, 0, 0);
      // 구운 무늬를 화면 크기에 맞춰 깔기 (z: 무늬 한 장의 크기 px). 못 읽었으면 본색
      const pat = (k, z, plain) => {
        const im = ART[st.themeId + k];
        if (!ready(im)) return plain;
        // setTransform 이 없는 기기도 되게 미리 줄여 둠. 줄인 무늬는 기억해 둠(같은 테마·같은 크기면 판마다 다시 줄이지 않게)
        const zz = Math.round(z * d),
          key = st.themeId + k + zz;
        let c = patC[key];
        if (!c) {
          if (Object.keys(patC).length > 8) patC = {};
          c = patC[key] = document.createElement("canvas");
          c.width = c.height = zz;
          c.getContext("2d").drawImage(im, 0, 0, zz, zz);
        }
        const p = g.createPattern(c, "repeat");
        if (p.setTransform && window.DOMMatrix) p.setTransform(new DOMMatrix([1 / d, 0, 0, 1 / d, 0, 0]));
        return p;
      };
      const zoom = Math.max(230, Math.min(480, s * 2.6));
      if (ready(ART[st.themeId + "bg"])) {
        g.fillStyle = pat("bg", Math.max(300, Math.min(520, Math.min(W, H) * 0.8)), th.floor);
        g.fillRect(0, 0, W, H);
        const lg = g.createLinearGradient(0, 0, W, H);
        lg.addColorStop(0, "rgba(255,246,215,.20)");
        lg.addColorStop(0.55, "rgba(255,246,215,0)");
        lg.addColorStop(1, "rgba(40,25,20,.20)");
        g.fillStyle = lg;
        g.fillRect(0, 0, W, H);
      }
      const fr = s * 0.17,
        X0 = ox - fr,
        Y0 = oy - fr,
        SW = s * cols + fr * 2,
        SH = s * rows + fr * 2,
        rad = Math.min(fr * 2.2, s * 0.45);
      // 미로판 옆 빈 땅에 소품 몇 개 (판과 겹치지 않는 곳에만, 넓은 화면)
      const sz = Math.min(s * 0.5, 84);
      if (th.props.length && X0 > sz * 1.3)
        for (let k = 0; k < 8; k++) {
          const left = k % 2 === 0,
            x = left ? sz * 0.6 + rnd() * (X0 - sz * 1.5) : W - sz * 0.6 - rnd() * (X0 - sz * 1.7),
            y = H * (0.3 + 0.19 * (k >> 1)) + (rnd() - 0.5) * sz * 0.7;
          if (y > H - sz * 0.6 || (!left && y < 190)) continue; // 오른쪽 위는 단추 자리
          g.fillStyle = "rgba(60,35,15,.24)";
          g.beginPath();
          g.ellipse(x + sz * 0.08, y + sz * 0.4, sz * 0.42, sz * 0.13, 0, 0, 7);
          g.fill();
          dr(g, th.props[(k + (st.seed & 7)) % th.props.length], x, y, sz * (0.8 + rnd() * 0.25));
        }
      // 점토 미로판: 그림자(두 겹) → 옆면(두께) → 윗면 무늬 → 둥근 모서리(왼쪽 위 밝게, 오른쪽 아래 어둡게)
      for (const [k, a] of [[1.5, 0.12], [0.9, 0.2]]) {
        g.fillStyle = "rgba(45,28,15," + a + ")";
        rr(g, X0 + dep * k * 0.7 - 2, Y0 + dep * (1.2 + k), SW + 4, SH, rad);
        g.fill();
      }
      const wall = pat("wall", zoom, th.wall);
      const side = (c, k) => {
        c.fillStyle = k;
        c.fillRect(0, 0, W, H);
      };
      g.save();
      rr(g, X0, Y0 + dep * 1.3, SW, SH, rad);
      g.clip();
      side(g, wall);
      g.globalAlpha = 0.62;
      side(g, th.side);
      g.restore();
      g.save();
      rr(g, X0, Y0, SW, SH, rad);
      g.clip();
      side(g, wall);
      if (th.tint) side(g, th.tint); // 눈: 흰 길과 한눈에 갈리게 벽을 조금 더 파랗게
      const eg = g.createLinearGradient(X0, Y0, X0 + SW, Y0 + SH);
      eg.addColorStop(0, "rgba(255,255,240,.34)");
      eg.addColorStop(0.45, "rgba(255,255,240,.10)");
      eg.addColorStop(0.55, "rgba(20,15,40,.10)");
      eg.addColorStop(1, "rgba(20,15,40,.34)");
      g.strokeStyle = eg;
      for (const k of [1.15, 0.75, 0.4]) {
        g.lineWidth = fr * k;
        rr(g, X0, Y0, SW, SH, rad);
        g.stroke();
      }
      g.restore();
      // 길: 칸 가운데끼리 굵은 선으로 이어 부드러운 길 모양
      const w = s * (1 - 2 * M);
      const segs = new Path2D();
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < cols; i++) {
          const x = ox + (i + 0.5) * s,
            y = oy + (j + 0.5) * s,
            o = open[j * cols + i];
          segs.moveTo(x, y);
          segs.lineTo(x + 0.01, y);
          if (o & E) {
            segs.moveTo(x, y);
            segs.lineTo(x + s, y);
          }
          if (o & S) {
            segs.moveTo(x, y);
            segs.lineTo(x, y + s);
          }
        }
      // 벽의 뾰족한 모서리(벽 끝·꺾인 바깥쪽)를 손으로 빚은 듯 둥글게: 네 귀 가운데 양옆에 벽이 없는 귀를 조금 깎음(그림만, 부딪힘 판정은 그대로)
      const cuts = new Path2D(),
        m0 = s * M,
        wallH = (i, j) => i >= 0 && i < cols && !(open[j * cols + i] & N), // 꼭짓점 오른쪽 가로 벽
        wallV = (i, j) => j >= 0 && j < rows && !(open[j * cols + i] & W_); // 꼭짓점 아래 세로 벽
      for (let j = 1; j < rows; j++)
        for (let i = 1; i < cols; i++)
          for (const sx of [-1, 1])
            for (const sy of [-1, 1]) {
              if (wallH(sx > 0 ? i : i - 1, j) || wallV(i, sy > 0 ? j : j - 1)) continue;
              const vx = ox + i * s,
                vy = oy + j * s,
                e = m0 + 0.6;
              cuts.moveTo(vx + sx * e, vy + sy * e);
              cuts.lineTo(vx + sx * e, vy);
              cuts.arc(vx, vy, m0, sx > 0 ? 0 : Math.PI, (sy * Math.PI) / 2, sx * sy < 0);
              cuts.lineTo(vx, vy + sy * e);
              cuts.closePath();
            }
      /** 길 모양 긋기 (굵은 선 + 깎은 귀) */
      const road = (c) => {
        c.stroke(segs);
        c.fillStyle = c.strokeStyle;
        c.fill(cuts);
        const more = c.lineWidth - w;
        if (more > 0.5) {
          c.save();
          c.lineWidth = more;
          c.stroke(cuts);
          c.restore();
        }
      };
      g.lineCap = "round";
      g.lineJoin = "round";
      // 홈 둘레: 벽 윗면이 길 쪽으로 둥글게 말림 — 길의 오른쪽 아래 벽은 빛을 받고, 왼쪽 위 벽은 그늘 (얇은 선 여러 겹)
      const b = s * 0.05;
      for (let k = 3; k >= 1; k--) {
        g.lineWidth = w + b * k * 0.5;
        for (const [c, q] of [["rgba(20,15,40,.13)", -1], ["rgba(255,255,235,.24)", 1]]) {
          g.save();
          g.translate(q * b * 0.42 * k, q * b * 0.5 * k);
          g.strokeStyle = c;
          road(g);
          g.restore();
        }
      }
      // 홈(길) — 따로 그린 뒤 얹음: 벽 옆면(어두운 벽 무늬) → 바닥 무늬 → 바닥에 진 벽 그림자
      // (세 장 모두 미로판 넓이만큼만 만듦 — 화면 전체 크기로 만들면 1단계처럼 판이 작을 때 대부분이 빈 곳)
      const bx = Math.max(0, Math.round((X0 - 2) * d)),
        by = Math.max(0, Math.round((Y0 - 2) * d)),
        bw = Math.min(layer.width - bx, Math.ceil((SW + 4) * d)),
        bh = Math.min(layer.height - by, Math.ceil((SH + 4) * d));
      const part = () => {
        const c = document.createElement("canvas");
        c.width = bw;
        c.height = bh;
        const q = c.getContext("2d");
        q.setTransform(d, 0, 0, d, -bx, -by);
        q.lineCap = "round";
        q.lineJoin = "round";
        return [c, q];
      };
      const [gc, gg] = part();
      gg.lineWidth = w;
      gg.strokeStyle = wall;
      road(gg);
      gg.globalCompositeOperation = "source-atop";
      gg.globalAlpha = 0.6;
      side(gg, th.side);
      gg.globalAlpha = 1;
      const [floor, fg] = part();
      fg.lineWidth = w;
      const at = (c, k) => {
        c.save();
        c.translate(dep * 0.3 * k, dep * k);
        road(c);
        c.restore();
      };
      // 그림자 자리부터: 바닥 모양을 그늘색으로 칠하고, 조금씩 밀어 가며 밝은 바닥을 얹으면 가장자리가 부드러움
      fg.strokeStyle = "#000";
      at(fg, 1);
      fg.globalCompositeOperation = "source-in";
      side(fg, pat("floor", zoom, th.floor));
      fg.globalCompositeOperation = "source-atop";
      const [sh, sg] = part();
      sg.fillStyle = "rgba(70,42,30,.46)";
      sg.fillRect(0, 0, W, H);
      sg.globalCompositeOperation = "destination-out";
      sg.strokeStyle = "rgba(0,0,0,.45)";
      sg.lineWidth = w * 0.99;
      for (const k of [1.15, 1.5, 1.9, 2.4]) at(sg, k);
      const whole = (c, im, x, y) => {
        c.save();
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.drawImage(im, x || 0, y || 0);
        c.restore();
      };
      whole(fg, sh);
      whole(gg, floor);
      // 길 위 작은 조약돌 (그늘 + 밝은 윗면)
      for (let k = 0; k < cols * rows * 2; k++) {
        const c = Math.floor(rnd() * cols * rows),
          x = ox + ((c % cols) + 0.24 + rnd() * 0.52) * s,
          y = oy + (((c / cols) | 0) + 0.3 + rnd() * 0.5) * s + fo,
          r = s * (0.014 + rnd() * 0.014);
        for (const [col, q] of [["rgba(70,42,20,.30)", 0.5], [th.shade, 0], ["rgba(255,255,255,.45)", -0.35]]) {
          gg.fillStyle = col;
          gg.beginPath();
          gg.arc(x + r * q, y + r * q, q < 0 ? r * 0.5 : r, 0, 7);
          gg.fill();
        }
      }
      gg.globalCompositeOperation = "source-over";
      whole(g, gc, bx, by);
      // 벽이 만나는 꼭짓점 위 작은 점토 꽃·알갱이 (꼭짓점은 늘 벽이라 길을 가리지 않음)
      const nest = st.nestCorner;
      for (let j = 0; j <= rows; j++)
        for (let i = 0; i <= cols; i++) {
          if (rnd() > 0.32) continue;
          if (nest && i === nest[0] && j === nest[1]) continue;
          const x = ox + i * s + (i === 0 ? -fr * 0.35 : i === cols ? fr * 0.35 : 0),
            y = oy + j * s + (j === 0 ? -fr * 0.35 : j === rows ? fr * 0.35 : 0);
          const r = s * (0.18 + rnd() * 0.05),
            e = th.deco[0];
          g.fillStyle = "rgba(30,20,20,.26)";
          g.beginPath();
          g.arc(x + r * 0.12, y + r * 0.16, r * 0.46, 0, 7);
          g.fill();
          if (e) dr(g, e, x, y, r, (rnd() - 0.5) * 0.8);
          else {
            // 우주: 작은 점토 달돌
            const m = g.createRadialGradient(x - r * 0.16, y - r * 0.18, r * 0.05, x, y, r * 0.44);
            m.addColorStop(0, "#fff3c8");
            m.addColorStop(1, "#d9b765");
            g.fillStyle = m;
            g.beginPath();
            g.arc(x, y, r * 0.42, 0, 7);
            g.fill();
          }
        }
      // 막다른 길 소품: 막힌 쪽 벽 위에 (길은 가리지 않게)
      for (const pr of st.props) {
        const c0 = center(pr.c),
          X = px(c0.x + pr.dx * 0.5),
          Y = py(c0.y + pr.dy * 0.5) - s * 0.02;
        g.fillStyle = "rgba(30,20,20,.28)";
        g.beginPath();
        g.ellipse(X + s * 0.03, Y + s * 0.15, s * 0.15, s * 0.05, 0, 0, 7);
        g.fill();
        dr(g, pr.e, X, Y, s * 0.36);
      }
      // 발자국 판 새로 만들고 지금까지의 발자국 다시 찍기
      trail = document.createElement("canvas");
      trail.width = W * d;
      trail.height = H * d;
      trail.getContext("2d").setTransform(d, 0, 0, d, 0, 0);
      (st.steps || []).forEach(stamp);
    }
    function rr(g, x, y, w, h, r) {
      r = Math.min(r, w / 2, h / 2);
      g.beginPath();
      g.moveTo(x + r, y);
      g.arcTo(x + w, y, x + w, y + h, r);
      g.arcTo(x + w, y + h, x, y + h, r);
      g.arcTo(x, y + h, x, y, r);
      g.arcTo(x, y, x + w, y, r);
      g.closePath();
    }
    const px = (u) => ox + u * s,
      py = (v) => oy + v * s;
    const fy = (v) => oy + v * s + fo; // 길 바닥 위 (그림용)
    function stamp(f) {
      if (!trail) return;
      const g = trail.getContext("2d");
      g.globalAlpha = 0.42;
      dr(g, "🐾", px(f.x), fy(f.y), s * 0.26, f.a + Math.PI / 2);
      g.globalAlpha = 1;
    }
    ctx.mzClearTrail = () => trail && trail.getContext("2d").clearRect(0, 0, W, H);
    function shadow(x, y, rx) {
      cx.fillStyle = "rgba(60,35,15,.26)";
      cx.beginPath();
      cx.ellipse(x + rx * 0.14, y, rx, rx * 0.32, 0, 0, 7);
      cx.fill();
    }
    function drawBush(c, alpha) {
      const o = center(c),
        x = px(o.x),
        y = fy(o.y) + s * 0.1,
        r = s * 0.2;
      cx.globalAlpha = alpha;
      shadow(x, y + r * 0.9, r * 1.7);
      dr(cx, st.themeId + "bush", x, y - r * 0.05, r * 3.9);
      cx.globalAlpha = 1;
    }

    function draw(now) {
      if (!W || !st.ready) return;
      cx.clearRect(0, 0, W, H);
      if (layer) cx.drawImage(layer, 0, 0, W, H);
      const t = now / 1000;
      // 길 안내 반짝이
      if (st.glowUntil > now && st.glowPath) {
        st.glowPath.forEach((c, k) => {
          const o = center(c);
          const a = 0.5 + 0.5 * Math.sin(t * 6 - k * 0.9);
          cx.globalAlpha = 0.35 + 0.6 * a;
          dr(cx, "✨", px(o.x), fy(o.y), s * (0.32 + 0.12 * a));
        });
        cx.globalAlpha = 1;
      }
      // 발자국
      if (trail) cx.drawImage(trail, 0, 0, W, H);
      // 목표 (도착하면 소풍 돗자리)
      const g = st.goal,
        gb = st.won ? 1.25 + 0.1 * Math.sin(t * 10) : 1 + 0.06 * Math.sin(t * 3);
      if (st.won) {
        dr(cx, "mat", px(g.x), fy(g.y) + s * 0.1, s * 1.24);
      }
      cx.fillStyle = "rgba(255,213,74,.45)";
      cx.beginPath();
      cx.arc(px(g.x), fy(g.y), s * 0.36 * gb, 0, 7);
      cx.fill();
      dr(cx, st.pair[2], px(g.x), fy(g.y) + Math.sin(t * 3) * s * 0.03, s * 0.6 * gb);
      // 특수 칸
      const hidden = kidHidden();
      let friend = null;
      st.items.forEach((it, c) => {
        const o = center(c),
          x = px(o.x),
          y = fy(o.y);
        if (it.kind === "star" || it.kind === "fruit") {
          if (it.done) return;
          const b = Math.sin(t * 3 + c) * s * 0.04;
          shadow(x, y + s * 0.2, s * 0.15);
          dr(cx, it.e, x, y - b, s * 0.42, it.kind === "star" ? Math.sin(t * 2 + c) * 0.15 : 0);
        } else if (it.kind === "bubble") {
          if (it.done) return;
          const k = 1 + Math.sin(t * 4 + c) * 0.06;
          cx.globalAlpha = 0.9;
          dr(cx, "🫧", x, y - s * 0.04, s * 0.5 * k);
          cx.globalAlpha = 1;
        } else if (it.kind === "bush") {
          if (!hidden) drawBush(c, 1);
        } else if (it.kind === "friend") friend = it;
      });
      // 친구 (기다리는 중이면 손 흔들기, 따라오는 중이면 졸졸)
      if (friend) {
        const fxp = px(friend.x),
          fyy = fy(friend.y);
        const hop = friend.done ? Math.abs(Math.sin(t * 9)) * s * 0.05 : Math.abs(Math.sin(t * 3)) * s * 0.03;
        shadow(fxp, fyy + s * 0.2, s * 0.17);
        dr(cx, friend.e, fxp, fyy - hop, s * 0.5, friend.done ? 0 : Math.sin(t * 3) * 0.12);
        if (!friend.done) dr(cx, "👋", fxp + s * 0.26, fyy - s * 0.3 + Math.sin(t * 6) * s * 0.03, s * 0.24, Math.sin(t * 6) * 0.4);
      }
      // 술래
      const ch = st.ch;
      if (ch) drawChaser(ch, t);
      // 캐릭터 (튕김·기울기·간지럼 흔들기)
      let bx = 0,
        by = 0;
      if (st.bump > 0) {
        const k = Math.sin(st.bump * Math.PI) * s * 0.09;
        bx = -st.bumpDir.x * k;
        by = -st.bumpDir.y * k;
      }
      const p = st.p;
      const lift = st.dragging ? 1.12 : 1;
      const hop = st.won ? Math.abs(Math.sin(t * 9)) * s * 0.14 : 0;
      const wig = ch && ch.mode === "hug" ? Math.sin(t * 22) * 0.22 : 0;
      shadow(px(p.x) + bx, fy(p.y) + s * 0.3, s * 0.26 * (1 + Math.abs(st.tilt) * 0.8));
      if (ctx.me) {
        // 내 얼굴: 동그란 얼굴 그림 (동물 그림과 같은 자리·기울기·폴짝)
        const sz = s * 0.72 * lift;
        cx.save();
        cx.translate(px(p.x) + bx, fy(p.y) + by - hop - (lift - 1) * s * 0.4);
        cx.rotate(st.tilt + wig);
        cx.drawImage(ctx.me.spr, -sz / 2, -sz / 2, sz, sz);
        cx.restore();
      } else dr(cx, st.pair[0], px(p.x) + bx, fy(p.y) + by - hop - (lift - 1) * s * 0.4, s * 0.74 * lift, st.tilt + wig);
      if (hidden) drawBush(st.bushCell, 0.93);
      // 소풍: 모은 것들이 목표 둘레에서 폴짝, 과일은 냠냠 먹으면 작아짐
      if (st.won && st.got && st.got.length) {
        const eat = st.eatAt ? Math.min(1, (performance.now() - st.eatAt) / 1100) : 0;
        st.got.forEach((it, k) => {
          // 목표 아래쪽 반원에 둘러앉기 (캐릭터 얼굴을 가리지 않게)
          const n = st.got.length,
            a = Math.PI * (0.12 + (0.76 * (k + 0.5)) / n);
          const sz = it.kind === "fruit" ? 1 - eat * 0.85 : 1;
          if (sz <= 0.05) return;
          const x = px(g.x) + Math.cos(a) * s * 0.5,
            y = fy(g.y) + s * 0.06 + Math.sin(a) * s * 0.34 - Math.abs(Math.sin(t * 8 + k)) * s * 0.06;
          dr(cx, it.e, x, y, s * 0.3 * sz);
        });
      }
      // 반짝·하트 같은 짧은 효과
      if (st.fx.length) {
        const nowp = performance.now();
        st.fx = st.fx.filter((f) => nowp - f.t0 < f.dur);
        for (const f of st.fx) {
          const a = (nowp - f.t0) / f.dur;
          cx.globalAlpha = 1 - a;
          dr(cx, f.e, px(f.x + f.vx * a), fy(f.y) - a * s * f.up, s * f.size * (0.7 + a * 0.5));
        }
        cx.globalAlpha = 1;
      }
      // 힌트용 투명 점: 위치가 바뀔 때만 옮김
      const sl = Math.round(px(p.x)), stp = Math.round(fy(p.y));
      if (sl !== st._sl || stp !== st._st) {
        st._sl = sl;
        st._st = stp;
        spot.style.transform = "translate(" + sl + "px," + stp + "px)";
      }
    }
    function drawChaser(ch, t) {
      const x = px(ch.x),
        y = fy(ch.y);
      if (ch.mode === "nap") {
        // 둥지(점토 방석)에서 낮잠
        cx.fillStyle = "rgba(0,0,0,.14)";
        cx.beginPath();
        cx.ellipse(x, y + s * 0.16, s * 0.3, s * 0.11, 0, 0, 7);
        cx.fill();
        dr(cx, "nest", x, y + s * 0.08, s * 0.74);
        const br = 1 + Math.sin(t * 2.2) * 0.04;
        dr(cx, ch.e, x, y - s * 0.06, s * 0.5 * br, -0.35);
        const nf = ART.nestF,
          nb = ART.nest;
        if (ready(nf) && ready(nb)) {
          // 앞면은 둥지 그림의 아래쪽에 맞춤 → 폭 닿게 안겨 보임
          const k = (s * 0.74) / Math.max(nb.naturalWidth, nb.naturalHeight);
          cx.drawImage(nf, x - (nf.naturalWidth * k) / 2, y + s * 0.08 + (nb.naturalHeight * k) / 2 - nf.naturalHeight * k, nf.naturalWidth * k, nf.naturalHeight * k);
        }
        const zz = (t * 0.6) % 1;
        cx.globalAlpha = 1 - zz;
        dr(cx, "💤", x + s * (0.2 + zz * 0.12), y - s * (0.28 + zz * 0.25), s * 0.26);
        cx.globalAlpha = 1;
        return;
      }
      let rot = 0,
        sx = 1,
        sy = 1,
        dy = 0,
        dx = 0,
        size = 0.68;
      const run = ch.mode === "run" || ch.mode === "home" || ch.mode === "join";
      if (run) {
        dy = -Math.abs(Math.sin(t * (ch.near ? 11 : 8))) * s * 0.06;
        rot = Math.sin(t * 8) * 0.08;
      } else if (ch.mode === "sit") {
        sx = 1.08;
        sy = 0.86;
        dy = s * 0.05;
      } else if (ch.mode === "wake" || ch.mode === "stand") {
        const k = Math.sin(t * 7) * 0.06;
        sx = 1 - k;
        sy = 1 + k;
      } else if (ch.mode === "spin") rot = t * 14;
      else if (ch.mode === "look") {
        dx = Math.sin(t * 3.5) * s * 0.06;
        rot = Math.sin(t * 3.5) * 0.2;
      } else if (ch.mode === "hug") rot = Math.sin(t * 22) * 0.25;
      if (ch.mode === "join" && ch.arrived) dy = -Math.abs(Math.sin(t * 9)) * s * 0.12;
      shadow(x + dx, y + s * 0.28, s * 0.24);
      cx.save();
      cx.translate(x + dx, y + dy);
      cx.scale(sx, sy);
      dr(cx, ch.e, 0, 0, s * size, rot);
      cx.restore();
      // 머리 위 신호
      let sig = null;
      if (ch.mode === "hug") sig = "💕";
      else if (ch.mode === "spin") sig = "💫";
      else if (ch.mode === "look") sig = "❓";
      else if (ch.mode === "sit") sig = "💤";
      else if (ch.mode === "run" && ch.near) sig = "😆";
      else if (ch.mode === "run" && ch.mid) sig = "🎵";
      else if (ch.mode === "join" && ch.arrived) sig = "💕";
      if (sig) {
        const b = Math.sin(t * 6) * s * 0.03;
        dr(cx, sig, x + dx + s * 0.26, y - s * 0.42 + b, s * (sig === "💕" ? 0.34 : 0.28));
      }
      if (ch.mode === "wake" && ch.t < 3.2) {
        cx.fillStyle = "#fff";
        cx.strokeStyle = "rgba(47,58,102,.8)";
        cx.lineWidth = s * 0.06;
        cx.font = "bold " + Math.round(s * 0.5) + "px Jua, sans-serif";
        cx.textAlign = "center";
        cx.textBaseline = "middle";
        const n = String(Math.max(1, Math.ceil(ch.t)));
        cx.strokeText(n, x, y - s * 0.62);
        cx.fillText(n, x, y - s * 0.62);
      }
    }

    /* ---------- 손가락 ---------- */
    const toCell = (e) => {
      const r = cv.getBoundingClientRect();
      const x = ((e.clientX - r.left) * W) / r.width,
        y = ((e.clientY - r.top) * H) / r.height;
      return { x: (x - ox) / s, y: (y - oy - fo) / s };
    };
    let pid = null,
      off = { x: 0, y: 0 },
      lastBump = 0,
      lastWallTalk = 0,
      lastGrabTalk = 0,
      lastHintReset = 0;
    cv.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      A.unlock();
      if (!st.ready || st.won || pid !== null) return;
      const q = toCell(e);
      const d = Math.hypot(q.x - st.p.x, q.y - st.p.y);
      if (d > 0.95) {
        st.bump = 1;
        st.bumpDir = { x: 0, y: 1 };
        A.sfx("tap");
        if (performance.now() - lastGrabTalk > 4000) {
          lastGrabTalk = performance.now();
          ctx.tell(ctx.me ? "내 얼굴을 손가락으로 꾹 잡고 끌어요!" : U.josa(st.pair[1], "을/를") + " 손가락으로 꾹 잡고 끌어요!");
        }
        return;
      }
      pid = e.pointerId;
      try {
        cv.setPointerCapture(pid);
      } catch (_) {}
      off = { x: st.p.x - q.x, y: st.p.y - q.y };
      st.dragging = true;
      A.sfx("pick");
    });
    cv.addEventListener("pointermove", (e) => {
      if (e.pointerId !== pid || st.won) return;
      e.preventDefault();
      const q = toCell(e);
      const tx = q.x + off.x,
        ty = q.y + off.y;
      const bx = st.p.x,
        by = st.p.y;
      const blocked = moveToward(tx, ty);
      const moved = Math.hypot(st.p.x - bx, st.p.y - by);
      const now = performance.now();
      if (moved > 0) {
        st.lastMove = now;
        st.glowUntil = 0;
        // 가는 쪽으로 살짝 기울기
        st.tiltT = U.clamp((st.p.x - bx) * 4.5, -0.2, 0.2);
        st.tiltAt = now;
        // 친구가 따라올 길 기록
        const lt = st.track[st.track.length - 1];
        if (!lt || Math.hypot(st.p.x - lt.x, st.p.y - lt.y) > 0.06) {
          st.track.push({ x: st.p.x, y: st.p.y });
          if (st.track.length > 120) st.track.shift();
        }
        const lf = st.steps[st.steps.length - 1] || st.lastFoot;
        if (Math.hypot(st.p.x - lf.x, st.p.y - lf.y) > 0.34) {
          const a = Math.atan2(st.p.y - lf.y, st.p.x - lf.x);
          const f = { x: lf.x + Math.cos(a) * 0.34, y: lf.y + Math.sin(a) * 0.34, a };
          st.steps.push(f);
          if (st.steps.length > 400) st.steps.shift();
          stamp(f);
          if (st.steps.length % 2) A.note(U.pick(["C6", "E6", "G6"]), { inst: "marimba", dur: 0.08, vol: 0.05 });
        }
        touchItems();
      }
      if (now - lastHintReset > 1000) {
        lastHintReset = now;
        setHint();
      }
      if (blocked && Math.hypot(tx - st.p.x, ty - st.p.y) > 0.45 && now - lastBump > 650) {
        lastBump = now;
        const d = Math.hypot(tx - st.p.x, ty - st.p.y) || 1;
        st.bump = 1;
        st.bumpDir = { x: (tx - st.p.x) / d, y: (ty - st.p.y) / d };
        A.sfx("boing");
        if (now - lastWallTalk > 7000) {
          lastWallTalk = now;
          ctx.tell(U.pick(["앗, 벽이에요! 다른 길로 가 봐요.", "콩! 여기는 막혔어요.", "벽이네! 길을 찾아봐요."]));
        }
      }
      if (Math.hypot(st.p.x - st.goal.x, st.p.y - st.goal.y) < 0.32) arrive();
    });
    const up = (e) => {
      if (e.pointerId !== pid) return;
      pid = null;
      st.dragging = false;
      if (!st.won) A.sfx("drop");
    };
    cv.addEventListener("pointerup", up);
    cv.addEventListener("pointercancel", up);
    // 새 판에서는 잡고 있던 손가락을 놓은 것으로 (이어서 끌리지 않게)
    ctx.mzDrop = () => {
      pid = null;
      st.dragging = false;
    };

    function setHint() {
      ctx.hint(() => spot, (ctx.me ? "내 얼굴을" : U.josa(st.pair[1], "을/를")) + " 끌어서 " + st.pair[3] + "까지" + " 데려다 줘요!");
    }
    ctx.mzSetHint = setHint;

    /* ---------- 내 얼굴로 하기 ----------
       사진을 찍거나 골라 얼굴을 동그랗게 맞추면(KP.faceCrop) 그 얼굴이 미로를 달림. 여러 명 등록 가능(형제).
       KP.db "photos" {id:"me-…", kind:"me", img, t} — 이 기기 안에만 저장. 고른 것은 store "maze:me" (없으면 동물 친구) */
    ctx.me = null; // { id, img, spr(동그란 얼굴 그림) }
    const meSprite = (url) =>
      new Promise((res) => {
        const im = new Image();
        im.onload = () => {
          const Z = 256,
            c = document.createElement("canvas");
          c.width = c.height = Z;
          const g = c.getContext("2d");
          g.save();
          g.beginPath();
          g.arc(Z / 2, Z / 2, Z / 2 - 10, 0, Math.PI * 2);
          g.clip();
          g.drawImage(im, 10, 10, Z - 20, Z - 20);
          g.restore();
          // 노란 둘레 + 하얀 테두리 (길 바닥색과 구분)
          g.lineWidth = 14;
          g.strokeStyle = "#ffd54a";
          g.beginPath();
          g.arc(Z / 2, Z / 2, Z / 2 - 7, 0, Math.PI * 2);
          g.stroke();
          g.lineWidth = 10;
          g.strokeStyle = "#fff";
          g.beginPath();
          g.arc(Z / 2, Z / 2, Z / 2 - 15, 0, Math.PI * 2);
          g.stroke();
          res(c);
        };
        im.onerror = () => res(null);
        im.src = url;
      });
    const paintMe = () => {
      bMe.innerHTML = ctx.me ? '<img alt="" src="' + KP.safeImg(ctx.me.img) + '">' : KP.ui("kid", "🧒");
    };
    const useMe = async (rec) => {
      if (!rec) {
        ctx.me = null;
        KP.store.set("maze:me", "");
      } else {
        const spr = await meSprite(rec.img);
        ctx.me = spr ? { id: rec.id, img: rec.img, spr } : null;
        KP.store.set("maze:me", ctx.me ? rec.id : "");
      }
      paintMe();
      if (st.ready && ctx._active) {
        ctx.say(ctx.mzIntro(), false);
        setHint();
      }
    };
    ctx.mzLoadMe = async () => {
      const id = KP.store.get("maze:me", "");
      const rec = id ? await KP.db.get("photos", id) : null;
      if (rec && rec.img) await useMe(rec);
      else paintMe();
    };
    const closePick = () => board.querySelectorAll(".mzPick").forEach((e) => e.remove());
    ctx.mzClosePick = closePick;
    async function openPick() {
      const list = ((await KP.db.all("photos")) || []).filter((p) => p.kind === "me" && p.img).sort((a, b) => a.t - b.t);
      if (!ctx._active) return;
      closePick();
      const ov = U.el("div", "mzPick"),
        boxEl = U.el("div", "mzPickBox", "<h3>" + KP.E("🧒") + " 누구로 할까요?</h3>"),
        grid = U.el("div", "mzPickGrid");
      const tile = (html, label, now, fn) => {
        const t = U.btn('<span class="ph">' + html + "</span><span>" + label + "</span>", "mzPickT" + (now ? " now" : ""));
        t.addEventListener("click", fn);
        grid.appendChild(t);
        return t;
      };
      tile(pic(st.pair ? st.pair[0] : "🐶"), "동물 친구", !ctx.me, () => {
        closePick();
        A.sfx("pop");
        useMe(null);
      });
      list.forEach((p, i) => {
        const t = tile('<img alt="" src="' + KP.safeImg(p.img) + '">', "얼굴 " + (i + 1), ctx.me && ctx.me.id === p.id, () => {
          closePick();
          A.sfx("select");
          useMe(p);
        });
        // ✖ 꾹 누르면 지우기 (숨은 그림 찾기 사진과 같은 방식)
        const del = U.el("span", "mzPickDel", "✖");
        t.appendChild(del);
        del.addEventListener("click", (e) => e.stopPropagation());
        KP.hold(del, 1500, async () => {
          if ((await KP.db.del("photos", p.id)) === false) return KP.toast("지우지 못했어요. 다시 해 주세요.");
          if (ctx.me && ctx.me.id === p.id) await useMe(null);
          openPick();
        });
      });
      tile(KP.ui("camera", "📷"), "새 얼굴", false, async () => {
        KP.audio.unlock();
        const url = await KP.faceCrop.pick();
        if (!url || !ctx._active) return;
        const rec = { id: "me-" + Date.now(), kind: "me", img: url, t: Date.now() };
        if ((await KP.db.put("photos", rec)) === false) return KP.toast("저장하지 못했어요. 기기 저장 공간을 확인해 주세요.");
        closePick();
        A.sfx("levelup");
        await useMe(rec);
      });
      boxEl.append(grid, U.el("div", "mzPickNote", "사진은 이 기기 안에만 저장돼요 · ✖ 꾹 누르면 지워요"));
      ov.appendChild(boxEl);
      ov.addEventListener("click", (e) => e.target === ov && closePick());
      board.appendChild(ov);
    }
    bMe.addEventListener("click", () => {
      KP.audio.unlock();
      if (st.dragging) return;
      A.sfx("tap");
      openPick();
    });
    const fx = (x, y, e, o = {}) => st.fx.push(Object.assign({ x, y, e, t0: performance.now(), dur: 700, up: 0.6, vx: 0, size: 0.32 }, o));

    /* ---------- 길 위 특수 칸 ---------- */
    const collectibles = () => [...st.items.values()].filter((it) => it.kind === "star" || it.kind === "fruit");
    function touchItems() {
      const p = st.p;
      st.items.forEach((it, c) => {
        if (it.done) return;
        const o = center(c);
        const d = Math.hypot(p.x - o.x, p.y - o.y);
        if ((it.kind === "star" || it.kind === "fruit") && d < 0.42) {
          it.done = true;
          if (it.kind === "star") A.sfx("sparkle");
          else {
            A.sfx("pop");
            A.note("E6", { inst: "marimba", dur: 0.12, vol: 0.12, when: 0.08 });
          }
          for (let k = 0; k < 3; k++) fx(o.x, o.y, "✨", { vx: (k - 1) * 0.35, up: 0.7 + k * 0.1, size: 0.26 });
          renderBag();
          const all = collectibles();
          if (all.every((x) => x.done)) KP.voice.say(all[0].kind === "star" ? "별을 다 모았어요!" : "과일 부자!");
          else KP.voice.say("반짝!");
        } else if (it.kind === "friend" && d < 0.55) {
          it.done = true;
          A.sfx("good");
          fx(it.x, it.y, "💕", { up: 0.8, size: 0.34, dur: 900 });
          KP.voice.say("친구 찾았다!");
        }
      });
    }
    function renderBag() {
      const list = collectibles();
      bag.style.display = list.length ? "" : "none";
      bag.innerHTML = list.map((it) => '<span class="mzI' + (it.done ? " got" : "") + '">' + KP.E(it.e) + "</span>").join("");
    }
    const kidHidden = () => st.bushCell != null && !st.won && cellOf(st.p) === st.bushCell && Math.hypot(st.p.x - center(st.bushCell).x, st.p.y - center(st.bushCell).y) < 0.45;
    /** 술래용 칸(비눗방울·덤불)을 놓거나 치움 — 술래를 켜고 끌 때도 씀 */
    function placeChaseItems(on) {
      st.items.forEach((it, c) => (it.kind === "bubble" || it.kind === "bush") && st.items.delete(c));
      st.bushCell = null;
      if (!on) return;
      const free = (c) => !st.items.has(c) && c !== st.startCell && c !== st.goalCell && (!st.reach || st.reach.has(c));
      // 비눗방울: 정답 길 위(아이가 지나간 뒤 따라오는 술래가 밟게)
      const sol = st.sol;
      const nb = ctx.level >= 3 ? 2 : 1;
      const spots = nb === 2 ? [0.4, 0.72] : [0.55];
      for (const f of spots) {
        const k0 = Math.round((sol.length - 1) * f);
        for (const dk of [0, 1, -1, 2, -2]) {
          const c = sol[k0 + dk];
          if (c != null && free(c) && k0 + dk > 1 && k0 + dk < sol.length - 1) {
            st.items.set(c, { kind: "bubble", e: "🫧", done: false });
            break;
          }
        }
      }
      // 숨는 덤불: 막다른 길 한 곳 (출발 칸 근처는 피함). 막다른 길이 모두 차 있으면 정답 길 밖의 칸
      const far = (c) => free(c) && solve(st.startCell, c).length > 2;
      const onSol = new Set(sol);
      const dead = U.shuffle(st.deadEnds.filter(far));
      const off = U.shuffle([...Array(st.cols * st.rows).keys()].filter((c) => !onSol.has(c) && free(c)));
      const pool = dead.length ? dead : off.filter(far).length ? off.filter(far) : off;
      if (pool.length) {
        st.bushCell = pool[0];
        st.items.set(pool[0], { kind: "bush", done: false });
      }
    }
    ctx.mzPlaceChaseItems = placeChaseItems;

    /** 새 판 만들기 (칸 수는 next 가 화면에 맞춰 정함) */
    ctx.mzRound = (cols, rows) => {
      const lv = ctx.level;
      st.cols = cols;
      st.rows = rows;
      st.open = gen(cols, rows);
      braid(st.open, cols, rows, lv === 1 ? (cols * rows >= 12 ? 2 : 1) : lv === 2 ? 1 : 2);
      st.seed = (Math.random() * 1e9) | 0;
      // 출발은 무작위 모서리, 목표는 반대쪽 모서리
      const corner = U.rand(4);
      const sx = corner & 1 ? cols - 1 : 0,
        sy = corner & 2 ? rows - 1 : 0;
      const gx = cols - 1 - sx,
        gy = rows - 1 - sy;
      st.outDir = { x: sx === 0 ? -1 : 1, y: sy === 0 ? -1 : 1 }; // 출발 칸에서 바깥 모서리 쪽
      st.nestCorner = [sx === 0 ? 0 : cols, sy === 0 ? 0 : rows];
      st.startCell = sy * cols + sx;
      st.p = { x: sx + 0.5, y: sy + 0.5 };
      st.lastFoot = { x: st.p.x, y: st.p.y };
      st.goal = { x: gx + 0.5, y: gy + 0.5 };
      st.goalCell = gy * cols + gx;
      st.sol = solve(st.startCell, st.goalCell);
      st.steps = [];
      st.track = [{ x: st.p.x, y: st.p.y }];
      st.won = false;
      st.got = null;
      st.eatAt = 0;
      st.bump = 0;
      st.bumpDir = { x: 0, y: 0 };
      st.tilt = 0;
      st.tiltT = 0;
      st.dragging = false;
      st.glowUntil = 0;
      st.fx = [];
      st.lastMove = performance.now();
      st.roundId = (st.roundId || 0) + 1;
      ctx.pairIdx = (ctx.pairIdx + 1) % ctx.PAIRS.length;
      st.pair = ctx.PAIRS[ctx.pairIdx];
      st.themeId = st.pair[4] || "garden";
      st.theme = THEMES[st.themeId];
      const tid = st.themeId;
      if (!texOk(tid)) texLoad(tid).then(() => ctx._active && st.ready && st.themeId === tid && layout());
      // 다음 판 테마는 놀이 중에 미리 읽어 둠
      const nx = ctx.PAIRS[(ctx.pairIdx + 1) % ctx.PAIRS.length][4] || "garden";
      texOk(nx) || setTimeout(() => ctx._active && texLoad(nx), 1500);
      // 특수 칸
      st.items = new Map();
      st.deadEnds = [];
      for (let c = 0; c < cols * rows; c++) if (deg(st.open[c]) === 1 && c !== st.startCell && c !== st.goalCell) st.deadEnds.push(c);
      const onSol = new Set(st.sol);
      // 목표 칸을 지나지 않고 갈 수 있는 칸만 (목표 너머에 두면 먼저 도착해 버려 못 모음)
      st.reach = new Set([st.startCell]);
      for (const q = [st.startCell]; q.length; ) {
        const c = q.shift();
        for (const [bit, dx, dy] of DIRS) {
          const n = c + dy * cols + dx;
          if (st.open[c] & bit && n !== st.goalCell && !st.reach.has(n)) {
            st.reach.add(n);
            q.push(n);
          }
        }
      }
      const free = (c) => !st.items.has(c) && c !== st.startCell && c !== st.goalCell && st.reach.has(c);
      // 모으기: 별 또는 과일 2~3개 — 막다른 길 우선, 1단계는 하나를 정답 길 위에(규칙을 자연스럽게 익히게)
      const nItem = lv === 1 ? 2 : lv === 2 ? 2 + U.rand(2) : 3;
      const fruit = Math.random() < 0.5;
      const fr = U.shuffle(FRUITS.slice());
      const spots = [];
      if (lv === 1) {
        const mid = st.sol.slice(1, -1);
        if (mid.length) spots.push(mid[Math.floor(mid.length / 2)]);
      }
      const offSol = U.shuffle([...Array(cols * rows).keys()].filter((c) => !onSol.has(c) && deg(st.open[c]) > 1));
      const onPath = U.shuffle(st.sol.slice(2, -1));
      for (const c of U.shuffle(st.deadEnds.slice()).concat(offSol, onPath)) {
        if (spots.length >= nItem) break;
        if (!spots.includes(c) && free(c)) spots.push(c);
      }
      spots.forEach((c, k) => st.items.set(c, { kind: fruit ? "fruit" : "star", e: fruit ? fr[k % fr.length] : "⭐", done: false }));
      // 친구 구하기 (2·3단계 일부 판): 정답 길 중간에서 기다림
      if (lv >= 2 && Math.random() < 0.4) {
        const k0 = Math.floor(st.sol.length / 2);
        for (const dk of [0, 1, -1, 2, -2]) {
          const c = st.sol[k0 + dk];
          if (c != null && free(c) && k0 + dk > 1 && k0 + dk < st.sol.length - 1) {
            const o = center(c);
            st.items.set(c, { kind: "friend", e: U.pick(FRIENDS), done: false, x: o.x, y: o.y });
            break;
          }
        }
      }
      // 술래
      st.ch = null;
      st.bushCell = null;
      const chaseOn = KP.store.get("maze:chase", false) && lv >= 2;
      if (chaseOn) {
        addChaser();
        // 아이는 둥지 반대쪽으로 살짝 비켜 서서 시작 (겹치지 않게)
        st.p.x -= st.outDir.x * 0.14;
        st.p.y -= st.outDir.y * 0.14;
        st.lastFoot = { x: st.p.x, y: st.p.y };
        st.track = [{ x: st.p.x, y: st.p.y }];
      }
      placeChaseItems(chaseOn);
      // 남은 막다른 길에는 테마 소품 (막힌 쪽 벽 위)
      st.props = [];
      let pk = U.rand(3);
      for (const c of st.deadEnds) {
        if (st.items.has(c)) continue;
        const dir = DIRS.find(([b]) => st.open[c] & b);
        if (!dir) continue;
        st.props.push({ c, dx: -dir[1], dy: -dir[2], e: st.theme.props[pk++ % st.theme.props.length] });
      }
      renderBag();
      st.ready = true;
      layout();
    };
    function addChaser() {
      const cs = ctx.CHASERS[st.pair[1]] || ["🐶", "강아지"];
      const sc = center(st.startCell);
      const nest = { x: sc.x + st.outDir.x * 0.36, y: sc.y + st.outDir.y * 0.36 };
      st.ch = { e: cs[0], name: cs[1], x: nest.x, y: nest.y, nest, home: st.startCell, mode: "nap", t: 0, idle: 0, near: false, mid: false, catches: 0, grace: 0, speed: ctx.chaseSpeed(), foot: false };
    }
    function chaseOnOff(on) {
      if (on) {
        if (!st.ch) addChaser();
      } else {
        st.ch = null;
        board.classList.remove("near");
      }
      placeChaseItems(on);
    }
    ctx.mzChaseOnOff = chaseOnOff;

    const arrive = async () => {
      if (st.won) return;
      st.won = true;
      st.dragging = false;
      pid = null;
      const rid = st.roundId;
      // 도착 순간의 술래 상태를 기록 (축하 연출 중 바뀌어도 결과는 그대로)
      const ch = st.ch;
      const chase = !!(ch && ch.mode !== "nap");
      const catches = ch ? ch.catches : 0;
      if (ch) {
        ch.mode = "join";
        ch.arrived = false;
        board.classList.remove("near");
      }
      const fr = [...st.items.values()].find((it) => it.kind === "friend" && it.done);
      st.got = collectibles().filter((it) => it.done);
      A.sfx("sparkle");
      KP.voice.say(st.pair[3] + "! 찾았다!");
      ctx.score.add();
      ctx.round++;
      await ctx.wait(1100);
      if (!ctx._active || st.roundId !== rid) return;
      if (st.got.length) {
        // 소풍: 모은 과일은 냠냠, 별은 반짝
        st.eatAt = performance.now();
        const fruit = st.got[0].kind === "fruit";
        A.sfx(fruit ? "pop" : "sticker");
        KP.voice.say(fruit ? "냠냠! 맛있다!" : "반짝!");
        await ctx.wait(1300);
        if (!ctx._active || st.roundId !== rid) return;
      }
      if (chase) ctx.chaseResult(true, catches);
      const big = ctx.round % 4 === 0;
      const o = { big };
      if (chase && !catches) o.msg = "술래보다 먼저 도착!";
      else if (fr) {
        o.msg = "친구랑 같이 도착!";
        o.say = "야호! 미로 탈출 성공!";
      } else o.msg = big ? "{부름} 미로 대장!" : "미로 탈출 성공!";
      const okWin = await ctx.win(o);
      if (okWin) ctx.def.next(ctx);
    };

    /* ---------- 술래 ---------- */
    const cellOf = (o) => Math.min(st.rows - 1, Math.max(0, Math.floor(o.y))) * st.cols + Math.min(st.cols - 1, Math.max(0, Math.floor(o.x)));
    const center = (c) => ({ x: (c % st.cols) + 0.5, y: ((c / st.cols) | 0) + 0.5 });
    /** 칸 가운데를 따라 가장 짧은 길로 목표 칸까지 (목표 칸 안에서는 fin 지점으로). 남은 거리 */
    function walk(ch, goalCell, fin, speed, dt) {
      const cc = cellOf(ch);
      let tx, ty;
      if (cc === goalCell) {
        tx = fin.x;
        ty = fin.y;
      } else {
        const here = center(cc);
        const offc = Math.hypot(ch.x - here.x, ch.y - here.y);
        const path = solve(cc, goalCell);
        const nx = path[1] !== undefined ? center(path[1]) : here;
        // 칸 가운데를 지나서 꺾기 (벽을 가로지르지 않게)
        const sameRow = Math.abs(nx.y - here.y) < 0.01;
        const aligned = sameRow ? Math.abs(ch.y - here.y) < 0.02 : Math.abs(ch.x - here.x) < 0.02;
        if (aligned || offc < 0.02) {
          tx = nx.x;
          ty = nx.y;
        } else {
          tx = here.x;
          ty = here.y;
        }
      }
      const dx = tx - ch.x,
        dy = ty - ch.y,
        d = Math.hypot(dx, dy);
      if (d > 0.0001) {
        const k = Math.min(1, (speed * dt) / d);
        ch.x += dx * k;
        ch.y += dy * k;
      }
      return cc === goalCell ? Math.hypot(fin.x - ch.x, fin.y - ch.y) : 9;
    }
    const giggle = () => {
      ["E6", "C6", "G6", "E6", "C7"].forEach((n, i) => A.note(n, { inst: "marimba", when: i * 0.07, dur: 0.12, vol: 0.13 }));
      A.sfx("sparkle");
    };
    const silly = () => {
      A.tone(760, { to: 260, dur: 0.22, vol: 0.14, type: "triangle" });
      A.tone(260, { to: 900, dur: 0.28, vol: 0.12, type: "triangle", when: 0.22 });
      A.tone(900, { to: 380, dur: 0.3, vol: 0.1, type: "triangle", when: 0.5 });
    };
    /** "하나, 둘, 셋! ○○가 잡으러 와요!" — 녹음 조각이 다 있으면 통째로, 아니면 "하나, 둘, 셋!"만 말하고 나머지는 말풍선 글자로 */
    function countVoice(ch) {
      const rest = U.josa(ch.name, "이/가") + " 잡으러 와요!";
      const full = "하나, 둘, 셋! " + rest;
      const nat = KP.voice._natUrls ? KP.voice._natUrls(full) : null;
      ctx.say(ch.e + " " + rest, false);
      KP.voice.say(nat ? full : "하나, 둘, 셋!");
    }
    let stepT = 0;
    function chaseTick(dt) {
      const ch = st.ch;
      if (!ch) return;
      const now = performance.now();
      if (st.won) {
        // 도착: 술래도 목표 옆으로 와서 같이 폴짝
        if (ch.mode !== "join") ch.mode = "join";
        if (!ch.arrived) {
          const g = center(st.goalCell);
          walk(ch, st.goalCell, g, 3.2, dt);
          if (Math.hypot(ch.x - g.x, ch.y - g.y) < 0.62) ch.arrived = true;
        }
        return;
      }
      const hidden = kidHidden();
      const setNear = (n) => {
        if (ch.near !== n) {
          ch.near = n;
          board.classList.toggle("near", n);
        }
      };
      if (ch.mode !== "run") setNear(false);
      switch (ch.mode) {
        case "nap":
          // 아이가 둥지에서 멀어지면 깨서 셋 세고 출발
          if (Math.hypot(st.p.x - ch.nest.x, st.p.y - ch.nest.y) > 1.2) {
            ch.mode = "wake";
            ch.t = 3.2;
            ch.lastN = 0;
            A.sfx("pop");
            countVoice(ch);
          }
          return;
        case "wake": {
          ch.t -= dt;
          const n = Math.ceil(ch.t);
          if (ch.lastN !== n && n <= 3 && n >= 1) {
            ch.lastN = n;
            A.note(["G5", "E5", "C5"][3 - n] || "C5", { inst: "marimba", dur: 0.15, vol: 0.15 });
          }
          if (ch.t <= 0) {
            ch.mode = "run";
            ch.idle = 0;
            ch.grace = Math.max(ch.grace, now + 800);
            ch.speed = ctx.chaseSpeed();
          }
          return;
        }
        case "hug":
          ch.t -= dt;
          if (ch.t <= 0) {
            // 둥지로 돌아가 잠깐 쉬었다가 다시 셋 세고 출발 (아이는 그 자리에서 계속)
            fx(ch.x, ch.y, "✨", { size: 0.4 });
            ch.x = ch.nest.x;
            ch.y = ch.nest.y;
            fx(ch.x, ch.y, "✨", { size: 0.4 });
            ch.mode = "wake";
            ch.t = 4.2;
            ch.lastN = 0;
            ch.grace = now + 6000;
            st.items.forEach((it) => it.kind === "bubble" && (it.done = false)); // 비눗방울도 다시
          }
          return;
        case "spin":
          ch.t -= dt;
          if (ch.t <= 0) ch.mode = "run";
          return;
        case "sit":
          // 손을 뗀 동안은 술래도 계속 쉼 — 다시 잡아야 기지개 켜고 출발.
          // (예전엔 3.5초 뒤 혼자 일어나 달려와서, 길을 보며 생각하느라 멈춘 아이가 손을 안 대고도 잡혔음)
          ch.t += dt;
          if (st.dragging) {
            ch.mode = "stand";
            ch.t = 0.45;
            ch.rested = false;
          }
          return;
        case "stand":
          ch.t -= dt;
          if (ch.t <= 0) ch.mode = "run";
          return;
        case "look":
          ch.t += dt;
          if (!hidden) ch.mode = "run";
          else if (ch.t > 3.5) ch.mode = "home"; // 못 찾으면 둥지로 돌아감 → 아이가 나올 기회
          return;
        case "home": {
          if (!hidden) {
            ch.mode = "run";
            return;
          }
          const hc = center(ch.home);
          if (walk(ch, ch.home, hc, ch.speed * 0.8, dt) < 0.03) {
            ch.mode = "wake";
            ch.t = 3.2;
            ch.lastN = 0;
          }
          bubbleCheck(ch);
          return;
        }
      }
      // ---- run ----
      // 손을 떼면 술래도 잠깐 앉아 쉼 (생각할 여유)
      if (!st.dragging && !ch.rested) {
        ch.idle += dt;
        if (ch.idle > 0.35) {
          ch.mode = "sit";
          ch.t = 0;
          ch.idle = 0;
          setNear(false);
          return;
        }
      } else ch.idle = 0;
      if (st.dragging) ch.rested = false;
      const pc = cellOf(st.p),
        cc = cellOf(ch);
      if (hidden) {
        // 덤불에 숨었으면 덤불 앞 칸까지만 와서 두리번
        const b = st.bushCell;
        const dir = DIRS.find(([bit]) => st.open[b] & bit);
        const front = dir ? b + dir[2] * st.cols + dir[1] : ch.home;
        const fc = center(front);
        setNear(false);
        if (walk(ch, front, fc, ch.speed, dt) < 0.04) {
          ch.mode = "look";
          ch.t = 0;
          if (!ch.saidLook) {
            ch.saidLook = true;
            KP.voice.say("어디 있을까?");
          }
        }
        bubbleCheck(ch);
        return;
      }
      ch.saidLook = false;
      walk(ch, pc, st.p, ch.speed, dt);
      if (bubbleCheck(ch)) return;
      // 거리(길 따라 칸 수)로 가까움 판단 → 웃는 얼굴·두근두근·발소리
      const steps = solve(cellOf(ch), pc).length - 1;
      setNear(steps <= 1);
      ch.mid = steps >= 2 && steps <= 3;
      stepT -= dt;
      if (stepT <= 0) {
        stepT = ch.near ? 0.28 : 0.42;
        const vol = Math.max(0.03, 0.2 - steps * 0.05);
        A.note(ch.foot ? "C4" : "G3", { inst: "marimba", dur: 0.07, vol });
        ch.foot = !ch.foot;
      }
      if (Math.hypot(st.p.x - ch.x, st.p.y - ch.y) < 0.42 && now > ch.grace) caught();
    }
    /** 비눗방울을 밟으면 뱅글뱅글 */
    function bubbleCheck(ch) {
      for (const [c, it] of st.items) {
        if (it.kind !== "bubble" || it.done) continue;
        const o = center(c);
        if (Math.hypot(ch.x - o.x, ch.y - o.y) < 0.3) {
          it.done = true;
          ch.mode = "spin";
          ch.t = 1.5;
          board.classList.remove("near");
          ch.near = false;
          silly();
          for (let k = 0; k < 4; k++) fx(o.x, o.y, "🫧", { vx: (k - 1.5) * 0.3, up: 0.6 + (k % 2) * 0.3, size: 0.22, dur: 900 });
          if (!st.saidSpin) {
            st.saidSpin = true;
            KP.voice.say("하하하!");
          }
          return true;
        }
      }
      return false;
    }
    function caught() {
      const ch = st.ch;
      ch.catches++;
      ch.mode = "hug";
      ch.t = 1.6;
      ch.near = false;
      board.classList.remove("near");
      giggle();
      for (let k = 0; k < 3; k++) fx(st.p.x, st.p.y, "💕", { vx: (k - 1) * 0.4, up: 0.9, size: 0.28, dur: 1200 });
      KP.voice.say(U.pick(["잡았다! 간지럼 간지럼!", "잡았다! 꼭 안아 줄게!", "잡았다! 다시 도망가 봐!"]));
      ctx.chaseResult(false);
    }

    ctx.mzDraw = draw;
    ctx.mzTick = (dt, now) => {
      chaseTick(dt);
      if (st.bump > 0) st.bump = Math.max(0, st.bump - dt * 4);
      // 기울기는 움직임이 멈추면 제자리로
      if (now - (st.tiltAt || 0) > 140) st.tiltT = 0;
      st.tilt += (st.tiltT - st.tilt) * Math.min(1, dt * 12);
      // 따라오는 친구: 아이가 지나온 길을 0.7칸 뒤에서 졸졸
      st.items.forEach((it) => {
        if (it.kind !== "friend" || !it.done) return;
        let acc = 0,
          tgt = st.track[0];
        for (let k = st.track.length - 1; k > 0; k--) {
          acc += Math.hypot(st.track[k].x - st.track[k - 1].x, st.track[k].y - st.track[k - 1].y);
          tgt = st.track[k - 1];
          if (acc >= 0.7) break;
        }
        if (st.track.length < 2) tgt = st.track[0];
        it.x += (tgt.x - it.x) * Math.min(1, dt * 8);
        it.y += (tgt.y - it.y) * Math.min(1, dt * 8);
      });
      // 오래 멈춰 있으면 갈 길을 반짝
      if (st.ready && !st.won && !st.dragging && now - st.lastMove > 10000 && !(st.glowUntil > now)) {
        const here = Math.floor(st.p.y) * st.cols + Math.floor(st.p.x);
        st.glowPath = solve(here, st.goalCell).slice(1, 5);
        st.glowUntil = now + 3000;
        st.lastMove = now;
      }
      // 아무도 안 움직이고 둥실둥실만 할 때는 한 장 걸러 그림 (느린 흔들림이라 30장/초로도 부드러움, 그래픽 힘 절반)
      const calm = !st.dragging && !st.won && st.bump <= 0 && !st.fx.length && !(st.glowUntil > now) && (!st.ch || st.ch.mode === "nap") && now - (st.lastMove || 0) > 600;
      if (calm && (st._half = !st._half)) return;
      draw(now);
    };
    ctx.mzSolve = solve;
  },
  start(ctx) {
    ctx.round = 0;
    ctx.mzClosePick && ctx.mzClosePick();
    ctx.mzLoadMe && ctx.mzLoadMe(); // 지난번에 고른 얼굴(없으면 동물 친구)
    // 술래 속도 배율: 단계별로 기억(2단계에서 잘해도 3단계 첫 판이 갑자기 빠르지 않게). 예전 공용 값은 처음 한 번 옮겨 옴
    const kKey = () => "maze:chaseK:" + Math.max(2, ctx.level);
    ctx.chaseK = () => {
      let v = KP.store.get(kKey(), null);
      if (v == null) {
        v = +KP.store.get("maze:chaseK", 1) || 1;
        KP.store.set(kKey(), v);
      }
      return +v || 1;
    };
    ctx.chaseSpeed = () => [0, 0.85, 0.95, 1.15][ctx.level] * ctx.chaseK();
    ctx.chaseResult = (won, catches) => {
      let k = ctx.chaseK();
      if (won) k = Math.min(1.6, k * (catches ? 1.0 : 1.06));
      else k = Math.max(0.5, k * 0.85);
      KP.store.set(kKey(), k);
    };
    const paint = () => {
      const on = !!KP.store.get("maze:chase", false);
      const st = ctx.mz;
      const cs = (st.pair && ctx.CHASERS[st.pair[1]]) || ["🦊"];
      // 그림 버튼: 술래 얼굴 + 💤(쉬는 중) / 💨(술래잡기 중) — 글을 몰라도 스스로 켜고 끌 수 있게
      ctx.bChase.innerHTML = ctx.mzPic(cs[0]) + (on ? KP.ui("dash", "💨") : KP.ui("sleep", "💤"));
      ctx.bChase.setAttribute("aria-label", on ? "술래잡기 끄기" : "술래잡기 켜기");
      ctx.bChase.classList.toggle("on", on);
      ctx.bChase.style.display = ctx.level >= 2 ? "" : "none";
    };
    ctx.paintChase = paint;
    if (!ctx.bChase._bound) {
      ctx.bChase._bound = true;
      ctx.bChase.addEventListener("click", () => {
        KP.audio.unlock();
        const st = ctx.mz;
        if (!st.ready || st.won || ctx.level < 2) return; // 도착 축하 중에는 무시
        const on = !KP.store.get("maze:chase", false);
        KP.store.set("maze:chase", on);
        KP.audio.sfx(on ? "levelup" : "pop");
        KP.voice.say(on ? "술래잡기 도전! 친구가 쫓아와요. 먼저 도착해요!" : "술래잡기 끝! 천천히 가요.");
        // 새 판으로 바꾸지 않고, 지금 미로·지금 위치 그대로 술래만 들어오고 나감
        ctx.mzChaseOnOff(on);
        ctx.say(ctx.mzIntro(), false);
        paint();
      });
    }
    ctx.mzIntro = () => {
      const U = KP.u,
        st = ctx.mz;
      const [, cn, , gn] = st.pair;
      const who = ctx.me ? "내 얼굴을" : st.pair[0] + " " + U.josa(cn, "을/를"); // 내 얼굴로 하는 중이면 "내 얼굴을"
      if (st.ch) return st.ch.e + " " + U.josa(st.ch.name, "이/가") + " 쫓아와요! " + who + " " + gn + "까지 먼저 데려가요!";
      return who + " 끌어서 " + st.pair[2] + " " + gn + "까지 데려다 줘요!";
    };
    ctx.pairIdx = KP.u.rand(ctx.PAIRS.length);
    this.next(ctx);
    ctx.loop((dt, now) => ctx.mzTick(dt, now));
  },
  next(ctx) {
    const st = ctx.mz;
    ctx.mzDrop && ctx.mzDrop();
    st.ready = false; // 크기만 다시 잼 — 켜 두면 지난 미로를 한 번 더 굽고 버림(판마다 두 번 굽던 것)
    ctx.mzFit();
    const bw = ctx.body.clientWidth,
      bh = ctx.body.clientHeight;
    const land = bw >= bh;
    const ratio = Math.max(bw, bh) / Math.max(1, Math.min(bw, bh));
    const phone = Math.min(bw, bh) < 560;
    let [a, b] = [[3, 3], [5, 4], [7, 6]][ctx.level - 1];
    // 1단계: 길쭉한 화면은 긴 쪽 칸을 늘려 화면을 채움 (폰 세로 3×5, 태블릿 4×3)
    if (ctx.level === 1) a = phone ? (ratio > 1.6 ? 5 : ratio > 1.25 ? 4 : 3) : ratio > 1.3 ? 4 : 3;
    let cols = land ? a : b;
    let rows = land ? b : a;
    st.side = 0;
    // 가로 화면 3단계: 칸 크기는 그대로 두고 좌우 빈 풀밭을 칸으로 채움 (태블릿 약 10~11칸) — 양옆 버튼(모은 것·술래) 자리는 비워 둠
    if (land && ctx.level === 3 && st.W && st.H) {
      // 버튼 자리 = 실제 버튼 너비 (모은 것 칸은 별 개수에 따라 넓어지므로 넉넉히 별 3개 기준) + 여유
      const bagW = Math.max(ctx.mzBag ? ctx.mzBag.offsetWidth : 0, 130),
        chW = ctx.mzRight ? ctx.mzRight.offsetWidth : 100;
      const pad = Math.max(12, Math.min(st.W, st.H) * 0.025),
        side = Math.max(bagW, chW) + 10 + 12;
      const sh = (st.H - pad * 2) / (rows + 0.6);
      const fitCols = Math.floor((st.W - side * 2) / sh - 0.4);
      if (fitCols > cols) {
        cols = Math.min(fitCols, 13);
        st.side = side;
      }
    }
    // 세로로 긴 화면(폰 세로)은 2·3단계에서 칸 크기는 그대로 두고 아래 빈 곳을 줄로 채움 (2단계 최대 7줄, 3단계 최대 9줄)
    if (!land && ctx.level > 1 && st.W && st.H) {
      const top = st.H > st.W * 1.08 ? Math.min(70, st.H * 0.09) : 0,
        pad = Math.max(12, Math.min(st.W, st.H) * 0.025);
      const sw = (st.W - pad * 2) / (cols + 0.4);
      const fitRows = Math.floor((st.H - top - pad * 2) / sw - 0.6);
      rows = Math.max(rows, Math.min(fitRows, ctx.level === 2 ? 7 : 9));
    }
    ctx.mzRound(cols, rows);
    st.saidSpin = false;
    ctx.paintChase && ctx.paintChase();
    // 1단계(술래 없음)를 거쳐 2단계로 다시 오르면 술래가 갑자기 나오지 않게 먼저 알림 (자연 음성 있는 문장) + 술래 단추 반짝
    const back = st.ch && ctx.prevLv === 1 && ctx.level >= 2;
    ctx.prevLv = ctx.level;
    if (back) {
      ctx.chaseWarned = (ctx.chaseWarned || 0) + 1; // 점검용
      ctx.say(ctx.mzIntro(), "술래잡기 도전! 친구가 쫓아와요. 먼저 도착해요!");
      ctx.bChase && KP.u.replay(ctx.bChase, "hintGlow");
    } else ctx.say(ctx.mzIntro());
    ctx.mzSetHint();
  },
});

;

/* ==== js/games/bigkid/missing.js ==== */
/* 무엇이 없어졌을까? — 잘 보고, 커튼이 닫혔다 열리면 사라진 것 찾기
   1단계: 3개 (빈자리가 점선으로 보임) · 보기 3개
   2단계: 4개 (두 종류 2개씩, 빈자리는 그대로, 점선 없음) · 보기 4개(남아 있는 것 1개 섞임)
   3단계: 6개 (남은 것들 자리도 섞임) · 보기 4개(같은 종류끼리)
   - 처음 안내가 끝나면 하나씩 통통 튀며 이름을 불러 줌 → 커튼 닫힘 "눈 감아요! 하나, 둘, 셋!" → 열림
   - 보는 동안 그림을 누르면 통통 튀며 소리가 나고, 커튼이 닫혔을 때 누르면 인형이 폴짝
   - 3차 보강: 처음 안내도 짧게 "잘 봐요!"(기다리다 나간 기록이 있어 첫 문제까지 약 3초 줄임), 닫힌 커튼을 콕 누르면 바로 열림
     틀리면 고른 보기는 흐려지고, 두 번째 틀리면 빈자리에 사라진 것의 그림자
   - 보는 시간 줄이기(2차 보강): 열고 둘째 판부터 안내는 짧게 "잘 봐요!", 1·2단계는 이름 대신 통통+소리만 빠르게(3단계는 이름 그대로)
   - 좁은 세로 화면 1단계(3개): 2+1 로 그림을 크게
   - 점토 장면(2026-12-25): 무대 위 나무 인형 극장(선반 + 점토 커튼). 커튼이 닫히면 인형이 눈을 감고 기다리고,
     맞히면 물건을 숨긴 인형이 빈자리 뒤에서 쏙 올라오며 돌려줌. 한 판의 그림은 모두 한 화풍(KP.clayCls) */
"use strict";
KP.game({
  id: "missing",
  icon: "❓",
  name: "무엇이 없어졌을까?",
  cat: "smart",
  levels: 3,
  score: "⭐",
  art: "clay",
  setup(ctx) {
    const U = KP.u;
    /** 그림의 발밑: 아래 빈칸 비율(fb)과 바닥에 닿는 자리(cx)·폭(w) — 선반에 뜨지 않게 놓고 그림자를 발에 맞춤 */
    const feet = {};
    ctx.foot = (src) =>
      (feet[src] = feet[src] || new Promise((res) => {
        const im = new Image(), no = { fb: 0.04, cx: 0.5, w: 0.6 };
        im.onerror = () => res(no);
        im.onload = () => {
          try {
            const S = 96, c = document.createElement("canvas"), g = c.getContext("2d");
            c.width = c.height = S;
            g.drawImage(im, 0, 0, S, S);
            const a = g.getImageData(0, 0, S, S).data, on = (x, y) => a[(y * S + x) * 4 + 3] > 90;
            let b = S - 1, l = S, r = 0;
            const line = (y) => { for (let x = 0; x < S; x++) if (on(x, y)) return true; };
            while (b > 0 && !line(b)) b--;
            for (let y = b; y > b - 9 && y >= 0; y--) for (let x = 0; x < S; x++) if (on(x, y)) (l = Math.min(l, x)), (r = Math.max(r, x));
            res(r > l ? { fb: (S - 1 - b) / S, cx: (l + r) / 2 / S, w: Math.max(0.2, (r - l) / S) } : no);
          } catch (e) { res(no); }
        };
        im.src = src;
      }));
    ctx.stand = (el, em, cls) => ctx.foot(KP.esrc(em, cls)).then((f) => {
      el.style.setProperty("--fb", f.fb.toFixed(3));
      el.style.setProperty("--fx", (f.cx * 100).toFixed(1) + "%");
      el.style.setProperty("--fw", (f.w * 100 + 14).toFixed(1) + "%");
    });
    KP.css("missing", `
      .msWrap{--wood:url(assets/pizza/board.webp);--clay:url(assets/play-clay/table/clay-tile.webp);flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;padding:6px 12px 14px;gap:8px;
        background:linear-gradient(180deg,rgba(255,226,180,.1),rgba(255,226,180,.24)),url(assets/play-clay/band/bg.jpg) 50% 78%/cover}
      /* 나무 극장: 두꺼운 틀 + 안쪽 벽 + 선반 + 커튼 */
      .msStage{--f:clamp(9px,1.5vw,18px);--v:clamp(16px,3.4vh,30px);position:relative;padding:calc(var(--f) + var(--v) * .35) var(--f) var(--f);border-radius:28px;max-width:100%;
        background:linear-gradient(135deg,rgba(255,226,172,.8),rgba(240,170,92,.5) 35%,rgba(206,126,58,.5) 75%,rgba(120,60,20,.6)),var(--wood) 50% 42%/170%;
        box-shadow:inset 4px 5px 5px rgba(255,240,210,.6),inset -6px -8px 9px rgba(96,46,12,.45),0 9px 0 #8a4f20,8px 22px 20px rgba(60,20,4,.4)}
      .msIn{position:relative;overflow:hidden;border-radius:16px;padding:calc(var(--v) * .8 + 6px) clamp(18px,3.2vw,42px) 0;
        background:var(--clay),radial-gradient(90% 100% at 40% 12%,#ffeec6,#f8d797 60%,#e6b46c)}
      .msIn::after{content:"";position:absolute;inset:0;border-radius:16px;box-shadow:inset 9px 12px 14px rgba(110,54,12,.42),inset -4px 0 8px rgba(110,54,12,.25);pointer-events:none;z-index:1}
      .msBack,.msPl{position:absolute;inset:0;pointer-events:none}
      .msBack{z-index:0}
      .msPl{z-index:1}
      .msPl i{position:absolute;left:0;right:0;height:var(--pl,30px);
        background:linear-gradient(180deg,rgba(255,232,184,.9) 0,rgba(255,220,164,.72) 38%,rgba(255,240,208,.95) 40%,rgba(240,172,94,.55) 50%,rgba(214,134,64,.55) 86%,rgba(120,58,18,.6)),var(--wood) 50% 42%/170%;box-shadow:0 9px 9px -2px rgba(96,44,8,.34)}
      .msRow{position:relative;z-index:2;display:flex;flex-wrap:wrap;justify-content:center;gap:var(--rg,30px) var(--mg,14px);padding-bottom:var(--pl,30px)}
      .msSpot{position:relative;width:var(--ms,120px);height:var(--ms,120px);display:flex;align-items:flex-end;justify-content:center;font-size:calc(var(--ms,120px)*.86);line-height:1;border-radius:24px}
      .msSpot .eb{position:relative;display:block;width:1em;height:1em;margin-bottom:calc(var(--fb,.04) * -1em - var(--pl,30px) * .2);pointer-events:none;animation:msDrop .5s backwards cubic-bezier(.3,.7,.4,1);animation-delay:calc(var(--i,0)*90ms)}
      /* 들어오기: 그림이 위에서 통통 떨어져 선반에 앉음 / 틀리면 선반 친구들이 도리도리 / 보기에 닿는 순간 꾹 눌렸다 튐 */
      @keyframes msDrop{0%{transform:translateY(-70%) scale(.5);opacity:0}55%{transform:translateY(0) scale(1.15,.83);opacity:1}76%{transform:translateY(-11%) scale(.95,1.06)}}
      .msSpot.msNo .e{animation:msNo .52s;transform-origin:50% 92%}
      @keyframes msNo{20%{transform:rotate(-9deg)}45%{transform:rotate(9deg)}70%{transform:rotate(-6deg)}90%{transform:rotate(3deg)}}
      .msAns .choice.msPk .e{animation:msPk .32s}
      @keyframes msPk{0%{transform:scale(1.14,.8)}45%{transform:scale(.92,1.12)}75%{transform:scale(1.04,.97)}}
      .msSpot .eb::before{content:"";position:absolute;left:var(--fx,50%);bottom:calc(var(--fb,.04) * 100%);width:var(--fw,70%);height:.12em;transform:translate(-44%,44%);border-radius:50%;background:radial-gradient(closest-side,rgba(80,36,6,.6),rgba(80,36,6,.32) 55%,rgba(80,36,6,0))}
      .msSpot .e{position:relative;display:block;width:1em;height:1em}
      .msSpot.jump{animation:none}
      .msSpot.jump .e{animation:msJump .5s;transform-origin:50% 92%}
      @keyframes msJump{12%{transform:scale(1.12,.84)}42%{transform:translateY(-15%) scale(.96,1.08)}70%{transform:scale(1.1,.88)}86%{transform:scale(.98,1.03)}}
      .msSpot:active .e{transform:scale(1.1,.86)}
      .msSpot.gap::after{content:"";position:absolute;inset:8% 6% 4%;border:4px dashed rgba(150,84,28,.6);border-radius:24px;background:rgba(255,248,226,.35)}
      .msSpot.back .eb{animation:none}
      .msSpot.back .e{animation:msGive 1s cubic-bezier(.4,0,.5,1) backwards;transform-origin:50% 92%}
      @keyframes msGive{0%{transform:translateY(-46%) scale(.2) rotate(-40deg);opacity:0}25%{transform:translateY(-72%) scale(.8) rotate(12deg);opacity:1}45%{transform:translateY(-66%) scale(.85) rotate(-8deg)}66%{transform:translateY(0) scale(1.2,.76)}80%{transform:scale(.94,1.08)}90%{transform:scale(1.04,.97)}}
      /* 빈자리 뒤에서 올라오는 숨긴 친구 — 칸 아래(선반)에서 잘림 */
      .msThief{position:absolute;overflow:hidden}
      .msThief img{position:absolute;left:50%;bottom:-20%;width:112%;margin-left:-56%;transform:translateY(105%);animation:msPeek 1.5s cubic-bezier(.3,1.3,.5,1) forwards}
      @keyframes msPeek{22%{transform:translateY(0)}40%{transform:translateY(4%) rotate(-7deg)}58%{transform:translateY(0) rotate(7deg)}76%,100%{transform:translateY(3%) rotate(0)}}
      /* 점토 커튼: 열려 있을 때는 양쪽에 주름져 모여 있음 */
      .msCur{position:absolute;top:0;bottom:0;width:51%;z-index:3;transition:transform .7s cubic-bezier(.5,0,.3,1);
        background:linear-gradient(180deg,rgba(80,6,18,.4),rgba(80,6,18,0) 22%,rgba(80,6,18,0) 80%,rgba(80,6,18,.3)),repeating-linear-gradient(90deg,#a81c30 0,#e2465a 14px,#f0697a 22px,#d53a4e 34px,#a81c30 46px)}
      .msCur::after{content:"";position:absolute;left:0;right:0;bottom:0;height:clamp(9px,1.6vh,15px);background:linear-gradient(180deg,#ffe9a8,#f2b63e 50%,#c47d1c)}
      .msCur.l{left:0;transform-origin:0 0;transform:scaleX(.07)}
      .msCur.r{right:0;transform-origin:100% 0;transform:scaleX(.07)}
      .msStage.closed .msCur{transform:none}
      .msVal{position:absolute;z-index:4;left:-8px;right:-8px;top:-5px;height:calc(var(--f) + var(--v) * 1.25);pointer-events:none;filter:drop-shadow(3px 5px 3px rgba(80,20,4,.4))}
      .msVal::before,.msVal::after{content:"";position:absolute;left:0;right:0}
      .msVal::before{top:0;height:62%;border-radius:18px 18px 0 0;background:var(--clay),linear-gradient(180deg,rgba(255,255,255,.55),rgba(255,255,255,0) 45%,rgba(120,20,20,.12)),linear-gradient(90deg,#ee5c5c 50%,#fff3dc 50%) 0 0/80px 100% round}
      .msVal::after{top:60%;height:40%;background:radial-gradient(ellipse 25% 100% at 25% 0,#ee5c5c 0 94%,rgba(238,92,92,0) 98%) 0 0/80px 100% round,radial-gradient(ellipse 25% 100% at 75% 0,#fff3dc 0 94%,rgba(255,243,220,0) 98%) 0 0/80px 100% round}
      /* 커튼 앞에서 눈 감고 기다리는 인형 */
      .msEyes{position:absolute;inset:0;z-index:4;display:flex;align-items:flex-end;justify-content:center;pointer-events:none;overflow:hidden;border-radius:16px}
      .msEyes span{display:block;width:calc(var(--ms,120px) * 1.2);height:calc(var(--ms,120px) * 1.2);margin-bottom:-4%;transform:translateY(110%);transition:transform .35s cubic-bezier(.5,0,.8,.5)}
      .msStage.closed .msEyes span{transform:none;transition:transform .5s .45s cubic-bezier(.3,1.5,.5,1)}
      .msEyes img{display:block;width:100%;height:100%;transform-origin:50% 92%;animation:msSway 1.1s ease-in-out infinite alternate}
      .msEyes .jump{animation:none}
      .msEyes .jump img{animation:msJump .5s}
      @keyframes msSway{from{transform:rotate(-4deg) scale(1.01,.98)}to{transform:rotate(4deg) scale(.99,1.02)}}
      .msShade .e{filter:brightness(0) opacity(.35)}
      .msSpot .msShade.eb::before{display:none}
      .msAns{display:flex;gap:clamp(12px,2.4vw,26px);justify-content:center;flex-wrap:wrap;min-height:var(--an);--an:clamp(84px,min(13vw,17vh),140px);transition:opacity .3s}
      @media (max-width:480px){.msAns{gap:10px;flex-wrap:nowrap}.msAns.four{--an:min(84px,calc((100vw - 82px) / 4))}}
      .msAns.hide{visibility:hidden;opacity:0}
      /* 보기: 도톰한 점토 접시 */
      .msAns .choice{min-width:var(--an);min-height:var(--an);padding:6px;font-size:calc(var(--an) * .74);border-radius:32px;
        background:var(--clay),radial-gradient(75% 70% at 50% 50%,#fffaf0 62%,rgba(255,250,240,0) 64%),linear-gradient(145deg,#fff3da,#f1d3a0);
        box-shadow:inset 3px 4px 4px rgba(255,255,255,.8),inset -4px -5px 7px rgba(150,92,34,.28),0 9px 0 #c98f4e,6px 18px 12px rgba(60,20,4,.38)}
      .msAns .choice .e{display:block;width:1em;height:1em;transition:transform .08s}
      .msAns .choice:active{transform:translateY(6px) scale(1.03,.95);box-shadow:inset 3px 4px 4px rgba(255,255,255,.8),inset -4px -5px 7px rgba(150,92,34,.28),0 3px 0 #c98f4e,3px 8px 8px rgba(60,20,4,.38)}
      .msAns .choice:active .e{transform:scale(1.08,.88)}
      .msAns .choice.right{background:var(--clay),radial-gradient(75% 70% at 50% 50%,#f2fff0 62%,rgba(242,255,240,0) 64%),linear-gradient(145deg,#d4f5c8,#8fd49a);
        box-shadow:inset 3px 4px 4px rgba(255,255,255,.8),inset -4px -5px 7px rgba(50,120,60,.28),0 9px 0 #5fae72,6px 18px 12px rgba(60,20,4,.38)}
      .msAns .choice.off{opacity:.4;pointer-events:none;filter:grayscale(.6)}
    `);
    ctx.wrap = U.el("div", "msWrap");
    ctx.stage = U.el("div", "msStage");
    ctx.box = U.el("div", "msIn");
    ctx.back = U.el("div", "msBack");
    ctx.planks = U.el("div", "msPl");
    ctx.row = U.el("div", "msRow");
    ctx.eyes = U.el("div", "msEyes", '<span><img src="assets/clay/pose/bear-happy.webp" alt="" draggable="false"></span>');
    ctx.box.append(ctx.back, ctx.planks, ctx.row, U.el("div", "msCur l"), U.el("div", "msCur r"), ctx.eyes);
    ctx.stage.append(ctx.box, U.el("div", "msVal"));
    ctx.ans = U.el("div", "msAns hide");
    ctx.wrap.append(ctx.stage, ctx.ans);
    ctx.body.appendChild(ctx.wrap);

    ctx.POOLS = [
      [["🍎", "사과"], ["🍌", "바나나"], ["🍇", "포도"], ["🍓", "딸기"], ["🍉", "수박"], ["🍑", "복숭아"], ["🍒", "체리"], ["🍊", "귤"], ["🍋", "레몬"]],
      [["🐶", "강아지"], ["🐱", "고양이"], ["🐰", "토끼"], ["🐻", "곰"], ["🐼", "판다"], ["🐸", "개구리"], ["🦁", "사자"], ["🐯", "호랑이"], ["🐵", "원숭이"]],
      [["🚗", "자동차"], ["🚌", "버스"], ["🚒", "소방차"], ["🚓", "경찰차"], ["🚜", "트랙터"], ["🚲", "자전거"], ["✈️", "비행기"], ["🚀", "로켓"], ["🚂", "기차"]],
      [["⚽", "공"], ["🎈", "풍선"], ["🧸", "곰 인형"], ["🪀", "요요"], ["🎁", "선물"], ["🥁", "북"], ["🪁", "연"], ["🎨", "물감"], ["🧩", "퍼즐"]],
      [["🍦", "아이스크림"], ["🍩", "도넛"], ["🍪", "쿠키"], ["🧁", "컵케이크"], ["🍭", "사탕"], ["🍰", "케이크"], ["🍕", "피자"], ["🍔", "햄버거"], ["🍞", "빵"]],
    ];
    ctx.msSize = () => {
      const n = ctx.row.children.length || 3;
      const px = (el, k) => parseFloat(getComputedStyle(el)[k]) || 0;
      const W = ctx.wrap.clientWidth - 26 - px(ctx.stage, "paddingLeft") * 2 - px(ctx.box, "paddingLeft") * 2,
        H = ctx.wrap.clientHeight - ctx.ans.offsetHeight - px(ctx.stage, "paddingTop") - px(ctx.stage, "paddingBottom") - px(ctx.box, "paddingTop") - 52; // 선반이 쓸 수 있는 높이
      const gap = W < 500 ? 10 : 16,
        pl = U.clamp(H * 0.12, 18, 34); // 선반 두께
      let per = n,
        s = W / per - gap;
      if (s < 96 && n > 3) {
        per = Math.ceil(n / 2);
        s = W / per - gap;
      }
      // 좁은 세로(폰) 3개: 한 줄이면 92px 안팎 → 2+1 로 (높이에 여유가 있을 때)
      if (n === 3 && s < 110 && H > W * 1.1) {
        per = 2;
        s = W / per - gap;
      }
      const rows = Math.ceil(n / per),
        rg = pl + 12;
      s = Math.floor(Math.min(s, 200, (H - pl - rg * (rows - 1)) / rows));
      ctx.msGap = gap;
      const set = (k, v) => ctx.stage.style.setProperty(k, v);
      set("--ms", s + "px");
      set("--mg", gap + "px");
      set("--pl", pl.toFixed(1) + "px");
      set("--rg", rg.toFixed(1) + "px");
      ctx.row.style.width = per * (s + gap) - gap + "px";
      // 선반: 줄마다 한 장, 물건 발밑이 윗면에 오게
      ctx.planks.innerHTML = "";
      const top = px(ctx.box, "paddingTop");
      for (let r = 0; r < rows; r++) ctx.planks.appendChild(U.el("i")).style.top = top + (r + 1) * s + r * rg - pl * 0.2 + "px";
      ctx.planks.lastChild.style.height = pl * 1.2 + 1 + "px";
    };
    addEventListener("resize", () => ctx._active && ctx.msSize());
    // 보기에 손이 닿는 순간: 그림이 꾹 눌렸다 튀고 통 소리 (고르기·정답과 무관한 꾸밈 — smart/listen 과 같은 방식)
    ctx.ans.addEventListener("pointerdown", (e) => {
      const b = e.target.closest && e.target.closest(".choice");
      if (!b || b.classList.contains("off") || KP.celebrating) return;
      KP.audio.unlock();
      U.replay(b, "msPk");
      KP.audio.note(KP.audio.SCALE[2 + (+b.style.getPropertyValue("--i") || 0) * 2], { inst: "marimba", dur: 0.14, vol: 0.12 });
    });
    // 기다리는 동안에도 반응: 보는 중엔 누른 그림이 튀며 이름, 커튼이 닫혀 있으면 인형이 폴짝
    ctx.fast(ctx.stage, (e) => {
      const g = ctx.ms;
      if (!g || g.phase === "ask") return;
      if (ctx.stage.classList.contains("closed")) {
        const eb = ctx.eyes.firstChild;
        U.replay(eb, "jump");
        KP.audio.sfx("boing");
        if (g.phase === "closed" && g.openNow) g.openNow(); // 콕 누르면 커튼이 바로 열림
        return;
      }
      const sp = e.target.closest && e.target.closest(".msSpot");
      if (!sp || !sp.dataset.em || !sp.firstChild) return;
      U.replay(sp, "jump");
      KP.audio.note(KP.audio.SCALE[g.spots.indexOf(sp)] || "C6", { inst: "marimba", dur: 0.3, vol: 0.22 });
      // 이름은 놀이가 차례로 불러 주는 중 → 누르면 소리만 (말이 끊기지 않게)
    });
  },
  start(ctx) {
    ctx.round = 0;
    this.next(ctx);
  },
  next(ctx) {
    const U = KP.u,
      A = KP.audio;
    const lv = ctx.level;
    const n = [3, 4, 6][lv - 1];
    // 1·2단계는 여러 종류를 섞고, 3단계는 같은 종류끼리(더 헷갈림)
    // 점토 그림이 있는 것끼리만 내고(없는 그림은 assets/clay 에 들어오면 저절로 나옴), 모자라면 묶음 전체를 예전 그림으로
    const only = (p, need) => {
      const c = p.filter((x) => KP.clayAll(x[0]));
      return c.length >= need ? c : p;
    };
    let shown, spare;
    if (lv === 3) {
      const pool = U.shuffle([...only(U.pick(ctx.POOLS), n + 3)]);
      shown = pool.slice(0, n);
      spare = pool.slice(n);
    } else {
      // 1단계: 묶음마다 하나씩 / 2단계: 두 종류에서 2개씩 (1단계보다 헷갈리고 3단계보다 쉬움)
      const P = ctx.POOLS.map((p) => only(p, 5));
      const pools = U.sample(P, lv === 2 ? 2 : n);
      shown = U.shuffle(pools.flatMap((p) => U.sample(p, lv === 2 ? 2 : 1)));
      spare = U.shuffle(P.flat().filter((x) => !shown.includes(x)));
    }
    // 이 판에 보일 그림 모두(보기까지)를 한 화풍으로
    const cls = KP.clayCls(shown.concat(spare.slice(0, 3)).map((x) => x[0]));
    const gone = U.rand(n);
    const goneItem = shown[gone];
    ctx.goneItem = goneItem;
    ctx.stage.classList.remove("closed");
    ctx.ans.classList.add("hide");
    ctx.ans.innerHTML = "";
    ctx.ans.classList.toggle("four", lv > 1); // 폰 세로: 보기 4개가 한 줄에 들어가게
    ctx.row.innerHTML = "";
    ctx.back.innerHTML = "";
    // 물건을 숨기는 인형: 이 판 선반에 있는 동물과 겹치지 않게
    const KIN = { bear: "🐻🧸", dog: "🐶", cat: "🐱", rabbit: "🐰", pig: "🐷", lion: "🦁", elephant: "🐘", dino: "🦖" };
    const pal = U.pick(Object.keys(KIN).filter((k) => k !== ctx.lastPal && !shown.some((x) => KIN[k].includes(x[0]))));
    ctx.lastPal = pal;
    const palSrc = "assets/clay/pose/" + pal + "-happy.webp";
    ctx.eyes.querySelector("img").src = palSrc;
    const spots = shown.map(([em, name], k) => {
      const sp = U.el("div", "msSpot");
      const e = KP.Eel(em, cls);
      e.style.setProperty("--i", k);
      sp.appendChild(e);
      ctx.stand(sp, em, cls);
      sp.dataset.em = em;
      sp.dataset.name = name;
      ctx.row.appendChild(sp);
      return sp;
    });
    ctx.msSize();
    ctx.hint(null);
    const tok = (ctx.msTok = (ctx.msTok || 0) + 1);
    const g = (ctx.ms = { phase: "names", spots, openNow: null });
    const alive = () => ctx._active && ctx.msTok === tok;
    for (let k = 0; k < n; k++) ctx.after(k * 90 + 275, () => alive() && A.note(A.SCALE[[0, 2, 4, 5, 7, 9][k % 6]], { inst: "marimba", dur: 0.1, vol: 0.08 }));
    // 안내는 짧게 — 첫 판은 이름을 불러 주고, 그다음부터는 통통+소리만
    const quick = ctx.round > 0;
    const intro = ctx.say("잘 봐요!");
    // 하나씩 이름 불러 주기 — 첫 안내가 끝난 뒤에 시작 (예전엔 1.7초 뒤 첫 이름이 안내를 끊었음)
    // 둘째 판부터 1·2단계는 이름 없이 통통+소리만 빠르게 (3단계는 비슷한 것끼리라 이름이 도움)
    const names = !quick || lv === 3;
    const STEP = names ? 700 : 420;
    const look = [700, 900, 1200][lv - 1];
    const run = async () => {
      const t0 = Date.now();
      await Promise.race([intro, ctx.wait(3600)]);
      if (!alive()) return;
      const waited = Date.now() - t0;
      const minW = 500;
      if (waited < minW) await ctx.wait(minW - waited);
      for (let k = 0; k < n; k++) {
        if (!alive()) return;
        U.replay(spots[k], "jump");
        A.note(A.SCALE[k] || "C6", { inst: "marimba", dur: 0.3, vol: 0.22 });
        // 앞 이름이 끝난 뒤 다음 이름 (0.7초마다 부르면 이름끼리 서로 잘렸음)
        // 둘째 이름부터는 줄 세움 — 끝 소식이 온 뒤에도 앞 이름 소리가 조금 남아 다음 이름에 잘렸음 (기다림은 늘지 않음)
        const said = names ? KP.voice.say(shown[k][1], { queue: k > 0 }) : null;
        await Promise.all([ctx.wait(STEP), Promise.race([said, ctx.wait(3000)])]);
      }
      if (!alive()) return;
      // "눈 감아요!"를 말하는 동안 한 번 더 보고, 커튼은 그 말 뒤에 닫힘 (보는 시간은 그대로, 기다림만 줄임)
      const shut = KP.voice.say("눈 감아요! 하나, 둘, 셋!", { queue: !!names }); // 마지막 이름을 자르지 않게 줄 세움
      await ctx.wait(look);
      if (!alive()) return;
      g.phase = "closed";
      ctx.stage.classList.add("closed");
      A.sfx("whoosh");
      await ctx.wait(700);
      if (!alive()) return;
      hide();
      const tapped = new Promise((res) => (g.openNow = res));
      // 커튼은 "하나, 둘, 셋!"이 끝날 때까지 (말이 잘리지 않게) — 커튼을 콕 누르면 바로 열림
      await Promise.race([tapped, Promise.all([ctx.wait(1100), Promise.race([shut, ctx.wait(4500)])])]);
      if (!alive()) return;
      g.phase = "ask";
      ctx.stage.classList.remove("closed");
      A.sfx("open");
      await ctx.wait(200);
      if (!alive()) return;
      ctx.say("무엇이 없어졌을까요?");
      showChoices();
    };
    const hide = () => {
      // 하나 숨기기
      const sp = spots[gone];
      sp.innerHTML = "";
      if (lv === 1) sp.classList.add("gap");
      if (lv === 3) {
        // 남은 것들 자리 섞기 (빈자리는 맨 끝으로)
        sp.remove();
        const rest = U.shuffle(spots.filter((s) => s !== sp));
        rest.forEach((s) => ctx.row.appendChild(s));
        ctx.row.appendChild(sp);
      }
    };

    let missN = 0;
    const showChoices = () => {
      let opts;
      const present = shown.filter((x) => x !== goneItem);
      if (lv === 1) opts = [goneItem, ...spare.slice(0, 2)];
      else if (lv === 2) opts = [goneItem, U.pick(present), ...spare.slice(0, 2)];
      else opts = [goneItem, ...spare.slice(0, 3)];
      opts = U.shuffle(opts);
      ctx.ans.classList.remove("hide");
      const btns = ctx.choices(ctx.ans, opts, {
        render: ([em]) => KP.E(em, cls),
        right: (v) => v === goneItem,
        wrongMsg: (v) => {
          const [em, name] = v;
          const wb = btns[opts.indexOf(v)];
          ctx.after(550, () => wb.classList.add("off"));
          if (++missN === 2 && !spots[gone].firstChild) {
            // 두 번째 틀리면 빈자리에 그림자
            const sh = KP.Eel(goneItem[0], cls);
            sh.classList.add("msShade");
            spots[gone].appendChild(sh);
          }
          const here = present.some((p) => p[0] === em) ? spots.find((x) => x.dataset.em === em && x.isConnected) : null;
          spots.forEach((x) => {
            if (x === here || !x.firstChild || x.firstChild.classList.contains("msShade")) return;
            x.classList.remove("jump");
            U.replay(x, "msNo");
          });
          ctx.after(600, () => spots.forEach((x) => x.classList.remove("msNo")));
          if (present.some((p) => p[0] === em)) {
            const s = here;
            if (s) U.replay(s, "jump");
            // 말은 "컵케이크! 여기 있어요! 다시 찾아봐요." — 이름(조사 없이)·공용 조각 모두 자연 음성
            KP.voice.say(name + "! 여기 있어요! 다시 찾아봐요.");
            return "";
          }
          return U.pick(["음, 다시 생각해 볼까요?", "아깝다! 무엇이 있었더라?"]);
        },
        onRight: async ([em, name], b) => {
          // 사라졌던 것이 제자리로 돌아오기
          const sp = spots[gone];
          sp.classList.remove("gap");
          sp.innerHTML = "";
          // 숨긴 인형이 빈자리 뒤에서 쏙 올라와 물건을 돌려줌
          const th = U.el("div", "msThief", '<img src="' + palSrc + '" alt="" draggable="false">');
          th.style.cssText = "left:" + (ctx.row.offsetLeft + sp.offsetLeft - ctx.msGap / 2) + "px;top:" + (ctx.row.offsetTop + sp.offsetTop - sp.offsetHeight * 0.12) + "px;width:" + (sp.offsetWidth + ctx.msGap) + "px;height:" + sp.offsetHeight * 1.12 + "px";
          ctx.back.appendChild(th);
          sp.appendChild(KP.Eel(em, cls));
          sp.classList.add("back");
          A.sfx("boing");
          ctx.after(640, () => {
            A.sfx("sparkle");
            spots.forEach((x) => x !== sp && U.replay(x, "jump"));
          });
          const found = KP.voice.say("찾았다!");
          ctx.score.add();
          ctx.round++;
          await Promise.all([ctx.wait(1500), Promise.race([found, ctx.wait(2500)])]);
          if (!ctx._active) return;
          const big = ctx.round % 4 === 0;
          // 화면은 "물감이 없어졌었어요!", 말은 "물감! 없어졌었어요!" (이름+조사 조각이 없어 쪼개어 자연 음성)
          const ok = await ctx.win({ big, msg: big ? "{부름} 기억력 대장!" : U.josa(name, "이/가") + " 없어졌었어요!", say: big ? undefined : name + "! 없어졌었어요!" });
          if (ok) this.next(ctx);
        },
      });
      ctx.hint(() => btns.find((b) => b.dataset.right), "무엇이 없어졌을까? 생각나는 걸 눌러요!");
    };
    run();
  },
});

;

/* ==== js/games/bigkid/pattern.js ==== */
/* 규칙 찾기 — 줄의 다음에 올 것을 끌어서 빈칸에 쏙!
   1단계: AB AB (보기 3개 — 세 번째 보기는 같은 묶음의 확실히 다른 그림. 예전엔 닮은 것(🐶→🐕, 🟡→🟨)이라
          규칙을 알아도 틀렸음 → 닮은 보기는 3단계로 옮김)
   2단계: AAB · ABC (보기 3개)
   3단계: ABB · AABB · 두 가지 속성(모양은 번갈아, 색은 두 개씩) (보기 3~4개)
   - 안내가 끝나면 줄을 차례로 통통 튀며 이름을 불러 줌("사과! 바나나! 사과! 바나나!") → 빈칸 흔들
   - 틀리면 배우기: 고른 보기는 흐려지고, 같은 그림끼리 같은 색 칸이 되며 이름을 다시 불러 줌. 두 번 틀리면 맞는 보기가 통통
   - 보기를 두 번 콕 누르면 끌지 않아도 빈칸으로 들어감. 빈칸 판정도 넓게(60px)
   - 맞으면 줄 전체가 순서대로 튀며 리듬 소리
   - 힌트: 첫 번째는 줄을 다시 들려주고 빈칸을 흔들기만, 두 번째부터 정답 보기를 가리킴 */
"use strict";
KP.game({
  id: "pattern",
  icon: "🔁",
  name: "규칙 찾기",
  cat: "bigkid",
  levels: 3,
  score: "⭐",
  art: "clay", // 한 판의 그림은 KP.clayCls 로 한 화풍 — 색 동그라미·네모·하트 규칙과 점토 그림이 없는 물건이 섞인 판은 모두 옛 그림
  setup(ctx) {
    const U = KP.u;
    KP.css("pattern", `
      .ptWrap{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;padding:4px 12px 14px;gap:10px}
      .ptRow{display:flex;flex-wrap:wrap;justify-content:center;gap:var(--pg,10px);padding:clamp(12px,2vw,20px);border-radius:30px;background:rgba(255,255,255,.75);box-shadow:var(--shadow);max-width:100%}
      .ptCell{width:var(--cs,96px);height:var(--cs,96px);border-radius:24%;background:#fff;box-shadow:0 5px 0 rgba(47,58,102,.12);display:flex;align-items:center;justify-content:center;font-size:calc(var(--cs,96px)*.72);line-height:1;animation:itemIn .35s backwards cubic-bezier(.2,1.4,.4,1);animation-delay:calc(var(--i,0)*45ms)}
      .ptCell.slot{background:rgba(255,255,255,.5);border:4px dashed #f29a00;box-shadow:none;position:relative}
      .ptCell.slot .q{font-size:.6em;opacity:.55;animation:ptQ 1.4s ease-in-out infinite}
      .ptCell.slot.filled{border-style:solid;background:#fff6d6}
      .ptCell.slot.filled .q{display:none}
      @keyframes ptQ{50%{transform:scale(1.18) rotate(8deg)}}
      .ptCell.beat{animation:ptBeat .32s}
      /* 틀린 뒤: 같은 그림끼리 같은 색 칸 → 되풀이가 눈에 보이게 */
      .ptRow.tint .ptCell:not(.slot)[data-sym="0"]{background:#ffe08a}
      .ptRow.tint .ptCell:not(.slot)[data-sym="1"]{background:#a9dcff}
      .ptRow.tint .ptCell:not(.slot)[data-sym="2"]{background:#ffc4d8}
      .ptRow.tint .ptCell:not(.slot)[data-sym="3"]{background:#c4efb4}
      .ptOpt.off{opacity:.35;pointer-events:none;filter:grayscale(.6)}
      .ptOpt.here{animation:ptHere .8s ease-in-out infinite;box-shadow:0 0 0 6px var(--sun),0 8px 0 rgba(47,58,102,.14)}
      .ptOpt.here.dragging,.ptCell .ptOpt.here{animation:none;box-shadow:none}
      @keyframes ptHere{50%{transform:translateY(-8%) scale(1.06)}}
      @keyframes ptBeat{40%{transform:translateY(-18%) scale(1.12)}}
      .ptOpts{display:flex;gap:clamp(14px,3vw,34px);justify-content:center;flex-wrap:wrap}
      .ptOpt{width:clamp(92px,13vw,136px);height:clamp(92px,13vw,136px);border-radius:28px;background:#fff;box-shadow:0 8px 0 rgba(47,58,102,.14);display:flex;align-items:center;justify-content:center;font-size:clamp(64px,9.4vw,100px);line-height:1;animation:itemIn .35s backwards cubic-bezier(.2,1.4,.4,1);animation-delay:calc(var(--i,0)*70ms + .2s)}
      @media (orientation:landscape) and (max-height:500px){.ptOpt{width:clamp(72px,21vh,136px);height:clamp(72px,21vh,136px);font-size:clamp(50px,15vh,100px)}.ptWrap{gap:6px;padding-bottom:8px}}
      .ptCell.slot .ptOpt{position:absolute;inset:-4px;width:auto;height:auto;font-size:inherit;box-shadow:none;background:transparent;animation:popIn .3s}
      /* 하늘 묶음(☁️ 구름이 흰 칸에서 안 보였음): 칸·보기를 연한 하늘색으로 */
      .ptSky .ptCell:not(.slot),.ptSky .ptOpt{background:#dcefff}
      /* 점토 탁자(공용 clay-table): 벽·탁자·탁자 뒤 곰. 줄은 나무 쟁반, 칸은 쟁반에 팬 자리, 보기는 탁자에 놓인 도톰한 조각 (칸 색·크기 규칙은 그대로) */
      .tbOn .ptWrap{padding-top:calc(var(--hz) + 8px)}
      .tbOn .ptRow{position:relative;background:linear-gradient(160deg,#e9b877,#d39a57 55%,#c88d4c);box-shadow:inset 3px 4px 3px rgba(255,236,200,.75),inset -3px -5px 4px rgba(120,70,25,.35),0 7px 0 #a8722f,7px 15px 14px rgba(60,35,15,.3)}
      .tbOn .ptCell{box-shadow:inset 3px 4px 5px rgba(120,75,30,.38),inset -2px -2px 2px rgba(255,255,255,.9)}
      .tbOn .ptCell:not(.slot){background:#fffaf0}
      .tbOn .ptRow.tint .ptCell:not(.slot)[data-sym="0"]{background:#ffe08a}
      .tbOn .ptRow.tint .ptCell:not(.slot)[data-sym="1"]{background:#a9dcff}
      .tbOn .ptRow.tint .ptCell:not(.slot)[data-sym="2"]{background:#ffc4d8}
      .tbOn .ptRow.tint .ptCell:not(.slot)[data-sym="3"]{background:#c4efb4}
      .tbOn .ptSky .ptCell:not(.slot),.tbOn .ptSky .ptOpt{background-color:#dcefff}
      .tbOn .ptCell.slot{background:rgba(255,250,235,.55);border-color:#e98a00}
      .tbOn .ptCell.slot.filled{background:#fff6d6}
      .tbOn .ptOpt{background:#fffaf0;box-shadow:inset 3px 4px 3px rgba(255,255,255,.95),inset -3px -5px 5px rgba(150,110,70,.22),0 7px 0 #d9c7a6,6px 15px 12px rgba(60,35,15,.34)}
      .tbOn .ptOpt.dragging{box-shadow:inset 3px 4px 3px rgba(255,255,255,.95),inset -3px -5px 5px rgba(150,110,70,.22),0 7px 0 #d9c7a6,12px 26px 18px rgba(60,35,15,.22)}
      .tbOn .ptOpt.here{box-shadow:0 0 0 6px var(--sun),0 7px 0 #d9c7a6,6px 15px 12px rgba(60,35,15,.34)}
      .tbOn .ptCell .ptOpt,.tbOn .ptCell .ptOpt.here{box-shadow:none;background:transparent}
      @media (orientation:landscape) and (max-height:500px){.tbOn .ptWrap{padding-top:calc(var(--hz) + 2px);gap:4px}.tbOn .ptRow{padding:8px 12px}}
    `);
    ctx.tb = KP.clayTable(ctx, { skin: "add", who: "bear" });
    ctx.wrap = U.el("div", "ptWrap");
    ctx.row = U.el("div", "ptRow");
    ctx.opts = U.el("div", "ptOpts");
    ctx.wrap.append(ctx.row, ctx.opts);
    ctx.body.appendChild(ctx.wrap);
    // 빈 곳·빈칸을 콕 눌러도 반응: 빈칸(?)이 통통, 고를 조각들이 폴짝 (끌 것을 알려 줌)
    // 폴짝·집는 순간 멈춤·연타 막기는 공용 KP.poke(js/games/_shared/poke.js)
    KP.poke(ctx, ctx.wrap, {
      skip: ".ptOpt,.ptCell:not(.slot)",
      grab: ".ptOpt",
      step: 70,
      bump: () => {
        const sl = ctx.row.querySelector(".ptCell.slot");
        if (sl && !sl.querySelector(".ptOpt")) U.replay(sl, "bump");
      },
      hop: () => [...ctx.opts.querySelectorAll(".ptOpt:not(.off)")],
      ok: (p) => p.parentElement === ctx.opts && !p.classList.contains("off"),
    });

    ctx.SETS = [
      [["🍎", "사과"], ["🍌", "바나나"], ["🍇", "포도"], ["🍓", "딸기"], ["🍉", "수박"]],
      [["🐶", "강아지"], ["🐱", "고양이"], ["🐰", "토끼"], ["🐻", "곰"], ["🐸", "개구리"]],
      [["🚗", "자동차"], ["🚌", "버스"], ["🚒", "소방차"], ["🚀", "로켓"], ["🚲", "자전거"]],
      [["☀️", "해님"], ["🌙", "달님"], ["⭐", "별"], ["☁️", "구름"], ["🌈", "무지개"]],
      [["🔴", "빨강"], ["🔵", "파랑"], ["🟡", "노랑"], ["🟢", "초록"], ["🟣", "보라"]],
      [["🍪", "쿠키"], ["🍦", "아이스크림"], ["🍩", "도넛"], ["🍕", "피자"], ["🍞", "빵"]],
      [["🐳", "고래"], ["🐙", "문어"], ["🦀", "꽃게"], ["🐢", "거북이"], ["🐧", "펭귄"]],
      [["⚽", "공"], ["🎈", "풍선"], ["🎁", "선물"], ["🥁", "북"], ["🧩", "퍼즐"]],
    ];
    // 두 가지 속성: 모양 × 색
    ctx.SHAPE2 = {
      circle: { name: "동그라미", r: "🔴", b: "🔵", y: "🟡", g: "🟢" },
      square: { name: "네모", r: "🟥", b: "🟦", y: "🟨", g: "🟩" },
      heart: { name: "하트", r: "❤️", b: "💙", y: "💛", g: "💚" },
    };
    ctx.COLORN = { r: "빨간", b: "파란", y: "노란", g: "초록" };
    // 3단계 닮은 보기 (그림이 비슷한 것) — 이름이 같은 것은 그림만, 다른 것(판다·체리·구급차·주황 — 멜론은 음성이 없어 수박은 뺌)은 [그림, 이름]
    // (예전엔 모두 원래 이름으로 불러 🟠 를 "빨강", 🐼 를 "곰" 이라고 말했음)
    ctx.LOOK = { "🍎": "🍏", "🍓": ["🍒", "체리"], "🐶": "🐕", "🐱": "🐈", "🐰": "🐇", "🐻": ["🐼", "판다"], "🚗": "🚙", "🚌": "🚎", "🚒": ["🚑", "구급차"], "☀️": "🌞", "🌙": "🌛", "⭐": "🌟", "🔴": ["🟠", "주황"], "🔵": "🟦", "🟡": "🟨", "🟢": "🟩", "🟣": "🟪" };
    ctx.NOTES = ["C5", "E5", "G5", "A5"];

    // 줄 크기: 한 줄에 다 들어가면 한 줄, 아니면 두 줄
    ctx.ptSize = () => {
      const n = ctx.row.children.length;
      if (!n) return;
      const W = ctx.body.clientWidth - 24 - 40,
        H = ctx.body.clientHeight - (parseFloat(getComputedStyle(ctx.wrap).paddingTop) - 4 || 0); // 탁자 뒤 벽(곰이 있는 자리)만큼은 빼고 맞춤
      const gap = W < 600 ? 8 : 12;
      let per = n,
        cs = W / per - gap;
      if (cs < 74 && n > 3) {
        per = Math.ceil(n / 2);
        cs = W / per - gap;
      }
      cs = Math.min(cs, 124, H * 0.26);
      // 낮은 화면(폰 가로): 줄 + 보기 줄이 세로로 다 들어가게
      const rows = Math.ceil(n / per),
        optH = ctx.opts.offsetHeight || 100;
      cs = Math.max(48, Math.min(cs, (H - optH - 40 - 24) / rows - gap));
      ctx.row.style.setProperty("--cs", Math.floor(cs) + "px");
      ctx.row.style.setProperty("--pg", gap + "px");
      ctx.row.style.maxWidth = per * (cs + gap) + 40 + 4 + "px";
    };
    addEventListener("resize", () => ctx._active && ctx.ptSize());
  },
  start(ctx) {
    ctx.round = 0;
    this.next(ctx);
  },
  /** 이번 판 규칙 만들기 → {seq:[아이템], answer, options, label} */
  make(ctx) {
    const U = KP.u,
      lv = ctx.level;
    const pool = lv === 1 ? ["AB"] : lv === 2 ? ["AAB", "ABC"] : ["ABB", "AABB", "TWO", "TWO"];
    const rule = U.pick(pool);
    if (rule === "TWO") {
      const [sa, sb] = U.sample(Object.keys(ctx.SHAPE2), 2);
      const [ca, cb] = U.sample(["r", "b", "y", "g"], 2);
      const item = (s, c) => ({ em: ctx.SHAPE2[s][c], name: ctx.COLORN[c] + " " + ctx.SHAPE2[s].name, sym: (s === sa ? 0 : 1) + (c === ca ? 0 : 2) });
      // 모양은 AB, 색은 AABB → 4개가 한 묶음
      const unit = [item(sa, ca), item(sb, ca), item(sa, cb), item(sb, cb)];
      const shown = U.pick([6, 7]);
      const seq = Array.from({ length: shown }, (_, k) => unit[k % 4]);
      const answer = unit[shown % 4];
      // 헷갈리는 보기: 모양만 맞음, 색만 맞음
      const sameShape = unit.find((u) => u !== answer && (u.sym & 1) === (answer.sym & 1));
      const sameColor = unit.find((u) => u !== answer && (u.sym & 2) === (answer.sym & 2));
      return { seq, answer, options: U.shuffle([answer, sameShape, sameColor]), rule, two: true };
    }
    const syms = [...new Set(rule)];
    const set = U.pick(ctx.SETS.filter((x) => x !== ctx.lastSet)); // 같은 묶음이 연달아 나오지 않게
    ctx.lastSet = set;
    const items = U.sample(set, syms.length + 1).map(([em, name], k) => ({ em, name, sym: k }));
    const symItem = {};
    syms.forEach((s, k) => (symItem[s] = items[k]));
    const P = rule.length;
    const shownChoices = lv === 1 ? [4, 5] : rule === "AABB" ? [8, 9] : [6, 7, 8];
    const shown = U.pick(shownChoices.filter((n) => n >= P * 2 - 1));
    const seq = Array.from({ length: shown }, (_, k) => symItem[rule[k % P]]);
    const answer = symItem[rule[shown % P]];
    let options = syms.map((s) => symItem[s]);
    const nOpt = 3; // 1단계도 보기 3개 (2개면 찍어도 반은 맞음 — 열쇠 별 규칙)
    if (lv === 3) {
      // 줄의 두 그림 중 닮은 그림이 있는 것 하나를 골라 그 닮은 것을 세 번째 보기로
      const lk = U.shuffle(options.filter((o) => ctx.LOOK[o.em]));
      if (lk.length) {
        const L = ctx.LOOK[lk[0].em];
        options.push(Array.isArray(L) ? { em: L[0], name: L[1], sym: 9 } : { em: L, name: lk[0].name, sym: 9 });
      }
    }
    if (options.length < nOpt) options.push(items[syms.length]);
    options = U.shuffle(options.slice(0, Math.max(nOpt, options.length)));
    return { seq, answer, options, rule };
  },
  next(ctx) {
    const U = KP.u,
      A = KP.audio;
    const g = this.make(ctx);
    ctx.g = g;
    ctx.row.innerHTML = "";
    ctx.opts.innerHTML = "";
    ctx.wrap.classList.toggle("ptSky", g.seq.concat(g.options).some((it) => it.em === "☁️"));
    const cls = KP.clayCls(g.seq.concat(g.options).map((it) => it.em)); // 줄·보기 모두 점토로 있을 때만 점토 (색 도형은 늘 옛 그림)
    ctx.tb.pose("wait");
    const cells = g.seq.map((it, k) => {
      const c = U.el("div", "ptCell", KP.E(it.em, cls));
      c.style.setProperty("--i", k);
      c.dataset.sym = it.sym;
      ctx.row.appendChild(c);
      return c;
    });
    const slot = U.el("div", "ptCell slot", '<span class="q">' + KP.E("❓", "flat") + "</span>");
    slot.style.setProperty("--i", cells.length);
    ctx.row.appendChild(slot);
    ctx.ptSize();
    let busy = false;
    let run = 0, // 새로 들려주기 시작하면 앞 것은 멈춤(두 줄이 겹쳐 튀지 않게)
      missN = 0;
    // 이름을 하나씩 부르며 줄을 짚어 줌 → 끝나면 빈칸 흔들
    const chant = async () => {
      const r = ++run;
      for (let k = 0; k < cells.length; k++) {
        if (busy || r !== run || ctx.g !== g || !ctx._active) return;
        U.replay(cells[k], "beat");
        A.note(ctx.NOTES[+cells[k].dataset.sym % 4], { inst: "marimba", dur: 0.3, vol: 0.16 });
        await Promise.all([ctx.wait(420), Promise.race([KP.voice.say(g.seq[k].name + "!"), ctx.wait(1500)])]);
      }
      if (!busy && r === run && ctx.g === g) {
        U.replay(slot, "wig");
        KP.voice.say("다음은 뭐가 올 차례일까?", { queue: true });
      }
    };
    const beat = (upto, then) => {
      const r = ++run;
      const all = [...cells, ...(slot.classList.contains("filled") ? [slot] : [])].slice(0, upto);
      all.forEach((c, k) =>
        ctx.after(k * 330, () => {
          if (r !== run || ctx.g !== g) return;
          U.replay(c, "beat");
          const sym = +c.dataset.sym;
          A.note(ctx.NOTES[sym % 4], { inst: "marimba", dur: 0.3, vol: 0.26 });
        })
      );
      if (then) ctx.after(all.length * 330 + 150, () => r === run && ctx.g === g && then());
    };
    const opts = g.options.map((it, i) => {
      const o = U.el("div", "ptOpt item", KP.E(it.em, cls));
      o.style.setProperty("--i", i);
      const right = it === g.answer;
      ctx.opts.appendChild(o);
      let lastTap = 0,
        held = false;
      // 손가락이 얼마나 움직였나(콕 누른 것과 끈 것 구별)
      const gone = { x: 0, y: 0, x0: 0, y0: 0 };
      const still = () => Math.abs(gone.x) + Math.abs(gone.y) < 14;
      // 틀림: 고른 보기는 흐려지고, 같은 그림끼리 색 칸 + 이름을 다시 불러 줌
      const wrong = () => {
        if (busy) return;
        missN++;
        ctx.miss(o, "아깝다! 다시 들어 봐요.");
        ctx.after(500, () => o.classList.add("off"));
        ctx.row.classList.add("tint");
        if (missN >= 2) opts.find((x) => x.dataset.right).classList.add("here");
        ctx._stuck = 0; // 바로 아래에서 줄을 다시 들려주므로 빠른 힌트 손가락은 필요 없음(말이 겹침)
        const r = ++run;
        ctx.after(2300, () => r === run && !busy && ctx.g === g && chant());
      };
      const d = KP.drag(o, {
        targets: () => (busy || (held && still()) ? [] : [slot]), // 콕 누르기만 한 것은 놓기로 보지 않음(낮은 화면에서 60px 여유에 걸림)
        accept: () => right,
        pad: 60,
        onPick: () => ((held = true), run++), // 줄 이름 부르던 것 멈춤
        onReject: wrong,
        onDrop: (t) => {
          if (!t) {
            const now = performance.now();
            // 콕 = 이름, 한 번 더 콕(3초 안) = 빈칸으로 (끌기가 서툰 아이)
            const tapped = still();
            if (tapped && lastTap && now - lastTap < 3000) return right ? place() : wrong();
            if (tapped) lastTap = now;
            KP.voice.say(it.name + "! 빈칸으로 끌어 봐요.");
            return;
          }
          place();
        },
      });
      o.addEventListener("pointerdown", (e) => ((gone.x0 = e.clientX), (gone.y0 = e.clientY), (gone.x = gone.y = 0)));
      o.addEventListener("pointermove", (e) => ((gone.x = e.clientX - gone.x0), (gone.y = e.clientY - gone.y0)));
      const place = () => {
          if (busy) return;
          busy = true;
          run++;
          d.lock();
          o.style.transform = "";
          slot.dataset.sym = it.sym;
          slot.appendChild(o);
          slot.classList.add("filled");
          A.sfx("snap");
          ctx.tb.pose("wow"); // 탁자 뒤 곰이 깜짝 + 폴짝
          ctx.tb.hop();
          ctx.hint(null);
          // 줄 전체가 순서대로 튀며 리듬
          ctx.after(250, () =>
            beat(cells.length + 1, async () => {
              ctx.score.add();
              ctx.round++;
              const big = ctx.round % 4 === 0;
              const ok = await ctx.win({ big, msg: big ? "{부름} 규칙 박사!" : ["딩동댕!", "맞았어요!", "참 잘했어요!", "멋져요!", "최고예요!"][((ctx.prN = (ctx.prN || 0) + 1) - 1) % 5] + " " + it.name + "!" });
              if (ok) this.next(ctx);
            })
          );
      };
      o.dataset.right = right ? "1" : "";
      return o;
    });
    ctx.ptSize(); // 보기 줄 높이까지 알고 다시 맞춤
    ctx.row.classList.remove("tint");
    const intro = ctx.say(g.two ? "모양도 색도 잘 봐요! 빈칸에는 무엇이 올까요?" : "줄을 잘 봐요! 빈칸에 올 것을 끌어다 넣어요.");
    // 안내가 끝나면 줄을 이름으로 불러 주기 (아이가 먼저 집으면 멈춤)
    const r0 = run;
    Promise.all([ctx.wait(700), Promise.race([intro, ctx.wait(5000)])]).then(() => r0 === run && !busy && ctx.g === g && ctx._active && chant());
    // 힌트 2단계: 첫 힌트(8초)는 줄을 리듬으로 다시 들려주고 빈칸만 흔들기(정답은 안 가리킴) →
    // 두 번째부터 정답 보기를 가리킴(가리킨 판은 열쇠 별 없음 — 정답 보기는 data-right 라 자동)
    const hk = (ctx.ptHintK = (ctx.ptHintK || 0) + 1);
    ctx.hint(() => {
      if (busy || hk !== ctx.ptHintK) return null;
      ctx.after(1700, () => !busy && ctx.g === g && chant()); // "줄을 잘 봐요!" 뒤에 이름 부르기
      ctx.after(9000, () => {
        if (!busy && hk === ctx.ptHintK && ctx.g === g) ctx.hint(() => opts.find((o) => o.dataset.right), "빈칸에 들어갈 것을 끌어다 놓아요!");
      });
      return slot;
    }, "줄을 잘 봐요!");
  },
});

;

/* ==== js/games/bigkid/sequence.js ==== */
/* 순서대로 놓기 — 그림 카드를 일어난 순서대로 빈칸 1·2·3 에 끌어 놓기
   1단계: 3장 모두 직접 놓기 (쉬운 이야기만 — 예전엔 첫 장면을 놓아 줘서 사실상 2택이었음)
   2단계: 3장 모두 직접 놓기 (이야기 전체) + 이야기와 상관없는 그림 1장이 쟁반에 섞임(남는 카드) — 1단계와 차이
   3단계: 4장 모두 직접 놓기
   카드를 집으면(콕 눌러도) 무슨 그림인지 말해 줌 — 예전엔 놓기 전엔 조용해서 그림 뜻을 모른 채 찍어야 했음
   바로 다음 차례 카드를 다른 빈칸에 놓으면 틀림이 아니라 제 칸으로 옮겨 줌(순서는 맞았으므로)
   한 판에 두 번 틀리면 다음 빈칸에 맞는 그림이 흐리게 보임
   이야기(img): 동화책 그림 카드(말은 책에 녹음된 문장 그대로). 그림이 작아지는 폰의 4장 판에는 안 나옴
   완성하면 카드가 차례로 반짝이며 짧은 이야기를 들려준다. */
"use strict";
KP.game({
  id: "sequence",
  icon: "🎞️",
  name: "순서대로 놓기",
  cat: "bigkid",
  levels: 3,
  hardMiss: 3, // 한 판에 여러 번 답하므로 3번 틀려야 "힘든 판"
  score: "⭐",
  setup(ctx) {
    const U = KP.u;
    KP.css("sequence", `
      .sqWrap{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;padding:4px 10px 14px;gap:10px}
      .sqRow{display:flex;align-items:center;justify-content:center;gap:clamp(4px,1vw,12px);flex-wrap:nowrap;max-width:100%}
      .sqWrap{--cw:clamp(96px,24vw,200px)}
      .sqWrap.n4{--cw:clamp(76px,20.5vw,180px)}
      @media (orientation:portrait){.sqWrap{--cw:min(27vw,200px)}.sqWrap.n4{--cw:min(19.5vw,180px)}.sqRow{gap:3px}.sqTray .sqCard{width:calc(var(--cw)*1.2);height:calc(var(--cw)*1.2)}.sqArrow{font-size:14px}}
      @media (max-height:700px) and (orientation:landscape){.sqWrap{--cw:clamp(96px,23vh,180px)}.sqWrap.n4{--cw:clamp(86px,23vh,170px)}}
      @media (orientation:portrait) and (max-width:480px){.sqWrap{--cw:min(24vw,200px)}.sqWrap.n4{--cw:min(16.5vw,180px)}.sqRow{gap:2px}.sqArrow{font-size:12px}.sqTray{gap:10px}}
      .sqSlot{width:var(--cw);height:var(--cw);position:relative;border-radius:24px;flex:0 0 auto}
      .sqNum{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-size:calc(var(--cw)*.42);color:rgba(47,58,102,.22);line-height:1}
      .sqSlot.filled .sqNum{display:none}
      .sqTag{position:absolute;left:-6px;top:-8px;z-index:4;width:calc(var(--cw)*.26);height:calc(var(--cw)*.26);min-width:26px;min-height:26px;border-radius:50%;background:var(--cat);color:#fff;display:flex;align-items:center;justify-content:center;font-size:calc(var(--cw)*.16);box-shadow:0 3px 0 rgba(0,0,0,.15)}
      .sqArrow{font-size:clamp(18px,3vw,34px);color:#f2a640;flex:0 0 auto;line-height:1}
      .sqTray{display:flex;gap:clamp(10px,2.4vw,26px);justify-content:center;flex-wrap:wrap;min-height:var(--cw);align-items:center}
      .sqCard{width:var(--cw);height:var(--cw);border-radius:24px;background:#fff;box-shadow:0 7px 0 rgba(47,58,102,.14);position:relative;display:flex;align-items:center;justify-content:center;font-size:calc(var(--cw)*.62);line-height:1;flex:0 0 auto}
      .sqCard.item{animation:itemIn .4s backwards cubic-bezier(.2,1.4,.4,1);animation-delay:calc(var(--i,0)*80ms)}
      .sqSlot .sqCard{position:absolute;inset:0;width:auto;height:auto;box-shadow:0 5px 0 color-mix(in srgb,var(--cat) 45%,#fff);animation:popIn .3s}
      .sqSub{position:absolute;right:6%;bottom:6%;font-size:.42em;filter:drop-shadow(0 2px 2px rgba(0,0,0,.2))}
      .sqSubL{position:absolute;left:6%;bottom:6%;font-size:.42em}
      .sqMain{position:relative;display:inline-flex}
      .sqMain.s1{font-size:.55em}.sqMain.s2{font-size:.78em}.sqMain.s3{font-size:1em}
      .sqMain.melt{transform:scaleY(.55) translateY(40%)}
      .sqCocoon{width:.36em;height:.62em;border-radius:50% 50% 46% 46%/58% 58% 42% 42%;background:linear-gradient(90deg,#9a7b3a,#c9a85a 45%,#8d6c2c);box-shadow:inset 0 -.05em 0 rgba(0,0,0,.18);position:relative;top:.12em}
      .sqCocoon:before{content:"";position:absolute;left:50%;top:-.24em;width:.03em;height:.26em;background:#6b4f1d;transform:translateX(-50%)}
      .sqCocoon:after{content:"";position:absolute;left:12%;right:12%;top:30%;height:.04em;background:rgba(80,55,10,.35);box-shadow:0 .12em 0 rgba(80,55,10,.35),0 .24em 0 rgba(80,55,10,.3)}
      .sqLeaf{position:absolute;left:8%;top:6%;font-size:.42em;transform:rotate(-20deg)}
      .sqBall{width:.5em;height:.5em;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#e6f1ff 60%,#bcd3ef);box-shadow:0 .04em 0 rgba(0,0,0,.12)}
      .sqCard.shine{animation:sqShine .9s ease-in-out;z-index:3}
      @keyframes sqShine{0%,100%{transform:none}40%{transform:scale(1.14) rotate(-3deg);box-shadow:0 0 0 8px #ffd54a,0 0 34px 10px rgba(255,213,74,.8)}}
      .sqCard.done{background:#fffbe8}
      /* 동화책 그림 카드 (4:3) */
      .sqWrap.bk{--cw:min(25vw,40vh,300px)}
      .sqWrap.bk.n4{--cw:min(19.5vw,36vh,270px)}
      @media (orientation:portrait){.sqWrap.bk{--cw:min(27vw,240px)}.sqWrap.bk.n4{--cw:min(20.5vw,200px)}}
      .sqWrap.bk .sqSlot,.sqWrap.bk .sqCard{height:calc(var(--cw)*.76)}
      .sqWrap.bk .sqTray .sqCard{width:var(--cw);height:calc(var(--cw)*.76)}
      @media (orientation:portrait){.sqWrap.bk .sqTray .sqCard{width:calc(var(--cw)*1.3);height:calc(var(--cw)*.99)}}
      /* 2단계 가로 화면: 남는 카드까지 4장이 한 줄에 */
      @media (orientation:landscape){.sqWrap.bk .sqTray{flex-wrap:nowrap;gap:clamp(8px,1.6vw,22px)}.sqWrap.bk.odd .sqTray .sqCard{width:min(var(--cw),21vw);height:calc(min(var(--cw),21vw)*.76)}}
      .sqWrap.bk .sqTray{min-height:calc(var(--cw)*.76)}
      .sqWrap.bk .sqSlot .sqCard{width:auto;height:auto}
      .sqPic{width:100%;height:100%;object-fit:cover;border-radius:18px;display:block;pointer-events:none}
      .sqWrap.bk .sqCard{padding:5px;box-sizing:border-box}
      .sqGhost{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:calc(var(--cw)*.62);line-height:1;opacity:.4;pointer-events:none;padding:5px;box-sizing:border-box;animation:popIn .4s}
      .sqSlot.filled .sqGhost{display:none}
      /* 점토 방: 벽에는 차례 액자(빈칸), 바닥 깔개 위에는 그림 카드. 그림(동화책 그림·이모지)은 그대로, 틀·바닥·그림자만 */
      .stage.sqOn{background:linear-gradient(rgba(255,248,236,.22),rgba(255,248,236,.22)),#d9b68a url(assets/spatial/room.webp) 50% 50%/cover no-repeat;overflow:hidden}
      .sqOn .sqWrap{position:relative;z-index:1}
      .sqOn .sqSlot{background:#fff8ea;border:0;box-shadow:inset 3px 4px 6px rgba(110,70,30,.34),inset -2px -2px 2px rgba(255,255,255,.9),0 0 0 6px #e2a561,0 0 0 8px #c98a45,6px 12px 12px rgba(60,35,15,.3)}
      .sqOn .sqNum{color:rgba(120,80,40,.3)}
      .sqOn .sqArrow{color:#fff;text-shadow:0 2px 0 #c7772a,0 0 6px rgba(120,60,10,.5)}
      .sqOn .sqTag{box-shadow:inset 2px 2px 2px rgba(255,255,255,.45),0 3px 0 rgba(90,50,10,.45)}
      .sqOn .sqCard{background:#fffaf0;box-shadow:inset 3px 4px 3px rgba(255,255,255,.95),inset -3px -5px 5px rgba(150,110,70,.2),0 6px 0 #d9c7a6,6px 14px 12px rgba(60,35,15,.36)}
      .sqOn .sqCard.dragging{box-shadow:inset 3px 4px 3px rgba(255,255,255,.95),0 6px 0 #d9c7a6,12px 26px 18px rgba(60,35,15,.22)}
      .sqOn .sqSlot .sqCard{box-shadow:inset 3px 4px 3px rgba(255,255,255,.95),inset -3px -4px 4px rgba(150,110,70,.2)}
      .sqOn .sqCard.done{background:#fff3c9}
      .sqPal{position:absolute;z-index:0;left:clamp(-6px,.6vw,14px);bottom:clamp(2px,1.6vh,14px);width:var(--pw);height:var(--pw);--pw:min(25vh,19vw,220px);pointer-events:none}
      .sqPal::before{content:"";position:absolute;left:22%;right:16%;bottom:3.5%;height:11%;background:radial-gradient(closest-side,rgba(60,30,15,.42),rgba(60,30,15,0))}
      .sqPal div{position:absolute;inset:0;transform-origin:50% 92%;animation:sqBr 3.8s ease-in-out infinite}
      .sqPal img{position:absolute;inset:0;width:100%;height:100%}
      .sqPal img+img,.sqPal.yay img{visibility:hidden}
      .sqPal.yay img+img{visibility:visible}
      .sqPal.yay div{animation:sqYay .5s ease-in-out 3}
      @keyframes sqBr{50%{transform:scale(1.008,1.022)}}
      @keyframes sqYay{50%{transform:translateY(-9%) scale(.97,1.05)}}
      @media (prefers-reduced-motion:reduce){.sqPal div{animation:none}}
      @media (orientation:portrait) and (max-width:600px){.sqPal{display:none}}
      @media (orientation:landscape) and (max-height:500px){.sqPal{--pw:min(26vh,11vw)}}
    `);
    // 깔개 옆에서 지켜보는 토끼(숨쉬기만, 다 놓으면 만세) — 카드보다 아래 층, 누를 수 없음
    ctx.stage.classList.add("sqOn");
    ctx.pal = U.el("div", "sqPal", '<div><img alt="" draggable="false" src="assets/clay/pose/rabbit-stand.webp"><img alt="" draggable="false" src="assets/clay/pose/rabbit-happy.webp"></div>');
    U.$$("img", ctx.pal).forEach((im) => im.decode && im.decode().catch(() => {}));
    ctx.stage.prepend(ctx.pal);
    // 이야기: [그림, 작은그림, 말, 꾸밈] — 4장면. 3장면은 s3 (사용할 장면 번호)
    ctx.STORIES = [
      { name: "꽃", easy: 1, s3: [0, 1, 3], steps: [["🫘", "", "씨앗을 심었어요"], ["🌱", "", "새싹이 쏙 났어요"], ["🌿", "", "쑥쑥 자랐어요"], ["🌻", "", "꽃이 활짝 피었어요"]] },
      { name: "닭", easy: 1, s3: [0, 1, 3], steps: [["🥚", "", "알이 있어요"], ["🐣", "", "알이 톡톡 깨졌어요"], ["🐥", "", "삐약삐약! 병아리예요"], ["🐔", "", "꼬끼오! 닭이에요."]] },
      { name: "풍선", easy: 1, s3: [0, 2, 3], steps: [["🎈", "", "풍선을 후 불어요", "s1"], ["🎈", "", "후우 더 커졌어요", "s2"], ["🎈", "", "큰 풍선!", "s3"], ["💥", "", "풍선이 갑자기 펑 터졌어요!"]] },
      { name: "무지개", easy: 1, s3: [1, 2, 3], steps: [["☀️", "", "해님이 반짝반짝"], ["☁️", "", "구름이 몰려와요"], ["🌧️", "", "주룩주룩 비가 와요"], ["🌈", "", "무지개!"]] },
      { name: "나비", s3: [0, 1, 2], steps: [["🐛", "🍃", "애벌레가 냠냠 잎을 먹어요"], ["cocoon", "", "번데기가 되었어요"], ["🦋", "", "나비가 되었어요"], ["🌸", "🦋", "나비가 꽃으로 훨훨 날아가요"]] }, // 4번은 꽃이 크게(3번 나비와 헷갈리지 않게)
      { name: "케이크", s3: [0, 1, 2], steps: [["🥚", "🥛", "달걀이랑 우유를 준비해요"], ["🥣", "", "반죽을 휘휘 섞어요"], ["🎂", "", "케이크가 완성됐어요"], ["😋", "🍰", "냠냠 맛있게 먹어요"]] },
      { name: "아침", s3: [0, 1, 2], steps: [["😴", "", "쿨쿨 잠을 자요"], ["🧼", "🫧", "일어나서 세수해요"], ["👕", "", "옷을 입어요"], ["🎒", "", "유치원에 가요"]] },
      { name: "눈사람", s3: [0, 1, 2], steps: [["❄️", "", "오늘은 하얀 눈이 펑펑 와요."], ["ball", "", "눈을 데굴데굴 굴려요"], ["⛄", "", "눈사람 완성"], ["💧", "☀️", "해님이 나와서 눈사람이 녹았어요", "melt"]] },
      // 1단계 쉬운 이야기 늘림(4 → 8): 사과·로켓·밥·생일 — 말은 모두 이미 있는 자연 음성 문장
      { name: "로켓", easy: 1, s3: [0, 1, 3], steps: [["🚀", "", "출발 준비!", "s2"], ["🚀", "🔥", "출발!"], ["🚀", "⭐", "로켓은 우주로 슝"], ["🌙", "🚀", "달에 도착!"]] },
      { name: "밥", easy: 1, no4: 1, s3: [0, 1, 2], steps: [["🤤", "🍙", "배고파요!"], ["😋", "🍙", "냠냠 맛있게 먹어요"], ["🍽️", "", "배불러요!"]] },
      { name: "생일", easy: 1, no4: 1, s3: [0, 1, 2], steps: [["🎂", "", "생일!"], ["🎂", "🎵", "생일 축하합니다"], ["😋", "🍰", "냠냠 맛있게 먹어요"]] },
      { name: "사과", easy: 1, s3: [0, 1, 2], steps: [["🌸", "", "꽃이 활짝 피었어요"], ["🍏", "", "초록 사과!"], ["🍎", "", "빨갛게 익었어요"], ["😋", "🍎", "아삭아삭 맛있어요"]] },
      // 동화책 그림 이야기 — img: 책, steps: [쪽, "", 그 쪽에 녹음된 문장]
      { name: "토마토", img: "seed", easy: 1, s3: [0, 1, 3], steps: [["03", "", "물뿌리개 졸졸이가 물을 줘요."], ["07", "", "해님 보며 잎이 쑥쑥 자라요."], ["09", "", "노란 꽃이 피었어요!"], ["11", "", "초록 구슬이 빨갛게 익었어요!"]] },
      { name: "썰매", img: "sled", easy: 1, s3: [0, 1, 2], steps: [["03", "", "뽀글이가 높은 언덕을 올라가요."], ["04", "", "슈웅! 썰매가 내려가요."], ["05", "", "꽈당! 뽀글이가 눈에 굴렀어요."], ["06", "", "괜찮아, 처음엔 다 넘어져."]] },
      { name: "목욕", img: "bath", easy: 1, s3: [0, 1, 3], steps: [["01", "", "얼굴도 손도 흙투성이!"], ["05", "", "짠! 거품 모자 완성!"], ["09", "", "아빠가 물을 살살 부어요."], ["11", "", "뽀송뽀송 수건 망토를 둘러요."]] },
      { name: "상자 로켓", img: "moon", easy: 1, s3: [0, 1, 3], steps: [["01", "", "이걸로 뭘 만들까?"], ["02", "", "짠! 종이 상자 로켓 완성!"], ["04", "", "부우웅! 로켓이 하늘로 날아올라요."], ["06", "", "쿵! 달에 도착했어요."]] },
      { name: "찢어진 그림", img: "makeup", s3: [0, 1, 3], steps: [["01", "", "커다란 종이에 쓱쓱 싹싹."], ["03", "", "찌익! 종이가 찢어졌어요."], ["04", "", "흥! 너랑 안 놀아!"], ["12", "", "와, 예쁜 노을 하늘이 됐어요!"]] },
      { name: "심부름", img: "errand", s3: [0, 2, 3], steps: [["02", "", "엄마가 바구니를 주었어요."], ["03", "", "혼자 갈 수 있을까?"], ["10", "", "곰 아저씨가 웃어요."], ["12", "", "엄마, 다녀왔습니다!"]] },
      { name: "우유", img: "oops", no4: 1, s3: [0, 1, 2], steps: [["01", "", "아침 먹을 시간이에요."], ["02", "", "앗! 우유가 주르륵 넘쳤어요."], ["05", "", "쓱쓱, 싹싹! 닦으면 돼."]] },
      { name: "감자", img: "farm", no4: 1, s3: [0, 1, 2], steps: [["06", "", "감자가 데굴데굴 나왔어요!"], ["07", "", "바구니가 감자로 가득 찼어요."], ["09", "", "할머니가 감자랑 옥수수를 쪘어요."]] },
      { name: "미용실", img: "haircut", no4: 1, s3: [0, 1, 2], steps: [["01", "", "앞이 잘 안 보여!"], ["04", "", "부릉부릉 자동차 의자에 앉아요."], ["12", "", "앞이 잘 보이는 멋진 내가 있어요!"]] },
    ];
    // 남는 카드로 섞이면 이야기에 들어가도 말이 되는 책끼리 (예: 감자 캐기에 "물뿌리개가 물을 줘요")
    ctx.MIXUP = { seed: ["farm"], farm: ["seed", "bath"], bath: ["farm"], makeup: ["moon"], moon: ["makeup"] };
    ctx.wrap = U.el("div", "sqWrap");
    ctx.row = U.el("div", "sqRow");
    ctx.tray = U.el("div", "sqTray");
    ctx.wrap.append(ctx.row, ctx.tray);
    ctx.body.appendChild(ctx.wrap);
    // 빈 곳·빈칸을 콕 눌러도 반응: 빈칸이 통통, 기다리는 카드들이 폴짝 (끌 것을 알려 줌)
    // 폴짝·집는 순간 멈춤·연타 막기는 공용 KP.poke(js/games/_shared/poke.js)
    KP.poke(ctx, ctx.wrap, {
      skip: ".sqCard",
      grab: ".sqCard",
      step: 70,
      bump: (e) => {
        const sl = e.target.closest(".sqSlot");
        if (sl && !sl.classList.contains("filled")) U.replay(sl, "bump");
      },
      hop: () => [...ctx.tray.querySelectorAll(".sqCard")],
      ok: (p) => p.parentElement === ctx.tray,
    });
    ctx.round = 0;
    ctx.token = 0;
    addEventListener("resize", () => ctx._active && ctx.tray && (ctx.tray.style.minHeight = "")); // 화면을 돌리면 고정 높이 풀기 (놀이 중일 때만, dotdot 과 같은 방식)
  },
  start(ctx) {
    ctx.round = 0;
    ctx.last = null;
    ctx.noBook = false;
    this.next(ctx);
  },
  art(step, book) {
    if (book) return '<img class="sqPic" alt="" draggable="false" src="assets/books/' + book + "/" + step[0] + '.webp">';
    const [main, sub, , mod] = step;
    let m;
    if (main === "cocoon") m = '<span class="sqMain"><span class="sqLeaf">' + KP.E("🍃") + '</span><span class="sqCocoon"></span></span>';
    else if (main === "ball") m = '<span class="sqMain"><span class="sqBall"></span></span>';
    else m = '<span class="sqMain ' + (mod || "") + '">' + KP.E(main) + "</span>";
    return m + (sub ? '<span class="sqSub">' + KP.E(sub) + "</span>" : "");
  },
  speak(ctx, text) {
    return new Promise((res) => {
      let done = false;
      const fin = () => {
        if (done) return;
        done = true;
        res();
      };
      KP.voice.say(text, { onend: fin });
      ctx.after(Math.max(1300, text.length * 210), fin);
    });
  },
  next(ctx) {
    const U = KP.u;
    const lv = ctx.level;
    const tok = ++ctx.token;
    const n = lv === 3 ? 4 : 3;
    // no4: 3장면뿐인 이야기(3단계 4장 놓기에는 안 나옴)
    // 동화책 그림은 폰의 4장 판에선 너무 작아서 뺌. 그림을 못 열었으면(ctx.noBook) 이모지 이야기만
    const small = Math.min(innerWidth, innerHeight) < 600;
    let pool = ctx.STORIES.filter((s) => (lv === 1 ? s.easy : true) && !(n === 4 && (s.no4 || (s.img && small))) && !(s.img && ctx.noBook));
    // 최근 5개 이야기는 다시 안 나오게
    ctx.recent = (ctx.recent || []).slice(0, Math.min(5, pool.length - 2));
    pool = pool.filter((s) => !ctx.recent.includes(s));
    const story = U.pick(pool);
    ctx.recent.unshift(story);
    ctx.last = story;
    const steps = n === 4 ? story.steps : story.s3.map((i) => story.steps[i]);
    const pre = 0; // 1단계도 3장 모두 직접 (첫 장면을 놓아 주면 2장 중 고르기라 찍어도 반) — 1단계는 쉬운 이야기만

    ctx.wrap.classList.toggle("n4", n === 4);
    ctx.wrap.classList.toggle("bk", !!story.img);
    ctx.wrap.classList.toggle("odd", lv === 2);
    ctx.row.innerHTML = "";
    ctx.tray.innerHTML = "";
    ctx.pal.classList.remove("yay");
    ctx.say(pre ? "다음엔 무슨 일이 생길까? 그림을 순서대로 놓아요!" : (n === 4 ? "어떤 순서로 일어났을까? 1부터 4까지 차례로 놓아요!" : "어떤 순서로 일어났을까? 1, 2, 3 순서대로 놓아요!"));

    const slots = steps.map((s, i) => {
      if (i) ctx.row.appendChild(U.el("span", "sqArrow", "▶"));
      const sl = U.el("div", "sqSlot slot", '<span class="sqNum">' + (i + 1) + '</span><span class="sqTag">' + (i + 1) + "</span>");
      sl.dataset.i = i;
      ctx.row.appendChild(sl);
      return sl;
    });
    const cards = steps.map((s, i) => {
      const c = U.el("div", "sqCard", this.art(s, story.img));
      c.dataset.i = i;
      c._say = s[2];
      const pic = story.img && c.querySelector("img");
      if (pic)
        pic.addEventListener("error", () => {
          if (tok !== ctx.token || !ctx._active || left < n) return;
          ctx.noBook = true;
          this.next(ctx);
        });
      return c;
    });
    // 2단계: 다른 이야기의 그림 1장(남는 카드) — 어디에도 안 들어감
    let odd = null;
    if (lv === 2) {
      // 같은 그림·같은 말인 장면은 빼기 — 예: 꽃 이야기에 사과 이야기의 🌸 "꽃이 활짝 피었어요"가 남는 카드로 나오면 3번 칸에도 맞아 보였음
      const mains = new Set(story.steps.map((s) => s[0]));
      const says = new Set(story.steps.map((s) => s[2]));
      const FL = ["🌸", "🌻", "🌼", "🌷"]; // 꽃 그림끼리는 같은 것으로 (꽃 이야기에 🌸 카드도 헷갈림)
      const flower = story.steps.some((s) => FL.includes(s[0]));
      const others = story.img
        ? ctx.STORIES.filter((s) => s.img && s !== story && !(ctx.MIXUP[story.img] || []).includes(s.img)).flatMap((s) => s.steps.map((x) => Object.assign([...x], { book: s.img })))
        : ctx.STORIES.filter((s) => s !== story && !s.img).flatMap((s) => s.steps).filter((s) => !mains.has(s[0]) && !says.has(s[2]) && !(flower && FL.includes(s[0])) && s[0] !== "cocoon" && s[0] !== "ball" && !s[3]);
      const os = U.pick(others);
      odd = U.el("div", "sqCard", this.art(os, os.book));
      odd._say = os[2];
      odd.dataset.i = -1;
    }
    let left = n - pre,
      missN = 0;
    // 두 번 틀리면 다음 빈칸에 맞는 그림을 흐리게(그림끼리 맞추며 순서를 배움)
    const ghost = () => {
      const s = slots.find((x) => !x.classList.contains("filled"));
      if (missN < 2 || !s || s.querySelector(".sqGhost")) return;
      s.appendChild(U.el("div", "sqGhost", this.art(steps[+s.dataset.i], story.img)));
    };
    const nextSlot = () => slots.find((x) => !x.classList.contains("filled"));
    for (let i = 0; i < pre; i++) {
      slots[i].appendChild(cards[i]);
      slots[i].classList.add("filled");
    }
    U.shuffle(cards.slice(pre).concat(odd ? [odd] : [])).forEach((c, k) => {
      c.classList.add("item");
      c.style.setProperty("--i", k);
      ctx.tray.appendChild(c);
      const i = +c.dataset.i;
      let moving = false; // 아이가 끄는 중(힌트 손가락이 놓을 곳을 물을 때는 제 칸만)
      const d = KP.drag(c, {
        targets: () => slots.filter((s) => !s.classList.contains("filled")),
        // 맞는 칸, 또는 '바로 다음 차례' 카드를 다른 빈칸에 놓은 것(순서는 맞음 → 제 칸으로 옮겨 줌)
        accept: (t) => i >= 0 && (+t.dataset.i === i || (moving && nextSlot() === slots[i])),
        onPick: () => {
          moving = true;
          c._at = performance.now();
          KP.voice.say(c._say);
        },
        onReject: (t) => {
          moving = false;
          missN++;
          ctx.after(900, () => tok === ctx.token && left > 0 && ghost());
          if (i < 0) return ctx.miss(t, "다른 그림을 찾아볼까?"); // 이 이야기 그림이 아님
          ctx.miss(t, +t.dataset.i < i ? "음, 이건 조금 나중 일이에요. 다른 그림을 찾아볼까?" : "이건 조금 먼저 일어난 일이에요. 다시 생각해 볼까?");
        },
        onDrop: (t) => {
          moving = false;
          if (!t) return;
          t = slots[i];
          d.lock();
          c.style.transform = "";
          c.classList.remove("item");
          t.appendChild(c);
          t.classList.add("filled");
          KP.audio.sfx("snap");
          if (performance.now() - (c._at || 0) > 1800) KP.voice.say(steps[i][2]); // 막 집으며 한 말이면 다시 안 함
          left--;
          ghost();
          if (left === 0) finish();
          else hint();
        },
      });
    });
    // 힌트 2단계: 첫 힌트(8초)는 안내를 다시 들려주고 다음 빈칸만 흔들기(정답 카드는 안 가리킴) →
    // 두 번째부터 정답 카드를 가리킴({answer:true} — 가리킨 판은 열쇠 별 없음, 기다렸다 끌기 방지)
    // 쟁반 높이 고정: 카드가 2줄(3+1)→1줄로 줄면 space-evenly 가 위 칸 줄을 약 70px 옮겼음(태블릿 세로 3단계)
    ctx.tray.style.minHeight = "";
    ctx.tray.style.minHeight = ctx.tray.offsetHeight + "px";
    // 토끼: 넓은 그림 카드가 몸을 반 넘게 덮는 판(발만 삐죽 보였음)에서는 숨김 — 카드 자리는 그대로
    ctx.pal.style.visibility = "";
    const pr = ctx.pal.getBoundingClientRect();
    if (pr.width)
      ctx.pal.style.visibility = [...ctx.tray.children].some((c) => {
        // 카드는 들어오는 움직임(크기 변화) 중이라 화면 좌표 대신 배치 좌표로
        const o = c.offsetParent.getBoundingClientRect(), x = o.left + c.offsetLeft, y = o.top + c.offsetTop;
        return x < pr.left + pr.width * 0.56 && x + c.offsetWidth > pr.left + pr.width * 0.3 && y + c.offsetHeight > pr.top + pr.height * 0.35;
      }) ? "hidden" : "";
    let hk = 0;
    const hint = () => {
      const s = slots.find((x) => !x.classList.contains("filled"));
      const c = cards[+s.dataset.i];
      const k = ++hk;
      const say2 = U.NAT[+s.dataset.i + 1] + "! 그림을 순서대로 놓아요!"; // "하나! 그림을 순서대로 놓아요!"(자연 음성)
      ctx.hint(() => {
        if (k !== hk || tok !== ctx.token || s.classList.contains("filled")) return null;
        U.replay(s, "wig");
        ctx.after(3400, () => {
          if (k === hk && tok === ctx.token && !s.classList.contains("filled")) ctx.hint(() => c, say2, { answer: true });
        });
        return s;
      }, ctx.instr || say2);
    };
    hint();
    const finish = async () => {
      ctx.hint(null);
      if (odd) {
        odd.style.transition = "opacity .4s, transform .4s";
        odd.style.opacity = "0";
        odd.style.transform = "scale(.6)";
        odd.style.pointerEvents = "none";
      }
      await ctx.wait(500);
      if (tok !== ctx.token) return;
      ctx.pal.classList.add("yay");
      // 차례로 반짝이며 이야기 들려주기
      for (let i = 0; i < n; i++) {
        if (tok !== ctx.token || !ctx._active) return;
        const c = cards[i];
        U.replay(c, "shine");
        c.classList.add("done");
        KP.audio.note(KP.audio.SCALE[Math.min(i * 2, KP.audio.SCALE.length - 1)], { inst: "bell", dur: 0.5, vol: 0.22 });
        await this.speak(ctx, steps[i][2]);
      }
      if (tok !== ctx.token) return;
      ctx.score.add();
      ctx.round++;
      const big = ctx.round % 4 === 0;
      const ok = await ctx.win({ big, msg: big ? "{부름} 이야기 박사!" : ["순서대로 척척!", "참 잘했어요!", "최고예요!"][((ctx.prN = (ctx.prN || 0) + 1) - 1) % 3] });
      if (ok && tok === ctx.token) this.next(ctx);
    };
  },
});

;

/* ==== js/games/bigkid/sort.js ==== */
/* 분류하기 — 물건을 끌어서 알맞은 바구니에 나눠 담기
   1단계: 바구니 2개, 물건 4개
   2단계: 바구니 2개, 물건 6개
   3단계: 바구니 3개, 물건 9개
   판마다 주제가 바뀜(동물/과일, 바다/하늘, 빨강/파랑, 큰 것/작은 것, 탈것/먹을 것, 낮/밤 …, 3단계는 6가지)
   안내 말: 통째 문장에 자연 음성이 없으면 "물건을 끌어서 알맞은 바구니에 넣어요! 동물! 과일! 탈것!"(바구니가 차례로 통통)
   바구니 그림 이름표 + 바구니를 누르면 이름을 말해 줌
   점토 장면(2026-12-25): 풀밭에 놓인 물건을 진짜 바구니(assets/fruit)에 쏙 — 바구니 뒤·담긴 물건·바구니 앞 세 겹이라 속으로 들어가 쌓임.
   바구니 색은 캔버스로 한 번만 물들임(tint). 한 판의 그림은 이름표까지 모두 한 화풍(KP.clayCls) —
   색깔 주제는 늘 또렷한 SVG(점토판에 붙인 그림), 나머지는 점토 물건이 넉넉하면 4판에 3판은 점토로만 뽑음.
   다 나누면 첫 판과 3판에 한 번, 바구니 속에서 친구가 쏙 나옴(콕 누르면 건너뜀) */
"use strict";
KP.game({
  id: "sort",
  icon: "🗂️",
  name: "분류하기",
  cat: "bigkid",
  levels: 3,
  hardMiss: 3, // 한 판에 여러 번 답하므로 3번 틀려야 "힘든 판"
  score: "⭐",
  art: "clay",
  setup(ctx) {
    const U = KP.u;
    KP.css("sort", `
      .stage.soPark{background:linear-gradient(rgba(255,252,226,.2),rgba(255,252,226,.2)),url(assets/zoo-bg/bg-C-zoo.jpg) 50% 100%/cover}
      @media (max-aspect-ratio:1/1){.stage.soPark{background-size:auto,auto 118%}}
      .soWrap{flex:1;min-height:0;position:relative;display:flex;flex-direction:column;justify-content:space-between;padding:clamp(4px,3vh,26px) 12px clamp(6px,1.6vh,16px);gap:6px}
      .soItems{flex:1;min-height:0;display:flex;flex-wrap:wrap;justify-content:center;align-content:center;gap:clamp(8px,1.6vw,18px)}
      .soItem{position:relative;width:var(--is,110px);height:var(--is,110px);display:flex;align-items:center;justify-content:center;font-size:calc(var(--is,110px)*.92);line-height:1;animation:itemIn .4s backwards cubic-bezier(.2,1.4,.4,1);animation-delay:calc(var(--i,0)*60ms)}
      .soItem .e{display:block;position:relative;transform:rotate(var(--ro,0deg))}
      .soItem::before{content:"";position:absolute;left:12%;right:-2%;bottom:-3%;height:26%;background:radial-gradient(closest-side,rgba(28,56,10,.5),rgba(28,56,10,.28) 55%,rgba(28,56,10,0));transition:transform .15s,opacity .15s}
      .soItem.small::before{transform:translateY(-70%) scale(.6)}
      .soItem.dragging{z-index:30}
      .soItem.dragging::before{transform:translate(14%,60%) scale(.8);opacity:.55}
      .soItem.small .e{transform:scale(.55)}
      .soItem.big .e{transform:scale(1.12)}
      /* SVG 로 나오는 판(색깔 등): 도톰한 흰 점토판에 붙인 그림 */
      .soFlat .soItem{font-size:calc(var(--is,110px)*.66);background:url(assets/play-clay/table/card.webp) 0 0/100% 100% no-repeat}
      .soFlat .soItem .e{margin-top:-7%}
      .soFlat .soItem::before{z-index:-1}
      .soFlat .soItem.small::before{transform:none}
      .soBaskets{display:flex;justify-content:center;align-items:flex-end;gap:var(--bg,24px);flex:0 0 auto}
      .soBaskets.two{flex-wrap:wrap;row-gap:0;margin:0 -6px}
      .soTall .soBaskets{margin:0 -6px}
      .soTall .soItems{align-content:flex-end;padding-bottom:46px}
      .soBasket{position:relative;width:var(--bw,300px);height:calc(var(--bw,300px)*.722);cursor:pointer;transform-origin:50% 100%}
      .soBasket::before{content:"";position:absolute;left:4%;right:-7%;bottom:-4%;height:24%;background:radial-gradient(closest-side,rgba(28,56,10,.6),rgba(28,56,10,.32) 60%,rgba(28,56,10,0))}
      .soBasket canvas{position:absolute;inset:0;width:100%;height:100%}
      .soLabel{position:absolute;left:50%;top:68%;transform:translate(-50%,-50%);display:flex;align-items:center;gap:4px;font-size:clamp(17px,calc(var(--bw,300px)*.108),34px);white-space:nowrap;padding:.12em .7em .18em .3em;border-radius:999px;color:#5b3413;
        background:linear-gradient(160deg,#fffdf4,#ffefcd);box-shadow:inset 2px 2px 2px #fff,inset -2px -3px 3px rgba(170,110,40,.3),0 3px 0 #c98f4e,3px 7px 7px rgba(70,35,5,.4)}
      .soLabel .e{font-size:1.75em}
      .soIn{position:absolute;left:var(--x);top:var(--y);font-size:var(--inS,60px);line-height:1;margin:-1em 0 0 -.5em}
      .soIn .e{display:block;transform-origin:50% 80%}
      .soIn.small .e{transform:scale(.62)}
      .soTop{position:absolute;inset:0;z-index:2;pointer-events:none}
      .soSq{animation:soSq .42s}
      @keyframes soSq{20%{transform:scale(1.07,.88)}50%{transform:translateY(-4%) scale(.96,1.06)}78%{transform:scale(1.03,.97)}}
      .soBasket.dropHover{outline:none;transform:scale(1.06)}
      .soBasket.bigB{width:calc(var(--bw,300px)*1.14);height:calc(var(--bw,300px)*.823)}
      .soBasket.smallB{width:calc(var(--bw,300px)*.74);height:calc(var(--bw,300px)*.534)}
      .soBasket.smallB .soIn{font-size:calc(var(--inS,60px)*.9)}
      /* 바구니 속 친구: 바구니 바닥 아래로는 안 보이게 자름 */
      .soPal{position:absolute;left:0;right:0;bottom:9%;top:-90%;overflow:hidden;border-radius:0 0 40% 40%;pointer-events:none}
      .soPal img{position:absolute;left:50%;bottom:0;width:66%;margin-left:-33%;transform:translateY(100%)}
    `);
    ctx.wrap = U.el("div", "soWrap");
    ctx.items = U.el("div", "soItems");
    ctx.baskets = U.el("div", "soBaskets");
    ctx.wrap.append(ctx.items, ctx.baskets);
    ctx.body.classList.add("soPark");
    ctx.body.appendChild(ctx.wrap);
    // 빈 풀밭을 콕 눌러도 반응: 남은 물건들이 폴짝 (바구니·물건은 제 반응이 따로 있음)
    // 폴짝·집는 순간 멈춤·연타 막기는 공용 KP.poke(js/games/_shared/poke.js)
    KP.poke(ctx, ctx.wrap, {
      skip: ".soItem,.soBasket",
      grab: ".soItem",
      step: 60,
      hop: () => [...ctx.items.querySelectorAll(".soItem")],
      ok: (p) => p.parentElement === ctx.items,
    });
    // 바구니 그림(뒤·앞) — 색은 캔버스로 한 번만 물들임. k: 물들이는 세기
    const load = (f) => {
      const im = new Image();
      im.src = "assets/fruit/" + f + ".webp";
      return im;
    };
    ctx.bkIm = [load("basket"), load("basket-front")];
    ctx.tint = (im, color, k) => {
      const c = U.el("canvas");
      c.width = 392;
      c.height = 283;
      const go = () => {
        const g = c.getContext("2d");
        g.drawImage(im, 0, 0, 392, 283);
        g.globalCompositeOperation = "color";
        g.globalAlpha = k;
        g.fillStyle = color;
        g.fillRect(0, 0, 392, 283);
        g.globalCompositeOperation = "destination-in";
        g.globalAlpha = 1;
        g.drawImage(im, 0, 0, 392, 283);
      };
      if (im.complete && im.naturalWidth) go();
      else im.addEventListener("load", go, { once: true });
      return c;
    };
    // 친구 그림은 처음 쓰기 전에 미리 풀어 둠
    ctx.PALS = ["bear", "cat", "dog", "pig", "rabbit"].map((n) => "assets/blocks/f-" + n + "-peek-wow.webp");

    // 주제: 바구니 [라벨 그림, 이름, 바구니 색, [물건들]]
    const B = {
      animal: ["🐾", "동물", "#e9a85a", [["🐶", "강아지"], ["🐱", "고양이"], ["🐰", "토끼"], ["🐻", "곰"], ["🐼", "판다"], ["🐸", "개구리"], ["🦁", "사자"]]],
      fruit: ["🍎", "과일", "#ef7f6a", [["🍌", "바나나"], ["🍇", "포도"], ["🍓", "딸기"], ["🍉", "수박"], ["🍑", "복숭아"], ["🍒", "체리"], ["🍊", "귤"]]],
      ride: ["🚦", "탈것", "#7aa7e9", [["🚗", "자동차"], ["🚌", "버스"], ["🚒", "소방차"], ["🚜", "트랙터"], ["🚲", "자전거"], ["🚂", "기차"], ["🚓", "경찰차"]]],
      sea: ["🌊", "바다", "#4aa3df", [["🐳", "고래"], ["🐙", "문어"], ["🦀", "꽃게"], ["🐠", "열대어"], ["🐬", "돌고래"], ["🦈", "상어"], ["🐚", "조개"]]],
      sky: ["☁️", "하늘", "#bfa2ff", [["✈️", "비행기"], ["🚁", "헬리콥터"], ["🎈", "풍선"], ["🦋", "나비"], ["🚀", "로켓"], ["🐦", "새"], ["🪁", "연"]]],
      land: ["🌳", "땅", "#8bc34a", [["🐘", "코끼리"], ["🚗", "자동차"], ["🐄", "소"], ["🦒", "기린"], ["🐓", "닭"], ["🚜", "트랙터"], ["🐕", "개"]]],
      red: ["🔴", "빨강", "#ef5350", [["🍎", "사과"], ["🍓", "딸기"], ["🚒", "소방차"], ["❤️", "하트"], ["🍒", "체리"], ["🌹", "장미"], ["🍅", "토마토"]]],
      blue: ["🔵", "파랑", "#42a5f5", [["🐳", "고래"], ["💙", "파란 하트"], ["🫐", "블루베리"], ["👖", "청바지"], ["🧢", "모자"], ["🦋", "나비"], ["🧊", "얼음"]]],
      yellow: ["🟡", "노랑", "#fdd835", [["🍌", "바나나"], ["🐥", "병아리"], ["🌻", "해바라기"], ["⭐", "별"], ["🍋", "레몬"], ["🌽", "옥수수"], ["🧀", "치즈"]]],
      day: ["☀️", "낮", "#ffb74d", [["🌻", "해바라기"], ["🌈", "무지개"], ["🕶️", "선글라스"], ["🦋", "나비"], ["⛱️", "파라솔"], ["🐓", "닭"]]],
      night: ["🌙", "밤", "#5c6bc0", [["⭐", "별"], ["🦉", "부엉이"], ["🌃", "밤하늘"], ["🛏️", "침대"], ["🔦", "손전등"], ["🦇", "박쥐"]]],
      green: ["🟢", "초록", "#66bb6a", [["🥦", "브로콜리"], ["🐸", "개구리"], ["🥒", "오이"], ["🍏", "초록 사과"], ["🦖", "공룡"], ["🍃", "나뭇잎"]]],
      food: ["🍽️", "먹을 것", "#ffa726", [["🍞", "빵"], ["🍙", "주먹밥"], ["🍕", "피자"], ["🍦", "아이스크림"], ["🥕", "당근"], ["🍪", "쿠키"], ["🧁", "컵케이크"]]],
    };
    ctx.B = B;
    // 점토 판의 이름표 그림(원래 이름표 그림은 점토가 없음) — 이번 판 물건과 겹치지 않는 첫 그림
    ctx.CLAB = { animal: ["🐻", "🐼", "🦁"], fruit: ["🍎"], ride: ["🚌", "🚗", "🚜"], sea: ["🐟"], sky: ["☁️"], land: ["🌷"], food: ["🍔"] };
    ctx.COLOR = { red: 1, blue: 1, yellow: 1, green: 1 };
    // 2개짜리 주제, 3개짜리 주제
    ctx.THEMES2 = [["animal", "fruit"], ["sea", "sky"], ["red", "blue"], ["ride", "food"], ["day", "night"], ["SIZE"]];
    ctx.THEMES3 = [["animal", "fruit", "ride"], ["sea", "sky", "land"], ["red", "blue", "yellow"], ["red", "yellow", "green"], ["animal", "food", "ride"], ["fruit", "ride", "sea"]];
    ctx.PHRASE = { red: "빨간 건", blue: "파란 건", yellow: "노란 건", green: "초록색인 건", day: "낮에 보는 건", night: "밤에 보는 건", sea: "바다에 사는 건", sky: "하늘에 뜨는 건", land: "땅에 있는 건", food: "먹는 건" };
    ctx.SIZE_THINGS = [["🍎", "사과"], ["⚽", "공"], ["🐶", "강아지"], ["🎈", "풍선"], ["🍓", "딸기"], ["🐟", "물고기"], ["🌼", "꽃"], ["🚗", "자동차"]];

    ctx.soSize = (n = ctx.items.children.length || 4, nb = ctx.baskets.children.length || 2) => {
      const W = ctx.wrap.clientWidth - 24,
        H = ctx.wrap.clientHeight;
      // 세로 화면: 바구니를 화면 너비 가득 키우고 물건을 바구니 바로 위 풀밭에 (예전에는 바구니가 작고 가운데가 비었음)
      const tall = H > W;
      const g = tall ? U.clamp(W * 0.02, 6, 40) : U.clamp(W * 0.03, 8, 60);
      // rows: 바구니 줄 수 → [바구니 너비, 물건 크기]
      const calc = (rows) => {
        const per = rows === 2 ? 2 : nb;
        const bw = Math.min((W + (tall ? 10 : 0) - g * (per - 1)) / (per === 2 && !tall ? 2.14 : per), (H * (tall ? (rows === 2 ? 0.47 : 0.33) : 0.45)) / 0.722 / rows, tall ? 420 : 350);
        // 세로 화면은 물건과 바구니 사이를 46px 띄움(끌기 판정 여유 40px — 물건을 콕 누르기만 해도 바구니에 놓은 것으로 치지 않게)
        const availH = H - bw * (0.722 * rows + 0.11) - (tall ? 52 : U.clamp(H * 0.05, 14, 44));
        // 물건이 다 보이게 크기 정하기
        let best = 60;
        for (let cols = 1; cols <= n; cols++) {
          const rws = Math.ceil(n / cols);
          const s = Math.min((W - cols * 18) / cols, (availH - rws * 18) / rws);
          if (s > best) best = s;
        }
        return [bw, best];
      };
      // 폰 세로에서 바구니 3개는 한 줄에 106px 밖에 안 돼 2+1 두 줄로 (물건이 88px 아래로 작아지는 낮은 화면은 한 줄 그대로)
      let two = tall && nb === 3 && W < 520,
        r = calc(two ? 2 : 1);
      if (two && r[1] < 88) (two = false), (r = calc(1));
      const bs = ctx.baskets.style;
      bs.setProperty("--bw", Math.floor(r[0]) + "px");
      bs.setProperty("--bg", Math.floor(g) + "px");
      bs.setProperty("--inS", Math.floor(r[0] * 0.33) + "px");
      ctx.wrap.classList.toggle("soTall", tall);
      ctx.baskets.classList.toggle("two", two);
      ctx.items.style.setProperty("--is", Math.floor(U.clamp(r[1], 72, tall ? 190 : 160)) + "px");
    };
    addEventListener("resize", () => ctx._active && ctx.soSize());
  },
  start(ctx) {
    ctx.round = 0;
    ctx.themeIdx = { 2: KP.u.rand(ctx.THEMES2.length), 3: KP.u.rand(ctx.THEMES3.length) };
    this.next(ctx);
  },
  next(ctx) {
    const U = KP.u,
      A = KP.audio;
    const nat = (t) => !!(KP.voice._natUrls && KP.voice._natUrls(t));
    const lv = ctx.level;
    const nb = lv === 3 ? 3 : 2;
    const perB = [2, 3, 3][lv - 1];
    // 3단계는 바구니마다 2·2·3개(섞어서) = 7개 — 9개는 아이에게 1~2분이라 길었음
    const perBin = lv === 3 ? U.shuffle([2, 2, 3]) : null;
    const list = nb === 3 ? ctx.THEMES3 : ctx.THEMES2;
    ctx.themeIdx[nb] = (ctx.themeIdx[nb] + 1) % list.length;
    const theme = list[ctx.themeIdx[nb]];
    // 바구니 정보와 물건 만들기
    let bins,
      things,
      cls = "flat"; // 이 판의 화풍(이름표까지 모두 같게)
    if (theme[0] === "SIZE") {
      bins = [
        { key: "big", label: "⭐", name: "큰 것", color: "#e9a85a", cls: "bigB", lab: "big" },
        { key: "small", label: "⭐", name: "작은 것", color: "#9ccc65", cls: "smallB", lab: "small" },
      ];
      const picks = U.sample(ctx.SIZE_THINGS, perB);
      cls = KP.clayCls(picks.map((x) => x[0]).concat("⭐"));
      things = U.shuffle([...picks.map(([em, name]) => ({ em, name: "큰 " + name, key: "big", cls: "big" })), ...U.shuffle(picks).map(([em, name]) => ({ em, name: "작은 " + name, key: "small", cls: "small" }))]);
    } else {
      const used = new Set();
      bins = theme.map((k) => ({ key: k, label: ctx.B[k][0], name: ctx.B[k][1], color: ctx.B[k][2] }));
      things = [];
      const color = theme.some((k) => ctx.COLOR[k]);
      const clay1 = (k) => ctx.B[k][3].filter(([em]) => KP.clayAll(em) && em !== ctx.CLAB[k][0]);
      // 점토 물건이 바구니마다 4개 넘게 있는 주제는 4판에 3판을 점토로만 뽑음(나머지 한 판은 모든 물건에서)
      const only = !color && Math.random() < 0.75 && theme.every((k) => ctx.CLAB[k] && clay1(k).length > 3);
      theme.forEach((k, bi) => {
        const pool = (only ? clay1(k) : ctx.B[k][3]).filter(([em]) => !used.has(em) && !theme.some((o) => o !== k && ctx.B[o][3].some(([e2]) => e2 === em)));
        U.sample(pool, perBin ? perBin[bi] : perB).forEach(([em, name]) => {
          used.add(em);
          things.push({ em, name, key: k });
        });
      });
      if (!color && theme.every((k) => ctx.CLAB[k])) {
        const lab = theme.map((k) => ctx.CLAB[k].find((e) => !used.has(e)));
        cls = lab.every(Boolean) ? KP.clayCls([...used, ...lab]) : "flat";
        if (!cls) bins.forEach((b, i) => (b.label = lab[i]));
      }
      things = U.shuffle(things);
    }
    ctx.bins = bins;
    // 화면
    ctx.items.innerHTML = "";
    ctx.baskets.innerHTML = "";
    ctx.wrap.classList.toggle("soFlat", cls === "flat");
    ctx.soSize(things.length, bins.length); // 물건을 붙이기 전에 크기부터(붙인 뒤에 재면 화면을 두 번 배치해 멈칫)
    const binEls = bins.map((b) => {
      const el = U.el("div", "soBasket " + (b.cls || ""));
      const k = { sea: 0.85, sky: 0.7, ride: 0.8, small: 0.75 }[b.key] || (ctx.COLOR[b.key] ? 0.95 : 0.5);
      const lab = U.el("div", "soLabel", KP.E(b.label, cls) + "<span>" + b.name + "</span>");
      if (b.lab === "small") lab.querySelector(".e").style.transform = "scale(.6)";
      if (b.lab === "big") lab.querySelector(".e").style.transform = "scale(1.15)";
      el.append(ctx.tint(ctx.bkIm[0], b.color, k), ctx.tint(ctx.bkIm[1], b.color, k), lab);
      el.dataset.key = b.key;
      ctx.tap(el, () => {
        A.sfx("tap");
        U.replay(el, "soSq");
        KP.voice.say(b.name + "!");
      });
      ctx.baskets.appendChild(el);
      return el;
    });
    let left = things.length,
      talk = null; // 방금 부른 이름(다음 말에 잘리지 않게)
    const els = things.map((t, i) => {
      const el = U.el("div", "soItem " + (t.cls || ""), KP.E(t.em, cls));
      el.style.setProperty("--i", i);
      if (cls !== "flat" && !t.cls) el.style.setProperty("--ro", U.randf(-7, 7).toFixed(1) + "deg");
      el.dataset.key = t.key;
      ctx.items.appendChild(el);
      const d = KP.drag(el, {
        targets: () => binEls,
        accept: (b) => b.dataset.key === t.key,
        pad: 40, // 바구니 가까이만 놓아도(두 바구니 사이면 가까운 쪽)
        snap: false,
        onPick: () => (talk = KP.voice.say(t.name)),
        onReject: (b) => {
          t.miss = (t.miss || 0) + 1;
          // 같은 물건을 두 번 틀리면 맞는 바구니가 통통 뛰며 이름을 말함
          if (t.miss >= 2)
            ctx.after(1900, () => {
              if (!el.isConnected) return;
              const k = bins.findIndex((x) => x.key === t.key);
              U.replay(binEls[k], "jump");
              KP.voice.say(bins[k].name + "!", { queue: true });
            });
          const bn = bins.find((x) => x.key === b.dataset.key).name;
          // "강아지는 과일이 아니에요…" 에 자연 음성이 없으면 "강아지! 다른 바구니일까?"
          const full = U.josa(t.name, "은/는") + " " + U.josa(bn, "이/가") + " 아니에요. 다른 바구니일까?";
          ctx.miss(b, U.pick([nat(full) ? full : t.name + "! 다른 바구니일까?", "음, 다른 바구니에 넣어 볼까요?"]));
        },
        onDrop: (b) => {
          if (!b) return;
          d.lock();
          const r = el.querySelector(".e").getBoundingClientRect();
          el.remove();
          this.put(ctx, b, t, cls, r);
          A.sfx("drop");
          A.note(A.SCALE[Math.min(A.SCALE.length - 1, things.length - left)], { inst: "marimba", dur: 0.3, vol: 0.25 });
          left--;
          if (left === 0) done();
          else setHint();
        },
      });
      return el;
    });
    // 두 번째 힌트부터는 손가락이 알맞은 바구니까지 움직여 보여 줌(KP.drag 공용 기능)
    const setHint = () => {
      const first = els.find((e) => e.isConnected);
      ctx.hint(() => first, "물건을 끌어서 알맞은 바구니에 넣어요!");
    };
    setHint();
    const line = theme[0] === "SIZE" ? "큰 것은 큰 바구니, 작은 것은 작은 바구니에 넣어요!" : bins.map((b) => (ctx.PHRASE[b.key] || U.josa(b.name, "은/는")) + " " + b.name + " 바구니").join(", ") + "에 넣어요!";
    if (nat(line)) ctx.say(line);
    else {
      // 통째 문장 음성이 없으면(3바구니 등): 공용 문장 + 바구니 이름을 하나씩, 이름 부를 때 그 바구니가 통통
      ctx.say(line, "물건을 끌어서 알맞은 바구니에 넣어요! " + bins.map((b) => b.name + "!").join(" "));
      binEls.forEach((el, k) => ctx.after(2900 + k * 750, () => U.replay(el, "jump")));
    }
    const done = async () => {
      ctx.score.add();
      ctx.round++;
      // 확인하기: 바구니를 하나씩 통통 — 바구니 이름을 말하고 담긴 것이 톡톡 (복습)
      ctx.hint(null);
      const tk0 = ctx.round,
        ses = ctx._session;
      await Promise.race([talk, ctx.wait(3000)]);
      for (let k = 0; k < binEls.length; k++) {
        if (!ctx._active || tk0 !== ctx.round || ses !== ctx._session) return;
        const b = binEls[k];
        U.replay(b, "soSq");
        b.querySelectorAll(".soIn .e").forEach((e, j) => ctx.after(j * 120, () => U.replay(e, "soSq")));
        A.note(A.SCALE[Math.min(A.SCALE.length - 1, k * 2)], { inst: "bell", dur: 0.4, vol: 0.2 });
        const said = theme[0] !== "SIZE" ? KP.voice.say(bins[k].name + "!") : null;
        await Promise.all([ctx.wait(850), Promise.race([said, ctx.wait(2500)])]);
      }
      if (!ctx._active || tk0 !== ctx.round || ses !== ctx._session) return;
      if (ctx.round === 1 || ctx.round % 3 === 0) {
        await this.pal(ctx, U.pick(binEls));
        if (!ctx._active || tk0 !== ctx.round || ses !== ctx._session) return;
      }
      const big = ctx.round % 4 === 0;
      const ok = await ctx.win({ big, msg: big ? "{부름} 정리 대장!" : ["다 나눴어요!", "참 잘했어요!", "멋져요!"][((ctx.prN = (ctx.prN || 0) + 1) - 1) % 3] });
      if (ok) this.next(ctx);
    };
  },
  /** 바구니에 쏙: 놓은 자리에서 바구니 위로 떠올랐다가(맨 앞) → 바구니 앞면 뒤로 떨어져 쌓임 */
  put(ctx, b, t, cls, r) {
    const U = KP.u;
    const n = b.querySelectorAll(".soIn").length;
    const inn = U.el("span", "soIn " + (t.cls || ""), KP.E(t.em, cls));
    inn.style.setProperty("--x", [50, 26, 74, 50][n % 4] + "%");
    inn.style.setProperty("--y", [45, 51, 50, 36][n % 4] + "%");
    const top = U.el("div", "soTop");
    top.appendChild(inn);
    b.appendChild(top);
    const front = b.querySelectorAll("canvas")[1];
    const home = () => {
      if (top.isConnected) {
        b.insertBefore(inn, front);
        top.remove();
      }
    };
    const land = () => U.replay(b, "soSq");
    if (!inn.animate) return home(), land();
    const q = inn.getBoundingClientRect(),
      dx = r.left + r.width / 2 - q.left - q.width / 2,
      dy = r.top + r.height / 2 - q.top - q.height / 2,
      k = r.width / Math.max(1, inn.querySelector(".e").getBoundingClientRect().width),
      up = -b.offsetHeight * 0.62;
    const m = (x, y, s, sy) => "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px) scale(" + s.toFixed(3) + "," + (sy || s).toFixed(3) + ")";
    inn.animate([{ transform: m(dx, dy, k) }, { transform: m(dx * 0.25, Math.min(up, dy), 1.06) }], { duration: 170, easing: "ease-out", fill: "forwards" });
    ctx.after(170, () => {
      home();
      inn.getAnimations().forEach((a) => a.cancel());
      inn.animate([{ transform: m(dx * 0.25, up, 1.06), easing: "cubic-bezier(.5,0,.9,.5)" }, { transform: m(0, b.offsetHeight * 0.1, 1.1, 0.8), offset: 0.55 }, { transform: m(0, -b.offsetHeight * 0.05, 0.96, 1.06), offset: 0.78 }, { transform: "none" }], { duration: 430 });
      ctx.after(230, land);
      // 먼저 담긴 물건들도 들썩
      b.querySelectorAll(".soIn .e").forEach((e) => e.parentNode !== inn && ctx.after(240, () => U.replay(e, "soSq")));
    });
  },
  /** 다 나눈 뒤(가끔): 바구니 속에서 친구가 쏙! — 콕 누르면 바로 다음 */
  async pal(ctx, b) {
    const U = KP.u;
    const w = U.el("div", "soPal"),
      im = U.el("img");
    im.src = U.pick(ctx.PALS);
    im.alt = "";
    w.appendChild(im);
    b.insertBefore(w, b.children[1]);
    try {
      im.decode && (await Promise.race([im.decode(), ctx.wait(400)]));
    } catch (e) {}
    if (!ctx._active || !w.isConnected) return;
    if (im.animate) im.animate([{ transform: "translateY(100%)" }, { transform: "translateY(-46%) scale(.94,1.08)", offset: 0.3 }, { transform: "translateY(-34%) scale(1.05,.95)", offset: 0.42 }, { transform: "translateY(-40%)", offset: 0.55 }, { transform: "translateY(-40%) rotate(-7deg)", offset: 0.7 }, { transform: "translateY(-40%) rotate(7deg)", offset: 0.85 }, { transform: "translateY(-40%)" }], { duration: 1050, fill: "forwards", easing: "ease-out" });
    KP.audio.sfx("boing");
    U.replay(b, "soSq");
    b.querySelectorAll(".soIn").forEach((e, j) => e.animate && e.animate([{ transform: "none" }, { transform: "translate(" + [0, -16, 16][j % 3] + "px,-" + (70 + j * 12) + "%) rotate(" + [20, -40, 40][j % 3] + "deg)", offset: 0.4 }, { transform: "none", offset: 0.85 }, { transform: "none" }], { duration: 800, easing: "ease-in-out" }));
    const st = ctx.body;
    await new Promise((res) => {
      const end = () => (st.removeEventListener("pointerdown", end), res());
      ctx.after(350, () => st.addEventListener("pointerdown", end));
      ctx.after(1250, end);
    });
  },
});

;

/* ==== js/games/bigkid/sorter.js ==== */
/* 모양 끼우기 — 모양 조각을 끌어다 같은 모양 구멍에 쏙!
   1단계: 3개 / 2단계: 4개 / 3단계: 5개 (구멍 위치도 섞임)
   - 2·3단계는 세모·별·하트·달 구멍이 살짝 돌아가 있음(20~35도) → '모양은 같고 방향만 다름'. 넣으면 조각도 그 방향으로 쏙
   - 구멍은 조각보다 1개 많음(빈 구멍) → 마지막 조각도 생각해서 넣어야 함
   - 3단계에 같은 모양이 색만 달리 둘(🔴·🟣, 🟦·🟩) 나오면 구멍에 연한 본래 색을 보여 줌(실루엣만으로는 똑같아서) */
/* 화면(2026-12-25): 점토 탁자(_shared/clay-table.js) 위 나무 판. 구멍은 SVG 로 판 홈(왼쪽 위 벽이 그늘), 조각은 미리 구운 점토(assets/sorter).
   테두리는 구멍과 조각이 같은 길(P)에서 나옴 — 조각 그림을 바꾸면 tools/out/newgames4/b2-shapes/bake-sorter.py 의 P 도 같이.
   끼우면 조각이 눈을 뜨고, 다 끼우면 차례로 폴짝(첫 판과 3판에 한 번은 코끼리까지 — 누르면 건너뜀)
   조각을 집으면 모양 이름, 같은 조각을 두 번 틀리면 맞는 구멍이 반짝 */
"use strict";
KP.game({
  id: "sorter",
  icon: "🔺",
  name: "모양 끼우기",
  cat: "bigkid",
  levels: 3,
  hardMiss: 3, // 한 판에 여러 번 답하므로 3번 틀려야 "힘든 판"
  score: "⭐",
  art: "clay",
  setup(ctx) {
    const U = KP.u;
    KP.css("sorter", `
      .srtBoard{--h:clamp(84px,min(12.6vw,23vh),176px);flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;padding:calc(var(--hz) + 6px) 10px 10px}
      /* 나무 판: 결은 탁자 그림, 둘레는 구운 틀(9칸 나누기) */
      .srtBox{position:relative;isolation:isolate;display:flex;gap:clamp(2px,.8vw,12px);flex-wrap:wrap;justify-content:center;padding:clamp(20px,2.8vw,34px) clamp(20px,3vw,40px) clamp(24px,3.2vw,40px)}
      .srtBox::before{content:"";position:absolute;z-index:-1;inset:8px 8px 14px;border-radius:30px;background:linear-gradient(rgba(255,214,150,.5),rgba(255,206,140,.38)),url(assets/play-clay/table/wood-count.webp) 40% 60%/cover;box-shadow:12px 20px 22px rgba(60,35,15,.38),inset 6px 8px 9px rgba(80,40,10,.4)}
      .srtBox::after{content:"";position:absolute;z-index:-1;inset:0;border:1px solid transparent;border-image:url(assets/sorter/frame.webp) 72/clamp(34px,4.6vw,54px) stretch;pointer-events:none}
      .srtHole{width:var(--h);height:var(--h);font-size:calc(var(--h) * .88);display:flex;align-items:center;justify-content:center;position:relative;border-radius:24px}
      .srtS{width:1em;height:1em;display:block;overflow:visible}
      .srtHole.here::after{content:"";position:absolute;inset:0;border-radius:26px;border:7px solid #fff;animation:srtHere .8s ease-in-out infinite}
      .srtHole.here.filled::after{display:none}
      @keyframes srtHere{0%,100%{opacity:.15;transform:scale(.94)}50%{opacity:1;transform:scale(1.03)}}
      .srtTray{display:flex;gap:clamp(8px,2.6vw,34px);flex-wrap:wrap;justify-content:center;min-height:calc(var(--h) * 1.05);align-items:center}
      .srtPiece{font-size:calc(var(--h) * .88);line-height:1;padding:4px}
      .srtIn{display:block;position:relative;width:1em;height:1em}
      .srtIn>*{position:absolute;inset:0;width:100%;height:100%}
      .srtIn .srtS{transition:transform .12s}
      .srtPiece.dragging{filter:none}
      .srtPiece.dragging .srtSh:first-child{transform:translate(7%,11%)}
      .srtPiece.dragging .srtIn{animation:srtGrab .16s}
      @keyframes srtGrab{45%{transform:scale(1.1,.86)}}
      .srtFace{opacity:0}
      .srtFace .eye{transform-box:fill-box;transform-origin:50% 50%;animation:srtBlink 3.7s infinite}
      @keyframes srtBlink{0%,94%,100%{transform:none}97%{transform:scaleY(.1)}}
      /* 끼운 조각: 두께(옆면)는 홈 속에 잠기고, 홈보다 조금 작아 그늘진 틈이 보임 */
      .srtHole .srtPiece{position:absolute;padding:0}
      .srtHole .srtPiece .srtSh{display:none}
      .srtHole .srtPiece .srtIn{transform:scale(.93);animation:srtPut .34s ease-out}
      @keyframes srtPut{0%{transform:scale(1.14)}45%{transform:scale(.86)}72%{transform:scale(.96,.9)}100%{transform:scale(.93)}}
      .srtHole .srtFace{opacity:1;transition:opacity .15s .25s}
      .srtHole .srtPiece.hop .srtIn{animation:srtHop .5s ease-out}
      @keyframes srtHop{0%{transform:scale(.93)}18%{transform:scale(1.02,.82)}50%{transform:translateY(-34%) scale(1,1.1)}80%{transform:scale(1.02,.86)}100%{transform:scale(.93)}}
      .srtHole .srtPiece.spin .srtIn{animation:srtSpin 1s ease-in-out}
      @keyframes srtSpin{0%{transform:scale(.93)}15%{transform:scale(1.04,.8)}50%{transform:translateY(-52%) rotate(190deg) scale(1.05)}82%{transform:rotate(360deg) scale(1.04,.84)}100%{transform:rotate(360deg) scale(.93)}}
      @media (max-aspect-ratio:1/1){.srtBoard{--h:clamp(84px,min(25vw,14.5vh),176px)}.srtBox{padding:22px 14px 28px;max-width:min(100%,calc(var(--h) * 3 + 70px))}}
      /* 폰 가로처럼 낮은 화면: 빈 구멍까지 6개가 한 줄에 들어가게 */
      @media (max-height:520px) and (orientation:landscape){.srtBoard{--h:min(12.4vw,23vh);padding-bottom:4px}.srtBox{padding:12px 24px 18px}}
      @media (prefers-reduced-motion:reduce){.srtFace .eye{animation:none}}
    `);
    ctx.SHAPES = [
      ["🔴", "동그라미"], ["🟦", "네모"], ["🔺", "세모"], ["⭐", "별"], ["❤️", "하트"], ["🌙", "달"], ["🔶", "마름모"], ["🟩", "초록 네모"], ["🟣", "보라 동그라미"],
    ];
    // 모양 그림: [모양, 밝은 색, 진한 색, 테두리]
    const P = {
      circle: '<circle cx="50" cy="50" r="40"/>',
      square: '<rect x="12" y="12" width="76" height="76" rx="12"/>',
      tri: '<path d="M50 12 L90 84 H10 Z"/>',
      star: '<path d="M50 8 L62 37 L93 39 L69 59 L77 90 L50 73 L23 90 L31 59 L7 39 L38 37 Z"/>',
      heart: '<path d="M50 88 C10 62 6 40 12 28 C20 10 42 12 50 30 C58 12 80 10 88 28 C94 40 90 62 50 88Z"/>',
      moon: '<path d="M64 10 A41 41 0 1 0 90 66 A34 34 0 0 1 64 10Z"/>',
      dia: '<path d="M50 6 L90 50 L50 94 L10 50 Z"/>',
    };
    // [모양, 그림 파일, 색, 옆면·얼굴 색, 얼굴 자리 x, y] — 얼굴은 끼운 뒤에만 보임(고를 때는 모양만)
    const DEF = { "🔴": ["circle", "red", "#f0584e", "#a8332c", 50, 48], "🟦": ["square", "blue", "#4590ee", "#2459a3", 50, 48], "🔺": ["tri", "tri", "#f7862f", "#b0540f", 50, 60], "⭐": ["star", "star", "#fbc92e", "#b67f08", 50, 51], "❤️": ["heart", "heart", "#f4568a", "#ac2a58", 50, 42], "🌙": ["moon", "moon", "#fbe08a", "#b8923a", 32, 54], "🔶": ["dia", "dia", "#2fbdb4", "#157770", 50, 49], "🟩": ["square", "green", "#47b95f", "#22793a", 50, 48], "🟣": ["circle", "purple", "#9a62ee", "#5e31a8", 50, 48] };
    const svg = (cls, inner) => '<svg class="srtS ' + cls + '" viewBox="0 0 100 100">' + inner + "</svg>";
    const g = (em, col, dx, dy, rot, more) => '<g transform="translate(' + dx + " " + dy + ") rotate(" + (rot || 0) + ' 50 50)" fill="' + col + '" stroke="' + col + '" stroke-width="5" stroke-linejoin="round" ' + (more || "") + ">" + P[DEF[em][0]] + "</g>";
    // 조각: 그림자 → 옆면(두께) → 구운 점토 윗면 → 얼굴
    ctx.shape = (em) => {
      const [, file, , dark, x, y] = DEF[em];
      const eye = (dx) => '<g class="eye"><circle cx="' + (x + dx) + '" cy="' + y + '" r="4.6" fill="#3a2418"/><circle cx="' + (x + dx - 1.4) + '" cy="' + (y - 1.6) + '" r="1.5" fill="#fff"/></g>';
      return (
        '<span class="srtIn">' +
        svg("srtSh", g(em, "rgba(60,35,15,.16)", 7, 11) + g(em, "rgba(60,35,15,.24)", 5, 8)) +
        svg("srtSh srtSide", g(em, dark, 0, 5) + g(em, dark, 0, 2.5)) +
        '<img alt="" draggable="false" src="assets/sorter/' + file + '.webp">' +
        svg("srtFace", eye(-9) + eye(9) + '<path d="M' + (x - 5) + " " + (y + 6) + "q5 5.5 10 0" + '" fill="none" stroke="#3a2418" stroke-width="2.4" stroke-linecap="round"/><g fill="#ff8f8f" opacity=".55"><circle cx="' + (x - 15) + '" cy="' + (y + 6) + '" r="3.4"/><circle cx="' + (x + 15) + '" cy="' + (y + 6) + '" r="3.4"/></g>') +
        "</span>"
      );
    };
    // 구멍: 아래 오른쪽 입술(밝게) → 벽(짙게) → 바닥(오른쪽 아래로 밀려 보임). 돌린 구멍도 빛 방향은 그대로
    let uid = 0;
    ctx.hole = (em, rot, tint) => {
      const id = "srtc" + ++uid,
        c = DEF[em];
      // 색 구멍(같은 모양이 색만 달리 둘인 판): 본래 색을 나무색 쪽으로 가라앉힘 — 밝게만 하면 이미 끼운 조각처럼 보임
      const mix = (h, k, t) => "#" + [1, 3, 5].map((i, n) => Math.round(parseInt(h.slice(i, i + 2), 16) * (1 - k) + t[n] * k).toString(16).padStart(2, "0")).join("");
      const [wall, mid, floor] = tint ? [mix(c[3], 0.45, [60, 30, 12]), mix(c[2], 0.5, [90, 50, 22]), mix(c[2], 0.36, [128, 80, 42])] : ["#4a2710", "#6d3f1c", "#80502a"];
      return svg(
        "ghost",
        '<clipPath id="' + id + '">' + P[c[0]].replace("/>", ' transform="rotate(' + (rot || 0) + ' 50 50)"/>') + "</clipPath>" +
          g(em, "rgba(255,236,200,.75)", 1.6, 2.4, rot) + g(em, "rgba(90,45,10,.35)", -1, -1.4, rot) + g(em, wall, 0, 0, rot) +
          '<g clip-path="url(#' + id + ')">' + g(em, mid, 4, 6.5, rot) + g(em, floor, 6.5, 10, rot) + "</g>"
      );
    };
    // 그림을 미리 풀어 둠(처음 집을 때 멈칫하지 않게)
    Object.values(DEF).forEach((d) => {
      const im = new Image();
      im.src = "assets/sorter/" + d[1] + ".webp";
      im.decode && im.decode().catch(() => {});
    });
    // 같은 모양 계열 (색만 다름)
    ctx.FAMILY = { "🟣": "🔴", "🟩": "🟦" };
    ctx.tb = KP.clayTable(ctx, { skin: "more", who: "elephant" });
    ctx.boardEl = U.el("div", "srtBoard");
    ctx.box = U.el("div", "srtBox");
    ctx.tray = U.el("div", "srtTray");
    ctx.boardEl.append(ctx.box, ctx.tray);
    ctx.body.appendChild(ctx.boardEl);
    ctx.round = 0;
    // 빈 곳·구멍을 콕 눌러도 반응: 구멍이 통통, 기다리는 조각들이 폴짝 (끌 것을 알려 줌)
    // 폴짝·집는 순간 멈춤·연타 막기는 공용 KP.poke(js/games/_shared/poke.js)
    KP.poke(ctx, ctx.boardEl, {
      skip: ".srtPiece",
      grab: ".srtPiece",
      step: 70,
      bump: (e) => {
        const h = e.target.closest(".srtHole");
        if (h && !h.classList.contains("filled")) U.replay(h, "bump");
      },
      hop: () => [...ctx.tray.querySelectorAll(".srtPiece")],
      ok: (p) => p.parentElement === ctx.tray,
    });
  },
  start(ctx) {
    ctx.round = 0;
    ctx.lastLine = null;
    this.next(ctx);
  },
  next(ctx) {
    const U = KP.u,
      A = KP.audio;
    const lv = ctx.level;
    const n = [3, 4, 5][lv - 1];
    // 같은 계열(네모 두 개 등)은 3단계에서만 같이 나오게
    const pool = lv < 3 ? ctx.SHAPES.slice(0, 7) : ctx.SHAPES;
    const pick = U.sample(pool, n);
    // 같은 모양이 색만 달리 두 개 있으면(🔴·🟣, 🟦·🟩) 검은 실루엣으로는 구별이 안 됨 → 이 판은 구멍에 본래 색을 연하게
    const fam = (em) => ctx.FAMILY[em] || em;
    const famCount = {};
    pick.forEach(([em]) => (famCount[fam(em)] = (famCount[fam(em)] || 0) + 1));
    const tint = Object.values(famCount).some((c) => c > 1);
    // 빈 구멍 1개(맞는 조각 없음) — 마지막 조각이 저절로 맞는 '소거'를 막음. 실루엣이 같은 계열은 빼고
    const decoyPool = pool.filter(([em]) => !pick.some(([e]) => e === em) && (tint || !famCount[fam(em)]));
    const decoy = decoyPool.length ? U.pick(decoyPool) : null;
    // 안내: 첫 판은 자세히, 그다음은 짧은 말을 돌아가며 (늘 같은 한 문장이면 금방 질림)
    const lines = ["모양 조각을 끌어서 같은 모양 구멍에 쏙 넣어 봐요!", "모양을 끌어서 같은 구멍에 넣어요!", "모양을 찾아요!"];
    let line = ctx.round === 0 ? lines[0] : U.pick(lines.filter((l) => l !== ctx.lastLine));
    ctx.lastLine = line;
    if (tint) line = "모양도 색도 잘 봐요! " + line;
    ctx.say(line);
    ctx.box.innerHTML = "";
    ctx.tray.innerHTML = "";
    ctx.tb.pose("wait");
    const holes = U.shuffle(decoy ? [...pick, decoy] : [...pick]).map(([em]) => {
      const h = U.el("div", "srtHole");
      h.dataset.k = em;
      let r = 0;
      // 방향 바꾼 구멍 (2·3단계, 판마다 0~2개)
      if (lv >= 2 && "🔺⭐❤️🌙".includes(em) && Math.random() < 0.6) {
        r = U.pick([-1, 1]) * (20 + U.rand(16));
        h.dataset.rot = r + "deg";
      }
      h.innerHTML = ctx.hole(em, r, tint);
      ctx.box.appendChild(h);
      return h;
    });
    let left = n,
      talk = null,
      nameEnd = 0, // 조각 이름 말이 끝날 즈음
      lastName = "",
      pickAt = 0; // 막 집으며 이름을 말했으면 넣을 때 또 말해 자르지 않게
    const pieces = U.shuffle([...pick]).map(([em, name], i) => {
      const p = U.el("div", "srtPiece item", ctx.shape(em));
      p.style.setProperty("--i", i);
      p.dataset.k = em;
      ctx.tray.appendChild(p);
      const d = KP.drag(p, {
        targets: () => holes.filter((h) => !h.classList.contains("filled")),
        accept: (t) => t.dataset.k === em,
        onPick: () => {
          // 앞 조각 이름("네모!")이 아직 들리는 중에 다음 조각을 집으면 끝이 잘렸음 → 이름끼리는 앞 이름 뒤에 이어 말함(안내·틀림 말은 바로 끊고 이름부터)
          // nameEnd: 이름 말이 끝날 즈음(어림). 같은 조각을 콕콕 다시 집으면 또 말하지 않고, 밀린 이름은 하나까지만(연타해도 말이 쌓이지 않게)
          const now = performance.now(),
            after = now < nameEnd + 500;
          pickAt = now;
          if (after && (lastName === name || nameEnd - now > 1500)) return;
          lastName = name;
          nameEnd = Math.max(now, nameEnd) + 1300;
          talk = KP.voice.say(name + "!", after ? { queue: true } : {});
        },
        onReject: (t) => {
          nameEnd = 0;
          ctx.miss(t, "이 모양이 아니에요. 다른 구멍을 찾아봐요!");
          p._miss = (p._miss || 0) + 1;
          if (p._miss >= 2) holes.find((h) => h.dataset.k === em).classList.add("here");
        },
        onDrop: (t) => {
          if (!t) return;
          d.lock();
          p.style.transform = t.dataset.rot ? "rotate(" + t.dataset.rot + ")" : "";
          t.appendChild(p);
          t.classList.add("filled");
          A.sfx("snap");
          // 하나 끼울 때마다 도-레-미 계단 소리
          A.note(A.SCALE[Math.min(A.SCALE.length - 1, n - left)], { inst: "marimba", dur: 0.3, vol: 0.24 });
          A.noise({ dur: 0.09, vol: 0.12, lp: 420 }); // 나무 홈에 '쏙'
          ctx.tb.hop();
          if (performance.now() - pickAt > 1800) {
            nameEnd = performance.now() + 1300;
            lastName = name;
            talk = KP.voice.say(name + "!");
          }
          left--;
          if (left === 0) {
            done();
          } else hint();
        },
      });
      return p;
    });
    // 두 번째 힌트부터는 손가락이 맞는 구멍까지 움직여 보여 줌(KP.drag 공용 기능)
    const hint = () => {
      const p = pieces.find((x) => !x.parentElement.classList.contains("srtHole"));
      ctx.hint(() => p, "모양을 끌어서 같은 구멍에 넣어요!");
    };
    hint();
    const done = async () => {
      const ses = ctx._session;
      ctx.hint(null);
      const long = ctx.tb.long(ctx.round + 1);
      await Promise.all([Promise.race([talk, ctx.wait(2500)]), this.cheer(ctx, holes, long)]);
      if (!ctx._active || ses !== ctx._session) return;
      ctx.score.add();
      ctx.round++;
      const big = ctx.round % 4 === 0;
      const ok = await ctx.win({ big, msg: big ? "{부름} 모양 박사!" : U.pick(["다 끼웠다!", "딱 맞아요!", "잘했어요!"]) });
      if (ok) this.next(ctx);
    };
  },  /** 다 끼운 뒤: 조각들이 도레미로 폴짝. 긴 판은 이어서 다 같이 한 바퀴 돌고 코끼리도 만세 (누르면 건너뜀) */
  cheer(ctx, holes, long) {
    const U = KP.u,
      A = KP.audio,
      Sc = ctx.tb.scene();
    const ps = holes.map((h) => h.querySelector(".srtPiece")).filter(Boolean);
    ps.forEach((p, k) =>
      Sc.at(180 + k * 80, () => {
        U.replay(p, "hop");
        A.note(A.SCALE[Math.min(k * 2, A.SCALE.length - 1)], { inst: "marimba", dur: 0.25, vol: 0.2 });
      })
    );
    const t0 = 180 + ps.length * 80;
    Sc.at(200, () => (ctx.tb.pose(long ? "open" : "yum"), ctx.tb.hop()));
    if (!long) return Sc.wait(Math.max(600, t0 + 250));
    Sc.at(t0 + 420, () => {
      ps.forEach((p) => (p.classList.remove("hop"), U.replay(p, "spin")));
      ctx.tb.pose("wow");
      A.sfx("boing");
    });
    Sc.at(t0 + 1250, () => {
      ctx.tb.pose("yum");
      ctx.tb.hop();
      A.sfx("snap");
    });
    return Sc.wait(t0 + 1600);
  },
});

;

/* ==== js/games/bigkid/spatial.js ==== */
/* 위·아래·안·밖 — "고양이를 상자 위에 올려 줘!" 공간 말 듣고 끌어다 놓기
   1단계: 위 · 안 (상자) — 한 판에 친구 2명
   2단계: + 아래 · 옆 (상자 · 책상 · 침대) — 친구 2~3명
   3단계: + 앞 · 뒤 (멀리 = 화면 위쪽, 가까이 = 화면 아래쪽) — 친구 3명
   놓은 친구는 장면에 그대로 남아 판 끝에는 '고양이는 위, 강아지는 안' 장면이 완성된다.
   말은 자연 음성 조각으로: "고양이를"+"상자"+"위에 올려 줘!", 맞으면 "고양이가 상자 위!", 틀리면 "거기는 상자 안!"
   손가락이 아니라 '보이는 친구 그림의 가운데'로 판정하고, 경계(상자 윗변 등)에서는 부탁한 자리로 봐 줌
   두 번 틀리면 맞는 자리에 친구가 흐리게 보임(보고 배우기)
   놓인 자리를 넉넉하게 판정하고, 틀리면 "거기는 옆이에요" 하고 알려 준다.
   화면(2026-12-25): 점토 마당·방(놀이판 전체) 위에 상자·책상·침대. 소품은 뒷그림(back) → 친구 → 앞그림(front) 두 장이라 '안·아래'가 앞면에 가려 보임.
   상자는 앞이 트이고 뚜껑이 있는 장난감 상자(위 = 뚜껑 위, 안 = 앞턱 뒤), 앞·뒤 판은 막힌 상자. 그림 assets/spatial (tools/out/newgames4/b2-shapes/bake-spatial.py, 1cqw = 12px).
   놓이는 순간이 말마다 다름: 위 = 쿵 눌림, 안 = 쏙 숨었다 까꿍, 아래 = 엉금엉금, 옆 = 폴짝, 앞 = 다가옴, 뒤 = 숨었다 빼꼼 */
"use strict";
KP.game({
  id: "spatial",
  icon: "📦",
  name: "위·아래·안·밖",
  cat: "bigkid",
  levels: 3,
  hardMiss: 3, // 한 판에 여러 번 답하므로 3번 틀려야 "힘든 판"
  score: "⭐",
  art: "clay",
  setup(ctx) {
    const U = KP.u;
    KP.css("spatial", `
      .spWrap{flex:1;min-height:0;position:relative;display:flex;flex-direction:column}
      .spBg{position:absolute;inset:0;background-size:cover;background-position:50% 100%}
      .spBox0{flex:1;min-height:0;container-type:size;display:flex;align-items:center;justify-content:center}
      .spScene{width:min(100cqw,133cqh);aspect-ratio:4/3;container-type:size;position:relative}
      @media (orientation:portrait){.spBox0{padding-top:7vh}.spScene{width:min(100cqw,100cqh);aspect-ratio:1}}
      .spProp{position:absolute;left:50%;bottom:19cqh;transform:translateX(-50%);z-index:2}
      .spProp>img{position:absolute;pointer-events:none;max-width:none}
      .spProp>.bk{z-index:1}.spProp>.ft{z-index:3}
      .spShadow{position:absolute;left:-3%;right:-9%;bottom:-2.6cqw;height:7cqw;border-radius:50%;background:radial-gradient(closest-side,rgba(60,35,15,.5),rgba(60,35,15,.28) 60%,rgba(60,35,15,0));z-index:0}
      .spCrate{width:38cqw;height:26cqw}.spCrate>img{left:-3cqw;top:-5cqw;width:44cqw}
      .spTable{width:54cqw;height:28cqw}.spTable>img{left:-4cqw;top:-5cqw;width:62cqw}
      .spBed{width:56cqw;height:24cqw}.spBed>img{left:-5cqw;top:-12cqw;width:66cqw}
      .spProp.sag>.ft{animation:spSag .4s .16s ease-out}
      @keyframes spSag{35%{transform:translateY(2%) scale(1.02,.96)}70%{transform:scale(.99,1.02)}}
      .spProp.wob>.ft,.spProp.wob>.bk{animation:spWob .5s .18s}
      @keyframes spWob{20%{transform:rotate(-2.2deg)}45%{transform:rotate(2deg)}70%{transform:rotate(-1.2deg)}}
      .spProp.leap{animation:spLeap .62s ease-out}
      @keyframes spLeap{0%{transform:translateX(-50%)}16%{transform:translateX(-50%) scale(1.05,.88)}50%{transform:translateX(-50%) translateY(-7cqw) rotate(2deg)}78%{transform:translateX(-50%) scale(1.05,.9)}100%{transform:translateX(-50%)}}
      /* 친구 */
      .spA{display:block;position:relative;width:1em;height:1em}
      .spA img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:50% 100%}
      .spA img+img{opacity:0}.spA.joy img:not(:only-child){opacity:0}.spA.joy img+img:not(:only-child){opacity:1}
      .spChar,.spPut{line-height:1}
      .spChar::before,.spPut::before{content:"";position:absolute;left:6%;right:-6%;bottom:-6%;height:20%;background:radial-gradient(closest-side,rgba(60,35,15,.45),rgba(60,35,15,.22) 60%,rgba(60,35,15,0))}
      .spChar{font-size:clamp(96px,15vh,150px)}
      .spChar.dragging{filter:none}.spChar.dragging::before{transform:translate(8%,40%) scale(.8);opacity:.6}
      .spChar .spA{transform-origin:50% 100%;animation:spBr 3.4s ease-in-out infinite}
      .spChar.dragging .spA{animation:spGrab .16s}
      @keyframes spGrab{45%{transform:scale(1.12,.86)}}
      @keyframes spBr{50%{transform:scale(1.012,1.025)}}
      .spTray{position:relative;flex:0 0 auto;display:flex;justify-content:center;align-items:center;min-height:clamp(120px,19vh,180px)}
      .spPut{position:absolute;font-size:20cqw;pointer-events:none;transform:translateX(var(--tx));--tx:-50%}
      .spPut .spA{transform-origin:50% 100%;animation:var(--in,spHop) .55s ease-out,spBr 3.4s .6s ease-in-out infinite}
      .spPut.r-위{left:50%;bottom:calc(100% + 1.2cqw);z-index:5;--in:spDrop}
      .spBed .spPut.r-위{left:56%;bottom:calc(100% - .4cqw)}
      .spPut.r-안{left:50%;bottom:1.8cqw;font-size:18cqw;z-index:2;--in:spInto}
      .spPut.r-아래{left:50%;bottom:-.2cqw;z-index:2;--in:spCrawl}
      .spBed .spPut.r-아래{font-size:15cqw}
      .spPut.r-옆L{right:calc(100% + 1.6cqw);bottom:-1cqw;--tx:0%}
      .spPut.r-옆R{left:calc(100% + 1.6cqw);bottom:-1cqw;--tx:0%}
      .spBed .spPut.r-옆L{right:calc(100% + 2.8cqw);font-size:18cqw}.spBed .spPut.r-옆R{left:calc(100% + 2.8cqw);font-size:18cqw}
      .spPut.r-앞{left:46%;bottom:-10cqw;z-index:6;font-size:21cqw;--in:spNear}
      .spPut.r-뒤{left:62%;bottom:20.6cqw;z-index:0;--in:spPeek}
      .spPut.r-뒤::before,.spPut.ghost::before{display:none}
      @keyframes spDrop{0%{transform:translateY(-34%)}38%{transform:scale(1.2,.72)}62%{transform:translateY(-10%) scale(.94,1.1)}82%{transform:scale(1.06,.93)}}
      @keyframes spInto{0%{transform:translateY(-16%) scale(.92,1.08)}40%{transform:translateY(62%) scale(1.1,.8)}58%{transform:translateY(62%)}82%{transform:translateY(-5%) scale(.95,1.07)}}
      @keyframes spCrawl{0%{transform:translateX(24%) scale(1.12,.7)}30%{transform:translateX(16%) scale(1.02,.78)}55%{transform:translateX(8%) scale(1.12,.7)}80%{transform:scale(.97,1.05)}}
      @keyframes spHop{0%{transform:translateY(-14%)}35%{transform:scale(1.14,.82)}62%{transform:translateY(-12%) scale(.95,1.08)}85%{transform:scale(1.05,.94)}}
      @keyframes spNear{0%{transform:scale(.8)}50%{transform:scale(1.12)}80%{transform:scale(.97,1.03)}}
      @keyframes spPeek{0%{transform:translateY(50%)}45%{transform:translateY(50%)}78%{transform:translateY(-7%) rotate(5deg)}}
      .spPut.again .spA{animation:spHop .5s ease-out}
      .spPut.ghost{opacity:.45;animation:spGhost 1.2s ease-in-out infinite}.spPut.ghost .spA{animation:none}
      @keyframes spGhost{50%{opacity:.8}}
      .spGlow{position:absolute;inset:-14cqw -16cqw -8cqw;border-radius:50%;background:radial-gradient(closest-side,rgba(255,232,130,.95),rgba(255,220,100,.55) 55%,rgba(255,220,100,0));animation:spGlow 1s ease-in-out 2;pointer-events:none;z-index:-1;opacity:0}
      @keyframes spGlow{50%{opacity:1}}
      /* 세로 화면(폰): 상자와 친구를 1.2배로 — 양옆 '옆' 자리까지 장면 너비 93% 안. 책상·침대는 이미 너비를 다 씀 */
      @media (orientation:portrait){.spCrate{width:45.6cqw;height:31.2cqw}.spCrate>img{left:-3.6cqw;top:-6cqw;width:52.8cqw}
        .spCrate .spPut{font-size:22cqw}.spCrate .spPut.r-안{font-size:21cqw;bottom:2.2cqw}.spCrate .spPut.r-뒤{bottom:24.7cqw}}
      /* 거북이 그림은 아래에 빈 곳이 있어 떠 보임 → 그만큼 내림 */
      .spA img[data-clay="turtle"]{transform:translateY(15%)}
      /* 가로 화면: 장면 | 친구 를 옆으로 — 위아래로 쌓으면 장면이 작아짐 */
      @media (orientation:landscape){.spWrap{flex-direction:row;padding-left:2vw}.spTray{min-height:0;width:clamp(130px,20vw,270px);align-items:flex-end;padding-bottom:13vh}.spChar{font-size:clamp(90px,23vh,176px)}}
      @media (prefers-reduced-motion:reduce){.spChar .spA{animation:none}.spPut .spA{animation:var(--in,spHop) .55s ease-out}}
    `);
    // (판다는 "판다를" 자연 음성이 없어서 오리로. 개구리는 점토 그림이 얼굴뿐이라 몸이 있는 거북이로 — "거북이를·거북이가" 자연 음성 있음, 2026-12-25)
    ctx.CHARS = [["🐱", "고양이"], ["🐶", "강아지"], ["🐰", "토끼"], ["🐥", "병아리"], ["🦆", "오리"], ["🧸", "곰 인형"], ["⚽", "공"], ["🐢", "거북이"]];
    // 앉은 인형 그림이 있는 친구는 그것으로(웃는 얼굴 포함), 나머지는 공용 점토 소품
    const DOLL = { "🐱": "cat", "🐶": "dog", "🐰": "rabbit" };
    ctx.spr = (em) => '<span class="spA">' + (DOLL[em] ? '<img alt="" draggable="false" src="assets/blocks/f-' + DOLL[em] + '.webp"><img alt="" draggable="false" src="assets/blocks/f-' + DOLL[em] + '-wow.webp">' : KP.E(em)) + "</span>";
    // 그림을 미리 풀어 둠 (놓는 순간·다음 판에서 깜빡이지 않게)
    ctx.pre = (src) => {
      const im = new Image();
      im.src = src;
      return im.decode ? im.decode().catch(() => {}) : null;
    };
    ctx.spKeep = Object.values(DOLL).flatMap((n) => ["", "-wow"].map((k) => ctx.pre("assets/blocks/f-" + n + k + ".webp")));
    // 관계 → 말
    ctx.REL = {
      위: { ask: (x, p) => U.josa(x, "을/를") + " " + p + " 위에 올려 줘!", got: "위" },
      안: { ask: (x, p) => U.josa(x, "을/를") + " " + p + " 안에 쏙 넣어 줘!", got: "안" },
      아래: { ask: (x, p) => U.josa(x, "을/를") + " " + p + " 아래에 놓아 줘!", got: "아래" },
      옆: { ask: (x, p) => U.josa(x, "을/를") + " " + p + " 옆에 놓아 줘!", got: "옆" },
      앞: { ask: (x, p) => U.josa(x, "을/를") + " " + p + " 앞에 놓아 줘!", got: "앞" },
      뒤: { ask: (x, p) => U.josa(x, "을/를") + " " + p + " 뒤에 숨겨 줘!", got: "뒤" },
    };
    ctx.wrap = U.el("div", "spWrap");
    ctx.box0 = U.el("div", "spBox0");
    ctx.scene = U.el("div", "spScene");
    ctx.box0.appendChild(ctx.scene);
    ctx.tray = U.el("div", "spTray");
    ctx.bg = U.el("div", "spBg");
    ctx.wrap.append(ctx.bg, ctx.box0, ctx.tray);
    ctx.body.appendChild(ctx.wrap);
    ctx.round = 0;
    ctx.token = 0;
    // 빈 곳을 콕 눌러도 반응: 상자(탁자·침대)가 흔들, 기다리는 친구가 폴짝 (끌 것을 알려 줌)
    // 폴짝·집는 순간 멈춤·연타 막기는 공용 KP.poke(js/games/_shared/poke.js)
    KP.poke(ctx, ctx.wrap, {
      skip: ".spChar",
      grab: ".spChar",
      bump: (e) => {
        const prop = ctx.wrap.querySelector(".spProp");
        if (prop && e.target.closest(".spScene")) U.replay(prop, "wob");
      },
      hop: () => [ctx.tray.querySelector(".spChar")],
      ok: (ch) => ch.style.visibility !== "hidden",
    });
  },
  start(ctx) {
    ctx.round = 0;
    ctx.lastKind = null;
    this.next(ctx);
  },
  next(ctx) {
    const U = KP.u,
      A = KP.audio;
    const nat = (t) => !!(KP.voice._natUrls && KP.voice._natUrls(t));
    const lv = ctx.level;
    const tok = ++ctx.token;
    // 소품마다 할 수 있는 자리: 상자(위·안·옆) / 책상·침대(위·아래·옆) / 상자 앞뒤(앞·뒤·옆)
    // 1단계도 '옆'을 넣어 상자 위·안·옆 3가지 (예전엔 위·안 둘뿐이라 첫 친구는 찍어도 반)
    const levelRels = lv === 1 ? ["위", "안", "옆"] : lv === 2 ? ["위", "안", "아래", "옆"] : ["위", "안", "아래", "옆", "앞", "뒤"];
    const KINDS = { crate: ["위", "안", "옆"], table: ["위", "아래", "옆"], bed: ["위", "아래", "옆"], crateFB: ["앞", "뒤", "옆"] };
    let kinds = Object.keys(KINDS).filter((k) => KINDS[k].filter((r) => levelRels.includes(r)).length >= (lv === 1 ? 3 : 2)); // 1단계는 상자만(위·안·옆 3가지가 다 되는 소품)
    // 같은 소품이 연달아 나오지 않게, 3단계는 앞·뒤(새로 배우는 말)가 자주 나오게
    if (kinds.length > 1) kinds = kinds.filter((k) => k !== ctx.lastKind);
    if (lv === 3 && ctx.lastKind !== "crateFB" && Math.random() < 0.45) kinds = ["crateFB"];
    const kind = U.pick(kinds);
    ctx.lastKind = kind;
    const supports = KINDS[kind].filter((r) => levelRels.includes(r));
    // 한 판 = 친구 2~3명을 차례로 놓기 (끌기 1번이면 축하가 놀이보다 길어서)
    const nTask = Math.min(supports.length, lv === 1 ? 2 : lv === 2 ? U.pick([2, 3]) : 3);
    const tasks = U.sample(supports, nTask);
    const chars = U.sample(ctx.CHARS, nTask);
    const pName = kind === "table" ? "책상" : kind === "bed" ? "침대" : "상자";
    const flat = kind === "table" || kind === "bed";

    // 장면 (상자는 마당 세 곳을 돌아가며, 책상은 놀이방, 침대는 침실)
    const sc = ctx.scene;
    sc.innerHTML = "";
    sc.className = "spScene item";
    const D = "assets/spatial/";
    ctx.yard = ((ctx.yard == null ? U.rand(3) : ctx.yard) + 1) % 3;
    const bg = kind === "table" ? D + "room.webp" : kind === "bed" ? D + "bedroom.webp" : ["assets/zoo-bg/bg-E-camp.jpg", "assets/fruit/bg.webp", "assets/roulette/bg-l.webp"][ctx.yard];
    ctx.bg.style.backgroundImage = "url(" + bg + ")";
    const pics = (b, f) => '<div class="spShadow"></div><img class="bk" alt="" draggable="false" src="' + D + b + '.webp"><img class="ft" alt="" draggable="false" src="' + D + f + '.webp">';
    let prop;
    if (kind === "table") prop = U.el("div", "spProp spTable", pics("table-back", "table-front"));
    else if (kind === "bed") prop = U.el("div", "spProp spBed", pics("bed-back", "bed-" + U.pick(["blue", "pink"])));
    else {
      const c = U.pick(["wood", "blue", "pink"]);
      prop = U.el("div", "spProp spCrate", pics("crate-" + c + "-back", "crate-" + c + (kind === "crateFB" ? "-closed" : "-front")));
    }
    sc.appendChild(prop);

    /* 놓은 자리 판정 (화면 좌표) — 소품 모양 기준, 넉넉하게 */
    const classify = (x, y, want) => {
      const P = prop.getBoundingClientRect();
      const S = sc.getBoundingClientRect();
      const c = S.width * 0.2; // 캐릭터 크기
      const inX = x >= P.left - c * 0.35 && x <= P.right + c * 0.35;
      const side = x < P.left - c * 0.1 ? "옆L" : x > P.right + c * 0.1 ? "옆R" : null;
      const res = [];
      if (y < P.top - c * 1.6) return { rel: null, side };
      if (flat) {
        if (inX && y < P.top + P.height * 0.2) res.push("위");
        if (x > P.left && x < P.right && y >= P.top + P.height * 0.2) res.push("아래");
      } else if (kind === "crateFB") {
        if (inX && y <= P.bottom - P.height * 0.08) res.push("뒤");
        if (inX && y > P.bottom - P.height * 0.08) res.push("앞");
      } else {
        if (inX && y < P.top - P.height * 0.1) res.push("위");
        if (x > P.left - c * 0.15 && x < P.right + c * 0.15 && y >= P.top - P.height * 0.1 && y < P.bottom + c * 0.3) res.push("안");
      }
      if (side && y > P.top - c * 0.6 && y < P.bottom + c * 0.8) res.push("옆");
      // 경계에 걸친 것은 부탁한 자리로 봐 줌: 위↔안·아래, 앞↔뒤 는 소품 높이의 1/4 안쪽
      const near = P.height * 0.25;
      const edge = kind === "crateFB" ? P.bottom - P.height * 0.08 : P.top + P.height * (flat ? 0.2 : -0.1);
      // 상자 "위"와 "뒤"는 아래쪽으로는 안 봐 줌 — 상자 안·앞에 제대로 놓은 것이 맞음이 됐었음
      const down = (want === "위" && !flat) || want === "뒤" ? 0 : near;
      if (inX && y > edge - near && y < edge + down && supports.includes(want) && want !== "옆") return { rel: want, side };
      // 옆: 그림이 소품 밖으로 반 넘게 나와 있으면
      if (want === "옆" && y > P.top - c * 0.6 && y < P.bottom + c * 0.8 && (x < P.left + c * 0.05 || x > P.right - c * 0.05)) return { rel: "옆", side: x < P.left + P.width / 2 ? "옆L" : "옆R" };
      return { rel: res[0] || null, side };
    };

    // 친구 한 명씩: 쟁반에 나와서 → 말 듣고 → 끌어다 놓기
    const step = (k) => {
      if (tok !== ctx.token) return;
      const rel = tasks[k];
      const [cem, cname] = chars[k];
      ctx.tray.innerHTML = "";
      const ch = U.el("div", "spChar item", ctx.spr(cem));
      ctx.tray.appendChild(ch);
      const ask = ctx.REL[rel].ask(cname, pName);
      ctx.spCur = { rel, kind, k, n: tasks.length }; // 점검용(지금 할 일)
      ctx.say(ask);
      let last = null,
        missN = 0;
      // 집은 손가락에서 그림 가운데까지의 거리
      const off = { x: 0, y: 0 };
      ch.addEventListener(
        "pointerdown",
        (e) => {
          const r = ch.getBoundingClientRect();
          off.x = r.left + r.width / 2 - e.clientX;
          off.y = r.top + r.height / 2 - e.clientY;
        },
        true
      );
      const d = KP.drag(ch, {
        targets: () => [sc],
        pad: 0,
        snap: false,
        // 손가락이 아니라 보이는 그림의 가운데
        onMove: (x, y) => (last = { x: x + off.x, y: y + off.y }),
        onDrop: (t) => {
          if (tok !== ctx.token) return;
          if (!t) {
            KP.voice.say(ask);
            return;
          }
          const r = last ? classify(last.x, last.y, rel) : { rel: null };
          if (r.rel === rel) {
            d.lock();
            put(k, ch, rel === "옆" ? r.side || "옆R" : rel);
          } else {
            d.home();
            if (r.rel && ++missN === 2) {
              const gh = U.el("div", "spPut ghost r-" + (rel === "옆" ? "옆R" : rel), ctx.spr(cem));
              prop.appendChild(gh);
            }
            // "거기는 상자 안이에요!" 에 자연 음성이 없으면 "거기는 상자 안!" (조각마다 자연 음성) + 다시 질문
            if (r.rel && supports.includes(r.rel)) {
              // 오답 말은 짧게 "거기는 상자 안!" 한 마디 → 1.6초 뒤 물음을 다시 (조각 5~7개를 한 번에 이어 붙이면 끊겨 들림)
              const full = "거기는 " + pName + " " + U.josa(r.rel, "이에요/예요") + "!";
              ctx.miss(ch, nat(full) ? full : "거기는 " + pName + " " + r.rel + "!");
              const k0 = ctx.spCur;
              ctx.after(1600, () => tok === ctx.token && ctx.spCur === k0 && ch.isConnected && ch.style.visibility !== "hidden" && KP.voice.say(ask, { queue: true }));
            } else if (!r.rel) ctx.miss(ch, ask, { soft: true }); // 하늘·풀밭 같은 빈 곳: 자리를 잘못 고른 게 아니라 단계·열쇠 별엔 안 셈
            else ctx.miss(ch, ask);
          }
        },
      });
      // 두 번째 힌트부터는 맞는 자리까지 손가락이 움직임(보여 준 판은 열쇠 별 없음)
      ctx.hint(() => ch, ask, {
        dest: () => {
          ctx._hinted = true;
          const f = prop.getBoundingClientRect();
          const cx = f.left + f.width / 2,
            q = (v) => f.top + f.height * v;
          return { 위: { x: cx, y: q(-0.3) }, 안: { x: cx, y: q(0.55) }, 아래: { x: cx, y: q(0.65) }, 옆: { x: f.right + f.width * 0.25, y: q(0.5) }, 앞: { x: cx, y: q(1.15) }, 뒤: { x: cx, y: q(-0.05) } }[rel];
        },
      });
    };

    const put = async (k, ch, where) => {
      ctx.hint(null);
      const rel = tasks[k];
      const [cem, cname] = chars[k];
      ch.style.transition = "";
      ch.style.transform = "";
      ch.style.visibility = "hidden";
      const p = U.el("div", "spPut r-" + where, ctx.spr(cem));
      prop.appendChild(p);
      const face = p.firstChild;
      ctx.after(rel === "안" || rel === "뒤" ? 330 : 120, () => face.classList.add("joy"));
      ctx.after(1700, () => face.classList.remove("joy"));
      prop.classList.remove("sag", "wob");
      if (rel === "위") U.replay(prop, "sag");
      if (rel === "안" || rel === "뒤") {
        U.replay(prop, "wob");
        ctx.after(300, () => A.sfx("pop")); // 까꿍
      }
      prop.querySelectorAll(".spGlow,.ghost").forEach((g) => g.remove());
      prop.appendChild(U.el("div", "spGlow"));
      A.sfx(rel === "안" ? "drop" : "snap");
      A.sfx("good");
      A.note(A.SCALE[2 + k * 2], { inst: "bell", dur: 0.4, vol: 0.2 });
      const josa = U.josa(cname, "이/가");
      // 화면: "고양이가 상자 위에 있어요!" / 소리: 통째 음성이 없으면 "고양이가 상자 위!" (조각마다 자연 음성)
      const said = rel === "뒤" ? josa + " " + pName + " 뒤에 숨었어요! 까꿍!" : josa + " " + pName + " " + rel + "에 있어요!";
      const spoken = nat(said) || rel === "뒤" ? said : josa + " " + pName + " " + rel + "!";
      const talk = ctx.say(said, spoken);
      await Promise.all([ctx.wait(1900), Promise.race([talk, ctx.wait(5000)])]); // 말이 끝난 뒤 다음 친구·축하
      if (tok !== ctx.token) return;
      if (k + 1 < tasks.length) return step(k + 1);
      await this.cheer(ctx, prop);
      if (tok !== ctx.token) return;
      ctx.score.add();
      ctx.round++;
      const big = ctx.round % 4 === 0;
      const ok = await ctx.win({ big, msg: big ? "{부름} 자리 박사!" : U.pick(["딩동댕!", "맞았어요!", "정확해요!"]) });
      if (ok && tok === ctx.token) this.next(ctx);
    };
    step(0);
  },  /** 다 놓은 뒤: 친구들이 차례로 폴짝(0.55초). 첫 판과 3판에 한 번은 상자·책상까지 덩달아 껑충 (누르면 건너뜀) */
  cheer(ctx, prop) {
    const U = KP.u,
      A = KP.audio,
      long = ctx.round === 0 || (ctx.round + 1) % 3 === 0,
      ps = U.$$(".spPut", prop),
      ts = [];
    ps.forEach((p, k) =>
      ts.push(
        ctx.after(k * 90, () => {
          p.firstChild.classList.add("joy");
          U.replay(p, "again");
          A.note(A.SCALE[Math.min(k * 2 + 1, A.SCALE.length - 1)], { inst: "marimba", dur: 0.25, vol: 0.2 });
        })
      )
    );
    if (!long) return ctx.wait(550);
    ts.push(
      ctx.after(640, () => {
        U.replay(prop, "leap");
        A.sfx("boing");
      }),
      ctx.after(1160, () => A.sfx("drop"))
    );
    return new Promise((res) => {
      const end = () => {
        ctx.wrap.removeEventListener("pointerdown", end);
        ts.forEach(ctx.cancel);
        res();
      };
      ts.push(ctx.after(350, () => ctx.wrap.addEventListener("pointerdown", end)), ctx.after(1450, end));
    });
  },
});

;

/* ==== js/games/bigkid/trace.js ==== */
/* 선 따라 그리기 — 점선 길을 손가락으로 따라가요 (깃발 → 도착)
   1단계: 직선·세로선·내리막·지그재그·번개·계단·산·네모 (길이 넓음)
   2단계: 무지개·물결·동그라미·언덕·S자 곡선·하트·달팽이·별
   3단계: 숫자 1~5, 한글 ㄱ ㄴ ㄷ ㅅ, 숫자 6~9 (두 획짜리는 획 순서대로) — 지난번에 멈춘 곳부터 이어서(trace:pos)
   - 길에서 너무 벗어나면 선이 그려지지 않고, 이어 갈 곳이 반짝 (벌칙 없음)
   - 숫자·글자와 한 바퀴 도는 모양(동그라미·하트·별 등)은 시작할 때 주황 화살표가 처음 갈 쪽으로 미끄러져 방향을 알려 줌(그리기 시작하면 사라짐)
   - 끝까지 따라가면 그림이 살아나 길을 따라 달려요 */
"use strict";
KP.game({
  id: "trace",
  icon: "〰️",
  name: "선 따라 그리기",
  cat: "bigkid",
  levels: 3,
  score: "⭐",
  setup(ctx) {
    const U = KP.u,
      A = KP.audio;
    // 점토 책상: 종이(길·선은 그대로)를 책상에 올려놓고 옆 띠에서 친구가 지켜봄
    ctx.desk = KP.clayDesk(ctx, { who: "rabbit", strip: true });
    KP.css("trace", `
      .trBoard{background:radial-gradient(circle at 50% 40%,rgba(255,255,255,.92),rgba(255,255,255,0) 72%),radial-gradient(#e6d6b8 1.6px,transparent 2.2px) 0 0/26px 26px,#fbf2df}
      .board .trSpot{position:absolute;width:70px;height:70px;margin:-35px 0 0 -35px;border-radius:50%;pointer-events:none;left:0;top:0}
      .trSvg{position:absolute;width:0;height:0;overflow:hidden;visibility:hidden}
    `);
    const board = U.el("div", "board trBoard");
    const cv = U.el("canvas");
    const spot = U.el("div", "trSpot");
    board.append(cv, spot);
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "trSvg");
    ctx.body.append(board, svg);
    let cx = cv.getContext("2d"); // 그리는 동안 잠깐 바탕 그림판으로 바꿔 씀 (draw 참고)
    const bg = document.createElement("canvas"),
      bcx = bg.getContext("2d");
    let bgSig = "";

    // rider: 완성 후 길을 달리는 친구, face: 그림이 보는 방향(왼쪽이면 오른쪽으로 갈 때 뒤집음)
    ctx.SHAPES = [
      [
        { name: "곧은 길", box: [100, 30], d: ["M6 15 L94 15"], rider: "🚗", face: "left", rot: { rider: "🚀", face: "rocket" } },
        { name: "로켓 길", box: [30, 100], d: ["M15 94 L15 6"], rider: "🚀", face: "rocket" },
        { name: "미끄럼틀", box: [100, 70], d: ["M8 8 L92 62"], rider: "🐧", face: null },
        { name: "지그재그 길", box: [100, 50], d: ["M5 42 L27 8 L50 42 L73 8 L95 42"], rider: "🐰", face: null, hop: true, rot: {} },
        { name: "번개 길", box: [60, 100], d: ["M42 5 L14 50 L46 50 L18 95"], rider: "⚡", face: null },
        { name: "계단 길", box: [100, 80], d: ["M6 74 L28 74 L28 52 L50 52 L50 30 L72 30 L72 8 L94 8"], rider: "🐱", face: null, hop: true },
        { name: "산 길", box: [100, 60], d: ["M6 54 L50 6 L94 54"], rider: "🚲", face: "left" },
        { name: "네모 길", box: [80, 80], d: ["M8 8 L72 8 L72 72 L8 72 L8 22"], rider: "🐞", face: null },
      ],
      [
        { name: "무지개 길", box: [100, 55], d: ["M8 50 A42 42 0 0 1 92 50"], rider: "🐞", face: null },
        { name: "물결 길", box: [100, 40], d: ["M5 20 Q 16.25 -2 27.5 20 T 50 20 T 72.5 20 T 95 20"], rider: "🐟", face: "left", rot: { rider: "🐝", face: null } },
        { name: "동그라미", box: [100, 100], d: ["M50 8 A42 42 0 1 0 50.01 8"], rider: "🐞", face: null },
        { name: "언덕 길", box: [100, 50], d: ["M5 45 Q 27.5 -15 50 45 Q 72.5 -15 95 45"], rider: "🚲", face: "left", rot: { rider: "🐞", face: null } },
        { name: "꼬불꼬불 길", box: [70, 100], d: ["M60 8 C 0 8, 0 50, 35 50 C 70 50, 70 92, 10 92"], rider: "🐝", face: null },
        { name: "하트 길", box: [100, 90], d: ["M50 26 C 50 14, 60 4, 74 10 C 98 20, 90 56, 50 84 C 10 56, 2 20, 26 10 C 40 4, 50 14, 50 24"], rider: "🐝", face: null },
        { name: "달팽이 길", box: [100, 100], d: ["M50 46 C 52 32, 72 34, 72 52 C 72 76, 30 78, 26 50 C 22 14, 86 8, 92 50 C 98 94, 18 100, 6 66"], rider: "🐌", face: "left" },
        { name: "별 길", box: [100, 96], d: ["M50 6 L61 38 L95 38 L68 58 L78 92 L50 72 L22 92 L32 58 L5 38 L39 38 L48 12"], rider: "⭐", face: null },
      ],
      [
        { name: "숫자 1", say: "숫자 일", box: [70, 100], d: ["M20 25 L40 8 L40 92"], rider: "⭐", face: null },
        { name: "숫자 2", say: "숫자 이", box: [70, 100], d: ["M12 28 C12 0, 62 0, 60 28 C58 48, 30 64, 10 92 L62 92"], rider: "⭐", face: null },
        { name: "숫자 3", say: "숫자 삼", box: [70, 100], d: ["M12 18 C25 0, 60 2, 58 26 C56 44, 36 47, 32 47 C42 47, 62 52, 60 72 C58 96, 22 98, 10 82"], rider: "⭐", face: null },
        { name: "숫자 4", say: "숫자 사", box: [70, 100], d: ["M46 8 L8 66 L64 66", "M48 40 L48 94"], rider: "⭐", face: null },
        { name: "숫자 5", say: "숫자 오", box: [70, 100], d: ["M18 10 L14 46 C30 34, 62 40, 60 66 C58 94, 22 96, 10 82", "M18 10 L58 10"], rider: "⭐", face: null },
        { name: "ㄱ", say: "기역", box: [80, 100], d: ["M12 18 L66 18 C66 50, 60 72, 44 92"], rider: "⭐", face: null },
        { name: "ㄴ", say: "니은", box: [80, 100], d: ["M16 10 L16 82 L72 82"], rider: "⭐", face: null },
        { name: "ㄷ", say: "디귿", box: [80, 100], d: ["M14 16 L68 16", "M14 16 L14 84 L70 84"], rider: "⭐", face: null },
        { name: "ㅅ", say: "시옷", box: [80, 100], d: ["M42 12 C40 50, 28 74, 8 90", "M42 46 C52 66, 62 80, 74 90"], rider: "⭐", face: null },
        // 새 모양은 맨 뒤에만 (지난번에 멈춘 곳 trace:pos 는 순번으로 저장됨)
        { name: "숫자 6", say: "숫자 육", box: [70, 100], d: ["M52 8 C24 22, 8 48, 10 68 C12 98, 60 98, 60 68 C60 44, 24 44, 13 62"], rider: "🚗", face: "left" },
        { name: "숫자 7", say: "숫자 칠", box: [70, 100], d: ["M10 12 L60 12 C46 40, 34 64, 28 92"], rider: "🚀", face: "rocket" },
        { name: "숫자 8", say: "숫자 팔", box: [70, 100], d: ["M54 22 C46 2, 14 6, 14 26 C14 46, 58 48, 58 72 C58 98, 12 98, 12 72 C12 50, 52 46, 55 28"], rider: "🐞", face: null },
        { name: "숫자 9", say: "숫자 구", box: [70, 100], d: ["M58 32 C56 4, 12 4, 12 32 C12 58, 54 56, 58 34 L54 92"], rider: "🐝", face: null },
      ],
    ];
    KP.loadE(["🚩", "🏁", "✨", "🚗", "🚀", "🐧", "🐰", "⚡", "🐞", "🐟", "🚲", "🐝", "⭐", "🐱", "🐌"]);
    const INK = ["#ff5d8f", "#2f95f5", "#ff8a1f", "#2fb466", "#8a63ee"];

    /** SVG 경로 → 단위 좌표 점 목록 (약 1.2단위 간격) */
    function sample(d) {
      const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
      p.setAttribute("d", d);
      svg.appendChild(p);
      const L = p.getTotalLength();
      const n = Math.max(8, Math.ceil(L / 1.2));
      const pts = [];
      for (let k = 0; k <= n; k++) {
        const q = p.getPointAtLength((L * k) / n);
        pts.push({ x: q.x, y: q.y });
      }
      p.remove();
      return pts;
    }

    let W = 0,
      H = 0;
    const st = (ctx.tr = { ready: false });
    function fit() {
      const d = Math.min(devicePixelRatio || 1, 2);
      W = board.clientWidth;
      H = board.clientHeight;
      if (!W || !H) return;
      cv.width = W * d;
      cv.height = H * d;
      cx.setTransform(d, 0, 0, d, 0, 0);
      if (st.ready) layout();
    }
    ctx.trFit = fit;
    addEventListener("resize", () => ctx._active && fit());
    function layout() {
      const [bw, bh] = st.shape.box;
      const m = Math.max(44, Math.min(W, H) * 0.09);
      st.u = Math.min((W - 2 * m) / bw, (H - 2 * m) / bh);
      st.ox = (W - bw * st.u) / 2;
      st.oy = (H - bh * st.u) / 2;
      // 폰(짧은 쪽 500px 미만)은 2·3단계 길을 조금 넓게 — 길 폭 48px 은 손가락 굵기와 비슷했음
      const laneU = (Math.min(W, H) < 500 ? [9, 8.5, 7.5] : [9, 7.5, 6.5])[st.lv - 1];
      st.hw = Math.max(Math.min(W, H) < 500 ? 28 : 24, laneU * st.u); // 폰은 길 폭 최소 56px (48px 은 손가락 굵기와 비슷했음)
      st.tolU = (st.hw * 1.25 + 8) / st.u;
    }
    const X = (x) => st.ox + x * st.u,
      Y = (y) => st.oy + y * st.u;

    function polyline(pts, a, b) {
      cx.beginPath();
      cx.moveTo(X(pts[a].x), Y(pts[a].y));
      for (let k = a + 1; k <= b; k++) cx.lineTo(X(pts[k].x), Y(pts[k].y));
    }

    // 길·완성한 획·손가락 자국·도착 깃발은 바뀔 때만 바탕 그림판에 그려 두고, 매 장면에는 그 그림을 한 번 찍은 뒤
    // 반짝이는 곳만 새로 그림 (예전엔 가만히 있어도 매 장면 길 전체를 다시 그려 저가 태블릿이 버벅임)
    function draw(now) {
      if (!W || !st.ready) return;
      const t = now / 1000;
      if (st.done) return drawAll(now, t);
      const s = st.strokes[st.cur],
        li = st.inks[st.inks.length - 1];
      const sig = [cv.width, cv.height, W, H, st.ox, st.oy, st.u, st.hw, st.ink, st.cur, s.f, st.inks.length, li ? li.length : 0, document.fonts ? document.fonts.status : "", (KP.eImage("🏁") || {}).complete].join("|"); // 🏁 그림이 늦게 오면 다시
      if (sig !== bgSig) {
        bgSig = sig;
        if (bg.width !== cv.width || bg.height !== cv.height) {
          bg.width = cv.width;
          bg.height = cv.height;
        }
        bcx.setTransform(1, 0, 0, 1, 0, 0);
        bcx.clearRect(0, 0, bg.width, bg.height);
        bcx.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
        const real = cx;
        cx = bcx;
        try {
          drawBase();
          const a = s.pts[0],
            b = s.pts[s.pts.length - 1];
          const fs = Math.max(40, st.hw * 1.7);
          const gap = Math.hypot(a.x - b.x, a.y - b.y);
          // 시작과 끝이 거의 붙은 모양(숫자 8 등)은 반쯤 그린 뒤에 도착 깃발 — 처음부터 있으면 시작 깃발과 겹쳐 헷갈림
          if (gap >= 3 && (gap >= 14 || s.f > s.pts.length / 2)) KP.drawE(cx, "🏁", X(b.x) + fs * 0.15, Y(b.y) - fs * 0.35, fs);
        } finally {
          cx = real;
        }
      }
      cx.clearRect(0, 0, W, H);
      cx.drawImage(bg, 0, 0, W, H);
      drawFront(now, t);
    }
    function drawAll(now, t) {
      cx.clearRect(0, 0, W, H);
      drawBase();
      drawFront(now, t);
    }
    function drawBase() {
      cx.lineCap = "round";
      cx.lineJoin = "round";
      // 길 바탕
      st.strokes.forEach((s, k) => {
        const cur = k === st.cur;
        polyline(s.pts, 0, s.pts.length - 1);
        // 모랫길처럼: 아래로 살짝 내린 어두운 테두리(그림자) + 밝은 길 (길 폭 st.hw 와 판정은 그대로)
        if (k >= st.cur && !st.done) {
          cx.save();
          cx.translate(0, Math.max(3, st.hw * 0.12));
          polyline(s.pts, 0, s.pts.length - 1);
          cx.strokeStyle = cur ? "#d9c196" : "#e9dcc2";
          cx.lineWidth = st.hw * 2 + 4;
          cx.stroke();
          cx.restore();
          polyline(s.pts, 0, s.pts.length - 1);
        }
        cx.strokeStyle = k < st.cur || st.done ? "rgba(0,0,0,0)" : cur ? "#fff3d2" : "#f8eeda";
        cx.lineWidth = st.hw * 2;
        cx.stroke();
        if (k >= st.cur && !st.done) {
          cx.strokeStyle = cur ? "#c2a36c" : "#dccdb0";
          cx.lineWidth = Math.max(5, st.hw * 0.22);
          cx.setLineDash([0.1, Math.max(14, st.hw * 0.7)]);
          cx.stroke();
          cx.setLineDash([]);
        }
      });
      // 완성한 획: 깨끗한 색 길
      st.strokes.forEach((s, k) => {
        if (!(k < st.cur || st.done)) return;
        polyline(s.pts, 0, s.pts.length - 1);
        cx.strokeStyle = st.ink;
        cx.lineWidth = st.hw * 1.5;
        cx.stroke();
        cx.strokeStyle = "rgba(255,255,255,.35)";
        cx.lineWidth = st.hw * 0.45;
        cx.stroke();
      });
      // 손가락 자국
      if (!st.done) {
        cx.strokeStyle = st.ink;
        cx.lineWidth = st.hw * 1.05;
        for (const line of st.inks) {
          if (line.length < 2) {
            if (line.length === 1) {
              cx.fillStyle = st.ink;
              cx.beginPath();
              cx.arc(X(line[0].x), Y(line[0].y), st.hw * 0.52, 0, 7);
              cx.fill();
            }
            continue;
          }
          cx.beginPath();
          cx.moveTo(X(line[0].x), Y(line[0].y));
          for (let k = 1; k < line.length; k++) cx.lineTo(X(line[k].x), Y(line[k].y));
          cx.stroke();
        }
      }
    }
    /** 처음 갈 방향: 화살표 하나가 길을 따라 조금 미끄러졌다 사라지기를 되풀이 */
    function drawGuide(s, now) {
      const n = s.pts.length,
        k = (now % 1900) / 1500;
      if (k >= 1) return; // 잠깐 쉼
      const e = k * k * (3 - 2 * k);
      const i = Math.min(n - 3, Math.round(s.f + 4 + e * Math.min(30, n * 0.3)));
      const p = s.pts[i],
        q = s.pts[Math.min(n - 1, i + 2)],
        r = Math.max(15, st.hw * 0.6);
      cx.save();
      cx.globalAlpha = Math.min(1, k * 6, (1 - k) * 5);
      cx.translate(X(p.x), Y(p.y));
      cx.rotate(Math.atan2(q.y - p.y, q.x - p.x));
      cx.fillStyle = "#ff7452";
      cx.beginPath();
      cx.arc(0, 0, r, 0, 7);
      cx.fill();
      cx.strokeStyle = "#fff";
      cx.lineWidth = r * 0.26;
      cx.lineCap = cx.lineJoin = "round";
      cx.beginPath();
      cx.moveTo(-r * 0.5, 0);
      cx.lineTo(r * 0.5, 0);
      cx.moveTo(r * 0.08, -r * 0.42);
      cx.lineTo(r * 0.5, 0);
      cx.lineTo(r * 0.08, r * 0.42);
      cx.stroke();
      cx.restore();
    }
    function drawFront(now, t) {
      // 깃발 · 도착 (🏁 는 바탕에 그려 둠)
      if (!st.done) {
        const s = st.strokes[st.cur];
        const a = s.pts[0];
        const fs = Math.max(40, st.hw * 1.7);
        // 이어 갈 곳(처음엔 깃발 자리) 반짝
        const f = s.pts[Math.min(s.f, s.pts.length - 1)];
        const pulse = 0.5 + 0.5 * Math.sin(t * 5);
        const strong = st.flashUntil > now;
        cx.beginPath();
        cx.arc(X(f.x), Y(f.y), st.hw * (strong ? 1.2 + 0.35 * pulse : 0.95 + 0.15 * pulse), 0, 7);
        cx.fillStyle = "rgba(255,213,74," + (strong ? 0.22 + 0.2 * pulse : 0.12 + 0.1 * pulse) + ")";
        cx.fill();
        cx.strokeStyle = "rgba(255,170,0," + (strong ? 0.6 + 0.4 * pulse : 0.35 + 0.3 * pulse) + ")";
        cx.lineWidth = Math.max(4, st.hw * 0.22);
        cx.stroke();
        if (strong) KP.drawE(cx, "✨", X(f.x) + st.hw, Y(f.y) - st.hw, st.hw * 1.3 * (0.8 + 0.3 * pulse));
        if (s.f === 0) {
          KP.drawE(cx, "🚩", X(a.x) - fs * 0.12, Y(a.y) - fs * 0.55, fs);
          if (st.strokes.length > 1) {
            cx.fillStyle = "#ff7452";
            cx.font = Math.round(fs * 0.5) + "px Jua, sans-serif";
            cx.textAlign = "center";
            cx.textBaseline = "middle";
            cx.fillText(String(st.cur + 1), X(a.x) - fs * 0.62, Y(a.y) - fs * 0.05);
          }
        }
        // 길을 달릴 친구가 '이어 갈 곳'에서 기다리다 손가락을 따라옴 (그림만 — 판정과 상관없음)
        {
          const rs = Math.max(44, st.hw * 1.7),
            sh = st.shape,
            q2 = s.pts[Math.min(s.pts.length - 1, Math.min(s.f, s.pts.length - 1) + 3)],
            ddx = q2.x - f.x,
            ddy = q2.y - f.y;
          cx.save();
          cx.translate(X(f.x), Y(f.y) - rs * 0.28 - (pid === null ? Math.abs(Math.sin(t * 3.2)) * rs * 0.08 : 0));
          if (sh.face === "rocket") cx.rotate(Math.atan2(ddy, ddx) + Math.PI / 4);
          else if (sh.face === "left" && ddx > 0) cx.scale(-1, 1);
          KP.drawE(cx, sh.rider, 0, 0, rs);
          cx.restore();
        }
        if (st.guide && s.f < 22 && (pid === null || strong)) drawGuide(s, now);
        spot.style.left = X(f.x) + "px";
        spot.style.top = Y(f.y) + "px";
      }
      // 완성: 길을 따라 달리기
      if (st.done && st.ride) {
        const r = st.ride;
        const k = U.clamp((now - r.t0) / r.dur, 0, 1);
        const idx = Math.min(r.pts.length - 1, Math.floor(k * (r.pts.length - 1)));
        const p = r.pts[idx],
          q = r.pts[Math.min(r.pts.length - 1, idx + 2)],
          o = r.pts[Math.max(0, idx - 2)];
        const dx = q.x - o.x,
          dy = q.y - o.y;
        // 지나간 자리 반짝
        if (Math.random() < 0.5) r.sp.push({ x: p.x, y: p.y, life: 1 });
        r.sp.forEach((s) => (s.life -= 0.02));
        r.sp = r.sp.filter((s) => s.life > 0);
        r.sp.forEach((s) => {
          cx.globalAlpha = s.life;
          KP.drawE(cx, "✨", X(s.x), Y(s.y), st.hw * 0.9 * s.life + 6);
        });
        cx.globalAlpha = 1;
        const size = Math.max(56, st.hw * 2.6);
        const sh = st.shape;
        let hop = sh.hop ? Math.abs(Math.sin(k * Math.PI * 8)) * size * 0.3 : Math.sin(t * 14) * 2;
        cx.save();
        cx.translate(X(p.x), Y(p.y) - size * 0.25 - hop);
        if (sh.face === "rocket") cx.rotate(Math.atan2(dy, dx) + Math.PI / 4);
        else if (sh.face === "left") {
          if (dx > 0) cx.scale(-1, 1);
          cx.rotate(Math.atan2(dy, Math.abs(dx)) * (dx > 0 ? -1 : 1) * 0.6);
        } else if (sh.rider === "⭐") cx.rotate(t * 4);
        KP.drawE(cx, sh.rider, 0, 0, size);
        cx.restore();
      }
    }

    /* ---------- 손가락 ---------- */
    const P = (e) => {
      const r = cv.getBoundingClientRect();
      const x = ((e.clientX - r.left) * W) / r.width,
        y = ((e.clientY - r.top) * H) / r.height;
      return { x: (x - st.ox) / st.u, y: (y - st.oy) / st.u };
    };
    let pid = null,
      last = null,
      lastTalk = 0,
      inkLine = null;
    function offPath() {
      const now = performance.now();
      st.flashUntil = now + 1600;
      inkLine = null;
      if (now - lastTalk > 4500) {
        lastTalk = now;
        const s = st.strokes[st.cur];
        KP.voice.say(s.f === 0 ? "깃발에서 시작해요!" : U.pick(["반짝이는 곳에서 이어서 그려요!", "길을 따라 가 봐요!"]));
      }
    }
    /** 한 점 처리: 길 위면 true */
    function visit(q) {
      const s = st.strokes[st.cur],
        pts = s.pts,
        n = pts.length;
      const K = Math.ceil(16 / 1.2);
      const tol = st.tolU;
      let on = false;
      const lo = Math.max(0, s.f - 2 * K),
        hi = Math.min(n - 1, s.f + K);
      for (let k = lo; k <= hi; k++) {
        if (Math.hypot(pts[k].x - q.x, pts[k].y - q.y) <= tol) {
          on = true;
          if (k >= s.f) s.cov[k] = 1;
        }
      }
      const before = s.f;
      while (s.f < n && s.cov[s.f]) s.f++;
      if (s.f > before && Math.floor(s.f / 14) > Math.floor(before / 14)) A.note(A.SCALE[Math.min(A.SCALE.length - 1, Math.floor((s.f / n) * 8))], { inst: "marimba", dur: 0.15, vol: 0.12 });
      return on;
    }
    function feed(q) {
      if (!last) last = q;
      const dist = Math.hypot(q.x - last.x, q.y - last.y);
      const steps = Math.max(1, Math.ceil(dist / 1.5));
      for (let i = 1; i <= steps; i++) {
        const p = { x: last.x + ((q.x - last.x) * i) / steps, y: last.y + ((q.y - last.y) * i) / steps };
        if (visit(p)) {
          if (!inkLine) {
            inkLine = [];
            st.inks.push(inkLine);
          }
          const lp = inkLine[inkLine.length - 1];
          if (!lp || Math.hypot(lp.x - p.x, lp.y - p.y) > 0.8) inkLine.push(p);
        } else {
          offPath();
          break;
        }
        const s = st.strokes[st.cur];
        if (s.f >= s.pts.length - 2) {
          strokeDone();
          break;
        }
      }
      last = q;
    }
    cv.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      A.unlock();
      if (!st.ready || st.done || pid !== null) return;
      pid = e.pointerId;
      try {
        cv.setPointerCapture(pid);
      } catch (_) {}
      last = null;
      inkLine = null;
      A.sfx("tap");
      feed(P(e));
    });
    cv.addEventListener("pointermove", (e) => {
      if (e.pointerId !== pid || st.done) return;
      e.preventDefault();
      feed(P(e));
      const now = performance.now();
      if (now - (st.hintAt || 0) > 1000) {
        st.hintAt = now;
        setHint();
      }
    });
    const up = (e) => {
      if (e.pointerId !== pid) return;
      pid = null;
      last = null;
      inkLine = null;
    };
    cv.addEventListener("pointerup", up);
    cv.addEventListener("pointercancel", up);

    function strokeDone() {
      pid = null;
      inkLine = null;
      if (st.cur < st.strokes.length - 1) {
        st.cur++;
        st.inks = [];
        A.sfx("good");
        // "이번엔 두 번째 깃발에서 시작!" 은 자연 음성이 없어 "다음 깃발에서 시작해요!"(자연 음성)로 — 깃발은 화면에서 반짝여 알려 줌
      KP.voice.say("좋아요! 다음 깃발에서 시작해요!");
        setHint();
        return;
      }
      finish();
    }
    async function finish() {
      st.done = true;
      ctx.hint(null);
      A.sfx("sparkle");
      const sh = st.shape;
      const i3 = ctx.SHAPES[2].findIndex((x) => x.name === sh.name);
      if (st.lv === 3 && i3 >= 0) KP.store.set("trace:pos", (i3 + 1) % ctx.SHAPES[2].length); // 다 그렸으면 다음 모양부터
      KP.voice.say(sh.say ? sh.say + "! 멋지게 그렸어요!" : "끝까지 왔어요! 우와, 달려간다!");
      const pts = st.strokes.flatMap((s) => s.pts);
      st.ride = { pts, t0: performance.now() + 200, dur: 2300, sp: [] };
      ctx.score.add();
      ctx.round++;
      await ctx.wait(2700);
      if (!ctx._active) return;
      const big = ctx.round % 4 === 0;
      const ok = await ctx.win({ big, msg: big ? "{부름} 그리기 대장!" : sh.say ? sh.name + " 완성!" : "잘 따라 그렸어요!", say: !big && sh.say ? sh.say + " 완성!" : "" }); // 말은 "기역 완성!"(화면은 "ㄱ 완성!")
      if (ok) ctx.def.next(ctx);
    }
    function setHint() {
      ctx.hint(() => spot, st.strokes[st.cur].f === 0 ? "깃발에서 시작해서 점선을 따라 그려요!" : "반짝이는 곳부터 이어서 그려요!");
    }

    ctx.trBuild = (shape, lv) => {
      bgSig = ""; // 새 모양 → 바탕 그림 다시 (틀 크기·잉크 색이 같아도)
      st.ready = false;
      fit();
      // 세로로 긴 화면에서 가로로 긴 모양은 세워서(아래 → 위) 크게
      const [bw, bh] = shape.box;
      const turn = shape.rot && H > W * 1.2 && bw > bh * 1.4;
      if (turn) shape = Object.assign({}, shape, { box: [bh, bw] }, shape.rot);
      st.shape = shape;
      st.lv = lv;
      st.strokes = shape.d.map((d) => {
        let pts = sample(d);
        if (turn) pts = pts.map((p) => ({ x: p.y, y: bw - p.x }));
        return { pts, cov: new Array(pts.length).fill(0), f: 0 };
      });
      // 방향 화살표: 숫자·글자(3단계)와, 시작·끝이 가까워 어느 쪽으로 갈지 모르는 모양만
      const s0 = st.strokes[0].pts,
        z0 = s0[s0.length - 1];
      st.guide = lv === 3 || Math.hypot(s0[0].x - z0.x, s0[0].y - z0.y) < 16;
      st.cur = 0;
      st.inks = [];
      st.done = false;
      st.ride = null;
      st.flashUntil = 0;
      st.ink = U.pick(INK);
      fit();
      st.ready = true;
      layout();
      setHint();
    };
    ctx.trDraw = draw;
  },
  start(ctx) {
    // 정답 직후 바로 나갔다 오면 구석 친구가 '만세' 그림으로 남던 것 되돌리기 (만세를 푸는 타이머가 나갈 때 지워짐)
    try {
      ctx.desk && ctx.desk.crowd.reset();
    } catch (e) {}
    ctx.round = 0;
    ctx.bag = {};
    this.next(ctx);
    ctx.loop((dt, now) => ctx.trDraw(now));
  },
  next(ctx) {
    const U = KP.u;
    const lv = ctx.level;
    // 같은 단계 안에서는 모양이 골고루 나오도록 주머니에서 뽑기
    if (!ctx.bag[lv] || !ctx.bag[lv].length) {
      // 3단계는 차례(숫자 1 → … → ㅅ)대로지만, 지난번에 멈춘 곳부터 이어서 (매일 '숫자 1'부터 하지 않게)
      const S3 = ctx.SHAPES[2],
        p0 = ((+KP.store.get("trace:pos", 0) || 0) % S3.length + S3.length) % S3.length;
      ctx.bag[lv] = lv === 3 ? S3.slice(p0).concat(S3.slice(0, p0)) : U.shuffle([...ctx.SHAPES[lv - 1]]);
      // 다시 채운 주머니의 첫 모양이 바로 앞 판과 같으면 뒤로 (같은 모양 연달아 방지)
      if (ctx.bag[lv].length > 1 && ctx.bag[lv][0] === ctx.lastShape) ctx.bag[lv].push(ctx.bag[lv].shift());
    }
    const shape = ctx.bag[lv].shift();
    ctx.lastShape = shape;
    if (lv === 3) KP.store.set("trace:pos", ctx.SHAPES[2].indexOf(shape)); // 다 그리지 않고 나가도 이 모양부터 다시
    ctx.trBuild(shape, lv);
    if (shape.say) {
      // 화면은 "ㄱ 따라 그려요!", 말(말풍선 다시 듣기·힌트 포함)은 "기역을 따라 그려요!"
      ctx.say("🚩 깃발에서 시작해서 " + shape.name + U.josa(shape.say, "을/를").slice(-1) + " 따라 그려요!", "깃발에서 시작해서 " + U.josa(shape.say, "을/를") + " 따라 그려요!");
    } else {
      // "무지개 길을" 처럼 자연 음성이 없는 이름은 "무지개 길! 깃발에서 시작해서 따라 그려요!"(조각마다 자연 음성)
      const full = "깃발에서 시작해서 " + U.josa(shape.name, "을/를") + " 따라 그려요!";
      const has = (t) => !KP.voice._natUrls || !!KP.voice._natUrls(t);
      // 이름 음성도 없으면(새로 넣은 길) 이름을 빼고 말함 — 기기 목소리 섞이지 않게
      ctx.say("🚩 " + full, has(full) ? full : has(shape.name + "!") ? shape.name + "! 깃발에서 시작해서 따라 그려요!" : "깃발에서 시작해서 따라 그려요!");
    }
  },
});

;

/* ==== js/games/bigkid/train.js ==== */
/* 숫자 기차 — 기관차 뒤에 숫자 객차를 순서대로 끌어 이어 붙이기
   1단계: 1~3 차례로 잇기 (숫자 + 점 개수 함께 보임)
   2단계: 1~5 차례로 잇기 (숫자 + 점)
          1·2단계 판 셋 중 하나쯤은 앞 칸(1, 또는 1·2)이 이미 붙어 있어 그다음 숫자부터 이어요(시작 숫자 변화, 이을 칸 수는 같음)
   3단계: 1~10 기차에서 빈 칸 4개 채우기 (숫자만, 앞뒤 숫자 보고 추리)
          — 3단계에 처음 들어오면 첫 2판은 디딤판: 1~6 기차에 빈 칸 2개 (점도 보임)
   2차 보강:
     · 2단계 판 셋 중 하나(앞 칸 붙은 판과 겹치지 않게)는 '빈 칸 하나 추리': 1~5 기차에 빈 칸 1개, 카드 3장(맞는 것 1 + 헷갈리는 것 2) — 3단계 디딤
     · 3단계(디딤판 뒤) 판 종류가 돌아가며 바뀜: 보통(빈 칸 4) → 헷갈리는 카드 1장 더(끝 카드가 저절로 맞지 않게) → 거꾸로 기차(10, 9, 8 … 1)
     · 다 이은 뒤 출발 연출(약 5초)은 둘째 판부터 화면을 누르면 건너뜀
   3차 보강(2026-12-24):
     · 판마다 다른 기차(동물·과일·공룡·바다·꽃·우주) — 배경·기관차 색·승객이 바뀌고, 칸을 붙일 때마다 승객이 바로 타요
     · 놓을 곳은 손가락이 아니라 '끌고 온 칸의 가운데'에서 가장 가까운 빈 칸 (칸 옆쪽을 잡고 끌면 옆 빈 칸에 놓은 걸로 되어 틀리던 문제)
     · 한 판에 두 번 틀리면 들어갈 칸 카드가 두근두근
   점토 디오라마(2026-12-25): 들판·선로·터널 산·간이역이 한 장면. 그림은 assets/train
     (굽는 법 tools/out/newgames4/b1-train-bake.py), 승객 인형은 assets/clay/pose
     · 자리와 크기는 모두 fit() 이 계산: 칸 폭 --cw, 카드 폭 --tw, 모든 그림은 이 둘의 배수
     · 층: 배경 → 땅(선로·역) → 터널 뒤 → 기차 → 터널 앞 → 카드 → 연기.
       터널은 뒤·앞 두 장이고 기차가 그 사이를 지나가며 가려짐
     · 다 이으면: 승객 만세 → 기적 → 산이 다가오고 기차가 굴속으로 → 산이 뽕! 연기를 뱉고 마지막 칸이 까꿍
     · 좁은 화면(폰 세로)은 반씩 2줄. 떠날 때는 아랫줄이 오른쪽으로 돌아가 윗줄 뒤에 이어 붙음
     · 떠날 때 빈 풀밭에는 배웅하는 친구들(.trBye), 옆이 좁은 폰 세로 3단계는 역·역장도 이때 나타남(.late)
     · 우주 기차(밤)는 땅의 소품도 밤빛 그림(-n)으로 (굽기 tools/out/newgames4/rev-A/bake-train-night.py)
     · 승객은 한 묶음이 모두 점토(점토가 없는 그림은 묶음에서 뺌) */
"use strict";
KP.game({
  id: "train",
  icon: "🚂",
  name: "숫자 기차",
  cat: "study",
  levels: 3,
  hardMiss: 3, // 한 판에 3~5칸을 잇는 놀이 — 3번 넘게 틀린 판만 '힘든 판'으로 셈
  score: "⭐",
  art: "clay",
  setup(ctx) {
    const U = KP.u;
    KP.css("train", `
      .trWrap{flex:1;min-height:0;position:relative;overflow:hidden;--cw:90px;--tw:110px;background:#9dba4c}
      .trWrap img{display:block;width:100%;max-width:none;pointer-events:none;-webkit-user-drag:none;user-select:none}
      .trBg,.trTint,.trPan,.trTrain,.trFx{position:absolute;pointer-events:none}
      .trBg{left:0;top:0;transform-origin:0 0}
      .trTint{inset:0;background:var(--tint,none)}
      .trPan{left:0;top:0;width:100%;height:100%;transition:transform var(--panT,0s) cubic-bezier(.45,0,.4,1)}
      .trTrain,.trFx{inset:0}
      .trRail{position:absolute;left:-100%;width:300%;background:url(assets/train/rail.webp) repeat-x}
      .trTun{position:absolute;transform-origin:50% 100%}
      .trTun img,.trBg img{height:100%}
      .trProp{position:absolute}
      .trProp:before,.trPal:before,.trLoco:before,.trCar:before{content:"";position:absolute;z-index:-1;left:6%;right:2%;bottom:-3%;height:11%;border-radius:50%;background:radial-gradient(closest-side,rgba(50,32,8,.5),rgba(50,32,8,.28) 55%,transparent)}
      .trProp{z-index:0}
      .trProp .e,.trProp .e img{display:block;width:100%;height:auto}
      .trPal:before{left:24%;right:22%;bottom:4%;height:8%}
      .trLamp{position:absolute;left:0;width:100%;aspect-ratio:1;border-radius:50%;opacity:0;transition:opacity .25s}
      .trLamp.r{top:21%;background:radial-gradient(circle,rgba(255,120,90,.95),rgba(255,70,50,.35) 45%,transparent 68%)}
      .trLamp.g{top:-6%;background:radial-gradient(circle,rgba(190,255,150,.95),rgba(90,240,80,.4) 45%,transparent 68%)}
      .trWrap:not(.ready) .trLamp.r,.trWrap.ready .trLamp.g{opacity:1}
      .trPal{position:absolute;aspect-ratio:1;transform-origin:50% 92%}
      .trPal img{position:absolute;inset:0;width:100%;height:100%;opacity:0}
      .trPal img.on{opacity:1}
      .trPal.hop{animation:trHop .5s cubic-bezier(.3,.6,.4,1)}
      .trWrap.ready .trPal{animation:trHop .5s cubic-bezier(.3,.6,.4,1) 4}
      @keyframes trHop{0%,100%{transform:none}18%{transform:scale(1.08,.9)}55%{transform:translateY(-16%) scale(.96,1.05)}88%{transform:scale(1.06,.93)}}
      .trWrap:not(.ready) .late{visibility:hidden}
      .trBye{position:absolute;display:none;aspect-ratio:1;transform-origin:50% 92%}
      .trBye:before{content:"";position:absolute;left:24%;right:20%;bottom:4%;height:8%;border-radius:50%;background:radial-gradient(closest-side,rgba(50,32,8,.5),rgba(50,32,8,.28) 55%,transparent)}
      .trBye img{position:relative}
      .trWrap.ready .trBye.on{display:block;animation:trByeIn .45s backwards cubic-bezier(.2,1.4,.4,1),trHop .55s 9 cubic-bezier(.3,.6,.4,1);animation-delay:calc(var(--d)*110ms + 250ms),calc(var(--d)*130ms + 1s)}
      @keyframes trByeIn{from{transform:scale(0)}}
      .trWrap.night .trProp .e{filter:brightness(.62) saturate(.85)}

      .trTrain.enter{animation:trEnter 1.15s cubic-bezier(.2,.8,.3,1)}
      @keyframes trEnter{from{transform:translateX(105%)}}
      .trUnit{position:absolute;width:var(--cw);height:calc(var(--cw)*1.0225);z-index:1}
      .trLoco{width:var(--lw);height:calc(var(--lw)*.78);z-index:2}
      .trLocoIn{position:absolute;inset:0;transform-origin:50% 100%;animation:trBreath 3.4s ease-in-out infinite}
      .trLocoIn>img{position:absolute;inset:0;width:100%;height:100%}
      @keyframes trBreath{50%{transform:scale(1.012,.98)}}
      .trLoco.toot .trLocoIn{animation:trToot .5s cubic-bezier(.3,1.3,.5,1)}
      @keyframes trToot{25%{transform:scale(1.07,.88)}60%{transform:scale(.96,1.08)}}
      .trDrv{position:absolute;left:60%;top:16%;width:23.5%;height:30%;overflow:hidden;background:linear-gradient(#5a3b26,#7a5232)}
      .trDrv img{position:absolute;width:205%;left:-52%;top:-34%}
      .trEye{position:absolute;top:53%;width:5.6%;height:10%;border-radius:50%;background:radial-gradient(circle at 36% 28%,#fff 0 18%,#2a1a14 23%);transform:translate(var(--ex,0),var(--ey,0));transition:transform .18s}
      .trEye i{position:absolute;inset:-8%;border-radius:50%;background:var(--skin);transform:scaleY(0);transform-origin:50% 0;animation:trBlink 4.6s infinite}
      .trEye.a{left:26%}.trEye.b{left:41%}
      .trEye.b i{animation-delay:0s}
      @keyframes trBlink{0%,94%,100%{transform:scaleY(0)}96%,98%{transform:scaleY(1)}}
      .trMouth{position:absolute;left:33%;top:61%;width:6.6%;height:5.5%;border:solid #2a1a14;border-width:0 0 calc(var(--lw)*.014);border-radius:0 0 50% 50%;box-sizing:border-box}
      .trWrap.ready .trMouth{height:9%;background:#8e2f2a;border-width:calc(var(--lw)*.012);border-radius:18% 18% 60% 60%}
      .trCheek{position:absolute;top:63%;width:6%;height:6%;border-radius:50%;background:rgba(255,190,180,.55)}
      .trCheek.a{left:22%}.trCheek.b{left:45.5%}
      .trRod{position:absolute;left:25%;top:82.6%;width:52.5%;height:4.4%;border-radius:99px;background:linear-gradient(#ffd98a,#e2a43a 60%,#a86f1d);box-shadow:0 2px 2px rgba(20,20,40,.35);transform:translate(0,-55%)}
      .trTrain.chug .trRod,.trTrain.enter .trRod{animation:trRod .5s linear infinite}
      @keyframes trRod{0%,100%{transform:translate(0,-85%)}12.5%{transform:translate(2.4%,-60%)}25%{transform:translate(3.6%,0)}37.5%{transform:translate(2.4%,60%)}50%{transform:translate(0,85%)}62.5%{transform:translate(-2.4%,60%)}75%{transform:translate(-3.6%,0)}87.5%{transform:translate(-2.4%,-60%)}}
      .trTrain.chug .trUnit>.trCar,.trTrain.enter .trUnit>.trCar,.trTrain.chug .trLocoIn{animation:trBob .28s ease-in-out infinite;animation-delay:calc(var(--p,0)*-70ms)}
      @keyframes trBob{50%{transform:translateY(-2.6%)}}

      .trCar,.trSlot{position:absolute;inset:0;z-index:0}
      .trCar>img{position:absolute;inset:0;width:100%;height:100%}
      .trCar{transform-origin:50% 100%}
      .trLabel{position:absolute;left:10%;right:10%;top:22.5%;height:50%;border-radius:calc(var(--cw)*.13);background:linear-gradient(#fffaf0,#fff2d8);box-shadow:inset 0 calc(var(--cw)*-.03) 0 rgba(190,140,80,.35),0 calc(var(--cw)*.022) calc(var(--cw)*.03) rgba(50,20,0,.35);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#33231a}
      .trN{font-size:calc(var(--cw)*.52);line-height:.86;letter-spacing:-.02em}
      .dots .trN{font-size:calc(var(--cw)*.4)}
      .trDots{display:flex;gap:calc(var(--cw)*.028);justify-content:center;margin-top:calc(var(--cw)*.025)}
      .trDots i{width:calc(var(--cw)*.085);height:calc(var(--cw)*.085);border-radius:50%;background:radial-gradient(circle at 36% 30%,rgba(255,255,255,.6),transparent 45%),var(--c)}
      .trLink{position:absolute;left:-10%;bottom:14%;width:14%;height:6.5%;border-radius:99px;background:linear-gradient(#7a5a46,#3f2a1f);z-index:-1}
      .trSlot .trLink{display:none}
      .trBed{position:absolute;left:-2%;bottom:0;width:104%}
      .trBox{position:absolute;left:7%;right:7%;top:5%;height:58%;border-radius:calc(var(--cw)*.14);border:calc(var(--cw)*.035) dashed #c9803a;background:rgba(255,248,224,.86);box-sizing:border-box;display:flex;align-items:center;justify-content:center;font-size:calc(var(--cw)*.42);line-height:1;color:#b3692a}
      .trSlot:before{content:"";position:absolute;inset:-30% -26% -12%;background:radial-gradient(closest-side,rgba(255,236,120,.95),rgba(255,226,90,.5) 55%,transparent);animation:trGlow 1.5s ease-in-out infinite}
      @keyframes trGlow{0%,100%{opacity:.45}50%{opacity:1}}
      .trSlot.next .trBox{animation:trPulse 1.5s ease-in-out infinite}
      @keyframes trPulse{50%{transform:scale(1.05)}}
      .trUnit.dropHover{outline:none;box-shadow:none;background:none}
      .trUnit.dropHover .trBox{background:#fff3a8;border-style:solid;transform:scale(1.08);animation:none}
      .trCar.fresh{animation:trLand .42s cubic-bezier(.3,.8,.4,1)}
      @keyframes trLand{0%{transform:translateY(-14%)}30%{transform:scale(1.1,.88)}55%{transform:translateY(-5%) scale(.97,1.04)}78%{transform:scale(1.04,.96)}}

      .trPass{position:absolute;left:-12%;right:-12%;bottom:89%;height:70%;overflow:hidden}
      .trPass>span{position:absolute;left:50%;bottom:0;animation:trPeek .55s backwards cubic-bezier(.2,1.5,.4,1);animation-delay:calc(var(--d,0)*60ms)}
      .trPass .doll{width:calc(var(--cw)*1.34);height:calc(var(--cw)*1.34);margin:0 0 calc(var(--cw)*-.47) calc(var(--cw)*-.67)}
      .trPass .thing{width:calc(var(--cw)*.72);height:calc(var(--cw)*.72);margin:0 0 calc(var(--cw)*-.14) calc(var(--cw)*-.36)}
      .trPass img,.trPass .e{width:100%;height:100%;display:block}
      .trPass .doll img+img{position:absolute;inset:0;opacity:0}
      .yay .trPass .doll img{opacity:0}.yay .trPass .doll img+img{opacity:1}
      .yay .trPass>span{animation:trYay .5s ease-in-out infinite alternate;animation-delay:calc(var(--p,0)*-130ms)}
      @keyframes trPeek{from{transform:translateY(100%)}}
      @keyframes trYay{from{transform:rotate(-5deg)}to{transform:translateY(-4%) rotate(5deg)}}

      .trTray{position:absolute;left:0;right:0;top:0;bottom:0;pointer-events:none}
      .trHold{position:absolute;width:var(--tw);height:calc(var(--tw)*1.0225);--cw:var(--tw);pointer-events:none}
      .trTray .trCar{pointer-events:auto;inset:0;cursor:grab}
      .trTray .trCar.dragging{z-index:5;filter:none}
      .trTray .trCar.dragging:before{opacity:.35;transform:translateY(120%) scale(.8)}
      .trTray .trCar:before{transition:opacity .15s,transform .15s}
      .trTray .trCar.dragging>*{animation:trPick .2s ease-out}
      @keyframes trPick{45%{transform:scale(.9)}}
      .trTray .trCar.help:after{content:"";position:absolute;z-index:-1;inset:-24%;background:radial-gradient(closest-side,rgba(255,240,110,1),rgba(255,226,80,.65) 60%,transparent);animation:trGlow .9s ease-in-out infinite}
      .trTray .trCar.help .trLabel{animation:trPulse .9s ease-in-out infinite;box-shadow:0 0 0 5px var(--sun)}
      .trPuff{position:absolute;opacity:0;animation:trPuff var(--t,1.5s) ease-out forwards}
      .trPuff img{width:100%}
      @keyframes trPuff{0%{opacity:0;transform:translate(-50%,-30%) scale(.3)}14%{opacity:1}65%{opacity:.85}100%{opacity:0;transform:translate(calc(-50% + var(--dx,30px)),calc(-50% + var(--dy,-90px))) scale(1.5)}}
      .trTun.gulp{animation:trGulp .34s ease-in-out}
      @keyframes trGulp{40%{transform:scale(1.03,.965)}75%{transform:scale(.99,1.02)}}
      .trTun.burp{animation:trBurp .6s cubic-bezier(.3,.9,.4,1)}
      @keyframes trBurp{18%{transform:scale(1.06,.9)}42%{transform:scale(.95,1.08)}70%{transform:scale(1.02,.98)}}
      @media (prefers-reduced-motion:reduce){.trLocoIn,.trSlot:before,.trSlot.next .trBox{animation:none}}
    `);
    const DIR = (ctx.DIR = "assets/train/");
    const im = (ctx.im = (n) => '<img src="' + (n.includes("/") ? n : DIR + n + ".webp") + '" alt="" draggable="false">');
    ctx.COLORS = ["#d8432f", "#d99400", "#3f9430", "#2f7cc0", "#8450bb", "#dd5a84", "#1c918a", "#dd6d17", "#4a5db8", "#8d5630"]; // 점 색 (칸 그림 car1~10 과 같은 색)
    // 기차 종류: 승객(모두 점토)·기관차 색·배경 빛·풀밭 장식
    const doll = (k) => "assets/clay/pose/" + k + "-",
      dino = (c) => DIR + "dino-" + c + "-";
    ctx.THEMES = [
      { name: "동물", loco: "red", skin: "#d8463c", dolls: ["bear", "dog", "cat", "rabbit", "pig", "lion", "elephant", "dino"].map(doll), deco: "🌼" },
      { name: "과일", loco: "green", skin: "#57a146", who: ["🍎", "🍌", "🍇", "🍓", "🍊", "🍉", "🍑", "🍒", "🍋", "🍐", "🥝"], tint: "linear-gradient(rgba(255,196,92,.34),rgba(255,214,120,.1) 60%)", deco: "🌻" },
      { name: "공룡", loco: "purple", skin: "#8a60be", dolls: [doll("dino"), dino("blue"), dino("purple"), dino("orange")], tint: "linear-gradient(rgba(255,140,84,.34),rgba(255,190,110,.12) 60%)", deco: "🌼" },
      { name: "바다", loco: "teal", skin: "#2f9ba4", who: ["🐠", "🐙", "🦀", "🐳", "🐬", "🐢", "🐟", "🐡", "🦈"], tint: "linear-gradient(rgba(90,214,255,.3),rgba(90,220,230,.14))", deco: "🦀" },
      { name: "꽃", loco: "pink", skin: "#e47699", who: ["🌷", "🌻", "🌼", "🦋", "🐝", "🐛"], tint: "linear-gradient(rgba(255,150,205,.3),rgba(255,190,215,.08) 60%)", deco: "🌷" },
      { name: "우주", loco: "indigo", skin: "#545fbb", who: ["🚀", "🌙", "⭐", "☀️"], night: true, deco: "🌼" },
    ];
    // 점토가 없는 그림이 섞이면 묶음에서 뺌 → 한 판의 승객은 늘 한 화풍
    ctx.THEMES.forEach((t) => {
      if (!t.who) return;
      const ok = t.who.filter((e) => KP.clayAll([e]));
      if (ok.length >= 3) t.who = ok;
    });
    const layer = (cls, html) => {
      const e = U.el("div", cls, html);
      ctx.wrap.appendChild(e);
      return e;
    };
    ctx.wrap = U.el("div", "trWrap");
    ctx.bg = layer("trBg");
    layer("trTint");
    ctx.ground = layer("trPan");
    ctx.tunB = layer("trPan", '<div class="trTun"></div>');
    ctx.train = layer("trTrain");
    ctx.tunF = layer("trPan", '<div class="trTun"></div>');
    ctx.bye = ["bear", "dog", "cat"].map((k, i) => {
      const e = layer("trBye", im("assets/clay/pose/" + k + "-happy.webp"));
      e.style.setProperty("--d", i);
      return e;
    });
    ctx.tray = layer("trTray");
    ctx.fx = layer("trFx");
    ctx.body.appendChild(ctx.wrap);
    // 땅에 놓는 것: 윗선로·(두 줄일 때)아랫선로·카드 선로, 간이역과 토끼 역장, 신호등, 장식
    const put = (cls, html) => {
      const e = U.el("div", cls, html);
      ctx.ground.appendChild(e);
      return e;
    };
    ctx.rails = [0, 1, 2, 3].map(() => put("trRail"));
    ctx.station = put("trProp", im("station"));
    ctx.pal = put("trPal", ["stand", "wave", "happy", "stop"].map((p) => im("assets/clay/pose/rabbit-" + p + ".webp")).join(""));
    ctx.signal = put("trProp", im("signal") + '<i class="trLamp r"></i><i class="trLamp g"></i>');
    ctx.deco = [put("trProp"), put("trProp", im("bush"))];
    // 밤 기차일 때 갈아 끼울 그림 [img, 낮, 밤]
    const night = [ctx.station, ctx.pal, ctx.signal, ctx.deco[1], ...ctx.bye].flatMap((e) => [...e.querySelectorAll("img")]).map((x) => {
      const d = x.getAttribute("src");
      return [x, d, DIR + d.split("/").pop().replace(".webp", "-n.webp")];
    });
    ctx.setNight = (on) => {
      ctx.wrap.classList.toggle("night", on);
      night.forEach((q) => q[0].getAttribute("src") !== q[on ? 2 : 1] && (q[0].src = q[on ? 2 : 1]));
    };
    // 처음 보이는 순간 빈 칸이 없게 미리 불러 둠
    ctx.keep = ["smoke", "slot", "rail", "tunnel-back", "tunnel-front"].concat(Array.from({ length: 10 }, (_, i) => "car" + (i + 1))).map((n) => Object.assign(new Image(), { src: DIR + n + ".webp" }));
    // 출발 연출 건너뛰기 (finish 가 ctx.trSkip 을 걸어 둔 동안만)
    ctx.wrap.addEventListener("pointerdown", () => ctx.trSkip && ctx.trSkip());
    // 기관차 눈이 손가락을 따라감
    ctx.wrap.addEventListener("pointermove", (e) => {
      const n = performance.now();
      if (!ctx.loco || n - (ctx._look || 0) < 90) return;
      ctx._look = n;
      const c = U.center(ctx.loco),
        a = Math.atan2(e.clientY - c.y, e.clientX - c.x);
      ctx.loco.style.setProperty("--ex", (Math.cos(a) * 28).toFixed(0) + "%");
      ctx.loco.style.setProperty("--ey", (Math.sin(a) * 26).toFixed(0) + "%");
    });
    ctx.round = 0;
    ctx.token = 0;
    // 화면을 돌리면 자리·크기·줄 나눔만 다시 맞춤 (판은 그대로)
    let rt = null;
    addEventListener("resize", () => {
      if (!ctx._active) return;
      if (rt) ctx.cancel(rt);
      rt = ctx.after(250, () => !ctx.going && this.fit(ctx));
    });
  },
  /** 토끼 역장 표정: stand·wave·happy·stop (ms 뒤 기다림으로) */
  mood(ctx, i, ms) {
    [...ctx.pal.children].forEach((x, k) => x.classList.toggle("on", k === i));
    if (ctx._mood) ctx.cancel(ctx._mood);
    ctx._mood = ms ? ctx.after(ms, () => this.mood(ctx, 0)) : null;
    if (i > 1) KP.u.replay(ctx.pal, "hop");
  },
  /** 연기 한 덩이 (x, y: 무대 안 자리) */
  puff(ctx, x, y, size, o = {}) {
    if (ctx.fx.childElementCount > 9) return;
    const s = KP.u.el("div", "trPuff", ctx.im("smoke"));
    s.style.cssText = "left:" + x + "px;top:" + y + "px;width:" + size + "px;--dx:" + (o.dx == null ? size * 0.7 : o.dx) + "px;--dy:" + (o.dy == null ? -size * 1.7 : o.dy) + "px;--t:" + (o.t || 1.5) + "s";
    ctx.fx.appendChild(s);
    ctx.after((o.t || 1.5) * 1000 + 60, () => s.remove());
  },
  /** 굴뚝에서 칙! */
  chimney(ctx, k = 1, o) {
    if (!ctx.loco || !ctx.loco.isConnected) return;
    const r = ctx.loco.getBoundingClientRect(),
      w = ctx.wrap.getBoundingClientRect();
    this.puff(ctx, r.left - w.left + r.width * 0.275, r.top - w.top, r.width * 0.3 * k, o);
  },
  /** 모든 자리와 크기: 기관차 + 칸 total 개가 한 줄에 들어가는 가장 큰 크기. 50px(세로 화면은 84px)보다 작아지면 반씩 2줄 */
  fit(ctx) {
    const total = ctx.total || 0,
      W = ctx.wrap.clientWidth,
      H = ctx.wrap.clientHeight;
    if (!total || !W || !H) return;
    const holds = [...ctx.tray.children],
      nCard = Math.max(1, holds.length);
    const px = (el, o) => {
      for (const k in o) el.style[k] = Math.round(o[k] * 10) / 10 + "px";
    };
    // --- 크기
    let per = total,
      L = 1.5, // 기관차 폭(칸의 배수)
      P = 1.08, // 칸 간격
      side = 14;
    const cap = Math.min(ctx.level === 1 ? 156 : 140, H * 0.3);
    let cw = (W - side * 2) / (L + per * P);
    if (cw < 50 || (W < H && total > 4 && cw < 84)) {
      per = Math.ceil(total / 2);
      L = 1.22;
      P = 1.03;
      side = 5;
      cw = (W - side * 2) / (L + per * P);
    } else if (W < H && cw < cap) cw = (W - (side = 8) * 2) / ((L = 1.3) + per * (P = 1.05)); // 폰 세로: 기관차를 조금 줄이고 칸을 키움
    const split = per < total,
      rows = split ? 2 : 1;
    cw = Math.min(cap, cw);
    // 카드: 한 줄에 다 놓거나 반씩 두 줄
    let tw = Math.min(140, H * (W > H ? 0.29 : 0.17)),
      cper = nCard;
    if ((W - 20) / (nCard * 1.16) < Math.min(tw, 84)) cper = Math.ceil(nCard / 2);
    tw = Math.min(tw, (W - 20) / (cper * 1.16));
    const crow = Math.ceil(nCard / cper);
    // --- 세로 자리: 남는 높이를 위·사이·아래로 나눔
    const need = () => cw * (1.62 + (rows - 1) * 1.76 + 0.16) + tw * (1.03 * crow + 0.34 * (crow - 1) + 0.16);
    if (need() > H - 14) {
      const k = (H - 14) / need();
      cw *= k;
      tw *= k;
    }
    cw = Math.floor(cw);
    tw = Math.floor(tw);
    const free = H - need(),
      lw = cw * L,
      p = cw * P,
      y1 = free * 0.42 + cw * 1.62, // 바퀴가 닿는 줄
      y2 = y1 + cw * 1.76,
      ty = H - tw * 0.16 - free * 0.2; // 맨 아래 카드 줄 바퀴
    ctx.wrap.style.setProperty("--cw", cw + "px");
    ctx.wrap.style.setProperty("--tw", tw + "px");
    ctx.wrap.style.setProperty("--lw", lw + "px");
    ctx.wrap.classList.toggle("split", split);
    // --- 가로 자리: 터널 산이 들어갈 만큼 남으면 다 보이고, 아니면 왼쪽 가장자리만 살짝
    const trainW = lw + per * p,
      tunW = cw * 2.9,
      tunH = cw * 2.62,
      spare = W - trainW;
    const seen = spare > tunW + cw * 0.3;
    const x0 = seen ? tunW + (spare - tunW) * 0.4 : split ? side : spare / 2;
    const tunX = seen ? 0 : Math.max(0, x0 - cw * 0.25) - tunW;
    ctx.geo = { W, cw, p, x0, y1, y2, per, split, tunX, tunW, crown: cw * 1.999, trainAll: lw + total * p };
    // --- 배경: 지평선을 기차 뒤쪽 높이에 맞춤
    const wide = W / H > 0.9,
      kind = (ctx.theme.night ? "night" : "bg") + (wide ? "-l" : "-p");
    if (ctx.bg.dataset.k !== kind) {
      ctx.bg.dataset.k = kind;
      ctx.bg.innerHTML = ctx.im(kind);
    }
    const iw = wide ? 1024 : 688,
      ih = wide ? 688 : 1024,
      hz = wide ? 0.467 : 0.279;
    const want = KP.u.clamp(y1 - cw * 0.62, H * 0.2, H * 0.46);
    const sc = Math.max((W + 24) / iw, (H + 50 - want) / (ih * (1 - hz)), want / (ih * hz));
    px(ctx.bg, { width: iw * sc });
    ctx.bg.style.height = ih * sc + "px";
    ctx.bg.style.transform = "translate(" + -(iw * sc - W) * (ctx.bgX || 0.5) + "px," + (want - ih * hz * sc) + "px)";
    // --- 선로 (터널 그림 속 선로와 침목 간격이 맞물리게)
    const rail = (r, y, s, off) => {
      r.style.display = "";
      px(r, { top: y - s * 0.29, height: s * 0.42 });
      r.style.backgroundSize = s * 0.966 + "px " + s * 0.42 + "px";
      r.style.backgroundPositionX = W + off + "px";
    };
    ctx.rails.forEach((r) => (r.style.display = "none"));
    rail(ctx.rails[0], y1, cw, tunX);
    if (split) rail(ctx.rails[1], y2, cw, 0);
    // --- 터널
    [ctx.tunB, ctx.tunF].forEach((l) => px(l.firstChild, { left: tunX, top: y1 + cw * 0.13 - tunH, width: tunW, height: tunH }));
    // --- 기차
    if (ctx.loco) px(ctx.loco, { left: x0, top: y1 - lw * 0.78 });
    (ctx.units || []).forEach((u) => {
      const k = +u.dataset.pos - 1,
        two = split && k >= per;
      px(u, { left: x0 + lw + (two ? k - per : k) * p + (p - cw) * 0.5, top: (two ? y2 : y1) - cw * 1.0225 });
      u.style.setProperty("--p", k);
    });
    // --- 카드
    holds.forEach((h, i) => {
      const r = Math.floor(i / cper),
        n = Math.min(cper, nCard - r * cper),
        gap = Math.min(tw * (cper > 4 ? 0.2 : 0.3), (W - 16 - n * tw) / n);
      const w = n * tw + (n - 1) * gap,
        y = ty - (crow - 1 - r) * tw * 1.37;
      px(h, { left: (W - w) / 2 + (i % cper) * (tw + gap), top: y - tw * 1.0225 });
    });
    for (let r = 0; r < crow; r++) rail(ctx.rails[2 + r], ty - (crow - 1 - r) * tw * 1.37, tw, r * 40);
    // --- 카드 양옆 빈 풀밭: 간이역 + 토끼 역장, 신호등
    const cardsW = cper * tw * (cper > 4 ? 1.2 : 1.3),
      top = ty - (crow - 1) * tw * 1.37, // 맨 윗줄 카드 바퀴
      yb = (split ? y2 : y1) + cw * 0.14, // 기차 선로 아래
      gap = top - tw * 1.05 - yb;
    let room = (W - cardsW) / 2 - 12,
      base = top - tw * 0.2,
      sw = Math.min(tw * 1.75, room * 0.72, (base - yb) * 1.25),
      show = room > 96;
    if ((!show || (W < H && gap > tw * 1.2)) && gap > 80) {
      // 옆이 좁거나(폰 세로) 가운데가 많이 비면(세로로 든 태블릿) 기차와 카드 사이 풀밭에
      show = true;
      room = W * 0.5;
      base = top - tw * 1.05 - gap * 0.06;
      sw = Math.min(gap * 1.08, W * 0.4);
    }
    // 카드가 두 줄이라 자리가 없으면(폰 세로 3단계) 떠날 때 비는 카드 자리에 나타남. 땅이 -tunX 만큼 밀려도 제자리에 오게 미리 당겨 둠
    const late = !show,
      off = late ? tunX : 0;
    if (late) {
      room = W * 0.5;
      sw = Math.min((base - yb) * 1.1, W * 0.4);
    }
    [ctx.station, ctx.pal, ctx.signal, ...ctx.deco].forEach((e) => e.classList.toggle("late", late));
    let stL = 0,
      stR = 0;
    {
      const pw = Math.min(sw * 1.05, room - sw * 0.5),
        gw = sw * 0.32;
      stL = room * 0.03 + 4 - tunX;
      stR = stL + sw * 0.98 + pw * 0.6;
      px(ctx.station, { left: off + room * 0.03 + 4, top: base - sw * 0.84, width: sw });
      px(ctx.pal, { left: off + 4 + room * 0.03 + sw * 0.98 - pw * 0.24, top: base - pw * 0.9 + 3, width: pw });
      px(ctx.signal, { left: off + W - room * 0.42, top: base - gw * 2.74, width: gw });
    }
    ctx.deco.forEach((d, i) => {
      const dw = tw * (i ? 0.72 : 0.42);
      d.style.display = room > 150 ? "" : "none";
      px(d, { left: off + W - (i ? room * 0.26 : room * 0.62 + dw * 0.5), top: base - dw * (i ? 0.67 : 0.95) + (i ? 6 : 2), width: dw });
    });
    // --- 떠날 때 배웅하는 친구들: 역 옆 빈 풀밭 가운데 넓은 쪽. 역이 윗줄에 있으면(폰 세로) 아랫줄 전체
    const by = ty - tw * 0.2, // 발 자리: 카드 선로 바로 뒤
      own = late || by - base > tw * 0.5;
    let a = 10,
      b = W - 10;
    if (!own) {
      const end = W - room * 0.62 - tw * 0.42;
      if (stL - 20 > end - stR) b = stL - 10;
      else (a = stR + 10), (b = end);
    }
    const fs = Math.min(own ? (by - base) * 1.35 : (by - yb) * 1.05, H * 0.34, W * 0.36, (b - a) * 0.95),
      nf = Math.min(3, Math.floor((b - a) / (fs * 0.78))),
      stepF = Math.min((b - a) / Math.max(1, nf), fs * 1.15);
    ctx.bye.forEach((e, i) => {
      e.classList.toggle("on", fs > 56 && i < nf);
      px(e, { left: (a + b) / 2 + (i - (nf - 1) / 2) * stepF - fs / 2, top: by - fs * 0.92, width: fs });
    });
  },
  start(ctx) {
    ctx.round = 0;
    ctx.l3n = 0; // 3단계 디딤판 판 수 (열 때마다 처음 2판)
    ctx.lastPre = -1; // 열고 첫 판은 늘 1부터
    ctx.themeBag = [];
    ctx.fx.innerHTML = "";
    // 가만히 있을 때도 굴뚝에서 이따금 폭
    ctx.every(2700, () => !ctx.going && this.chimney(ctx, 0.62, { t: 2 }));
    // 놀이 틀이 먼저 보인 뒤 한 박자 쉬고 기차를 만듦 (한꺼번에 하면 느린 기기에서 여는 순간 멈칫)
    ctx.after(40, () => this.next(ctx));
  },
  stop(ctx) {
    ctx.trSkip = null;
    ctx.token++;
  },
  car(ctx, n, dots) {
    const c = KP.u.el("div", "trCar" + (dots ? " dots" : ""), ctx.im("car" + (((n - 1) % 10) + 1)) + '<div class="trLabel"><span class="trN">' + n + "</span>" + (dots ? '<span class="trDots">' + "<i></i>".repeat(n) + "</span>" : "") + "</div>");
    c.style.setProperty("--c", ctx.COLORS[(n - 1) % ctx.COLORS.length]);
    c.dataset.n = n;
    return c;
  },
  next(ctx) {
    const U = KP.u,
      A = KP.audio;
    const lv = ctx.level;
    const tok = ++ctx.token;
    // 3단계 첫 2판(이번에 연 뒤)은 디딤판: 1~6 에 빈 칸 2개 + 점
    if (lv < 3) ctx.l3n = 0;
    const step = lv === 3 && (ctx.l3n || 0) < 2;
    if (lv === 3) ctx.l3n = (ctx.l3n || 0) + 1;
    let seq = lv < 3; // 차례로 잇기
    // 1·2단계: 가끔 앞 칸이 이미 붙어 있음 → 2(또는 3)부터 이어 붙이기. 연달아 두 번은 안 함
    let pre = 0;
    if (seq && !ctx.lastPre && U.rand(3) === 0) pre = lv === 1 ? 1 : 1 + U.rand(2);
    // 2단계 빈 칸 하나 추리 판 (앞 칸 붙은 판이 아닐 때, 판 셋 중 하나)
    if (lv === 2) ctx.l2n = (ctx.l2n || 0) + 1;
    const one = lv === 2 && !pre && ctx.l2n % 3 === 0;
    if (one) seq = false;
    ctx.lastPre = pre;
    // 3단계 판 종류: 0 보통 · 1 헷갈리는 카드 · 2 거꾸로 (디딤판 뒤부터 돌아가며)
    const kind = lv === 3 && !step ? (ctx.l3n - 3) % 3 : 0;
    const rev = kind === 2;
    const total = step ? 6 : [3, 5, 10][lv - 1] + pre;
    const dots = lv < 3 || step;
    ctx.going = false;
    ctx.wrap.classList.remove("ready");
    ctx.wrap.style.setProperty("--panT", "0s"); // 산이 미끄러져 돌아가는 모습이 안 보이게
    [ctx.ground, ctx.tunB, ctx.tunF].forEach((l) => (l.style.transform = ""));
    ctx.train.getAnimations && ctx.train.getAnimations().forEach((x) => x.cancel());
    ctx.train.style.transform = "";
    ctx.train.className = "trTrain";
    ctx.train.innerHTML = "";
    ctx.tray.innerHTML = "";
    void ctx.train.offsetWidth;
    ctx.train.classList.add("enter");
    ctx.after(1200, () => tok === ctx.token && ctx.train.classList.remove("enter"));
    A.sfx("whoosh");

    // 이번 기차 종류 (여섯 가지를 다 돌고 나서 다시, 같은 기차 연달아 없음)
    if (!ctx.themeBag.length) {
      ctx.themeBag = U.shuffle([...ctx.THEMES]);
      if (ctx.themeBag[0] === ctx.theme) ctx.themeBag.push(ctx.themeBag.shift());
    }
    const theme = (ctx.theme = ctx.themeBag.shift());
    ctx.wrap.style.setProperty("--tint", theme.tint || "none");
    ctx.bgX = [0.5, 0.05, 0.95][U.rand(3)];
    const nt = theme.night ? "-n" : "";
    ctx.tunB.firstChild.innerHTML = ctx.im("tunnel-back" + nt);
    ctx.tunF.firstChild.innerHTML = ctx.im("tunnel-front" + nt);
    ctx.deco[0].innerHTML = KP.E(theme.deco);
    ctx.setNight(!!theme.night);
    const pool = theme.dolls || theme.who,
      thingCls = theme.who ? KP.clayCls(theme.who) : "";
    let crowd = [],
      lastP = null;
    /** 승객 한 명 태우기 (인형은 손 흔들기 → 출발 때 만세 두 장) */
    const board = (u, d) => {
      const car = u.querySelector(".trCar");
      if (!car || car.querySelector(".trPass")) return false;
      if (!crowd.length) {
        crowd = U.shuffle([...pool]);
        if (crowd[crowd.length - 1] === lastP) crowd.unshift(crowd.pop());
      }
      const w = (lastP = crowd.pop());
      const p = U.el("div", "trPass", theme.dolls ? '<span class="doll">' + ctx.im(w + "wave.webp") + ctx.im(w + "happy.webp") + "</span>" : '<span class="thing">' + KP.E(w, thingCls) + "</span>");
      p.style.setProperty("--d", d || 0);
      car.appendChild(p);
      return true;
    };

    const loco = (ctx.loco = U.el(
      "div",
      "trUnit trLoco",
      '<div class="trLocoIn"><div class="trDrv">' + ctx.im("assets/clay/pose/bear-stand.webp") + "</div>" + ctx.im("loco-" + theme.loco) + '<b class="trCheek a"></b><b class="trCheek b"></b><b class="trEye a"><i></i></b><b class="trEye b"><i></i></b><b class="trMouth"></b><b class="trRod"></b></div>',
    ));
    loco.style.setProperty("--skin", theme.skin);
    ctx.train.appendChild(loco);
    this.mood(ctx, 1, 2600);
    const units = []; // [{n, el(unit), slot|car}]
    let blanks;
    if (seq) blanks = new Set(Array.from({ length: total - pre }, (_, i) => i + 1 + pre));
    else {
      // 빈 칸: 맨 앞 칸(보통 1, 거꾸로 기차는 10)은 늘 보이게
      blanks = new Set(U.sample(Array.from({ length: total - 1 }, (_, i) => (rev ? i + 1 : i + 2)), one ? 1 : step ? 2 : 4));
    }
    // 헷갈리는 카드: 빈 칸 숫자가 아닌 것 (2단계 추리 판 2장, 3단계 '헷갈리는 카드' 판 1장)
    const decoys = one ? U.sample([1, 2, 3, 4, 5, 6].filter((x) => !blanks.has(x)), 2) : kind === 1 ? U.sample(Array.from({ length: total }, (_, i) => i + 1).filter((x) => !blanks.has(x)), 1) : [];
    for (let k = 1; k <= total; k++) {
      const n = rev ? total + 1 - k : k; // 거꾸로 기차: 앞에서부터 10, 9, 8 …
      const u = U.el("div", "trUnit");
      u.style.setProperty("--k", n);
      const inner = blanks.has(n) ? U.el("div", "trSlot", '<div class="trBed">' + ctx.im("slot") + '</div><div class="trBox">?</div>') : this.car(ctx, n, dots);
      inner.appendChild(U.el("span", "trLink"));
      u.appendChild(inner);
      u.dataset.n = n;
      u.dataset.pos = k; // 화면에서 몇 번째 칸인지 (2줄 나눔용)
      units.push(u);
      if (!seq || !blanks.has(n)) ctx.train.appendChild(u);
      if (!blanks.has(n)) board(u, k + 6); // 이미 붙어 있는 칸에는 처음부터 타고 있음
    }
    const unitOf = (n) => units.find((u) => +u.dataset.n === n);
    ctx.total = total;
    ctx.units = units;
    // 차례로 잇기: 다음 칸만 보여 줌
    let nextN = pre + 1;
    const showNext = () => {
      const u = unitOf(nextN);
      if (!u) return;
      ctx.train.appendChild(u);
      u.firstChild.classList.add("next");
    };
    if (seq) showNext();
    else units.forEach((u) => blanks.has(+u.dataset.n) && u.firstChild.classList.add("next"));

    // 앞 칸이 붙어 있는 판: "하나! 둘! 다음은 뭐가 올 차례일까?" — 모두 자연 음성 조각
    const preSay = Array.from({ length: pre }, (_, i) => U.NAT[i + 1] + "!").join(" ") + " 다음은 뭐가 올 차례일까?";
    // 거꾸로 기차: "열! 아홉! 여덟! 빈 칸에 들어갈 숫자를 찾아요!" — 모두 자연 음성 조각
    ctx.say(seq ? (pre ? preSay : "기차 칸을 1부터 순서대로 이어 주세요!") : rev ? "열! 아홉! 여덟! 빈칸에 들어갈 숫자를 찾아요!" : "빈칸에 어떤 숫자가 들어갈까요? 기차를 이어 주세요!", seq ? true : rev ? "열! 아홉! 여덟! 빈 칸에 들어갈 숫자를 찾아요!" : "빈 칸에 어떤 숫자가 들어갈까요? 기차를 이어 주세요!"); // 화면은 '빈칸', 말은 녹음된 글자 그대로
    // 디딤판(끌 것 2개·빈 칸 2개): 첫 카드를 아무 칸에 놓아도 반은 맞고 나머지는 저절로 맞음 → 열쇠 별 없음
    if (step) ctx.fewChoice();

    const openSlots = () => units.filter((u) => u.isConnected && u.firstChild.classList.contains("trSlot"));
    let wrong = 0; // 이번 판에 틀린 횟수
    /** 끌고 있는 칸의 가운데에서 가장 가까운 빈 칸 하나 (KP.drag 는 손가락 자리로 고름 → 칸 옆쪽을 잡으면 옆 칸으로 잘못 봄) */
    const nearSlot = (c) => {
      const all = openSlots();
      if (all.length < 2 || !c.classList.contains("dragging") || !c.style.transform) return all;
      const p = U.center(c);
      return all.sort((a, b) => U.dist(p.x, p.y, U.center(a).x, U.center(a).y) - U.dist(p.x, p.y, U.center(b).x, U.center(b).y)).slice(0, 1);
    };
    const cars = U.shuffle([...blanks, ...decoys.map((d) => -d)]).map((v, k) => {
      const n = Math.abs(v),
        fake = v < 0; // 헷갈리는 카드(어느 빈 칸에도 안 맞음)
      const c = this.car(ctx, n, dots);
      c.classList.add("item");
      c.style.animation = "itemIn .4s backwards cubic-bezier(.2,1.4,.4,1)";
      c.style.animationDelay = 300 + k * 70 + "ms";
      if (fake) c.dataset.fake = "1";
      const hold = U.el("div", "trHold"); // 카드가 빠져도 남은 카드가 움직이지 않게 자리를 따로 둠
      hold.appendChild(c);
      ctx.tray.appendChild(hold);
      const d = KP.drag(c, {
        targets: () => nearSlot(c),
        pad: 46, // 칸 옆쪽을 잡고 끌어도 놓이게(가장 가까운 빈 칸 하나만 보므로 넓혀도 헷갈리지 않음)
        accept: (u) => !fake && +u.dataset.n === n,
        onReject: (u) => {
          const want = +u.dataset.n;
          // 두 번 틀리면 이 칸에 맞는 카드가 두근두근 (다음 칸을 맞히면 사라짐)
          const help = ++wrong >= 2;
          this.mood(ctx, 3, 1200);
          if (help) cars.forEach((x) => x.classList.toggle("help", +x.dataset.n === want && !x.dataset.fake));
          if (seq) {
            // "하나! 둘! 다음은 뭐가 올 차례일까?" — 모두 자연 음성 조각
            const cnt = Array.from({ length: want - 1 }, (_, i) => U.NAT[i + 1] + "!").join(" ");
            ctx.miss(u, want === 1 ? "맨 처음은 1이에요. 1을 찾아볼까?" : cnt + " 다음은 뭐가 올 차례일까?");
          } else {
            // 말로만 나감 → 숫자는 글자로 끊어 말하기(자연 음성 조각): "일곱! 아홉! 빈 칸에 들어갈 숫자를 찾아요!"
            // 화면에서 빈 칸 왼쪽·오른쪽 숫자 (거꾸로 기차는 왼쪽이 더 큰 수)
            const L = rev ? want + 1 : want - 1,
              R = rev ? want - 1 : want + 1;
            ctx.miss(u, U.NAT[L] + "! " + (R >= 1 && R <= total ? U.NAT[R] + "! 빈 칸에 들어갈 숫자를 찾아요!" : "다음은 뭐가 올 차례일까?"));
          }
          if (help) ctx._stuck = 0; // 카드가 빛나 알려 주니, 다른 칸을 가리킬 수 있는 빠른 손가락 힌트는 겹치지 않게
        },
        onDrop: (u) => {
          if (!u) return;
          d.lock();
          c.remove();
          cars.forEach((x) => x.classList.remove("help"));
          const car = this.car(ctx, n, dots);
          car.classList.add("fresh");
          car.appendChild(U.el("span", "trLink"));
          u.innerHTML = "";
          u.appendChild(car);
          board(u, 2);
          U.replay(loco, "toot");
          this.chimney(ctx, 1);
          this.mood(ctx, 2, 1100);
          A.sfx("snap");
          A.note(A.SCALE[Math.min(n - 1, A.SCALE.length - 1)], { inst: "marimba", dur: 0.4, vol: 0.3 });
          KP.voice.say(U.NAT[n] + "!");
          blanks.delete(n);
          if (seq) {
            nextN++;
            showNext();
          }
          if (!blanks.size) {
            // 남은 헷갈리는 카드는 쏙 사라짐
            cars.forEach((x) => {
              if (!x.isConnected) return;
              x.style.transition = "opacity .3s";
              x.style.opacity = "0";
              x.style.pointerEvents = "none";
            });
            finish();
          } else hint();
        },
      });
      return c;
    });
    this.fit(ctx);
    const hint = () => {
      const want = seq ? nextN : rev ? Math.max(...blanks) : Math.min(...blanks);
      const c = cars.find((x) => +x.dataset.n === want && !x.dataset.fake);
      ctx.hint(() => c, seq ? (want === 1 ? "1번 칸을 끌어서 기차 뒤에 붙여요!" : U.NAT[want - 1] + " 다음은 몇일까? 찾아서 붙여요!") : "빈 칸에 들어갈 숫자를 찾아요!");
    };
    hint();

    const finish = async () => {
      ctx.hint(null);
      await ctx.wait(450);
      for (let i = 0; i < 8 && KP.voice.busy(); i++) await ctx.wait(80); // 마지막 숫자를 끝까지 말한 뒤에
      if (tok !== ctx.token) return;
      // 모두 만세
      units.forEach((u) => board(u));
      ctx.going = true;
      ctx.train.classList.remove("enter");
      ctx.train.classList.add("yay");
      ctx.wrap.classList.add("ready");
      this.mood(ctx, 2);
      A.sfx("pop");
      // 둘째 판부터: 화면을 누르면 출발 연출 건너뛰기
      let skipped = false;
      const skip = ctx.round > 0 ? new Promise((r) => (ctx.trSkip = () => ((skipped = true), r()))) : new Promise(() => {});
      const pause = (ms) => (skipped ? Promise.resolve() : Promise.race([ctx.wait(ms), skip]));
      const gone = () => tok !== ctx.token || !ctx._active;
      ctx.say(theme.name === "동물" ? "칙칙폭폭! 친구들이 탔어요. 출발!" : "칙칙폭폭! " + theme.name + " 기차! 출발!");
      await pause(1500);
      if (gone()) return;
      // 기적 소리 + 산이 다가옴
      const g = ctx.geo;
      A.tone(660, { dur: 0.45, vol: 0.16, type: "triangle" });
      A.tone(830, { dur: 0.45, vol: 0.12, type: "triangle", when: 0.02 });
      U.replay(loco, "toot");
      this.chimney(ctx, 1.5);
      ctx.after(140, () => ctx.going && this.chimney(ctx, 1.2, { dx: 0 }));
      let k = 0;
      const tunRight = () => ctx.tunB.firstChild.getBoundingClientRect().right;
      const steam = ctx.every(230, () => {
        A.noise({ dur: 0.12, vol: 0.06 + (k % 2) * 0.03, bp: 700, q: 1 });
        // 굴뚝이 굴 밖에 있는 동안만 연기
        if (k++ % 2 === 0 && loco.getBoundingClientRect().left > tunRight() - g.cw * 0.9) this.chimney(ctx, 1.25, { dx: g.cw * 1.1, dy: -g.cw * 0.9, t: 1.3 });
      });
      await pause(420);
      if (gone()) return;
      ctx.train.classList.add("chug");
      const panMs = g.tunX < 0 ? 900 : 0;
      ctx.wrap.style.setProperty("--panT", panMs + "ms");
      [ctx.ground, ctx.tunB, ctx.tunF].forEach((l) => (l.style.transform = "translateX(" + -g.tunX + "px)"));
      if (g.split && !skipped) {
        // 아랫줄은 오른쪽으로 돌아 나가 윗줄 뒤에 이어 붙음
        const low = units.filter((u) => +u.dataset.pos > g.per);
        low.forEach((u) => ((u.style.transition = "transform .6s cubic-bezier(.5,0,.9,.6)"), (u.style.transform = "translateX(" + g.W + "px)")));
        await pause(640);
        if (gone()) return;
        low.forEach((u) => {
          u.style.transition = "none";
          u.style.transform = "translate(" + g.per * g.p + "px," + (g.y1 - g.y2) + "px)";
        });
      } else await pause(Math.max(panMs * 0.45, 380));
      if (gone()) return;
      if (!skipped && !KP.voice.busy()) KP.voice.say("칙칙폭폭! 칙칙폭폭!"); // '○○ 기차! 출발!' 이 아직이면 끊지 않음
      // 굴속으로: 맨 뒤 칸까지 돌문 안쪽(crown)을 지나면 다 들어간 것
      const all = g.x0 + g.trainAll - g.crown + g.cw * 0.5,
        ms = g.split ? 2500 : 2100;
      const move = (x) => (ctx.train.style.transform = "translateX(" + -x + "px)");
      const run = (frames, opt) => {
        if (skipped) return;
        try {
          return ctx.train.animate(frames, opt);
        } catch (_) {}
      };
      const tx = (x) => ({ transform: "translateX(" + -x + "px)" });
      const both = [ctx.tunB.firstChild, ctx.tunF.firstChild];
      const wob = (cls) => both.forEach((b) => U.replay(b, cls));
      run([tx(0), tx(all)], { duration: ms, easing: "cubic-bezier(.5,0,.75,.75)" });
      move(all);
      // 꿀꺽꿀꺽: 기차가 들어가는 동안 산이 들썩
      const gulp = ctx.every(400, () => loco.getBoundingClientRect().left < tunRight() - g.tunW * 0.35 && wob("gulp"));
      await pause(ms);
      ctx.cancel(gulp);
      ctx.cancel(steam);
      if (gone()) return;
      if (!skipped) {
        // 뽕! 산이 연기를 뱉고, 마지막 칸이 까꿍
        wob("burp");
        A.sfx("boing");
        const mx = g.crown + g.cw * 0.1,
          my = g.y1 - g.cw * 0.5;
        [[1.5, -0.5, 0.9], [2.1, -1.1, 0.7], [1, -1.5, 0.8], [2.5, -0.2, 0.55]].forEach((q, i) => ctx.after(i * 60, () => this.puff(ctx, mx, my, g.cw * q[2], { dx: g.cw * q[0], dy: g.cw * q[1], t: 1.1 })));
        await pause(260);
        if (gone()) return;
        const out = all - g.cw * 1.62;
        run([{ ...tx(all), easing: "cubic-bezier(.2,1.3,.4,1)" }, { ...tx(out), offset: 0.3 }, { ...tx(out), offset: 0.7, easing: "cubic-bezier(.6,-.3,.9,.6)" }, tx(all + g.cw)], { duration: 1000 });
        move(all + g.cw);
        ctx.after(120, () => !gone() && A.sfx("pop"));
        await pause(1000);
      }
      ctx.trSkip = null;
      if (gone()) return;
      ctx.score.add();
      ctx.round++;
      const big = ctx.round % 4 === 0;
      const ok = await ctx.win({ big, msg: big ? "{부름} 기관사 최고!" : ["기차 완성!", "멋져요!", "최고예요!"][((ctx.prN = (ctx.prN || 0) + 1) - 1) % 3] });
      if (ok && tok === ctx.token) this.next(ctx);
    };
  },
});
