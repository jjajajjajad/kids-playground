/* =====================================================================
   화면 틀 · 게임 등록 · 게임 컨텍스트(ctx)

   게임 등록:
   KP.game({
     id:"count", icon:"🔢", name:"숫자 세기", cat:"smart",
     levels: 3,            // (선택) 자동 난이도 단계 수
     score: "⭐",          // (선택) 상단 점수 표시 아이콘
     bubble: true,         // (선택, 기본 true) 안내 말풍선 표시
     setup(ctx){},         // 처음 열 때 한 번: 화면 요소 만들기
     start(ctx){},         // 열 때마다: 새 판 시작
     stop(ctx){},          // 나갈 때: (타이머 등은 자동 정리됨)
   })

   ctx 주요 기능 — docs/GAME_API.md 참고
===================================================================== */
"use strict";
(function (KP) {
  const U = KP.u;
  const GAMES = (KP.GAMES = {});
  const ORDER = (KP.ORDER = []);

  KP.CATS = [
    // color: 놀이 안 강조색, soft: 홈 카드·제목 스티커의 파스텔색
    { id: "play", short: "신나는", name: "신나는 놀이", icon: "🎈", color: "#2f95f5", soft: "#ffb4a2" },
    { id: "make", short: "만들기", name: "만들기", icon: "🎨", color: "#ff7452", soft: "#ffe08a" },
    { id: "music", short: "음악", name: "음악", icon: "🎵", color: "#8a63ee", soft: "#d6c4ff" },
    { id: "smart", short: "똑똑", name: "똑똑 놀이", icon: "🧠", color: "#2fb466", soft: "#a8e8c2" },
    { id: "study", short: "공부", name: "공부 놀이", icon: "📚", color: "#ff5d8f", soft: "#ffc6da" },
    // 이름을 넣으면 "동훈이 도전", 없으면 "도전 놀이"
    { id: "bigkid", short: "도전", get name() { return KP.kid && KP.kid.nick() ? KP.kid.nick() + " 도전" : "도전 놀이"; }, icon: "🦸", color: "#f29a00", soft: "#a9d0ff" },
  ];
  KP.SOFT_DEFAULT = "#c9e4ff";
  KP.MASCOT = "🐻";

  KP.game = function (def) {
    if (GAMES[def.id]) console.warn("duplicate game id", def.id);
    GAMES[def.id] = Object.assign({ bubble: true, levels: 1 }, def);
    ORDER.push(def.id);
  };

  /* ---------------- 자동 난이도 ---------------- */
  KP.level = {
    get(id) {
      const d = { lvl: 1, streak: 0, miss: 0, wins: 0, best: 0, plays: 0 };
      const v = KP.store.get("lv:" + id, d);
      if (!v || typeof v !== "object") return d;
      const o = Object.assign({}, d, v);
      for (const k in d) if (!Number.isFinite(o[k])) o[k] = d[k];
      o.lvl = Math.max(1, Math.round(o.lvl));
      return o;
    },
    save(id, v) {
      KP.store.set("lv:" + id, v);
    },
  };

  /* ---------------- 화면 전환 ---------------- */
  let current = null; // 현재 ctx (홈이면 null)
  const screens = {};
  KP.current = () => current;

  KP.open = function (id) {
    const def = GAMES[id];
    if (!def) return;
    if (current) leave();
    KP.voice.stop();
    let ctx = screens[id];
    let setupErr = null;
    if (!ctx) {
      ctx = screens[id] = makeCtx(def);
      try {
        def.setup && def.setup(ctx);
      } catch (e) {
        setupErr = e;
      }
    }
    U.$$(".screen.on").forEach((s) => s.classList.remove("on"));
    ctx.root.classList.add("on");
    U.replay(ctx.root, "enter");
    current = ctx;
    ctx._active = true;
    ctx._session = (ctx._session || 0) + 1; // 나갔다 다시 들어오면 이전 판의 후속 동작 무효
    ctx._idleAt = Date.now();
    ctx._missed = false;
    ctx._softMiss = 0;
    ctx._hinted = false;
    ctx._resetFew();
    if (setupErr) return failed(ctx, setupErr); // 준비가 깨졌으면 놀이 횟수·단계 처리 전에 멈춤
    KP.earn && setTimeout(() => KP.earn.render(), 0);
    const lv = KP.level.get(id);
    lv.plays++;
    KP.level.save(id, lv);
    ctx._updateLevel();
    if (def.score) ctx.score.set(0);
    try {
      const r = def.start && def.start(ctx);
      // start 가 async 면 기다리는 중에 난 오류도 잡음 (나갔다 다시 들어온 뒤 옛 실행의 오류는 무시)
      const sess = ctx._session;
      if (r && typeof r.catch === "function") r.catch((e) => (ctx._session === sess ? failed(ctx, e) : console.error(e)));
    } catch (e) {
      return failed(ctx, e); // 실패한 놀이를 '방금 한 놀이'로 저장하지 않음
    }
    KP.store.set("lastGame", id);
  };
  /** 놀이를 여는 중 문제가 생기면: 깨진 화면 대신 '다시 하기 / 홈으로' (다시 하기는 화면을 처음부터 새로 만듦) */
  function failed(ctx, e) {
    console.error(e);
    KP.reportError && KP.reportError(ctx.id, e);
    if (!ctx._active || U.$(".gameFail", ctx.root)) return;
    const box = U.el("div", "gameFail", '<div class="gfEm">' + KP.E("🙈") + '</div><div class="gfTxt">앗, 놀이를 여는 중에 문제가 생겼어요</div>');
    const row = U.el("div", "gfBtns");
    const bRetry = U.btn(KP.ui("redo", "🔄") + " 다시 하기", "btn big primary");
    const bHome = U.btn(KP.ui("home", "🏠") + " 홈으로", "btn big");
    // 문제가 생긴 화면은 버리고 다음에 열 때 처음부터 새로 만듦
    const drop = () => {
      if (screens[ctx.id] === ctx) delete screens[ctx.id];
      ctx.root.remove();
    };
    bRetry.addEventListener("click", () => {
      leave();
      drop();
      KP.open(ctx.id);
    });
    bHome.addEventListener("click", () => {
      KP.home();
      drop();
    });
    row.append(bRetry, bHome);
    box.appendChild(row);
    ctx.root.appendChild(box);
    KP.voice.say("다시 해 볼까요?");
  }
  function leave() {
    const ctx = current;
    if (!ctx) return;
    ctx._active = false;
    ctx._clearTimers();
    KP.cancelCelebrate && KP.cancelCelebrate();
    KP.audio.newScene();
    ctx.hint(null);
    try {
      ctx.def.stop && ctx.def.stop(ctx);
    } catch (e) {
      console.error(e);
    }
    if (ctx.def.score) {
      const lv = KP.level.get(ctx.id);
      if (ctx.score.get() > (lv.best || 0)) {
        lv.best = ctx.score.get();
        KP.level.save(ctx.id, lv);
      }
    }
    current = null;
    // '마지막 판'을 기다리던 중 놀이에서 나가면 바로 마무리 (다른 놀이에서 엉뚱하게 터지지 않게)
    if (KP.lastRoundWaiting && KP.lastRoundWaiting()) setTimeout(() => KP.lastRoundNow(), 0);
  }
  KP.home = function () {
    leave();
    KP.voice.stop();
    U.$$(".screen.on").forEach((s) => s.classList.remove("on"));
    const h = U.$("#home");
    h.classList.add("on");
    U.replay(h, "enter");
    KP.renderHome && KP.renderHome();
  };

  /* ---------------- 게임 컨텍스트 ---------------- */
  function makeCtx(def) {
    const cat = KP.CATS.find((c) => c.id === def.cat) || KP.CATS[0];
    const root = U.el("section", "screen game cat-" + def.cat);
    root.id = "g-" + def.id;
    root.style.setProperty("--cat", cat.color);
    root.style.setProperty("--soft", def.cat === cat.id ? cat.soft : KP.SOFT_DEFAULT);

    const bar = U.el("header", "bar");
    const homeBtn = U.btn(KP.ui("home", "🏠"), "barBtn home");
    const title = U.el("div", "title", KP.art(def.id, def.icon) + "<span>" + def.name + "</span>");
    const right = U.el("div", "barRight");
    const lvDots = U.el("div", "lvDots");
    lvDots.setAttribute("aria-hidden", "true");
    const lvBadge = U.el("div", "pill lvPill");
    const scorePill = U.el("div", "pill scorePill", (def.score && def.score !== "⭐" ? KP.E(def.score) : KP.ui("star", "⭐")) + "<b>0</b>");
    const stPill = U.el("div", "pill stickerPill", KP.art("stickers", "📒") + "<b>0</b>");
    const keyPill = U.el("div", "pill keyPill"); // 열쇠 별 / 문 남은 시간
    keyPill.style.display = "none";
    if (!def.score) scorePill.style.display = "none";
    right.append(lvDots, lvBadge, scorePill, keyPill, stPill);
    bar.append(homeBtn, title, right);

    const bubble = U.el("div", "bubble");
    const bubbleTxt = U.el("div", "bubbleTxt");
    bubble.append(U.el("span", "bubbleMascot", KP.E(KP.MASCOT)), bubbleTxt, U.el("span", "bubbleSpk", KP.ui("speaker", "🔊")));
    if (!def.bubble) bubble.style.display = "none";

    const stage = U.el("main", "stage");
    root.append(bar, bubble, stage);
    U.$("#app").appendChild(root);

    const timers = new Set(),
      intervals = new Set(),
      rafs = new Set();
    let score = 0;
    // 열쇠 별 '보기가 적은 판' 표시. v: 값, set: 놀이가 직접 정했나, drag: 이번 판 끌기 관찰(자동 판정용)
    const few = { v: false, set: false, drag: null };

    const ctx = {
      id: def.id,
      def,
      root,
      bar,
      body: stage,
      stage,
      bubble,
      cat,
      _active: false,
      _idleAt: Date.now(),
      instr: "",
      /** 현재 난이도 단계 (1부터) */
      get level() {
        return Math.min(KP.level.get(def.id).lvl, def.levels || 1);
      },
      /** 안내 문장 표시 + 읽어주기 */
      say(text, speak = true) {
        const spoken = typeof speak === "string" ? speak : text;
        ctx.instr = spoken;
        bubbleTxt.innerHTML = KP.E(text);
        U.replay(bubble, "pop");
        if (speak) return KP.voice.say(spoken.replace(/\p{Extended_Pictographic}|️/gu, ""));
        return Promise.resolve();
      },
      /** 읽어주기만 (말풍선은 그대로) */
      tell(text, o) {
        KP.voice.say(text, o);
      },
      score: {
        get: () => score,
        set(n) {
          score = n;
          scorePill.querySelector("b").textContent = n;
        },
        add(n = 1) {
          score += n;
          const b = scorePill.querySelector("b");
          b.textContent = score;
          U.replay(scorePill, "bump");
          return score;
        },
      },
      /* --- 자동 정리되는 타이머 --- */
      after(ms, fn) {
        const t = setTimeout(() => {
          timers.delete(t);
          if (ctx._active) fn();
        }, ms);
        timers.add(t);
        return t;
      },
      every(ms, fn) {
        const t = setInterval(() => {
          if (ctx._active) fn();
        }, ms);
        intervals.add(t);
        return t;
      },
      cancel(t) {
        clearTimeout(t);
        clearInterval(t);
        timers.delete(t);
        intervals.delete(t);
      },
      /** 매 프레임 실행. fn(dt초)가 false 를 돌려주면 멈춤 */
      loop(fn) {
        let last = performance.now(),
          id = 0;
        const step = (now) => {
          rafs.delete(id);
          if (!ctx._active) return;
          const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); // 첫 프레임 시각이 앞설 수 있어 음수 방지
          last = now;
          if (fn(dt, now) === false) return;
          id = requestAnimationFrame(step);
          rafs.add(id);
        };
        id = requestAnimationFrame(step);
        rafs.add(id);
      },
      wait(ms) {
        return new Promise((res) => ctx.after(ms, res));
      },
      _clearTimers() {
        timers.forEach(clearTimeout);
        intervals.forEach(clearInterval);
        rafs.forEach(cancelAnimationFrame);
        timers.clear();
        intervals.clear();
        rafs.clear();
      },
      /* --- 터치 --- */
      /** 버튼류: 스크롤과 구분되는 click (살짝 늦지만 오작동 없음) */
      tap(el, fn) {
        el.addEventListener("click", (e) => {
          KP.audio.unlock();
          if (el.dataset.busy) return;
          fn(e);
        });
        return el;
      },
      /** 게임판: 닿는 순간 즉시 반응 */
      fast(el, fn) {
        el.addEventListener("pointerdown", (e) => {
          e.preventDefault();
          KP.audio.unlock();
          fn(e);
        });
        return el;
      },
      /* --- 결과 --- */
      /**
       * 성공 처리: 축하 연출 + 난이도/스티커 진행
       * @param {{big?:boolean, msg?:string, say?:string, quiet?:boolean, noLevel?:boolean}} o  (say: 화면 글자와 다르게 말할 문장)
       *   noLevel: 축하 화면·마지막 판 처리는 그대로, 단계(lvl/streak)·열쇠 별에는 넣지 않음
       *            (녹음 축하·'10씩 세기' 완성·악어 운 판처럼 '문제를 맞힌 것'이 아닌 축하)
       * @returns Promise (연출이 끝나면 resolve)
       */
      win(o = {}) {
        if (!ctx._active) return Promise.resolve(false); // 이미 나간 놀이의 늦은 승리는 무시
        // 열쇠 별: 이번 문제를 한 번에 맞혔나 (틀린 적 있으면 별 없음)
        // 가벼운 실수(soft)는 1번까지 봐줌 — 글자 타일을 아무거나 눌러 채우는 것 방지
        // 손가락 힌트가 정답을 가리킨 판, 보기가 2개뿐인 판(찍어도 반)도 별 없음
        const clean = !ctx._missed && (ctx._softMiss || 0) <= 1 && !ctx._hinted && !ctx._isFew();
        ctx._missed = false;
        ctx._softMiss = 0;
        ctx._hinted = false;
        ctx._resetFew();
        let up = false;
        if (!o.noLevel) {
          KP.earn && KP.earn.onWin(ctx, clean);
          const lv = KP.level.get(def.id);
          lv.wins = (lv.wins || 0) + 1;
          lv.streak = (lv.streak || 0) + 1;
          lv.miss = 0;
          if (def.levels > 1 && lv.streak >= 3 && lv.lvl < def.levels) {
            lv.lvl++;
            lv.streak = 0;
            up = true;
          }
          KP.level.save(def.id, lv);
          ctx._updateLevel();
        }
        // 축하 동안엔 힌트를 끄되, 이번 판 마지막 힌트는 기억해 둠 (아래 '힌트 되살리기')
        // win 이 겹치면(앞 축하가 끝나기 전에 새 win) 앞 win 이 이미 힌트를 꺼 둠 → 그때 기억한 힌트를 이어받음
        // (그 사이 놀이가 힌트를 새로 걸거나 지웠으면 seq 가 달라 이어받지 않음)
        const keep = ctx._hint || (ctx._winKeep && ctx._winKeep.seq === ctx._hintSeq ? ctx._winKeep.h : null);
        ctx.hint(null);
        const hseq = ctx._hintSeq;
        ctx._winKeep = keep ? { h: keep, seq: hseq } : null;
        const sess = ctx._session;
        return KP.celebrate(Object.assign({ levelUp: up, ctx }, o)).then(() => {
          // 시간이 끝나 '마지막 판'을 기다리는 중이면 지금 마무리
          if (KP.lastRoundWaiting && KP.lastRoundWaiting()) {
            setTimeout(() => KP.lastRoundNow(), 300);
            return false;
          }
          const ok = ctx._active && ctx._session === sess;
          // 힌트 되살리기: 판이 끊기지 않는 놀이(두더지·물고기·과일 등)는 start 에서만 힌트를 걸어
          // win 뒤에 힌트가 사라졌음. win 부터 축하가 끝날 때까지 놀이가 힌트를 새로 걸거나 지우지 않았으면
          // 마지막 힌트를 다시 건다. 놀이가 win 뒤에 ctx.hint(...) 를 부르면 그쪽이 이김(이 then 이 먼저 돎).
          // win 전에 ctx.hint(null) 로 지운 놀이는 되살릴 것이 없음. 대상이 사라졌거나 숨겨졌거나
          // 오답 보기면 showHint 가 가리키지 않음(restored 검사).
          if (ok && keep && !ctx._hint && ctx._hintSeq === hseq) {
            ctx._hint = { getTarget: keep.getTarget, text: keep.text, shown: 0, restored: true, answer: keep.answer };
            ctx._idleAt = Date.now();
          }
          return ok;
        });
      },
      /** 틀렸을 때: 흔들기 + 부드러운 소리 + (선택) 안내 */
      miss(el, msg, o = {}) {
        if (el) U.replay(el, "wrong");
        KP.audio.sfx("bad");
        if (msg) KP.voice.say(msg);
        if (o.soft) {
          ctx._softMiss = (ctx._softMiss || 0) + 1;
          return; // 단계 계산에 넣지 않는 가벼운 실수
        }
        ctx._missed = true;
        const lv = KP.level.get(def.id);
        lv.miss = (lv.miss || 0) + 1;
        lv.streak = 0;
        if (lv.miss >= 5 && lv.lvl > 1) {
          lv.lvl--;
          lv.miss = 0;
        }
        KP.level.save(def.id, lv);
        ctx._updateLevel();
      },
      /**
       * 보기 고르기 버튼 묶음 만들기 (퀴즈형 공통)
       * @param {HTMLElement} box   버튼을 넣을 곳 (내용은 비워짐)
       * @param {Array} list        보기 값들
       * @param {{render:(v)=>string, right:(v)=>boolean, wrongMsg?:(v)=>string,
       *          onRight:(v,btn)=>any, cls?:string}} o
       * @returns {HTMLElement[]} 버튼들 (각 버튼 dataset.right="1" 이면 정답)
       */
      choices(box, list, o) {
        box.innerHTML = "";
        if (list.length < 3) ctx.fewChoice(true);
        let busy = false;
        return list.map((v, i) => {
          const b = U.el("button", "choice " + (o.cls || ""), o.render ? o.render(v) : KP.E(String(v)));
          b.style.setProperty("--i", i);
          if (o.right(v)) b.dataset.right = "1";
          b.addEventListener("click", async () => {
            if (busy) return;
            KP.audio.unlock();
            if (o.right(v)) {
              busy = true;
              b.classList.add("right");
              await (o.onRight && o.onRight(v, b));
            } else ctx.miss(b, o.wrongMsg ? o.wrongMsg(v) : "다시 해 볼까요?");
          });
          box.appendChild(b);
          return b;
        });
      },
      /** 진행형 게임용: 일정 개수마다 축하 (예: 풍선 10개) */
      milestone(n, every = 10) {
        if (n > 0 && n % every === 0) return ctx.win({ msg: n + "개!" });
        return Promise.resolve(true);
      },
      /* --- 열쇠 별: 보기가 적은 판 --- */
      /**
       * 이번 판은 찍어도 맞힐 수 있으니(보기 2개 이하 등) 열쇠 별 없음 — 축하·단계·스티커는 그대로.
       * 판을 차린 뒤(이전 win 다음) 부를 것. win 할 때마다 저절로 풀림.
       * ctx.fewChoice(false) = '이번 판은 보기가 충분함'을 놀이가 직접 정함 → KP.drag 자동 판정을 끔.
       */
      fewChoice(on = true) {
        few.v = !!on;
        few.set = true;
      },
      /** 자유 놀이·만들기처럼 '정답 없는' win 에서 열쇠 별을 뺄 때 (fewChoice(true) 와 같음) */
      noStar() {
        ctx.fewChoice(true);
      },
      // 예전 방식(ctx._fewChoice = true/false)도 그대로 동작 (= fewChoice(값))
      get _fewChoice() {
        return few.v;
      },
      set _fewChoice(v) {
        ctx.fewChoice(v);
      },
      _resetFew() {
        few.v = false;
        few.set = false;
        few.drag = null;
      },
      /** KP.drag 가 집을 때 알려 줌 → 이번 판 '끌 수 있는 것 수·놓을 곳 수'의 최댓값 기록 */
      _dragSeen(pool, spots, judged) {
        const d = few.drag || (few.drag = { pool: 0, spots: 0, free: false });
        if (!judged) d.free = true; // 맞고 틀림이 없는 끌기(자유 배치·위치 판정 등)가 섞인 판은 자동 판정 안 함
        else {
          d.pool = Math.max(d.pool, pool);
          d.spots = Math.max(d.spots, spots);
        }
      },
      _isFew() {
        if (few.set) return few.v;
        // 자동: 이번 판 내내 끌 수 있는 것이 2개 이하이고 놓을 곳이 1곳뿐인 '맞고 틀림(accept)' 끌기 → 찍어도 반
        const d = few.drag;
        return !!(d && !d.free && d.pool > 0 && d.pool <= 2 && d.spots === 1);
      },
      /* --- 힌트 --- */
      _hint: null,
      _hintSeq: 0,
      /**
       * 아이가 한동안 멈춰 있으면 손가락으로 가리키며 다시 안내
       * @param {Function|null} getTarget  () => 가리킬 요소
       * @param {string} text  다시 읽어줄 말 (없으면 현재 안내)
       * @param {{answer?:boolean}} o  answer: 가리키는 것이 이번 판 정답(보기 버튼이 아닌 이빨·집·도구 등)
       *        → 손가락이 실제로 가리키는 순간 이번 판은 열쇠 별 없음(_hinted)
       */
      hint(getTarget, text, o) {
        ctx._hintSeq++;
        ctx._hint = getTarget ? { getTarget, text, shown: 0, answer: !!(o && o.answer) } : null;
        ctx._idleAt = Date.now();
        KP.hideHint();
      },
      _updateLevel() {
        const lv = KP.level.get(def.id);
        if (def.levels > 1) {
          lvBadge.style.display = "";
          lvBadge.innerHTML = KP.ui("medal", "🏅") + "<b>" + Math.min(lv.lvl, def.levels) + "단계</b>";
          // 다음 단계까지: 연속 3번 성공하면 단계가 오른다 (win 의 규칙과 같음)
          if (lv.lvl < def.levels) {
            const n = Math.min(3, lv.streak || 0);
            lvDots.innerHTML = "<i></i><i></i><i></i>";
            [...lvDots.children].forEach((d, i) => d.classList.toggle("on", i < n));
            lvDots.style.display = "";
          } else lvDots.style.display = "none";
        } else {
          lvBadge.style.display = "none";
          lvDots.style.display = "none";
        }
        stPill.querySelector("b").textContent = KP.stickers ? KP.stickers.count() : 0;
      },
      stickerPill: stPill,
      keyPill,
    };
    homeBtn.addEventListener("click", () => {
      KP.home();
      KP.audio.sfx("back");
    });
    bubble.addEventListener("click", () => {
      if (ctx.instr) KP.voice.say(ctx.instr.replace(/\p{Extended_Pictographic}|️/gu, ""));
      U.replay(bubble, "pop");
    });
    root.addEventListener("pointerdown", () => {
      ctx._idleAt = Date.now();
      KP.hideHint();
    }, true);
    // 끄는 동안에도 '멈춰 있음'으로 보지 않기
    root.addEventListener("pointermove", (e) => {
      if (e.buttons || e.pointerType !== "mouse") ctx._idleAt = Date.now();
    }, { capture: true, passive: true });
    return ctx;
  }

  /* ---------------- 힌트 손가락 ---------------- */
  let hand = null,
    handMove = null;
  KP.hideHint = function () {
    if (hand) hand.classList.remove("show");
    if (handMove) {
      handMove.cancel();
      handMove = null;
    }
    U.$$(".hintGlow").forEach((e) => e.classList.remove("hintGlow"));
  };
  /** 화면에 실제로 보이는 요소인가 (붙어 있고, 크기가 있고, 숨김이 아님) */
  function visible(el) {
    if (!el || !el.isConnected) return false;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    if (el.checkVisibility && !el.checkVisibility({ visibilityProperty: true })) return false;
    return true;
  }
  /** KP.drag 가 집을 때 부름(drag.js) — 열쇠 별 자동 판정용. spots: 놓을 곳들, judged: accept 가 있는 끌기 */
  KP._dragSeen = function (el, spots, judged) {
    const ctx = current;
    if (!ctx || !ctx._active || !ctx.root.contains(el)) return;
    const pool = U.$$(".draggable:not(.locked)", ctx.root).filter((d) => d === el || visible(d)).length;
    ctx._dragSeen(pool, spots.filter(visible).length, judged);
  };
  function showHint(ctx) {
    const h = ctx._hint;
    let t = null;
    try {
      t = h.getTarget();
    } catch (e) {}
    if (!t) return;
    let x,
      y,
      dest = null;
    if (typeof t.x === "number" && !(t instanceof Element)) {
      // 캔버스 게임: 화면 좌표 {x, y}
      if (!Number.isFinite(t.x) || !Number.isFinite(t.y)) return;
      x = t.x;
      y = t.y;
      if (h.answer) ctx._hinted = true;
    } else {
      if (!t.isConnected) return;
      const r = t.getBoundingClientRect();
      if (!r.width) return;
      // win 뒤 되살린 힌트는 더 엄격히: 숨겨졌거나 잠겼거나 오답 보기면 가리키지 않음
      if (h.restored) {
        if (!visible(t) || t.disabled || t.classList.contains("locked")) return;
        if (t.classList.contains("choice") && t.dataset.right !== "1") return;
      }
      // 정답 보기를 가리켰으면 이번 판은 열쇠 별 없음 (기다렸다 누르기 방지)
      if (h.answer || t.dataset.right === "1" || t.classList.contains("choice")) ctx._hinted = true;
      x = r.left + r.width / 2;
      y = r.top + r.height * 0.6;
      t.classList.add("hintGlow");
      // 끌기 힌트: 두 번째부터는 손가락이 '놓을 곳'까지 움직여 보여 줌 (accept 로 맞는 자리가 정해진 KP.drag 만)
      if (h.shown >= 1 && t._kpDragDest) {
        try {
          dest = t._kpDragDest();
        } catch (e) {
          dest = null;
        }
        if (dest && !visible(dest)) dest = null;
      }
    }
    if (!hand) {
      hand = U.el("div", "hintHand", KP.E("👆"));
      document.body.appendChild(hand);
    }
    hand.style.left = x + "px";
    hand.style.top = y + "px";
    hand.classList.add("show");
    if (handMove) {
      handMove.cancel();
      handMove = null;
    }
    if (dest && hand.animate) {
      const dr = dest.getBoundingClientRect();
      const tx = dr.left + dr.width / 2,
        ty = dr.top + dr.height * 0.6;
      dest.classList.add("hintGlow");
      ctx._hinted = true; // 놓을 곳까지 알려 줬으니 이번 판은 열쇠 별 없음
      // 집을 것에서 잠깐 멈춤 → 놓을 곳으로 미끄러짐 → 잠깐 멈춤 (2번 되풀이, 손가락 3.2초 안에 끝)
      handMove = hand.animate(
        [
          { left: x + "px", top: y + "px", offset: 0 },
          { left: x + "px", top: y + "px", offset: 0.2 },
          { left: tx + "px", top: ty + "px", offset: 0.75 },
          { left: tx + "px", top: ty + "px", offset: 1 },
        ],
        { duration: 1500, iterations: 2, easing: "ease-in-out" }
      );
    }
    const txt = h.text || ctx.instr;
    if (txt) KP.voice.say(txt.replace(/\p{Extended_Pictographic}|️/gu, ""));
    h.shown++;
    setTimeout(KP.hideHint, 3200);
  }
  setInterval(() => {
    const ctx = current;
    if (!ctx || !ctx._hint || !KP.settings.get().hints || KP.celebrating) return;
    const idle = Date.now() - ctx._idleAt;
    const wait = ctx._hint.shown === 0 ? 8000 : 14000;
    if (idle > wait && ctx._hint.shown < 3) {
      ctx._idleAt = Date.now();
      showHint(ctx);
    }
  }, 1000);

  /* ---------------- 오류 기록 (자동 점검용) ---------------- */
  KP.errors = [];
  KP.reportError = (where, e) => KP.errors.push(where + ": " + (e && e.message));
  window.addEventListener("error", (e) => KP.errors.push("window: " + e.message));
})(window.KP);
