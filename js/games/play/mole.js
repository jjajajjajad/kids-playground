/* 두더지 잡기 — 잔디 정원의 흙구멍에서 두더지가 쏙! 망치로 콩!
   - 맞으면 '콩!' + 눈이 빙글빙글 + 별이 빙글빙글 돌며 쏙 들어감
   - 가끔 보너스 친구(토끼·개구리·병아리)가 나옴 → +3
   - 빈 구멍을 눌러도 벌 없음(흙만 폴폴) / 10마리마다 축하
   - 10마리마다 '이번 판'이 바뀜(ctx.SETS): 보통 → 대왕 두더지(5번 콩!) → 줄줄이(구멍 차례로 쏙쏙) → 친구들이 많이.
     배경도 낮 → 노을 → 밤 → 눈밭 (예전엔 3판째부터 똑같은 화면·똑같은 동작이라 지루했음)
   1단계: 구멍 4개·느리게 / 2단계: 6개 / 3단계: 9개·빠르게 + '모자 쓴 두더지는 쉿!'(누르면 모자가 날아가고 가벼운 틀림, 그냥 두면 👍)
   - 모자는 3단계에만 나옴(예전엔 꾸밈으로 1·2단계에도 30%) → 3단계 '골라 누르기' 규칙과 헷갈리지 않게 */
