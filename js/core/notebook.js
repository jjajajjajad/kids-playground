/* =====================================================================
   쓰기 공책 엔진 — 한글·ABC·숫자 쓰기 공책이 함께 쓰는 틀 (학습지식 따라 쓰기)
   KP.notebook({
     id, name, icon, cat,
     key: "저장 키",            // 별 기록
     paper: "han" | "abc" | "num", // 칸 모양 (십자 칸 / 영어 4줄)
     book: () => [{id, name, items:[...]}],
     partStrokes: (part) => 획,   // 낱말 쓰기에서 한 칸(글자)의 획
     partSmall: bool,            // 낱말 칸 획이 작은지(한글 글자 = 자음+모음이 한 칸에)
     firstHint: "처음 안내",
     partSyl: (part) => 3|true,  // (선택) 낱말 칸 크기 단계 — 3 = 받침 글자(3층, 안내 선 가늘게)
     bookSig: () => "",          // (선택) 값이 바뀌면 열 때 목차를 다시 만듦 (예: 아이 이름)
     bridge: (item) => null | {pic, label, btn, go(), say(), tapSay()}, // (선택) 다 쓴 뒤 도장 옆 카드 + 다른 놀이 단추
     // (선택) 공책 틀을 빌려 쓰는 놀이(내 이름 쓰기)용 — 없으면 예전 그대로
     setup: (ctx, eng) => {},    // 공책 화면을 만든 뒤 한 번 (자기 화면 덧붙이기)
     start: (ctx, eng) => {},    // 열 때마다 — 주면 목차 대신 이것 (eng.openItem(ctx, i) 로 쓰기 시작)
     showBook: (ctx, eng) => {}, // [목차]·도장 [목차] 를 누를 때 목차 대신 (공책 화면은 숨긴 뒤 부름)
     bookBtn: "단추 글",         // 쓰기 화면 [📒 목차] 단추 글
     onCell: (ctx, cell, T) => {}, // 칸 하나를 다 썼을 때 (T.segs = 쓴 선) — 혼자 쓴 글씨 모으기
     onDone: (ctx, stars) => true, // 항목 완성 — true 를 돌려주면 도장 화면 대신 놀이가 알아서 (별·열쇠 별 기록은 엔진이 함)
   })
   항목: {id, kind:"line"|"jamo"|"word", label, ch, say(한국어로 읽기), en(영어로 읽기, 선택),
          color, strokes, word:[낱말, 그림], syl(획이 작은 칸, 3=받침 글자), parts(낱말의 칸들),
          card(그림 카드 assets/cards/<card>.webp, 못 읽으면 word[1] 이모지), noNext('이어서 쓰기' 차례에서 뺌),
          intro(시작 안내 문장), doneSay(완성 때 '참 잘했어요!' 뒤 문장),
          modes(낱말: 칸 차례 — 예 ["dot","faint","alone"] 이면 모든 글자 따라 쓰기 → 흐린 글씨 → 혼자 쓰기)}
   - resume: true  낱말(칸이 여러 개)을 쓰다 나가도 다음에 이어 쓰기 (칸마다 KP.store "<key>:prog" 에 저장, 다 쓰면 지움)
   - 획을 끝까지 못 긋고 손을 떼면(만 3~4세가 가장 자주 막히는 곳): 이어 쓸 길을 동그라미가 달려가며 보여 주고,
     70% 넘게 썼으면 1.8초 뒤(다시 그어 본 획은 바로), 세 번 그어 본 획은 절반만 넘어도 다 쓴 것으로 (예전엔 85%를 못 채우면 몇 번을 그어도 아무 반응이 없었음)
   한 항목 = 공책 한 줄: ① 보고 따라 쓰기(획순 시범·번호·화살표) ② 흐린 글씨 ③ 보고 혼자 쓰기
   펜을 쓰면 손바닥 터치 무시, 필압 굵기, 획마다 85%·빠진 곳 15% 판정, 별 1~3·도장
   쓰는 중 크게 벗어나면 이어 쓸 곳 반짝(혼자 쓰기 칸 제외), 시범은 획 수를 "하나, 둘…" 세며
   다른 놀이에서 특정 글자로 바로 열기: KP.nbWant = {id, ch}; KP.open(id)
     from: {id, mode, name} 을 함께 주면 [목차] 자리에 [↩ 그 놀이로] 단추 — 누르면 KP.nbBack = {id, mode, at} 를 두고 그 놀이를 엶
===================================================================== */
"use strict";
(function (KP) {
  KP.notebook = function (cfg) {
    KP.game({
      id: cfg.id,
      icon: cfg.icon,
      name: cfg.name,
      cat: cfg.cat || "study",
      setup(ctx) {
        const U = KP.u;
        const self = this;
        ctx.cfg = cfg;
        ctx.root.classList.add("nb");
        KP.css("notebook", `
          .screen.nb .stage{background:#fffdf6}
          .hwView{flex:1;min-height:0;display:none;flex-direction:column;position:relative}
          .hwView.on{display:flex}
          /* 목차 */
          .hwBook{flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:10px clamp(10px,2vw,24px) 26px}
          .hwGo{display:flex;justify-content:center;margin:2px 0 10px}
          .hwSec{margin-bottom:14px}
          .hwSecH{display:flex;align-items:center;gap:10px;font-size:clamp(20px,2.6vw,26px);color:var(--night);margin:4px 2px 8px}
          .hwSecH .n{background:var(--night);color:#fff;border-radius:12px;padding:1px 10px;font-size:.8em}
          .hwSecH small{font-size:.65em;color:var(--ink2)}
          /* 접어 둔 묶음(숫자 21~99 등): [펼쳐 보기]를 누르면 칸이 보임 */
          .hwSec.fold .hwTiles{display:none}
          .hwSec.fold.open .hwTiles{display:grid}
          .hwFold{margin-left:auto;font-size:clamp(16px,2vw,20px);min-height:64px;padding:6px 16px}
          .hwSec.fold.open .hwFold{display:none}
          .hwTiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(clamp(74px,9.5vw,100px),1fr));gap:10px}
          .hwTile{position:relative;aspect-ratio:1;background:#fff;border-radius:18px;border:3px solid #e8ebf4;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;box-shadow:0 4px 0 #e3e7f2;color:var(--c)}
          .hwTile .ch{font-size:clamp(34px,4.6vw,48px);line-height:1}
          .hwTile .ch .e{font-size:.9em}
          .hwTile.word .ch{font-size:clamp(20px,2.6vw,28px)}
          /* 다 쓴 칸에는 그 글자의 그림 친구가 옴 (쓰기 공책을 채워 가는 재미) */
          .hwTile .pal{position:absolute;right:-7px;top:-9px;font-size:clamp(24px,3vw,32px);line-height:1;pointer-events:none;filter:drop-shadow(0 2px 0 rgba(47,58,102,.18))}
          .hwTile .pal.new{animation:popIn .5s cubic-bezier(.2,1.6,.4,1)}
          .hwTile .st{font-size:13px;letter-spacing:1px;color:#d9dce8;line-height:1}
          .hwTile .st b{color:#ffb800;font-weight:400}
          /* 다음 칸 반짝: 빛을 따로 한 장(::after)에 그려 두고 밝기만 바꿈 (glowLoop, app.css) — 매번 다시 칠하면 저가 태블릿이 버벅임. inset:-3px = 테두리 두께. 예전 glow 의 brightness(1.12)가 빛까지 밝혔으므로 빛 색을 미리 12% 밝게(197,49→221,55) */
          .hwTile.next{border-color:var(--star);animation:none}
          .hwTile.next::after,.glowNext::after{content:"";position:absolute;inset:-3px;border-radius:inherit;pointer-events:none;opacity:0;background:rgba(255,255,255,.1);
            box-shadow:0 0 0 10px rgba(255,221,55,.85),0 0 30px 10px rgba(255,221,55,.6);animation:glowLoop 1.4s ease-in-out infinite}
          .hwTile:active{transform:translateY(3px)}
          /* 쓰기 페이지 */
          .hwPage{flex:1;min-height:0;display:grid;grid-template-columns:minmax(150px,22%) 1fr minmax(120px,15%);grid-template-rows:minmax(0,1fr) auto;gap:8px 12px;padding:8px 12px 10px}
          .hwModel{grid-row:1/3;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;color:var(--c);text-align:center}
          .hwModel .big{font-size:clamp(70px,min(11vw,17vh),140px);line-height:1;background:#fff;border-radius:24px;padding:8px 16px;box-shadow:0 5px 0 #eceff6;min-width:1.3em;position:relative}
          .hwModel .big .e{font-size:.8em}
          /* 혼자 쓰기 칸 [다시 보기]: 본보기 자리에서 획순을 잠깐 보여 줌 */
          .hwPeek{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:#fff;border-radius:18px;box-shadow:0 0 0 3px var(--star),0 6px 0 rgba(47,58,102,.1);z-index:4;pointer-events:none}
          /* 쓰는 중 벗어났을 때: 이어 쓸 곳 반짝 (부드럽게 커졌다 작아졌다 3번) */
          .hwSpot{position:absolute;display:none;border-radius:50%;border:4px solid #ffb800;background:rgba(255,210,63,.32);pointer-events:none;z-index:3;transform:translate(-50%,-50%)}
          .hwSpot.on{display:block;animation:hwSpot .5s ease-in-out 4 alternate}
          .hwSpot.run{display:block;opacity:.95}
          @keyframes hwSpot{from{transform:translate(-50%,-50%) scale(.75);opacity:.6}to{transform:translate(-50%,-50%) scale(1.2);opacity:1}}
          .hwModel .pic{display:flex;flex-direction:column;align-items:center;font-size:clamp(16px,2.2vw,24px);color:var(--ink)}
          .hwModel .pic .e{font-size:clamp(46px,min(6vw,9vh),78px)}
          .hwModel .pic b{color:var(--c);font-weight:400}
          .hwModel .pic img.card{width:clamp(56px,min(7.5vw,11vh),96px);height:auto;aspect-ratio:1;object-fit:contain}
          /* 다 쓴 뒤 다리 카드 (ABC 쓰기 → 그 글자 그림·낱말 + 단어 만들기) */
          .hwTop{display:flex;align-items:center;justify-content:center;gap:clamp(14px,3vw,40px);flex-wrap:wrap}
          .hwBridge{display:flex;flex-direction:column;align-items:center;gap:8px;background:#fff;border-radius:22px;padding:10px 16px 12px;box-shadow:0 5px 0 #eceff6;color:var(--c)}
          .hwBridge .bcard{display:flex;flex-direction:column;align-items:center;font-size:clamp(24px,3vw,34px);line-height:1.1;color:var(--ink);background:none;border:0;padding:0}
          .hwBridge .bcard .e{font-size:clamp(58px,min(8vw,11vh),96px)}
          .hwBridge .bcard b{color:var(--c);font-weight:400}
          .hwBridge .btn{min-height:64px;font-size:clamp(16px,2vw,20px)}
          .hwStepName{font-size:clamp(17px,2.2vw,24px);color:var(--night);background:var(--star);border-radius:14px;padding:4px 14px}
          .hwBoard{position:relative;min-width:0;min-height:0}
          .hwBoard canvas{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);touch-action:none}
          .hwBoard canvas.guide{background:#fff;border-radius:6px;box-shadow:0 0 0 3px #f2b8a8,0 8px 0 rgba(47,58,102,.08)}
          .hwSide{grid-row:1/3;grid-column:3;display:flex;flex-direction:column;justify-content:center;gap:12px}
          .hwSide .btn{justify-content:center;min-height:64px}
          .hwLine{grid-column:2;display:flex;gap:8px;justify-content:center;align-items:center}
          .hwCell{width:clamp(54px,min(7vw,10vh),76px);aspect-ratio:1;border-radius:6px;background:#fff;box-shadow:0 0 0 2px #f2b8a8;position:relative;display:flex;align-items:center;justify-content:center;font-size:13px;color:#c9cede;overflow:hidden}
          .hwCell canvas{width:100%;height:100%}
          .hwCell.cur{box-shadow:0 0 0 4px var(--star)}
          .hwCell .s{position:absolute;bottom:1px;left:0;right:0;text-align:center;font-size:11px;color:#ffb800;letter-spacing:-1px}
          .hwDone{opacity:.35;pointer-events:none}
          .glowNext{position:relative;animation:none}
          .glowNext::after{inset:0;animation-duration:1s}
          @media (max-aspect-ratio:1/1){
            .hwPage{grid-template-columns:1fr;grid-template-rows:auto minmax(0,1fr) auto auto;padding:6px 8px 8px}
            .hwModel{grid-row:auto;flex-direction:row;gap:14px}
            .hwModel .big{font-size:58px;padding:4px 12px}
            .hwModel .pic{flex-direction:row;gap:6px}.hwModel .pic .e{font-size:44px}
            .hwSide{grid-row:auto;grid-column:auto;flex-direction:row;justify-content:center;flex-wrap:wrap;gap:8px}
            .hwLine{grid-column:auto}
            /* 폰: 단계 이름이 두 줄로 접히지 않게 */
            .hwStepName{font-size:15px;white-space:nowrap;padding:3px 10px}
            .hwSide .btn{min-height:64px}
          }
          @media (max-aspect-ratio:1/1) and (max-height:760px){
            .hwModel .big{font-size:46px}
            .hwModel .pic .e{font-size:36px}
            .hwSide .btn{font-size:16px;padding:8px 14px}
            .hwCell{width:42px}
          }
          @media (min-aspect-ratio:1/1) and (max-height:500px){
            .hwModel{grid-row:1;gap:4px}
            .hwModel .big{font-size:56px;padding:4px 12px}
            .hwModel .pic .e{font-size:38px}
            .hwBoard{grid-row:1/3;grid-column:2}
            .hwLine{grid-column:1;grid-row:2;gap:5px;flex-wrap:wrap}
            .hwCell{width:40px}
            .hwStepName{font-size:14px;white-space:nowrap;padding:3px 8px}
            .hwSide .btn{font-size:16px;padding:6px 10px;min-height:56px}
          }
          /* 도장 */
          .hwStamp{position:absolute;inset:0;z-index:8;display:none;align-items:center;justify-content:center;background:rgba(255,253,246,.88);flex-direction:column;gap:14px}
          .hwStamp.on{display:flex}
          .hwSeal{width:clamp(170px,min(26vw,34vh),250px);aspect-ratio:1;border-radius:50%;border:8px solid #e8413a;color:#e8413a;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:clamp(30px,min(4.6vw,6vh),44px);line-height:1.15;transform:rotate(-12deg);box-shadow:inset 0 0 0 5px #fff,inset 0 0 0 9px #e8413a;background:rgba(255,255,255,.6);animation:seal .5s cubic-bezier(.2,1.5,.4,1)}
          .hwSeal small{font-size:.45em;margin-top:4px}
          @keyframes seal{from{transform:rotate(-12deg) scale(2.4);opacity:0}}
          .hwStars{font-size:clamp(34px,5vw,52px);letter-spacing:6px}
          .hwStars .off{filter:grayscale(1) opacity(.25)}
          .hwRes{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;padding:0 8px}
          @media (max-width:520px){.hwRes .btn.big{font-size:18px;padding:10px 16px;min-height:64px}}
          @media (max-height:500px){.hwStamp{gap:6px}.hwSeal{width:120px;border-width:6px;font-size:24px}.hwStars{font-size:28px}.hwBridge{padding:6px 12px 8px;gap:4px}.hwBridge .bcard .e{font-size:44px}.hwBridge .bcard{font-size:20px}.hwBridge .btn{min-height:64px;font-size:15px;padding:4px 12px}.hwRes .btn.big{min-height:64px;font-size:17px;padding:6px 14px}}
        `);
        ctx.vBook = U.el("div", "hwView");
        this.buildBook(ctx);

        /* ---- 쓰기 화면 ---- */
        ctx.vPage = U.el("div", "hwView");
        const page = U.el("div", "hwPage");
        ctx.model = U.el("div", "hwModel");
        ctx.board = U.el("div", "hwBoard");
        ctx.gcv = U.el("canvas", "guide");
        ctx.icv = U.el("canvas", "ink");
        ctx.spot = U.el("div", "hwSpot");
        ctx.board.append(ctx.gcv, ctx.icv, ctx.spot);
        ctx.side = U.el("div", "hwSide");
        ctx.bShow = U.btn(KP.ui("look", "👀") + " 다시 보기", "btn");
        ctx.bAgain = U.btn(KP.ui("redo", "🔄") + " 지우기", "btn");
        ctx.bDone = U.btn(KP.ui("thumbs", "👍") + " 다 썼어요", "btn primary");
        ctx.bBook = U.btn(cfg.bookBtn || KP.ui("hm-dex", "📒") + " 목차", "btn");
        ctx.side.append(ctx.bShow, ctx.bAgain, ctx.bDone, ctx.bBook);
        ctx.line = U.el("div", "hwLine");
        page.append(ctx.model, ctx.board, ctx.side, ctx.line);
        ctx.stamp = U.el("div", "hwStamp");
        ctx.vPage.append(page, ctx.stamp);
        ctx.tap(ctx.bShow, () => self.demo(ctx));
        ctx.tap(ctx.bAgain, () => {
          KP.audio.sfx("back");
          self.cellReset(ctx);
        });
        ctx.tap(ctx.bDone, () => self.finishCell(ctx, true));
        ctx.tap(ctx.bBook, () => (ctx.from ? self.goBack(ctx) : self.showBook(ctx)));

        ctx.body.append(ctx.vBook, ctx.vPage);
        this.setupInk(ctx);
        if (cfg.setup) cfg.setup(ctx, this);
        addEventListener("resize", () => {
          if (ctx._active && ctx.vPage.classList.contains("on") && ctx.cell) {
            self.fit(ctx);
            ctx.spot.classList.remove("on");
            self.drawGuide(ctx);
            if (ctx.T.demoing) self.demo(ctx); // 시범 중이면 새 크기로 처음부터 다시
            else self.redrawInk(ctx);
          }
        });
      },

      /** 목차 만들기 (처음 한 번 + cfg.bookSig 가 바뀌면 다시 — 예: 설정에서 아이 이름을 바꿈) */
      buildBook(ctx) {
        const U = KP.u;
        const self = this;
        ctx.vBook.innerHTML = "";
        ctx.bookSig = cfg.bookSig ? cfg.bookSig() : "";
        ctx.book = cfg.book();
        ctx.items = ctx.book.flatMap((s) => s.items);
        ctx.stars = KP.store.get(cfg.key, {});
        if (!ctx.stars || typeof ctx.stars !== "object") ctx.stars = {};

        /* ---- 목차 화면 ---- */
        const book = U.el("div", "hwBook");
        const go = U.el("div", "hwGo");
        ctx.bGo = U.btn(KP.ui("write", "✏️") + " 이어서 쓰기", "btn big primary");
        go.appendChild(ctx.bGo);
        book.appendChild(go);
        ctx.tap(ctx.bGo, () => self.openItem(ctx, self.nextIdx(ctx)));
        ctx.tiles = [];
        let num = 0; // 묶음 번호 (mark 가 있는 묶음 — 내 이름 — 은 번호 대신 표시)
        ctx.book.forEach((s) => {
          const box = U.el("section", "hwSec" + (s.fold ? " fold" : ""));
          const head = U.el("div", "hwSecH", '<span class="n">' + (s.mark || ++num) + "</span>" + s.name + " <small>" + s.items.length + "개</small>");
          box.appendChild(head);
          if (s.fold) {
            // 양이 많은 묶음은 접어 둠 — [펼쳐 보기]를 누르거나 차례가 오면 펼침
            const bOpen = U.btn(KP.ui("look", "👀") + " 펼쳐 보기", "btn hwFold");
            head.appendChild(bOpen);
            ctx.tap(bOpen, () => {
              KP.audio.sfx("open");
              box.classList.add("open");
            });
          }
          const grid = U.el("div", "hwTiles");
          s.items.forEach((it) => {
            const t = U.btn('<span class="ch">' + (it.kind === "line" ? KP.E(it.label) : it.label) + '</span><span class="st"></span>', "hwTile" + (it.kind === "word" || String(it.label).length > 2 ? " word" : ""));
            t.style.setProperty("--c", it.color);
            const idx = ctx.items.indexOf(it);
            ctx.tap(t, () => self.openItem(ctx, idx));
            t.dataset.idx = idx;
            grid.appendChild(t);
            ctx.tiles[idx] = t;
          });
          box.appendChild(grid);
          book.appendChild(box);
        });
        ctx.vBook.appendChild(book);
      },

      start(ctx) {
        if (cfg.bookSig && cfg.bookSig() !== ctx.bookSig) this.buildBook(ctx);
        const w = KP.nbWant && KP.nbWant.id === cfg.id ? KP.nbWant : null;
        KP.nbWant = null;
        ctx.from = w && w.from && KP.GAMES[w.from.id] ? w.from : null;
        ctx.bBook.innerHTML = ctx.from ? KP.ui("back", "↩️") + " " + ctx.from.name : cfg.bookBtn || KP.ui("hm-dex", "📒") + " 목차";
        if (cfg.start) return cfg.start(ctx, this);
        const want = w ? w.ch : null;
        const i = want != null ? ctx.items.findIndex((it) => it.ch === want) : -1;
        if (i >= 0) this.openItem(ctx, i, true);
        else this.showBook(ctx, true);
      },
      stop(ctx) {
        ctx.tok = (ctx.tok || 0) + 1;
      },
      /** 이 공책을 연 놀이(ABC 놀이·한글 놀이 등)의 하던 화면으로 */
      goBack(ctx) {
        const f = ctx.from;
        KP.audio.sfx("back");
        KP.nbBack = { id: f.id, mode: f.mode, at: Date.now() };
        KP.open(f.id);
      },

      /* ================= 이어 쓰기 저장 (cfg.resume, 칸이 여러 개인 낱말) ================= */
      loadProg(it) {
        if (!cfg.resume || !it) return null;
        const p = KP.store.get(cfg.key + ":prog", null);
        const n = this.cellsOf(it).length;
        // 칸 수·별 수가 맞을 때만 (놀이가 바뀌어 옛 기록이 안 맞으면 처음부터)
        if (!p || p.id !== it.id || p.n !== n || !(p.ci > 0 && p.ci < n) || !Array.isArray(p.stars) || p.stars.length !== p.ci || !Array.isArray(p.ink)) return null;
        return p;
      },
      saveProg(ctx) {
        if (!cfg.resume || ctx.it.kind === "line") return;
        KP.store.set(cfg.key + ":prog", { id: ctx.it.id, n: ctx.cells.length, ci: ctx.ci + 1, stars: ctx.cellStars.slice(0, ctx.ci + 1), ink: ctx.cellInk.slice(0, ctx.ci + 1) });
      },
      clearProg() {
        if (cfg.resume) KP.store.set(cfg.key + ":prog", null);
      },
      /** 쓴 선을 작게 줄여 둠: 아주 짧은 토막은 합치고 소수 한 자리까지 (9칸이어도 수십 KB 안쪽) */
      packInk(segs) {
        const r = (v) => Math.round(v * 10) / 10;
        const out = [];
        let a = null;
        segs.forEach((s, i) => {
          if (!a) a = s.slice();
          else {
            a[2] = s[2];
            a[3] = s[3];
          }
          const nx = segs[i + 1];
          const joined = nx && nx[0] === s[2] && nx[1] === s[3];
          if (!joined || Math.hypot(a[2] - a[0], a[3] - a[1]) >= 2) {
            out.push(a.map(r));
            a = null;
          }
        });
        return out;
      },

      /* ================= 목차 ================= */
      nextIdx(ctx) {
        const i = ctx.items.findIndex((it) => !it.noNext && !ctx.stars[it.id]); // noNext: 차례에 넣지 않는 칸(내 이름)
        return i < 0 ? 0 : i;
      },
      showBook(ctx, first) {
        const U = KP.u;
        ctx.tok = (ctx.tok || 0) + 1;
        if (cfg.showBook) {
          ctx.vBook.classList.remove("on");
          ctx.vPage.classList.remove("on");
          return cfg.showBook(ctx, this);
        }
        ctx.vBook.classList.add("on");
        ctx.vPage.classList.remove("on");
        const nx = this.nextIdx(ctx);
        ctx.items.forEach((it, i) => {
          const t = ctx.tiles[i];
          const n = ctx.stars[it.id] || 0;
          t.querySelector(".st").innerHTML = n ? "<b>" + "★".repeat(n) + "</b>" + "★".repeat(3 - n) : "☆☆☆";
          t.classList.toggle("next", i === nx);
          // 다 쓴 칸: 그 글자의 그림 친구 (🔢 처럼 뜻 없는 그림은 빼고, 낱말 칸은 낱말 그림)
          const em = n && it.word && it.word[1] !== "🔢" ? it.word[1] : "";
          let pal = t.querySelector(".pal");
          if (em && !pal) {
            pal = U.el("span", "pal" + (ctx.palSeen ? " new" : ""), KP.E(em));
            t.appendChild(pal);
          } else if (!em && pal) pal.remove();
        });
        ctx.palSeen = true;
        // 다음 칸이 접힌 묶음 안에 있으면 펼침
        const nsec = ctx.tiles[nx] && ctx.tiles[nx].closest(".hwSec.fold");
        if (nsec) nsec.classList.add("open");
        const done = Object.keys(ctx.stars).length;
        // 화면에는 쓴 개수, 말로는 숫자를 빼고(숫자가 붙으면 자연 음성이 없어 기기 목소리가 됨)
        if (done) ctx.say("✍️ 쓰기 공책이에요! " + done + "개 썼어요. 반짝이는 칸부터 써 봐요!", "쓰기 공책이에요! 반짝이는 칸부터 써 봐요!");
        else ctx.say("✍️ 쓰기 공책이에요! " + (cfg.firstHint || "첫 칸부터 시작해 볼까요?"));
        if (!first) KP.audio.sfx("open");
        ctx.hint(() => ctx.tiles[nx], "반짝이는 칸을 눌러요!");
        ctx.after(60, () => ctx.tiles[nx] && ctx.tiles[nx].scrollIntoView && ctx.tiles[nx].scrollIntoView({ block: "center", behavior: "smooth" }));
      },

      /* ================= 쓰기 페이지 ================= */
      /** 한 항목을 쓰는 칸 목록 */
      cellsOf(it) {
        if (it.kind === "line") return [{ strokes: it.strokes, mode: "dot", demo: true }, { strokes: it.strokes, mode: "faint" }, { strokes: it.strokes, mode: "faint" }];
        if (it.kind === "word") {
          const sm = !!cfg.partSmall;
          const sy = (s) => (sm && cfg.partSyl ? cfg.partSyl(s) : sm); // 3 = 받침 글자(3층)
          const a = it.parts.map((s) => ({ strokes: cfg.partStrokes(s), mode: "dot", demo: true, syl: sy(s), ch: s }));
          if (it.modes) return it.modes.flatMap((m) => it.parts.map((s) => ({ strokes: cfg.partStrokes(s), mode: m, demo: m === "dot", syl: sy(s), ch: s })));
          if (cfg.wordOnce) return a; // 낱말을 한 줄만 (긴 낱말이 두 배로 늘어나지 않게 — ABC 쓰기 공책)
          const b = it.parts.map((s) => ({ strokes: cfg.partStrokes(s), mode: "faint", syl: sy(s), ch: s }));
          return a.concat(b);
        }
        const cells = [
          { strokes: it.strokes, mode: "dot", demo: true, syl: it.syl, ch: it.ch },
          { strokes: it.strokes, mode: "faint", syl: it.syl, ch: it.ch },
          { strokes: it.strokes, mode: "alone", syl: it.syl, ch: it.ch },
        ];
        // it.cells === 2: '보고 따라 쓰기 → 혼자 쓰기' 2칸 (두 자리 수처럼 한 칸이 긴 항목 — 3칸이면 1분을 넘김)
        return it.cells === 2 ? [cells[0], cells[2]] : cells;
      },
      openItem(ctx, idx, quiet, resume) {
        const U = KP.u;
        ctx.tok = (ctx.tok || 0) + 1;
        ctx.idx = (idx + ctx.items.length) % ctx.items.length;
        const it = (ctx.it = ctx.items[ctx.idx]);
        ctx.cells = this.cellsOf(it);
        ctx.ci = 0;
        ctx.cellStars = [];
        ctx.cellInk = [];
        const prog = resume ? this.loadProg(it) : null;
        ctx.vBook.classList.remove("on");
        ctx.vPage.classList.add("on");
        ctx.stamp.classList.remove("on");
        ctx.vPage.style.setProperty("--c", it.color);
        // 공책 줄 칸
        ctx.line.innerHTML = "";
        ctx.cellEls = ctx.cells.map((c, i) => {
          const e = U.el("div", "hwCell", c.ch && it.kind === "word" ? c.ch : String(i + 1));
          ctx.line.appendChild(e);
          return e;
        });
        if (!quiet) KP.audio.sfx("open");
        if (prog) {
          // 지난번에 쓰던 칸부터: 쓴 칸은 그대로 채워 보여 줌
          ctx.ci = prog.ci;
          ctx.cellStars = prog.stars.slice();
          ctx.cellInk = prog.ink.slice();
          prog.ink.forEach((segs, i) => this.miniCell(ctx, i, segs));
        }
        ctx.sayQ = !!prog;
        ctx.introP = this.sayIntro(it);
        this.startCell(ctx);
      },
      /** 시작 안내: 자연 음성이 있는 말을 고름 — "가를 써 봐요!" 가 없으면 "가! 써 봐요!" 처럼 조각으로.
          영어 글자·낱말은 한국어 안내에 자연 음성이 있으면 한국어로만 (영어 이름 + 한국어는 너무 김) */
      sayIntro(it) {
        const U = KP.u;
        const nat = (t) => !!(KP.voice._natUrls && KP.voice._natUrls(t));
        if (it.kind === "line") return KP.voice.say(it.guide);
        if (it.intro) return KP.voice.say(it.intro); // 항목이 정한 안내 (내 이름: "{부름} 이름을 써 봐요!")
        const tail = it.kind === "word" ? " 한 글자씩!" : "";
        const full = U.josa(it.say, "을/를") + " 써 봐요!" + tail;
        const part = it.say + "! 써 봐요!" + tail;
        if (nat(full)) return KP.voice.say(full);
        if (nat(part)) return KP.voice.say(part);
        if (it.en) {
          // 영어 이름(자연 음성) + "써 봐요!"
          KP.voice.en(it.en + "!");
          return KP.voice.say("써 봐요!" + tail, { queue: true });
        }
        return KP.voice.say(full);
      },
      startCell(ctx) {
        const U = KP.u;
        const it = ctx.it;
        const cell = (ctx.cell = ctx.cells[ctx.ci]);
        ctx.cellEls.forEach((e, i) => e.classList.toggle("cur", i === ctx.ci));
        // 왼쪽 본보기
        const big = it.kind === "line" ? KP.E(it.from) + (it.to !== it.from ? '<span style="font-size:.5em;color:#c9cede">→</span>' + KP.E(it.to) : "") : it.kind === "word" ? cell.ch : it.label;
        const step = it.kind === "line" ? (cell.mode === "dot" ? "① 점선 따라 긋기" : ctx.ci === 1 ? "② 흐린 선 따라 긋기" : "③ 한 번 더!") : cell.mode === "dot" ? "① 보고 따라 쓰기" : cell.mode === "faint" ? "② 흐린 글씨 따라 쓰기" : "③ 보고 혼자 쓰기";
        let pic = "";
        if (it.kind === "line") pic = '<div class="pic"><span>' + it.name + "</span></div>";
        else if (it.word) pic = '<div class="pic">' + (it.card ? '<img class="card" alt="" src="assets/cards/' + it.card + '.webp">' : KP.E(it.word[1])) + "<span>" + (it.kind === "word" ? it.word[0] : "<b>" + it.word[0][0] + "</b>" + it.word[0].slice(1)) + "</span></div>";
        ctx.model.innerHTML = '<div class="hwStepName">' + step + '</div><div class="big">' + big + "</div>" + pic;
        if (it.card) this.cardFallback(ctx.model.querySelector("img.card"), it.word[1]);
        // [다시 보기]는 모든 칸에서 (혼자 쓰기 칸은 본보기 자리에서만 보여 줌 — demo 참고)
        ctx.bShow.classList.remove("hwDone");
        ctx.bDone.classList.remove("glowNext");
        ctx.T.talks = 0; // 쓰는 중 도움말 횟수 (칸마다 새로)
        ctx.T.peeking = false;
        this.fit(ctx);
        this.cellReset(ctx);
        const say = cell.mode === "dot" ? (cell.demo ? "잘 봐요! 이렇게 써요." : "점선을 따라 써요!") : cell.mode === "faint" ? "흐린 글씨를 따라 써요!" : "이번엔 혼자 써 볼까요? 옆의 글자를 보고 써요!";
        ctx.say((it.kind === "line" ? "〰️ " : "✍️ ") + step.replace(/^. /, "") + (it.kind === "word" ? " · " + cell.ch : ""), false);
        ctx.instr = say;
        const stok = ctx.tok;
        if (cell.demo && (ctx.ci === 0 || it.kind === "word"))
          // 첫 칸은 "대문자 에이를 써 봐요!" 를 끝까지 듣고 시범 (예전엔 0.9초 만에 "잘 봐요!"가 잘라 버림)
          Promise.all([ctx.wait(it.kind === "word" && ctx.ci > 0 ? 200 : 900), Promise.race([ctx.introP, ctx.wait(4000)])]).then(async () => {
            const gone = () => !ctx._active || stok !== ctx.tok || ctx.cell !== cell;
            if (gone()) return;
            if (ctx.T.demoing) return; // 그사이 아이가 [다시 보기]를 눌러 벌써 시범 중 — 처음부터 다시 틀어 "잘 봐요!…" 를 자르지 않게
            // 방금 [다 썼어요]를 눌러 나온 도움말("먼저 써 볼까요?…")은 다 듣고 시범 (최대 1.6초). 그 밖에는 기다리지 않음
            if (performance.now() - (ctx.nagAt || 0) < 2500) {
              for (let i = 0; i < 20 && KP.voice.busy(); i++) await ctx.wait(80);
              if (gone() || ctx.T.demoing) return;
            }
            if (ctx.T.ink.length) return KP.voice.say(say); // 벌써 쓰기 시작했으면 시범 대신 안내만
            this.demo(ctx);
          });
        else KP.voice.say(say, ctx.sayQ ? { queue: true } : undefined); // 이어 쓰기로 중간 칸부터 열면 이름 안내 뒤에 이어서
        ctx.sayQ = false;
        ctx.introP = null;
        ctx.hint(() => this.startPoint(ctx), cell.mode === "alone" ? "옆의 글자를 보고 써요!" : "노란 동그라미에서 시작해요!");
      },
      /** 그림 카드를 못 읽으면 이모지로 (CSP 때문에 인라인 onerror 대신 addEventListener) */
      cardFallback(img, emoji) {
        if (!img) return;
        const swap = () => {
          if (!img.isConnected) return;
          const t = document.createElement("span");
          t.innerHTML = KP.E(emoji);
          img.replaceWith(...t.childNodes);
        };
        img.addEventListener("error", swap, { once: true });
        if (img.complete && !img.naturalWidth && img.src) swap();
      },
      fit(ctx) {
        const w = ctx.board.clientWidth,
          h = ctx.board.clientHeight;
        if (!w || !h) return;
        const sz = Math.max(150, Math.min(w - 10, h - 10, 640));
        const d = Math.min(devicePixelRatio || 1, 2);
        [ctx.gcv, ctx.icv].forEach((c) => {
          c.style.width = c.style.height = sz + "px";
          c.width = c.height = Math.round(sz * d);
        });
      },
      /** 획을 잘게 나눈 점 (획 진행 순서대로) */
      points(strokes) {
        const out = [];
        (strokes || []).forEach((s, si) => {
          if (s.o) {
            const [cx, cy, r] = s.o;
            const n = Math.max(10, Math.ceil((2 * Math.PI * r) / 3));
            for (let k = 0; k <= n; k++) {
              const a = -Math.PI / 2 - (k / n) * Math.PI * 2; // 위에서 시작, 시계 반대 방향
              out.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, s: si, hit: false });
            }
          } else {
            for (let k = 1; k < s.length; k++) {
              const [x1, y1] = s[k - 1],
                [x2, y2] = s[k];
              const n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 3));
              for (let j = k === 1 ? 0 : 1; j <= n; j++) out.push({ x: x1 + ((x2 - x1) * j) / n, y: y1 + ((y2 - y1) * j) / n, s: si, hit: false });
            }
          }
        });
        return out;
      },
      cellReset(ctx) {
        const T = ctx.T;
        const c = ctx.cell;
        T.pts = this.points(c.strokes);
        T.n = (c.strokes || []).length;
        T.sdone = new Array(T.n).fill(false);
        // 획별 안내 점 (획마다 따라온 정도를 잼)
        T.byS = [];
        T.pts.forEach((q) => (T.byS[q.s] = T.byS[q.s] || []).push(q));
        T.done = false;
        T.pend = false;
        T.ink = [];
        T.segs = [];
        T.pid = null;
        T.last = null;
        T.demoing = false;
        T.offAt = 0;
        T.offFired = false;
        T.nudges = 0;
        T.lifts = []; // 획마다 '쓰다 말고 손을 뗀' 횟수
        T.low = false;
        T.was = T.ownAt = null;
        ctx.spot.classList.remove("on", "run");
        T.guideTok = (T.guideTok || 0) + 1;
        ctx.dtok = (ctx.dtok || 0) + 1;
        T.color = ctx.it.kind === "line" ? ctx.it.color : "#33395e";
        ctx.icv.getContext("2d").clearRect(0, 0, ctx.icv.width, ctx.icv.height);
        this.drawGuide(ctx);
      },
      /** 아래 판: 공책 칸 + 안내 글씨 */
      drawGuide(ctx) {
        const T = ctx.T,
          c = ctx.cell,
          it = ctx.it;
        const cv = ctx.gcv,
          g = cv.getContext("2d");
        const k = cv.width / 100;
        g.clearRect(0, 0, cv.width, cv.height);
        if (cfg.paper === "abc") {
          // 영어 쓰기 4줄: 윗줄 · 가운데 점선 · 밑줄(빨강) · 아랫줄 점선
          const line = (y, col, dash, w) => {
            g.strokeStyle = col;
            g.lineWidth = w * k;
            g.setLineDash(dash ? [2.2 * k, 2 * k] : []);
            g.beginPath();
            g.moveTo(0, y * k);
            g.lineTo(100 * k, y * k);
            g.stroke();
          };
          line(14, "#b9c8e8", false, 0.8);
          line(47, "#b9c8e8", true, 0.8);
          line(82, "#f08c7d", false, 1.1);
          line(96, "#d6deef", true, 0.7);
          g.setLineDash([]);
        } else {
          // 십자 점선 (쓰기 칸)
          g.strokeStyle = "#f6c9bd";
          g.lineWidth = 0.7 * k;
          g.setLineDash([2 * k, 2 * k]);
          g.beginPath();
          g.moveTo(50 * k, 0);
          g.lineTo(50 * k, 100 * k);
          g.moveTo(0, 50 * k);
          g.lineTo(100 * k, 50 * k);
          g.stroke();
          g.setLineDash([]);
        }
        const strokes = c.strokes || [];
        const path = (s) => {
          g.beginPath();
          if (s.o) g.arc(s.o[0] * k, s.o[1] * k, s.o[2] * k, 0, Math.PI * 2);
          else s.forEach(([x, y], j) => (j ? g.lineTo(x * k, y * k) : g.moveTo(x * k, y * k)));
        };
        const lw = (c.syl === 3 ? 7.5 : c.syl ? 9 : 13) * k; // syl 3 = 받침 글자(3층) — 획 사이가 좁아 가늘게
        g.lineCap = g.lineJoin = "round";
        const nextS = T.sdone.indexOf(false);
        strokes.forEach((s, si) => {
          if (c.mode === "alone" && !T.done) return;
          const done = T.sdone[si];
          const now = si === nextS && !T.done; // 지금 쓸 획
          g.strokeStyle = done ? it.color : c.mode === "dot" ? (now ? "#e1e5f1" : "#eceef5") : "#dde3f2";
          g.globalAlpha = done ? 0.28 : 1;
          g.lineWidth = lw;
          path(s);
          g.stroke();
          g.globalAlpha = 1;
          if (c.mode === "dot" && !done) {
            g.strokeStyle = now ? "#6f7aa6" : "#c3c9dd";
            g.lineWidth = (now ? 1.7 : 1.1) * k;
            g.setLineDash([2.4 * k, 2.6 * k]);
            path(s);
            g.stroke();
            g.setLineDash([]);
          }
        });
        // 방향 화살표 (따라 쓰기 칸)
        if (c.mode === "dot") {
          strokes.forEach((s, si) => {
            if (T.sdone[si] || si !== nextS) return;
            const P = T.pts.filter((q) => q.s === si);
            if (P.length < 4) return;
            const a = P[Math.floor(P.length * 0.5)],
              b = P[Math.min(P.length - 1, Math.floor(P.length * 0.5) + 2)];
            const ang = Math.atan2(b.y - a.y, b.x - a.x);
            // 획 옆으로 살짝 비켜서 그림
            const off = (c.syl === 3 ? 6.5 : c.syl ? 7.5 : 10.5) * k;
            let ox = Math.cos(ang - Math.PI / 2) * off,
              oy = Math.sin(ang - Math.PI / 2) * off;
            // 칸 가장자리 밖으로 나가면(받침 글자의 맨 윗획 등) 획 반대쪽에 그림
            const ex = a.x + ox / k,
              ey = a.y + oy / k;
            if (ex < 4 || ex > 96 || ey < 4 || ey > 96) {
              ox = -ox;
              oy = -oy;
            }
            const x = a.x * k + ox,
              y = a.y * k + oy,
              L = (c.syl ? 4 : 5.5) * k;
            g.strokeStyle = "#ff7452";
            g.fillStyle = "#ff7452";
            g.lineWidth = 1.2 * k;
            g.beginPath();
            g.moveTo(x - Math.cos(ang) * L, y - Math.sin(ang) * L);
            g.lineTo(x + Math.cos(ang) * L * 0.4, y + Math.sin(ang) * L * 0.4);
            g.stroke();
            g.beginPath();
            g.moveTo(x + Math.cos(ang) * L, y + Math.sin(ang) * L);
            g.lineTo(x + Math.cos(ang + 2.5) * L * 0.6, y + Math.sin(ang + 2.5) * L * 0.6);
            g.lineTo(x + Math.cos(ang - 2.5) * L * 0.6, y + Math.sin(ang - 2.5) * L * 0.6);
            g.closePath();
            g.fill();
          });
        }
        // 시작점 번호 (따라 쓰기: 모든 획 / 흐린 글씨: 다음 획만)
        if (!T.done && c.mode !== "alone") {
          // 번호 동그라미가 서로 겹치지 않게 놓은 자리를 기억 (ㄷ·ㄹ·ㅁ·ㅌ, '피'처럼 획이 많은 글자)
          const ru = c.syl === 3 ? 3.7 : c.syl ? 4.2 : 5.6;
          const placed = [];
          strokes.forEach((s, si) => {
            const mine = T.pts.filter((z) => z.s === si);
            let p = mine[0];
            if (!p) return;
            // 앞 획의 번호와 겹치면 이 획을 따라 조금씩 옮겨 겹치지 않는 첫 자리에
            const free = (z) => placed.every((q) => Math.hypot(q.x - z.x, q.y - z.y) >= ru * 2.1);
            if (!free(p)) p = mine.find((z) => free(z) && Math.hypot(z.x - mine[0].x, z.y - mine[0].y) < 40) || mine.find((z) => Math.hypot(z.x - mine[0].x, z.y - mine[0].y) >= (c.syl ? 8 : 11)) || p;
            placed.push(p);
            if (T.sdone[si]) return;
            if (c.mode === "faint" && si !== nextS) return;
            const r = ru * k;
            const isNext = si === nextS;
            g.fillStyle = isNext ? "#ffd23f" : "#fff";
            g.strokeStyle = isNext ? "#fff" : "#c3c9dd";
            g.lineWidth = 1.2 * k;
            g.beginPath();
            g.arc(p.x * k, p.y * k, r, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            if (it.kind !== "line" && T.n > 1) {
              g.fillStyle = isNext ? "#1b2550" : "#8b93b3";
              g.font = r * 1.3 + "px Jua, sans-serif";
              g.textAlign = "center";
              g.textBaseline = "middle";
              g.fillText(String(si + 1), p.x * k, p.y * k + 0.06 * r);
            }
          });
        }
        // 선 긋기: 출발·도착 그림
        if (it.kind === "line" && T.pts.length) {
          const P = T.pts;
          const a = P[0],
            z = P[P.length - 1];
          KP.drawE(g, it.from, a.x * k, a.y * k, 14 * k);
          if (it.to !== it.from || Math.hypot(a.x - z.x, a.y - z.y) > 10) KP.drawE(g, it.to, z.x * k, z.y * k, 14 * k);
        }
      },
      startPoint(ctx) {
        const T = ctx.T;
        if (!ctx.vPage.classList.contains("on") || T.done || T.demoing) return null;
        if (ctx.cell && ctx.cell.mode === "alone") return null; // 혼자 쓰기: 정답 위치를 알려 주지 않음
        const ni = T.sdone.indexOf(false);
        // 쓰다 만 획이면 처음이 아니라 '아직 안 지나간 첫 지점'을 가리킴
        const P = T.byS[ni] || [];
        const p = (P.length && this.ownOf(P) >= 0.3 && P.find((q) => !q.hit)) || P[0];
        if (!p) return null;
        const r = ctx.icv.getBoundingClientRect();
        return { x: r.left + (p.x / 100) * r.width, y: r.top + (p.y / 100) * r.height };
      },

      /* ---- 획순 시범: 연필이 한 획씩 써 보임 ---- */
      /** 획이 여러 개인 글자는 "하나, 둘, 셋…" 세며 그림 (선 긋기·한 획 글자는 세지 않음) */
      counts(ctx) {
        return ctx.it.kind !== "line" && (ctx.cell.strokes || []).length > 1;
      },
      demo(ctx) {
        const T = ctx.T;
        const c = ctx.cell;
        if (!c || ctx.T.done) return;
        if (c.mode === "alone") return this.peek(ctx); // 혼자 쓰기: 쓰는 칸은 그대로, 본보기 자리에서만 보여 줌
        if (T.ink.length && !T.demoing) this.cellReset(ctx); // 쓴 것을 지우고 시범 (화면과 점수가 어긋나지 않게)
        const tok = ctx.tok; // 화면을 떠나면 멈춤
        const dtok = (ctx.dtok = (ctx.dtok || 0) + 1); // 다시 보기를 누르면 이전 시범 멈춤
        const alive = () => ctx._active && tok === ctx.tok && dtok === ctx.dtok && ctx.cell === c;
        T.demoing = true;
        ctx.spot.classList.remove("on");
        const g = ctx.icv.getContext("2d");
        const k = ctx.icv.width / 100;
        const count = this.counts(ctx);
        const intro = KP.voice.say(ctx.it.kind === "line" ? "잘 봐요! 이렇게 그어요." : count ? "잘 봐요!" : "잘 봐요! 이렇게 써요.");
        this.playStrokes(ctx, {
          g,
          k,
          lw: (c.syl === 3 ? 5.5 : c.syl ? 6.5 : 8.5) * k,
          alive,
          count,
          wait: count ? intro : null, // 세는 글자는 "잘 봐요!"가 끝난 뒤 "하나"와 함께 첫 획 시작
          done: () => {
            // 획이 짧아 시범이 빨리 끝나도 "잘 봐요! 이렇게 써요." 를 끝까지 듣고 다음 안내
            Promise.all([intro, ctx.wait(700)]).then(() => {
              if (!alive()) return;
              g.clearRect(0, 0, ctx.icv.width, ctx.icv.height);
              T.demoing = false;
              KP.voice.say(ctx.it.kind === "line" ? "이제 따라 그어 봐요! 동그라미에서 시작!" : T.n > 1 ? "이제 따라 써 봐요! 1번 동그라미부터!" : "이제 따라 써 봐요! 동그라미에서 시작!");
              ctx.hint(() => this.startPoint(ctx), "노란 동그라미에서 시작해요!");
            });
          },
        });
      },
      /** 시범 멈추기 (시범 중 아이가 쓰는 칸을 누름): 연필 그림을 지우고 바로 쓸 수 있게 */
      stopDemo(ctx) {
        const T = ctx.T;
        if (!T.demoing) return;
        KP.voice.stop && KP.voice.stop();
        this.cellReset(ctx); // demoing=false, dtok 올림 → 시범 루프·"이제 따라 써 봐요" 안내가 멈춤
        T.demoStopped = (T.demoStopped || 0) + 1; // 점검용
        ctx.hint(() => this.startPoint(ctx), "노란 동그라미에서 시작해요!");
      },
      /** 혼자 쓰기 칸 [다시 보기]: 왼쪽 본보기 위에 작은 카드로 획순을 보여 주고 사라짐.
          쓰는 칸에는 아무 선도 안 그려서(위치를 알려 주지 않음) 아이가 쓴 글씨도 그대로 남음 */
      peek(ctx) {
        const c = ctx.cell;
        const big = ctx.model.querySelector(".big");
        if (!big) return;
        const old = big.querySelector(".hwPeek");
        if (old) old.remove();
        const r = big.getBoundingClientRect();
        const side = Math.round(Math.max(r.width, r.height, 60));
        const d = Math.min(devicePixelRatio || 1, 2);
        const cv = document.createElement("canvas");
        cv.className = "hwPeek";
        cv.style.width = cv.style.height = side + "px";
        cv.width = cv.height = Math.round(side * d);
        big.appendChild(cv);
        const tok = ctx.tok;
        const ptok = (ctx.ptok = (ctx.ptok || 0) + 1);
        const alive = () => ctx._active && tok === ctx.tok && ptok === ctx.ptok && ctx.cell === c && cv.isConnected;
        const g = cv.getContext("2d");
        const k = cv.width / 100;
        const count = this.counts(ctx);
        // 흐린 바탕 글씨 (모양 전체) — 그 위에 연필이 한 획씩
        const under = () => {
          g.fillStyle = "#fff";
          g.fillRect(0, 0, cv.width, cv.height);
          g.strokeStyle = "#e3e7f2";
          g.lineWidth = (c.syl === 3 ? 7.5 : c.syl ? 9 : 13) * k;
          g.lineCap = g.lineJoin = "round";
          (c.strokes || []).forEach((s) => {
            g.beginPath();
            if (s.o) g.arc(s.o[0] * k, s.o[1] * k, s.o[2] * k, 0, Math.PI * 2);
            else s.forEach(([x, y], j) => (j ? g.lineTo(x * k, y * k) : g.moveTo(x * k, y * k)));
            g.stroke();
          });
        };
        ctx.T.peeking = true;
        const intro = KP.voice.say(count ? "잘 봐요!" : "잘 봐요! 이렇게 써요.");
        this.playStrokes(ctx, {
          g,
          k,
          lw: (c.syl === 3 ? 5.5 : c.syl ? 6.5 : 8.5) * k,
          alive,
          count,
          under,
          wait: count ? intro : null,
          done: () => {
            Promise.all([intro, ctx.wait(900)]).then(() => {
              if (!alive()) return;
              cv.remove();
              ctx.T.peeking = false;
              KP.voice.say("이제 써 봐요!");
            });
          },
        });
      },
      /** 획을 한 획씩 연필로 그려 보임 (시범·본보기 보기 함께 씀)
          o: {g, k, lw, alive(), count(획 번호 세기), wait(이 Promise 뒤 시작), under(바탕 그리기), done()} */
      playStrokes(ctx, o) {
        const U = KP.u;
        const T = ctx.T;
        const c = ctx.cell;
        const { g, k } = o;
        const W = g.canvas.width,
          H = g.canvas.height;
        const byS = [];
        T.pts.forEach((p) => (byS[p.s] = byS[p.s] || []).push(p));
        if (!byS.length) return;
        let si = 0,
          j = 0,
          pause = 0,
          ready = !o.wait;
        const speed = c.syl ? 85 : 75; // 점/초
        // 세며 그릴 때는 짧은 획(꼭지)도 말과 맞게 조금 천천히 (한 획 최소 0.45초), 획 사이도 조금 더 쉼
        const minDur = o.count ? 0.45 : 0;
        const gapPause = o.count ? (c.syl ? 0.32 : 0.42) : c.syl ? 0.22 : 0.35;
        const begin = (s) => {
          KP.audio.note(KP.audio.SCALE[(s * 2) % 8], { inst: "marimba", dur: 0.2, vol: 0.2 });
          if (o.count && U.NAT[s + 1]) KP.voice.say(U.NAT[s + 1], { queue: true }); // "하나", "둘", "셋"…
        };
        if (o.wait) {
          const go = () => {
            if (ready) return;
            ready = true;
            if (o.alive()) begin(0);
          };
          ctx.after(1500, go); // 말이 끝났다는 소식이 안 오는 기기 대비 (놀이를 나가면 함께 정리됨)
          Promise.resolve(o.wait).then(go, go);
        } else begin(0);
        const drawUpTo = () => {
          g.clearRect(0, 0, W, H);
          if (o.under) o.under();
          g.strokeStyle = ctx.it.color;
          g.lineWidth = o.lw;
          g.lineCap = g.lineJoin = "round";
          for (let s = 0; s <= si && s < byS.length; s++) {
            const P = byS[s];
            const upto = s < si ? P.length : Math.min(P.length, Math.floor(j) + 1);
            if (upto < 1) continue;
            g.beginPath();
            g.moveTo(P[0].x * k, P[0].y * k);
            for (let q = 1; q < upto; q++) g.lineTo(P[q].x * k, P[q].y * k);
            g.stroke();
          }
          const P = byS[Math.min(si, byS.length - 1)];
          if (!P || !P.length) return;
          const tip = P[Math.max(0, Math.min(P.length - 1, Math.floor(j)))];
          KP.drawE(g, "✏️", tip.x * k + 6 * k, tip.y * k - 6 * k, 13 * k);
        };
        if (o.under) drawUpTo();
        ctx.loop((dt) => {
          if (!o.alive()) return false;
          if (!ready) return;
          if (pause > 0) {
            pause -= dt;
            return;
          }
          const L = byS[si].length - 1;
          j += dt * (minDur ? Math.min(speed, Math.max(1, L) / minDur) : speed);
          if (j >= L) {
            j = L;
            drawUpTo();
            si++;
            j = 0;
            pause = gapPause;
            if (si >= byS.length) {
              o.done();
              return false;
            }
            begin(si);
            return;
          }
          drawUpTo();
        });
      },

      /* ---- 펜·손가락 입력 ---- */
      setupInk(ctx) {
        const U = KP.u;
        const ink = ctx.icv;
        const g = ink.getContext("2d");
        const T = (ctx.T = { pts: [], pid: null, pen: false, ink: [], segs: [] });
        const pos = (e) => {
          const r = ink.getBoundingClientRect();
          return { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100, p: e.pressure };
        };
        const width = (p) => (ctx.cell && ctx.cell.syl ? (ctx.cell.syl === 3 ? 0.65 : 0.75) : 1) * (T.isPen ? 3.5 + 6 * Math.min(1, p > 0 ? p : 0.5) : 10);
        ink.addEventListener("pointerdown", (e) => {
          e.preventDefault();
          KP.audio.unlock();
          if (e.pointerType === "pen") T.penAt = Date.now();
          else if (e.pointerType === "touch" && Date.now() - (T.penAt || 0) < 3000) return; // 펜으로 쓰는 중 닿은 손바닥 (펜을 내려놓으면 손가락으로 쓸 수 있음)
          // 시범 중에 아이가 먼저 쓰기 시작하면: 시범을 멈추고 바로 쓰게 (예전엔 시범이 끝날 때까지 무시돼 첫 획이 안 남음)
          if (T.demoing && !T.done && ctx.cell && T.pid === null) this.stopDemo(ctx);
          this.guideStop(ctx); // 다시 쓰기 시작 → '이어 쓸 길' 동그라미·자동 마무리 취소
          if (T.done || T.demoing || T.pid !== null || !ctx.cell) return; // 쓰는 중(pointerup 유실 포함)의 다른 손가락은 무시 — 마무리는 1.1초 타이머가 맡음
          T.pid = e.pointerId;
          try {
            ink.setPointerCapture(e.pointerId);
          } catch (_) {}
          T.isPen = e.pointerType === "pen";
          T.last = pos(e);
          const w = width(T.last.p);
          T.segs.push([T.last.x, T.last.y, T.last.x, T.last.y, w]);
          const k = ink.width / 100;
          g.fillStyle = T.color;
          g.beginPath();
          g.arc(T.last.x * k, T.last.y * k, (w / 2) * k, 0, Math.PI * 2);
          g.fill();
          T.ink.push({ x: T.last.x, y: T.last.y });
          T.offAt = 0;
          T.offFired = false;
          T.was = T.sdone.slice(); // 손을 댈 때 이미 끝나 있던 획 (hit 참고)
          T.gAll = T.gOn = 0;
          T.tail = null;
          T.tid = (T.tid || 0) + 1; // 몇 번째 손댐인지 (hit 의 tk, liftDone 참고)
          T.ownAt = T.byS.map((P) => this.ownOf(P)); // 손을 댈 때 획마다 직접 써 둔 정도 (liftHelp 참고)
          this.hit(ctx, T.last);
          this.offCheck(ctx, T.last);
        });
        ink.addEventListener("pointermove", (e) => {
          if (e.pointerType === "pen") T.penAt = Date.now(); // 펜으로 길게 쓰는 동안에도 손바닥 무시 유지
          if (e.pointerId !== T.pid || T.done) return;
          const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
          const list = evs.length ? evs : [e];
          const k = ink.width / 100;
          g.strokeStyle = T.color;
          g.lineCap = g.lineJoin = "round";
          for (const ev of list) {
            const p = pos(ev);
            const d = U.dist(T.last.x, T.last.y, p.x, p.y);
            if (d < 0.25) continue;
            const w = width(p.p);
            g.lineWidth = w * k;
            g.beginPath();
            g.moveTo(T.last.x * k, T.last.y * k);
            g.lineTo(p.x * k, p.y * k);
            g.stroke();
            T.segs.push([T.last.x, T.last.y, p.x, p.y, w]);
            const n = Math.max(1, Math.ceil(d / 2));
            for (let j = 1; j <= n; j++) {
              const q = { x: T.last.x + ((p.x - T.last.x) * j) / n, y: T.last.y + ((p.y - T.last.y) * j) / n };
              T.ink.push(q);
              this.hit(ctx, q);
            }
            if (d > 1.2 && Math.random() < 0.12) KP.audio.sfx("rub");
            if (T.pend) T.moveAt = Date.now(); // 다 찬 뒤에도 쓰는 중 → 자동 마무리 미룸
            T.last = p;
            if (T.done) break;
          }
          if (T.last && !T.done && !T.pend) this.offCheck(ctx, T.last);
        });
        const end = (e) => {
          if (e.pointerType === "pen") T.penAt = Date.now();
          if (e.pointerId !== T.pid) return;
          T.pid = null;
          T.last = null;
          T.offAt = 0;
          T.offFired = false;
          // 획을 다 따라온 뒤에도 손을 뗄 때까지 선을 그림 → 손을 떼면 마무리 (끝부분이 끊긴 채 완성되지 않게)
          if (T.pend || this.liftDone(ctx)) return this.finishCell(ctx, false);
          this.liftHelp(ctx);
          // 혼자 쓰기·흐린 글씨: [다 썼어요]를 눌러도 될 만큼 썼으면 반짝 (누르면 거절되는 때는 반짝이지 않게)
          if (!T.done && ctx.cell && this.enough(ctx)) ctx.bDone.classList.add("glowNext");
        };
        ink.addEventListener("pointerup", end);
        ink.addEventListener("pointercancel", end);
        ink.addEventListener("lostpointercapture", end);
      },
      redrawInk(ctx) {
        const T = ctx.T;
        const g = ctx.icv.getContext("2d"),
          k = ctx.icv.width / 100;
        g.clearRect(0, 0, ctx.icv.width, ctx.icv.height);
        g.strokeStyle = T.color;
        g.lineCap = g.lineJoin = "round";
        T.segs.forEach(([a, b, c, d, w]) => {
          g.lineWidth = w * k;
          g.beginPath();
          g.moveTo(a * k, b * k);
          g.lineTo(c * k + 0.01, d * k);
          g.stroke();
        });
      },
      /** 판정 범위: 안내 글씨 굵기 정도 (넓으면 옆으로 지나가도 된 걸로 쳐짐). 손가락은 펜보다 조금 넓게 */
      radius(ctx) {
        const c = ctx.cell;
        const base = (c.syl ? 5.5 : c.mode === "alone" ? 8.5 : 7.5) + (ctx.T.isPen ? 0 : c.syl ? 1 : 1.5);
        if (ctx.T.isPen) return base;
        // 손가락: 화면이 작은 폰에서 작은 글씨 칸(가~호, 10~100)도 최소 28px 은 되게 (태블릿은 원래 값이 더 커서 그대로)
        const w = ctx.icv.clientWidth || 0;
        return w > 0 ? Math.max(base, Math.min(12, 2800 / w)) : base;
      },
      /** 쓰는 중 부드러운 도움: 아직 안 쓴 획에서 판정 범위의 1.5배 넘게 벗어난 채 0.6초 넘게 쓰면 이어 쓸 곳을 반짝.
          (흐린 글씨 칸은 획 순서를 따지지 않으므로 '안 쓴 획 아무 데나' 가까우면 벗어난 걸로 치지 않음)
          혼자 쓰기 칸은 정답 위치를 알려 주지 않으므로 하지 않음 */
      offCheck(ctx, p) {
        const T = ctx.T,
          c = ctx.cell;
        if (!c || c.mode === "alone" || T.done || T.demoing || !T.n) return;
        const far = (1.5 * this.radius(ctx)) ** 2;
        let near = false;
        for (let si = 0; si < T.n && !near; si++) {
          if (T.sdone[si]) continue;
          for (const q of T.byS[si])
            if ((q.x - p.x) ** 2 + (q.y - p.y) ** 2 < far) {
              near = true;
              break;
            }
        }
        if (near) {
          T.offAt = 0;
          T.offFired = false;
          return;
        }
        const now = performance.now();
        if (!T.offAt) T.offAt = now;
        if (T.offFired || now - T.offAt < 600) return;
        T.offFired = true; // 한 번 벗어날 때 한 번만 (다시 선 위로 오거나 손을 떼면 새로)
        this.nudge(ctx);
      },
      /** 이어 쓸 곳(지금 쓸 획에서 아직 안 지나간 첫 지점) 반짝 + 말 (5초에 한 번, 같은 칸에서 3번까지) */
      nudge(ctx) {
        const T = ctx.T,
          c = ctx.cell;
        const ni = T.sdone.indexOf(false);
        if (ni < 0) return;
        const P = T.byS[ni];
        const q = P.find((z) => !z.hit) || P[0];
        const br = ctx.board.getBoundingClientRect(),
          r = ctx.icv.getBoundingClientRect();
        const dpx = Math.max(44, ((this.radius(ctx) * 2.4) / 100) * r.width);
        const s = ctx.spot.style;
        s.left = r.left - br.left + (q.x / 100) * r.width + "px";
        s.top = r.top - br.top + (q.y / 100) * r.height + "px";
        s.width = s.height = dpx + "px";
        KP.u.replay(ctx.spot, "on");
        const st = (ctx.spotTok = (ctx.spotTok || 0) + 1);
        ctx.after(2100, () => st === ctx.spotTok && ctx.spot.classList.remove("on"));
        T.nudges = (T.nudges || 0) + 1; // 점검용
        const now = performance.now();
        if (now - (T.talkAt || -1e9) < 5000 || (T.talks || 0) >= 3) return;
        T.talkAt = now;
        T.talks = (T.talks || 0) + 1;
        const first = T.talks === 1;
        KP.voice.say(ctx.it.kind === "line" ? "반짝이는 곳에서 이어서 그려요!" : !first ? "끝까지 따라가요!" : c.mode === "dot" ? "점선을 따라 써요!" : "흐린 글씨를 따라 써요!");
      },
      /** 획을 끝까지 못 긋고 손을 뗐을 때: 그 획의 남은 길을 동그라미가 달려가며 보여 줌 + "끝까지 따라가요!"
          70% 넘게 썼으면(빠진 곳 30% 이하) 1.8초 안에 이어 쓰지 않을 때 그 획은 다 쓴 것으로 — 별은 실제로 쓴 만큼.
          혼자 쓰기 칸은 위치를 알려 주지 않으므로 길은 안 보여 주고 넘어가기만 함 */
      liftHelp(ctx) {
        const T = ctx.T,
          c = ctx.cell;
        if (!c || T.done || T.pend || T.demoing || !T.n) return;
        let best = -1,
          cov = 0,
          gap = 1;
        // 방금 그은 선으로 다른 획을 하나 완성했으면, 이 획에 새로 찍힌 점은 스친 것일 수 있음 → 60% 는 써야 '쓰다 만 획'
        const made = !!T.was && T.sdone.some((v, i) => v && !T.was[i]);
        for (let si = 0; si < T.n; si++) {
          if (T.sdone[si]) continue;
          const m = this.strokeCover(T.byS[si], !!c.strokes[si].o);
          // 다른 획을 쓰다 스쳐 찍힌 점은 '쓰다 만 획'이 아님 → 그 획을 직접 30% 넘게 쓴 것만 (own, hit() 참고)
          // (이미 끝난 획과 겹친 획은 own 이 그쪽에 붙을 수 있어 fr 도 봄 — a·u 의 세로획)
          const own = Math[made ? "min" : "max"](this.ownOf(T.byS[si]), this.frOf(T.byS[si]));
          if (made && own < 0.6 && !(T.ownAt[si] >= 0.3)) {
            T.byS[si].forEach((q) => (q.own = false));
            continue;
          }
          if (own >= 0.3 && m.cov > cov) {
            best = si;
            cov = m.cov;
            gap = m.gap;
          }
        }
        if (best < 0) return;
        const tk = (T.guideTok = (T.guideTok || 0) + 1);
        const dt0 = ctx.dtok;
        if (c.mode !== "alone") this.guideRun(ctx, best, tk);
        // 칸을 가로질러 마구 그은 선(글자 위로 간 것이 80% 미만)은 길만 보여 주고 봐주지 않음 — 낙서 몇 번에 저절로 완성되지 않게
        if ((T.gOn || 0) < (T.gAll || 0) * 0.8) return;
        // 같은 획을 여러 번 그어 본 아이는 더 너그럽게·빨리: 두 번째부터 0.35초, 세 번째부터는 절반만 써도
        const n = (T.lifts[best] = (T.lifts[best] || 0) + 1);
        const low = cov < 0.7 || gap > 0.3;
        if (low && !(n >= 3 && cov >= 0.5 && gap <= 0.5)) return;
        ctx.after(n > 1 ? 350 : 1800, () => {
          if (tk !== T.guideTok || dt0 !== ctx.dtok || ctx.cell !== c || T.pid !== null || T.done || T.demoing || T.sdone[best]) return;
          T.sdone[best] = true;
          T.eased = (T.eased || 0) + 1; // 점검용
          if (low) T.low = true; // 절반만 쓴 획을 봐준 칸은 별 1개 (열쇠 별 기준에 안 걸리게)
          ctx.spot.classList.remove("on", "run");
          if (c.mode !== "alone") {
            KP.audio.note(KP.audio.SCALE[(best * 2) % 8], { inst: "marimba", dur: 0.22, vol: 0.2 });
            this.drawGuide(ctx);
          }
          if (T.sdone.every(Boolean)) this.finishCell(ctx, false);
          else this.liftHelp(ctx); // 덜 쓴 획이 또 있으면 그 획도
        });
      },
      guideStop(ctx) {
        const T = ctx.T;
        T.guideTok = (T.guideTok || 0) + 1;
        ctx.spot.classList.remove("run");
      },
      /** 이어 쓸 길: 안 지나간 첫 지점에서 획 끝까지 동그라미가 두 번 달려감 */
      guideRun(ctx, si, tk) {
        const T = ctx.T,
          c = ctx.cell;
        const P = T.byS[si];
        let a = P.findIndex((q) => !q.hit);
        if (a < 0) a = P.findIndex((q) => !q.fr); // 옆 획을 쓰며 미리 지나간 획: 직접 안 그은 곳부터
        if (a < 0) return;
        const Q = P.slice(Math.max(0, a - 1));
        const br = ctx.board.getBoundingClientRect(),
          r = ctx.icv.getBoundingClientRect();
        const dpx = Math.max(44, ((this.radius(ctx) * 2.2) / 100) * r.width);
        const s = ctx.spot.style;
        s.width = s.height = dpx + "px";
        const put = (q) => {
          s.left = r.left - br.left + (q.x / 100) * r.width + "px";
          s.top = r.top - br.top + (q.y / 100) * r.height + "px";
        };
        ctx.spotTok = (ctx.spotTok || 0) + 1; // 앞서 반짝이던 도움의 '끄기' 예약을 무효로
        const st = ctx.spotTok;
        ctx.spot.classList.remove("on");
        ctx.spot.classList.add("run");
        const dur = KP.u.clamp(Q.length / 30, 0.7, 1.4); // 한 번 달려가는 시간(초)
        let t = 0,
          n = 0;
        put(Q[0]);
        ctx.loop((dt) => {
          if (tk !== T.guideTok || st !== ctx.spotTok || ctx.cell !== c || T.done) {
            if (st === ctx.spotTok) ctx.spot.classList.remove("run");
            return false;
          }
          t += dt;
          const u = KP.u.clamp((t - 0.25) / dur, 0, 1);
          put(Q[Math.round(u * (Q.length - 1))]);
          if (t < dur + 0.5) return;
          t = 0;
          if (++n >= 2) {
            ctx.spot.classList.remove("run");
            return false;
          }
        });
        const now = performance.now();
        if (now - (T.talkAt || -1e9) < 5000 || (T.talks || 0) >= 3) return;
        T.talkAt = now;
        T.talks = (T.talks || 0) + 1;
        KP.voice.say(ctx.it.kind === "line" ? "반짝이는 곳에서 이어서 그려요!" : "끝까지 따라가요!");
      },
      /** 획 하나를 '직접' 쓴 비율 (옆 획을 쓰다 스친 점은 빼고 — hit 의 own) */
      ownOf: (P) => P.filter((q) => q.own).length / P.length,
      /** 점에서 획(선)까지의 거리 */
      lineDist(P, p) {
        let m = Math.hypot(P[0].x - p.x, P[0].y - p.y);
        for (let i = 1; i < P.length; i++) {
          const a = P[i - 1],
            dx = P[i].x - a.x,
            dy = P[i].y - a.y,
            u = KP.u.clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
          m = Math.min(m, Math.hypot(a.x + dx * u - p.x, a.y + dy * u - p.y));
        }
        return m;
      },
      /** 획 하나를 '새로' 그은 비율 (아직 안 끝난 획 가운데 손가락에 가장 가까웠던 점 — hit 의 fr) */
      frOf: (P) => P.filter((q) => q.fr).length / P.length,
      /** 손을 뗄 때: 이번에 그은 선이 획 하나를 처음부터 끝까지 덮었는데 아무 획도 완성되지 않았으면 그 획을 완성으로
          (순서를 바꿔 u 의 세로획부터 쓴 때처럼, 겹친 다른 획 쪽에 표시가 붙은 경우). 다 끝나면 true */
      liftDone(ctx) {
        const T = ctx.T,
          c = ctx.cell;
        if (!c || T.done || T.demoing || !T.was || T.sdone.some((v, i) => v && !T.was[i])) return false;
        const R = this.radius(ctx);
        let best = -1,
          bf = -1;
        for (let si = 0; si < T.n; si++) {
          if (T.sdone[si]) continue;
          const Q = T.byS[si].map((q) => ({ x: q.x, y: q.y, hit: q.tk === T.tid }));
          const f = this.frOf(T.byS[si]);
          if (f > bf && this.covered(Q, c.strokes[si], R)) {
            best = si;
            bf = f;
          }
        }
        if (best < 0) return false;
        T.sdone[best] = true;
        if (c.mode !== "alone") {
          KP.audio.note(KP.audio.SCALE[(best * 2) % 8], { inst: "marimba", dur: 0.22, vol: 0.2 });
          this.drawGuide(ctx);
        }
        return T.sdone.every(Boolean);
      },
      /** 획 하나가 다 덮였는지: 85% 이상 + 크게 빠진 곳(획의 15% 넘게) 없음 + 끝점 도달. 아주 짧은 획(점·꼭지)은 콕 찍어도 */
      covered(P, stroke, R) {
        const a = P[0],
          z = P[P.length - 1];
        const closed = !!stroke.o || Math.hypot(a.x - z.x, a.y - z.y) < 4;
        const { cov, gap } = this.strokeCover(P, closed);
        // 획 끝까지 왔는지: 지나간 점 비율만 보면 판정 반지름 앞쪽 점·스스로 겹치는 획('8')때문에 65~75% 지점에서 '다 참'이 됨
        return !closed && P.length * 3 < R * 2 ? cov >= 0.5 : cov >= 0.85 && gap <= 0.15 && this.endReached(P, closed, R);
      },
      /** 획 하나를 얼마나 따라왔는지: 덮은 비율, 가장 길게 빠진 곳(획 길이 대비) */
      strokeCover(P, closed) {
        const n = P.length;
        let hit = 0,
          gap = 0,
          run = 0;
        // 닫힌 획(동그라미)은 끝과 처음이 이어져 있으므로 두 바퀴 돌며 빠진 곳을 잼
        for (let i = 0; i < (closed ? n * 2 : n); i++) {
          const h = P[i % n].hit;
          if (i < n && h) hit++;
          run = h ? 0 : run + 1;
          if (run > gap) gap = run;
        }
        return { cov: hit / n, gap: Math.min(1, gap / n) };
      },
      /** 펜이 지나간 안내 점 표시 → 그 획을 직접 긋고(fr) 다 덮었으면(covered) 그 획 완성 */
      hit(ctx, p) {
        const T = ctx.T,
          c = ctx.cell;
        if (T.done || T.pend) return;
        const R = this.radius(ctx);
        // 지금 어느 획을 쓰는 중인지 = 가장 가까운 획 (겹친 곳은 손을 댈 때 안 끝나 있던 획, 그다음 앞 번호)
        // → 그 획에서 손가락 바로 옆 점에만 own 표시.
        // hit 는 판정 반지름 안이면 옆 획 점에도 찍혀서, 안 쓴 짧은 획(가의 꼭지, ㅂ의 가로)이 '쓰다 만 획'으로 보임
        let near = -1,
          nd = 1e9;
        for (const q of T.pts) {
          const d = Math.hypot(q.x - p.x, q.y - p.y) + (T.was && T.was[q.s] ? 1 : 0);
          if (d < nd - 0.01) {
            nd = d;
            near = q.s;
          }
        }
        // 아직 안 끝난 획 가운데 가장 가까운 획 → fr 표시 (이것이 있어야 완성: a·u 처럼 겹친 획이 미리 차지 않게).
        // 똑같이 겹친 곳은 앞 번호 획. 방금 완성한 획의 남은 꼬리(반지름쯤)는 다음 획을 그은 것으로 치지 않음
        let open = -1,
          od = 1e9;
        for (let si = 0; si < T.n; si++) {
          if (T.sdone[si]) continue;
          const d = this.lineDist(T.byS[si], p);
          if (d < od - 0.3) {
            od = d;
            open = si;
          }
        }
        if (T.tail) {
          T.tail.left -= Math.hypot(p.x - T.tail.x, p.y - T.tail.y);
          T.tail.x = p.x;
          T.tail.y = p.y;
          if (T.tail.left <= 0) T.tail = null;
          else if (this.lineDist(T.byS[T.tail.s], p) <= od + 0.3) open = -1;
        }
        T.gAll = (T.gAll || 0) + 1; // 이번에 손을 대고 그은 선 중 글자 위로 간 정도 (낙서 가리기 — liftHelp)
        if (nd < R + 1) T.gOn = (T.gOn || 0) + 1;
        for (const q of T.pts) {
          const d = Math.hypot(q.x - p.x, q.y - p.y);
          if (d >= R) continue;
          q.hit = true;
          q.tk = T.tid;
          if (q.s === open && d < od + 2) q.fr = true;
          if (q.s === near && d < nd + 1.6) q.own = true;
        }
        const FRESH = 0.5; // 그 획을 직접 그은 정도 (옆 획을 쓰며 스친 것만으로는 완성되지 않음)
        let changed = false;
        for (let si = 0; si < T.n; si++) {
          if (T.sdone[si]) continue;
          const P = T.byS[si];
          if (this.frOf(P) >= FRESH && this.covered(P, c.strokes[si], R)) {
            T.sdone[si] = true;
            T.tail = { s: si, x: p.x, y: p.y, left: 2 * R + 2 };
            changed = true;
            if (c.mode !== "alone") KP.audio.note(KP.audio.SCALE[(si * 2) % 8], { inst: "marimba", dur: 0.22, vol: 0.2 });
          }
        }
        if (!changed) return;
        if (c.mode !== "alone") this.drawGuide(ctx);
        if (T.sdone.every(Boolean)) {
          if (T.pid === null) return this.finishCell(ctx, false);
          // 아직 쓰는 중: 손을 뗄 때 마무리 (그동안 선은 계속 그려짐).
          // 손을 안 떼면 '손가락이 1.1초 동안 안 움직였을 때' 마무리 (움직이는 동안은 다시 기다림, 최대 PEND_MAX)
          // — 천천히 쓰는 아이도 획 끝까지 그린 뒤 마무리됨 (예전엔 다 찬 순간부터 1.1초라 끝이 끊김, 4초 상한도 짧았음)
          const PEND_MAX = 10000;
          T.pend = true;
          T.pendAt = T.moveAt = Date.now();
          ctx.spot.classList.remove("on");
          const dt0 = ctx.dtok,
            cell = ctx.cell;
          const wait = () => {
            if (!T.pend || T.done || dt0 !== ctx.dtok || ctx.cell !== cell) return;
            const now = Date.now();
            if (now - T.moveAt >= 1100 || now - T.pendAt >= PEND_MAX) this.finishCell(ctx, false);
            else ctx.after(Math.max(50, Math.min(1100 - (now - T.moveAt), PEND_MAX - (now - T.pendAt))), wait);
          };
          ctx.after(1100, wait);
        }
      },
      /** 획 끝점 도달: 열린 획은 마지막 점, 닫힌 획(0·8·ㅇ)은 시작점 둘레(1.3R) 밖의 가장 끝 점을 지났는지
          (닫힌 획의 마지막 점은 시작점과 같은 자리라 처음 누를 때 이미 지나간 걸로 쳐지므로) */
      endReached(P, closed, R) {
        if (!closed) return !!P[P.length - 1].hit;
        const a = P[0],
          r2 = (1.3 * R) ** 2;
        for (let i = P.length - 1; i > 0; i--) if ((P[i].x - a.x) ** 2 + (P[i].y - a.y) ** 2 > r2) return !!P[i].hit;
        return true;
      },
      /** 칸 채점: 따라간 정도(coverage) + 선 안에 쓴 정도(accuracy) → 별 1~3 */
      grade(ctx) {
        const T = ctx.T,
          c = ctx.cell;
        const cov = T.pts.length ? T.pts.filter((q) => q.hit).length / T.pts.length : 0;
        // 선 안 판정도 폰의 작은 칸에서는 판정 반지름만큼은 넓게
        const R = Math.max(c.syl ? 8 : 11, this.radius(ctx) * 1.2);
        let inside = 0;
        for (const p of T.ink) {
          for (const q of T.pts) {
            if ((q.x - p.x) ** 2 + (q.y - p.y) ** 2 < R * R) {
              inside++;
              break;
            }
          }
        }
        const acc = T.ink.length ? inside / T.ink.length : 0;
        const sc = 0.6 * cov + 0.4 * acc;
        return sc >= 0.82 ? 3 : sc >= 0.58 ? 2 : 1;
      },
      /** [다 썼어요]로 넘어가도 될 만큼 썼는지: 전체 70%(혼자 쓰기 60%) + 획마다 절반 이상(혼자 쓰기 40%) + 획마다 직접 25% 이상 (첫 획만 긋고 넘어가지 않게) */
      enough(ctx) {
        const T = ctx.T,
          alone = ctx.cell.mode === "alone";
        if (T.ink.length < 8 || !T.pts.length) return false;
        const cov = T.pts.filter((q) => q.hit).length / T.pts.length;
        if (cov < (alone ? 0.6 : 0.7)) return false;
        return T.byS.every((P, si) => P.filter((q) => q.hit).length / P.length >= (alone ? 0.4 : 0.5) && (T.sdone[si] || this.frOf(P) >= 0.25));
      },
      finishCell(ctx, byButton) {
        const U = KP.u;
        const T = ctx.T;
        if (T.done || T.demoing || !ctx.cell) return;
        if (byButton) {
          // [다 썼어요]는 막혔을 때 넘어가는 용도 — 덜 썼으면 조금 더 쓰도록 안내
          if (!this.enough(ctx)) {
            KP.audio.sfx("tap");
            ctx.nagAt = performance.now(); // 이 도움말을 자동 시범이 자르지 않게 (칸 열기 쪽에서 봄)
            KP.voice.say(ctx.cell.mode === "alone" ? (T.ink.length < 8 ? "먼저 써 볼까요? 옆의 글자를 보고 써요!" : "조금 더! 옆의 글자를 보고 써요!") : T.ink.length < 8 ? "먼저 써 볼까요? 동그라미에서 시작해요!" : "아직 덜 썼어요! 회색 길을 끝까지 따라가요.");
            if (ctx.cell.mode !== "alone") ctx.hint(() => this.startPoint(ctx), "끝까지 따라가요!");
            return;
          }
        }
        T.done = true;
        T.pend = false;
        T.pid = null;
        this.guideStop(ctx);
        ctx.spot.classList.remove("on");
        const st = T.low ? 1 : this.grade(ctx);
        ctx.cellStars[ctx.ci] = st;
        if (cfg.onCell) cfg.onCell(ctx, ctx.cell, T);
        this.drawGuide(ctx);
        // 공책 줄 칸에 작게 남기기
        const cellEl = ctx.cellEls[ctx.ci];
        const mini = document.createElement("canvas");
        mini.width = mini.height = 120;
        const mg = mini.getContext("2d");
        mg.fillStyle = "#fff";
        mg.fillRect(0, 0, 120, 120);
        mg.globalAlpha = 0.5;
        mg.drawImage(ctx.gcv, 0, 0, 120, 120);
        mg.globalAlpha = 1;
        mg.drawImage(ctx.icv, 0, 0, 120, 120);
        cellEl.innerHTML = "";
        cellEl.appendChild(mini);
        cellEl.appendChild(U.el("span", "s", "★".repeat(st)));
        KP.audio.sfx("good");
        const praise = KP.voice.say(U.pick(st === 3 ? ["와, 아주 잘 썼어요!", "멋져요!", "최고예요!"] : st === 2 ? ["잘했어요!", "좋아요!"] : ["좋아요! 다음엔 선을 따라가 봐요!", "잘했어요! 점선을 보며 써요!"]));
        ctx.bDone.classList.remove("glowNext");
        const tok = ctx.tok,
          dt0 = ctx.dtok; // 그사이 [지우기]를 누르면(dtok 바뀜) 넘어가지 않음
        // 칭찬을 끝까지 듣고 다음 칸 (1.1초만 기다리면 긴 칭찬이 다음 칸 안내에 잘림)
        Promise.all([praise, ctx.wait(1100)]).then(() => {
          if (!ctx._active || tok !== ctx.tok || dt0 !== ctx.dtok) return;
          if (ctx.ci < ctx.cells.length - 1) {
            ctx.ci++;
            this.startCell(ctx);
          } else this.finishItem(ctx);
        });
        // 이어 쓰기용 저장 (마지막 칸은 저장하지 않음 — 완성(finishItem)에서 지움. 칭찬을 듣다 나가도 마지막 칸부터 이어짐)
        ctx.cellInk[ctx.ci] = cfg.resume ? this.packInk(T.segs) : null;
        if (ctx.ci < ctx.cells.length - 1) this.saveProg(ctx);
      },
      /** 이어 쓰기: 지난번에 쓴 칸을 공책 줄에 다시 그림 */
      miniCell(ctx, i, segs) {
        const e = ctx.cellEls[i];
        if (!e || !Array.isArray(segs)) return;
        const cv = document.createElement("canvas");
        cv.width = cv.height = 120;
        const g = cv.getContext("2d");
        g.fillStyle = "#fff";
        g.fillRect(0, 0, 120, 120);
        g.strokeStyle = "#33395e";
        g.lineCap = g.lineJoin = "round";
        segs.forEach(([a, b, c, d, w]) => {
          g.lineWidth = w * 1.2;
          g.beginPath();
          g.moveTo(a * 1.2, b * 1.2);
          g.lineTo(c * 1.2 + 0.01, d * 1.2);
          g.stroke();
        });
        e.innerHTML = "";
        e.appendChild(cv);
        e.appendChild(KP.u.el("span", "s", "★".repeat(ctx.cellStars[i] || 0)));
      },
      finishItem(ctx) {
        const U = KP.u;
        const it = ctx.it;
        this.clearProg();
        const avg = ctx.cellStars.reduce((a, b) => a + b, 0) / ctx.cellStars.length;
        const stars = Math.max(1, Math.min(3, Math.round(avg)));
        // 열쇠 별: 글자는 '혼자 쓰기 칸 ★★ 이상'일 때만. 낱말(혼자 쓰기 칸 없음 — 여러 글자를 이어 따라 쓰는 긴 항목)은 전체 ★★ 이상이면.
        // 선 긋기(따라 긋기만, 쉬움)는 공책 별·도장만, 열쇠 별 없음
        const alone = ctx.cells.map((c, i) => (c.mode === "alone" ? ctx.cellStars[i] || 0 : -1)).filter((v) => v >= 0);
        // (it.modes 로 혼자 쓰기 칸이 있는 낱말 — 내 이름 쓰기 — 은 글자처럼 혼자 쓰기 칸 기준)
        const keyStars = it.kind === "word" && !alone.length ? stars : alone.length ? Math.min.apply(null, alone) : 0;
        KP.earn && KP.earn.onNotebook(ctx, keyStars);
        const prev = ctx.stars[it.id] || 0;
        ctx.stars[it.id] = Math.max(prev, stars);
        KP.store.set(cfg.key, ctx.stars);
        // 세 개 완성할 때마다 스티커 한 장 — 새로 완성했거나 별이 늘었을 때만 셈 (같은 글자 반복으로 계속 받지 않게)
        const better = stars > prev;
        const n = (KP.store.get("nb:count", 0) || 0) + (better ? 1 : 0);
        if (better) KP.store.set("nb:count", n);
        if (better && n % 3 === 0 && KP.stickers) {
          const [e, nm] = KP.stickers.award();
          ctx.after(1600, () => KP.toast(e + " " + nm + " 스티커를 받았어요!"));
        }
        ctx.cellEls.forEach((e) => e.classList.remove("cur"));
        if (cfg.onDone && cfg.onDone(ctx, stars) === true) return;
        const word = stars === 3 ? "참 잘했어요" : stars === 2 ? "잘했어요" : "좋아요";
        ctx.stamp.innerHTML = "";
        const seal = U.el("div", "hwSeal", word.replace(" ", "<br>") + "<small>" + (it.kind === "line" ? it.name : it.label) + "</small>");
        const starsEl = U.el("div", "hwStars", [1, 2, 3].map((n) => '<span class="' + (n <= stars ? "" : "off") + '">' + KP.E("⭐") + "</span>").join(""));
        const row = U.el("div", "hwRes");
        const bRe = U.btn(KP.ui("redo", "🔄") + " 한 번 더", "btn big");
        const bNext = U.btn("다음 " + KP.ui("next", "▶️"), "btn big primary");
        const bList = U.btn(KP.ui("hm-dex", "📒") + " 목차", "btn big");
        row.append(bRe, bNext, bList);
        if (ctx.from) {
          const bFrom = U.btn(KP.ui("back", "↩️") + " " + ctx.from.name, "btn big");
          ctx.tap(bFrom, () => this.goBack(ctx));
          row.appendChild(bFrom);
        }
        // 다리 카드 (cfg.bridge: 그 글자의 그림·낱말 + 다른 놀이로 가는 단추) — 도장 옆에
        const br = cfg.bridge ? cfg.bridge(it) : null;
        if (br) {
          const top = U.el("div", "hwTop");
          const bx = U.el("div", "hwBridge");
          const card = U.btn(KP.E(br.pic) + "<span>" + br.label + "</span>", "bcard");
          const bGo = U.btn(br.btn, "btn");
          bx.append(card, bGo);
          top.append(seal, bx);
          ctx.stamp.append(top, starsEl, row);
          ctx.tap(card, () => br.tapSay && br.tapSay());
          ctx.tap(bGo, () => {
            KP.audio.sfx("open");
            br.go();
          });
        } else ctx.stamp.append(seal, starsEl, row);
        ctx.stamp.classList.add("on");
        ctx.tap(bRe, () => this.openItem(ctx, ctx.idx));
        ctx.tap(bNext, () => this.openItem(ctx, ctx.idx + 1));
        ctx.tap(bList, () => this.showBook(ctx));
        KP.audio.sfx("sparkle");
        if (it.en) KP.voice.en(it.en + "!");
        KP.voice.say(word + "! " + (it.doneSay || (it.kind === "line" ? it.name : it.say) + " 완성!"), it.en ? { queue: true } : undefined);
        if (br && br.say) br.say(); // 다리 카드 낱말 ("Apple!") — 칭찬 뒤에 이어서
        ctx.hint(() => (ctx.stamp.classList.contains("on") ? bNext : null), "다음 것도 써 볼까요?");
        KP.confetti && KP.confetti(stars === 3 ? 160 : 90);
      },
    });
  };
})(window.KP);
