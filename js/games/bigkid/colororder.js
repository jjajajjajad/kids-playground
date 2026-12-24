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
      .coW{flex:1;min-height:0;display:grid;gap:8px;padding:4px 12px 10px;
        grid-template-areas:"cust" "bowl" "jars" "acts";grid-template-rows:auto minmax(0,1fr) auto auto;grid-template-columns:minmax(0,1fr);justify-items:center;align-items:center}
      .coSide{display:contents}
      .coBowlCell{grid-area:bowl;min-height:0;width:100%;height:100%;display:flex;align-items:center;justify-content:center;position:relative}
      .coBowlCell .psMeter{display:none}
      .coJarsCell{grid-area:jars}
      .coCust{grid-area:cust;width:100%;max-width:560px;background:#fff;border-radius:26px;box-shadow:0 6px 0 rgba(47,58,102,.12);
        display:grid;grid-template-columns:auto minmax(0,1fr);grid-template-areas:"ani card" "meter meter";gap:4px 12px;padding:8px 14px 10px;align-items:center;position:relative}
      .coAni{grid-area:ani;font-size:clamp(58px,8.4vh,100px);line-height:1;position:relative;cursor:pointer}
      .coAni.in{animation:coIn .55s cubic-bezier(.3,1.4,.6,1)}
      @keyframes coIn{from{transform:translateX(120%) rotate(18deg);opacity:0}}
      .coAni.out{transition:transform .45s,opacity .45s;transform:translateX(-140%) rotate(-14deg);opacity:0}
      .coSay{grid-area:card;position:relative;justify-self:start;display:flex;align-items:center;gap:10px;background:#f4f7ff;border-radius:20px;padding:8px 12px}
      .coSay::before{content:"";position:absolute;left:-12px;top:50%;margin-top:-10px;border:10px solid transparent;border-right:12px solid #f4f7ff;border-left:0}
      .coCard{width:clamp(76px,11vh,118px);aspect-ratio:5/4;border-radius:14px;border:5px solid #fff;box-shadow:0 5px 0 rgba(47,58,102,.15);background:var(--t);position:relative;overflow:hidden;flex:0 0 auto}
      .coCard::after{content:"";position:absolute;left:12%;top:12%;width:34%;height:22%;border-radius:50%;background:rgba(255,255,255,.45);transform:rotate(-20deg)}
      .coCard.pop{animation:popBig .5s}
      .coRec{display:flex;align-items:center;gap:4px;font-size:22px;color:var(--ink2)}
      .coDrop{width:24px;height:30px;border-radius:50% 50% 50% 50%/60% 60% 40% 40%;background:var(--c);box-shadow:inset -3px -4px 0 rgba(0,0,0,.12),0 0 0 2px rgba(47,58,102,.3)}
      .coRec.many{gap:2px;font-size:16px}
      .coRec.many .coDrop{width:17px;height:22px}
      .coRec .q{font-size:30px;color:#b5bdd3;padding:0 4px}
      .coSay{cursor:pointer;flex-wrap:wrap}
      .coSteps{display:flex;align-items:center;gap:4px;flex-basis:100%;justify-content:center}
      .coStep{position:relative;width:34px;height:34px;border-radius:50%;background:#fff;box-shadow:0 2px 0 rgba(47,58,102,.12);display:flex;align-items:center;justify-content:center;font-size:21px;line-height:1;opacity:.45;transition:opacity .25s,transform .25s}
      .coStep.now{opacity:1;transform:scale(1.15);box-shadow:0 0 0 3px var(--sun),0 2px 0 rgba(47,58,102,.12)}
      .coStep.ok{opacity:1}
      .coStep.ok:after{content:"✔";position:absolute;right:-5px;bottom:-5px;width:17px;height:17px;border-radius:50%;background:#2fb466;color:#fff;font-size:11px;line-height:17px;text-align:center}
      .coStepA{color:#b5bdd3;font-size:13px}
      @media (orientation:portrait),(max-height:499px){.coSteps{flex-basis:auto}.coStep{width:30px;height:30px;font-size:18px}}
      .coMeter{grid-area:meter;display:flex;align-items:center;gap:8px;width:100%}
      .coDot{flex:0 0 auto;width:34px;height:34px;border-radius:50%;border:4px solid #fff;box-shadow:0 3px 0 rgba(47,58,102,.14);background:#eef1f7;position:relative}
      .coDot.goal .e{position:absolute;right:-10px;top:-12px;font-size:20px}
      .coBar{flex:1;height:20px;border-radius:999px;background:#eef1f7;box-shadow:inset 0 2px 4px rgba(0,0,0,.1);overflow:hidden;position:relative}
      .coBar i{display:block;height:100%;width:0;border-radius:999px;background:linear-gradient(90deg,#ffb3c7,#ffd166,#06d6a0);transition:width .35s}
      .coBar.near{box-shadow:0 0 0 3px var(--sun),inset 0 2px 4px rgba(0,0,0,.1);animation:none}
      /* 굵은 빛 테두리는 막대 옆 한 장(coRing)에 그려 두고 밝기만 바꿈 (매번 다시 칠하면 저가 태블릿이 버벅임).
         막대(coBar)는 overflow:hidden 이라 안쪽 장식은 잘리므로, 감싸개(coBarW) 안의 형제로 둠 */
      .coBarW{flex:1;min-width:0;position:relative;display:flex;align-items:center}
      .coRing{position:absolute;inset:0;border-radius:999px;pointer-events:none;box-shadow:0 0 0 5px #ffe28a;opacity:0}
      .coBar.near+.coRing{animation:coGlow 1s ease-in-out infinite alternate}
      @keyframes coGlow{to{opacity:1}}
      .coActs{grid-area:acts;display:flex;gap:10px;justify-content:center;width:100%;max-width:560px}
      .coB{background:#fff;border-radius:20px;box-shadow:0 6px 0 rgba(47,58,102,.13);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:6px 10px;min-height:72px;font-size:15px;line-height:1.1;flex:1}
      .coB .e{font-size:32px}
      .coB:active{transform:translateY(4px)}
      .coB.main{background:var(--cat);color:#fff;box-shadow:0 6px 0 color-mix(in srgb,var(--cat) 60%,#000);flex:1.6;font-size:17px}
      .coFly{position:fixed;z-index:80;width:70px;height:70px;border-radius:50%;border:5px solid #fff;pointer-events:none;box-shadow:0 6px 14px rgba(0,0,0,.2);
        transition:transform .75s cubic-bezier(.5,-0.2,.5,1),opacity .75s}
      .coHeart{position:absolute;pointer-events:none;font-size:34px;animation:coHeart 1.1s ease-out forwards;z-index:3}
      @keyframes coHeart{from{transform:translate(-50%,0) scale(.4);opacity:1}to{transform:translate(-50%,-90px) scale(1.2);opacity:0}}
      @media (max-width:420px){
        .psJars{gap:6px}
        .coJarsCell .psJar{width:64px;height:82px}
      }
      /* 폰 세로(360~420px 폭): 3단계 물감 통 5개가 두 줄로 넘어가 그릇(최소 140px)이 통 줄과 겹쳤음 →
         옆 여백·통 사이를 줄여 한 줄로, 손님 칸·단추를 조금 낮게 */
      @media (orientation:portrait) and (max-width:420px){
        .coW{padding:2px 4px 6px;gap:6px}
        .coJarsCell .psJars{gap:4px;flex-wrap:nowrap}
        .coJarsCell .psJar{height:76px}
      }
      @media (orientation:portrait) and (max-height:700px){
        .coAni{font-size:clamp(46px,7.4vh,64px)}
        .coCard{width:clamp(64px,10vh,90px)}
        .coCust{padding:6px 10px 8px}
        .coB{min-height:64px}
        .coB .e{font-size:28px}
      }
      @media (orientation:landscape) and (min-height:500px){
        .coW{grid-template-areas:"jars bowl side";grid-template-columns:auto minmax(0,1fr) minmax(280px,30vw);grid-template-rows:minmax(0,1fr);padding:4px 16px 12px;gap:16px}
        .coSide{grid-area:side;display:flex;flex-direction:column;gap:16px;align-self:stretch;justify-content:center;width:100%}
        .coCust{grid-template-columns:minmax(0,1fr);grid-template-areas:"ani" "card" "meter";justify-items:center;padding:16px 16px 18px;gap:12px}
        .coAni{font-size:clamp(90px,14vh,130px)}
        .coSay{justify-self:center;flex-direction:column;padding:12px 16px}
        .coSay::before{left:50%;top:-12px;margin:0 0 0 -10px;border:10px solid transparent;border-bottom:12px solid #f4f7ff;border-top:0}
        .coCard{width:clamp(110px,15vh,150px)}
        .coJarsCell .psJars{flex-direction:column;flex-wrap:nowrap}
        .coJarsCell .psJar{width:clamp(64px,7.4vh,82px);height:clamp(80px,11vh,118px)}
        .coB{min-height:84px;font-size:16px}
        .coB .e{font-size:36px}
      }
      /* 폰 가로(높이 500 미만): 물감 통 | 그릇 | 손님·단추 — 위아래로 쌓으면 그릇이 통·막대에 가려짐 */
      @media (orientation:landscape) and (max-height:499px){
        .coW{grid-template-areas:"jars bowl side";grid-template-columns:auto minmax(0,1fr) minmax(250px,36vw);grid-template-rows:minmax(0,1fr);padding:4px 10px 8px;gap:10px}
        .coSide{grid-area:side;display:flex;flex-direction:column;gap:8px;align-self:stretch;justify-content:center;width:100%;min-height:0}
        .coCust{padding:6px 10px 8px;gap:4px 8px}
        .coAni{font-size:clamp(46px,13vh,64px)}
        .coSay{padding:6px 8px;gap:6px}
        .coCard{width:clamp(60px,17vh,84px);border-width:4px}
        .coDot{width:30px;height:30px}
        .coJarsCell .psJars{display:grid;grid-template-columns:repeat(2,auto);gap:6px 6px;align-items:end}
        .coJarsCell .psJar{width:64px;height:clamp(76px,22vh,90px)}
        .coB{min-height:68px}
        .coB .e{font-size:28px}
      }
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
    const mk = (em, label, cls = "") => U.btn(KP.E(em) + "<span>" + label + "</span>", "coB " + cls);
    const bGive = mk("🤲", "드리기", "main");
    const bDrain = mk("🫗", "비우기");
    acts.append(bDrain, bGive);
    side.append(cust, acts);
    W.append(bowlCell, jarsCell, side);
    ctx.body.appendChild(W);

    const studio = P.studio({
      ctx,
      capacity: 40,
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

    ctx.fitBowl = () => {
      const r = bowlCell.getBoundingClientRect();
      studio.fit(Math.min(r.width * 0.96, r.height - 6, 560));
    };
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
  ANIMALS: [["🐻", "곰"], ["🐰", "토끼"], ["🐱", "고양이"], ["🐶", "강아지"], ["🐼", "판다"], ["🦊", "여우"], ["🐸", "개구리"], ["🐧", "펭귄"], ["🐨", "코알라"], ["🐷", "돼지"]],
  MORE: ["빨갛게", "노랗게", "파랗게", "밝게", "어둡게"],

  start(ctx) {
    ctx.busy = false;
    ctx.giveWait = 0;
    ctx.round = 0;
    ctx.studio.setEnabled(true);
    ctx.studio.bowl.clear();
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
    // 손님 등장
    ctx.ani.classList.remove("out");
    ctx.ani.innerHTML = KP.E(an[0]);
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
    ctx.say(an[0] + " " + hello + "이런 색 물감 주세요! " + U.josa(name, "이에요/예요") + ".", helloSay + ctx.order.ask);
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
    fly.style.background = P.hex(ctx.studio.bowl.color());
    fly.style.left = a.left + a.width / 2 - 35 + "px";
    fly.style.top = a.top + a.height / 2 - 35 + "px";
    document.body.appendChild(fly);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        fly.style.transform = "translate(" + (b.left + b.width / 2 - a.left - a.width / 2) + "px," + (b.top + b.height / 2 - a.top - a.height / 2) + "px) scale(.5)";
        fly.style.opacity = ".3";
      })
    );
    setTimeout(() => fly.remove(), 800);
    KP.audio.sfx("whoosh");
    await ctx.wait(750);
    if (ctx._session !== sess) return;
    U.replay(ctx.ani, "jump");
    KP.audio.sfx("good");
    for (let i = 0; i < 3; i++) {
      const h = U.el("span", "coHeart", KP.E(U.pick(["💖", "✨", "💛"])));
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
    KP.voice.say(U.pick(["와, 똑같아요! 고마워요!", "딱 이 색이에요! 고마워요!", "우와, 정말 예뻐요! 고마워요!"]) + (isNew ? newTxt() : ""));
    ctx.score.add(1);
    ctx.round++;
    await ctx.wait(1400);
    if (ctx._session !== sess) return;
    const ok = await ctx.win({ msg: o.name + " 완성!", big: ctx.round % 4 === 0 });
    if (!ok) return;
    ctx.ani.classList.add("out");
    await ctx.studio.drain();
    if (!ctx._active || ctx._session !== sess) return;
    this.next(ctx);
  },
});