"use strict";
KP.game({
  id: "mole",
  icon: "🐹",
  name: "두더지 잡기",
  cat: "play",
  levels: 3,
  score: "🔨",
  setup(ctx) {
    const U = KP.u,
      A = KP.audio;
    KP.css("mole", `
      .ml-field{flex:1;min-height:0;position:relative;margin:0 12px 12px;border-radius:24px;overflow:hidden;box-shadow:var(--shadow);
        background:repeating-linear-gradient(100deg,rgba(255,255,255,.07) 0 40px,rgba(0,0,0,0) 40px 80px),radial-gradient(120% 90% at 50% 10%,#9be36f,#5cbf4a 70%,#4aa83d);
        display:flex;align-items:center;justify-content:center}
      .ml-field.t1{background:repeating-linear-gradient(100deg,rgba(255,255,255,.07) 0 40px,rgba(0,0,0,0) 40px 80px),linear-gradient(180deg,#ffc58a,#e9b25c 45%,#a9b04a)}
      .ml-field.t2{background:radial-gradient(circle at 20% 22%,#fff 0 2px,transparent 3px) 0 0/130px 110px,radial-gradient(circle at 70% 60%,#ffeaa0 0 2px,transparent 3px) 0 0/170px 150px,linear-gradient(180deg,#2c3a78,#2f5a72 55%,#2f6b4a)}
      .ml-field.t3{background:radial-gradient(circle at 30% 30%,#fff 0 4px,transparent 5px) 0 0/90px 80px,linear-gradient(180deg,#bfe0f7,#e6f3fb 50%,#cfe4f2)}
      /* 대왕 두더지: 한 칸(ml-cell)을 크게 키워 가운데에 */
      .ml-king{position:absolute;inset:0;z-index:7;display:flex;align-items:center;justify-content:center;pointer-events:none;visibility:hidden}
      .ml-king.on{visibility:visible;animation:ml-kin .4s cubic-bezier(.2,1.5,.4,1)}
      /* 대왕의 망치·글자·별은 미리 만들어 숨겨 두고, 때릴 때 켜기만 함 */
      .ml-king .ml-ham,.ml-king .ml-kong,.ml-king .ml-stars{visibility:hidden;animation:none}
      .ml-king .ml-stars i{animation:none}
      .ml-king .ml-ham.on{visibility:visible;animation:ml-ham .5s ease-out forwards}
      .ml-king .ml-kong.on{visibility:visible;animation:ml-kong .8s cubic-bezier(.2,1.6,.4,1) forwards}
      .ml-king .ml-stars.on{visibility:visible;animation:ml-fade 1s forwards}
      .ml-king .ml-stars.on i{animation:ml-orbit .7s linear infinite;animation-delay:var(--dl)}
      .ml-king canvas{width:1em;height:1em;display:block}
      .ml-crown canvas{margin:0 auto}
      @keyframes ml-kin{from{transform:scale(.3)}}
      .ml-king .ml-cell{pointer-events:auto;margin-top:calc(var(--cs)*.14)}
      .ml-king .ml-cell.bonk .ml-body{animation:ml-squash .3s}
      .ml-crown{position:absolute;left:25%;right:25%;top:-24%;font-size:calc(var(--cs)*.3);line-height:1;text-align:center}
      .ml-field.boss .ml-grid{opacity:.35;transition:opacity .3s}
      .ml-deco{position:absolute;font-size:clamp(24px,3.6vw,36px);pointer-events:none;opacity:.95}
      .ml-grid{display:grid;grid-template-columns:repeat(var(--cols),var(--cs));grid-auto-rows:var(--cs);gap:calc(var(--cs)*.06);position:relative;z-index:1}
      .ml-cell{position:relative;width:var(--cs);height:var(--cs);cursor:pointer}
      .ml-hole{position:absolute;left:8%;right:8%;top:58%;height:28%;border-radius:50%;background:radial-gradient(ellipse at 50% 40%,#2b1a0e 0 55%,#4a2f1a 75%,#6b4628 100%);
        box-shadow:inset 0 6px 10px rgba(0,0,0,.5)}
      .ml-win{position:absolute;left:0;right:0;top:-12%;height:84%;overflow:hidden;pointer-events:none;border-radius:0 0 50% 50%/0 0 22% 22%}
      .ml-mole{position:absolute;left:18%;right:18%;bottom:0;height:78%;transform:translateY(105%);transition:transform .2s cubic-bezier(.3,1.4,.6,1)}
      .ml-cell.up .ml-mole{transform:translateY(8%)}
      .ml-cell.hit .ml-mole{transition:transform .35s ease-in .55s}
      .ml-body{position:absolute;inset:0;border-radius:50% 50% 38% 38%/62% 62% 38% 38%;background:radial-gradient(circle at 38% 28%,#b98a5e,#8a5c38 60%,#6d4528);
        box-shadow:inset -6px -8px 12px rgba(0,0,0,.18)}
      .ml-belly{position:absolute;left:22%;right:22%;top:52%;bottom:-10%;border-radius:50%;background:#e6c49a}
      .ml-eye{position:absolute;top:26%;width:12%;height:13%;border-radius:50%;background:#2a1a10}
      .ml-eye::after{content:"";position:absolute;left:22%;top:18%;width:38%;height:38%;border-radius:50%;background:#fff}
      .ml-eye.l{left:27%}.ml-eye.r{right:27%}
      .ml-x{position:absolute;top:21%;font-size:calc(var(--cs)*.13);line-height:1;color:#2a1a10;display:none}
      .ml-x.l{left:24%}.ml-x.r{right:24%}
      .ml-nose{position:absolute;left:39%;right:39%;top:39%;height:13%;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ffd0dc,#ff7b9c 60%,#e2557a)}
      .ml-cheek{position:absolute;top:43%;width:14%;height:9%;border-radius:50%;background:rgba(255,120,140,.45)}
      .ml-cheek.l{left:15%}.ml-cheek.r{right:15%}
      .ml-teeth{position:absolute;left:44%;right:44%;top:53%;height:8%;background:#fff;border-radius:0 0 4px 4px;box-shadow:0 0 0 1px rgba(0,0,0,.08)}
      .ml-paw{position:absolute;bottom:22%;width:20%;height:13%;border-radius:50%;background:#f0b8a0;box-shadow:inset 0 -3px 0 rgba(0,0,0,.08)}
      .ml-paw.l{left:4%}.ml-paw.r{right:4%}
      .ml-hat{position:absolute;left:14%;right:14%;top:-14%;height:30%;border-radius:50% 50% 12% 12%;background:linear-gradient(#ff7a8a,#e2405a);box-shadow:inset 0 -6px 0 rgba(0,0,0,.14);display:none;transition:transform .5s ease-out,opacity .5s}
      .ml-hat::before{content:"";position:absolute;left:-16%;right:-16%;bottom:-8%;height:26%;border-radius:999px;background:#c92c48}
      .ml-hat::after{content:"";position:absolute;left:0;right:0;bottom:22%;height:20%;background:#fff;opacity:.9}
      .ml-cell.hat .ml-hat{display:block}
      .ml-cell.hatoff .ml-hat{transform:translate(70%,-160%) rotate(50deg);opacity:0}
      .ml-ok{position:absolute;left:50%;top:-6%;font-size:calc(var(--cs)*.26);line-height:1;pointer-events:none;z-index:6;animation:ml-kong 1s forwards}
      .ml-cell.dizzy .ml-eye{display:none}.ml-cell.dizzy .ml-x{display:block}
      .ml-cell.dizzy .ml-body{animation:ml-squash .4s}
      @keyframes ml-squash{30%{transform:scale(1.15,.8)}}
      .ml-friend{position:absolute;inset:0;display:none;align-items:flex-end;justify-content:center;font-size:calc(var(--cs)*.56);line-height:1}
      .ml-cell.friend .ml-friend{display:flex}.ml-cell.friend .ml-body,.ml-cell.friend .ml-belly,.ml-cell.friend .ml-eye,.ml-cell.friend .ml-nose,.ml-cell.friend .ml-cheek,.ml-cell.friend .ml-teeth,.ml-cell.friend .ml-paw,.ml-cell.friend .ml-hat{display:none}
      .ml-lip{position:absolute;left:2%;right:2%;top:70%;height:22%;border-radius:50%;background:radial-gradient(ellipse at 50% 20%,#a27248,#7b5131 70%);pointer-events:none;
        box-shadow:0 5px 0 rgba(0,0,0,.12)}
      .ml-lip::before{content:"";position:absolute;left:10%;right:10%;top:12%;height:30%;border-radius:50%;background:rgba(255,255,255,.12)}
      .ml-ham{position:absolute;width:calc(var(--cs)*.62);height:calc(var(--cs)*.62);left:38%;top:-30%;font-size:calc(var(--cs)*.62);line-height:1;pointer-events:none;z-index:5;
        transform-origin:85% 85%;animation:ml-ham .5s ease-out forwards}
      @keyframes ml-ham{0%{transform:rotate(55deg);opacity:1}35%{transform:rotate(-18deg)}55%{transform:rotate(-8deg)}85%{opacity:1}100%{transform:rotate(-8deg);opacity:0}}
      .ml-kong{position:absolute;left:50%;top:-8%;font-size:calc(var(--cs)*.24);color:#fff;-webkit-text-stroke:3px #e2557a;paint-order:stroke;pointer-events:none;z-index:6;
        text-shadow:0 4px 0 #b93a5c;animation:ml-kong .8s cubic-bezier(.2,1.6,.4,1) forwards;white-space:nowrap}
      @keyframes ml-kong{0%{transform:translate(-50%,0) scale(.3)}30%{transform:translate(-50%,-30%) scale(1.15)}75%{opacity:1}100%{transform:translate(-50%,-60%) scale(1);opacity:0}}
      .ml-stars{position:absolute;left:50%;top:8%;width:calc(var(--cs)*.5);height:calc(var(--cs)*.18);margin-left:calc(var(--cs)*-.25);pointer-events:none;z-index:4;animation:ml-fade 1s forwards}
      .ml-stars i{position:absolute;left:50%;top:50%;font-size:calc(var(--cs)*.14);line-height:1;margin:-.5em;animation:ml-orbit .7s linear infinite;animation-delay:var(--dl)}
      @keyframes ml-orbit{0%{transform:translate(-110%,0) scale(.8)}25%{transform:translate(0,40%) scale(1.1)}50%{transform:translate(110%,0) scale(.8)}75%{transform:translate(0,-40%) scale(.6)}100%{transform:translate(-110%,0) scale(.8)}}
      @keyframes ml-fade{80%{opacity:1}100%{opacity:0}}
      .ml-dust{position:absolute;width:14%;height:14%;border-radius:50%;background:#a27248;top:72%;pointer-events:none;z-index:4;animation:ml-dust .5s ease-out forwards}
      @keyframes ml-dust{to{transform:translate(var(--dx),-60%) scale(.3);opacity:0}}
      .ml-plus{position:absolute;left:50%;top:-14%;font-size:calc(var(--cs)*.22);color:#ffcf33;-webkit-text-stroke:3px #c47f00;paint-order:stroke;pointer-events:none;z-index:6;animation:ml-kong 1s forwards}
    `);
    const field = U.el("div", "ml-field");
    const deco = [["🌼", "4%", "6%"], ["🌷", "92%", "8%"], ["🍄", "6%", "88%"], ["🌸", "90%", "86%"], ["🐞", "48%", "3%"], ["🌼", "50%", "92%"]];
    deco.forEach(([e, x, y]) => {
      const d = U.el("div", "ml-deco", KP.E(e));
      d.style.left = x;
      d.style.top = y;
      d.style.transform = "translate(-50%,-50%)";
      field.appendChild(d);
    });
    // 판마다 바뀌는 배경 (꾸밈 6개도 같이)
    const DECO = [deco.map((d) => d[0]), ["🌻", "🍁", "🍄", "🌾", "🐞", "🌻"], ["🌙", "⭐", "🍄", "🌟", "🦉", "⭐"], ["❄️", "⛄", "🌲", "❄️", "🐧", "🌲"]];
    const decoEls = U.$$(".ml-deco", field);
    ctx.theme = (k) => {
      field.classList.remove("t1", "t2", "t3");
      if (k) field.classList.add("t" + k);
      decoEls.forEach((d, i) => (d.innerHTML = KP.E(DECO[k][i])));
    };
    const grid = U.el("div", "ml-grid");
    field.appendChild(grid);
    ctx.body.appendChild(field);
    ctx.field = field;
    ctx.grid = grid;
    ctx.FRIENDS = [["🐰", "토끼"], ["🐸", "개구리"], ["🐥", "병아리"], ["🐼", "판다"]];

    const MOLE =
      '<div class="ml-hole"></div><div class="ml-win"><div class="ml-mole">' +
      '<div class="ml-body"></div><div class="ml-belly"></div><div class="ml-hat"></div>' +
      '<div class="ml-eye l"></div><div class="ml-eye r"></div><div class="ml-x l">×</div><div class="ml-x r">×</div>' +
      '<div class="ml-cheek l"></div><div class="ml-cheek r"></div><div class="ml-nose"></div><div class="ml-teeth"></div>' +
      '<div class="ml-paw l"></div><div class="ml-paw r"></div><div class="ml-friend"></div>' +
      '</div></div><div class="ml-lip"></div>';

    ctx.layout = () => {
      const n = ctx.holes.length;
      const W = field.clientWidth,
        H = field.clientHeight;
      const portrait = H > W * 1.15;
      let cols = n === 4 ? 2 : 3;
      if (n === 6 && portrait) cols = 2;
      const rows = Math.ceil(n / cols);
      const cs = Math.floor(Math.min((W - 24) / (cols * 1.06), (H - 24) / (rows * 1.06), 250));
      grid.style.setProperty("--cols", cols);
      grid.style.setProperty("--cs", cs + "px");
      field.style.setProperty("--cs", cs + "px");
      if (ctx.kingBox) ctx.kingBox.box.style.setProperty("--cs", Math.floor(Math.min(W * 0.7, (H - 20) / 1.3, 420)) + "px");
    };
    addEventListener("resize", () => ctx._active && ctx.layout());

    ctx.build = (n) => {
      grid.innerHTML = "";
      ctx.holes = [];
      for (let i = 0; i < n; i++) {
        const c = U.el("div", "ml-cell", MOLE);
        c.dataset.tap = "1";
        const h = { el: c, state: "down", t: 0, kind: null };
        ctx.fast(c, () => ctx.whack(h));
        grid.appendChild(c);
        ctx.holes.push(h);
      }
      ctx.layout();
    };

    ctx.popUp = (h) => {
      const lv = ctx.level;
      const r = Math.random();
      // 3단계: 모자 쓴 두더지(누르지 않기) 약 28% — 바로 앞도 모자였으면 보통 두더지로 (연달아 '참기'만 나오지 않게)
      const hatOk = lv === 3 && ctx.lastKind !== "hat";
      const fr = ctx.set === "friends" ? 0.4 : 0.13; // '친구들' 판엔 친구가 자주
      h.kind = r < fr ? "friend" : hatOk && r < fr + 0.28 ? "hat" : "mole";
      ctx.lastKind = h.kind;
      h.el.classList.remove("hit", "dizzy", "friend", "hat", "hatoff");
      if (h.kind === "friend") {
        h.friend = U.pick(ctx.FRIENDS);
        U.$(".ml-friend", h.el).innerHTML = KP.E(h.friend[0]);
        h.el.classList.add("friend");
      } else if (h.kind === "hat") {
        h.el.classList.add("hat");
        ctx.hatSeen++;
        if (!ctx.hatTold) {
          ctx.hatTold = true;
          ctx.say("모자 쓴 두더지는 쉿! 누르지 마요 🤫", ctx.HAT_TXT);
        }
      }
      h.state = "up";
      h.t = [2.1, 1.55, 1.15][lv - 1] * U.randf(0.9, 1.2) * (ctx.set === "row" ? 1.15 : 1);
      void h.el.offsetWidth;
      h.el.classList.add("up");
      A.tone(320, { to: 760, dur: 0.12, vol: 0.12, type: "triangle" });
    };
    ctx.goDown = (h) => {
      // 모자 두더지를 끝까지 참았어요 → 👍 (점수는 그대로)
      if (h.kind === "hat" && h.state === "up") {
        const ok = U.el("div", "ml-ok", KP.E("👍"));
        h.el.appendChild(ok);
        ctx.after(1000, () => ok.remove());
        A.note("E6", { inst: "bell", dur: 0.25, vol: 0.12 });
      }
      h.state = "down";
      h.el.classList.remove("up");
      h.t = 0.45; // 다시 나오기 전 쉬는 시간
    };
    // 모자 두더지 안내 (새 문장 new-voice/mole.txt — 녹음 전에는 기기 목소리)
    ctx.HAT_TXT = "모자 쓴 두더지는 누르지 마요!";

    ctx.whack = (h) => {
      const c = h.el;
      // 망치는 언제나 콩
      const ham = U.el("div", "ml-ham", KP.E("🔨"));
      c.appendChild(ham);
      ctx.after(520, () => ham.remove());
      if (h.state !== "up") {
        // 빈 구멍: 흙만 폴폴
        A.noise({ dur: 0.12, vol: 0.12, lp: 700 });
        A.note("C4", { inst: "marimba", dur: 0.15, vol: 0.12 });
        for (let i = 0; i < 4; i++) {
          const d = U.el("div", "ml-dust");
          d.style.cssText = "left:" + (30 + i * 12) + "%;--dx:" + (i - 1.5) * 30 + "%";
          c.appendChild(d);
          ctx.after(520, () => d.remove());
        }
        return;
      }
      if (h.kind === "hat") {
        // 모자 두더지를 눌렀어요: 모자가 휙 날아가고 쏙 들어감 — 가벼운 틀림(1번은 봐줌)
        h.state = "hit";
        c.classList.add("hatoff");
        ctx.after(60, () => c.classList.remove("up"));
        A.sfx("boing");
        ctx.miss(null, ctx.HAT_TXT, { soft: true });
        h.t = 0.9;
        return;
      }
      h.state = "hit";
      c.classList.add("hit", "dizzy");
      ctx.after(60, () => c.classList.remove("up"));
      // 콩!
      A.kick({ vol: 0.35 });
      A.note("G5", { inst: "marimba", dur: 0.2, vol: 0.3 });
      A.note("C6", { inst: "marimba", dur: 0.2, vol: 0.18, when: 0.05 });
      const k = U.el("div", "ml-kong", U.pick(["콩!", "뿅!", "콩!"]));
      c.appendChild(k);
      ctx.after(850, () => k.remove());
      let add = 1;
      if (h.kind === "friend") {
        add = 3;
        const p = U.el("div", "ml-plus", "+3");
        c.appendChild(p);
        ctx.after(1000, () => p.remove());
        A.sfx("sparkle");
        KP.voice.say(h.friend[1] + " 친구 찾았다! 세 개!");
      } else {
        // 어지러운 별
        const st = U.el("div", "ml-stars", ["💫", "⭐", "💫"].map((e, i) => '<i style="--dl:-' + i * 0.23 + 's">' + KP.E(e) + "</i>").join(""));
        c.appendChild(st);
        ctx.after(1000, () => st.remove());
        // 삐요삐요
        [0, 0.18, 0.36].forEach((w, i) => A.tone(i % 2 ? 1100 : 1400, { to: i % 2 ? 1400 : 1100, dur: 0.15, vol: 0.06, when: 0.15 + w }));
        if (ctx.count % 3 === 0) KP.voice.say(U.pick(["콩!", "잡았다!", "아야야~", "어지러워~"]));
      }
      h.t = 1.1;
      ctx.gain(add);
    };
    /* 마릿수 더하기 → 10마리마다 축하하고 다음 판(배경·놀이)으로 */
    ctx.gain = (add) => {
      const prev = ctx.count;
      ctx.count += add;
      ctx.score.add(add);
      if (Math.floor(ctx.count / 10) > Math.floor(prev / 10)) {
        ctx.ms++;
        const big = ctx.ms % 3 === 0;
        ctx.pause = 3;
        // 열쇠 별: 1·2단계는 누르기만 하는 판 → 없음. 3단계는 모자 두더지가 2번 이상 나온 판만 (골라 누르기를 한 판)
        const judged = ctx.level === 3 && ctx.hatSeen >= 2;
        ctx.hatSeen = 0;
        ctx.after(700, () =>
          (judged || ctx.noStar(), ctx.win({ big, msg: big ? "{부름} 두더지 대장!" : ctx.count + "마리 콩콩!", say: big ? "" : ctx.cheer(ctx.count) })).then((ok) => {
            if (!ok) return;
            ctx.newSet();
            ctx.setHint();
          })
        );
      }
    };
    /* ---------- 판마다 다른 놀이 ---------- */
    ctx.SETS = ["basic", "king", "row", "friends"];
    ctx.newSet = () => {
      ctx.kingOff();
      ctx.set = ctx.SETS[ctx.ms % ctx.SETS.length];
      ctx.theme(ctx.ms % 4);
      ctx.kingDone = false;
      ctx.rowI = 0;
      if (!ctx.ms) return;
      ctx.say({ row: "두더지가 줄줄이 나와요!", friends: "친구들이 놀러 왔어요!" }[ctx.set] || "두더지가 쏙 나오면 콩!");
      ctx.pause = 1;
      if (ctx.set === "king") ctx.after(1200, ctx.kingMake); // 7마리 잡는 동안 미리 만들기
    };
    /* 대왕 두더지: 5번 콩! → 3마리로 침 (7마리 넘게 잡았을 때 나와 10마리를 채움). 기다려 주고, 도망가지 않음 */
    /* 큰 그림은 제 크기로 한 번만 그려 둠(캔버스) — 나올 때·때릴 때 큰 그림을 처음 그리느라 멈칫하던 것 */
    const bake = (em, px) => {
      const cv = document.createElement("canvas");
      cv.width = cv.height = Math.ceil(px * Math.min(2, devicePixelRatio || 1));
      KP.drawE(cv.getContext("2d"), em, cv.width / 2, cv.width / 2, cv.width);
      return cv;
    };
    const KING_E = ["👑", "🔨", "💫", "⭐"];
    KP.loadE(KING_E);
    /* 대왕을 숨긴 채 미리 만들기. 한꺼번에 하면 그 순간 멈칫 → 0.2초씩 나눠서 (급하면 kingUp 이 남은 것을 바로 함) */
    ctx.kingMake = () => {
      if (ctx.kingBox || ctx.set !== "king") return;
      const box = U.el("div", "ml-king"),
        c = U.el("div", "ml-cell", MOLE);
      c.dataset.tap = "1";
      box.appendChild(c);
      field.appendChild(box);
      const K = (ctx.kingBox = { box, el: c, n: 0, ham: [], kong: [] });
      ctx.layout();
      const cs = parseFloat(box.style.getPropertyValue("--cs")) || 300;
      const add = (cls, kid) => {
        const e = U.el("div", cls);
        if (kid) e.appendChild(kid);
        c.appendChild(e);
        return e;
      };
      const text = (a, z) => {
        for (let i = a; i <= z; i++) (K.kong[i] = add("ml-kong")).textContent = i < 5 ? U.NAT[i] + "!" : "뿅!";
      };
      K.jobs = [
        () => U.$(".ml-mole", c).appendChild(U.el("div", "ml-crown")).appendChild(bake("👑", cs * 0.3)),
        () => K.ham.push(add("ml-ham", bake("🔨", cs * 0.62))),
        () => K.ham.push(add("ml-ham", bake("🔨", cs * 0.62))),
        () => text(1, 2),
        () => text(3, 5),
        () => {
          K.stars = add("ml-stars");
          ["💫", "⭐", "💫"].forEach((e, i) => {
            const s = U.el("i");
            s.style.setProperty("--dl", -i * 0.23 + "s");
            s.appendChild(bake(e, cs * 0.14));
            K.stars.appendChild(s);
          });
        },
      ];
      const step = () => {
        if (ctx.kingBox !== K || !K.jobs.length) return;
        K.jobs.shift()();
        ctx.after(200, step);
      };
      KP.loadE(KING_E).then(() => ctx.kingBox === K && ctx._active && step());
    };
    ctx.kingUp = () => {
      ctx.kingMake();
      const K = ctx.kingBox,
        c = K.el;
      while (K.jobs.length) K.jobs.shift()();
      field.classList.add("boss");
      ctx.kingDone = true;
      ctx.king = K;
      K.box.classList.add("on");
      void c.offsetWidth;
      c.classList.add("up");
      A.tone(150, { to: 420, dur: 0.4, vol: 0.16, type: "triangle" });
      ctx.say("대왕 두더지다! 콩콩콩 눌러요! 👑", "대왕 두더지다! 콩콩콩 눌러요!");
      ctx.setHint();
      ctx.fast(c, () => {
        const k = ctx.king;
        if (!k || k.n >= 5) return;
        k.n++;
        // 연타해도 앞 글자·앞 망치가 겹쳐 보이지 않게 앞의 것은 끔
        k.ham[k.n % 2 ? 1 : 0].classList.remove("on");
        k.ham[k.n % 2].classList.add("on");
        if (k.kong[k.n - 1]) k.kong[k.n - 1].classList.remove("on");
        k.kong[k.n].classList.add("on");
        A.kick({ vol: 0.4 });
        A.note(A.SCALE[k.n + 2], { inst: "marimba", dur: 0.25, vol: 0.3 });
        if (k.n < 5) {
          U.replay(c, "bonk");
          KP.voice.say(U.NAT[k.n] + "!");
          return;
        }
        c.classList.add("hit", "dizzy");
        k.stars.classList.add("on");
        ctx.after(60, () => c.classList.remove("up"));
        A.sfx("sparkle");
        KP.voice.say("다섯! 잡았다!");
        ctx.after(1000, () => {
          ctx.kingOff();
          ctx.gain(3);
        });
      });
    };
    ctx.kingOff = () => {
      if (ctx.kingBox) ctx.kingBox.box.remove();
      ctx.king = ctx.kingBox = null;
      field.classList.remove("boss");
    };

    // 축하 음성: 자연 음성 조각이 있는 말로 ("열 마리 콩콩!" / 없는 수는 "십삼! 잡았다!") — 예전 "십! 콩콩!" 은 '콩콩!' 조각이 없어 기기 목소리
    // ("스무 마리 콩콩!" 은 아직 음성이 없어 자연 음성이 있을 때만 — 목록 tools/out/new-voice/mole.txt)
    const TENS = { 10: "열", 20: "스무", 30: "서른", 40: "마흔", 50: "쉰", 60: "예순", 70: "일흔", 80: "여든", 90: "아흔", 100: "백" };
    const nat = (t) => !KP.voice._natUrls || !!KP.voice._natUrls(t);
    ctx.cheer = (n) => (TENS[n] && nat(TENS[n] + " 마리 콩콩!") ? TENS[n] + " 마리 콩콩!" : n <= 100 ? U.numSino(n) + "! 잡았다!" : "잡았다!");
    // 손가락 힌트: 축하(ctx.win)가 힌트를 지우므로 축하가 끝나면 다시 설정 (진행형 놀이)
    ctx.setHint = () =>
      ctx.hint(() => {
        if (ctx.king) return ctx.king.el;
        const h = ctx.holes.find((x) => x.state === "up" && x.kind !== "hat");
        return h && h.el;
      }, "두더지가 나오면 콩 눌러요!");

    ctx.frame = (dt) => {
      if (KP.celebrating) return;
      ctx.pause -= dt;
      const lv = ctx.level;
      for (const h of ctx.holes) {
        h.t -= dt;
        if (h.state === "up" && h.t <= 0) ctx.goDown(h);
        else if (h.state === "hit" && h.t <= 0) {
          h.el.classList.remove("hit", "dizzy", "hat", "hatoff");
          h.state = "down";
          h.t = 0.4;
        }
      }
      ctx.spawnT -= dt;
      const ups = ctx.holes.filter((h) => h.state === "up").length;
      const maxUp = [1, 2, 2][lv - 1] + (ctx.set === "row" ? 1 : 0);
      if (ctx.king) return;
      if (ctx.set === "king" && !ctx.kingDone && ctx.count % 10 >= 7) {
        // 나와 있던 두더지가 다 들어가면 대왕 등장
        if (!ups && ctx.pause <= 0) ctx.kingUp();
        return;
      }
      if (ctx.pause <= 0 && ctx.spawnT <= 0 && ups < maxUp) {
        const free = ctx.holes.filter((h) => h.state === "down" && h.t <= 0 && h !== ctx.lastHole);
        if (free.length) {
          let h = U.pick(free);
          if (ctx.set === "row") {
            // 줄줄이: 구멍 차례대로 (그 구멍이 아직 바쁘면 조금 기다림)
            h = ctx.holes[ctx.rowI % ctx.holes.length];
            if (h.state !== "down" || h.t > 0) return;
            ctx.rowI++;
          }
          ctx.lastHole = h;
          ctx.popUp(h);
          ctx.spawnT = ctx.set === "row" ? [0.65, 0.5, 0.4][lv - 1] : [0.9, 0.65, 0.45][lv - 1] * U.randf(0.7, 1.3);
        }
      }
    };
  },
  start(ctx) {
    const n = [4, 6, 9][ctx.level - 1];
    ctx.count = 0;
    ctx.ms = 0;
    ctx.pause = 0;
    ctx.spawnT = 1.2;
    ctx.lastHole = null;
    ctx.hatSeen = 0;
    ctx.hatTold = false;
    ctx.lastKind = null;
    ctx.kingOff();
    ctx.newSet();
    ctx.build(n);
    ctx.curN = n;
    ctx.say("두더지가 쏙 나오면 콩! 눌러요 🔨");
    requestAnimationFrame(() => {
      ctx.layout();
      ctx.loop((dt) => {
        // 단계가 바뀌면 구멍 수도 바꾸기
        const want = [4, 6, 9][ctx.level - 1];
        if (want !== ctx.curN && !KP.celebrating) {
          ctx.curN = want;
          ctx.build(want);
          // 새 판 안내("친구들이 놀러 왔어요!")와 거의 동시에 말해 서로 잘리던 것 → 앞 말이 끝나면 말함
          const told = () => {
            if (KP.voice.busy()) return ctx.after(300, told);
            KP.voice.say("구멍이 " + (want === 6 ? "여섯" : "아홉") + " 개가 되었어요!");
          };
          if (want > 4) ctx.after(400, told);
        }
        // 안전망: 힌트가 어디서든 지워졌으면(축하 등) 다시 걸기
        if (!ctx._hint && !KP.celebrating) ctx.setHint();
        ctx.frame(dt);
      });
    });
    ctx.setHint();
  },
});
