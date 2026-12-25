/* 내 이름 쓰기 (2026-12-13, 차장 요청: "자기 이름을 넣어 두고 쓰는 공부 놀이")
   흐름(한 판 2~4분): 처음 화면 → ① 이름 퍼즐(섞인 글자 카드를 차례대로 콕 → 빈칸에, 글자 소리, 다 맞히면 이름 부르기)
                       → ② 쓰기 공책(notebook.js 엔진): 모든 글자 '따라 쓰기' → '흐린 글씨' → '혼자 쓰기'
                       → ③ 이름표: 혼자 쓰기 칸에서 아이가 직접 쓴 획을 모아 이름표 카드(색 테두리·별 스티커) → 내 작품(KP.db "art", kind "myname")에도 저장
   - 이어 쓰기(2026-12-24): 3글자 이름은 9칸이라 만 3~4세에게 길어서, 쓰다 나가도 다음에 '이어서 쓰기'로 그 칸부터(글씨도 그대로 남아 이름표에 들어감).
     한 단계(글자 수만큼)를 마칠 때마다 색종이, 처음 화면에는 쓴 칸 수만큼 노란 동그라미
   - 이름이 없거나(또는 한글 1~4글자가 아니면) '이름을 넣어 주세요' 화면: 어른 단추(KP.gate.adult) → 설정의 아이 이름 칸 / 한글 쓰기 공책으로 가기
   - 이름 글자는 코드·기록에 남기지 않음(별 기록 키는 이름의 FNV 지문, 이름표 그림에만 아이가 쓴 글씨)
   - 글자 획·이름 확인은 hwrite.js 의 KP.hangulWrite(sylStrokes·tier·kidName)
   - 열쇠 별: 엔진 규칙 그대로(혼자 쓰기 칸이 모두 ★★ 이상). 퍼즐은 정답 강요 없이 놀이로만(별 없음) */
