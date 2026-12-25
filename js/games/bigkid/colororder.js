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
