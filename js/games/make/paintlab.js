/* =====================================================================
   🧪 물감 실험실 + 📖 색깔 도감 — 점토 물감 작업실
   - 점토 작업실 배경(assets/play-clay/paint/bg.jpg) 의 흰 팔레트 접시 자리에 섞는 그릇(탁자 위처럼 살짝 눕힘)
   - 점토 물감 튜브를 누르면 한 방울 쭉, 꾹 누르면 계속 (양만큼 색이 변함 — 진짜 물감처럼 섞는 계산, core/paint.js)
   - 나무 주걱(손가락)으로 빙글빙글 저으면 걸쭉한 물감이 줄무늬로 끌리다가 한 색이 됨 (두께 음영·광택·주걱 자국)
   - 다 섞이면 색 이름을 말해 주고, 처음 만든 색이면 "새 색깔 발견!" → 도감에 기록 (못 찾은 색은 레시피 방울로 힌트)
   - 🫙 내 물감에 담기 → 🖌️ 칠하러 가기(색칠 공방, 방금 담은 색을 골라 둠)·그림 그리기·색칠 놀이·데칼코마니 팔레트
   - (2026-12-24) 🎯 색 친구 찾아 주기: 색을 잃어버린 친구(당근·포도·고래… 도감 색마다 하나)가 지금 그릇 색으로 그때그때 물듦
     → 똑같아지면 제 색을 찾고 좋아함. 다 섞였는데 다른 색이면 더 넣을 물감 통이 콩콩(KP.paint.advise), 못 찾은 색은 도감에서 골라 도전
   - 그릇 상태는 나갔다 와도, 앱을 껐다 켜도 그대로 (예전 44칸 그릇도 옮겨 담음)
===================================================================== */
"use strict";
KP.game({
  id: "paintlab",
  icon: "🧪",
  name: "물감 실험실",
  cat: "make",
  badge: "NEW",
  setup(ctx) {
    const U = KP.u,
      P = KP.paint;
    // 도감 색마다 그 색을 잃어버린 친구 [그림, 이름]
    ctx.PALS = {
      주황: ["🥕", "당근"], 귤색: ["🍊", "귤"], 다홍: ["🍅", "토마토"], 연노랑: ["🐥", "병아리"], 연두: ["🐛", "애벌레"], 초록: ["🐸", "개구리"], 진초록: ["🐊", "악어"],
      청록: ["🐬", "돌고래"], 하늘색: ["🐳", "고래"], 남색: ["🫐", "블루베리"], 보라: ["🍇", "포도"], 연보라: ["🪻", "히아신스"], 자주: ["🍠", "고구마"], 분홍: ["🐷", "돼지"],
      살구색: ["🍑", "복숭아"], 황토색: ["🦁", "사자"], 갈색: ["🐻", "곰"], 고동색: ["🍫", "초콜릿"], 회색: ["🐘", "코끼리"],
    };
    const TILT = 0.74; // 그릇을 탁자 위처럼 눕힌 정도
    KP.css("paintlab", `
      .plStage{flex:1;min-height:0;position:relative;display:flex;flex-direction:column;margin:0 10px 10px;border-radius:26px;overflow:hidden;box-shadow:var(--shadow)}
      .plW{flex:1;min-height:0;display:grid;gap:8px;padding:8px 10px 10px;
        grid-template-areas:"jars" "bowl" "acts" "mine";grid-template-rows:auto minmax(0,1fr) auto auto;grid-template-columns:minmax(0,1fr);justify-items:center;align-items:center}
      .plBowlCell{grid-area:bowl;min-height:0;width:100%;height:100%;display:flex;align-items:center;justify-content:center;position:relative}
      .plJarsCell{grid-area:jars}
      .plActs{grid-area:acts;display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
      .plB{background:rgba(255,251,242,.95);border-radius:20px;box-shadow:0 6px 0 rgba(110,70,30,.2);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:6px 10px;min-width:76px;min-height:66px;font-size:14px;line-height:1.1;color:var(--ink)}
      .plB .e{font-size:30px}
      .plB .pi{width:38px;height:34px;object-fit:contain}
      .plB:active{transform:translateY(4px)}
      .plB.main{background:var(--cat);color:#fff;box-shadow:0 6px 0 color-mix(in srgb,var(--cat) 60%,#000)}
      .plB.go{background:#fff3c4}
      .plMine{grid-area:mine;display:flex;align-items:center;gap:8px;max-width:100%;overflow-x:auto;padding:4px 10px;scrollbar-width:none;background:rgba(255,251,242,.85);border-radius:999px}
      .plMine::-webkit-scrollbar{display:none}
      .plMine .lb{font-size:15px;color:var(--ink2);white-space:nowrap}
      .plSw{flex:0 0 auto;width:64px;height:64px;border-radius:50%;border:4px solid #fff;box-shadow:0 4px 0 rgba(0,0,0,.13);position:relative} /* 44 → 64px (2026-11-09 2라운드) */
      /* 오늘의 색: 아직 못 찾은 색 하나를 목표로 (레시피 방울 = 어떤 물감을 몇 번) */
      .plGoal{position:absolute;left:1%;top:1%;z-index:3;background:rgba(255,250,240,.96);border-radius:22px;box-shadow:0 5px 0 rgba(110,70,30,.18);padding:6px 12px 6px 8px;display:flex;align-items:center;gap:8px;min-height:64px;color:var(--ink)}
      .plGoal .gb{width:30px;height:30px;flex:0 0 auto;border-radius:46% 54% 50% 50%/52% 46% 54% 48%;background:var(--c);box-shadow:inset -4px -5px 0 rgba(0,0,0,.12),0 0 0 3px #fff}
      .plGoal .gn{display:flex;align-items:center;gap:6px;font-size:clamp(15px,1.7vw,20px)}
      /* 색을 잃어버린 친구: 흑백 그림 위에 지금 그릇 색(--now)을 친구 모양대로 곱하기로 입힘 */
      .plPal{position:relative;display:block;width:var(--pal,clamp(76px,13vh,112px));height:var(--pal,clamp(76px,13vh,112px));flex:0 0 auto}
      .plPal .e{position:absolute;inset:0;width:100%;height:100%;filter:grayscale(1) brightness(1.45);transition:filter .8s}
      .plPal i{position:absolute;inset:0;background:var(--now,transparent);mix-blend-mode:multiply;transition:background .5s,opacity .8s;
        -webkit-mask:var(--m) center/contain no-repeat;mask:var(--m) center/contain no-repeat}
      .plPal.on .e{filter:none}
      .plPal.on i{opacity:0}
      .plBowlCell>.plPal{position:absolute;left:50%;top:50%;--pal:min(46vh,46vw,300px);margin:calc(var(--pal) / -2) 0 0 calc(var(--pal) / -2);z-index:6;pointer-events:none;filter:drop-shadow(0 10px 8px rgba(80,50,20,.35));animation:plPal 2.4s ease-in-out both}
      @keyframes plPal{0%{transform:scale(.2);opacity:0}18%{transform:scale(1);opacity:1}40%{transform:scale(1) rotate(-6deg)}55%{transform:scale(1.08) rotate(6deg)}70%{transform:scale(1) rotate(-6deg)}85%{transform:scale(1.04);opacity:1}100%{transform:scale(.3);opacity:0}}
      .psJar.call .tb{animation:plCall .6s ease-in-out 4}
      @keyframes plCall{50%{transform:translateX(-50%) translateY(-14%) rotate(180deg) scale(1.12)}}
      .plGoal .gt{display:flex;flex-direction:column;align-items:flex-start;gap:3px;font-size:13px;line-height:1}
      .plGoal .dxRec i{width:15px;height:19px}
      .plGoal.done{animation:popBig .6s}
      .plGoal.done .gb::after{content:"✓";display:flex;align-items:center;justify-content:center;width:100%;height:100%;color:#fff;font-size:22px;text-shadow:0 2px 0 rgba(0,0,0,.25)}
      .plSw.new{animation:popBig .5s}
      .plName{position:absolute;left:50%;top:2%;transform:translateX(-50%);background:#fffaf0;border-radius:999px;padding:6px 18px;font-size:clamp(20px,2.8vw,28px);box-shadow:0 5px 0 rgba(110,70,30,.18);display:none;align-items:center;gap:8px;white-space:nowrap;z-index:4}
      .plName.on{display:flex;animation:popIn .35s}
      .plName i{display:inline-block;width:1em;height:1em;border-radius:50%;box-shadow:inset -3px -4px 0 rgba(0,0,0,.12)}
      .plFly{position:fixed;z-index:80;width:60px;height:60px;border-radius:50%;border:4px solid #fff;pointer-events:none;transition:transform .7s cubic-bezier(.5,0,.6,1),opacity .7s}
      .plJarsCell .psJars{background:rgba(255,251,242,.55);border-radius:22px;padding:6px 8px 8px}
      @media (orientation:landscape) and (min-height:500px){
        .plW{grid-template-areas:"jars bowl acts" "mine mine mine";grid-template-columns:auto minmax(0,1fr) auto;grid-template-rows:minmax(0,1fr) auto;padding:10px 16px 10px;gap:12px}
        .plJarsCell .psJars{display:grid;grid-template-columns:repeat(2,auto);gap:4px 6px}
        .plJarsCell .psJar{width:clamp(64px,7.8vh,82px);height:clamp(84px,12vh,112px)} /* 64px 이상 (2026-11-09 2라운드) */
        .plActs{display:grid;grid-template-columns:repeat(2,auto)}
        /* 글을 못 읽어도 그림으로 고르게: 그림을 크게 (2026-12-25, 34px → 46px) */
        .plB{min-width:104px;min-height:92px;font-size:15.5px;gap:3px}
        .plB .e{font-size:46px}
        .plB .pi{width:58px;height:48px}
      }
      @media (orientation:portrait) and (max-width:480px){
        .plStage{margin:0 6px 6px}
        .plW{padding:6px 6px 8px;gap:6px}
        .plJarsCell{max-width:100%}
        .plGoal{--pal:58px;left:0;top:0;padding:4px 10px 4px 6px;gap:6px}
        .plName{left:auto;right:4px;transform:none}
        .plJarsCell .psJars{flex-wrap:nowrap;gap:4px}
        .plJarsCell .psJar{width:clamp(52px,16.5vw,64px);height:86px;flex:0 0 auto} /* 390px 폰에서 64px */
        .plJarsCell .psJar .jn{left:-3px;right:-3px;font-size:13px}
        /* (2026-11-08) 한 줄 5개(59px) → 3칸씩 2줄, 모두 64px 이상 */
        .plActs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;max-width:100%;width:100%}
        .plB{min-width:0;min-height:66px;padding:6px 2px;font-size:12.5px;word-break:keep-all;white-space:nowrap}
        .plB .pi{width:32px;height:28px}
      }
      @media (orientation:landscape) and (max-height:500px){
        .plStage{margin:0 8px 6px}
        .plGoal{--pal:52px;left:0;top:0;padding:3px 8px 3px 5px;gap:5px}
        .plW{grid-template-areas:"bowl jars" "bowl acts" "bowl mine";grid-template-columns:minmax(0,1fr) auto;grid-template-rows:auto auto auto;align-content:center;padding:4px 10px 6px;gap:6px 12px}
        .plBowlCell{grid-row:1/4;align-self:stretch}
        .plJarsCell .psJars{flex-wrap:nowrap;gap:4px;padding:4px 6px 6px}
        .plJarsCell .psJar{width:64px;height:min(22vh,86px)} /* (2026-11-09) 물감 통·단추 64px 이상 */
        .plJarsCell .psJar .jn{font-size:12px}
        .plActs{flex-wrap:nowrap;gap:5px}
        .plB{min-width:66px;min-height:66px;font-size:12px;padding:4px 5px}
        .plB .e{font-size:24px}
        .plB .pi{width:30px;height:26px}
        .plMine{justify-self:stretch}
      }
      /* 도감 */
      .dxPanel{position:absolute;inset:0;z-index:30;background:#fff8ec;display:none;flex-direction:column;padding:max(10px,env(safe-area-inset-top)) max(16px,env(safe-area-inset-right)) max(16px,env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left))} /* 아이폰 시계 줄 아래로 */
      .dxPanel.on{display:flex;animation:enter .3s}
      .dxHead{display:flex;align-items:center;gap:12px;font-size:clamp(20px,2.8vw,28px);padding:4px 4px 10px}
      .dxHead .sp{flex:1}
      .dxHead .btn{min-height:64px} /* '실험실로' 50 → 64px */
      .dxGrid{flex:1;overflow-y:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:12px;align-content:start}
      .dxC{background:#fff;border-radius:22px;padding:10px 6px 8px;display:flex;flex-direction:column;align-items:center;gap:4px;box-shadow:0 5px 0 rgba(110,70,30,.1);border:3px dashed #eadfcd}
      .dxC.got{border:3px solid #fff}
      .dxBlob{width:64px;height:64px;border-radius:46% 54% 50% 50%/52% 46% 54% 48%;background:#f1ebe0;display:flex;align-items:center;justify-content:center;font-size:28px;color:#c9bca6;box-shadow:inset -5px -6px 0 rgba(0,0,0,.08)}
      .dxTop{display:flex;align-items:center;justify-content:center;gap:4px}
      .dxTop .dxBlob{width:48px;height:48px;flex:0 0 auto}
      .dxTop>.e{width:48px;height:48px}
      .dxTop>.e.gray{filter:grayscale(1) opacity(.55)}
      .dxC b{font-weight:400;font-size:17px}
      .dxC small{font-size:12px;color:var(--ink2)}
      .dxRec{display:flex;gap:2px;align-items:center;min-height:16px}
      .dxRec i{width:12px;height:15px;border-radius:50% 50% 50% 50%/60% 60% 40% 40%;background:var(--c);box-shadow:inset -2px -2px 0 rgba(0,0,0,.12),0 0 0 1.5px #fff}
    `);
    const stage = U.el("div", "plStage");
    const W = U.el("div", "plW");
    const bowlCell = U.el("div", "plBowlCell");
    const jarsCell = U.el("div", "plJarsCell");
    const acts = U.el("div", "plActs");
    const mine = U.el("div", "plMine");
    const nameTag = U.el("div", "plName");
    W.append(bowlCell, jarsCell, acts, mine);
    stage.appendChild(W);
    ctx.body.appendChild(stage);
    const bg = P.stageBg(stage);
    Object.assign(ctx, { W, bowlCell, mine, nameTag });

    const studio = P.studio({
      ctx,
      capacity: 60,
      tilt: TILT,
      onPour: () => {
        ctx.changed = true;
        nameTag.classList.remove("on");
        ctx.hint(() => studio.bowl.cv, "숟가락으로 빙글빙글 저어 봐요!");
      },
      onStir: () => {},
    });
    ctx.studio = studio;
    jarsCell.appendChild(studio.jarsEl);
    const goalEl = U.el("button", "plGoal");
    bowlCell.append(studio.bowlEl, nameTag, goalEl);
    ctx.goalEl = goalEl;
    goalEl.addEventListener("click", () => {
      KP.audio.sfx("tap2");
      U.replay(goalEl, "jump");
      if (!ctx.goal) return;
      KP.voice.say((ctx.PALS[ctx.goal] ? ctx.PALS[ctx.goal][1] + "! " : "") + ctx.goal + " 만들어 봐요!");
      this.callJar(ctx);
    });

    const img = (f) => '<img class="pi" alt="" draggable="false" src="' + P.ART + f + '">';
    const mk = (icon, label, cls = "") => U.btn(icon + "<span>" + label + "</span>", "plB " + cls);
    const bKeep = mk(KP.E("🫙"), "내 물감에 담기", "main");
    const bGo = mk(img("brush.png"), "칠하러 가기", "go");
    const bDrain = mk(img("cloth.png"), "비우기");
    const bDex = mk(KP.E("📖"), "색깔 도감");
    const bDecal = mk(KP.E("🦋"), "데칼코마니");
    acts.append(bKeep, bGo, bDrain, bDex, bDecal);
    Object.assign(ctx, { bKeep, bGo, bDrain });

    // 비우기: 실수로 톡 쳐서 애써 섞은 물감이 사라지지 않게 '꾹(0.6초)' 눌러야 비워짐 (데칼코마니 새 종이와 같은 방식)
    const drain = async () => {
      if (studio.bowl.volume() < 0.05) return KP.voice.say("그릇이 벌써 비어 있어요!");
      nameTag.classList.remove("on");
      KP.voice.say("쏴아! 그릇을 비웠어요.");
      await studio.drain();
      ctx.lastName = null;
      ctx.changed = false;
      this.saveBowl(ctx);
      this.jarHint(ctx);
    };
    KP.hold(bDrain, 600, drain, () => KP.audio.sfx("tick"));
    let drainDownAt = 0;
    bDrain.addEventListener("pointerdown", () => (drainDownAt = performance.now()));
    bDrain.addEventListener("click", () => {
      // 짧게 톡 누른 경우만 안내 (꾹 눌러 비운 뒤의 click 은 무시)
      if (performance.now() - drainDownAt < 550 && studio.bowl.volume() >= 0.05) KP.voice.say("꾹 누르고 있어요");
    });
    bKeep.addEventListener("click", () => this.keep(ctx));
    bGo.addEventListener("click", () => this.goPaint(ctx));
    bDex.addEventListener("click", () => this.openDex(ctx));
    bDecal.addEventListener("click", () => {
      KP.audio.sfx("open");
      if (KP.GAMES.decal) KP.open("decal");
    });

    // 도감 화면
    const dx = U.el("div", "dxPanel");
    ctx.root.appendChild(dx);
    ctx.dx = dx;

    // 크기 맞추기 + 배경의 팔레트 접시를 그릇 밑에
    ctx.fitBowl = () => {
      const r = { width: bowlCell.offsetWidth, height: bowlCell.offsetHeight }; // 열리는 움직임(0.96배) 중에 재도 진짜 크기로
      const meterH = 36;
      studio.fit(Math.min(r.width * 0.96, (r.height - meterH - 8) / TILT, 760));
      requestAnimationFrame(ctx.alignBg);
    };
    // 그릇 자리가 바뀌었을 때만 배경 다시 맞춤 (글꼴·스크롤 막대 등으로 늦게 바뀌는 것도 잡게 반복에서 가끔 확인)
    let bgKey = "";
    ctx.alignBg = () => {
      const b = studio.bowl.cv.getBoundingClientRect(),
        s = stage.getBoundingClientRect();
      const key = [b.left - s.left, b.top - s.top, b.width, s.width, s.height].map(Math.round).join();
      if (key === bgKey) return;
      bgKey = key;
      bg.align(b, s);
    };
    addEventListener("resize", () => ctx._active && requestAnimationFrame(ctx.fitBowl));
  },

  start(ctx) {
    ctx.dx.classList.remove("on");
    ctx._pick = false;
    ctx.nameTag.classList.remove("on");
    ctx.studio.setEnabled(true);
    ctx.studio.bowl.load(KP.store.get("lab:bowl", null));
    ctx.lastName = KP.store.get("lab:lastName", null);
    ctx.changed = false;
    this.renderMine(ctx);
    this.setGoal(ctx, KP.store.get("lab:goal", null));
    requestAnimationFrame(() => {
      ctx.fitBowl();
      let checkT = 0,
        stirTold = 0,
        saveT = 0;
      ctx.loop((dt, now) => {
        ctx.studio.tick(dt);
        checkT += dt;
        saveT += dt;
        if (saveT > 4) {
          saveT = 0;
          this.saveBowl(ctx);
        }
        if (checkT < 0.3) return;
        checkT = 0;
        ctx.alignBg();
        this.tintPal(ctx);
        const st = ctx.studio.state,
          bowl = ctx.studio.bowl;
        const vol = bowl.volume();
        if (vol < 0.6) return;
        // 부은 뒤 가만히 있으면 젓기 안내
        if (ctx.changed && st.even < 0.78 && now - st.lastPourAt > 2600 && now - st.lastStirAt > 2600 && now - stirTold > 9000) {
          stirTold = now;
          KP.voice.say("숟가락으로 빙글빙글 저어 봐요!", { queue: true }); // 줄 세움: 목표 안내 같은 앞 말을 자르지 않게
        }
        // 다 섞이면 색 이름 / 새 색깔 발견
        if (st.even >= 0.8 && ctx.changed && now - st.lastPourAt > 600) {
          ctx.changed = false;
          this.announce(ctx);
        }
      });
    });
    ctx.say(
      (ctx.studio.bowl.volume() > 0.5 ? "만들던 물감이 그대로 있어요! 더 넣거나 저어 봐요." : "물감 통을 눌러서 그릇에 넣고, 손가락으로 빙글빙글 저어 봐요!") +
        " " + ctx.goal + " 만들어 봐요!"
    );
    this.jarHint(ctx);
  },
  /** 목표 색으로 가려면 다음에 넣을 물감 (없으면 null = 비우고 다시) */
  nextJar(ctx) {
    const P = KP.paint,
      g = ctx.goal && P.named(ctx.goal);
    if (!g) return null;
    const b = P.advise(ctx.studio.bowl.total(), g.v, g.rgb, 9, ctx.studio.bowl.capacity);
    return b ? b.id : null;
  },
  jarHint(ctx) {
    // 지금 그릇으로는 못 만드는 색이면 비우기부터
    if (ctx.goal && ctx.studio.bowl.volume() > 0.5 && this.nextJar(ctx) == null) return ctx.hint(() => ctx.bDrain, "비우고 다시 해 볼까요?");
    ctx.hint(() => {
      const id = this.nextJar(ctx);
      return ctx.studio.jar(id == null ? 1 : id);
    }, "물감 통을 눌러 봐요!", { answer: true });
  },
  /** 넣을 물감 통이 콩콩 */
  callJar(ctx) {
    const id = this.nextJar(ctx);
    const j = id == null ? null : ctx.studio.jar(id);
    if (j) {
      KP.u.replay(j, "call");
      ctx.after(2600, () => j.classList.remove("call"));
      ctx._hinted = true; // 넣을 통을 짚어 줬으니 손가락 힌트처럼 이 판은 열쇠 별 없음
    }
    return id;
  },
  /** 색 친구 그림 (흑백 + 지금 색) */
  palEl(ctx, name) {
    const p = ctx.PALS[name];
    if (!p || !KP.esrc(p[0])) return "";
    return '<span class="plPal" style="--m:url(&quot;' + new URL(KP.esrc(p[0]), document.baseURI).href + '&quot;)">' + KP.E(p[0]) + "<i></i></span>";
  },
  /** 목표 친구를 지금 그릇 색으로 물들임 */
  tintPal(ctx) {
    const b = ctx.studio.bowl,
      c = b.volume() > 0.3 && b.color();
    const hex = c ? KP.paint.hex(c) : "transparent";
    if (hex === ctx.nowHex) return;
    ctx.nowHex = hex;
    ctx.goalEl.style.setProperty("--now", hex);
  },
  stop(ctx) {
    this.saveBowl(ctx);
  },
  saveBowl(ctx) {
    const b = ctx.studio.bowl;
    KP.store.set("lab:bowl", b.volume() > 0.01 ? b.save() : null);
    KP.store.set("lab:lastName", ctx.lastName || null);
  },

  /** 오늘의 색(목표) 정하기: 아직 못 찾은 도감 색 중 레시피가 쉬운 것부터. 다 찾았으면 아무 색이나(직전 것 빼고) */
  setGoal(ctx, name, avoid) {
    const P = KP.paint;
    const all = P.NAMES.filter((x) => x.dex);
    let g = all.find((x) => x.n === name);
    if (!g) {
      const dex = P.dex();
      const cost = (x) => x.v.reduce((a, b) => a + b, 0) + x.v.filter((b) => b > 0).length * 2;
      const left = all.filter((x) => !dex[x.n]).sort((a, b) => cost(a) - cost(b));
      g = left[0] || KP.u.pick(all.filter((x) => x.n !== name && x.n !== ctx.goal && x.n !== avoid));
    }
    ctx.goal = g.n;
    KP.store.set("lab:goal", g.n);
    const m = Math.min(...g.v.filter((x) => x > 0));
    let h = "";
    g.v.forEach((x, i) => {
      const n = Math.min(4, Math.round(x / m));
      for (let k = 0; k < n; k++) h += '<i style="--c:' + P.BASE[i].hex + '"></i>';
    });
    ctx.goalEl.classList.remove("done");
    ctx.goalEl.style.setProperty("--c", g.hex);
    ctx.goalEl.innerHTML = this.palEl(ctx, g.n) + '<span class="gt"><span class="gn"><span class="gb"></span>' + g.n + '</span><span class="dxRec">' + h + "</span></span>";
  },

  /** 다 섞였을 때 */
  async announce(ctx) {
    const U = KP.u,
      P = KP.paint;
    const c = ctx.studio.bowl.color();
    if (!c) return;
    const nm = P.nameOf(c);
    const hex = P.hex(c);
    ctx.nameTag.innerHTML = '<i style="background:' + hex + '"></i>' + nm.n + "!";
    ctx.nameTag.classList.add("on");
    const isNew = P.discover(nm.n);
    ctx.hint(() => ctx.bKeep, "마음에 들면 내 물감에 담아요!");
    if (ctx.goal && nm.n === ctx.goal) {
      // 🎯 오늘의 색을 만들었음 → 축하, 다음 목표
      // (2026-11-09 콜드 리뷰) 다음 목표가 나오기 전(축하·4초)에 물감을 더 부어 같은 색이 또 나와도 두 번 축하하지 않게 목표를 비워 둠
      const made = ctx.goal;
      ctx.goal = null;
      KP.store.set("lab:goal", null); // 축하 중에 나가도 다음엔 새 목표
      ctx.goalEl.classList.add("done");
      KP.audio.sfx("levelup");
      ctx.lastName = nm.n;
      // 친구가 그릇 위로 크게 나와 제 색을 찾고 춤춤
      const pal = KP.esrc((ctx.PALS[made] || [""])[0]) && ctx.PALS[made];
      const sess = ctx._session;
      if (pal) {
        ctx.hint(null);
        const card = ctx.goalEl.querySelector(".plPal");
        if (card) card.classList.add("on");
        const t = U.el("div", "", this.palEl(ctx, made)).firstChild;
        t.style.setProperty("--now", hex);
        ctx.bowlCell.appendChild(t);
        setTimeout(() => t.classList.add("on"), 700);
        setTimeout(() => t.remove(), 2400);
        await Promise.all([ctx.wait(2300), KP.voice.say(pal[1] + "! 친구가 색을 찾았어요! 고마워요!")]);
        if (!ctx._active || ctx._session !== sess) return;
      }
      const ok = await ctx.win({ msg: "와, 똑같아요! " + nm.n + "! 됐어요!", big: true });
      if (!ok || !ctx._active) return;
      const me = ctx.goalEl;
      if (isNew) KP.voice.say(nm.n + "! 도감에 생겼어요! 마음에 들면 내 물감에 담아요.");
      ctx.after(isNew ? 4200 : 1200, () => {
        if (ctx.goal || me !== ctx.goalEl) return; // 그사이 다시 시작해 새 목표가 정해졌으면 그대로
        this.setGoal(ctx, null, made);
        KP.u.replay(ctx.goalEl, "pop");
        KP.voice.say(this.goalLine(ctx));
        this.jarHint(ctx);
      });
      return;
    }
    if (isNew) {
      KP.audio.sfx("levelup");
      await ctx.win({ msg: "새 색깔 발견! " + nm.n + "!", big: true });
      if (ctx._active) KP.voice.say(nm.n + "! 도감에 생겼어요! 마음에 들면 내 물감에 담아요."); // 색 이름 + 공용 조각 → 자연 음성 (2026-11-09)
    } else if (nm.n !== ctx.lastName) {
      KP.audio.sfx("sparkle");
      KP.voice.say(nm.n + "! 됐어요!", { queue: true }); // 줄 세움: 방금 나온 안내("먼저 물감을 넣어 봐요!" 등)를 자르지 않게
    }
    ctx.lastName = nm.n;
    if (ctx._active && ctx.goal) this.helpNext(ctx);
  },
  /** 새 목표를 알리는 말 */
  goalLine(ctx) {
    const p = ctx.PALS[ctx.goal];
    return (p ? p[1] + "! 친구가 색을 잃어버렸어요! " : "") + ctx.goal + " 만들어 봐요!";
  },
  /** 다 섞였는데 목표 색이 아님 → 무엇을 더 넣을지 알려 줌 (앞 말이 끝난 뒤). 되돌릴 수 없으면 비우기 */
  helpNext(ctx) {
    const P = KP.paint;
    ctx.after(1500, () => {
      if (!ctx.goal || ctx.changed || KP.celebrating) return; // 그사이 물감을 더 넣었으면 그만
      const id = this.callJar(ctx);
      if (id != null) KP.voice.say(P.BASE[id].n + "! 조금 더 넣어 봐요!", { queue: true });
      else {
        KP.u.replay(ctx.bDrain, "jump");
        KP.voice.say("비우고 다시 해 볼까요?", { queue: true });
      }
      this.jarHint(ctx);
    });
  },

  /** 내 물감에 담기 */
  keep(ctx) {
    const U = KP.u,
      P = KP.paint;
    const st = ctx.studio.state,
      bowl = ctx.studio.bowl;
    if (bowl.volume() < 0.5) return ctx.miss(ctx.bKeep, "먼저 물감을 넣어 봐요!", { soft: true });
    if (st.even < 0.7) return ctx.miss(ctx.bKeep, "먼저 빙글빙글 섞어 볼까요?", { soft: true });
    const tot = bowl.total(),
      c = bowl.color(),
      hex = P.hex(c),
      nm = P.nameOf(c).n;
    P.saveMine(hex, nm, tot);
    ctx.keptHex = hex;
    // 그릇에서 물감 통으로 날아가는 연출
    const a = bowl.cv.getBoundingClientRect();
    const fly = U.el("div", "plFly");
    fly.style.background = hex;
    fly.style.left = a.left + a.width / 2 - 30 + "px";
    fly.style.top = a.top + a.height / 2 - 30 + "px";
    document.body.appendChild(fly);
    this.renderMine(ctx, hex);
    const t = ctx.mine.querySelector(".plSw");
    const b = t ? t.getBoundingClientRect() : { left: 0, top: 0, width: 0, height: 0 };
    requestAnimationFrame(() => {
      fly.style.transform = "translate(" + (b.left + b.width / 2 - a.left - a.width / 2) + "px," + (b.top + b.height / 2 - a.top - a.height / 2) + "px) scale(.6)";
      fly.style.opacity = ".6";
    });
    setTimeout(() => fly.remove(), 750);
    KP.audio.sfx("sticker");
    KP.voice.say(nm + "! 내 물감 통에 담았어요! 그림 그릴 때 쓸 수 있어요.");
    U.replay(ctx.bGo, "jump");
    ctx.hint(() => ctx.bGo, "칠하러 가요!");
  },

  /** 🖌️ 칠하러 가기: 색칠 공방을 열고 방금(또는 마지막에) 담은 내 물감을 골라 둠 */
  goPaint(ctx) {
    const P = KP.paint;
    const list = P.mine();
    if (!list.length) return ctx.miss(ctx.bGo, "먼저 내 물감에 담아요!", { soft: true });
    this.saveBowl(ctx);
    P.pick(ctx.keptHex && list.some((m) => m.hex === ctx.keptHex) ? ctx.keptHex : list[0].hex);
    KP.audio.sfx("open");
    if (KP.GAMES.zoopaint) KP.open("zoopaint");
  },

  renderMine(ctx, newHex) {
    const U = KP.u,
      P = KP.paint;
    const list = P.mine();
    ctx.mine.innerHTML = '<span class="lb">' + KP.E("🎨") + " 내 물감</span>";
    if (!list.length) {
      ctx.mine.appendChild(U.el("span", "lb", "· 아직 없어요. 섞어서 담아 봐요!"));
      return;
    }
    list.forEach((m) => {
      const s = U.el("button", "plSw" + (m.hex === newHex ? " new" : ""));
      s.style.background = m.hex;
      s.addEventListener("click", () => {
        KP.audio.sfx("tap2");
        KP.voice.say(m.n || "내 물감");
        U.replay(s, "jump");
      });
      // 어른용: 꾹 누르면 지우기
      KP.hold(s, 1500, () => {
        P.delMine(m.hex);
        this.renderMine(ctx);
        KP.toast("물감을 지웠어요");
      });
      ctx.mine.appendChild(s);
    });
  },

  /** 색깔 도감 — 못 찾은 색은 레시피 방울(물감 색 점)로 힌트 */
  openDex(ctx) {
    const U = KP.u,
      P = KP.paint;
    KP.audio.sfx("open");
    const dex = P.dex();
    const all = P.NAMES.filter((x) => x.dex);
    const got = all.filter((x) => dex[x.n]).length;
    const dx = ctx.dx;
    dx.innerHTML = "";
    const head = U.el("div", "dxHead", KP.E("📖") + "<span>색깔 도감</span><span class=\"sp\"></span><b style=\"font-weight:400\">" + got + " / " + all.length + "</b>");
    const close = U.btn(KP.ui("undo", "↩️") + " 실험실로", "btn");
    close.addEventListener("click", () => {
      KP.audio.sfx("back");
      dx.classList.remove("on");
    });
    head.appendChild(close);
    const grid = U.el("div", "dxGrid");
    const recipe = (v) => {
      const m = Math.min(...v.filter((x) => x > 0));
      let h = "";
      v.forEach((x, i) => {
        const n = Math.min(4, Math.round(x / m));
        for (let k = 0; k < n; k++) h += '<i style="--c:' + P.BASE[i].hex + '"></i>';
      });
      return '<span class="dxRec">' + h + "</span>";
    };
    all.forEach((x, i) => {
      const has = dex[x.n];
      const c = U.el("button", "dxC" + (has ? " got" : ""));
      c.style.animation = "cardIn .4s backwards";
      c.style.animationDelay = i * 25 + "ms";
      c.innerHTML =
        '<span class="dxTop"><span class="dxBlob" style="' + (has ? "background:" + x.hex : "") + '">' + (has ? "" : "?") + "</span>" + (ctx.PALS[x.n] ? KP.E(ctx.PALS[x.n][0], has ? "" : "gray") : "") + "</span><b>" + x.n + "</b>" + (has ? "<small>" + has + "</small>" : recipe(x.v));
      c.addEventListener("click", () => {
        U.replay(c, has ? "jump" : "wrong");
        if (has) return KP.voice.say(x.n + "! 찾았다!"); // 날짜는 화면에만
        // 못 찾은 색을 고르면 그 색에 도전 (실험실로 돌아감)
        if (ctx._pick) return;
        ctx._pick = true;
        KP.audio.sfx("select");
        ctx.after(500, () => {
          ctx._pick = false;
          if (!dx.classList.contains("on")) return;
          dx.classList.remove("on");
          this.setGoal(ctx, x.n);
          U.replay(ctx.goalEl, "pop");
          ctx.say(this.goalLine(ctx));
          this.jarHint(ctx);
        });
      });
      grid.appendChild(c);
    });
    dx.append(head, grid);
    dx.classList.add("on");
    KP.voice.say("색깔 도감이에요!"); // 몇 가지 찾았는지는 화면에만(숫자 문장은 자연 음성이 없음)
  },
});