"use strict";
(function () {
  const HW = () => KP.hangulWrite || null;
  const nameOk = () => (HW() ? HW().kidName() : "");
  const fnv = (t) => {
    let h = 0x811c9dc5;
    for (const ch of t) {
      h ^= ch.codePointAt(0);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h.toString(36);
  };
  const COLORS = ["#ff5b6e", "#ff8a3d", "#2f95f5", "#3fbf6a", "#8a63ee", "#d94fc2", "#14b8a6"];
  const FRAMES = ["#ff7aa8", "#59b8ff", "#ffb02e", "#4cc38a", "#a582ff"];
  const MAX_TAGS = 6; // 처음 화면에 보이는 지난 이름표 수

  /** 이름표 그림: 혼자 쓴 글씨(ink: [{ch, segs}]) → JPEG dataURL */
  function drawTag(ink, stars, frame) {
    const L = 220, // 글자 한 칸
      gap = 18,
      padX = 46,
      top = 92,
      bot = 70;
    const n = Math.max(1, ink.length);
    const W = Math.max(420, padX * 2 + n * L + (n - 1) * gap),
      H = top + L + bot;
    const cv = document.createElement("canvas");
    cv.width = W;
    cv.height = H;
    const g = cv.getContext("2d");
    const rr = (x, y, w, h, r) => {
      g.beginPath();
      g.moveTo(x + r, y);
      g.arcTo(x + w, y, x + w, y + h, r);
      g.arcTo(x + w, y + h, x, y + h, r);
      g.arcTo(x, y + h, x, y, r);
      g.arcTo(x, y, x + w, y, r);
      g.closePath();
    };
    // 바탕 + 색 테두리 + 안쪽 점선
    g.fillStyle = "#fffdf6";
    g.fillRect(0, 0, W, H);
    g.fillStyle = frame;
    rr(4, 4, W - 8, H - 8, 34);
    g.fill();
    g.fillStyle = "#fffdf6";
    rr(20, 20, W - 40, H - 40, 24);
    g.fill();
    g.strokeStyle = frame;
    g.globalAlpha = 0.45;
    g.lineWidth = 3;
    g.setLineDash([10, 8]);
    rr(30, 30, W - 60, H - 60, 18);
    g.stroke();
    g.setLineDash([]);
    g.globalAlpha = 1;
    // 위 띠: '내 이름'
    g.fillStyle = frame;
    rr(W / 2 - 110, 36, 220, 44, 22);
    g.fill();
    g.fillStyle = "#fff";
    g.font = "30px Jua, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("내 이름", W / 2, 59);
    // 글자 칸 (연한 십자 점선) + 아이가 쓴 글씨
    const x0 = (W - (n * L + (n - 1) * gap)) / 2;
    ink.forEach((it, i) => {
      const bx = x0 + i * (L + gap),
        by = top;
      g.strokeStyle = "#f6d9cf";
      g.lineWidth = 2;
      g.setLineDash([6, 6]);
      g.beginPath();
      g.moveTo(bx + L / 2, by + 8);
      g.lineTo(bx + L / 2, by + L - 8);
      g.moveTo(bx + 8, by + L / 2);
      g.lineTo(bx + L - 8, by + L / 2);
      g.stroke();
      g.setLineDash([]);
      const k = L / 100;
      g.strokeStyle = COLORS[i % COLORS.length];
      g.lineCap = g.lineJoin = "round";
      (it.segs || []).forEach(([a, b, c, d, w]) => {
        g.lineWidth = Math.max(5, w * k * 1.15);
        g.beginPath();
        g.moveTo(bx + a * k, by + b * k);
        g.lineTo(bx + c * k + 0.01, by + d * k);
        g.stroke();
      });
    });
    // 별 스티커 (모서리) + 받은 별 + 날짜
    const star = (cx, cy, r, rot, col) => {
      g.save();
      g.translate(cx, cy);
      g.rotate(rot);
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5,
          rad = i % 2 ? r * 0.48 : r;
        g.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      g.closePath();
      g.lineJoin = "round";
      g.lineWidth = r * 0.28;
      g.strokeStyle = "#fff";
      g.stroke();
      g.fillStyle = col;
      g.fill();
      g.restore();
    };
    star(46, 46, 30, -0.3, "#ffd23f");
    star(W - 48, 50, 26, 0.35, "#ff9ec4");
    star(W - 44, H - 46, 30, 0.2, "#7fd3ff");
    star(48, H - 44, 22, -0.2, "#a8e86b");
    for (let i = 0; i < 3; i++) star(W / 2 - 40 + i * 40, H - 42, 15, 0, i < stars ? "#ffc21a" : "#e6e8f0");
    g.fillStyle = "#9aa0bd";
    g.font = "22px Jua, sans-serif";
    g.textAlign = "right";
    g.fillText(KP.gate.monthDay(), W - 84, H - 40);
    return cv.toDataURL("image/jpeg", 0.88);
  }

  KP.notebook({
    id: "myname",
    icon: "🏷️",
    name: "내 이름 쓰기",
    cat: "study",
    key: "mn:stars",
    paper: "han",
    partSmall: true,
    partStrokes: (s) => HW().sylStrokes(s),
    partSyl: (s) => HW().tier(s),
    bookSig: nameOk,
    resume: true, // 쓰다 나가면 다음에 이어 쓰기 (엔진이 칸마다 저장)
    book() {
      const nm = nameOk();
      if (!nm) return [];
      return [
        {
          id: "name",
          name: "내 이름",
          items: [
            {
              id: "K" + fnv(nm),
              kind: "word",
              label: nm,
              ch: nm,
              say: nm,
              color: "#ff5b6e",
              word: ["내 이름", "🧒"],
              parts: [...nm],
              modes: ["dot", "faint", "alone"], // 모든 글자 따라 쓰기 → 흐린 글씨 → 혼자 쓰기
              intro: "{부름} 이름을 써 봐요! 한 글자씩!",
            },
          ],
        },
      ];
    },
    bookBtn: KP.ui("home", "🏠") + " 처음으로",

    setup(ctx, eng) {
      const U = KP.u;
      ctx.root.classList.add("mn");
      ctx.desk = KP.clayDesk(ctx, { who: "dog" }); // 점토 책상(바깥 꾸밈만)
      KP.css("myname", `
        /* 쓰기 칸 줄: 글자 수 × 3단계라 칸을 작게, 단계 사이는 조금 띄움 */
        .screen.mn .hwLine{flex-wrap:wrap;gap:5px;row-gap:5px}
        .screen.mn .hwCell{width:clamp(34px,min(5vw,7.5vh),60px)}
        .screen.mn .hwCell.gEnd{margin-right:10px}
        .screen.mn .hwCell.gEnd:last-child{margin-right:0}
        @media (max-aspect-ratio:1/1){.screen.mn .hwCell{width:min(8vw,46px)}.screen.mn .hwCell.gEnd{margin-right:6px}}
        @media (min-aspect-ratio:1/1) and (max-height:500px){.screen.mn .hwCell{width:30px}.screen.mn .hwLine{gap:3px;row-gap:3px}.screen.mn .hwCell.gEnd{margin-right:4px}}
        .mnView{flex:1;min-height:0;display:none;flex-direction:column;align-items:center;justify-content:center;gap:clamp(10px,2.2vh,22px);padding:10px 12px 14px;position:relative;overflow:hidden}
        .mnView.on{display:flex}
        /* 점토 책상 위: 글자는 크림색 판에, 카드는 두께·그림자 */
        .dkOn .mnNo .t,.dkOn .mnNo .s,.dkOn .mnShelf h3{background:#fff7e3;border-radius:16px;padding:3px 14px;box-shadow:0 3px 0 #e2c9a0,3px 7px 9px rgba(60,35,15,.22)}
        .dkOn .mnName span{box-shadow:0 6px 0 #e2cfae,5px 12px 14px rgba(60,35,15,.3),0 0 0 4px var(--c) inset}
        .dkOn .mnSlots span{box-shadow:0 0 0 4px #e3e7f2 inset,3px 6px 8px rgba(60,35,15,.2)}
        .dkOn .mnSlots span.cur{box-shadow:0 0 0 5px var(--star) inset,0 0 18px rgba(255,210,63,.7)}
        .dkOn .mnSlots span.in{box-shadow:0 6px 0 #e2cfae,5px 12px 14px rgba(60,35,15,.3),0 0 0 4px var(--c) inset}
        .dkOn .mnCard{box-shadow:0 7px 0 rgba(0,0,0,.18),5px 13px 14px rgba(60,35,15,.3)}
        .dkOn .mnArrow{color:#fff7e3}
        .dkOn .mnProg{background:#fff7e3;border-radius:999px;padding:5px 10px}
        .dkOn .mnTagCard img,.dkOn .mnTags button{box-shadow:0 6px 0 #e2cfae,6px 13px 15px rgba(60,35,15,.3)}
        /* 이름 글자 (처음 화면·퍼즐 칸) */
        .mnName{display:flex;gap:clamp(8px,1.6vw,16px);justify-content:center}
        .mnName span{width:clamp(70px,min(13vw,17vh),130px);aspect-ratio:1;border-radius:22px;background:#fff;color:var(--c);display:flex;align-items:center;justify-content:center;
          font-size:clamp(46px,min(9vw,12vh),92px);line-height:1;box-shadow:0 6px 0 rgba(47,58,102,.1),0 0 0 4px var(--c) inset}
        .mnProg{display:flex;gap:7px}
        .mnProg i{display:block;width:clamp(14px,1.8vw,20px);aspect-ratio:1;border-radius:50%;background:#fff;box-shadow:inset 0 0 0 3px #e3e7f2}
        .mnProg i.on{background:#ffc83d;box-shadow:0 2px 0 rgba(47,58,102,.18)}
        .mnProg i.end{margin-right:10px}
        .mnProg i.end:last-child{margin-right:0}
        .mnBtns{display:flex;gap:12px;flex-wrap:wrap;justify-content:center}
        .mnBtns .btn{min-height:64px}
        /* 지난 이름표 */
        .mnShelf{display:flex;flex-direction:column;align-items:center;gap:6px;max-width:100%;min-height:0}
        .mnShelf h3{margin:0;font-size:clamp(17px,2.2vw,22px);color:var(--night);font-weight:400}
        .mnTags{display:flex;gap:10px;overflow-x:auto;max-width:100%;padding:4px 6px 8px;-webkit-overflow-scrolling:touch}
        .mnTags button{flex:0 0 auto;border:0;padding:0;background:none;border-radius:12px;box-shadow:0 4px 0 rgba(47,58,102,.1)}
        .mnTags img{display:block;height:clamp(54px,11vh,96px);width:auto;border-radius:12px}
        /* 이름을 넣어 주세요 */
        .mnNo .pic{font-size:clamp(70px,min(14vw,20vh),150px);line-height:1;display:flex;gap:6px}
        .mnNo .t{font-size:clamp(26px,4vw,40px);color:var(--night);text-align:center}
        .mnNo .s{font-size:clamp(15px,1.9vw,19px);color:var(--ink2);text-align:center;max-width:560px}
        /* 퍼즐 */
        .mnSlots span{color:transparent;background:#fff;box-shadow:0 0 0 4px #e3e7f2 inset;position:relative}
        .mnSlots span::after{content:attr(data-g);position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#e9ecf5}
        .mnSlots span.cur{box-shadow:0 0 0 5px var(--star) inset,0 0 18px rgba(255,210,63,.7)}
        .mnSlots span.in{color:var(--c);box-shadow:0 6px 0 rgba(47,58,102,.1),0 0 0 4px var(--c) inset;animation:popIn .35s cubic-bezier(.2,1.5,.4,1)}
        .mnSlots span.in::after{content:none}
        .mnCards{display:flex;gap:clamp(10px,2vw,22px);justify-content:center;flex-wrap:wrap}
        .mnCard{width:clamp(76px,min(14vw,18vh),136px);aspect-ratio:1;border-radius:24px;border:0;background:var(--c);color:#fff;font:inherit;
          font-size:clamp(48px,min(9.5vw,12.5vh),96px);line-height:1;box-shadow:0 7px 0 rgba(0,0,0,.18);display:flex;align-items:center;justify-content:center}
        .mnCard:active{transform:translateY(4px);box-shadow:0 3px 0 rgba(0,0,0,.18)}
        .mnCard.used{visibility:hidden}
        .mnArrow{font-size:clamp(30px,5vh,46px);line-height:1;color:#c9cede}
        /* 이름표 */
        .mnTagCard img{display:block;max-width:min(92vw,900px);max-height:min(46vh,380px);width:auto;height:auto;border-radius:18px;box-shadow:0 8px 0 rgba(47,58,102,.12);animation:mnIn .6s cubic-bezier(.2,1.4,.4,1)}
        @keyframes mnIn{from{transform:scale(.6) rotate(-6deg);opacity:0}}
        .mnBig{position:absolute;inset:0;z-index:9;background:rgba(255,253,246,.94);display:none;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:12px}
        .mnBig.on{display:flex}
        .mnBig img{max-width:94%;max-height:70%;border-radius:18px;box-shadow:0 8px 0 rgba(47,58,102,.12)}
        @media (max-height:500px){
          .mnView{gap:8px;padding:6px 10px}
          .mnName span{width:clamp(56px,15vh,84px);font-size:clamp(36px,10vh,58px);border-radius:16px}
          .mnCard{width:clamp(60px,17vh,90px);font-size:clamp(38px,11vh,62px)}
          .mnBtns .btn{min-height:54px;padding:6px 14px;font-size:17px}
          .mnTags img{height:48px}
          .mnNo .pic{font-size:64px}.mnNo .t{font-size:24px}
          .mnTagCard img{max-height:46vh}
          .mnArrow{display:none}
        }
      `);
      const view = (cls) => {
        const v = U.el("div", "hwView mnView " + cls);
        ctx.body.appendChild(v);
        return v;
      };
      ctx.vMenu = view("mnMenu");
      ctx.vNo = view("mnNo");
      ctx.vPuz = view("mnPuz");
      ctx.vTag = view("mnTag");
      ctx.big = U.el("div", "mnBig");
      ctx.body.appendChild(ctx.big);
      ctx.mn = { eng };
      // 설정에서 이름을 넣거나 바꾸면(쓰는 중이 아닐 때) 바로 새로 시작
      KP.settings.on(() => {
        if (!ctx._active || ctx.vPage.classList.contains("on") || ctx.mnName === nameOk()) return;
        eng.start(ctx);
      });
    },

    start(ctx, eng) {
      ctx.desk.crowd.reset(); // 정답 직후 나갔다 오면 구석 친구가 만세 그림으로 남던 것
      if (nameOk() !== ctx.bookSig) eng.buildBook(ctx); // 엔진 start 가 맞춰 두지만, 설정 화면에서 이름을 바꿔 바로 다시 부를 때
      ctx.mnName = nameOk();
      ctx.big.classList.remove("on");
      return ctx.mnName ? showMenu(ctx, true) : showNo(ctx);
    },
    showBook(ctx) {
      showMenu(ctx);
    },
    onCell(ctx, cell, T) {
      ctx.desk.clap();
      if (cell.mode === "alone") ctx.mnInk[ctx.ci] = { ch: cell.ch, segs: T.segs.map((s) => s.slice()) };
      // 한 단계(따라 쓰기 / 흐린 글씨)를 마침 → 작은 축하 (마지막 단계는 이름표 축하가 따로 있음)
      const n = ctx.it.parts.length;
      if ((ctx.ci + 1) % n === 0 && ctx.ci < ctx.cells.length - 1) {
        KP.confetti && KP.confetti(60);
        KP.audio.sfx("sparkle");
        ctx.cellEls.slice(ctx.ci + 1 - n, ctx.ci + 1).forEach((e, i) => ctx.after(150 + i * 120, () => KP.u.replay(e, "jump")));
      }
    },
    onDone(ctx, stars) {
      showTag(ctx, stars);
      ctx.desk.cheer(); // 구석의 친구가 만세
      return true;
    },
  });

  /* ---------------- 화면 바꾸기 ---------------- */
  function only(ctx, v) {
    ctx.tok = (ctx.tok || 0) + 1; // 앞 화면의 늦은 동작(시범·칭찬 뒤 다음 칸) 멈춤
    [ctx.vBook, ctx.vPage, ctx.vMenu, ctx.vNo, ctx.vPuz, ctx.vTag].forEach((x) => x.classList.toggle("on", x === v));
    ctx.big.classList.remove("on");
    ctx.hint(null);
  }
  const nameTiles = (nm, cls) => '<div class="mnName ' + (cls || "") + '">' + [...nm].map((ch, i) => '<span style="--c:' + COLORS[i % COLORS.length] + '" data-g="' + ch + '">' + ch + "</span>").join("") + "</div>";

  /* ---------------- 이름이 없을 때 ---------------- */
  function showNo(ctx) {
    const U = KP.u;
    const v = ctx.vNo;
    only(ctx, v);
    const raw = (KP.kid && KP.kid.name()) || "";
    v.innerHTML =
      '<div class="pic">' + KP.E("🏷️") + KP.E("✏️") + '</div><div class="t">이름을 넣어 주세요</div><div class="s">' +
      (raw ? "엄마 아빠, 이 놀이는 한글 이름(1~4글자)으로 해요. 설정의 '아이 이름'을 한글로 바꿔 주세요." : "엄마 아빠, 설정의 '아이 이름' 칸에 이름을 넣으면 시작해요. 이름은 이 기기에만 저장돼요.") +
      "</div>";
    const row = U.el("div", "mnBtns");
    const bAdult = U.btn(KP.ui("lock", "🔒") + " 엄마 아빠 단추", "btn big primary");
    ctx.tap(bAdult, () => {
      KP.audio.sfx("tap");
      KP.gate.adult(() => {
        KP.openSettings();
        // 설정의 아이 이름 칸으로 바로
        setTimeout(() => {
          const inp = document.querySelector('.panel input[data-k="kidName"]');
          if (!inp) return;
          inp.scrollIntoView({ block: "center" });
          try {
            inp.focus({ preventScroll: true });
          } catch (e) {}
        }, 80);
      });
    });
    row.appendChild(bAdult);
    // 아이가 막힌 느낌이 들지 않게: 기다리는 동안 한글 쓰기 공책으로
    const hid = (KP.settings.get().hidden || {}).hwrite;
    if (KP.GAMES.hwrite && !hid) {
      const bGo = U.btn(KP.art("hwrite", "📓") + " 글자 쓰기 하러 가기", "btn big");
      ctx.tap(bGo, () => {
        KP.audio.sfx("open");
        KP.open("hwrite");
      });
      row.appendChild(bGo);
    }
    v.appendChild(row);
    ctx.say("🏷️ 엄마 아빠에게 이름을 넣어 달라고 해요!");
  }

  /* ---------------- 처음 화면 ---------------- */
  function showMenu(ctx, first) {
    const U = KP.u;
    const nm = nameOk();
    if (!nm) return showNo(ctx);
    const v = ctx.vMenu;
    only(ctx, v);
    v.innerHTML = nameTiles(nm);
    const row = U.el("div", "mnBtns");
    const prog = ctx.mn.eng.loadProg(ctx.items && ctx.items[0]);
    const bGo = U.btn(KP.ui("play", "▶️") + (prog ? " 처음부터" : " 시작!"), "btn big" + (prog ? "" : " primary"));
    const bWrite = U.btn(KP.ui("write", "✏️") + (prog ? " 이어서 쓰기" : " 바로 쓰기"), "btn big" + (prog ? " primary" : ""));
    if (prog) {
      // 쓰다 만 이름: 칸마다 동그라미(쓴 칸은 노랑) — 얼마나 남았는지 한눈에
      const dots = U.el("div", "mnProg", Array.from({ length: prog.n }, (_, i) => '<i class="' + (i < prog.ci ? "on" : "") + (i % nm.length === nm.length - 1 ? " end" : "") + '"></i>').join(""));
      v.appendChild(dots);
      row.append(bWrite, bGo);
    } else row.append(bGo, bWrite);
    v.appendChild(row);
    ctx.tap(bGo, () => showPuzzle(ctx));
    ctx.tap(bWrite, () => startWrite(ctx, !!prog));
    const shelf = U.el("div", "mnShelf");
    v.appendChild(shelf);
    if (!first) KP.audio.sfx("open");
    ctx.say(KP.who("🏷️ {부름} 내 이름 놀이를 해 볼까요?"), "{부름} 내 이름 놀이를 해 볼까요?");
    ctx.hint(() => (prog ? bWrite : bGo), "{부름} 내 이름 놀이를 해 볼까요?");
    // 지난 이름표 (이 이름으로 만든 것만, 새것부터)
    const tok = ctx.tok;
    const key = fnv(nm);
    // 종류별로만 읽음 (전체 작품을 다 읽으면 저가 기기에서 몇 초 걸림)
    (KP.works && KP.works.ofKind ? KP.works.ofKind("myname") : KP.db.all("art")).then((all) => {
      if (tok !== ctx.tok || !ctx._active) return;
      const tags = (all || []).filter((x) => x && x.kind === "myname" && x.nk === key && KP.safeImg(x.img)).reverse().slice(0, MAX_TAGS);
      if (!tags.length) return;
      shelf.appendChild(U.el("h3", "", KP.E("🏷️") + " 내 이름표"));
      const box = U.el("div", "mnTags");
      tags.forEach((t) => {
        const b = U.el("button");
        b.type = "button";
        const im = U.el("img");
        im.alt = "";
        im.src = KP.safeImg(t.img);
        b.appendChild(im);
        ctx.tap(b, () => showBig(ctx, t.img));
        box.appendChild(b);
      });
      shelf.appendChild(box);
    });
  }
  function showBig(ctx, img) {
    const U = KP.u;
    const b = ctx.big;
    b.innerHTML = "";
    const im = U.el("img");
    im.alt = "";
    im.src = KP.safeImg(img);
    const bBack = U.btn(KP.ui("back", "↩️") + " 돌아가기", "btn big");
    ctx.tap(bBack, () => {
      KP.audio.sfx("back");
      b.classList.remove("on");
    });
    b.append(im, bBack);
    b.classList.add("on");
    KP.audio.sfx("open");
    KP.voice.say("내 이름표예요!");
  }

  /* ---------------- ① 이름 퍼즐 ---------------- */
  function showPuzzle(ctx) {
    const U = KP.u;
    const nm = nameOk();
    if (!nm) return showNo(ctx);
    const v = ctx.vPuz;
    only(ctx, v);
    KP.audio.sfx("open");
    const parts = [...nm];
    v.innerHTML = nameTiles(nm, "mnSlots") + '<div class="mnArrow">⬆</div>';
    const slots = [...v.querySelectorAll(".mnSlots span")];
    // 카드 섞기 (이름 순서 그대로 나오지 않게)
    let order = parts.map((_, i) => i);
    for (let t = 0; t < 8 && parts.length > 1 && order.every((x, i) => parts[x] === parts[i]); t++) U.shuffle(order);
    const cards = U.el("div", "mnCards");
    v.appendChild(cards);
    let next = 0,
      done = false;
    const tok = ctx.tok;
    const mark = () => slots.forEach((s, i) => s.classList.toggle("cur", i === next));
    const nextCard = () => [...cards.children].find((c) => !c.classList.contains("used") && c.dataset.ch === parts[next]) || null;
    order.forEach((idx) => {
      const ch = parts[idx];
      const c = U.btn(ch, "mnCard");
      c.dataset.ch = ch;
      c.style.setProperty("--c", COLORS[idx % COLORS.length]);
      ctx.fast(c, () => {
        if (done || c.classList.contains("used")) return;
        if (ch !== parts[next]) {
          // 틀리면 부드럽게 흔들기만 (단계·별에 넣지 않음)
          U.replay(c, "wrong");
          KP.audio.sfx("tap");
          return;
        }
        c.classList.add("used");
        const s = slots[next];
        s.style.setProperty("--c", c.style.getPropertyValue("--c"));
        s.classList.add("in");
        KP.audio.sfx("snap");
        next++;
        mark();
        const say = KP.voice.say(ch + "!"); // 글자 소리 (녹음이 없는 글자는 기기 목소리)
        if (next < parts.length) {
          ctx.hint(nextCard, "다음 글자를 찾아요!");
          return;
        }
        done = true;
        ctx.hint(null);
        (async () => {
          await Promise.all([say, ctx.wait(500)]);
          if (tok !== ctx.tok) return;
          KP.audio.sfx("good");
          KP.confetti && KP.confetti(90);
          const p = ctx.say(KP.who("🎉 딩동댕! {부름} 이름 완성!"), "딩동댕! {부름} 이름 완성!");
          await Promise.all([p, ctx.wait(1600)]);
          if (tok !== ctx.tok) return;
          startWrite(ctx);
        })();
      });
      cards.appendChild(c);
    });
    mark();
    ctx.say(KP.who("🧩 {부름} 글자를 차례대로 골라요!"), "{부름} 글자를 차례대로 골라요! 첫 글자를 찾아요!");
    ctx.hint(nextCard, "첫 글자를 찾아요!");
  }

  /* ---------------- ② 쓰기 (공책 엔진) ---------------- */
  function startWrite(ctx, resume) {
    const eng = ctx.mn.eng;
    if (!nameOk() || !ctx.items || !ctx.items.length) return showNo(ctx);
    [ctx.vMenu, ctx.vNo, ctx.vPuz, ctx.vTag].forEach((x) => x.classList.remove("on"));
    ctx.big.classList.remove("on");
    ctx.mnInk = [];
    const prog = resume ? eng.loadProg(ctx.items[0]) : null;
    eng.openItem(ctx, 0, false, resume);
    // 지난번에 혼자 쓴 글씨도 이름표에 들어가게
    if (prog) prog.ink.forEach((segs, i) => ctx.cells[i].mode === "alone" && segs && (ctx.mnInk[i] = { ch: ctx.cells[i].ch, segs }));
    // 공책 줄 칸: 단계(따라 쓰기·흐린 글씨·혼자 쓰기)마다 살짝 띄움
    const n = ctx.it.parts.length;
    (ctx.cellEls || []).forEach((e, i) => e.classList.toggle("gEnd", i % n === n - 1));
  }

  /* ---------------- ③ 이름표 ---------------- */
  async function showTag(ctx, stars) {
    const U = KP.u;
    const nm = nameOk();
    const v = ctx.vTag;
    only(ctx, v);
    // 혼자 쓰기 칸(마지막 n칸)의 글씨를 글자 순서대로
    const n = ctx.it.parts.length;
    const ink = [];
    for (let i = ctx.cells.length - n; i < ctx.cells.length; i++) ink.push(ctx.mnInk[i] || { ch: ctx.cells[i].ch, segs: [] });
    const frame = U.pick(FRAMES);
    let img = "";
    try {
      img = drawTag(ink, stars, frame);
    } catch (e) {
      console.error(e);
    }
    const box = U.el("div", "mnTagCard");
    if (img) {
      const im = U.el("img");
      im.alt = "";
      im.src = img;
      box.appendChild(im);
    }
    const row = U.el("div", "mnBtns");
    const bRe = U.btn(KP.ui("redo", "🔄") + " 한 번 더", "btn big");
    const bMenu = U.btn(KP.E("🏷️") + " 내 이름표", "btn big primary");
    row.append(bRe, bMenu);
    v.append(box, row);
    ctx.tap(bRe, () => startWrite(ctx));
    ctx.tap(bMenu, () => showMenu(ctx));
    // 저장: 놀이 안 '내 이름표' + 내 작품(갤러리)
    if (img && nm) {
      const ok = await KP.db.put("art", { id: KP.newId(), kind: "myname", nk: fnv(nm), img, t: Date.now(), date: KP.gate.monthDay() });
      if (ok === false) KP.toast("이름표를 저장하지 못했어요");
      else KP.persist && KP.persist();
    }
    if (!ctx._active || !v.classList.contains("on")) return;
    const word = stars === 3 ? "참 잘했어요!" : stars === 2 ? "잘했어요!" : "좋아요!";
    ctx.say(KP.who("🏷️ {부름} 이름표 완성!"), false);
    // 축하(열쇠 별은 엔진이 이미 셈 → 단계·별에는 넣지 않음, 스티커도 엔진 규칙대로만)
    await ctx.win({ big: true, noLevel: true, sticker: false, msg: "{부름} 이름표 완성!", say: word + " {부름} 이름표 완성!" });
    if (ctx._active && v.classList.contains("on")) ctx.hint(() => bMenu, "다음 것도 써 볼까요?");
  }
})();
