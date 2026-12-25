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
