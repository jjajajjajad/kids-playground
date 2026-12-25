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
