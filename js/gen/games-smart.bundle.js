/* 자동 생성 — tools/build.js 묶음. 고치려면 원본(27개)을 고치고 다시 빌드 */

/* ==== js/games/smart/abc.js ==== */
/* ABC 놀이 — 위쪽 버튼으로 [배우기]/[퀴즈] 전환. (1단계는 배우기로, 2단계부터 퀴즈로 시작)
   배우기: A~Z 카드(대문자·소문자+그림+낱말). 누르면 크게 나오며 영어 발음 "A! Apple!"
           크게 본 카드는 바깥을 누를 때까지 그대로 — [따라 쓰기](ABC 쓰기 공책) · [다른 낱말] · 그림을 누르면 다시 읽기
   퀴즈 1단계: "Find A!" 글자 3개 (닮지 않은 글자만 — 쉬움은 그대로, 찍어 맞히기 방지)
   퀴즈 2단계(보기 3개): 글자 이름 듣고 찾기 · 그림 보고 첫 글자(낱말의 첫 글자를 ?로 가림) · 소문자 보고 짝꿍 대문자
   퀴즈 3단계(보기 4개): 위 세 가지 + 모양이 닮은 글자(E·F·H, O·Q·C·G …)
   (2026-12-24) 다섯 판 중 세 번째는 '모두 찾기'(KP.letterHunt), 틀린 보기는 흐려지고 두 번 틀리면 답 글자·그림을 카드에 보여 줌
   안내는 영어 + 한국어("에이를 찾아요!") 함께
   ── 2026-11-28 보강 (검토.md D·E) ──
   소리 탭(모든 단계): A~Z 글자 '소리'(파닉스) 카드 — "A는 애 소리! 애! 애! Apple!" (한국어 목소리 + 한국어식 소리 표기, ctx.PH)
   알파벳 노래(배우기 탭 맨 앞 카드): '반짝반짝 작은 별' 가락 한 음마다 글자 하나 — 음을 치고 그 글자 음성이 끝날 때까지
     기다린 뒤 다음 음(느린 기기에서도 목소리가 겹치거나 가락을 앞지르지 않음). 끝나면 큰 축하(단계·열쇠 별에는 안 넣음)
   4단계(형님): 퀴즈에 '소리 듣고 글자 찾기'(헷갈리는 소리끼리는 같은 판에 안 냄, 처음 8번은 쉬운 글자 10개·보기 3개)
     단어 만들기는 CVC 낱말 14개 — 글자를 고르면 소리로 읽고, 다 만들면 "크! 애! 트! Cat!" 칸이 차례로 반짝 */
"use strict";
/* ---------- 모두 찾기 판 (ABC·한글·숫자 배우기 퀴즈가 함께 씀, 2026-12-24) ----------
   흩어진 동그라미 8~12개 중 같은 글자 3~4개를 모두 찾기 — 보기 하나 고르기만 이어지던 퀴즈에 다섯 판에 한 번 섞음.
   KP.letterHunt(ctx, box, {targets:[글자…], others:[다른 글자…], color, big(위 카드 HTML), onAsk(), onHit(글자, 남은 수), wrongMsg(글자), onDone(big)})
   → 아직 못 찾은 정답 하나를 돌려주는 함수(힌트용). 틀림은 한 판에 2번까지만 진짜로 셈 */
KP.letterHunt = function (ctx, box, o) {
  const U = KP.u;
  KP.css("letterHunt", `
    .lhWrap{display:flex;flex-direction:column;align-items:center;gap:clamp(8px,2.2vh,20px);width:100%;--s:clamp(66px,min(11vw,17vh),124px);--g:clamp(8px,2vmin,22px);--n:var(--cl)}
    .lhAsk{display:flex;align-items:center;gap:clamp(8px,1.4vw,16px);background:#fff;border-radius:28px;padding:6px clamp(14px,2vw,26px);min-height:72px;box-shadow:var(--shadow);font-size:clamp(40px,min(6vw,9vh),66px);line-height:1;color:var(--c)}
    .lhSlots{display:flex;gap:8px}
    .lhSlots i{font-style:normal;width:1.15em;height:1.15em;font-size:.72em;border-radius:50%;box-shadow:inset 0 0 0 4px #e3e7f2;display:flex;align-items:center;justify-content:center;color:#fff}
    .lhSlots i.on{background:var(--c);box-shadow:none;animation:popIn .4s}
    .lhGrid{display:flex;flex-wrap:wrap;justify-content:center;gap:var(--g);max-width:calc(var(--n) * (var(--s) + var(--g)))}
    .lhO{position:relative;width:var(--s);height:var(--s);border-radius:50%;background:#fff;color:var(--ink);font-size:calc(var(--s) * .56);line-height:1;display:flex;align-items:center;justify-content:center;
      box-shadow:0 6px 0 rgba(47,58,102,.12);transform:translate(var(--dx),var(--dy));animation:itemIn .35s backwards;animation-delay:calc(var(--i) * 35ms)}
    .lhO:active{transform:translate(var(--dx),calc(var(--dy) + 4px))}
    .lhO.hit{background:var(--c);color:#fff;box-shadow:0 0 0 5px rgba(255,210,63,.85);pointer-events:none}
    .lhO.hit span{display:block;animation:jumpA .5s}
    .lhO.out{opacity:.32;pointer-events:none}
    @media (max-aspect-ratio:1/1){.lhWrap{--n:4;--s:clamp(66px,min(20vw,11vh),130px)}}
    @media (max-height:500px){.lhWrap{gap:6px;--s:clamp(64px,17vh,84px);--g:7px}.lhAsk{min-height:64px;padding:2px 16px;font-size:36px}}
  `);
  const wrap = U.el("div", "lhWrap");
  wrap.style.setProperty("--c", o.color);
  const ask = U.btn("<span>" + o.big + "</span>" + '<span class="lhSlots">' + "<i></i>".repeat(o.targets.length) + "</span>", "lhAsk");
  ctx.tap(ask, () => left && o.onAsk());
  const grid = U.el("div", "lhGrid");
  const all = U.shuffle(o.targets.map((v) => [v, 1]).concat(o.others.map((v) => [v, 0])));
  wrap.style.setProperty("--cl", Math.ceil(all.length / 2)); // 가로 화면은 두 줄, 세로는 네 개씩
  let left = o.targets.length,
    slips = 0;
  const els = all.map(([v, right], i) => {
    const b = U.btn("<span>" + v + "</span>", "lhO");
    b.style.setProperty("--i", i);
    b.style.setProperty("--dx", U.randf(-5, 5).toFixed(1) + "px");
    b.style.setProperty("--dy", U.randf(-4, 4).toFixed(1) + "px");
    if (right) b.dataset.right = "1";
    ctx.tap(b, () => {
      if (!left || b.classList.contains("hit") || b.classList.contains("out")) return;
      if (!right) {
        ctx.miss(b, o.wrongMsg(v), { soft: slips++ >= 2 });
        ctx.after(500, () => b.classList.add("out")); // 틀린 것은 흐려져 남은 것이 점점 줄어듦
        return;
      }
      b.classList.add("hit");
      delete b.dataset.right;
      const k = o.targets.length - left;
      left--;
      const s = ask.querySelectorAll(".lhSlots i")[k];
      s.textContent = v;
      s.classList.add("on");
      KP.audio.note(KP.audio.SCALE[(k * 2) % 8], { inst: "bell", dur: 0.5, vol: 0.28 });
      o.onHit(v, left);
      if (!left) o.onDone(ask);
    });
    grid.appendChild(b);
    return b;
  });
  wrap.append(ask, grid);
  box.appendChild(wrap);
  return () => els.find((b) => b.dataset.right) || null;
};
KP.game({
  id: "abc",
  icon: "🔤",
  name: "ABC 놀이",
  cat: "study",
  levels: 4,
  score: "⭐",
  setup(ctx) {
    const U = KP.u;
    ctx.desk = KP.clayDesk(ctx, { who: "lion" }); // 점토 책상(글자 카드는 그대로, 바깥만)
    KP.css("abc", `
      .abModes{display:flex;gap:10px;justify-content:center;padding:8px 10px 6px;flex:0 0 auto;flex-wrap:wrap}
      @media (max-width:560px){.abModes{gap:5px;padding:8px 4px 4px;flex-wrap:nowrap}.abMode{font-size:14px !important;padding:3px 9px !important;min-height:64px !important;white-space:nowrap}.abMode .e{display:none}}
      .abMode{font-size:clamp(18px,2.4vw,24px);background:rgba(255,255,255,.7);border-radius:999px;padding:8px 22px;min-height:64px;display:flex;align-items:center;gap:8px;border-bottom:5px solid transparent}
      .abMode .e{font-size:1.4em}
      .abMode.sel{background:#fff;border-bottom-color:var(--cat);color:var(--cat);box-shadow:var(--shadow)}
      @media (orientation:portrait) and (max-width:480px){.abModes{flex-wrap:wrap;gap:6px;padding:6px 4px 4px}.abMode{font-size:16px !important;padding:4px 12px !important;min-height:64px !important;flex:1 1 auto;justify-content:center}}
      @media (orientation:portrait) and (min-width:381px) and (max-width:480px){.abModes{gap:4px 3px}.abMode{min-width:64px;padding:4px 5px !important}}
      .abMode.glow{animation:glow 1s ease-in-out 3}
      .abView{flex:1;min-height:0;display:none;flex-direction:column;position:relative}
      .abView.on{display:flex}
      /* 점토 책상 위: 카드 묶음은 펼친 공책 종이에, 카드·단추는 두께·그림자 */
      .dkOn .abMode{background:#fff7e3;box-shadow:0 4px 0 #dcc7a2,3px 8px 9px rgba(60,35,15,.25)}
      .dkOn .abMode.sel{background:#fff;box-shadow:0 0 0 #0000,3px 8px 9px rgba(60,35,15,.25)}
      .dkOn .abGrid{align-self:center;width:calc(100% - 10px);padding-left:calc(clamp(10px,2vw,22px) - 5px);padding-right:calc(clamp(10px,2vw,22px) - 5px);margin:2px 0 12px;background:#fffdf6;border-radius:22px;padding-top:12px;box-shadow:0 0 0 3px #f3e3c5,0 7px 0 #e2cfae,7px 16px 18px rgba(60,35,15,.3)}
      .dkOn .abBig,.dkOn .abSpPic,.dkOn .lhAsk{box-shadow:0 6px 0 #e2cfae,6px 13px 15px rgba(60,35,15,.3)}
      /* 진행 점: 나무 위에서는 노란 점이 묻혀 크림색 띠 위에 */
      .dkOn .abProg{background:#fff7e3;border-radius:999px;padding:4px 8px;box-shadow:0 2px 0 #e2c9a0,2px 4px 6px rgba(60,35,15,.2)}
      .dkOn .abProg i{background:#fff}
      .dkOn .abProg i.on{background:#ffc83d;box-shadow:inset 0 0 0 2px #e39b00}
      .dkOn .abSlot{background:rgba(255,247,227,.92);border-color:rgba(110,70,30,.4)}
      .dkOn .abSlot.full{background:#fff;border-color:#fff;box-shadow:0 5px 0 #e2cfae,4px 10px 10px rgba(60,35,15,.28)}
      .dkOn .abSlot.next{border-color:var(--star)}
      .dkOn .abTile{box-shadow:0 6px 0 color-mix(in srgb,var(--c) 45%,#fff),5px 12px 12px rgba(60,35,15,.3)}
      .dkOn .lhO{box-shadow:0 6px 0 #e2cfae,5px 12px 12px rgba(60,35,15,.3)}
      .dkOn .lhO.hit{box-shadow:0 0 0 5px rgba(255,210,63,.85),5px 12px 12px rgba(60,35,15,.3)}
      .abGrid{flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;display:grid;grid-template-columns:repeat(auto-fill,minmax(clamp(100px,12vw,130px),1fr));gap:clamp(10px,1.4vw,14px);padding:6px clamp(10px,2vw,22px) 24px;align-content:start}
      .abCard{position:relative;background:#fff;border-radius:24px;padding:8px 4px;display:flex;flex-direction:column;align-items:center;gap:2px;box-shadow:0 6px 0 color-mix(in srgb,var(--c) 55%,#fff);border:3px solid color-mix(in srgb,var(--c) 30%,#fff);
        animation:itemIn .35s backwards;animation-delay:calc(var(--i)*20ms);font-family:var(--font)}
      .abCard:active{transform:translateY(4px)}
      .abCh{font-size:clamp(40px,5.4vw,58px);line-height:1;color:var(--c);letter-spacing:1px}
      .abCh small{font-size:.62em}
      .abCard .e{font-size:clamp(30px,4vw,42px)}
      .abCard .abW{font-size:clamp(15px,1.8vw,18px)}
      .abCard.seen::after{content:"";position:absolute;top:8px;right:8px;width:12px;height:12px;border-radius:50%;background:var(--sun)}
      .abSpot{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;opacity:0;transition:opacity .2s;z-index:5}
      .abSpot.on{opacity:1;pointer-events:auto;background:rgba(255,255,255,.55)}
      .abSpotBox{display:flex;flex-direction:column;align-items:center;gap:clamp(8px,2vh,16px);background:#fff;border-radius:40px;padding:clamp(14px,3vw,30px) clamp(20px,4vw,50px);box-shadow:0 10px 0 rgba(47,58,102,.15),0 20px 60px rgba(47,58,102,.25);border:6px solid var(--c);max-width:94%}
      .abSpotRow{display:flex;align-items:center;gap:clamp(10px,3vw,40px)}
      .abSpotPic{display:flex;flex-direction:column;align-items:center;border-radius:28px;padding:4px 10px;background:transparent;box-shadow:none}
      .abSpotBtns{display:flex;gap:12px;flex-wrap:wrap;justify-content:center}
      .abSpotBtns .btn{min-height:64px}
      .abBig .abHintW{font-size:.32em;color:var(--ink);letter-spacing:1px}
      .abBig .abHintW b{color:var(--coral);font-weight:400}
      .abBig .abLow{color:var(--c);font-size:.95em}
      .abSpot.on .abSpotBox{animation:popBig .45s cubic-bezier(.2,1.6,.4,1)}
      .abSpotBox .abCh{font-size:clamp(100px,15vw,180px)}
      .abSpotPic .e{font-size:clamp(90px,min(13vw,22vh),160px)}
      .abSpotBox .abW{font-size:clamp(28px,4vw,46px);display:block;text-align:center}
      @media (max-aspect-ratio:1/1){.abSpotRow{flex-direction:column;gap:6px}}
      @media (max-height:500px){.abSpotBox .abCh{font-size:clamp(70px,22vh,120px)}.abSpotPic .e{font-size:clamp(60px,20vh,110px)}.abSpotBox .abW{font-size:24px}}
      @media (orientation:portrait) and (max-height:700px){.abSpotBox .abCh{font-size:clamp(70px,14vh,110px)}.abSpotPic .e{font-size:clamp(60px,12vh,100px)}.abSpotBox .abW{font-size:26px}.abSpotBox{gap:8px}}
      /* 폰 가로: 글자·그림 | 단추를 옆으로 놓아 카드 아래가 잘리지 않게 */
      @media (orientation:landscape) and (max-height:500px){.abSpot{padding:6px 0}.abSpotBox{flex-direction:row;gap:clamp(12px,3vw,28px);padding:10px clamp(16px,3vw,28px);border-width:5px;max-height:100%;border-radius:32px}.abSpotBtns{flex-direction:column;flex-wrap:nowrap;gap:10px}.abSpotBox .abCh{font-size:clamp(60px,19vh,110px)}.abSpotPic .e{font-size:clamp(54px,17vh,100px)}.abSpotBox .abW{font-size:22px}}
      .abProg{position:absolute;top:6px;left:10px;display:flex;gap:clamp(5px,.8vw,8px);pointer-events:none;z-index:2}
      .abProg i{display:block;width:clamp(14px,1.9vw,20px);aspect-ratio:1;border-radius:50%;background:rgba(255,255,255,.8);box-shadow:inset 0 0 0 3px rgba(47,58,102,.16)}
      .abProg i.on{background:#ffc83d;box-shadow:0 2px 0 rgba(47,58,102,.18)}
      .abProg i.pop{animation:popIn .4s}
      @media (max-width:420px){.abProg{top:2px;left:6px;gap:5px}.abProg i{width:12px}}
      .abQ{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(12px,3vh,30px);padding:4px 12px 18px}
      .abBig{font-size:clamp(90px,min(30vw,17vh),160px);line-height:1;background:#fff;border-radius:34px;padding:10px 36px;box-shadow:var(--shadow);display:flex;align-items:center;gap:12px}
      .abBig.yay{animation:jumpA .5s 2}
      .abBig .abSay{font-size:.4em;color:var(--ocean)}
      .abAns{--sz:var(--szl);display:grid;grid-template-columns:repeat(var(--cl),auto);gap:clamp(12px,2.4vw,26px)}
      @media (max-aspect-ratio:1/1){.abAns{--sz:var(--szp);grid-template-columns:repeat(var(--cp),auto)}}
      .abOpt{font-size:var(--sz);border-radius:28px;color:var(--c);min-width:calc(var(--sz) * 1.5)}
      .choice.abOpt.abOut{opacity:.38;pointer-events:none;transition:opacity .3s .5s}
      /* 단어 만들기 */
      .abSp{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(12px,3vh,28px);padding:6px 12px 18px}
      .abSpPic{font-size:clamp(90px,min(16vw,22vh),170px);line-height:1;background:#fff;border-radius:34px;padding:10px 28px;box-shadow:var(--shadow);cursor:pointer}
      .abSpPic.yay{animation:jumpA .5s 2}
      .abSlots{display:flex;gap:clamp(8px,1.6vw,16px)}
      .abSlot{width:clamp(64px,min(10vw,13vh),104px);aspect-ratio:1;border-radius:20px;border:4px dashed rgba(47,58,102,.25);background:rgba(255,255,255,.7);display:flex;align-items:center;justify-content:center;font-size:clamp(46px,min(7vw,9vh),76px);line-height:1;color:rgba(47,58,102,.18)}
      .abSlot.full{border:4px solid #fff;background:#fff;color:var(--c);box-shadow:0 5px 0 rgba(47,58,102,.12);animation:popIn .3s}
      .abSlot.next{border-color:var(--star)}
      .abTiles{display:flex;gap:clamp(8px,1.6vw,16px);flex-wrap:wrap;justify-content:center}
      .abTile{width:clamp(64px,min(10vw,13vh),100px);aspect-ratio:1;border-radius:22px;background:#fff;font-size:clamp(44px,min(6.4vw,8.5vh),70px);color:var(--c);box-shadow:0 6px 0 color-mix(in srgb,var(--c) 45%,#fff);border:3px solid color-mix(in srgb,var(--c) 30%,#fff);line-height:1}
      .abTile.used{visibility:hidden}
      .abSlot.snd{border-color:var(--sun);box-shadow:0 0 0 6px rgba(255,197,49,.55);transform:scale(1.12);transition:transform .15s}
      /* 소리 카드: 글자 + 한국어식 소리 */
      .abCard .abSnd{font-size:clamp(18px,2.2vw,24px);color:var(--ink);background:#fff4c7;border-radius:999px;padding:0 10px;line-height:1.4}
      .abSpotBox .abSnd{font-size:clamp(30px,4.4vw,52px);color:var(--ink);background:#fff4c7;border-radius:999px;padding:2px 22px;line-height:1.3}
      @media (max-height:500px){.abSpotBox .abSnd{font-size:24px}}
      /* 알파벳 노래 */
      .abSongBtn{grid-column:span 2;background:linear-gradient(135deg,#fff6c9,#ffe0f0);border-radius:24px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-size:clamp(17px,2vw,22px);box-shadow:0 6px 0 #f2b8d2;border:3px solid #ffd0e6;color:var(--ink);font-family:var(--font);min-height:120px}
      .abSongBtn .e{font-size:clamp(38px,4.6vw,52px)}
      .abSongBtn:active{transform:translateY(4px)}
      .abSong{position:absolute;inset:0;z-index:6;display:none;flex-direction:column;align-items:center;justify-content:center;gap:clamp(8px,2vh,18px);background:#fffaf0;padding:10px 8px}
      .abSong.on{display:flex}
      .abSongLine{display:flex;gap:clamp(4px,1vw,12px);justify-content:center;flex-wrap:nowrap}
      .abSongCh{width:clamp(34px,min(9vw,11vh),92px);aspect-ratio:1;border-radius:18px;background:#fff;display:flex;align-items:center;justify-content:center;font-size:clamp(24px,min(6vw,7.5vh),62px);line-height:1;color:color-mix(in srgb,var(--c) 45%,#fff);box-shadow:0 4px 0 rgba(47,58,102,.1);transition:transform .15s,background .15s,color .15s}
      .abSongCh.now,.abSongCh.now.done{background:var(--c);color:#fff;transform:scale(1.25) translateY(-6px);box-shadow:0 0 0 5px rgba(255,197,49,.7),0 8px 18px rgba(47,58,102,.25)}
      .abSongCh.done{color:var(--c)}
      .abSongStar{font-size:clamp(40px,8vh,70px);line-height:1;animation:bob 1.2s ease-in-out infinite}
      .abSong .btn{min-height:64px}
      @media (max-width:480px){.abSongLine{gap:3px}.abSongCh{width:8.6vw;border-radius:12px}.abSongCh.now,.abSongCh.now.done{transform:scale(1.12) translateY(-4px)}}
      @media (max-height:500px){.abSong{gap:6px;padding:6px}.abSongStar{display:none}.abSongCh{width:clamp(30px,11vh,60px);font-size:clamp(20px,8vh,40px)}.abSong .btn{min-height:56px;padding-top:4px;padding-bottom:4px}}
    `);
    // [글자, 한국어로 읽기, [[낱말, 그림], ...]]
    ctx.L = [
      ["A", "에이", [["Apple", "🍎"], ["Ant", "🐜"], ["Airplane", "✈️"]]], ["B", "비", [["Bear", "🐻"], ["Banana", "🍌"], ["Bus", "🚌"]]],
      ["C", "씨", [["Cat", "🐱"], ["Car", "🚗"], ["Cake", "🍰"]]], ["D", "디", [["Dog", "🐶"], ["Duck", "🦆"], ["Dolphin", "🐬"]]],
      ["E", "이", [["Elephant", "🐘"], ["Egg", "🥚"]]], ["F", "에프", [["Fish", "🐟"], ["Frog", "🐸"], ["Fox", "🦊"]]],
      ["G", "지", [["Grapes", "🍇"], ["Giraffe", "🦒"], ["Gift", "🎁"]]], ["H", "에이치", [["Hat", "🎩"], ["Horse", "🐴"], ["Helicopter", "🚁"]]],
      ["I", "아이", [["Ice cream", "🍦"], ["Island", "🏝️"]]], ["J", "제이", [["Juice", "🧃"], ["Jellyfish", "🪼"]]],
      ["K", "케이", [["Kite", "🪁"], ["Koala", "🐨"], ["Key", "🔑"]]], ["L", "엘", [["Lion", "🦁"], ["Lemon", "🍋"], ["Leaf", "🍃"]]],
      ["M", "엠", [["Monkey", "🐵"], ["Moon", "🌙"], ["Milk", "🥛"]]], ["N", "엔", [["Nest", "🪺"], ["Nose", "👃"], ["Nut", "🥜"]]],
      ["O", "오", [["Orange", "🍊"], ["Octopus", "🐙"], ["Owl", "🦉"]]], ["P", "피", [["Pig", "🐷"], ["Panda", "🐼"], ["Pizza", "🍕"]]],
      ["Q", "큐", [["Queen", "👸"]]], ["R", "알", [["Rabbit", "🐰"], ["Rocket", "🚀"], ["Rainbow", "🌈"]]],
      ["S", "에스", [["Sun", "☀️"], ["Star", "⭐"], ["Snail", "🐌"]]], ["T", "티", [["Tiger", "🐯"], ["Train", "🚂"], ["Turtle", "🐢"]]],
      ["U", "유", [["Umbrella", "☂️"], ["Unicorn", "🦄"]]], ["V", "브이", [["Violin", "🎻"], ["Volcano", "🌋"]]],
      ["W", "더블유", [["Whale", "🐳"], ["Watermelon", "🍉"], ["Watch", "⌚"]]], ["X", "엑스", [["X-ray", "🩻"]]],
      ["Y", "와이", [["Yo-yo", "🪀"]]], ["Z", "지", [["Zebra", "🦓"]]],
    ];
    ctx.L[25][1] = "제트";
    ctx.LIKE = ["EFH", "OQCG", "MNW", "PRB", "ILT", "UVY", "KXY", "DOQ", "AVW"];
    ctx.CC = ["#ff5b6e", "#ff8a3d", "#e6a700", "#3fbf6a", "#14b8a6", "#2f95f5", "#5b7cfa", "#8a63ee", "#d94fc2"];
    /* 글자 소리(파닉스) — 지금의 한국어 목소리로 읽도록 한국어식 소리 표기. [소리, [[낱말, 그림], ...]]
       낱말은 그 소리로 시작하는 것만(Giraffe·Ice cream·Unicorn·Owl 처럼 이름 소리로 시작하는 낱말은 뺌). X 는 끝소리(Fox·Box).
       같은 표기(B·V 브, C·K 크, F·P 프, L·R 르)와 한국어로 구별이 안 되는 것(A 애·E 에, I·Y 이, J 주·Z 즈)은
       '소리 듣고 글자 찾기'에서 같은 판에 넣지 않음(CONF). Q·W·X·Y 는 소리 퀴즈에서 뺌(SQ). */
    ctx.PH = {
      A: ["애", [["Apple", "🍎"], ["Ant", "🐜"]]], B: ["브", [["Bear", "🐻"], ["Bus", "🚌"], ["Banana", "🍌"]]],
      C: ["크", [["Cat", "🐱"], ["Car", "🚗"], ["Cake", "🍰"]]], D: ["드", [["Dog", "🐶"], ["Duck", "🦆"], ["Dolphin", "🐬"]]],
      E: ["에", [["Egg", "🥚"], ["Elephant", "🐘"]]], F: ["프", [["Fish", "🐟"], ["Frog", "🐸"], ["Fox", "🦊"]]],
      G: ["그", [["Gift", "🎁"], ["Grapes", "🍇"]]], H: ["흐", [["Hat", "🎩"], ["Horse", "🐴"], ["Helicopter", "🚁"]]],
      I: ["이", [["Insect", "🐞"]]], J: ["주", [["Juice", "🧃"], ["Jellyfish", "🪼"]]],
      K: ["크", [["Kite", "🪁"], ["Koala", "🐨"], ["Key", "🔑"]]], L: ["르", [["Lion", "🦁"], ["Lemon", "🍋"], ["Leaf", "🍃"]]],
      M: ["므", [["Monkey", "🐵"], ["Moon", "🌙"], ["Milk", "🥛"]]], N: ["느", [["Nest", "🪺"], ["Nose", "👃"], ["Nut", "🥜"]]],
      O: ["아", [["Octopus", "🐙"]]], P: ["프", [["Pig", "🐷"], ["Panda", "🐼"], ["Pizza", "🍕"]]],
      Q: ["쿠", [["Queen", "👸"]]], R: ["르", [["Rabbit", "🐰"], ["Rocket", "🚀"], ["Rainbow", "🌈"]]],
      S: ["스", [["Sun", "☀️"], ["Star", "⭐"], ["Snail", "🐌"]]], T: ["트", [["Tiger", "🐯"], ["Train", "🚂"], ["Turtle", "🐢"]]],
      U: ["어", [["Umbrella", "☂️"]]], V: ["브", [["Violin", "🎻"], ["Volcano", "🌋"]]],
      W: ["우", [["Whale", "🐳"], ["Watermelon", "🍉"], ["Watch", "⌚"]]], X: ["크스", [["Fox", "🦊"], ["Box", "📦"]]],
      Y: ["이", [["Yo-yo", "🪀"]]], Z: ["즈", [["Zebra", "🦓"]]],
    };
    ctx.CONF = ["AE", "BV", "CKQX", "FP", "LR", "IY", "JZ"];
    ctx.SQ = "ABCDEFGHIJKLMNOPRSTUVZ"; // 소리 퀴즈에 내는 글자
    ctx.SQ_EASY = "MSTBDNPAOH"; // 4단계 처음 8번: 소리가 또렷하고 서로 헷갈리지 않는 10개
    /* CVC 낱말 14개 (4단계 단어 만들기) — 글자마다 위 소리로 읽고 이어서 낱말 */
    ctx.CVC = [
      ["cat", "🐱"], ["hat", "🎩"], ["bat", "🦇"], ["dog", "🐶"], ["fox", "🦊"], ["box", "📦"], ["pig", "🐷"],
      ["sun", "☀️"], ["bus", "🚌"], ["nut", "🥜"], ["bug", "🐛"], ["cup", "☕"], ["bed", "🛏️"], ["hen", "🐔"],
    ];
    const modes = U.el("div", "abModes");
    ctx.bLearn = U.btn(KP.ui("learn", "📖") + "배우기", "abMode");
    ctx.bSound = U.btn(KP.ui("listen", "👂") + "소리", "abMode");
    ctx.bQuiz = U.btn(KP.ui("quiz", "❓") + "퀴즈", "abMode");
    ctx.bSpell = U.btn(KP.ui("puzzle", "🧩") + "낱말 만들기", "abMode");
    ctx.bWrite = U.btn(KP.ui("write", "🖊️") + "쓰기", "abMode");
    modes.append(ctx.bLearn, ctx.bSound, ctx.bSpell, ctx.bWrite, ctx.bQuiz);
    ctx.tap(ctx.bSound, () => this.mode(ctx, "sound"));
    ctx.tap(ctx.bSpell, () => this.mode(ctx, "spell"));
    ctx.tap(ctx.bWrite, () => {
      KP.audio.sfx("open");
      // 마지막으로 본 알파벳이 있으면 쓰기 공책에서 그 글자로 바로
      KP.nbWant = { id: "awrite", ch: ctx.lastSeen != null ? ctx.L[ctx.lastSeen][0] : null, from: { id: "abc", mode: ctx.m, name: "ABC 놀이" } };
      KP.open("awrite");
    });
    ctx.tap(ctx.bLearn, () => this.mode(ctx, "learn"));
    ctx.tap(ctx.bQuiz, () => this.mode(ctx, "quiz"));
    ctx.vLearn = U.el("div", "abView");
    ctx.grid = U.el("div", "abGrid");
    ctx.spot = U.el("div", "abSpot");
    // 크게 본 카드: 바깥(흐린 곳)을 누르면 닫힘 — 예전처럼 2.2초 만에 저절로 닫히지 않음
    ctx.spot.addEventListener("click", (e) => {
      if (e.target === ctx.spot) this.closeSpot(ctx);
    });
    ctx.vLearn.append(ctx.grid, ctx.spot);
    // 알파벳 노래: 배우기 카드 맨 앞
    ctx.bSong = U.btn(KP.ui("song", "🎵") + "<span>알파벳 노래</span>", "abSongBtn");
    ctx.tap(ctx.bSong, () => this.song(ctx));
    ctx.grid.appendChild(ctx.bSong);
    ctx.songEl = U.el("div", "abSong");
    ctx.vLearn.appendChild(ctx.songEl);
    ctx.cards = ctx.L.map((l, i) => {
      const [c, , ws] = l;
      const card = U.btn('<span class="abCh">' + c + "<small>" + c.toLowerCase() + "</small></span>" + KP.E(ws[0][1]) + '<span class="abW">' + ws[0][0] + "</span>", "abCard");
      card.style.setProperty("--c", ctx.CC[i % ctx.CC.length]);
      card.style.setProperty("--i", i);
      ctx.tap(card, () => this.learn(ctx, i, card));
      ctx.grid.appendChild(card);
      return card;
    });
    // 소리 탭: 글자 + 한국어식 소리 + 그림 카드. 누르면 크게(배우기와 같은 틀)
    ctx.vSound = U.el("div", "abView");
    ctx.sGrid = U.el("div", "abGrid");
    ctx.sSpot = U.el("div", "abSpot");
    ctx.sSpot.addEventListener("click", (e) => {
      if (e.target === ctx.sSpot) this.closeSpot(ctx);
    });
    ctx.vSound.append(ctx.sGrid, ctx.sSpot);
    ctx.sCards = ctx.L.map((l, i) => {
      const c = l[0];
      const [s, ws] = ctx.PH[c];
      const card = U.btn('<span class="abCh">' + c + "<small>" + c.toLowerCase() + "</small></span>" + KP.E(ws[0][1]) + '<span class="abSnd">' + s + "</span>", "abCard");
      card.style.setProperty("--c", ctx.CC[i % ctx.CC.length]);
      card.style.setProperty("--i", i);
      ctx.tap(card, () => this.learnSound(ctx, i, card));
      ctx.sGrid.appendChild(card);
      return card;
    });
    ctx.vQuiz = U.el("div", "abView");
    ctx.q = U.el("div", "abQ");
    ctx.vQuiz.appendChild(ctx.q);
    // 단어 만들기
    ctx.vSpell = U.el("div", "abView");
    ctx.sp = U.el("div", "abSp");
    ctx.vSpell.appendChild(ctx.sp);
    // 5문제 진행 표시(동그라미 5개가 하나씩 차고 5번째에 큰 축하) — 퀴즈·단어 만들기 같은 묶음(ctx.round)
    ctx.progs = [ctx.vQuiz, ctx.vSpell].map((v) => {
      const p = U.el("div", "abProg", "<i></i><i></i><i></i><i></i><i></i>");
      v.appendChild(p);
      return p;
    });
    // 낱말 24개 (3글자 16 · 4글자 8). 뒤쪽 8개(ant~lion)는 소문자 음성이 없어 대문자 문장("Ant!")으로 읽음 — sayW
    ctx.WORDS = [
      ["cat", "🐱"], ["dog", "🐶"], ["sun", "☀️"], ["pig", "🐷"], ["bus", "🚌"], ["hat", "🎩"], ["egg", "🥚"], ["fox", "🦊"],
      ["bee", "🐝"], ["cow", "🐮"], ["car", "🚗"], ["box", "📦"], ["fish", "🐟"], ["frog", "🐸"], ["duck", "🦆"], ["star", "⭐"],
      ["ant", "🐜"], ["owl", "🦉"], ["key", "🔑"], ["nut", "🥜"], ["moon", "🌙"], ["cake", "🍰"], ["kite", "🪁"], ["lion", "🦁"],
    ];
    ctx.body.append(modes, ctx.vLearn, ctx.vSound, ctx.vSpell, ctx.vQuiz);
  },
  /** 글자의 한국어식 소리 ("a" → "애") */
  snd(ctx, ch) {
    return ctx.PH[ch.toUpperCase()][0];
  },
  /** "A는", "L은" — 글자 이름(한국어 읽기)의 받침에 맞춰 */
  nun(ctx, c) {
    const ko = ctx.L.find((l) => l[0] === c)[1];
    return c + KP.u.josa(ko, "은/는").slice(ko.length);
  },
  start(ctx) {
    ctx.desk.crowd.reset(); // 정답 직후 나갔다 오면 구석 친구가 만세 그림으로 남던 것(푸는 타이머가 나갈 때 지워짐)
    ctx.round = 0;
    ctx.sSeen = new Set();
    ctx.seen = new Set();
    ctx.wordIdx = {};
    ctx.suggested = false;
    // ABC 쓰기 공책에서 [단어 만들기]로 넘어옴: KP.abcWant = {mode:"spell", letter:"A"} → 바로 단어 만들기(그 글자가 든 낱말부터).
    // 여는 말(배우기·퀴즈 안내)은 건너뜀 — 낱말 소리가 잘리지 않게. 한 번 쓰고 지움
    const want = KP.abcWant;
    KP.abcWant = null;
    // 잠금 확인 창에서 돌아서는 등으로 늦게 남은 표시(10초 넘음)는 무시 — 나중에 ABC 놀이가 엉뚱하게 단어 만들기로 열리지 않게
    if (want && want.mode === "spell" && !(want.at && Date.now() - want.at > 10000)) {
      ctx.wantLetter = want.letter ? String(want.letter).toLowerCase() : null;
      return this.mode(ctx, "spell", true);
    }
    // 쓰기 공책에서 [↩ ABC 놀이]로 돌아옴 → 하던 화면으로
    const back = KP.nbBack;
    KP.nbBack = null;
    if (back && back.id === "abc" && Date.now() - back.at < 10000 && back.mode) return this.mode(ctx, back.mode, true);
    this.mode(ctx, ctx.level === 1 ? "learn" : "quiz", true);
  },
  mode(ctx, m, first) {
    ctx._resetFew(); // 모드를 바꾸면 새 판 — 앞 모드의 '보기 적은 판' 표시를 지움
    ctx.m = m;
    ctx.spTok = (ctx.spTok || 0) + 1;
    this.songStop(ctx);
    ctx.bLearn.classList.toggle("sel", m === "learn");
    ctx.bSound.classList.toggle("sel", m === "sound");
    ctx.bQuiz.classList.toggle("sel", m === "quiz");
    ctx.bSpell.classList.toggle("sel", m === "spell");
    ctx.vLearn.classList.toggle("on", m === "learn");
    ctx.vSound.classList.toggle("on", m === "sound");
    ctx.vQuiz.classList.toggle("on", m === "quiz");
    ctx.vSpell.classList.toggle("on", m === "spell");
    if (!first) KP.audio.sfx("select");
    ctx.spot.classList.remove("on");
    ctx.sSpot.classList.remove("on");
    if (m === "sound") {
      ctx.say("👂 글자를 누르면 소리를 알려 줘요!");
      ctx.sCards.forEach((c, i) => c.classList.toggle("seen", ctx.sSeen.has(i)));
      ctx.hint(() => ctx.sCards.find((c, i) => !ctx.sSeen.has(i)), "알파벳을 눌러 봐요!");
    } else if (m === "learn") {
      ctx.say("🔤 알파벳을 눌러 봐요! 영어로 말해 줘요!");
      ctx.cards.forEach((c, i) => c.classList.toggle("seen", ctx.seen.has(i)));
      ctx.hint(() => ctx.cards.find((c, i) => !ctx.seen.has(i)), "알파벳을 눌러 봐요!");
    } else if (m === "spell") this.spell(ctx);
    else this.quiz(ctx);
  },
  learn(ctx, i, card) {
    const U = KP.u;
    const [c, ko, ws] = ctx.L[i];
    const k = (ctx.wordIdx[i] = ctx.wordIdx[i] == null ? 0 : (ctx.wordIdx[i] + 1) % ws.length);
    const [w, em] = ws[k];
    const col = ctx.CC[i % ctx.CC.length];
    ctx.seen.add(i);
    ctx.lastSeen = i;
    card.classList.add("seen");
    U.replay(card, "wig");
    KP.audio.note(KP.audio.SCALE[i % 8], { inst: "marimba", dur: 0.3, vol: 0.25 });
    ctx.spot.innerHTML = "";
    const box = U.el("div", "abSpotBox");
    box.style.setProperty("--c", col);
    const row = U.el("div", "abSpotRow");
    const ch = U.el("span", "abCh", c + "<small>" + c.toLowerCase() + "</small>");
    ch.style.color = col;
    const pic = U.btn(KP.E(em) + '<span class="abW">' + w + "</span>", "abSpotPic");
    row.append(ch, pic);
    const btns = U.el("div", "abSpotBtns");
    const bWrite = U.btn(KP.ui("write", "✍️") + " 따라 쓰기", "btn big primary");
    const bNext = U.btn(KP.ui("redo", "🔄") + " 다른 낱말", "btn big");
    if (ws.length > 1) btns.append(bWrite, bNext);
    else btns.append(bWrite);
    box.append(row, btns);
    ctx.spot.appendChild(box);
    ctx.spot.classList.remove("on");
    void ctx.spot.offsetWidth;
    ctx.spot.classList.add("on");
    ctx.tap(pic, () => {
      U.replay(pic, "pop");
      KP.voice.en(c + "! " + w + "!");
    });
    ctx.tap(bNext, () => this.learn(ctx, i, card));
    ctx.tap(bWrite, () => {
      KP.audio.sfx("open");
      KP.nbWant = { id: "awrite", ch: c, from: { id: "abc", mode: ctx.m, name: "ABC 놀이" } }; // ABC 쓰기 공책에서 이 글자로 바로 (돌아오는 단추도)
      KP.open("awrite");
    });
    KP.voice.en(c + "! " + w + "!");
    if (ctx.seen.size >= 6 && !ctx.suggested) {
      ctx.suggested = true;
      ctx.after(2600, () => {
        if (ctx.m !== "learn") return;
        if (ctx.songEl && ctx.songEl.classList.contains("on")) return; // 노래 중엔 끼어들지 않음
        U.replay(ctx.bQuiz, "glow");
        KP.voice.say("우와! 퀴즈도 해 볼까요?", { queue: true }); // 막 누른 글자 소리를 자르지 않게
      });
    }
    ctx.hint(() => (ctx.spot.classList.contains("on") ? bWrite : null), "손가락으로 따라 써 볼까요?");
  },
  /** 소리 카드 크게: "A는 애 소리! 애! 애! Apple!" — [따라 쓰기] · [다른 낱말] · 그림을 누르면 다시 */
  learnSound(ctx, i, card) {
    const U = KP.u;
    const c = ctx.L[i][0];
    const [s, ws] = ctx.PH[c];
    const wk = (ctx.sWordIdx = ctx.sWordIdx || {});
    const k = (wk[i] = wk[i] == null ? 0 : (wk[i] + 1) % ws.length);
    const [w, em] = ws[k];
    const col = ctx.CC[i % ctx.CC.length];
    ctx.sSeen.add(i);
    ctx.lastSeen = i;
    card.classList.add("seen");
    U.replay(card, "wig");
    KP.audio.note(KP.audio.SCALE[i % 8], { inst: "marimba", dur: 0.3, vol: 0.25 });
    ctx.sSpot.innerHTML = "";
    const box = U.el("div", "abSpotBox");
    box.style.setProperty("--c", col);
    const row = U.el("div", "abSpotRow");
    const ch = U.el("span", "abCh", c + "<small>" + c.toLowerCase() + "</small>");
    ch.style.color = col;
    const pic = U.btn(KP.E(em) + '<span class="abW">' + w + "</span>", "abSpotPic");
    row.append(ch, pic);
    const sEl = U.el("div", "abSnd", KP.E("🔊") + " " + s + " · " + s + " · " + w);
    const btns = U.el("div", "abSpotBtns");
    const bWrite = U.btn(KP.ui("write", "✍️") + " 따라 쓰기", "btn big primary");
    const bNext = U.btn(KP.ui("redo", "🔄") + " 다른 낱말", "btn big");
    if (ws.length > 1) btns.append(bWrite, bNext);
    else btns.append(bWrite);
    box.append(row, sEl, btns);
    ctx.sSpot.appendChild(box);
    ctx.sSpot.classList.remove("on");
    void ctx.sSpot.offsetWidth;
    ctx.sSpot.classList.add("on");
    const speak = () => KP.voice.say(this.nun(ctx, c) + " " + s + " 소리! " + s + "! " + s + "! " + this.natW(w) + "!");
    ctx.tap(pic, () => {
      U.replay(pic, "pop");
      speak();
    });
    ctx.tap(sEl, () => {
      U.replay(sEl, "pop");
      speak();
    });
    ctx.tap(bNext, () => this.learnSound(ctx, i, card));
    ctx.tap(bWrite, () => {
      KP.audio.sfx("open");
      KP.nbWant = { id: "awrite", ch: c, from: { id: "abc", mode: ctx.m, name: "ABC 놀이" } };
      KP.open("awrite");
    });
    speak();
    ctx.hint(() => (ctx.sSpot.classList.contains("on") ? pic : null), "그림을 누르면 다시 들려줘요!");
  },
  /* ---------- 알파벳 노래 ('반짝반짝 작은 별' 가락) ----------
     한 줄씩: ABCDEFG / HIJKLMNOP / QRSTUV / WXYZ, 그다음 마지막 소절은 가락만.
     박자는 '음 길이'와 '그 글자 음성이 끝남' 둘 다 기다림 → 음성이 늦게 풀리는 느린 기기에서도 겹치지 않음(대신 조금 느려짐) */
  SONG: [
    [["A", "C4", 1], ["B", "C4", 1], ["C", "G4", 1], ["D", "G4", 1], ["E", "A4", 1], ["F", "A4", 1], ["G", "G4", 2]],
    [["H", "F4", 1], ["I", "F4", 1], ["J", "E4", 1], ["K", "E4", 1], ["L", "D4", 0.5], ["M", "D4", 0.5], ["N", "D4", 0.5], ["O", "D4", 0.5], ["P", "C4", 2]],
    [["Q", "G4", 1], ["R", "G4", 1], ["S", "F4", 2], ["T", "E4", 1], ["U", "E4", 1], ["V", "D4", 2]],
    [["W", "G4", 2], ["X", "F4", 1], ["Y", "E4", 1], ["Z", "D4", 2]],
  ],
  songStop(ctx) {
    ctx.songTok = (ctx.songTok || 0) + 1;
    if (ctx.songEl && ctx.songEl.classList.contains("on")) KP.audio.newScene(); // 미리 예약해 둔 끝 가락도 멈춤
    if (ctx.songEl) ctx.songEl.classList.remove("on");
  },
  async song(ctx) {
    const U = KP.u,
      A = KP.audio;
    this.songStop(ctx);
    const tok = ctx.songTok;
    const live = () => tok === ctx.songTok && ctx._active && ctx.m === "learn";
    ctx.spot.classList.remove("on");
    ctx.hint(null);
    const el = ctx.songEl;
    el.innerHTML = "";
    const star = U.el("div", "abSongStar", KP.E("⭐"));
    el.appendChild(star);
    const chips = {};
    let n = 0;
    this.SONG.forEach((line) => {
      const row = U.el("div", "abSongLine");
      line.forEach(([c]) => {
        const e = U.el("div", "abSongCh", c);
        e.style.setProperty("--c", ctx.CC[n++ % ctx.CC.length]);
        chips[c] = e;
        row.appendChild(e);
      });
      el.appendChild(row);
    });
    const bStop = U.btn(KP.ui("stop", "⏹️") + " 그만", "btn big");
    ctx.tap(bStop, () => {
      KP.audio.sfx("back");
      KP.voice.stop();
      this.songStop(ctx);
      ctx.say("🔤 알파벳을 눌러 봐요! 영어로 말해 줘요!", false);
    });
    el.appendChild(bStop);
    el.classList.add("on");
    KP.audio.sfx("open");
    ctx.say("🎵 다 같이 노래해요!", false);
    await KP.voice.say("다 같이 노래해요!");
    if (!live()) return;
    await ctx.wait(250);
    const BEAT = 480; // 한 박(ms) — 음성이 이보다 길면 음성 끝까지 기다림
    for (const line of this.SONG) {
      for (const [c, nt, b] of line) {
        if (!live()) return;
        Object.values(chips).forEach((x) => x.classList.remove("now"));
        chips[c].classList.add("now", "done");
        A.note(nt, { inst: "bell", dur: Math.max(0.35, (b * BEAT) / 1000 * 1.4), vol: 0.2 });
        A.note(nt, { inst: "soft", dur: Math.max(0.3, (b * BEAT) / 1000), vol: 0.08 });
        await Promise.all([KP.voice.en(c + "!"), ctx.wait(b * BEAT)]);
      }
      if (!live()) return;
      await ctx.wait(BEAT / 2); // 줄 사이 숨 쉬기
    }
    if (!live()) return;
    Object.values(chips).forEach((x) => x.classList.remove("now"));
    // 마지막 소절(Now I know my ABCs)은 가락만 — 글자가 모두 반짝
    const tail = A.SONGS.twinkle.notes.slice(0, 14);
    const len = A.melody(tail, { beat: 0.36, vol: 0.18 });
    Object.values(chips).forEach((x, i) => ctx.after(i * 40, () => U.replay(x, "jump")));
    await ctx.wait(len * 1000 + 200);
    if (!live()) return;
    this.songStop(ctx);
    ctx.noStar(); // 노래는 정답 맞히기가 아님 → 열쇠 별 없음
    const ok = await ctx.win({ big: true, msg: "{부름} 알파벳 노래 박사!", noLevel: true });
    if (ok && ctx.m === "learn") ctx.say("🔤 알파벳을 눌러 봐요! 영어로 말해 줘요!", false);
  },
  /** 진행 표시: n 개 채움 (pop = 방금 찬 칸 통통) */
  prog(ctx, n, pop) {
    (ctx.progs || []).forEach((p) =>
      [...p.children].forEach((d, i) => {
        d.classList.toggle("on", i < n);
        d.classList.remove("pop");
        if (pop && i === n - 1) KP.u.replay(d, "pop");
      })
    );
  },
  /** 영어 낱말을 자연 음성이 있는 꼴로: "ant" 음성이 없으면 "Ant" (소리는 같음) */
  sayW(word) {
    const nat = (t) => !!(KP.voice._natUrls && KP.voice._natUrls(t));
    const cap = word[0].toUpperCase() + word.slice(1);
    return nat(word + "!") || !nat(cap + "!") ? word : cap;
  },
  closeSpot(ctx) {
    if (ctx.sSpot.classList.contains("on")) {
      ctx.sSpot.classList.remove("on");
      KP.audio.sfx("back");
      ctx.hint(() => ctx.sCards.find((x, j) => !ctx.sSeen.has(j)) || null, "다른 알파벳도 눌러 봐요!");
      return;
    }
    if (!ctx.spot.classList.contains("on")) return;
    ctx.spot.classList.remove("on");
    KP.audio.sfx("back");
    ctx.hint(() => ctx.cards.find((x, j) => !ctx.seen.has(j)) || null, "다른 알파벳도 눌러 봐요!");
  },
  /* ---------- 단어 만들기: 그림을 보고 글자를 차례로 골라 단어 완성 ----------
     1단계: 칸에 흐린 글자가 보임, 남는 글자 없음 / 2단계: 흐린 글자 + 남는 글자 1개
     3단계: 빈 칸 + 남는 글자 2개 (소리와 그림만 보고) */
  spell(ctx) {
    if (ctx.level >= 4) return this.spellCVC(ctx);
    const U = KP.u;
    const lv = ctx.level;
    const tk = ctx.spTok;
    // 최근 3개 낱말은 피함 (예전엔 직전 1개만 → 3판 안에 같은 낱말 19%)
    const recent = (ctx.recentSpell = ctx.recentSpell || []);
    const pool0 = lv === 1 ? ctx.WORDS.filter((x) => x[0].length === 3) : ctx.WORDS;
    const fresh = pool0.filter((x) => !recent.includes(x[0]));
    const w = U.pick(this.wantPool(ctx, fresh.length ? fresh : pool0));
    recent.push(w[0]);
    while (recent.length > 3) recent.shift();
    ctx.lastSpell = w[0];
    const word = w[0];
    const sw = this.sayW(word);
    this.prog(ctx, ctx.round % 5);
    const color = ctx.CC[U.rand(ctx.CC.length)];
    ctx.sp.innerHTML = "";
    ctx.sp.style.setProperty("--c", color);
    const pic = U.btn(KP.E(w[1]), "abSpPic");
    const slots = U.el("div", "abSlots");
    const tiles = U.el("div", "abTiles");
    ctx.sp.append(pic, slots, tiles);
    const slotEls = [...word].map((ch) => {
      const e = U.el("div", "abSlot", lv < 3 ? ch : "");
      slots.appendChild(e);
      return e;
    });
    const extra = lv === 1 ? 0 : lv === 2 ? 1 : 2;
    const pool = "abcdefghijklmnoprstuwy".split("").filter((x) => !word.includes(x));
    const letters = U.shuffle([...word, ...U.sample(pool, extra)]);
    let pos = 0;
    const mark = () => slotEls.forEach((e, i) => e.classList.toggle("next", i === pos));
    mark();
    const spellOut = () => KP.voice.en(sw + "!");
    const intro = () => {
      KP.voice.en(sw + "!");
      KP.voice.say("글자를 차례대로 골라서 만들어요!", { queue: true });
    };
    ctx.say("🧩 그림을 보고 낱말을 만들어요!", false);
    ctx.instr = "글자를 차례대로 골라요!";
    intro();
    ctx.tap(pic, () => {
      U.replay(pic, "pop");
      spellOut();
    });
    const tileEls = letters.map((ch) => {
      const t = U.btn(ch, "abTile");
      t.style.setProperty("--c", ctx.CC[(ch.charCodeAt(0) * 7) % ctx.CC.length]);
      ctx.tap(t, async () => {
        if (pos >= word.length || t.classList.contains("used")) return;
        if (ch !== word[pos]) {
          ctx.miss(t, null, { soft: true });
          KP.voice.en(ch.toUpperCase());
          return;
        }
        t.classList.add("used");
        slotEls[pos].textContent = ch;
        slotEls[pos].classList.add("full");
        KP.audio.note(KP.audio.SCALE[pos % 8], { inst: "marimba", dur: 0.25, vol: 0.25 });
        KP.voice.en(ch.toUpperCase());
        pos++;
        mark();
        if (pos < word.length) {
          // 글자 타일은 .choice 가 아니라서 정답 표시를 직접 (손가락이 가리킨 판은 열쇠 별 없음)
          ctx.hint(() => tileEls.find((x) => !x.classList.contains("used") && x.textContent === word[pos]), "다음 글자를 찾아요!", { answer: true });
          return;
        }
        // 완성: 한 글자씩 읽고 단어 읽기
        ctx.hint(null);
        U.replay(pic, "yay");
        KP.audio.sfx("good");
        KP.voice.en([...word].map((x) => x.toUpperCase()).join(", ") + ". " + sw + "!");
        ctx.score.add();
        ctx.round = (ctx.round || 0) + 1;
        this.prog(ctx, ((ctx.round - 1) % 5) + 1, true);
        await ctx.wait(2200);
        if (tk !== ctx.spTok) return;
        const bg = ctx.round % 5 === 0;
        const ok = await ctx.win({ big: bg, msg: bg ? "{부름} 영어 박사!" : ["딩동댕!", "맞았어요!", "참 잘했어요!", "멋져요!", "최고예요!"][(ctx.round - 1) % 5], quiet: !bg });
        if (ok && ctx.m === "spell" && tk === ctx.spTok) this.spell(ctx);
      });
      tiles.appendChild(t);
      return t;
    });
    ctx.hint(() => tileEls.find((x) => !x.classList.contains("used") && x.textContent === word[pos]), "첫 글자를 찾아요!", { answer: true });
    // 1단계는 칸에 흐린 글자가 보이고 남는 글자가 없음 = 모양 맞추기 → 열쇠 별 없음(축하·단계는 그대로)
    if (lv === 1) ctx.fewChoice();
  },
  /** 쓰기 공책에서 넘어온 글자(ctx.wantLetter)가 든 낱말만 — 첫 판 한 번만. 첫 글자인 낱말 우선, 없으면 그대로 */
  wantPool(ctx, pool) {
    const ch = ctx.wantLetter;
    ctx.wantLetter = null;
    if (!ch) return pool;
    const all = ctx.level >= 4 ? ctx.CVC : ctx.level === 1 ? ctx.WORDS.filter((x) => x[0].length === 3) : ctx.WORDS;
    const first = all.filter((x) => x[0][0] === ch);
    if (first.length) return first;
    const has = all.filter((x) => x[0].includes(ch));
    return has.length ? has : pool;
  },
  /** 두 글자의 소리가 헷갈리는가 (같은 표기·CONF 같은 묶음) */
  confuse(ctx, a, b) {
    a = a.toUpperCase();
    b = b.toUpperCase();
    if (a === b) return true;
    if (ctx.PH[a][0] === ctx.PH[b][0]) return true;
    return ctx.CONF.some((g) => g.includes(a) && g.includes(b));
  },
  /** 소리로 이어 읽기: 칸이 하나씩 반짝이며 "크! 애! 트!" → "Cat!". 중간에 다른 것을 누르면(blTok) 멈춤 */
  async blend(ctx, word, slotEls, tk) {
    const bt = (ctx.blTok = (ctx.blTok || 0) + 1);
    const live = () => bt === ctx.blTok && tk === ctx.spTok && ctx._active;
    for (let i = 0; i < word.length; i++) {
      if (!live()) return false;
      slotEls[i].classList.add("snd");
      await KP.voice.say(this.snd(ctx, word[i]) + "!");
      slotEls[i].classList.remove("snd");
      if (!live()) return false;
      await ctx.wait(140);
    }
    if (!live()) return false;
    slotEls.forEach((e) => KP.u.replay(e, "pop"));
    await KP.voice.en(this.cvcW(word) + "!");
    return live();
  },
  /** 카드 낱말: "Box!" 음성이 없고 "box!" 가 있으면 소문자 꼴로 (소리는 같음) */
  natW(w) {
    const nat = (t) => !!(KP.voice._natUrls && KP.voice._natUrls(t));
    return !nat(w + "!") && nat(w.toLowerCase() + "!") ? w.toLowerCase() : w;
  },
  /** CVC 낱말을 자연 음성이 있는 꼴로 ("cat" 음성이 있으면 그대로, 없으면 "Bed") */
  cvcW(word) {
    const nat = (t) => !!(KP.voice._natUrls && KP.voice._natUrls(t));
    return nat(word + "!") ? word : word[0].toUpperCase() + word.slice(1);
  },
  /* ---------- 4단계 단어 만들기: CVC 낱말을 소리로 ----------
     빈 칸 + 남는 글자 2개(낱말 글자와 소리가 헷갈리지 않는 것). 처음에 "크! 애! 트! Cat!" 들려주고,
     글자를 고르면 그 글자 '소리'로 읽음. 다 만들면 칸이 차례로 반짝이며 소리를 이어 읽고 낱말 */
  spellCVC(ctx) {
    const U = KP.u;
    const tk = ctx.spTok;
    const recent = (ctx.recentCVC = ctx.recentCVC || []);
    const fresh = ctx.CVC.filter((x) => !recent.includes(x[0]));
    const w = U.pick(this.wantPool(ctx, fresh.length ? fresh : ctx.CVC));
    recent.push(w[0]);
    while (recent.length > 4) recent.shift();
    ctx.lastSpell = w[0];
    const word = w[0];
    this.prog(ctx, ctx.round % 5);
    const color = ctx.CC[U.rand(ctx.CC.length)];
    ctx.sp.innerHTML = "";
    ctx.sp.style.setProperty("--c", color);
    const pic = U.btn(KP.E(w[1]), "abSpPic");
    const slots = U.el("div", "abSlots");
    const tiles = U.el("div", "abTiles");
    ctx.sp.append(pic, slots, tiles);
    const slotEls = [...word].map(() => {
      const e = U.el("div", "abSlot", "");
      slots.appendChild(e);
      return e;
    });
    const pool = "abdefghjklmnoprstuz".split("").filter((x) => ![...word].some((y) => this.confuse(ctx, x, y)));
    const extra = [];
    U.shuffle(pool).forEach((x) => {
      if (extra.length < 2 && !extra.some((y) => this.confuse(ctx, x, y))) extra.push(x);
    });
    const letters = U.shuffle([...word, ...extra]);
    let pos = 0;
    const mark = () => slotEls.forEach((e, i) => e.classList.toggle("next", i === pos));
    mark();
    ctx.say("🧩 소리를 듣고 낱말을 만들어요!", false);
    ctx.instr = "소리를 듣고 글자를 골라요!";
    (async () => {
      const ok = await this.blend(ctx, word, slotEls, tk);
      if (ok && pos === 0) KP.voice.say("소리를 듣고 글자를 골라요!");
    })();
    ctx.tap(pic, () => {
      U.replay(pic, "pop");
      if (pos < word.length) this.blend(ctx, word, slotEls, tk);
    });
    const tileEls = letters.map((ch) => {
      const t = U.btn(ch, "abTile");
      t.style.setProperty("--c", ctx.CC[(ch.charCodeAt(0) * 7) % ctx.CC.length]);
      ctx.tap(t, async () => {
        if (pos >= word.length || t.classList.contains("used")) return;
        ctx.blTok = (ctx.blTok || 0) + 1; // 들려주던 이어 읽기는 멈춤
        slotEls.forEach((e) => e.classList.remove("snd"));
        if (ch !== word[pos]) {
          ctx.miss(t, null, { soft: true });
          KP.voice.say(this.snd(ctx, ch) + "!");
          return;
        }
        t.classList.add("used");
        slotEls[pos].textContent = ch;
        slotEls[pos].classList.add("full");
        KP.audio.note(KP.audio.SCALE[pos % 8], { inst: "marimba", dur: 0.25, vol: 0.25 });
        KP.voice.say(this.snd(ctx, ch) + "!");
        pos++;
        mark();
        if (pos < word.length) {
          ctx.hint(() => tileEls.find((x) => !x.classList.contains("used") && x.textContent === word[pos]), "다음 글자를 찾아요!", { answer: true });
          return;
        }
        ctx.hint(null);
        U.replay(pic, "yay");
        KP.audio.sfx("good");
        ctx.score.add();
        ctx.round = (ctx.round || 0) + 1;
        this.prog(ctx, ((ctx.round - 1) % 5) + 1, true);
        await ctx.wait(700);
        if (tk !== ctx.spTok) return;
        await this.blend(ctx, word, slotEls, tk);
        await ctx.wait(500);
        if (tk !== ctx.spTok) return;
        const bg = ctx.round % 5 === 0;
        const ok = await ctx.win({ big: bg, msg: bg ? "{부름} 영어 박사!" : ["딩동댕!", "맞았어요!", "참 잘했어요!", "멋져요!", "최고예요!"][(ctx.round - 1) % 5], quiet: !bg });
        if (ok && ctx.m === "spell" && tk === ctx.spTok) this.spell(ctx);
      });
      tiles.appendChild(t);
      return t;
    });
    ctx.hint(() => tileEls.find((x) => !x.classList.contains("used") && x.textContent === word[pos]), "첫 소리를 잘 들어 봐요!", { answer: true });
  },
  /** 틀린 보기는 흐려져 다시 못 누름(같은 것을 여러 번 눌러 단계가 내려가지 않게), 두 번째 틀리면 help() */
  wrongHelp(ctx, btns, help) {
    let n = 0;
    btns.forEach((b) => !b.dataset.right && b.addEventListener("click", () => {
      if (b.classList.contains("abOut")) return;
      b.classList.add("abOut");
      if (++n === 2) ctx.after(700, help);
    }));
  },
  quiz(ctx) {
    // 다섯 판 중 세 번째: 글자 모두 찾기 (한 글자 고르기만 이어지지 않게)
    if (ctx.round % 5 === 2 && KP.letterHunt) return this.quizHunt(ctx);
    // 4단계: 셋에 둘쯤은 '소리 듣고 글자 찾기', 나머지는 3단계 문제(닮은 글자 포함)
    if (ctx.level >= 4 && Math.random() < 0.6) return this.quizSound(ctx);
    const U = KP.u;
    const lv = ctx.level;
    const self = this;
    const tk = ctx.spTok; // 탭(배우기·단어 만들기)을 바꾸면 mode() 가 올림
    const qk = (ctx.qk = (ctx.qk || 0) + 1); // 이번 물음 표시 — 다음 물음으로 넘어가면 지난 물음 다시 말하기 취소
    let solved = false;
    ctx.q.innerHTML = "";
    let ti = U.rand(ctx.L.length);
    if (ti === ctx.lastI) ti = (ti + 1) % ctx.L.length;
    ctx.lastI = ti;
    const [c, ko, ws] = ctx.L[ti];
    // 문제 종류: find(글자 이름 듣고 찾기) · reverse(그림 보고 첫 글자 — 낱말이 확실한 것만, X·Y·Q 제외) · pair(소문자 보고 짝꿍 대문자)
    // 1단계는 find 만, 2단계부터 세 가지를 섞음 (같은 종류가 두 번 연속 덜 나오게)
    let kind = "find";
    if (lv >= 2) {
      const kinds = ["find", "reverse", "pair"].filter((k) => !(k === "reverse" && "XYQ".includes(c)) && !(k === "pair" && "COSVWXZ".includes(c))); // 짝꿍: 소문자 모양이 대문자와 같은 글자는 빼기
      kind = U.pick(kinds);
      if (kind === ctx.lastKind) kind = U.pick(kinds);
    }
    ctx.lastKind = kind;
    this.prog(ctx, ctx.round % 5);
    const reverse = kind === "reverse";
    const n = lv === 1 ? 3 : lv === 2 ? 3 : 4; // 1단계도 보기 3개(2개면 찍어도 반 — 열쇠 별 규칙). 1·2단계는 닮은 글자를 빼서 쉬움 유지
    const big = U.btn("", "abBig");
    const ans = U.el("div", "abAns");
    ctx.q.append(big, ans);
    let others;
    if (lv >= 3) {
      const like = (ctx.LIKE.filter((g) => g.includes(c)).join("") || "").replace(new RegExp(c, "g"), "");
      others = [...new Set(like)].slice(0, n - 1);
    } else others = [];
    const likeC = lv < 3 ? ctx.LIKE.filter((g) => g.includes(c)).join("") : "";
    let rest = U.shuffle(ctx.L.map((l) => l[0]).filter((x) => x !== c && !others.includes(x)));
    rest = [...rest.filter((x) => likeC.includes(x)), ...rest.filter((x) => !likeC.includes(x))]; // pop() 은 끝에서 → 닮지 않은 글자부터
    while (others.length < n - 1) others.push(rest.pop());
    const list = U.shuffle([c, ...others]);
    const koOf = (x) => ctx.L.find((l) => l[0] === x)[1];
    let ask, en, sayRight, help;
    let wrongTail;
    if (kind === "find") {
      big.innerHTML = KP.E("🔊") + '<span class="abSay">Find!</span>';
      en = "Find " + c + "!";
      ask = U.josa(ko, "을/를") + " 찾아요!";
      wrongTail = ask;
      sayRight = () => KP.voice.en(c + "! Great job!");
      // 두 번 틀리면 찾을 글자를 카드에 보여 줌 (소리만으로 못 찾는 아이도 모양을 보고 끝까지)
      help = () => (big.innerHTML = KP.E("🔊") + "<span>" + c + "</span>");
    } else if (reverse) {
      const t = U.pick(ws);
      // 낱말의 첫 글자만 ? 로 가려 보여 줌 (그림 + "?pple")
      big.innerHTML = KP.E(t[1]) + '<span class="abHintW"><b>?</b>' + t[0].slice(1).toLowerCase() + "</span>";
      en = t[0] + "!";
      ask = "이 그림은 무슨 글자로 시작할까요?";
      wrongTail = "첫 소리를 잘 들어 봐요!";
      help = () => {
        const hw = big.querySelector(".abHintW b");
        if (hw) (hw.textContent = t[0][0]), U.replay(hw, "pop");
      };
      sayRight = () => {
        KP.voice.en(c + "! " + t[0] + "!");
        const hw = big.querySelector(".abHintW b");
        if (hw) hw.textContent = t[0][0];
      };
    } else {
      // 소문자 보고 짝꿍 대문자 찾기
      big.style.setProperty("--c", ctx.CC[ti % ctx.CC.length]);
      big.innerHTML = '<span class="abLow">' + c.toLowerCase() + "</span>";
      en = c + "!"; // 글자 이름은 대문자·소문자가 같음 — 대문자 "E!" 는 26개 모두 자연 음성(소문자 "e!" 는 기기 목소리)
      ask = "짝꿍 글자를 찾아요!";
      wrongTail = ask;
      help = () => (big.innerHTML = '<span class="abLow">' + c + c.toLowerCase() + "</span>");
      sayRight = () => {
        big.innerHTML = '<span class="abLow">' + c + c.toLowerCase() + "</span>";
        KP.voice.en(c + "! " + ws[0][0] + "!");
      };
    }
    // 말풍선에 정답 글자를 쓰지 않음(글자 모양만 보고 맞히지 않게) → 소리로만 안내
    ctx.say("🔤 " + ask, false);
    const speak = () => {
      KP.voice.en(en);
      KP.voice.say(ask, { queue: true });
    };
    speak();
    ctx.tap(big, () => {
      U.replay(big, "pop");
      speak();
    });
    ans.style.setProperty("--cl", n);
    ans.style.setProperty("--cp", n === 3 ? 3 : 2);
    ans.style.setProperty("--szl", "clamp(70px,min(10vw,20vh),120px)");
    ans.style.setProperty("--szp", n === 3 ? "clamp(56px,16vw,80px)" : "clamp(64px,22vw,96px)");
    const btns = ctx.choices(ans, list, {
      cls: "abOpt",
      render: (v) => v,
      right: (v) => v === c,
      // "이건 비! 에이를 찾아요!" — 이미 있는 조각을 이어 자연 음성으로
      wrongMsg: (v) => "이건 " + koOf(v) + "! " + wrongTail,
      onRight: async (v, b) => {
        solved = true;
        U.replay(big, "yay");
        U.replay(b, "jump");
        KP.audio.sfx("good");
        sayRight();
        ctx.score.add();
        ctx.round++;
        self.prog(ctx, ((ctx.round - 1) % 5) + 1, true);
        await ctx.wait(1400);
        if (tk !== ctx.spTok) return; // 그새 탭을 바꿨으면 그 화면에서 축하하지 않음
        const bg = ctx.round % 5 === 0;
        const ok = await ctx.win({ big: bg, msg: bg ? "{부름} ABC 박사!" : ["딩동댕!", "맞았어요!", "참 잘했어요!", "멋져요!", "최고예요!"][(ctx.round - 1) % 5], quiet: !bg });
        if (ok && ctx.m === "quiz" && tk === ctx.spTok) self.quiz(ctx);
      },
    });
    btns.forEach((b, i) => b.style.setProperty("--c", ctx.CC[(ti + i * 2) % ctx.CC.length]));
    this.wrongHelp(ctx, btns, () => !solved && qk === ctx.qk && help());
    // 틀리면 영어로 다시 들려주기 — 틀림 안내 뒤에 이어서(자르지 않게), 연달아 틀려도 한 번만.
    // 그새 정답을 눌렀거나 물음·탭이 바뀌었으면 말하지 않음
    let reT = 0;
    btns.forEach((b) => !b.dataset.right && b.addEventListener("click", () => {
      if (reT) ctx.cancel(reT);
      reT = ctx.after(600, () => {
        reT = 0;
        if (!solved && qk === ctx.qk && tk === ctx.spTok && ctx.m === "quiz" && ctx._active) KP.voice.en(en, { queue: true });
      });
    }));
    ctx.hint(() => btns.find((b) => b.dataset.right), ask);
  },
  /* ---------- 모두 찾기: "에이! 모두 찾아요!" ----------
     1단계 8개 중 3개 · 2단계 10개 중 3개(닮지 않은 글자만) · 3단계부터 12개 중 4개(닮은 글자 + 대문자·소문자 섞어서) */
  quizHunt(ctx) {
    const U = KP.u;
    const self = this;
    const lv = ctx.level;
    const tk = ctx.spTok;
    ctx.qk = (ctx.qk || 0) + 1;
    ctx.q.innerHTML = "";
    let ti = U.rand(ctx.L.length);
    if (ti === ctx.lastI) ti = (ti + 1) % ctx.L.length;
    ctx.lastI = ti;
    ctx.lastKind = "hunt";
    const [c, ko] = ctx.L[ti];
    const nT = lv >= 3 ? 4 : 3,
      nO = lv === 1 ? 5 : lv === 2 ? 7 : 8;
    // 소문자를 섞는 글자: 대문자와 모양이 다른 것만. l·i 는 대문자 I 와 헷갈려 뺌
    const mix = lv >= 3 && !"COSVWXZIL".includes(c);
    const like = [...new Set(ctx.LIKE.filter((g) => g.includes(c)).join(""))].filter((x) => x !== c);
    const far = U.shuffle(ctx.L.map((l) => l[0]).filter((x) => x !== c && !like.includes(x) && !(c === "I" && x === "L") && !(c === "L" && x === "I")));
    const pick = lv >= 3 ? U.shuffle(like).slice(0, 3).concat(far).slice(0, nO) : far.slice(0, nO);
    const others = pick.map((x, i) => (mix && i % 2 && !"IL".includes(x) ? x.toLowerCase() : x));
    const targets = Array.from({ length: nT }, (_, i) => (mix && i % 2 ? c.toLowerCase() : c));
    this.prog(ctx, ctx.round % 5);
    const koOf = (x) => ctx.L.find((l) => l[0] === x.toUpperCase())[1];
    const nat = (a, b) => (KP.voice._natUrls && KP.voice._natUrls(a) ? a : b);
    const ask = nat(ko + "! 모두 찾아요!", U.josa(ko, "을/를") + " 찾아요!");
    ctx.say("🔎 " + ask, false);
    ctx.instr = ask;
    const speak = () => {
      KP.voice.en(c + "!");
      KP.voice.say(ask, { queue: true });
    };
    speak();
    const color = ctx.CC[ti % ctx.CC.length];
    const next = KP.letterHunt(ctx, ctx.q, {
      targets,
      others,
      color,
      big: KP.E("🔊"),
      onAsk: speak,
      onHit: (v) => KP.voice.en(c + "!"),
      wrongMsg: (v) => "이건 " + koOf(v) + "! " + U.josa(ko, "을/를") + " 찾아요!",
      onDone: async (big) => {
        ctx.hint(null);
        const [w, em] = ctx.L[ti][2][0];
        U.replay(big, "pop");
        KP.audio.sfx("good");
        big.firstElementChild.innerHTML = KP.E(em);
        ctx.score.add();
        ctx.round++;
        self.prog(ctx, ((ctx.round - 1) % 5) + 1, true);
        const said = KP.voice.en(c + "! " + w + "!");
        await Promise.all([ctx.wait(1400), said]);
        if (!ctx._active || tk !== ctx.spTok) return;
        const ok = await ctx.win({ msg: "다 찾았어요!", quiet: true });
        if (ok && ctx.m === "quiz" && tk === ctx.spTok) self.quiz(ctx);
      },
    });
    ctx.hint(next, U.josa(ko, "을/를") + " 찾아요!");
  },
  /* ---------- 4단계 퀴즈: 소리 듣고 글자 찾기 ----------
     "애! 애! 이 소리가 나는 글자를 찾아요!" → A. 보기끼리 소리가 헷갈리는 글자(confuse)는 같이 안 냄.
     처음 8번 맞힐 때까지(abc:snd)는 쉬운 글자 10개(SQ_EASY)·보기 3개, 그다음 22개·보기 4개 */
  quizSound(ctx) {
    const U = KP.u;
    const self = this;
    const tk = ctx.spTok;
    const qk = (ctx.qk = (ctx.qk || 0) + 1);
    let solved = false;
    ctx.q.innerHTML = "";
    const cnt = KP.store.get("abc:snd", 0);
    const easy = cnt < 8;
    const pool = (easy ? ctx.SQ_EASY : ctx.SQ).split("");
    let c = U.pick(pool);
    if (c === ctx.lastSI) c = U.pick(pool.filter((x) => x !== c));
    ctx.lastSI = c;
    ctx.lastKind = "sound";
    const ti = ctx.L.findIndex((l) => l[0] === c);
    const s = this.snd(ctx, c);
    const n = easy ? 3 : 4;
    const others = [];
    U.shuffle(pool).forEach((x) => {
      if (others.length < n - 1 && !this.confuse(ctx, x, c) && !others.some((y) => this.confuse(ctx, x, y))) others.push(x);
    });
    const list = U.shuffle([c, ...others]);
    this.prog(ctx, ctx.round % 5);
    const big = U.btn(KP.E("🔊") + '<span class="abSay">' + s + "</span>", "abBig");
    const ans = U.el("div", "abAns");
    ctx.q.append(big, ans);
    const ask = "이 소리가 나는 글자를 찾아요!";
    ctx.say("👂 " + ask, false);
    const speak = () => KP.voice.say(s + "! " + s + "! " + ask);
    speak();
    ctx.tap(big, () => {
      U.replay(big, "pop");
      speak();
    });
    ans.style.setProperty("--cl", n);
    ans.style.setProperty("--cp", n === 3 ? 3 : 2);
    ans.style.setProperty("--szl", "clamp(70px,min(10vw,20vh),120px)");
    ans.style.setProperty("--szp", n === 3 ? "clamp(56px,16vw,80px)" : "clamp(64px,22vw,96px)");
    const w = ctx.PH[c][1][0][0];
    const btns = ctx.choices(ans, list, {
      cls: "abOpt",
      render: (v) => v,
      right: (v) => v === c,
      // "B는 브 소리! 다시 들어 볼까요?" — 고른 글자의 소리를 알려 줌
      wrongMsg: (v) => self.nun(ctx, v) + " " + self.snd(ctx, v) + " 소리! 다시 들어 볼까요?",
      onRight: async (v, b) => {
        solved = true;
        U.replay(big, "yay");
        U.replay(b, "jump");
        KP.audio.sfx("good");
        KP.store.set("abc:snd", cnt + 1);
        const said = KP.voice.say(self.nun(ctx, c) + " " + s + " 소리! " + self.natW(w) + "!");
        ctx.score.add();
        ctx.round++;
        self.prog(ctx, ((ctx.round - 1) % 5) + 1, true);
        await Promise.all([ctx.wait(1900), said]); // 정답 설명을 끝까지 듣고 칭찬
        if (!ctx._active || tk !== ctx.spTok) return;
        const bg = ctx.round % 5 === 0;
        const ok = await ctx.win({ big: bg, msg: bg ? "{부름} 소리 박사!" : ["딩동댕!", "맞았어요!", "참 잘했어요!", "멋져요!", "최고예요!"][(ctx.round - 1) % 5], quiet: !bg });
        if (ok && ctx.m === "quiz" && tk === ctx.spTok) self.quiz(ctx);
      },
    });
    btns.forEach((b, i) => b.style.setProperty("--c", ctx.CC[(ti + i * 2) % ctx.CC.length]));
    this.wrongHelp(ctx, btns, () => {
      // 소리만으로 못 찾으면 그 소리로 시작하는 그림을 보여 줌
      if (!solved && qk === ctx.qk) big.innerHTML = KP.E(ctx.PH[c][1][0][1]) + '<span class="abSay">' + s + "</span>";
    });
    // 틀리면 고른 글자 소리를 알려 준 뒤 정답 소리를 한 번 더 (앞 말 뒤에 이어서 — 겹치지 않게)
    let reT = 0; // 연달아 틀려도 다시 듣기는 한 번만
    btns.forEach((b) => !b.dataset.right && b.addEventListener("click", () => {
      if (reT) ctx.cancel(reT);
      reT = ctx.after(600, () => {
        reT = 0;
        if (!solved && qk === ctx.qk && tk === ctx.spTok && ctx.m === "quiz" && ctx._active) KP.voice.say(s + "! " + s + "!", { queue: true });
      });
    }));
    ctx.hint(() => btns.find((b) => b.dataset.right), ask);
  },
});

;

/* ==== js/games/smart/add.js ==== */
/* 사과 더하기 — 더하기·빼기·10 만들기 (2026-11-28, 검토.md G)
   1단계 합치기: 접시 두 개(합 5까지). 사과를 하나씩 눌러 다 세면 "모두 몇 개예요?" 보기 3개가 나타남
   2단계: 합치기(합 10까지, 접시 하나에 5개까지) ↔ 빼기(새가 날아와 사과를 가져감 → "몇 개 남았어요?") 번갈아
   3단계 10칸 틀: 사과가 몇 칸 차 있고 "열이 되려면 몇 개 더 필요해요?" (빈칸을 눌러 셀 수 있음) — 10 모으기·가르기
   4단계 섞어서: 합치기(접시 하나에 9개까지)·빼기(10까지)·10칸 틀, 보기 4개
   화면(2026-12-25): 점토 탁자(_shared/clay-table.js) 위 체크 천, 분홍·하늘 접시, 나무 10칸 틀, 벽 앞 수식 카드.
   맞히면 코끼리가 "후!" 불어 사과가 데굴데굴(빼기는 새가 사과를 코끼리 머리에 콩) — 첫 판과 3판에 한 번, 누르면 건너뜀
   사과 크기는 개수와 남는 자리에 맞춰 fit() 이 정함(가장 많은 10개도 겹치지 않게). 세면 사과가 두 번 통통, 코끼리가 그쪽으로 기웃
   맞히면 두 접시가 가운데로 붙고 사과가 하나씩 '똑'(합치기, 정답 뒤에만). 틀리면 고른 카드의 점과 사과를 하나씩 짝지어 남는 것이 흔들림(정답 수는 안 보여 줌)
   - 수 읽기: 개수는 고유어("셋!"), 화면의 숫자 식(2 + 1 = ?)은 글자만 보여 줌
   - 2단계부터는 세지 않아도 바로 고를 수 있음(사과를 누르면 세어 줌)
   - 보기는 늘 3개 이상(열쇠 별 규칙). 2개 이하가 되면 ctx.choices 가 _fewChoice 로 표시 */
"use strict";
KP.game({
  id: "add",
  icon: "➕",
  name: "사과 더하기",
  cat: "study",
  levels: 4,
  score: "⭐",
  art: "clay",
  setup(ctx) {
    const U = KP.u;
    KP.css("add", `
      .adWrap{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:var(--hz) minmax(0,1fr) auto;justify-items:center;align-items:center;gap:0;padding:0 10px 14px;
        --as:60px;--cs:60px}
      /* 1단계(사과 5개까지)는 코끼리도 크게 */
      .stage.tbOn.adBig{--hz:26vh}
      @media (max-aspect-ratio:1/1){.stage.tbOn.adBig{--hz:15vh}}
      @media (max-height:500px){.stage.tbOn.adBig{--hz:21vh}}
      .adEq{font-size:clamp(34px,min(7vw,8vh),72px);line-height:1;color:var(--ink);white-space:nowrap;letter-spacing:.04em;padding:.22em .5em .3em;border:1px solid transparent;border-radius:24px;
        border-image:url(assets/play-clay/table/card.webp) 66 fill/30px stretch;box-shadow:5px 8px 10px rgba(60,35,15,.28)}
      .adEq i{font-style:normal;color:#c8401f}
      .adEq u{text-decoration:none;color:#1c5fb0}
      .adEq.pop{animation:popIn .35s}
      .tbOn .tbFr.adF{left:20%;transform-origin:50% 90%;transition:left .35s,rotate .16s,translate .16s}
      @media (max-aspect-ratio:1/1){.adEq{justify-self:end}.tbOn .tbFr.adF{left:21%}}
      .adScene{position:relative;display:flex;align-items:center;justify-content:center;gap:clamp(8px,2vw,26px)}
      /* 체크 천 (옅게 — 사과가 먼저 보이게) */
      .adScene::before{content:"";position:absolute;inset:-12px clamp(-46px,-3vw,-12px);border-radius:16px;background:
        repeating-linear-gradient(90deg,rgba(116,178,160,.34) 0 22px,transparent 22px 44px),repeating-linear-gradient(0deg,rgba(116,178,160,.34) 0 22px,transparent 22px 44px),#fbf6e8;
        box-shadow:inset 0 0 0 4px #fbf6e8,inset 0 0 0 6px rgba(92,150,134,.55),4px 6px 9px rgba(60,35,15,.25)}
      @media (max-aspect-ratio:1/1){.adScene.two{flex-direction:column;gap:2px}}
      .adOp{position:relative;font-size:clamp(34px,min(5vw,6vh),58px);line-height:1;color:#c8401f;width:1.25em;height:1.3em;display:flex;align-items:center;justify-content:center;padding-bottom:.12em;background:url(assets/play-clay/table/card.webp) 0 0/100% 100% no-repeat}
      .adPlate{position:relative;display:grid;grid-template-columns:repeat(var(--c),var(--as));gap:4px;padding:calc(var(--as) * .16) calc(var(--as) * .18) calc(var(--as) * .24);transition:transform .26s cubic-bezier(.3,1.4,.5,1);border-radius:40px;
        border:1px solid transparent;border-image:url(assets/play-clay/table/tray-pink.webp) 72 78 84 78 fill/38px 38px 44px 38px stretch;box-shadow:6px 9px 12px rgba(60,35,15,.3)}
      .adPlate:first-child{z-index:1} /* 굴러가는 사과가 옆 접시 위로 지나감 */
      .adPlate~.adPlate{border-image-source:url(assets/play-clay/table/tray-sky.webp)}
      .adA{position:relative;isolation:isolate;width:var(--as);height:var(--as);padding:0;border-radius:50%;background:transparent;font-size:calc(var(--as) * .8);line-height:1;display:flex;align-items:center;justify-content:center;
        transition:opacity .5s,transform .5s}
      .adA.tbSh{--sb:1%}
      .adA .e{width:90%;height:90%;display:block}
      .adA b{position:absolute;top:-3%;right:-3%;--bs:clamp(24px,calc(var(--as) * .3),42px);min-width:var(--bs);height:var(--bs);border-radius:var(--bs);background:#d8432a;color:#fff;font-size:calc(var(--bs) * .66);font-weight:400;line-height:var(--bs);text-align:center;display:none;box-shadow:0 2px 0 #9c2c19}
      .adA.on b{display:block}
      .adA.on{background:radial-gradient(closest-side,#ffd34d 70%,rgba(255,211,77,0))}
      .adOp{transition:transform .2s,opacity .2s}
      .adScene.join .adOp{transform:scale(.2);opacity:0}
      .adScene.join .adPlate{transform:translate(var(--jx,0),var(--jy,0))}
      /* 세기: 사과가 납작해졌다가 두 번 통통 */
      .adBo .e{animation:adBo .52s}
      @keyframes adBo{12%{transform:scale(1.24,.72)}36%{transform:translateY(-34%) scale(.92,1.1)}56%{transform:scale(1.14,.86)}74%{transform:translateY(-12%)}90%{transform:scale(1.05,.95)}}
      .adNo .e{animation:adNo .5s}
      @keyframes adNo{20%{transform:translateX(-10%) rotate(-16deg)}45%{transform:translateX(10%) rotate(16deg)}70%{transform:translateX(-7%) rotate(-10deg)}}
      /* 틀린 카드: 숫자 아래에 그 수만큼 점 — 사과 하나에 점 하나씩 짝지음 */
      .tbOn .choice.num.adPr{opacity:1;font-size:clamp(30px,4.6vw,50px);flex-direction:column;justify-content:center;gap:5px}
      .adDots{display:flex;flex-wrap:wrap;justify-content:center;gap:3px;width:calc(var(--dt) * 5 + 14px);--dt:clamp(9px,1.6vw,19px)}
      .adDots i{width:var(--dt);height:var(--dt);border-radius:50%;background:#d9c7a4}
      .adDots i.y{background:#f0a91c;transform:scale(1.15)}
      .adDots i.n{background:#d8432a;animation:adNo2 .5s}
      @keyframes adNo2{25%{transform:translateY(-60%)}50%{transform:none}75%{transform:translateY(-40%)}}
      .adA.gone{opacity:.22;transform:scale(.78);pointer-events:none}
      .adA.gone b{display:none}
      .adBird{position:absolute;left:50%;top:-36%;font-size:clamp(56px,min(9vw,11vh),100px);line-height:1;pointer-events:none;z-index:2;display:flex;align-items:flex-end;
        transform:translate(70vw,0);animation:adFly 2.4s ease-in-out forwards}
      .adBird .e{display:block}
      .adBird .ap{font-size:.45em;opacity:0;animation:adGrab 2.4s step-end forwards}
      @keyframes adFly{0%{transform:translate(70vw,-30px)}40%,55%{transform:translate(-50%,10px)}100%{transform:translate(-80vw,-140px)}}
      @keyframes adGrab{45%{opacity:1}}
      .adTen{position:relative;display:grid;grid-template-columns:repeat(5,var(--cs));gap:0;padding:calc(var(--cs) * .22) calc(var(--cs) * .22) calc(var(--cs) * .4);border-radius:calc(var(--cs) * .4);background:url(assets/play-clay/table/ten.webp) 0 0/100% 100% no-repeat;box-shadow:6px 9px 12px rgba(60,35,15,.3)}
      .adCell{width:var(--cs);height:var(--cs);background:none;padding:0;border-radius:28%;position:relative;isolation:isolate;display:flex;align-items:center;justify-content:center;font-size:calc(var(--cs) * .66);line-height:1}
      .adCell .e{width:74%;height:74%;display:block}
      .adCell.tbSh{--sb:8%}
      .adCell.empty:not(.fill)::after{opacity:0}
      .rolled::after{opacity:0!important}.rolled b{display:none!important}
      .adBonk{position:absolute;transform:translate(200vw,0)}.adBonk .e{display:block;width:100%;height:100%}
      .adCell.empty .e{opacity:.42}
      .adCell b{position:absolute;top:2px;right:3px;min-width:24px;height:24px;border-radius:12px;background:#1f7d45;color:#fff;font-size:16px;font-weight:400;line-height:24px;text-align:center}
      .adCell b:empty{display:none}
      .adCell.fill .e{opacity:1;animation:popIn .35s}
      .adWrap .qAns{padding:0}
      .adWrap .qAns.wait{visibility:hidden}
      /* 폰 가로(낮은 화면): 왼쪽 그림, 오른쪽 위 식·아래 보기 */
      @media (max-height:500px){
        .adWrap{grid-template-columns:auto auto;grid-template-rows:auto auto;grid-template-areas:"sc eq" "sc an";align-content:center;justify-content:center;column-gap:30px;row-gap:12px;padding:6px 10px}
        .adScene{grid-area:sc;margin-top:calc(var(--hz) - 6px);gap:6px}.adScene::before{inset:-8px}.adEq{grid-area:eq;justify-self:center}.adWrap .qAns{grid-area:an}
        .tbOn .tbFr.adF{left:26%}
        .adWrap .qAns{gap:10px;padding:0}.tbOn .adWrap .choice{min-width:72px;min-height:76px;font-size:44px}
      }
    `);
    ctx.tb = KP.clayTable(ctx, { skin: "add", who: "elephant" });
    // 친구를 콕 누르면 폴짝 + 소리 (꾸밈뿐 — 정답·단계와 무관). 친구 그림은 손가락을 받지 않아 무대에서 자리를 재어 봄
    ctx.stage.addEventListener("pointerdown", (e) => {
      if (KP.celebrating || (e.target.closest && e.target.closest("button,.choice,.item"))) return;
      const r = ctx.tb.el.getBoundingClientRect(),
        now = performance.now();
      if (e.clientX < r.left + r.width * 0.1 || e.clientX > r.right - r.width * 0.1 || e.clientY < r.top || e.clientY > r.bottom || now - (ctx.pokeAt || 0) < 320) return;
      ctx.pokeAt = now;
      ctx.tb.hop();
      KP.audio.sfx("boing");
    });
    ctx.tb.el.classList.add("adF");
    ctx.wrap = U.el("div", "adWrap");
    ctx.eq = U.el("div", "adEq");
    ctx.scene = U.el("div", "adScene");
    ctx.ans = U.el("div", "qAns");
    ctx.wrap.append(ctx.eq, ctx.scene, ctx.ans);
    ctx.body.appendChild(ctx.wrap);
    // 앞 판부터 누르고 있던 손가락을 떼는 순간 새로 나온 보기가 눌리지 않게: 보기가 나타난 뒤 새로 누른 것만 받음
    ctx.stage.addEventListener("pointerdown", () => (ctx.downAt = performance.now()), true);
    ctx.stage.addEventListener("click", (e) => e.isTrusted && ctx.downAt < ctx.madeAt && (e.stopPropagation(), e.preventDefault()), true);
    // 말풍선이 두 줄이 되거나 화면을 돌리면 사과 크기를 다시 맞춤
    const again = () => ctx._active && ctx.q && this.fit(ctx);
    addEventListener("resize", () => requestAnimationFrame(again));
    if (window.ResizeObserver) new ResizeObserver(() => requestAnimationFrame(again)).observe(ctx.stage);
  },
  /** 사과(칸) 크기와 줄 수: 남는 자리에 들어가는 가장 큰 크기. 접시 여백·천 가장자리까지 셈 */
  fit(ctx) {
    const U = KP.u,
      q = ctx.q,
      w = ctx.wrap,
      W = w.clientWidth,
      H = w.clientHeight;
    if (!W || !H) return;
    // 접시가 붙어 있던 중 화면을 돌리면 제자리로
    U.$$(".adPlate", ctx.scene).forEach((p) => ["--jx", "--jy"].forEach((k) => p.style.setProperty(k, "0px")));
    const low = innerHeight <= 500,
      tall = innerWidth <= innerHeight,
      hz = parseFloat(getComputedStyle(w).gridTemplateRows) || 0;
    const M = low ? 20 : Math.min(46, Math.max(12, innerWidth * 0.03)) * 2; // 천이 접시 밖으로 나온 폭(양쪽)
    const hzL = ctx.tb.el.parentNode.firstChild.offsetHeight; // 벽 높이
    const aw = low ? W - Math.max(ctx.ans.scrollWidth, ctx.eq.offsetWidth) - 30 - 26 - M : W - 20 - M,
      ah = low ? H - hzL - 26 : H - hz - ctx.ans.offsetHeight - 14 - 30;
    const cap = low ? 92 : Math.min(150, innerHeight * 0.19, innerWidth * 0.27);
    if (q.kind === "ten") {
      // 틀: 가로 5.44칸, 세로 2.62칸
      w.style.setProperty("--cs", Math.floor(U.clamp(Math.min(aw / 5.44, ah / 2.62), 44, 130)) + "px");
      return;
    }
    const op = Math.min(58, Math.max(34, Math.min(innerWidth * 0.05, innerHeight * 0.06)));
    const two = q.kind === "add",
      ns = two ? [q.a, q.b] : [q.a],
      big = Math.max(...ns);
    const all = [];
    for (let c = 1; c <= Math.min(5, big); c++) {
      const cs = ns.map((n) => Math.min(n, c)),
        rs = ns.map((n) => Math.ceil(n / c));
      const sum = (a, f) => a.reduce((t, x) => t + f(x), 0);
      // 접시 하나 = (칸 수 + 여백 .36)×크기 + 틈 + 테두리
      const wide = !tall || low;
      const kw = two && wide ? sum(cs, (x) => x + 0.36) : Math.max(...cs) + 0.36,
        gw = two && wide ? sum(cs, (x) => (x - 1) * 4 + 2) + op * 1.25 + 2 * (low ? 6 : Math.min(26, innerWidth * 0.02)) : c * 4;
      const kh = two && !wide ? sum(rs, (x) => x + 0.4) : Math.max(...rs) + 0.4,
        gh = two && !wide ? sum(rs, (x) => (x - 1) * 4 + 2) + op * 1.3 + 4 : Math.max(...rs) * 4;
      const as = Math.min(cap, (aw - gw) / kw, (ah - gh) / kh);
      all.push({ as, c });
    }
    // 가장 큰 배치와 비슷한 것(72% 이상) 중에서: 마지막 줄에 사과가 하나만 남지 않는 쪽 → 그다음 큰 쪽
    const top = Math.max(...all.map((x) => x.as)),
      odd = (x) => ns.filter((n) => n > x.c && n % x.c === 1).length;
    const best = all.filter((x) => x.as >= top * 0.72).sort((x, y) => odd(x) - odd(y) || y.as - x.as || y.c - x.c)[0];
    w.style.setProperty("--as", Math.floor(Math.max(40, best.as)) + "px");
    U.$$(".adPlate", ctx.scene).forEach((p, i) => p.style.setProperty("--c", Math.min(ns[i], best.c)));
  },
  /** 코끼리가 그 물건 쪽으로 기웃 (el 이 없으면 바로) */
  lean(ctx, el) {
    const f = ctx.tb.el;
    if (!el) return void (f.style.rotate = f.style.translate = "");
    const a = f.getBoundingClientRect(),
      b = el.getBoundingClientRect();
    const k = KP.u.clamp((b.left + b.width / 2 - a.left - a.width / 2) / (innerWidth * 0.4), -1, 1);
    f.style.rotate = (k * 11).toFixed(1) + "deg";
    f.style.translate = (k * 9).toFixed(1) + "% 4%";
  },
  /** 왜 아닌지(1초쯤): 고른 카드의 점 v 개와 물건을 하나씩 짝짓기 → 짝이 없는 쪽이 흔들흔들. 정답 수는 말하지 않음 */
  pair(ctx, things, b, v, quick) {
    const U = KP.u,
      A = KP.audio;
    ctx.unpair && ctx.unpair();
    const ts = [],
      n = things.length,
      m = Math.min(n, v),
      step = Math.min(quick ? 90 : 150, (quick ? 450 : 750) / Math.max(n, v));
    const dots = U.el("div", "adDots", "<i></i>".repeat(v));
    b.classList.add("adPr");
    b.appendChild(dots);
    ctx.tb.pose("wait");
    ctx.tb.el.style.rotate = "-10deg"; // 갸웃
    for (let i = 0; i < m; i++)
      ts.push(
        ctx.after(120 + i * step, () => {
          U.replay(things[i], "adBo");
          dots.children[i].className = "y";
          A.note(A.SCALE[Math.min(i, 11)], { inst: "marimba", dur: 0.2, vol: 0.16 });
        })
      );
    ts.push(
      ctx.after(120 + m * step + 60, () => {
        things.slice(m).forEach((x) => U.replay(x, "adNo"));
        [...dots.children].slice(m).forEach((x) => (x.className = "n"));
        A.note("E3", { inst: "marimba", dur: 0.25, vol: 0.22 });
        ctx.tb.el.style.rotate = "10deg";
      })
    );
    ctx.unpair = () => {
      ctx.unpair = null;
      ts.forEach(ctx.cancel);
      dots.remove();
      b.classList.remove("adPr");
      things.forEach((x) => x.classList.remove("adBo", "adNo"));
      ctx.tb.el.style.rotate = "";
    };
    ts.push(ctx.after(120 + m * step + 800, () => ctx.unpair && ctx.unpair()));
  },
  start(ctx) {
    ctx.round = 0;
    ctx.kind = "";
    this.next(ctx);
  },
  /** 이번 판 문제 고르기 → {kind, a, b, ans} */
  make(ctx) {
    const U = KP.u;
    const lv = ctx.level;
    let kind;
    if (lv === 1) kind = "add";
    else if (lv === 2) kind = ctx.kind === "add" ? "sub" : "add";
    else if (lv === 3) kind = "ten";
    else kind = U.pick(["add", "sub", "ten"].filter((k) => k !== ctx.kind));
    ctx.kind = kind;
    let a, b, ans;
    if (kind === "add") {
      const cap = lv === 1 ? 5 : lv === 2 ? 5 : 9; // 접시 하나 상한
      const tot = lv === 1 ? 5 : 10;
      do {
        a = 1 + U.rand(cap);
        b = 1 + U.rand(cap);
      } while (a + b > tot || (lv > 1 && a + b < 4) || a + b === ctx.lastAns);
      ans = a + b;
    } else if (kind === "sub") {
      do {
        a = lv === 2 ? 3 + U.rand(5) : 4 + U.rand(7); // 2단계 3~7개, 4단계 4~10개
        b = 1 + U.rand(Math.min(lv === 2 ? 3 : 5, a - 1));
      } while (a - b === ctx.lastAns);
      ans = a - b;
    } else {
      do a = 1 + U.rand(9);
      while (10 - a === ctx.lastAns);
      b = 10 - a;
      ans = b;
    }
    ctx.lastAns = ans;
    return { kind, a, b, ans };
  },
  /** 보기: 정답 + 가까운 수 (1~상한) */
  options(ans, n, hi) {
    const U = KP.u;
    const s = new Set([ans]);
    const near = U.shuffle([ans - 1, ans + 1, ans - 2, ans + 2, ans + 3, ans - 3]);
    for (const x of near) if (s.size < n && x >= 1 && x <= hi) s.add(x);
    for (let x = 1; s.size < n && x <= hi + n; x++) s.add(x);
    return U.shuffle([...s]);
  },
  /** 사과 접시 (cols 칸 줄) */
  plate(n, cls) {
    const U = KP.u;
    const p = U.el("div", "adPlate");
    for (let i = 0; i < n; i++) p.appendChild(U.btn(KP.E("🍎", cls) + "<b></b>", "adA tbSh"));
    return p;
  },
  next(ctx) {
    const U = KP.u,
      A = KP.audio;
    const self = this;
    const lv = ctx.level;
    const tk = (ctx.tok = (ctx.tok || 0) + 1);
    const live = () => tk === ctx.tok && ctx._active;
    let solved = false; // 맞힌 뒤에는 사과를 눌러도 세지 않음 (정답 말을 자르지 않게)
    ctx.flying = false;
    ctx.unpair = null;
    ctx.stage.classList.toggle("adBig", lv === 1);
    this.lean(ctx);
    const q = (ctx.q = this.make(ctx));
    const hi = lv === 1 ? 5 : 10;
    const nOpt = lv === 1 ? 3 : 4;
    const list = this.options(q.ans, nOpt, hi);
    ctx.scene.innerHTML = "";
    U.$$(".adBonk", ctx.stage).forEach((e) => e.remove());
    ctx.tb.pose("wait");
    // 이 문제에 나올 그림이 모두 점토로 있을 때만 점토 (하나라도 없으면 모두 SVG)
    const cls = KP.clayCls(q.kind === "sub" ? ["🍎", "🐦"] : q.kind === "ten" ? ["🍎", "🍏"] : ["🍎"]);
    ctx.scene.className = "adScene";
    ctx.ans.innerHTML = "";
    const eqHTML = (r) =>
      q.kind === "add"
        ? q.a + " <i>+</i> " + q.b + " <i>=</i> <u>" + r + "</u>"
        : q.kind === "sub"
        ? q.a + " <i>−</i> " + q.b + " <i>=</i> <u>" + r + "</u>"
        : q.a + " <i>+</i> <u>" + r + "</u> <i>=</i> 10";
    ctx.eq.innerHTML = eqHTML("?");
    ctx.eq.style.visibility = q.kind === "sub" ? "hidden" : "";
    // 세기: 누르면 "하나, 둘…" (다시 누르면 흔들기)
    let k = 0;
    let things = [];
    const mustCount = lv === 1; // 1단계는 다 세어야 보기가 나옴
    const ask = q.kind === "add" ? "합치면 몇 개예요?" : q.kind === "sub" ? "몇 개 남았어요?" : "열이 되려면 몇 개 더 필요해요?";
    const countHint = q.kind === "ten" ? "빈칸을 세어 봐요!" : "하나씩 눌러서 세어 봐요!";
    let btns = [];
    const reveal = () => {
      if (!live() || !ctx.ans.classList.contains("wait")) return;
      ctx.ans.classList.remove("wait");
      ctx.madeAt = performance.now();
      ctx.instr = "모두 몇 개예요?";
      ctx.say("🔢 모두 몇 개예요?", false);
      KP.voice.say("모두 몇 개예요?", { queue: true });
      ctx.hint(() => btns.find((x) => x.dataset.right), "모두 몇 개예요?");
    };
    const onCount = (b, mark) => {
      if (solved || !live()) return;
      if (ctx.unpair) ctx.unpair();
      self.lean(ctx, b);
      if (b.classList.contains("on")) return U.replay(b, "wig");
      k++;
      b.classList.add("on");
      if (mark) mark(b);
      b.querySelector("b").textContent = k;
      U.replay(b, "adBo");
      A.note(A.SCALE[(k - 1) % 8], { inst: "marimba", dur: 0.25, vol: 0.25 });
      KP.voice.say(U.NAT[k] || String(k));
      if (k >= things.length) {
        // 다 셌어요: 코끼리가 깜짝, 사과가 한 번 같이 출렁
        ctx.after(330, () => !solved && live() && k >= things.length && (ctx.tb.pose("wow"), ctx.tb.hop(), things.forEach((x) => U.replay(x, "adBo"))));
        ctx.after(1000, () => !solved && live() && (ctx.tb.pose("wait"), self.lean(ctx)));
        if (mustCount) ctx.after(650, reveal);
      }
    };
    const recount = () => {
      if (solved || !live()) return;
      k = 0;
      things.forEach((x) => {
        x.classList.remove("on", "fill");
        if (x.classList.contains("adCell")) x.innerHTML = KP.E("🍏", cls) + "<b></b>";
        x.querySelector("b").textContent = "";
      });
    };
    if (q.kind === "add") {
      ctx.scene.classList.add("two");
      const p1 = this.plate(q.a, cls),
        p2 = this.plate(q.b, cls);
      ctx.scene.append(p1, U.el("div", "adOp", "+"), p2);
      things = [...p1.children, ...p2.children];
      things.forEach((b) => ctx.fast(b, () => onCount(b)));
    } else if (q.kind === "sub") {
      const p = this.plate(q.a, cls);
      ctx.scene.appendChild(p);
      const all = [...p.children];
      const goneSet = all.slice(q.a - q.b);
      things = all.slice(0, q.a - q.b);
      all.forEach((b) => ctx.fast(b, () => !b.classList.contains("gone") && !ctx.flying && onCount(b)));
      // 새가 날아와 사과를 가져감
      ctx.flying = true;
      ctx.after(1300, () => {
        if (!live()) return;
        const bird = U.el("div", "adBird", KP.E("🐦", cls) + '<span class="ap">' + KP.E("🍎", cls) + "</span>");
        ctx.scene.appendChild(bird);
        A.sfx("whoosh");
        ctx.after(1050, () => {
          if (!live()) return;
          goneSet.forEach((g, i) => ctx.after(i * 120, () => live() && g.classList.add("gone")));
          A.sfx("pop");
          ctx.tb.pose("wow");
          ctx.tb.hop();
        });
        ctx.after(2500, () => {
          if (!live()) return;
          bird.remove();
          ctx.tb.pose("wait");
          ctx.flying = false;
          ctx.eq.style.visibility = "";
          U.replay(ctx.eq, "pop");
          ctx.ans.classList.remove("wait");
          ctx.madeAt = performance.now();
          ctx.say("🐦 몇 개 남았어요?", "새가 사과를 가져갔어요! 몇 개 남았어요?");
          ctx.hint(() => things.find((x) => !x.classList.contains("on")) || btns.find((x) => x.dataset.right), "하나씩 눌러서 세어 봐요!");
        });
      });
    } else {
      const f = U.el("div", "adTen");
      for (let i = 0; i < 10; i++) {
        const c = U.btn(i < q.a ? KP.E("🍎", cls) : KP.E("🍏", cls) + "<b></b>", "adCell tbSh" + (i < q.a ? "" : " empty"));
        f.appendChild(c);
        if (i >= q.a) things.push(c);
      }
      ctx.scene.appendChild(f);
      things.forEach((c) => ctx.fast(c, () => onCount(c, (x) => x.classList.add("fill"))));
    }
    // 보기
    ctx.ans.classList.toggle("wait", mustCount || q.kind === "sub");
    btns = ctx.choices(ctx.ans, list, {
      cls: "num",
      render: (v) => String(v),
      right: (v) => v === q.ans,
      wrongMsg: (v) => "이건 " + (U.NAT[v] || v) + "! " + (q.kind === "ten" ? "빈칸을 세어 봐요!" : "다시 세어 볼까요?"),
      onRight: async (v, b) => {
        solved = true;
        if (ctx.unpair) ctx.unpair();
        self.lean(ctx);
        let said;
        U.replay(b, "jump");
        A.sfx("good");
        ctx.eq.innerHTML = eqHTML(String(q.ans));
        U.replay(ctx.eq, "pop");
        if (q.kind === "ten") {
          // 빈칸을 초록 사과로 다 채우며 "열!"
          things.forEach((c, i) =>
            ctx.after(i * 140, () => {
              if (!live()) return;
              c.classList.add("fill");
              A.note(A.SCALE[Math.min(q.a + i, 11)], { inst: "marimba", dur: 0.25, vol: 0.25 });
            })
          );
          said = KP.voice.say(U.NAT[q.ans] + "! 열이 됐어요!");
        } else {
          if (q.kind === "add") self.join(ctx, things, live);
          else things.forEach((x, i) => ctx.after(i * 70, () => live() && U.replay(x, "jump")));
          said = KP.voice.say(U.NAT[q.ans] + "! " + ["딩동댕!", "맞았어요!", "참 잘했어요!", "멋져요!", "최고예요!"][ctx.round % 5]); // 칭찬 돌려 쓰기(모두 녹음된 말)
        }
        ctx.score.add();
        ctx.round++;
        const fun = !ctx.tb.long(ctx.round) ? self.smile(ctx, q.kind === "ten" ? 1900 : 1500) : q.kind === "sub" ? self.bonk(ctx, live, cls) : self.blow(ctx, live, q.kind === "ten" ? 1500 : 1350);
        await Promise.all([fun, said]); // 정답 말을 끝까지 듣고 칭찬
        if (!live()) return;
        const big = ctx.round % 5 === 0;
        const ok = await ctx.win({ big, msg: big ? "{부름} 더하기 박사!" : ["딩동댕!", "맞았어요!", "참 잘했어요!", "멋져요!", "최고예요!"][(ctx.round - 1) % 5], quiet: !big });
        if (ok) self.next(ctx);
      },
    });
    ctx.madeAt = performance.now();
    this.fit(ctx);
    // 틀리면 센 표시를 지워 처음부터 다시 셀 수 있게 (보기는 그대로) + 왜 아닌지 짝지어 보여 주기(두 번째부터는 짧게)
    let bad = 0;
    btns.forEach(
      (b, i) =>
        !b.dataset.right &&
        b.addEventListener("click", () => {
          if (solved || ctx.flying || !live()) return;
          recount();
          self.pair(ctx, things, b, list[i], bad++ > 0);
        })
    );
    // 묻기
    if (q.kind === "sub") {
      ctx.say("🍎 사과 " + q.a + "개!", "사과 " + this.cnt(q.a) + " 개!");
      ctx.hint(null);
    } else if (mustCount) {
      ctx.say("👆 " + ask, "하나씩 눌러서 세어 봐요! " + ask);
      ctx.hint(() => things.find((x) => !x.classList.contains("on")) || btns.find((x) => x.dataset.right), countHint);
    } else {
      ctx.say((q.kind === "ten" ? "🔟 " : "🍎 ") + ask);
      ctx.hint(() => btns.find((x) => x.dataset.right), ask);
    }
  },
  /** 맞힌 뒤(더하기): 두 접시가 가운데로 착 붙고, 사과가 하나씩 '똑' 숫자를 달음 (1.2초 안) */
  join(ctx, things, live) {
    const U = KP.u,
      A = KP.audio,
      S = ctx.scene;
    const [a, b] = U.$$(".adPlate", S).map((x) => x.getBoundingClientRect());
    const side = b.left >= a.right - 1; // 나란히(가로) / 위아래(폰 세로)
    const gap = Math.max(0, side ? b.left - a.right : b.top - a.bottom) / 2 + 2;
    U.$$(".adPlate", S).forEach((x, i) => x.style.setProperty(side ? "--jx" : "--jy", (i ? -gap : gap) + "px"));
    S.classList.add("join");
    ctx.after(170, () => live() && A.sfx("snap"));
    const step = Math.min(110, 680 / things.length);
    things.forEach((x, i) => {
      x.classList.remove("on");
      ctx.after(300 + i * step, () => {
        if (!live() || x.classList.contains("rolled")) return;
        x.classList.add("on");
        x.querySelector("b").textContent = i + 1;
        U.replay(x, "adBo");
        A.note(A.SCALE[Math.min(i, 11)], { inst: "marimba", dur: 0.2, vol: 0.24 });
      });
    });
  },
  /** 맞힌 뒤(보통 판): 코끼리가 깜짝 → 활짝 */
  smile(ctx, ms) {
    ctx.tb.pose("wow");
    ctx.tb.hop();
    const Sc = ctx.tb.scene();
    Sc.at(ms - 700, () => (ctx.tb.pose("yum"), ctx.tb.hop()));
    return Sc.wait(ms, 600); // 콕 누르면 건너뜀
  },
  /** 맞힌 뒤(더하기·10칸): 코끼리가 "후!" 불면 사과가 차례로 데굴데굴 굴러 나감 */
  blow(ctx, live, t0) {
    const T = ctx.tb,
      Sc = T.scene(),
      A = KP.audio;
    ctx.tb.pose("wow");
    T.hop();
    Sc.at(t0, () => {
      if (!live()) return;
      T.pose("open");
      T.hop();
      A.sfx("whoosh");
      const st = ctx.stage.getBoundingClientRect();
      const list = [...ctx.scene.querySelectorAll(".adA,.adCell")].map((c) => ({ c, im: c.querySelector(".e"), r: c.getBoundingClientRect() })).sort((a, b) => b.r.left - a.r.left);
      list.forEach(({ c, im, r }, i) => {
        c.classList.remove("on", "adBo");
        c.classList.add("rolled");
        const d = st.right - r.left + r.width; // 오른쪽 판 밖까지
        const f = (k, y) => ({ transform: "translate(" + Math.round(d * k) + "px," + y + "px) rotate(" + Math.round(((d * k) / (r.width * 1.4)) * 180) + "deg)" });
        T.mv(im, [f(0, 0), f(0.18, -r.height * 0.45), f(0.4, 0), f(0.6, -r.height * 0.2), f(1, 0)], { ms: 780, delay: i * 45, ease: "ease-in" });
      });
      Sc.at(620, () => live() && (T.pose("yum"), T.hop(), A.sfx("pop")));
    });
    return Sc.wait(t0 + 1350, t0);
  },
  /** 맞힌 뒤(빼기): 새가 돌아와 사과를 코끼리 머리에 콩 → 통통 튀어 나감 */
  bonk(ctx, live, cls) {
    const T = ctx.tb,
      Sc = T.scene(),
      A = KP.audio,
      U = KP.u;
    const box = ctx.stage.getBoundingClientRect(),
      h = T.at(0.5, 0.12);
    const s = Math.round(h.h * 0.42);
    const mk = (em, z) => {
      const e = U.el("div", "adBonk", KP.E(em, cls));
      Object.assign(e.style, { left: Math.round(h.x - box.left - ctx.stage.clientLeft - s / 2) + "px", top: Math.round(h.y - box.top - ctx.stage.clientTop - s / 2) + "px", width: s + "px", height: s + "px", zIndex: z });
      ctx.tb.el.parentNode.appendChild(e);
      ctx.after(2300, () => e.remove());
      return e;
    };
    U.$$(".adBonk", ctx.stage).forEach((e) => e.remove());
    const R = box.right - h.x + s * 2,
      L = h.x - box.left + s * 2;
    const p = (x, y, r = 0) => ({ transform: "translate(" + Math.round(x) + "px," + Math.round(y) + "px) rotate(" + r + "deg)" });
    const bird = mk("🐦", 2),
      ap = mk("🍎", 1);
    A.sfx("whoosh");
    T.mv(bird, [p(R, -s * 0.2), p(s * 0.1, -s * 0.55), p(-L, -s)], { ms: 1500 });
    T.mv(ap, [p(R, s * 0.3), p(s * 0.1, -s * 0.1)], { ms: 750 });
    Sc.at(760, () => {
      if (!live()) return;
      T.pose("wow");
      T.hop();
      A.sfx("pop");
      T.mv(ap, [p(0, -s * 0.1), p(s * 0.7, -s * 0.8, 90), p(s * 1.7, h.h * 0.75, 200), p(s * 2.4, h.h * 0.45, 280), { ...p(s * 3.3, h.h * 0.8, 380), opacity: 0 }], { ms: 800 });
    });
    Sc.at(1500, () => live() && (T.pose("yum"), T.hop()));
    return Sc.wait(2300, 760);
  },
  /** 관형사: 한/두/세/네 … 열 */
  cnt(n) {
    return ["", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉", "열"][n] || String(n);
  },
});

;

/* ==== js/games/smart/animals.js ==== */
/* 동물 소리 — 농장·정글·바다·하늘에 사는 친구를 누르면 제 소리의 박자에 맞춰 움직이며 이름과 울음소리를 들려줘요.
   (자유 탐색, 퀴즈 아님 — 단계 없음, '듣고 고르기' 퀴즈는 소리 듣고 찾기(listen)가 맡음)
   위쪽 버튼으로 사는 곳별로 나눠 보기('모두'는 네 곳을 위아래로 이어 붙인 긴 마을). 목표: 탭마다 '만난 수/전체' 표시,
   한 곳의 친구들을 모두 만나면(어느 탭에서 만났든) 큰 축하, 모두 만나면 마지막 큰 축하.
   점토 장면(2026-12-25): 사는 곳마다 배경 한 장(바다는 assets/animals/sea.webp) 위에 서 있는 친구들. 움직임은 소리 길이에서 나옴(BEAT·LONG).
   점토 그림이 없는 친구는 이 놀이에서 잠시 쉼(seen) — assets/clay 에 그림이 들어오면 저절로 나옴.
   동물 목록·합성 울음소리·점토 그림은 KP.smartAnimals 로 공개 → 소리 듣고 찾기(listen)에서도 사용 */
"use strict";
(function (KP) {
  const A = () => KP.audio;
  const T = (f, o) => A().tone(f, o);
  const N = (o) => A().noise(o);
  /* 합성 울음소리 (부드러운 sine/triangle + 걸러낸 잡음) */
  const CRY = {
    bark: () => [0, 0.24].forEach((w) => { T(560, { to: 300, dur: 0.13, type: "triangle", vol: 0.3, when: w }); N({ bp: 900, q: 2, dur: 0.08, vol: 0.18, when: w }); }),
    meow: () => { T(560, { to: 880, dur: 0.2, type: "triangle", vol: 0.2 }); T(880, { to: 480, dur: 0.38, type: "triangle", vol: 0.2, when: 0.19 }); },
    moo: () => { T(150, { to: 112, dur: 1.0, type: "triangle", vol: 0.4, attack: 0.12 }); T(300, { to: 224, dur: 0.9, vol: 0.08, attack: 0.12 }); },
    oink: () => [0, 0.2].forEach((w) => { N({ bp: 480, q: 4, dur: 0.13, vol: 0.4, when: w }); T(240, { to: 170, dur: 0.12, type: "triangle", vol: 0.16, when: w }); }),
    rooster: () => [[640, 820, 0], [820, 1000, 0.14], [1000, 1180, 0.28], [1180, 760, 0.42]].forEach(([a, b, w], i) => T(a, { to: b, dur: i === 3 ? 0.45 : 0.13, type: "triangle", vol: 0.2, when: w })),
    chick: () => [0, 0.13, 0.42, 0.55].forEach((w) => T(2300, { to: 2900, dur: 0.08, vol: 0.18, when: w })),
    quack: () => [0, 0.22].forEach((w) => { N({ bp: 1300, q: 5, dur: 0.13, vol: 0.32, when: w }); T(420, { to: 360, dur: 0.12, type: "triangle", vol: 0.12, when: w }); }),
    neigh: () => { for (let i = 0; i < 9; i++) T(i % 2 ? 1150 : 980, { to: i % 2 ? 1000 : 1100, dur: 0.07, type: "triangle", vol: 0.14 * (1 - i / 12), when: i * 0.065 }); },
    baa: () => { for (let i = 0; i < 8; i++) T(i % 2 ? 360 : 390, { dur: 0.08, type: "triangle", vol: 0.2, when: i * 0.07 }); },
    roar: () => { N({ lp: 650, dur: 1.0, vol: 0.45, attack: 0.12 }); T(130, { to: 78, dur: 1.0, type: "triangle", vol: 0.3, attack: 0.1 }); },
    trumpet: () => { T(330, { to: 720, dur: 0.45, type: "triangle", vol: 0.28, attack: 0.05 }); T(720, { to: 560, dur: 0.5, type: "triangle", vol: 0.24, when: 0.44 }); },
    monkey: () => [0, 0.11, 0.22, 0.33].forEach((w, i) => T(620 + i * 60, { to: 1050 + i * 60, dur: 0.08, type: "triangle", vol: 0.2, when: w })),
    yawn: () => T(320, { to: 140, dur: 1.0, type: "triangle", vol: 0.3, attack: 0.15 }),
    snap: () => [0, 0.3].forEach((w) => { N({ hp: 1800, dur: 0.05, vol: 0.4, when: w }); T(180, { to: 90, dur: 0.12, vol: 0.3, when: w }); }),
    hiss: () => N({ hp: 4200, dur: 1.0, vol: 0.16, attack: 0.25 }),
    parrot: () => [0, 0.3].forEach((w) => { T(1100, { to: 1600, dur: 0.1, type: "triangle", vol: 0.16, when: w }); T(1600, { to: 1000, dur: 0.12, type: "triangle", vol: 0.16, when: w + 0.1 }); }),
    spout: () => { N({ bp: 500, bpTo: 2600, q: 0.8, dur: 1.1, vol: 0.3, attack: 0.1 }); T(110, { to: 70, dur: 0.9, vol: 0.2, attack: 0.2 }); },
    dolphin: () => { for (let i = 0; i < 6; i++) T(1800 + i * 90, { to: 2700, dur: 0.06, vol: 0.14, when: i * 0.08 }); },
    chomp: () => [0, 0.28].forEach((w) => { A().kick({ vol: 0.35, when: w }); N({ hp: 1500, dur: 0.06, vol: 0.25, when: w }); }),
    bubble: () => { for (let i = 0; i < 5; i++) T(420 + Math.random() * 300, { to: 1500, dur: 0.11, vol: 0.2, when: i * 0.13 }); },
    snip: () => [0, 0.18, 0.5, 0.68].forEach((w) => { N({ hp: 3500, dur: 0.03, vol: 0.3, when: w }); A().note("A5", { inst: "marimba", dur: 0.1, vol: 0.12, when: w }); }),
    slow: () => ["C3", "E3", "C3", "E3"].forEach((n, i) => A().note(n, { inst: "marimba", dur: 0.4, vol: 0.35, when: i * 0.32 })),
    seal: () => [0, 0.3].forEach((w) => T(520, { to: 330, dur: 0.22, type: "triangle", vol: 0.25, when: w })),
    waddle: () => ["E4", "C4", "E4", "C4", "G4"].forEach((n, i) => A().note(n, { inst: "marimba", dur: 0.2, vol: 0.25, when: i * 0.15 })),
    screech: () => { T(2100, { to: 1300, dur: 0.6, type: "triangle", vol: 0.16 }); N({ hp: 3000, dur: 0.5, vol: 0.08 }); },
    hoot: () => [0, 0.45].forEach((w) => T(430, { to: 380, dur: 0.35, vol: 0.32, attack: 0.05, when: w })),
    tweet: () => [0, 0.09, 0.3, 0.39].forEach((w) => T(3000, { to: 3700, dur: 0.06, vol: 0.12, when: w })),
    coo: () => [0, 0.32, 0.64].forEach((w) => { T(290, { to: 350, dur: 0.14, vol: 0.28, when: w }); T(350, { to: 280, dur: 0.16, vol: 0.28, when: w + 0.14 }); }),
    buzz: () => { for (let i = 0; i < 22; i++) T(i % 2 ? 175 : 195, { dur: 0.05, type: "triangle", vol: 0.16, when: i * 0.04 }); },
    flutter: () => { for (let i = 0; i < 7; i++) N({ hp: 2500, dur: 0.05, vol: 0.06, when: i * 0.1 }); A().sfx("sparkle"); },
    squeak: () => [0, 0.15, 0.3].forEach((w) => T(2600, { to: 3100, dur: 0.06, vol: 0.12, when: w })),
    hop: () => [0, 0.3].forEach((w) => T(220, { to: 660, dur: 0.2, type: "triangle", vol: 0.2, when: w })),
    tall: () => ["C5", "E5", "G5", "C6"].forEach((n, i) => A().note(n, { inst: "bell", dur: 0.4, vol: 0.18, when: i * 0.12 })),
  };
  /* [그림, 이름, 사는 곳, 울음(말), 합성 소리, 소리 듣고 찾기에 쓸 수 있나] */
  const LIST = [
    ["🐶", "강아지", "farm", "멍멍!", "bark", 1], ["🐱", "고양이", "farm", "야옹!", "meow", 1], ["🐮", "소", "farm", "음메!", "moo", 1],
    ["🐷", "돼지", "farm", "꿀꿀!", "oink", 1], ["🐔", "닭", "farm", "꼬끼오!", "rooster", 1], ["🐥", "병아리", "farm", "삐약삐약!", "chick", 1],
    ["🦆", "오리", "farm", "꽥꽥!", "quack", 1], ["🐴", "말", "farm", "히히힝!", "neigh", 1], ["🐑", "양", "farm", "메에에!", "baa", 1],
    ["🐰", "토끼", "farm", "깡충깡충!", "hop", 0],
    ["🦁", "사자", "jungle", "어흥!", "roar", 1], ["🐯", "호랑이", "jungle", "어흥!", "roar", 0], ["🐘", "코끼리", "jungle", "뿌우우!", "trumpet", 1],
    ["🐵", "원숭이", "jungle", "우끼끼!", "monkey", 1], ["🦒", "기린", "jungle", "목이 길어요!", "tall", 0], ["🦓", "얼룩말", "jungle", "줄무늬가 있어요!", "neigh", 0],
    ["🦛", "하마", "jungle", "하아암! 입이 커요!", "yawn", 0], ["🐊", "악어", "jungle", "쩍! 쩍!", "snap", 0], ["🐍", "뱀", "jungle", "쉬이익!", "hiss", 1],
    ["🦜", "앵무새", "jungle", "안녕! 안녕!", "parrot", 0],
    ["🐳", "고래", "sea", "푸우! 물을 뿜어요!", "spout", 1], ["🐬", "돌고래", "sea", "끼익끼익!", "dolphin", 1], ["🦈", "상어", "sea", "덥석!", "chomp", 0],
    ["🐙", "문어", "sea", "다리가 여덟 개!", "bubble", 0], ["🦀", "꽃게", "sea", "싹둑싹둑!", "snip", 0], ["🐠", "열대어", "sea", "뻐끔뻐끔!", "bubble", 0],
    ["🐢", "거북이", "sea", "엉금엉금!", "slow", 0], ["🦭", "물범", "sea", "아우! 아우!", "seal", 1], ["🐧", "펭귄", "sea", "뒤뚱뒤뚱!", "waddle", 0],
    ["🦅", "독수리", "sky", "끼이약!", "screech", 0], ["🦉", "부엉이", "sky", "부엉부엉!", "hoot", 1], ["🐦", "참새", "sky", "짹짹!", "tweet", 1],
    ["🕊️", "비둘기", "sky", "구구구!", "coo", 1], ["🐝", "꿀벌", "sky", "윙윙!", "buzz", 1], ["🦋", "나비", "sky", "팔랑팔랑!", "flutter", 0],
    ["🦇", "박쥐", "sky", "찍찍!", "squeak", 0],
  ];
  /* 공용 점토 소품(assets/clay)에 없는 친구 중 다른 놀이에 점토 그림이 있는 것 [파일, 클래스] (비둘기는 아기 새 그림을 회색으로) */
  const ART = { "🦉": ["egg/baby-owl"], "🦜": ["egg/baby-parrot"], "🐍": ["egg/baby-snake"], "🐊": ["egg/baby-crocodile"], "🕊️": ["egg/baby-bird", "saGray"] };
  KP.css("smartAnimals", ".saBust{object-fit:contain;object-position:50% 100%;border-radius:0 0 22% 22%}.saGray{filter:grayscale(1) brightness(1.12)}");
  const on = () => KP.clayAll("🐶"); // 지금 점토 그림을 쓰는 놀이인가
  KP.smartAnimals = {
    LIST,
    /** 이 친구의 점토 그림이 있나 (점토를 안 쓰는 놀이·기기에서는 늘 false) */
    hasClay: (em) => KP.clayAll(em) || (on() && !!ART[em]),
    /** 한 문제의 친구들을 한 화풍으로: 모두 점토면 "", 아니면 "flat" */
    cls: (ems) => (ems.every((e) => KP.smartAnimals.hasClay(e)) ? "" : "flat"),
    pic(em, cls = "") {
      const a = ART[em];
      if (cls === "flat" || !a || !on() || KP.clayAll(em)) return KP.E(em, cls);
      const slug = (KP.EMAP || {})[em] || (KP.EMAP || {})[em.replace(/\uFE0F/g, "")];
      return '<img class="e saBust ' + (a[1] || "") + '" data-clay="' + slug + '" src="assets/' + a[0] + '.webp" alt="" draggable="false">';
    },
    HABITATS: [
      { k: "all", n: "모두", e: "🌍", c: "#ffffff" },
      { k: "farm", n: "농장", e: "🚜", c: "#e6f7d4" },
      { k: "jungle", n: "정글", e: "🌴", c: "#d3f1dc" },
      { k: "sea", n: "바다", e: "🌊", c: "#d6ecff" },
      { k: "sky", n: "하늘", e: "☁️", c: "#eaf3ff" },
    ],
    cry(key) {
      if (!A().ctx()) return;
      try {
        (CRY[key] || CRY.tall)();
      } catch (e) {}
    },
  };
})(window.KP);

KP.game({
  id: "animals",
  icon: "🐶",
  name: "동물 소리",
  cat: "smart",
  score: "⭐",
  art: "clay",
  setup(ctx) {
    const U = KP.u,
      Z = KP.smartAnimals;
    KP.css("animals", `
      .stage.anStage{background:#8cc65a}
      .anTabs{position:relative;z-index:5;display:flex;gap:clamp(6px,1.2vw,12px);justify-content:center;padding:10px 10px 8px;flex:0 0 auto;
        background:url(assets/play-clay/table/clay-tile.webp),linear-gradient(180deg,#e9b877,#d79a55);box-shadow:inset 0 3px 2px rgba(255,240,205,.7),0 4px 0 #a96a30,0 9px 9px rgba(40,30,5,.3)}
      .anTab{position:relative;flex:1 1 0;max-width:130px;min-width:0;min-height:72px;justify-content:center;display:flex;flex-direction:column;align-items:center;gap:2px;font-size:clamp(15px,2.2vw,22px);
        background:linear-gradient(160deg,#fffdf4,#fbe9c8);border-radius:20px;padding:6px clamp(4px,1.6vw,18px);box-shadow:inset 2px 2px 2px #fff,inset -2px -3px 4px rgba(150,95,35,.25),0 4px 0 #b9803f;transition:transform .1s}
      .anTab .e{font-size:clamp(30px,4.4vw,44px)}
      .anTab:active{transform:translateY(3px) scale(.96)}
      .anTab.sel{background:linear-gradient(160deg,#fff3a8,#ffd24d);box-shadow:inset 2px 2px 2px #fffbe0,inset -2px -3px 4px rgba(170,110,0,.3),0 4px 0 #c98a00}
      .anCnt{position:absolute;top:-6px;right:-4px;min-width:26px;padding:1px 6px;border-radius:999px;background:#fff;color:var(--ink2);font-size:clamp(11px,1.4vw,14px);font-style:normal;line-height:1.5;box-shadow:0 2px 0 rgba(47,58,102,.15);pointer-events:none}
      .anCnt.full{background:#2f9e57;color:#fff}
      .anWorld{flex:1;min-height:0;position:relative;overflow-x:hidden;overflow-y:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y}
      /* 사는 곳 한 장면 */
      .anS{position:relative;height:var(--h,100%);display:grid;grid-template-columns:repeat(var(--cols),1fr);grid-auto-rows:1fr;padding:var(--pt,20px) clamp(6px,2vw,26px) 10px;overflow:hidden;background-size:cover}
      .anS-farm{background-image:linear-gradient(rgba(255,252,226,.12),rgba(255,252,226,.12)),url(assets/zoo-bg/bg-D-farm.jpg);background-position:30% 0}
      .anS-jungle{background-image:linear-gradient(rgba(4,74,40,.12),rgba(4,74,40,.3)),url(assets/zoo-bg/bg-E-camp.jpg);background-position:0 0;background-size:cover,max(135%,150vh) auto}
      .anS-jungle::before{content:"";position:absolute;left:-3%;right:-3%;top:-6%;height:clamp(70px,24%,170px);background:url(assets/fruit/branch.webp) 0 0/auto 100% repeat-x}
      .anS-sea{background-image:url(assets/animals/sea.webp);background-position:50% 100%}
      .anS-sky{background-image:url(assets/balloon/bg-sky.webp);background-position:50% 40%}
      /* 친구 하나 */
      .anPal{position:relative;min-width:0;padding:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;background:none;transform:translateY(var(--dy,0));font-size:var(--s,120px);line-height:1;touch-action:pan-y}
      .anB{position:relative;display:block;width:1em;height:1em}
      .anB::before{content:"";position:absolute;left:8%;right:-6%;bottom:-6%;height:22%;background:radial-gradient(closest-side,rgba(20,50,8,.55),rgba(20,50,8,.3) 55%,rgba(20,50,8,0))}
      .anEm{position:absolute;inset:0;display:block;transform-origin:50% 92%;animation:anBr 3.2s ease-in-out calc(var(--i)*-.7s) infinite}
      @keyframes anBr{50%{transform:scale(1.015,1.035)}}
      .anEm>span,.anEm .e{display:block;width:1em;height:1em;transform-origin:50% 92%}
      .anEm img.w{position:absolute;left:0;top:0;visibility:hidden}
      .anPal.go .anEm img.w{visibility:visible}
      .anPal.go .anEm img.w+img{visibility:hidden}
      .anPal.doll .anEm .e{width:1.16em;height:1.16em;margin:-.13em 0 0 -.08em;max-width:none}
      /* 얼굴만 있는 친구는 풀숲 뒤에서 쏙 */
      .anFg{position:absolute;left:-8%;right:-8%;bottom:-13%;height:40%;background:url(assets/fruit/grass.webp) 50% 100%/62% auto no-repeat,url(assets/blocks/g-1.webp) 100% 100%/52% auto no-repeat,url(assets/blocks/g-1.webp) 0 100%/50% auto no-repeat;pointer-events:none}
      .anPal:nth-child(even) .anFg{transform:scaleX(-1)}
      .anPal.face .anEm{top:-7%}
      .anS-sky .anB::before,.anS-sea .anB::before{display:none}
      /* 하늘: 새는 구름에 앉고, 나는 친구는 둥실 */
      .anCl{position:absolute;left:-14%;right:-14%;bottom:-32%;height:66%;background:url(assets/clay/cloud.webp) 50% 50%/86% auto no-repeat;pointer-events:none}
      .anS-sky .anPal:not(.fly) .anEm{top:-14%}
      .anPal.fly .anEm,.anS-sea .anEm{animation:anFloat 3.6s ease-in-out calc(var(--i)*-.9s) infinite}
      @keyframes anFloat{0%,100%{transform:translateY(3%) rotate(-2deg)}50%{transform:translateY(-6%) rotate(2deg)}}
      .anN{position:relative;z-index:2;margin-top:.12em;font-size:clamp(16px,calc(var(--s,120px)*.17),23px);line-height:1.3;padding:0 .6em .08em;border-radius:999px;color:#5b3413;white-space:nowrap;
        background:linear-gradient(160deg,#fffdf4,#ffefcd);box-shadow:inset 1px 1px 1px #fff,0 2px 0 #c98f4e,2px 4px 5px rgba(40,30,5,.35)}
      .anPal.met .anN{background:linear-gradient(160deg,#fff3a8,#ffcf43);box-shadow:inset 1px 1px 1px #fffbe0,0 2px 0 #c98a00,2px 4px 5px rgba(40,30,5,.35)}
      .anSay{position:absolute;left:50%;top:-6px;transform:translateX(-50%);background:var(--coral);color:#fff;white-space:nowrap;font-size:clamp(18px,2.4vw,26px);line-height:1.4;
        padding:3px 14px 5px;border-radius:999px;box-shadow:inset 2px 2px 2px rgba(255,255,255,.4),0 3px 0 rgba(120,30,20,.55);animation:anSay 1.6s forwards;pointer-events:none;z-index:4}
      @keyframes anSay{0%{transform:translate(-50%,10px) scale(.4);opacity:0}15%{transform:translate(-50%,-6px) scale(1.1);opacity:1}80%{opacity:1}100%{transform:translate(-50%,-14px);opacity:0}}
      /* 소리 물결 */
      .anWv{position:absolute;inset:4%;border-radius:50%;border:5px solid rgba(255,255,255,.9);opacity:0;pointer-events:none;animation:anWv .8s ease-out}
      @keyframes anWv{0%{transform:scale(.6);opacity:.95}100%{transform:scale(1.5);opacity:0}}
    `);
    ctx.body.classList.add("anStage");
    ctx.tabs = U.el("div", "anTabs");
    ctx.world = U.el("div", "anWorld");
    ctx.body.append(ctx.tabs, ctx.world);
    ctx.tabBtns = Z.HABITATS.map((h) => {
      const b = U.btn(KP.E(h.e, "flat") + "<span>" + h.n + '</span><i class="anCnt"></i>', "anTab");
      b.dataset.k = h.k;
      ctx.tap(b, () => {
        KP.audio.sfx("select");
        U.replay(b, "pop");
        this.show(ctx, h.k);
        KP.voice.say(h.k === "all" ? "동물 친구들 모두!" : h.n + "에 사는 친구들!");
      });
      ctx.tabs.appendChild(b);
      return b;
    });
    // 온몸 인형이 있는 친구 (소리 낼 때 신난 얼굴로)
    ctx.DOLL = { "🐶": "dog", "🐱": "cat", "🐷": "pig", "🐰": "rabbit", "🦁": "lion" };
    // 풀숲 뒤에서 얼굴만 내미는 친구, 하늘을 나는 친구
    ctx.FACE = new Set(["🐮", "🐴", "🐑", "🐔", "🐯", "🐘", "🐵", "🦒", "🐍", "🐊", "🦜"]);
    ctx.FLY = new Set(["🐝", "🦋"]);
    // 소리 박자: 짧게 끊는 소리는 시작 시각(초)마다 폴짝, 길게 끄는 소리는 그 길이만큼 쭉
    ctx.BEAT = { bark: [0, 0.24], oink: [0, 0.2], rooster: [0, 0.14, 0.28, 0.42], chick: [0, 0.13, 0.42, 0.55], quack: [0, 0.22], monkey: [0, 0.11, 0.22, 0.33], snap: [0, 0.3], parrot: [0, 0.3], chomp: [0, 0.28], snip: [0, 0.18, 0.5, 0.68], seal: [0, 0.3], hoot: [0, 0.45], tweet: [0, 0.09, 0.3, 0.39], coo: [0, 0.32, 0.64], squeak: [0, 0.15, 0.3], hop: [0, 0.3], bubble: [0, 0.13, 0.26, 0.39, 0.52], waddle: [0, 0.15, 0.3, 0.45, 0.6], slow: [0, 0.32, 0.64, 0.96], tall: [0, 0.12, 0.24, 0.36] };
    ctx.LONG = { meow: 0.57, moo: 1.1, neigh: 0.6, baa: 0.56, roar: 1.1, trumpet: 0.95, yawn: 1.1, hiss: 1, spout: 1.1, dolphin: 0.5, screech: 0.6, buzz: 0.9, flutter: 0.7 };
    addEventListener("resize", () => ctx._active && ctx.hab && requestAnimationFrame(() => ctx._active && this.fit(ctx)));
  },
  start(ctx) {
    ctx.met = new Set();
    ctx.done = new Set();
    ctx.allDone = false;
    // 이번에 나올 친구: 점토를 쓰는 기기에서는 점토 그림이 있는 친구만 (한 장면을 한 화풍으로)
    const Z = KP.smartAnimals;
    const clay = Z.LIST.filter((a) => Z.hasClay(a[0]));
    ctx.seen = clay.length > 20 ? clay : Z.LIST;
    ctx.cls = clay.length > 20 ? "" : "flat";
    this.counts(ctx);
    ctx.say("🐾 동물 친구를 눌러 봐요! 무슨 소리가 날까요?");
    this.show(ctx, "all");
  },
  /** 탭마다 만난 수/전체 */
  counts(ctx) {
    ctx.tabBtns.forEach((b) => {
      const k = b.dataset.k;
      const list = ctx.seen.filter((a) => k === "all" || a[2] === k);
      const n = list.filter((a) => ctx.met.has(a[1])).length;
      const c = b.querySelector(".anCnt");
      c.textContent = n + "/" + list.length;
      c.classList.toggle("full", n === list.length);
    });
  },
  /** 다음에 가리킬 것: 이 탭의 안 만난 친구 → 없으면 아직 다 못 만난 탭 */
  nextHint(ctx) {
    const c = ctx.cards.find((x) => !x.classList.contains("met"));
    if (c) return c;
    return ctx.tabBtns.find((b) => b.dataset.k !== "all" && !ctx.done.has(b.dataset.k)) || null;
  },
  /** 친구 크기: 장면 하나가 화면에 들어가게(모두 탭은 다음 장면이 살짝 보이게), 너무 작아지면 장면을 길게 */
  fit(ctx, only) {
    const U = KP.u;
    const W = ctx.world.clientWidth,
      H = ctx.world.clientHeight * (ctx.hab === "all" ? 0.93 : 1);
    if (!W || !H) return false;
    ctx.fitW = W;
    (only || ctx.world.querySelectorAll(".anS")).forEach((s) => {
      const n = s.querySelectorAll(".anPal").length;
      const sky = s.classList.contains("anS-sky"),
        pt = sky || s.classList.contains("anS-sea") ? 22 : U.clamp(H * 0.1, 22, 74); // 땅에 사는 곳은 위에 먼 풍경 자리
      let best = null;
      for (let cols = 2; cols <= n; cols++) {
        const rows = Math.ceil(n / cols);
        const z = Math.min((W - 30) / cols / 1.24, ((H - pt - 10) / rows - 8) / 1.42);
        if (!best || z > best.z) best = { z, cols, rows };
      }
      const min = W < 500 ? 84 : 96;
      if (best.z < min) {
        best.cols = Math.max(2, Math.min(n, Math.floor((W - 30) / (min * 1.24))));
        best.rows = Math.ceil(n / best.cols);
        best.z = min;
      }
      const z = Math.min(best.z, 190);
      s.style.setProperty("--cols", best.cols);
      s.style.setProperty("--s", Math.floor(z) + "px");
      s.style.setProperty("--pt", Math.round(pt) + "px");
      s.style.setProperty("--h", Math.round(Math.max(H, best.rows * (z * 1.42 + 8) + pt + 10)) + "px");
      // 줄이 반듯하지 않게 살짝 앞뒤로 (남는 높이 안에서만)
      const spare = Math.max(0, (Math.max(H, 0) - pt - 10) / best.rows - z * 1.42 - 4);
      const j = Math.min(spare, z * 0.22);
      s.querySelectorAll(".anPal").forEach((p, i) => p.style.setProperty("--dy", -Math.round(sky ? [0.25, 0.85, 0.05, 0.95, 0.4][i % 5] * Math.min(spare, z * 1.3) : ((i % best.cols) % 2 ? 1 : 0) * j) + "px"));
    });
  },
  show(ctx, k) {
    const U = KP.u,
      Z = KP.smartAnimals;
    ctx.hab = k;
    ctx.tabBtns.forEach((b) => b.classList.toggle("sel", b.dataset.k === k));
    ctx.world.innerHTML = "";
    ctx.world.scrollTop = 0;
    ctx.cards = [];
    // '모두'는 첫 장면만 바로, 나머지는 조금씩 나눠 만듦 (한꺼번에 만들면 여는 순간 멈칫)
    const tok = (ctx.showN = (ctx.showN || 0) + 1);
    const build = (h, later) => {
      if (tok !== ctx.showN) return;
      const sc = U.el("div", "anS anS-" + h.k);
      ctx.seen
        .filter((a) => a[2] === h.k)
        .forEach((a, i) => {
          const [em, name] = a;
          const doll = !ctx.cls && ctx.DOLL[em];
          const face = !doll && ctx.FACE.has(em);
          const D = "assets/blocks/f-" + doll;
          const img = doll ? '<img class="e w" src="' + D + '-wow.webp" alt="" draggable="false"><img class="e" src="' + D + '.webp" alt="" draggable="false">' : Z.pic(em, ctx.cls);
          const c = U.el("button", "anPal" + (doll ? " doll" : "") + (face ? " face" : "") + (ctx.FLY.has(em) ? " fly" : ""));
          c.innerHTML = '<span class="anB"><span class="anEm"><span>' + img + "</span></span>" + (face ? '<i class="anFg"></i>' : h.k === "sky" && !ctx.FLY.has(em) ? '<i class="anCl"></i>' : "") + '</span><span class="anN">' + name + "</span>";
          c.dataset.n = name;
          c.style.setProperty("--i", i);
          if (ctx.met.has(name)) c.classList.add("met");
          ctx.tap(c, () => this.play(ctx, c, a));
          sc.appendChild(c);
          ctx.cards.push(c);
        });
      // 크기를 먼저 정하고 붙임 — 붙인 뒤에 재면 장면 전체를 두 번 배치해 여는 순간이 멈칫함
      const ok = this.fit(ctx, [sc]);
      ctx.world.appendChild(sc);
      // 뒤에 붙는 장면: 길어져 스크롤 막대가 생기며 너비가 바뀐 기기(PC)는 모두 다시 맞춤
      if (ok === false || (later && ctx.world.clientWidth !== ctx.fitW)) this.fit(ctx);
    };
    Z.HABITATS.filter((h) => h.k !== "all" && (k === "all" || h.k === k)).forEach((h, i) => (i ? ctx.after(250 + i * 130, () => build(h, true)) : build(h)));
    ctx.hint(() => this.nextHint(ctx), "동물 친구를 눌러 봐요!");
  },
  /** 소리에 맞춘 몸짓 + 소리 물결 + 말풍선 */
  act(ctx, c, a) {
    const U = KP.u;
    const [, , hab, cry, snd] = a;
    const body = c.querySelector(".anEm>span"),
      B = c.querySelector(".anB");
    c.querySelectorAll(".anSay,.anWv").forEach((x) => x.remove());
    c.appendChild(U.el("span", "anSay", cry.split("!")[0] + "!"));
    const beats = ctx.BEAT[snd],
      len = ctx.LONG[snd] || 0.6;
    const T = (beats ? beats[beats.length - 1] + 0.34 : len + 0.3) * 1000;
    c.classList.add("go");
    if (c._goT) ctx.cancel(c._goT);
    c._goT = ctx.after(Math.max(T, 900), () => c.classList.remove("go"));
    (beats ? beats.slice(0, 3) : [0, len * 0.4]).forEach((t, i) =>
      ctx.after(t * 1000 + i, () => {
        if (!c.isConnected) return;
        const w = U.el("i", "anWv");
        B.appendChild(w);
        ctx.after(820, () => w.remove());
      })
    );
    if (!body || !body.animate) return;
    body.getAnimations && body.getAnimations().forEach((x) => x.cancel());
    const fr = [];
    const add = (t, tr) => fr.push({ transform: tr, offset: Math.min(1, (t * 1000) / T) });
    const swim = hab === "sea" || hab === "sky";
    if (beats) {
      // 박자마다: 찌그러짐 → 폴짝(좌우로 번갈아)
      add(0, "none");
      beats.forEach((t, i) => {
        const gap = (beats[i + 1] || t + 0.34) - t,
          d = i % 2 ? 1 : -1,
          up = Math.min(0.24, gap * 0.8);
        add(t + 0.03, "scale(1.12,.86)");
        add(t + 0.03 + (gap - 0.03) * 0.45, "translate(" + d * (swim ? 10 : 4) + "%,-" + (up * 100).toFixed(0) + "%) rotate(" + d * 7 + "deg) scale(.95,1.1)");
      });
      add(T / 1000, "none");
    } else {
      // 길게: 몸을 움츠렸다가 소리가 나는 동안 앞으로 쭉 내밀고 부르르
      add(0, "none");
      add(0.07, "scale(1.08,.88)");
      const n = Math.max(4, Math.round(len / 0.09));
      for (let i = 0; i < n; i++) add(0.16 + ((len - 0.16) * i) / n, "translateY(-" + (swim ? 12 : 3) + "%) rotate(" + (i % 2 ? 3 : -3) + "deg) scale(" + (i % 2 ? "1.16,1.2" : "1.2,1.16") + ")");
      add(len + 0.1, "scale(1.05,.94)");
      add(T / 1000, "none");
    }
    body.animate(fr, { duration: T, easing: "linear" });
  },
  async play(ctx, c, a) {
    const U = KP.u,
      Z = KP.smartAnimals;
    const [, name, hab, cry, snd] = a;
    this.act(ctx, c, a);
    Z.cry(snd);
    let talk = null; // 마지막 친구의 이름·울음이 축하 말에 잘리지 않게
    ctx.after(450, () => (talk = KP.voice.say(name + "! " + cry)));
    if (!ctx.met.has(name)) {
      ctx.met.add(name);
      c.classList.add("met");
      ctx.score.add();
      this.counts(ctx);
    }
    ctx.hint(() => this.nextHint(ctx), "다른 친구도 눌러 봐요!");
    // 다 만난 곳(이번 누름 전에 이미 다 만남)에서는 작은 보너스: 같은 곳 친구 하나가 따라 울어요(합창)
    if (ctx.done.has(hab) && ctx.cards && ctx.cards.length > 1) {
      const bc = U.pick(ctx.cards.filter((x) => x !== c));
      const ba = ctx.seen.find((x) => bc.dataset.n === x[1]);
      if (ba) {
        if (ctx.choirT) ctx.cancel(ctx.choirT);
        ctx.choirT = ctx.after(700, () => {
          if (!bc.isConnected) return;
          this.act(ctx, bc, ba);
          Z.cry(ba[4]);
        });
      }
    }
    // 한 곳의 친구를 모두 만나면 큰 축하 ('모두' 탭에서 만나도 그 동물이 사는 곳으로 셈), 모두 만나면 마지막 큰 축하
    const habDone = !ctx.done.has(hab) && ctx.seen.filter((x) => x[2] === hab).every((x) => ctx.met.has(x[1]));
    if (habDone) ctx.done.add(hab);
    const allDone = !ctx.allDone && ctx.seen.every((x) => ctx.met.has(x[1]));
    if (allDone) ctx.allDone = true;
    if (habDone || allDone) {
      const h = Z.HABITATS.find((x) => x.k === hab);
      // 다 모였다! 그곳 친구들이 물결처럼 차례로 폴짝
      const pals = [...c.parentNode.querySelectorAll(".anPal")];
      pals.forEach((p, i) =>
        ctx.after(1250 + i * 70, () => {
          const b = p.querySelector(".anEm>span");
          p.classList.add("go");
          ctx.after(700, () => p.classList.remove("go"));
          if (b && b.animate) b.animate([{ transform: "none" }, { transform: "scale(1.12,.84)" }, { transform: "translateY(-26%) rotate(" + (i % 2 ? 8 : -8) + "deg)" }, { transform: "scale(1.06,.92)" }, { transform: "none" }], { duration: 520 });
        })
      );
      await ctx.wait(2200);
      await Promise.race([talk, ctx.wait(2500)]);
      if (!ctx._active) return;
      ctx.noStar(); // 누르기만 하면 되는 자유 탐색 → 열쇠 별 없음
      await ctx.win({ big: true, msg: allDone ? "{부름} 동물 친구들 다 만났어요!" : h.n + " 친구들 다 만났어요!" });
    }
  },
});

;

/* ==== js/games/smart/awrite.js ==== */
/* ABC 쓰기 공책 — 영어 4줄 칸에 대문자·소문자·단어 따라 쓰기
   획순: 초등 영어 인쇄체(블록체)에서 흔히 가르치는 순서 — 위에서 아래, 왼쪽에서 오른쪽,
         동그라미 글자(c·o·a·d·g·q)는 오른쪽 위에서 시작해 시계 반대 방향.
   칸 높이: 윗줄 14 · 가운데 점선 47 · 밑줄 82 · 아랫줄 96 (100칸 기준) */
"use strict";
(function () {
  const arc = (cx, cy, rx, ry, a0, a1) => {
    const n = Math.max(4, Math.ceil(Math.abs(a1 - a0) / 8));
    const out = [];
    for (let i = 0; i <= n; i++) {
      const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
      out.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]);
    }
    return out;
  };
  /** 여러 조각을 한 획으로 잇기 (겹치는 이음점 제거) */
  const P = (...segs) => {
    const out = [];
    segs.forEach((s) =>
      s.forEach((p) => {
        const l = out[out.length - 1];
        if (!l || Math.hypot(l[0] - p[0], l[1] - p[1]) > 0.6) out.push(p);
      })
    );
    return out;
  };
  const ST = {
    // ---------- 대문자 ----------
    A: [[[50, 14], [24, 82]], [[50, 14], [76, 82]], [[35, 58], [65, 58]]],
    B: [[[28, 14], [28, 82]], P([[28, 14], [52, 14]], arc(52, 30.5, 16, 16.5, -90, 90), [[52, 47], [28, 47]]), P([[28, 47], [55, 47]], arc(55, 64.5, 18, 17.5, -90, 90), [[55, 82], [28, 82]])],
    C: [arc(52, 48, 26, 34, -40, -320)],
    D: [[[28, 14], [28, 82]], P([[28, 14], [44, 14]], arc(44, 48, 30, 34, -90, 90), [[44, 82], [28, 82]])],
    E: [[[28, 14], [28, 82]], [[28, 14], [72, 14]], [[28, 48], [66, 48]], [[28, 82], [72, 82]]],
    F: [[[28, 14], [28, 82]], [[28, 14], [72, 14]], [[28, 48], [64, 48]]],
    G: [P(arc(52, 48, 26, 34, -40, -360), [[78, 48], [57, 48]])],
    H: [[[26, 14], [26, 82]], [[74, 14], [74, 82]], [[26, 48], [74, 48]]],
    I: [[[50, 14], [50, 82]], [[36, 14], [64, 14]], [[36, 82], [64, 82]]],
    J: [P([[64, 14], [64, 64]], arc(47, 64, 17, 18, 0, 180)), [[46, 14], [80, 14]]],
    K: [[[28, 14], [28, 82]], [[72, 14], [28, 54]], [[42, 43], [74, 82]]],
    L: [[[30, 14], [30, 82], [72, 82]]],
    M: [[[22, 14], [22, 82]], [[22, 14], [50, 60], [78, 14]], [[78, 14], [78, 82]]],
    N: [[[26, 14], [26, 82]], [[26, 14], [74, 82]], [[74, 14], [74, 82]]],
    O: [arc(50, 48, 28, 34, -90, -450)],
    P: [[[28, 14], [28, 82]], P([[28, 14], [52, 14]], arc(52, 31, 18, 17, -90, 90), [[52, 48], [28, 48]])],
    Q: [arc(50, 48, 28, 34, -90, -450), [[56, 64], [80, 88]]],
    R: [[[28, 14], [28, 82]], P([[28, 14], [52, 14]], arc(52, 31, 18, 17, -90, 90), [[52, 48], [28, 48]]), [[46, 48], [74, 82]]],
    S: [P(arc(50, 31, 21, 17, -15, -270), arc(50, 65, 23, 17, -90, 160))],
    T: [[[22, 14], [78, 14]], [[50, 14], [50, 82]]],
    U: [P([[26, 14], [26, 58]], arc(50, 58, 24, 24, 180, 0), [[74, 58], [74, 14]])],
    V: [[[24, 14], [50, 82], [76, 14]]],
    W: [[[16, 14], [32, 82], [50, 34], [68, 82], [84, 14]]],
    X: [[[26, 14], [74, 82]], [[74, 14], [26, 82]]],
    Y: [[[26, 14], [50, 48]], [[74, 14], [50, 48], [50, 82]]],
    Z: [[[26, 14], [74, 14], [26, 82], [74, 82]]],
    // ---------- 소문자 ----------
    a: [arc(48, 64.5, 17, 17.5, -30, -390), [[65, 47], [65, 82]]],
    b: [[[32, 14], [32, 82]], arc(50, 64.5, 18, 17.5, 180, 540)],
    c: [arc(52, 64.5, 18, 17.5, -40, -320)],
    d: [arc(48, 64.5, 17, 17.5, -30, -390), [[65, 14], [65, 82]]],
    e: [P([[33, 64.5], [69, 64.5]], arc(51, 64.5, 18, 17.5, 0, -320))],
    f: [P(arc(57, 25, 11, 11, -20, -180), [[46, 25], [46, 82]]), [[32, 47], [62, 47]]],
    g: [arc(48, 64.5, 17, 17.5, -30, -390), P([[65, 47], [65, 86]], arc(50, 86, 15, 10, 0, 165))],
    h: [[[30, 14], [30, 82]], P(arc(48, 64, 18, 17, 180, 360), [[66, 64], [66, 82]])],
    i: [[[50, 47], [50, 82]], [[50, 29], [50, 33]]],
    j: [P([[56, 47], [56, 86]], arc(44, 86, 12, 10, 0, 165)), [[56, 29], [56, 33]]],
    k: [[[32, 14], [32, 82]], [[64, 47], [32, 69]], [[44, 62], [66, 82]]],
    l: [[[50, 14], [50, 82]]],
    m: [[[22, 47], [22, 82]], P(arc(34, 62, 12, 15, 180, 360), [[46, 62], [46, 82]]), P(arc(58, 62, 12, 15, 180, 360), [[70, 62], [70, 82]])],
    n: [[[30, 47], [30, 82]], P(arc(48, 63, 18, 16, 180, 360), [[66, 63], [66, 82]])],
    o: [arc(50, 64.5, 18, 17.5, -90, -450)],
    p: [[[32, 47], [32, 96]], arc(50, 64.5, 18, 17.5, 180, 540)],
    q: [arc(48, 64.5, 17, 17.5, -30, -390), [[65, 47], [65, 96]]],
    r: [[[34, 47], [34, 82]], arc(50, 63, 16, 15, 180, 315)],
    s: [P(arc(50, 56, 14, 8.5, -20, -270), arc(50, 73, 15, 8.5, -90, 160))],
    t: [P([[48, 24], [48, 74]], arc(56, 74, 8, 8, 180, 90)), [[34, 47], [62, 47]]],
    u: [P([[30, 47], [30, 64]], arc(48, 64, 18, 18, 180, 0), [[66, 64], [66, 47]]), [[66, 47], [66, 82]]],
    v: [[[28, 47], [50, 82], [72, 47]]],
    w: [[[18, 47], [32, 82], [50, 56], [68, 82], [82, 47]]],
    x: [[[30, 47], [70, 82]], [[70, 47], [30, 82]]],
    y: [[[30, 47], [50, 82]], [[70, 47], [38, 96]]],
    z: [[[30, 47], [70, 47], [30, 82], [70, 82]]],
  };
  KP.GLYPHS = Object.assign(KP.GLYPHS || {}, { abc: ST });

  // [글자, 한국어 이름, 낱말, 그림] — ABC 놀이와 같은 낱말
  const L = [
    ["A", "에이", "Apple", "🍎"], ["B", "비", "Bear", "🐻"], ["C", "씨", "Cat", "🐱"], ["D", "디", "Dog", "🐶"], ["E", "이", "Egg", "🥚"],
    ["F", "에프", "Fish", "🐟"], ["G", "지", "Grapes", "🍇"], ["H", "에이치", "Hat", "🎩"], ["I", "아이", "Ice cream", "🍦"], ["J", "제이", "Juice", "🧃"],
    ["K", "케이", "Kite", "🪁"], ["L", "엘", "Lion", "🦁"], ["M", "엠", "Moon", "🌙"], ["N", "엔", "Nose", "👃"], ["O", "오", "Orange", "🍊"],
    ["P", "피", "Pig", "🐷"], ["Q", "큐", "Queen", "👸"], ["R", "알", "Rabbit", "🐰"], ["S", "에스", "Sun", "☀️"], ["T", "티", "Tiger", "🐯"],
    ["U", "유", "Umbrella", "☂️"], ["V", "브이", "Violin", "🎻"], ["W", "더블유", "Whale", "🐳"], ["X", "엑스", "X-ray", "🩻"], ["Y", "와이", "Yo-yo", "🪀"],
    ["Z", "제트", "Zebra", "🦓"],
  ];
  // 3~4글자 쉬운 낱말 [낱말, 한국어로 읽기, 그림]
  const WORDS = [
    ["cat", "캣", "🐱"], ["dog", "독", "🐶"], ["sun", "썬", "☀️"], ["pig", "피그", "🐷"], ["bus", "버스", "🚌"], ["hat", "햇", "🎩"],
    ["egg", "에그", "🥚"], ["fox", "폭스", "🦊"], ["bee", "비", "🐝"], ["ant", "앤트", "🐜"], ["owl", "아울", "🦉"], ["cow", "카우", "🐮"],
    ["car", "카", "🚗"], ["box", "박스", "📦"], ["fish", "피시", "🐟"], ["frog", "프로그", "🐸"], ["duck", "덕", "🦆"], ["star", "스타", "⭐"],
  ];
  const COLORS = ["#ff5b6e", "#ff8a3d", "#e6a700", "#3fbf6a", "#14b8a6", "#2f95f5", "#5b7cfa", "#8a63ee", "#d94fc2"];
  function book() {
    // 완성 때 영어 낱말 음성: 소문자 문장("ant!")이 없으면 대문자 문장("Ant!")으로 — 소리는 같고 자연 음성이 있음
    const nat = (t) => !!(KP.voice._natUrls && KP.voice._natUrls(t));
    const enW = (w) => (nat(w + "!") ? w : nat(w[0].toUpperCase() + w.slice(1) + "!") ? w[0].toUpperCase() + w.slice(1) : w);
    return [
      { id: "up", name: "대문자", items: L.map((l, i) => ({ id: "U" + l[0], kind: "jamo", label: l[0], ch: l[0], say: "대문자 " + l[1], en: l[0], color: COLORS[i % 9], strokes: ST[l[0]], word: [l[2], l[3]] })) },
      // 소문자는 접어 둠 — 대문자를 다 쓰면(다음 차례가 되면) 저절로 펼쳐짐, [펼쳐 보기]로 먼저 볼 수도 있음
      { id: "low", name: "소문자", fold: true, items: L.map((l, i) => ({ id: "L" + l[0], kind: "jamo", label: l[0].toLowerCase(), ch: l[0].toLowerCase(), say: "소문자 " + l[1], en: l[0], color: COLORS[i % 9], strokes: ST[l[0].toLowerCase()], word: [l[2].toLowerCase(), l[3]] })) },
      { id: "word", name: "낱말", items: WORDS.map((w, i) => ({ id: "W" + w[0], kind: "word", label: w[0], ch: w[0], say: w[1], en: enW(w[0]), color: COLORS[i % 9], word: [w[0], w[2]], parts: [...w[0]] })) },
    ];
  }
  /** 글자·단어를 다 쓰면: 그 글자의 그림·낱말 카드 + [단어 만들기] (ABC 놀이로) */
  function bridge(it) {
    if (it.kind !== "jamo" && it.kind !== "word") return null;
    const w = it.kind === "word" ? it.word[0] : L.find((l) => l[0] === it.en)[2]; // 대문자·소문자 모두 "Apple"
    const sayW = it.kind === "word" ? it.en : w; // 단어는 book() 에서 고른 음성 글자(enW), 글자는 "Apple"(대문자 낱말 음성)
    const first = it.kind === "word" ? "" : it.ch; // 글자 칸: 낱말 첫 글자를 색으로
    const label = first ? "<b>" + (it.ch === it.ch.toLowerCase() ? w[0].toLowerCase() : w[0]) + "</b>" + (it.ch === it.ch.toLowerCase() ? w.slice(1).toLowerCase() : w.slice(1)) : w;
    return {
      pic: it.word[1],
      label,
      btn: KP.E("🧩") + " 낱말 만들기",
      say: first ? () => KP.voice.en(sayW + "!", { queue: true }) : null, // 단어 칸은 완성 때 이미 그 단어를 말함
      tapSay: () => (first ? (KP.voice.en(it.en + "!"), KP.voice.en(sayW + "!", { queue: true })) : KP.voice.en(sayW + "!")),
      go: () => {
        // ABC 놀이의 [단어 만들기]로. abc.js 가 KP.abcWant 를 읽으면 그쪽에서 처리, 아니면 열린 뒤 모드만 바꿈
        KP.abcWant = { mode: "spell", letter: it.en ? String(it.en)[0].toUpperCase() : null, at: Date.now() };
        KP.open("abc");
        const c = KP.current && KP.current();
        const g = KP.GAMES && KP.GAMES.abc;
        if (KP.abcWant && c && c.id === "abc" && g && typeof g.mode === "function") {
          KP.abcWant = null;
          try {
            g.mode(c, "spell");
          } catch (e) {
            console.error(e);
          }
        }
      },
    };
  }
  KP.notebook({
    id: "awrite",
    bridge,
    icon: "🖊️",
    name: "ABC 쓰기 공책",
    cat: "study",
    key: "aw:stars",
    paper: "abc",
    book,
    partStrokes: (ch) => ST[ch],
    partSmall: false,
    wordOnce: true, // 단어는 한 줄만(글자 수만큼) — 4글자 단어가 8칸이 되면 이 나이엔 너무 김
    firstHint: "대문자 A부터 써 볼까요?",
    // 점토 책상(바깥 꾸밈만 — 공책 칸·획은 그대로): 구석에서 지켜보는 친구가 칸을 다 쓰면 폴짝, 한 줄을 다 쓰면 만세
    setup: (ctx) => (ctx.desk = KP.clayDesk(ctx, { who: "cat" })),
    onCell: (ctx) => ctx.desk.clap(),
    onDone: (ctx) => void (ctx.desk.cheer(), ctx.desk.yayIn(ctx.stamp)),
  });
  // 정답 직후 나갔다 오면 구석 친구가 만세 그림으로 남던 것 → 열 때마다 처음 자세 (공책 엔진의 start 는 그대로 부름)
  {
    const G = KP.GAMES.awrite,
      start0 = G.start;
    G.start = function (ctx) {
      if (ctx.desk) ctx.desk.crowd.reset();
      return start0.apply(this, arguments);
    };
  }
})();

;

/* ==== js/games/smart/candy.js ==== */
/* 사탕 가게 — 말한 색 사탕을 끌어서 유리병에 담아요. 병에 사탕이 차곡차곡 차올라요.
   1단계: 2가지 색 중 말한 색 사탕 모두(2~4개, 앞 판과 다른 수) / 2단계: 3~4가지 색 중 말한 색 모두(3~4개)
   3단계: "빨간 사탕 3개!" — 개수까지 맞춰 담기(말한 색이 더 많이 섞여 있음)
   2단계부터: 말한 색이 빨강·주황·분홍 중 하나면 나머지 둘은 같이 안 나옴(3~4세에 헷갈리는 색)
   손님이 진열대 뒤에서 사탕을 주문(말풍선 = 색, 3단계는 개수도) → 다 담으면 병이 손님 앞으로 폴짝.
   첫 판과 3판마다: 뚜껑이 뽕 열리며 사탕이 손님 입으로 쏙(콕 누르면 건너뜀)
   그림 assets/candy: jar(뒤) → 사탕 → jar-front(앞) 순서로 겹침. 사탕 c-<색>.webp 는 아래 COL 의 색값 그대로 물들인 것
   (색을 바꾸면 tools/out/newgames4/b2-crocandy/bake.py 의 COL 도 바꿔 다시 굽기). 손님은 assets/pizza·icecream 것 */
"use strict";
KP.game({
  id: "candy",
  icon: "🍭",
  name: "사탕 가게",
  cat: "smart",
  levels: 3,
  score: "⭐",
  setup(ctx) {
    const U = KP.u;
    const D = "assets/candy/";
    KP.css("candy", `
      .cdStage{flex:1;min-height:0;position:relative;overflow:hidden;border-radius:inherit;background:#e2a564}
      .cdStage img{-webkit-user-drag:none;pointer-events:none}
      .cdWall,.cdTable{position:absolute;left:0;right:0;background-image:url(${D}bg.webp);background-repeat:no-repeat;pointer-events:none}
      .cdWall{top:0;height:var(--hz)}
      .cdTable{top:var(--hz);bottom:0;z-index:2}
      /* 손님: 앞발을 진열대에 올림 */
      .cdGuest{--g1:calc(var(--gh) * var(--gk));position:absolute;left:var(--gx);top:calc(var(--hz) - var(--g1) * .87);width:calc(var(--g1) * var(--ga));height:var(--g1);margin-left:calc(var(--g1) * var(--ga) / -2);z-index:3;pointer-events:none}
      .cdGuest.in{animation:cdUp .4s cubic-bezier(.2,1.4,.4,1)}
      @keyframes cdUp{from{transform:translateY(40%);opacity:0}}
      .cdGuest.hop{animation:cdHop .42s cubic-bezier(.3,.6,.4,1)}
      @keyframes cdHop{0%{transform:scale(1.06,.93)}40%{transform:translateY(-9%) scale(.97,1.04)}75%{transform:scale(1.04,.96)}}
      .cdGuest.no{animation:cdNo .42s ease-in-out}
      @keyframes cdNo{20%,60%{transform:translateX(-5%) rotate(-3deg)}40%,80%{transform:translateX(5%) rotate(3deg)}}
      .cdGb{position:absolute;inset:0;transform-origin:50% 100%;animation:cdBr 3.4s ease-in-out infinite}
      @keyframes cdBr{50%{transform:scale(1.006,1.02)}}
      .cdGb img{position:absolute;inset:0;width:100%;height:100%;visibility:hidden}
      .cdGb img.on{visibility:visible}
      /* 앞발을 진열대에 올리지 않은 표정은 진열대 뒤에서 잘라 보임 */
      .cdGuest[data-p="wow"] img,.cdGuest[data-p="yum"] img{clip-path:inset(0 0 13% 0)}
      .cdGuest[data-p="chew"] .cdGb{animation:cdChew .24s ease-in-out infinite alternate}
      @keyframes cdChew{to{transform:scale(1.03,.965)}}
      .cdGb i{position:absolute;border-radius:50%;opacity:0;border-bottom:3px solid rgba(60,30,15,.75);animation:cdLid 4.4s step-end infinite}
      .cdGuest:not([data-p="wait"]) i{display:none}
      @keyframes cdLid{0%{opacity:0}93%{opacity:1}96.5%{opacity:0}}
      /* 주문 말풍선: 담을 사탕 색(3단계는 개수도) → 글 못 읽어도 알 수 있게 */
      .cdOrder{position:absolute;left:var(--bx);top:var(--byy);z-index:3;display:flex;align-items:center;gap:.3em;padding:.32em .5em .4em;border-radius:.75em;background:#fffaf0;box-shadow:0 5px 0 #e3cfb0,3px 9px 12px rgba(90,50,30,.28);
        font-size:var(--os);line-height:1;color:var(--ink);white-space:nowrap;pointer-events:none}
      .cdOrder::before{content:"";position:absolute;left:-.3em;bottom:.42em;width:.62em;height:.62em;background:#fffaf0;border-radius:.14em;transform:rotate(45deg)}
      .cdOrder img{width:2em;height:auto;display:block;position:relative}
      .cdOrder.in{animation:cdPop .36s .15s cubic-bezier(.2,1.6,.4,1) backwards}
      .cdOrder.out{opacity:0;transform:scale(.6);transition:.18s}
      @keyframes cdPop{from{transform:scale(.3);opacity:0}}
      /* 유리병 */
      .cdJarBox{position:absolute;left:var(--jx);top:var(--jy);width:var(--jw);height:calc(var(--jw) * .914);z-index:4}
      .cdJarBox::before{content:"";position:absolute;left:4%;width:104%;bottom:-5%;height:16%;border-radius:50%;background:radial-gradient(closest-side,rgba(80,40,15,.5) 40%,rgba(80,40,15,0))}
      .cdJar{position:absolute;inset:0;transform-origin:50% 100%}
      .cdJar>img{position:absolute;inset:0;width:100%;height:100%}
      .cdJar .fr{z-index:3;opacity:.72}
      .cdJar::before{content:"";position:absolute;inset:-7%;border-radius:36%;background:radial-gradient(closest-side,rgba(255,226,110,.95) 62%,rgba(255,226,110,0));opacity:0;transition:opacity .12s}
      .cdJar.dropHover{outline:none;background:none;box-shadow:none}
      .cdJar.dropHover::before{opacity:1}
      .cdJar.sq{animation:cdSq .34s}
      @keyframes cdSq{0%{transform:scale(1.05,.93)}45%{transform:scale(.98,1.03)}75%{transform:scale(1.015,.99)}}
      .cdLid{position:absolute;left:7.5%;width:85%;top:-50.5%;z-index:5;transition:transform .32s cubic-bezier(.3,1.3,.5,1);pointer-events:none}
      .cdLid img{width:100%;height:auto;display:block}
      .cdLid.open{z-index:-1;transform:var(--lid)}
      .cdLid.pop{transform:translate(-10%,-46%) rotate(-20deg);transition-duration:.14s}
      .cdIn{position:absolute;inset:0;z-index:2}
      .cdIn .cdC{--cs:calc(var(--jw) * .182);position:absolute;margin-left:calc(var(--cs) * -.915);animation:cdIn .4s cubic-bezier(.4,0,.6,1)}
      .cdIn .cdC::before{display:none}
      @keyframes cdIn{0%{transform:translateY(calc(var(--jw) * -.62))}62%{transform:none}74%{transform:scale(1.1,.84)}88%{transform:translateY(-6%) scale(.98,1.03)}}
      .cdCount{position:absolute;right:-6%;top:-4%;min-width:58px;height:58px;border-radius:29px;background:#ef5f6b;border:4px solid #fff7ea;color:#fff;font-size:34px;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 0 #b83f4b,2px 8px 10px rgba(80,40,15,.3);z-index:6}
      .cdCount.bump{animation:bump .35s}
      /* 나무 쟁반: 쟁반 그림의 네 귀퉁이를 살려 늘림 */
      .cdPile{position:absolute;left:var(--px);top:var(--py);width:var(--pw);height:var(--ph);z-index:5;display:grid;grid-template-columns:repeat(var(--pc),auto);justify-content:center;align-content:center;padding:calc(var(--rim) * .52) 0 calc(var(--rim) * .58)}
      .cdPile::before{content:"";position:absolute;inset:0;z-index:-1;border-style:solid;border-width:calc(var(--rim) * .87) calc(var(--rim) * 1.75) calc(var(--rim) * 1.08);border-image:url(${D}tray.webp) 104 210 130 210 fill stretch}
      .cdPile::after{content:"";position:absolute;left:3%;right:0;bottom:-7px;height:var(--rim);z-index:-2;border-radius:50%;background:radial-gradient(closest-side,rgba(80,40,15,.5) 55%,rgba(80,40,15,0))}
      .cdSlot{display:flex;align-items:center;justify-content:center;width:calc(var(--cs) * 2.02);height:calc(var(--cs) * 1.24)}
      .cdC{display:block;position:relative;width:calc(var(--cs) * 1.83);height:var(--cs)}
      .cdC::before{content:"";position:absolute;left:10%;width:92%;bottom:-13%;height:38%;border-radius:50%;background:radial-gradient(closest-side,rgba(80,45,20,.42) 30%,rgba(80,45,20,0))}
      .cdP{position:absolute;inset:0;width:100%;height:100%;transform:rotate(var(--ro,0deg));transition:transform .08s}
      .cdC.dragging .cdP{transform:rotate(0deg) scale(1.06)}
      .cdHit{position:absolute;inset:-11% -4%;min-height:64px;z-index:2}
      .cdIn .cdHit{display:none}
      .cdPile .cdC.dragging{z-index:50}
      .cdPile .cdC.dragging::before{opacity:0}
      .cdFly{position:absolute;left:0;top:0;z-index:7;pointer-events:none}
      @media (prefers-reduced-motion:reduce){.cdGb,.cdGb i{animation:none}}
    `);
    const pic = (n, c = "") => '<img src="' + D + n + '.webp" alt="" draggable="false" class="' + c + '">';
    ctx.st = U.el("div", "cdStage", '<div class="cdWall"></div><div class="cdTable"></div>');
    ctx.jarBox = U.el("div", "cdJarBox");
    ctx.lid = U.el("div", "cdLid", pic("lid"));
    ctx.jar = U.el("div", "cdJar", pic("jar"));
    ctx.jar.dataset.drop = "jar";
    ctx.jarIn = U.el("div", "cdIn");
    ctx.jar.appendChild(ctx.jarIn);
    ctx.jar.insertAdjacentHTML("beforeend", pic("jar-front", "fr"));
    ctx.cnt = U.el("div", "cdCount", "0");
    ctx.jarBox.append(ctx.lid, ctx.jar, ctx.cnt);
    ctx.pile = U.el("div", "cdPile");
    ctx.guest = U.el("div", "cdGuest");
    ctx.order = U.el("div", "cdOrder");
    ctx.st.append(ctx.guest, ctx.order, ctx.jarBox, ctx.pile);
    ctx.body.appendChild(ctx.st);
    ctx.COL = [
      { k: "red", a: "빨간", n: "빨간색", c: "#ff4d5e" },
      { k: "yellow", a: "노란", n: "노란색", c: "#ffc61a" },
      { k: "blue", a: "파란", n: "파란색", c: "#3b82f6" },
      { k: "green", a: "초록", n: "초록색", c: "#2fbf5a" },
      { k: "purple", a: "보라", n: "보라색", c: "#9b5de5" },
      { k: "orange", a: "주황", n: "주황색", c: "#ff8a1f" },
      { k: "pink", a: "분홍", n: "분홍색", c: "#ff7eb9" },
    ];
    ctx.src = (col) => D + "c-" + col.k + ".webp";
    ctx.COL.forEach((c) => new Image().src = ctx.src(c)); // 처음 보는 색이 늦게 뜨지 않게
    ctx.CNT = ["", "한", "두", "세", "네", "다섯", "여섯"];
    // 손님: f 그림, a 가로/세로, mouth 입 자리, lid 눈꺼풀 색, eyes [x, y, 반폭] (모두 그림 비율)
    ctx.GUESTS = [
      { f: "icecream/bear", k: 1, a: 418 / 480, mouth: [0.5, 0.6], lid: "#b3734f", eyes: [[0.316, 0.483, 0.063], [0.689, 0.483, 0.063]] },
      { f: "icecream/dog", k: 0.86, a: 480 / 401, mouth: [0.52, 0.53], lid: "#f0ab5e", eyes: [[0.386, 0.461, 0.06], [0.665, 0.453, 0.06]] },
      { f: "pizza/lion", k: 1, a: 433 / 480, mouth: [0.54, 0.6], lid: "#f0b843", eyes: [[0.37, 0.53, 0.066], [0.7, 0.495, 0.066]] },
      { f: "pizza/elephant", k: 0.86, a: 480 / 372, mouth: [0.55, 0.57], lid: "#84b0c5", eyes: [[0.38, 0.42, 0.06], [0.66, 0.395, 0.06]] },
      { f: "pizza/rabbit", k: 1, a: 480 / 475, mouth: [0.55, 0.59], lid: "#f5d2ae", eyes: [[0.38, 0.5, 0.068], [0.7, 0.475, 0.068]] },
    ];
    /* 손님 바꾸기·표정 */
    const POSES = ["wait", "open", "chew", "wow", "yum"];
    ctx.pose = (p) => {
      ctx.guest.dataset.p = p;
      U.$$("img", ctx.guest).forEach((i) => i.classList.toggle("on", i.dataset.p === p));
    };
    ctx.setGuest = (g) => {
      ctx.gst = g;
      ctx.guest.style.setProperty("--ga", g.a);
      ctx.guest.style.setProperty("--gk", g.k);
      ctx.guest.innerHTML = '<div class="cdGb">' + POSES.map((p) => '<img data-p="' + p + '" src="assets/' + g.f + "-" + p + '.webp" alt="" draggable="false">').join("") +
        g.eyes.map(([x, y, r]) => '<i style="left:' + (x - r) * 100 + "%;top:" + (y - r * g.a * 1.05) * 100 + "%;width:" + r * 200 + "%;height:" + r * 210 * g.a + "%;background:" + g.lid + '"></i>').join("") + "</div>";
      U.$$("img", ctx.guest).forEach((i) => i.decode && i.decode().catch(() => {}));
      ctx.pose("wait");
    };

    /* ---------- 자리 잡기 (n = 쟁반 위 사탕 수) ---------- */
    ctx.layout = () => {
      const W = ctx.st.clientWidth,
        H = ctx.st.clientHeight,
        tall = H > W,
        low = H < 380,
        n = ctx.nCandy || 6;
      const set = (k, v) => ctx.st.style.setProperty(k, typeof v === "number" ? Math.round(v) + "px" : v);
      const hz = H * (tall ? 0.235 : low ? 0.36 : 0.38);
      set("--hz", hz);
      // 벽·탁자는 같은 그림(1024×688, 탁자 모서리 406)을 두 조각으로 — 화면 모양이 달라도 모서리가 늘 --hz 에
      const part = (el, h, top) => {
        const s = Math.max(W / 1024, h / (top ? 402 : 278));
        el.style.backgroundSize = 1024 * s + "px " + 688 * s + "px";
        el.style.backgroundPosition = "50% " + (top ? hz - 406 * s : -406 * s) + "px";
      };
      part(ctx.st.children[0], hz, true);
      part(ctx.st.children[1], H - hz, false);
      const jw = tall ? Math.min(W * 0.5, H * 0.24) : Math.min(W * 0.27, H * (low ? 0.62 : 0.6));
      const jh = jw * 0.914;
      let px, py, pw, ph;
      if (tall) {
        set("--jx", W * 0.95 - jw);
        const jy = hz + H * 0.03;
        set("--jy", jy);
        set("--lid", "translate(-108%,96%) rotate(-7deg) scale(.86)"); // 뚜껑은 병 옆 탁자에
        py = jy + jh + H * 0.02;
        px = 8;
        pw = W - 16;
        ph = H - py - 12;
        set("--gx", W * 0.25);
        set("--bx", Math.max(W * 0.49, W * 0.25 + hz * 0.52));
      } else {
        set("--jx", W * 0.035);
        set("--jy", H * (low ? 0.94 : 0.93) - jh);
        set("--lid", "translate(-3%,-3%) rotate(-17deg)");
        px = W * 0.035 + jw + W * 0.03;
        pw = W * 0.98 - px;
        py = hz + H * 0.06;
        ph = H * 0.96 - py;
        set("--gx", W * 0.43);
        set("--bx", W * 0.43 + hz * 0.62);
      }
      set("--jw", jw);
      set("--gh", hz * (tall ? 0.86 : 0.98));
      set("--os", U.clamp(hz * 0.27, 24, tall ? W * 0.1 : 62));
      set("--byy", hz * (tall ? 0.12 : 0.16));
      set("--px", px);
      set("--py", py);
      set("--pw", pw);
      set("--ph", ph);
      // 사탕이 가장 커지는 줄 수로
      const rim = Math.min(ph * 0.24, pw * 0.13, 62);
      set("--rim", rim);
      let best = 0,
        bc = 3;
      for (const c of [3, 4, 2, 5, 6]) {
        const cs = Math.min((pw - rim * (tall ? 0.9 : 1.5)) / c / 2.02, (ph - rim * 1.1) / Math.ceil(n / c) / 1.24, 92);
        if (cs > best + 2.5) {
          best = cs;
          bc = c;
        }
      }
      ctx.pile.style.setProperty("--pc", bc);
      set("--cs", Math.floor(best));
    };
    addEventListener("resize", () => ctx._active && ctx.layout());
    ctx.st.addEventListener("pointerdown", () => ctx.cdSkip && ctx.cdSkip());
    // 손님을 콕 누르면 폴짝 + 소리 (꾸밈뿐 — 판정과 무관)
    ctx.st.addEventListener("pointerdown", (e) => {
      if (KP.celebrating || (e.target.closest && e.target.closest(".cdC,button"))) return;
      const r = ctx.guest.getBoundingClientRect(),
        now = performance.now();
      if (e.clientX < r.left + r.width * 0.1 || e.clientX > r.right - r.width * 0.1 || e.clientY < r.top || e.clientY > r.bottom || now - (ctx.pokeAt || 0) < 320) return;
      ctx.pokeAt = now;
      U.replay(ctx.guest, "hop");
      KP.audio.sfx("boing");
    });
    ctx.round = 0;
  },
  start(ctx) {
    ctx.round = 0;
    this.next(ctx);
  },
  next(ctx) {
    const U = KP.u,
      A = KP.audio;
    const lv = ctx.level;
    const self = this;
    const nCol = lv === 1 ? 2 : lv === 2 ? 3 + U.rand(2) : 3 + U.rand(2);
    const base = lv === 1 ? ctx.COL.slice(0, 4) : ctx.COL;
    let target = U.pick(base.filter((c) => c.k !== ctx.lastK));
    ctx.lastK = target.k;
    // 헷갈리는 색 묶음(빨강·주황·분홍): 말한 색이 그중 하나면 나머지 둘은 빼기
    const WARM = ["red", "orange", "pink"];
    const rest = base.filter((c) => c !== target && !(WARM.includes(target.k) && WARM.includes(c.k)));
    const cols = [target, ...U.sample(rest, nCol - 1)];
    let need, nTarget, candies = [];
    if (lv === 1) {
      need = 2 + U.rand(3); // 2~4개 (병 이름표엔 수가 안 보이고 '모두' 담기)
      if (need === ctx.lastNeed) need = need === 4 ? 2 : need + 1;
      ctx.lastNeed = need;
      nTarget = need;
      candies = [...Array(need).fill(cols[0]), ...Array(3).fill(cols[1])];
    } else if (lv === 2) {
      need = nTarget = 3 + U.rand(2);
      candies = Array(need).fill(target);
      const rest = cols.slice(1);
      for (let i = 0; candies.length < 9; i++) candies.push(rest[i % rest.length]);
    } else {
      need = 2 + U.rand(4); // 2~5개
      nTarget = need + 2;
      candies = Array(nTarget).fill(target);
      const rest = cols.slice(1);
      for (let i = 0; candies.length < 12; i++) candies.push(rest[i % rest.length]);
    }
    U.shuffle(candies);
    ctx.nCandy = candies.length;
    ctx.layout();
    ctx.cdSkip = null;
    ctx.jarIn.innerHTML = "";
    ctx.st.querySelectorAll(".cdFly").forEach((x) => x.remove());
    // 폴짝 뛴 병을 제자리로. 움직임을 직접 쥐고 있다가 끔 — getAnimations 만 믿으면, 축하가 길어 메모리 청소가 돈 뒤에는
    // 끝난 움직임을 못 찾아 병이 손님 옆에 작게 남았음(단계가 오른 다음 판에서 확인)
    ctx.jarHop && ctx.jarHop.cancel();
    ctx.jarHop = null;
    ctx.jarBox.getAnimations && ctx.jarBox.getAnimations().forEach((a) => a.cancel());
    // 새 손님 + 주문
    const guest = U.pick(ctx.GUESTS.filter((x) => x !== ctx.gst));
    ctx.setGuest(guest);
    U.replay(ctx.guest, "in");
    ctx.order.innerHTML = '<img src="' + ctx.src(target) + '" alt="">' + (lv === 3 ? "<b>× " + need + "</b>" : "");
    ctx.order.classList.remove("out");
    U.replay(ctx.order, "in");
    ctx.pile.innerHTML = "";
    ctx.lid.classList.remove("pop");
    ctx.lid.classList.add("open");
    ctx.cnt.textContent = "0";
    ctx.cnt.style.display = lv === 3 ? "" : "none";
    const ask = lv < 3 ? target.a + " 사탕을 모두 병에 담아요!" : target.a + " 사탕 " + ctx.CNT[need] + " 개를 병에 담아요!";
    ctx.say("🍬 " + ask);
    let counted = null, // 마지막 세는 말 — 끝난 뒤에 "병이 가득!"
      got = 0,
      busy = false;
    const els = candies.map((col, i) => {
      const slot = U.el("div", "cdSlot");
      // cdHit: 보이지 않는 넓은 터치 영역(작은 화면에서도 잡기 쉽게)
      const c = U.el("div", "cdC item", '<img class="cdP" src="' + ctx.src(col) + '" alt="" draggable="false"><span class="cdHit"></span>');
      c.style.setProperty("--ro", U.randf(-9, 9).toFixed(0) + "deg");
      c.style.setProperty("--i", i);
      if (col === target) c.dataset.go = "jar";
      slot.appendChild(c);
      ctx.pile.appendChild(slot);
      const d = KP.drag(c, {
        targets: () => (busy ? [] : [ctx.jar]),
        accept: () => col === target,
        pad: 36,
        onPick: () => !busy && ctx.pose("open"),
        onReject: (t) => {
          ctx.pose("wait");
          U.replay(ctx.guest, "no");
          ctx.miss(t, "이건 " + col.a + " 사탕이에요. " + target.a + " 사탕을 찾아요!");
        },
        onDrop: (t) => {
          if (!busy) ctx.pose("wait");
          // 콕 누르기만 했거나 빈 곳에 놓았을 때: 병이 꿀렁 — 어디에 담는지 눈으로 알려 줌(말·판정 없음)
          if (!t) return void (!busy && got < need && U.replay(ctx.jar, "sq"));
          if (busy || got >= need) return d.home(); // 이미 다 담았으면 더 받지 않음
          d.lock();
          c.dataset.done = "1";
          got++;
          // 병 안에 차곡차곡 쌓기 (겹치지 않게 두 개씩 한 줄 → 몇 개인지 한눈에)
          const [x, y] = [[0.315, 0.1], [0.675, 0.1], [0.34, 0.285], [0.7, 0.285], [0.5, 0.47]][got - 1];
          c.classList.remove("item", "draggable");
          c.style.transform = "";
          c.style.left = x * 100 + "%";
          c.style.bottom = (y / 0.914) * 100 + "%";
          c.style.setProperty("--ro", [-5, 4, 5, -4, 3][got - 1] + "deg");
          ctx.jarIn.appendChild(c);
          A.note(A.SCALE[Math.min(got - 1, 11)], { inst: "marimba", dur: 0.3, vol: 0.28 });
          A.sfx("drop");
          ctx.cnt.textContent = got;
          U.replay(ctx.cnt, "bump");
          ctx.after(240, () => U.replay(ctx.jar, "sq"));
          ctx.pose("wow");
          U.replay(ctx.guest, "hop");
          ctx.after(520, () => !busy && ctx.guest.dataset.p === "wow" && ctx.pose("wait"));
          if (lv === 3) counted = KP.voice.say(U.NAT[got] + "!");
          // 1·2단계: "빨간 사탕! 하나!" — 색 이름 조각 + 수 세기 조각(모두 자연 음성). 예전 "빨간 사탕이 쏙!"은 클립이 없어 기기 목소리였음
          else counted = KP.voice.say(target.a + " 사탕! " + U.NAT[got] + "!");
          if (got >= need) {
            busy = true;
            done();
          } else hint();
        },
      });
      return c;
    });
    // 가리키는 사탕 = 정답 → 힌트 본 판은 열쇠 별 없음
    const hint = () => ctx.hint(() => els.find((c) => c.dataset.go && !c.dataset.done), ask, { answer: true });
    hint();
    const done = async () => {
      ctx.hint(null);
      await ctx.wait(420);
      if (!ctx._active) return;
      // 긴 장면(사탕 받아먹기)은 첫 판과 3판마다, 나머지는 짧게. 새로 콕 누르면 건너뜀
      const long = ctx.round % 3 === 0;
      let skip = null;
      const skipped = new Promise((r) => (skip = r));
      ctx.after(350, () => (ctx.cdSkip = skip));
      const step = (ms) => Promise.race([skipped, ctx.wait(ms)]);
      ctx.lid.classList.remove("open");
      A.sfx("snap");
      ctx.after(200, () => U.replay(ctx.jar, "sq"));
      const said = Promise.race([counted, ctx.wait(2500)]).then(() => ctx._active && busy && KP.voice.say(target.a + " 사탕 " + ctx.CNT[need] + " 개! 병이 가득!"));
      ctx.score.add();
      ctx.round++;
      await step(380);
      if (!ctx._active) return;
      // 병이 손님 앞으로 폴짝
      const jb = ctx.jarBox,
        jw = jb.offsetWidth,
        tall = ctx.st.offsetHeight > ctx.st.offsetWidth,
        kk = tall ? 0.78 : 0.62,
        // 손님 옆(얼굴을 가리지 않게): 가로 화면은 왼쪽, 세로 화면은 말풍선이 있던 오른쪽
        gx = ctx.guest.offsetLeft + ctx.guest.offsetWidth * (tall ? 0.98 : 0.06) + (jw * kk * (tall ? 1 : -1)) / 2,
        dx = gx - (jb.offsetLeft + jw / 2),
        dy = ctx.st.children[0].offsetHeight * (tall ? 1.42 : 1.5) - (jb.offsetTop + jw * 0.914 * (0.5 + kk / 2));
      ctx.order.classList.add("out");
      if (jb.animate) ctx.jarHop = jb.animate([{ transform: "none" }, { transform: `translate(${dx * 0.5}px,${dy * 0.5 - jw * 0.35}px) scale(${(1 + kk) / 2})`, easing: "ease-in" }, { transform: `translate(${dx}px,${dy}px) scale(${kk})` }], { duration: 460, easing: "ease-out", fill: "forwards" });
      A.sfx("whoosh");
      await step(480);
      if (!ctx._active) return;
      U.replay(ctx.jar, "sq");
      A.sfx("pop");
      const g = ctx.gst,
        gr = ctx.guest;
      const mouth = () => [gr.offsetLeft + gr.offsetWidth * g.mouth[0], gr.offsetTop + gr.offsetHeight * g.mouth[1]];
      if (long) {
        ctx.pose("open");
        await step(260);
        if (!ctx._active) return;
        // 뚜껑이 뽕! 사탕 하나가 손님 입으로 쏙 (병 속 개수는 그대로 — 센 수와 달라 보이지 않게 하나 더 만들어 날림)
        const top = ctx.jarIn.lastElementChild,
          S = ctx.st.getBoundingClientRect(),
          r = top.getBoundingClientRect(),
          [mx, my] = mouth();
        const f = U.el("img", "cdFly");
        f.src = ctx.src(target);
        f.alt = "";
        f.style.width = r.width + "px";
        const ax = r.left - S.left,
          ay = r.top - S.top,
          bx = mx - r.width / 2,
          by = my - r.height / 2;
        ctx.st.appendChild(f);
        ctx.lid.classList.add("pop");
        A.sfx("boing");
        if (f.animate)
          f.animate([{ transform: `translate(${ax}px,${ay}px)` }, { transform: `translate(${(ax * 0.6 + bx * 0.4)}px,${Math.min(ay, by) - jw * 0.3}px) rotate(200deg)`, easing: "ease-in" }, { transform: `translate(${bx}px,${by}px) rotate(360deg) scale(.45)` }], { duration: 520, easing: "ease-out", fill: "forwards" });
        await step(510);
        f.remove();
        ctx.lid.classList.remove("pop");
        if (!ctx._active) return;
        ctx.pose("chew");
        for (let i = 0; i < 3; i++) A.noise({ dur: 0.05, vol: 0.12, hp: 1400, when: i * 0.24 });
        await step(820);
        if (!ctx._active) return;
      }
      ctx.pose(long ? "yum" : "wow");
      U.replay(gr, "hop");
      KP.pfx.hearts(ctx.st, mouth()[0] + gr.offsetWidth * 0.3, gr.offsetTop + gr.offsetHeight * 0.3, long ? 4 : 3, ctx); // 웃는 얼굴 옆으로
      A.sfx("sparkle");
      await Promise.race([skipped, Promise.all([ctx.wait(long ? 800 : 450), Promise.race([said, ctx.wait(4500)])])]);
      ctx.cdSkip = null;
      if (!ctx._active) return;
      const big = ctx.round % 5 === 0;
      const ok = await ctx.win({ big, msg: big ? "{부름} 사탕 가게 사장님!" : "다 담았어요!", quiet: !big });
      if (ok) self.next(ctx);
    };
  },
});

;

/* ==== js/games/smart/color.js ==== */
/* 색깔 찾기 — 말한 색을 찾아 눌러요. 맞히면 그 색 물감이 화면에 퍼져요.
   1단계: 웃는 색 동그라미 3개(빨강·노랑·파랑·초록 중) / 2단계: 6개(10색 중)
   3단계: "파란 하트" 처럼 색+사물 (같은 사물 다른 색, 같은 색 다른 사물이 섞여 나옴)
   2·3단계 판 넷 중 하나(셋째 판부터)는 '모두 찾기': 6개 중 말한 색 3개를 다 눌러요
   아래 '물감 칸' 7개: 맞힌 색이 한 칸씩 채워지고, 7칸이 다 차면 큰 축하(무지개 완성) 후 다시 빈 칸 — 반복 판의 작은 목표 */
"use strict";
KP.game({
  id: "color",
  icon: "🌈",
  name: "색깔 찾기",
  cat: "smart",
  levels: 3,
  score: "⭐",
  setup(ctx) {
    const U = KP.u;
    KP.css("color", `
      .clrFx{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:0}
      .clrSplash{position:absolute;width:60px;height:60px;margin:-30px 0 0 -30px;border-radius:46% 54% 42% 58% / 55% 45% 55% 45%;background:var(--c);opacity:.5;animation:clrSpread 1.3s cubic-bezier(.2,.8,.3,1) forwards}
      @keyframes clrSpread{0%{transform:scale(.2) rotate(0);opacity:.75}70%{opacity:.4}100%{transform:scale(34) rotate(40deg);opacity:0}}
      .clrDrop{position:absolute;width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;background:var(--c);box-shadow:inset -4px -5px 0 rgba(0,0,0,.12);animation:clrDrop .9s cubic-bezier(.2,.9,.4,1) forwards}
      @keyframes clrDrop{0%{transform:translate(0,0) scale(.4)}60%{opacity:1}100%{transform:translate(var(--dx),var(--dy)) scale(1);opacity:0}}
      .clrGrid{--sz:var(--szl);flex:1;min-height:0;display:grid;grid-template-columns:repeat(var(--cl),auto);justify-content:center;align-content:center;gap:clamp(14px,3vw,34px);padding:calc(var(--hz) + 10px) 14px 16px;position:relative;z-index:1}
      @media (max-aspect-ratio:1/1){.clrGrid{--sz:var(--szp);grid-template-columns:repeat(var(--cp),auto)}}
      /* 점토 탁자 위 흰 접시: 색은 고른 단색 그대로, 접시 두께와 탁자에 닿은 그림자만 (빛은 왼쪽 위) */
      .clrBtn{min-width:0;min-height:0;padding:clamp(8px,1.2vw,14px);border-radius:50%;background:#fff;box-shadow:0 6px 0 #e3d6bd,5px 13px 12px rgba(60,35,15,.3)}
      .clrBtn:active,.clrObj:active{transform:translateY(4px) scale(.93);box-shadow:0 2px 0 #e3d6bd,2px 5px 6px rgba(60,35,15,.3)}
      /* 들어오기: 접시가 놓이고 색 친구가 위에서 통통 떨어짐 (속 그림만 움직여 접시의 눌림·흔들림과 안 겹침) */
      .clrBall,.clrObj .e{pointer-events:none;animation:clrIn .6s backwards cubic-bezier(.3,.7,.4,1);animation-delay:calc(var(--i)*80ms + 60ms)}
      @keyframes clrIn{0%{transform:translateY(-70vh) scale(.82,1.16)}52%{transform:translateY(0) scale(1.15,.8)}70%{transform:translateY(-16%) scale(.96,1.06)}86%{transform:translateY(0) scale(1.05,.95)}}
      /* 닿는 순간: 찰흙처럼 꾹 눌렸다 튐 */
      .clrPk .clrBall,.clrObj.clrPk .e{animation:clrSq .34s}
      @keyframes clrSq{0%{transform:scale(1.2,.72)}45%{transform:translateY(-9%) scale(.92,1.1)}75%{transform:scale(1.05,.95)}}
      /* 틀린 색 친구: 눈을 꼭 감고 '아니야' 입 */
      .clrNo .clrEye{height:4%;top:41%;border-radius:999px}
      .clrNo .clrEye::after{display:none}
      .clrNo .clrMouth{top:60%;height:0;border-radius:0}
      .clrObj.clrNo .e{animation:wig .4s 2}
      /* 맞힌 색 방울이 친구에게 날아감 → 친구가 그 색으로 빛남 */
      .clrGo{position:fixed;z-index:6;width:38px;height:38px;margin:-19px 0 0 -19px;border-radius:50%;background:var(--c);box-shadow:inset -5px -6px 0 rgba(0,0,0,.13),inset 4px 5px 0 rgba(255,255,255,.35);pointer-events:none}
      .clrLit img.on{filter:drop-shadow(0 0 5px var(--c)) drop-shadow(0 0 12px var(--c))}
      .clrBtn.right{background:#d9ffe4;box-shadow:0 6px 0 #9fdcae,5px 13px 12px rgba(60,35,15,.3)}
      .clrBall{position:relative;display:block;width:var(--sz);height:var(--sz);border-radius:50%;background:var(--c);
        box-shadow:inset -10px -14px 0 rgba(0,0,0,.13), inset 10px 12px 0 rgba(255,255,255,.35)}
      .clrBall.light{box-shadow:inset -10px -14px 0 rgba(0,0,0,.08), inset 0 0 0 3px #e6e9f3}
      .clrEye{position:absolute;top:36%;width:13%;height:13%;border-radius:50%;background:#2f3a66}
      .clrEye::after{content:"";position:absolute;left:22%;top:18%;width:34%;height:34%;border-radius:50%;background:#fff}
      .clrEye.l{left:29%}.clrEye.r{right:29%}
      .clrEye{animation:clrBl 3.8s calc(var(--i)*-1.1s) infinite}
      @keyframes clrBl{0%,92%,100%{transform:none}95.5%{transform:scaleY(.1)}}
      .clrMouth{position:absolute;left:39%;width:22%;top:56%;height:11%;border:max(3px,.35vmin) solid #2f3a66;border-top:none;border-radius:0 0 999px 999px}
      .dark .clrEye{background:#fff}.dark .clrEye::after{background:#2f3a66}.dark .clrMouth{border-color:#fff}
      .clrCheek{position:absolute;top:52%;width:12%;height:7%;border-radius:50%;background:rgba(255,120,150,.45)}
      .clrCheek.l{left:17%}.clrCheek.r{right:17%}
      .clrHappy .clrMouth{height:17%;background:#ff7a8a}
      .clrHappy .clrEye{height:5%;top:40%;border-radius:999px 999px 0 0}
      .clrHappy .clrEye::after{display:none}
      .clrHappy{animation:clrHop .55s 2}
      @keyframes clrHop{30%{transform:translateY(-26px) rotate(-8deg) scale(1.08)}60%{transform:translateY(0) scale(1.08,.92)}}
      .clrObj{font-size:var(--sz);border-radius:30px;padding:clamp(10px,1.4vw,16px);background:#e3e9f6;box-shadow:0 6px 0 #b9c3d8,5px 13px 12px rgba(60,35,15,.3)}
      .clrObj.right{background:#d9ffe4;box-shadow:0 6px 0 #9fdcae,5px 13px 12px rgba(60,35,15,.3)}
      .clrStrip{flex:0 0 auto;display:flex;justify-content:center;gap:clamp(5px,1vw,10px);padding:0 10px clamp(8px,1.4vh,14px);position:relative;z-index:1;pointer-events:none}
      /* 물감 칸: 크림색 점토 팔레트에 패인 칸 7개 */
      .clrStrip{align-self:center;margin-bottom:clamp(8px,1.4vh,14px);padding:clamp(5px,.9vh,9px) clamp(10px,1.6vw,18px)!important;border-radius:999px;background:#fff7e3;box-shadow:0 5px 0 #dcc8a2,4px 10px 10px rgba(60,35,15,.26)}
      .clrStrip i{width:clamp(26px,min(4.6vw,5vh),42px);height:clamp(26px,min(4.6vw,5vh),42px);border-radius:50%;background:#efe2c6;box-shadow:inset 2px 3px 0 rgba(90,60,25,.2);transition:background .3s}
      .clrStrip i.on{background:var(--c);box-shadow:inset -3px -4px 0 rgba(0,0,0,.13),0 0 0 3px #fff;animation:popBig .45s cubic-bezier(.2,1.6,.4,1)}
      /* 친구(코끼리)는 탁자 왼쪽 뒤에서 구경 — 보기 줄 위를 가리지 않게 */
      .clrOn .tbFr{left:16%;transition:left .35s,rotate .2s}
      @media (max-aspect-ratio:1/1){.clrOn .tbFr{left:22%}}
      /* 키 작은 가로 폰: 탁자 뒤 벽만큼 높이가 줄어 두 줄이 안 들어감 → 한 줄로 (여섯 개면 조금 작게) */
      @media (max-height:500px) and (min-aspect-ratio:1/1){
        .clrGrid{grid-template-columns:none;grid-auto-flow:column;grid-auto-columns:auto;gap:clamp(8px,1.7vw,16px);padding-bottom:6px}
        .clrGrid:has(>:nth-child(5)){--sz:clamp(64px,min(10.6vw,30vh),110px)}
      }
      .clrStrip.full i{animation:clrHop .55s 2;animation-delay:calc(var(--k)*60ms)}
    `);
    ctx.fx = U.el("div", "clrFx");
    ctx.grid = U.el("div", "clrGrid");
    ctx.strip = U.el("div", "clrStrip");
    ctx.body.append(ctx.fx, ctx.grid, ctx.strip);
    // 점토 탁자(공용): 벽·탁자·구경하는 친구. 색 문제라 보기는 흰 접시 위 단색 그대로
    ctx.tb = KP.clayTable(ctx, { skin: "add", who: "elephant" });
    // 친구를 콕 누르면 폴짝 + 소리 (꾸밈뿐 — 정답·단계와 무관). 친구 그림은 손가락을 받지 않아 무대에서 자리를 재어 봄
    ctx.stage.addEventListener("pointerdown", (e) => {
      if (KP.celebrating || (e.target.closest && e.target.closest("button,.choice,.item"))) return;
      const r = ctx.tb.el.getBoundingClientRect(),
        now = performance.now();
      if (e.clientX < r.left + r.width * 0.1 || e.clientX > r.right - r.width * 0.1 || e.clientY < r.top || e.clientY > r.bottom || now - (ctx.pokeAt || 0) < 320) return;
      ctx.pokeAt = now;
      ctx.tb.hop();
      KP.audio.sfx("boing");
    });
    // 보기에 손이 닿는 순간: 꾹 눌렸다 튀고 제 소리 (고르기·정답과 무관한 꾸밈)
    ctx.grid.addEventListener("pointerdown", (e) => {
      const b = e.target.closest && e.target.closest(".choice");
      if (!b || KP.celebrating) return;
      KP.audio.unlock();
      U.replay(b, "clrPk");
      KP.audio.note(KP.audio.SCALE[2 + ((+b.style.getPropertyValue("--i") || 0) % 6) * 2], { inst: "marimba", dur: 0.14, vol: 0.13 });
    });
    ctx.stage.classList.add("clrOn");
    ctx.stage.querySelector(".tbWall").style.backgroundImage = "url(assets/play-clay/table/wall-more.webp)";
    ctx.dots = Array.from({ length: 7 }, (_, k) => {
      const i = ctx.strip.appendChild(U.el("i"));
      i.style.setProperty("--k", k);
      return i;
    });
    ctx.COLORS = [
      { k: "red", n: "빨간색", a: "빨간", c: "#ff4d4d" },
      { k: "yellow", n: "노란색", a: "노란", c: "#ffd23f" },
      { k: "blue", n: "파란색", a: "파란", c: "#3b82f6" },
      { k: "green", n: "초록색", a: "초록", c: "#34c759" },
      { k: "orange", n: "주황색", a: "주황", c: "#ff9500" },
      { k: "purple", n: "보라색", a: "보라", c: "#a259ff" },
      { k: "pink", n: "분홍색", a: "분홍", c: "#ff7eb9" },
      { k: "brown", n: "갈색", a: "갈색", c: "#a0673f", dark: 1 },
      { k: "black", n: "검은색", a: "까만", c: "#333a4d", dark: 1 },
      { k: "white", n: "하얀색", a: "하얀", c: "#ffffff", light: 1 },
    ];
    ctx.C = Object.fromEntries(ctx.COLORS.map((c) => [c.k, c]));
    // 3단계: [그림, 색, 이름, 종류] (💛 는 지금 그림이 주황으로, 🌷 는 빨강으로 보여 뺌)
    ctx.OBJ = [
      ["❤️", "red", "하트", "heart"], ["🧡", "orange", "하트", "heart"], ["💚", "green", "하트", "heart"],
      ["💙", "blue", "하트", "heart"], ["💜", "purple", "하트", "heart"], ["🩷", "pink", "하트", "heart"], ["🤎", "brown", "하트", "heart"],
      ["🖤", "black", "하트", "heart"], ["🤍", "white", "하트", "heart"],
      ["📕", "red", "책", "book"], ["📗", "green", "책", "book"], ["📘", "blue", "책", "book"], ["📙", "orange", "책", "book"],
      ["🟥", "red", "네모", "sq"], ["🟧", "orange", "네모", "sq"], ["🟨", "yellow", "네모", "sq"], ["🟩", "green", "네모", "sq"],
      ["🟦", "blue", "네모", "sq"], ["🟪", "purple", "네모", "sq"], ["⬛", "black", "네모", "sq"],
      ["🍎", "red", "사과", "apple"], ["🍏", "green", "사과", "apple"],
      ["🍓", "red", "딸기", "x1"], ["🍅", "red", "토마토", "x2"], ["🎈", "red", "풍선", "x3"], ["🍌", "yellow", "바나나", "x4"],
      ["🍋", "yellow", "레몬", "x5"], ["🐥", "yellow", "병아리", "x6"], ["🌻", "yellow", "해바라기", "x7"], ["🍊", "orange", "귤", "x8"],
      ["🥕", "orange", "당근", "x9"], ["🍇", "purple", "포도", "x10"], ["🍆", "purple", "가지", "x11"], ["🐸", "green", "개구리", "x12"],
      ["🥦", "green", "브로콜리", "x13"], ["🐟", "blue", "물고기", "x14"], ["🐷", "pink", "돼지", "x15"], ["🦩", "pink", "홍학", "x16"],
      ["🧸", "brown", "곰 인형", "x18"], ["⛄", "white", "눈사람", "x19"],
    ];
    ctx.round = 0;
  },
  start(ctx) {
    ctx.round = 0;
    // 정답 직후 나갔다 오면 친구가 놀란 그림·색 빛·갸웃으로 남던 것 → 처음 자세로 (되돌리는 타이머는 나갈 때 지워짐)
    ctx.tb.pose("wait");
    ctx.tb.el.classList.remove("clrLit");
    ctx.tb.el.style.rotate = "";
    ctx.fx.innerHTML = "";
    ctx.stage.querySelectorAll(".clrGo").forEach((e) => e.remove());
    this.fill(ctx, 0);
    this.next(ctx);
  },
  /** 물감 칸: 앞에서 n칸까지 채움(색은 칸마다 기억) */
  fill(ctx, n, c) {
    ctx.filled = n;
    ctx.strip.classList.remove("full");
    ctx.dots.forEach((d, i) => {
      if (i >= n) {
        d.classList.remove("on");
        d.style.removeProperty("--c");
      }
    });
    if (n > 0 && c) {
      const d = ctx.dots[n - 1];
      d.style.setProperty("--c", c);
      d.classList.add("on");
    }
  },
  /** 친구가 놀라며 폴짝 (정답·칸이 다 찼을 때) */
  cheer(ctx, big) {
    const T = ctx.tb;
    T.pose(big ? "yum" : "wow");
    T.hop();
    if (big) ctx.after(420, T.hop);
    ctx.cancel(ctx.cheerT);
    ctx.cheerT = ctx.after(big ? 2200 : 1300, () => T.pose("wait"));
  },
  /** 들어오는 소리: 색 친구가 접시에 통통 */
  land(ctx, n) {
    const A = KP.audio;
    for (let i = 0; i < n; i++) ctx.after(i * 80 + 370, () => A.note(A.SCALE[[0, 2, 4, 5, 7, 9][i % 6]], { inst: "marimba", dur: 0.1, vol: 0.08 }));
  },
  /** 틀린 보기: 색 친구는 '아니야' 얼굴, 구경하던 친구는 갸웃 */
  nope(ctx, b) {
    const el = ctx.tb.el;
    b.classList.add("clrNo");
    el.style.rotate = "-9deg";
    ctx.after(380, () => (el.style.rotate = "8deg"));
    ctx.after(760, () => (el.style.rotate = ""));
    ctx.after(950, () => b.classList.remove("clrNo"));
  },
  /** 맞힌 색 방울이 친구에게 날아가 쏙 → 친구가 그 색으로 반짝 (기다리던 시간 안에서) */
  feed(ctx, b, color) {
    const U = KP.u,
      T = ctx.tb;
    const r = b.getBoundingClientRect(),
      d = U.el("div", "clrGo");
    d.style.cssText = "left:" + (r.left + r.width / 2) + "px;top:" + (r.top + r.height / 2) + "px;--c:" + color;
    ctx.stage.appendChild(d);
    T.fly(d, T.at(0.5, 0.5), { ms: 430, arc: 80, scale: 0.6, fade: true });
    ctx.after(430, () => {
      d.remove();
      T.el.style.setProperty("--c", color);
      T.el.classList.add("clrLit");
      T.pose("yum");
      T.hop();
      KP.audio.sfx("pop");
    });
    ctx.cancel(ctx.litT);
    ctx.litT = ctx.after(1300, () => T.el.classList.remove("clrLit"));
  },
  /** 물감 퍼지기 */
  splash(ctx, el, color) {
    const U = KP.u;
    const r = el.getBoundingClientRect(),
      b = ctx.fx.getBoundingClientRect();
    const x = r.left + r.width / 2 - b.left,
      y = r.top + r.height / 2 - b.top;
    const s = U.el("div", "clrSplash");
    s.style.cssText = "left:" + x + "px;top:" + y + "px;--c:" + color;
    ctx.fx.appendChild(s);
    for (let i = 0; i < 10; i++) {
      const d = U.el("div", "clrDrop");
      const a = (i / 10) * Math.PI * 2 + U.randf(-0.2, 0.2),
        dist = U.randf(120, 260);
      d.style.cssText =
        "left:" + x + "px;top:" + y + "px;--c:" + color + ";--dx:" + Math.cos(a) * dist + "px;--dy:" + Math.sin(a) * dist + "px";
      ctx.fx.appendChild(d);
    }
    KP.audio.sfx("water");
    KP.audio.sfx("pop");
    ctx.after(1400, () => (ctx.fx.innerHTML = ""));
  },
  next(ctx) {
    const U = KP.u;
    const lv = ctx.level;
    const self = this;
    if (lv > 1 && ctx.round % 4 === 2) return this.all(ctx);
    let list, target, render, nameOf, ask, colorOf, sayRight;
    if (lv < 3) {
      const pool = lv === 1 ? ctx.COLORS.slice(0, 4) : ctx.COLORS;
      list = U.sample(pool, lv === 1 ? 3 : 6);
      target = U.pick(list);
      if (target === ctx.lastTarget) target = list.find((c) => c !== target);
      ctx.lastTarget = target;
      ctx.grid.style.setProperty("--cl", 3);
      ctx.grid.style.setProperty("--cp", lv === 1 ? 1 : 2);
      ctx.grid.style.setProperty("--szl", lv === 1 ? "clamp(90px,min(17vw,30vh),190px)" : "clamp(80px,min(14vw,19vh),165px)");
      ctx.grid.style.setProperty("--szp", lv === 1 ? "clamp(90px,min(42vw,16.5vh),170px)" : "clamp(80px,min(36vw,16.5vh),150px)");
      render = (c) =>
        '<span class="clrBall' + (c.dark ? " dark" : "") + (c.light ? " light" : "") + '" style="--c:' + c.c + '">' +
        '<i class="clrEye l"></i><i class="clrEye r"></i><i class="clrCheek l"></i><i class="clrCheek r"></i><i class="clrMouth"></i></span>';
      nameOf = (c) => c.n;
      colorOf = (c) => c.c;
      ask = U.josa(target.n, "을/를") + " 찾아요!";
      sayRight = target.n + "! " + ["딩동댕!", "맞았어요!", "참 잘했어요!", "멋져요!", "최고예요!"][ctx.round % 5]; // 칭찬 돌려 쓰기(모두 녹음된 말)
    } else {
      // 색+사물: 종류가 여러 색인 것 중에서 정답
      const kinds = ["heart", "heart", "book", "sq", "apple"];
      const kind = U.pick(kinds);
      const same = ctx.OBJ.filter((o) => o[3] === kind);
      const t = U.pick(same);
      // 빨강·주황 네모처럼 나란히 두면 헷갈리는 색은 같이 안 나옴
      const clash = (a, b) => [a, b].sort().join() === "orange,red" || [a, b].sort().join() === "orange,yellow";
      const others = U.sample(same.filter((o) => o !== t && !clash(o[1], t[1])), kind === "apple" ? 1 : 2);
      const sameColor = U.sample(ctx.OBJ.filter((o) => o[1] === t[1] && o[3] !== kind && !(kind === "apple" && o[2] === "토마토")), 4 - 1 - others.length);
      list = U.shuffle([t, ...others, ...sameColor]);
      target = t;
      ctx.grid.style.setProperty("--cl", list.length);
      ctx.grid.style.setProperty("--cp", 2);
      ctx.grid.style.setProperty("--szl", "clamp(64px,min(13vw,22vh),150px)");
      ctx.grid.style.setProperty("--szp", "clamp(64px,min(26vw,15vh),130px)");
      render = (o) => KP.E(o[0]);
      nameOf = (o) => ctx.C[o[1]].a + " " + o[2];
      colorOf = (o) => ctx.C[o[1]].c;
      ask = U.josa(nameOf(t), "을/를") + " 찾아요!";
      sayRight = nameOf(t) + "! " + ["딩동댕!", "맞았어요!", "참 잘했어요!", "멋져요!", "최고예요!"][ctx.round % 5];
    }
    const nat = (...l) => (KP.voice._natUrls && l.find((t) => KP.voice._natUrls(t))) || l[0]; // 같은 뜻 중 자연 음성(이미 있는 조각)이 있는 문장
    // "갈색을" 처럼 녹음 없는 조각: "갈색 찾아요!"
    const askV = nat(ask, nameOf(target) + " 찾아요!");
    ctx.say("🎨 " + ask, askV);
    const btns = ctx.choices(ctx.grid, list, {
      cls: lv < 3 ? "clrBtn" : "clrObj",
      render,
      right: (v) => v === target,
      // "이건 하얀색이에요." 처럼 녹음이 없는 말은 "이건 하얀색!"(이미 있는 조각)으로
      wrongMsg: (v) => nat("이건 " + U.josa(nameOf(v), "이에요/예요") + ". " + ask, "이건 " + nameOf(v) + "! " + ask, "이건 " + nameOf(v) + "! " + askV),
      onRight: async (v, b) => {
        ctx.clrDone = true;
        self.splash(ctx, b, colorOf(v));
        b.classList.add("clrHappy");
        self.cheer(ctx);
        self.feed(ctx, b, colorOf(v));
        const said = KP.voice.say(sayRight);
        await self.finish(ctx, colorOf(v), nameOf(v) + "!", said);
      },
    });
    this.land(ctx, list.length);
    ctx.clrDone = false;
    btns.forEach((b) => !b.dataset.right && b.addEventListener("click", () => !ctx.clrDone && b.classList.contains("tried") && self.nope(ctx, b)));
    ctx.hint(() => btns.find((b) => b.dataset.right), askV);
  },
  /** 맞힌 판 마무리: 물감 칸 채우기 → 축하 → 다음 판 */
  async finish(ctx, color, msg, said) {
    ctx.score.add();
    ctx.round++;
    this.fill(ctx, ctx.filled + 1, color);
    await ctx.wait(900);
    // 물감 칸 7개가 다 차면 큰 축하 → 다음 판은 빈 칸부터
    const big = ctx.filled >= 7;
    if (big) {
      ctx.strip.classList.add("full");
      this.cheer(ctx, true);
      KP.audio.melody([["C5", 1], ["D5", 1], ["E5", 1], ["G5", 1], ["A5", 1], ["C6", 2]], { beat: 0.1, inst: "marimba", vol: 0.2 });
    }
    const ok = await ctx.win({ big, msg: big ? "{부름} 색깔 박사!" : msg, quiet: !big });
    if (big) this.fill(ctx, 0);
    if (!ok) return;
    // "초록색! 딩동댕!"이 아직 나오는 중이면 끝까지 듣고 다음 문제 (음성이 늦게 뜬 날 끝의 "댕"이 다음 말에 잘렸음 — 실제 음성으로 잼). 이미 끝났으면 기다림 없음
    const sess = ctx._session;
    if (said) await Promise.race([said, ctx.wait(1500)]);
    if (ctx._active && ctx._session === sess) this.next(ctx);
  },
  /** 모두 찾기: 물건 6개 중 말한 색 3개 */
  all(ctx) {
    const U = KP.u;
    const self = this;
    const keys = ["red", "yellow", "blue", "green", "orange", "purple"];
    const k = U.pick(keys.filter((x) => x !== ctx.lastAll));
    ctx.lastAll = k;
    const col = ctx.C[k];
    // 헷갈리는 색(빨강·주황·분홍 / 보라·분홍)은 같이 안 나옴
    const near = { red: ["orange", "pink"], orange: ["red", "pink", "yellow", "brown"], yellow: ["orange"], purple: ["pink", "blue"], blue: ["purple"], green: [] }[k];
    const uniq = (pool, n) => {
      const out = [];
      for (const o of U.shuffle(pool)) if (out.length < n && !out.some((x) => x[0] === o[0])) out.push(o);
      return out;
    };
    const good = uniq(ctx.OBJ.filter((o) => o[1] === k), 3);
    const rest = uniq(ctx.OBJ.filter((o) => o[1] !== k && !near.includes(o[1])), 6 - good.length);
    const list = U.shuffle([...good, ...rest]);
    ctx.grid.style.setProperty("--cl", 3);
    ctx.grid.style.setProperty("--cp", 2);
    ctx.grid.style.setProperty("--szl", "clamp(64px,min(13vw,19vh),140px)");
    ctx.grid.style.setProperty("--szp", "clamp(64px,min(28vw,14vh),130px)");
    const ask = U.josa(col.n, "을/를") + " 모두 찾아요!";
    ctx.say("🎨 " + ask);
    ctx.grid.innerHTML = "";
    let got = 0;
    const btns = list.map((o, i) => {
      const b = U.el("button", "choice clrObj", KP.E(o[0]));
      b.style.setProperty("--i", i);
      if (o[1] === k) b.dataset.right = "1";
      ctx.tap(b, () => {
        if (got >= good.length || b.dataset.done) return;
        if (o[1] !== k) {
          b.classList.add("tried");
          self.nope(ctx, b);
          return ctx.miss(b, "이건 " + ctx.C[o[1]].n + "! " + ask);
        }
        b.dataset.done = "1";
        b.classList.add("right", "clrHappy");
        self.splash(ctx, b, col.c);
        self.cheer(ctx);
        self.feed(ctx, b, col.c);
        got++;
        KP.audio.note(KP.audio.SCALE[got * 2], { inst: "marimba", dur: 0.4, vol: 0.28 });
        KP.voice.say(U.NAT[got] + "!");
        if (got < good.length) return hint();
        ctx.hint(null);
        ctx.after(700, () => self.finish(ctx, col.c, col.n + "!", KP.voice.say(col.n + "! 딩동댕!")));
      });
      ctx.grid.appendChild(b);
      return b;
    });
    const hint = () => ctx.hint(() => btns.find((b) => b.dataset.right && !b.dataset.done), ask);
    this.land(ctx, list.length);
    hint();
  },
});

;

/* ==== js/games/smart/count.js ==== */
/* 숫자 세기 — 하나씩 눌러 세고, 알맞은 숫자 고르기
   1단계: 2~4개 / 2단계: 1~5개 / 3단계: 3~10개(보기 4개) — 앞 판과 같은 개수·같은 그림은 피함
   화면(2026-12-25): 점토 탁자(js/games/_shared/clay-table.js) 위 펠트 깔개. 물건마다 작은 접시 — 세면 노란 접시+숫자.
   물건 크기는 개수와 남는 자리에 맞춰 fit() 이 정함(2~4개는 큼직하게, 10개도 안 겹치게). 누르면 물건이 폴짝, 곰이 그쪽으로 기웃
   맞히면 센 물건이 하나씩 곰 앞에 쌓여 곰이 파묻혔다가 "뿅!" (첫 판과 3판에 한 번, 누르면 건너뜀 — 나머지는 하나가 곰 품에 쏙, 0.6초)
   틀리면 고른 카드의 점과 물건을 하나씩 짝지어 남는 것이 흔들림(정답 수는 안 보여 줌)
   3단계 판 둘 중 하나는 '흩어진 그림'(줄 맞춤 대신 여기저기) → 어디까지 셌는지 기억하는 게 진짜 과제 */
"use strict";
KP.game({
  id: "count",
  icon: "🔢",
  name: "숫자 세기",
  cat: "study",
  levels: 3,
  score: "⭐",
  art: "clay",
  setup(ctx) {
    const U = KP.u;
    KP.css("count", `
      .countItems{margin:calc(var(--hz) + 12px) auto 0;width:calc(100% - 24px)}
      .countItems::before{content:"";position:absolute;inset:0;border:1px solid transparent;border-image:url(assets/play-clay/table/mat.webp) 56 fill/36px stretch;border-radius:26px;box-shadow:5px 8px 12px rgba(60,35,15,.22)}
      .countTile{position:relative;isolation:isolate;background:none;border-radius:30px;padding:calc(var(--ts) * .02) calc(var(--ts) * .14) calc(var(--ts) * .26);line-height:1}
      .countItems .countTile{font-size:var(--ts)}
      .stage.tbOn.cnBig{--hz:26vh}
      @media (max-aspect-ratio:1/1){.stage.tbOn.cnBig{--hz:17vh}}
      @media (max-height:500px){.stage.tbOn.cnBig{--hz:22vh}}
      .tbOn .cnFr{transform-origin:50% 95%;transition:left .35s,rotate .16s,translate .16s}
      /* 세기: 납작해졌다가 접시에서 두 번 폴짝 */
      .cnBo .e{animation:cnBo .52s}
      @keyframes cnBo{12%{transform:scale(1.24,.72)}36%{transform:translateY(-32%) scale(.92,1.1)}56%{transform:scale(1.14,.86)}74%{transform:translateY(-11%)}90%{transform:scale(1.05,.95)}}
      .cnNo .e{animation:cnNo .5s}
      @keyframes cnNo{20%{transform:translateX(-9%) rotate(-14deg)}45%{transform:translateX(9%) rotate(14deg)}70%{transform:translateX(-6%) rotate(-9deg)}}
      .tbOn .choice.num.cnPr{font-size:clamp(30px,4.6vw,50px);flex-direction:column;justify-content:center;gap:5px}
      .cnDots{display:flex;flex-wrap:wrap;justify-content:center;gap:3px;width:calc(var(--dt) * 5 + 14px);--dt:clamp(9px,1.6vw,19px)}
      .cnDots i{width:var(--dt);height:var(--dt);border-radius:50%;background:#d9c7a4}
      .cnDots i.y{background:#f0a91c;transform:scale(1.15)}
      .cnDots i.n{background:#d8432a;animation:cnDn .5s}
      @keyframes cnDn{25%{transform:translateY(-60%)}50%{transform:none}75%{transform:translateY(-40%)}}
      .countTile::before{content:"";position:absolute;z-index:-2;left:-3%;right:-9%;bottom:-3%;height:62%;
        background:url(assets/play-clay/table/dish.webp) 0 0/94% auto no-repeat,radial-gradient(closest-side,rgba(40,50,40,.42),rgba(40,50,40,.25) 70%,rgba(40,50,40,0)) 100% 100%/96% 88% no-repeat}
      .countTile[data-n]::before{background-image:url(assets/play-clay/table/dish-on.webp),radial-gradient(closest-side,rgba(40,50,40,.42),rgba(40,50,40,.25) 70%,rgba(40,50,40,0))}
      .countTile.tbSh{--sb:15%}
      .countTile.off::after{opacity:0}
      .countTile .e{display:block}
      .countBadge{position:absolute;top:-2%;right:3%;--bs:clamp(26px,calc(var(--ts) * .32),48px);min-width:var(--bs);height:var(--bs);border-radius:50%;background:#d8432a;color:#fff;font-size:calc(var(--bs) * .66);display:flex;align-items:center;justify-content:center;box-shadow:inset 2px 2px 3px rgba(255,255,255,.35),0 3px 0 #9c2c19;animation:popBig .4s}
      /* 흩어진 판(3단계): 칸 안에서 자리를 잡아 겹치지 않게 (scatter) */
      .countItems.scat{position:relative;display:block;width:100%;max-width:none!important;flex:1;min-height:0}
      .countItems.scat .countTile{position:absolute}
      @media (max-height:500px) and (min-aspect-ratio:1/1){.countItems{margin-top:calc(var(--hz) + 6px)}
        .stage.tbOn .countItems~.qAns .choice{min-width:92px;min-height:88px;font-size:52px}.countItems~.qAns{padding-bottom:10px}}
    `);
    ctx.tb = KP.clayTable(ctx, { skin: "count", who: "bear" });
    // 친구를 콕 누르면 폴짝 + 소리 (꾸밈뿐 — 정답·단계와 무관). 친구 그림은 손가락을 받지 않아 무대에서 자리를 재어 봄
    ctx.stage.addEventListener("pointerdown", (e) => {
      if (KP.celebrating || (e.target.closest && e.target.closest("button,.choice,.item"))) return;
      const r = ctx.tb.el.getBoundingClientRect(),
        now = performance.now();
      if (e.clientX < r.left + r.width * 0.1 || e.clientX > r.right - r.width * 0.1 || e.clientY < r.top || e.clientY > r.bottom || now - (ctx.pokeAt || 0) < 320) return;
      ctx.pokeAt = now;
      ctx.tb.hop();
      KP.audio.sfx("boing");
    });
    ctx.tb.el.classList.add("cnFr");
    ctx.items = U.el("div", "qStage countItems");
    ctx.ans = U.el("div", "qAns");
    ctx.body.append(ctx.items, ctx.ans);
    // 앞 판부터 누르고 있던 손가락을 떼는 순간 새로 나온 보기가 눌리지 않게: 보기가 나타난 뒤 새로 누른 것만 받음
    ctx.stage.addEventListener("pointerdown", () => (ctx.downAt = performance.now()), true);
    ctx.stage.addEventListener("click", (e) => e.isTrusted && ctx.downAt < ctx.madeAt && (e.stopPropagation(), e.preventDefault()), true);
    // 흩어진 판에서 화면을 돌리면 자리를 다시 잡음 (예전 자리 그대로면 화면 밖으로 나감)
    const self = this;
    const again = () => ctx._active && ctx.tiles && (ctx.scatTiles ? self.scatter(ctx, ctx.scatTiles) : self.fit(ctx));
    addEventListener("resize", () => requestAnimationFrame(again));
    // 말풍선이 두 줄이 되면 놀이판 높이만 바뀜 → 줄 맞춘 판은 크기를 다시 맞춤 (흩어진 판은 자리가 뛰지 않게 그대로)
    if (window.ResizeObserver) new ResizeObserver(() => requestAnimationFrame(() => ctx._active && ctx.tiles && !ctx.items.classList.contains("scat") && self.fit(ctx))).observe(ctx.stage);
    ctx.THINGS = [
      ["🍎", "사과"], ["🍌", "바나나"], ["🎈", "풍선"], ["🚗", "자동차"], ["🌼", "꽃"], ["🍪", "쿠키"], // 동물은 '개'로 세지 않아 뺌(물고기·병아리·오리·나비 → 풍선·포도·수박·도넛)
      ["🍇", "포도"], ["⚽", "공"], ["🍉", "수박"], ["🍓", "딸기"], ["🍩", "도넛"], ["⭐", "별"],
    ];
    ctx.round = 0;
  },
  start(ctx) {
    ctx.round = 0;
    this.next(ctx);
  },
  next(ctx) {
    const U = KP.u,
      A = KP.audio;
    const lv = ctx.level;
    const [lo, hi, nChoice] = lv === 1 ? [2, 4, 3] : lv === 2 ? [1, 5, 3] : [3, 10, 4];
    let answer = lo + U.rand(hi - lo + 1);
    if (answer === ctx.lastA) answer = answer === hi ? lo : answer + 1; // 앞 판과 같은 개수 피하기
    ctx.lastA = answer;
    const thing = U.pick(ctx.THINGS.filter((t) => t !== ctx.lastThing));
    ctx.lastThing = thing;
    const [em, name] = thing;
    if (lv === 3) ctx.l3 = (ctx.l3 || 0) + 1;
    const scat = lv === 3 && ctx.l3 % 2 === 0 && answer >= 4; // 흩어진 그림 판
    let counted = 0,
      busy = false;

    ctx.say(U.josa(name, "이/가") + " 몇 개일까요? 하나씩 눌러서 세어 봐요!");
    ctx.items.innerHTML = "";
    ctx.tb.pose("wait");
    const cls = KP.clayCls([em]); // 점토 그림이 없으면 이 문제는 모두 SVG
    ctx.unpair = null;
    ctx.stage.classList.toggle("cnBig", lv < 3); // 물건이 적은 단계는 곰도 크게
    this.lean(ctx);
    ctx.items.classList.toggle("scat", scat);
    const tiles = [];
    for (let i = 0; i < answer; i++) {
      const t = U.el("button", "item countTile tbSh", KP.E(em, cls));
      t.style.setProperty("--i", i);
      t.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        if (busy) return;
        if (ctx.unpair) ctx.unpair();
        this.lean(ctx, t);
        if (t.dataset.n) return U.replay(t, "cnBo"); // 이미 센 것은 폴짝만
        counted++;
        t.dataset.n = counted;
        t.appendChild(U.el("span", "countBadge", counted));
        U.replay(t, "cnBo");
        A.note(A.SCALE[Math.min(counted - 1, A.SCALE.length - 1)], { inst: "marimba", dur: 0.4, vol: 0.3 });
        KP.voice.say(U.NAT[counted] || String(counted));
        if (counted === answer) {
          // 다 셌어요: 물건들이 차례로 출렁, 곰이 활짝
          ctx.after(380, () => {
            if (busy) return;
            ctx.tb.pose("wow");
            ctx.tb.hop();
            tiles.forEach((x, k) => ctx.after(k * 35, () => busy || U.replay(x, "cnBo")));
          });
          ctx.after(1150, () => busy || (ctx.tb.pose("wait"), this.lean(ctx)));
          ctx.after(700, () => busy || KP.voice.say("모두 몇 개예요?"));
        }
        hint();
      });
      tiles.push(t);
      ctx.items.appendChild(t);
    }

    ctx.tiles = tiles;
    ctx.scatTiles = scat ? tiles : null;
    let bad = 0;
    // 보기
    // 정답 근처 수 중에서 보기 고르기 (정답 10처럼 근처 수가 모자라면 아래로 넓혀 채움 — 무한 반복 방지)
    const opts = new Set([answer]);
    const near = U.shuffle([-2, -1, 1, 2, 3].map((d) => answer + d).filter((v) => v >= 1 && v <= Math.max(hi, 5)));
    for (const v of near) if (opts.size < nChoice) opts.add(v);
    for (let v = answer - 3; opts.size < nChoice && v >= 1; v--) opts.add(v);
    ctx.ans.innerHTML = "";
    const btns = U.shuffle([...opts]).map((n, i) => {
      const b = U.el("button", "choice num", String(n));
      b.style.setProperty("--i", i);
      b.dataset.v = n;
      b.addEventListener("click", async () => {
        if (busy) return;
        KP.audio.unlock();
        if (n === answer) {
          busy = true;
          if (ctx.unpair) ctx.unpair();
          this.lean(ctx);
          b.classList.add("right");
          // 하나씩 다 세기 전에 숫자를 찍어 맞힌 판은 열쇠 별 제외 (1단계는 보기 3개라 찍어도 1/3) — 축하·단계는 그대로
          if (counted < answer) ctx._softMiss = (ctx._softMiss || 0) + 2;
          ctx.score.add();
          ctx.round++;
          const big = ctx.round % 5 === 0;
          await (ctx.tb.long(ctx.round) ? this.pile(ctx, tiles) : this.cheer(ctx, tiles));
          const CNT = ["", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉", "열"];
          const ok = await ctx.win({ big, msg: big ? "{부름} 숫자 박사!" : (CNT[answer] || answer) + " 개! " + ["딩동댕!", "맞았어요!", "참 잘했어요!", "멋져요!", "최고예요!"][(ctx.round - 1) % 5] }); // 칭찬 돌려 쓰기(모두 녹음된 말)
          if (ok) this.next(ctx);
        } else {
          ctx.miss(b, counted < answer ? "하나씩 눌러서 같이 세어 볼까?" : "다시 세어 볼까요?");
          this.pair(ctx, tiles, b, n, bad++ > 0);
        }
      });
      ctx.ans.appendChild(b);
      return b;
    });

    ctx.madeAt = performance.now();
    // 보기까지 놓인 뒤에 남는 자리를 재서 물건 크기를 정함
    if (scat) this.scatter(ctx, tiles);
    else this.fit(ctx);

    const hint = () =>
      ctx.hint(() => tiles.find((t) => !t.dataset.n) || btns.find((b) => +b.dataset.v === answer), counted < answer ? "하나씩 눌러서 세어 봐요!" : "몇 개였지? 숫자를 눌러요!");
    hint();
  },
  /** 물건 크기와 줄 수: 깔개 자리에 들어가는 가장 큰 크기 (타일 = 물건의 1.28배, 틈 .12배) */
  fit(ctx) {
    const U = KP.u,
      box = ctx.items,
      n = ctx.tiles.length,
      W = ctx.stage.clientWidth - 24,
      H = box.clientHeight;
    if (W < 1 || H < 1) return;
    const cap = Math.min(170, innerHeight * 0.24, innerWidth * 0.34);
    const all = [];
    for (let c = 1; c <= n; c++) {
      const rw = Math.ceil(n / c);
      const ts = Math.min(cap, (W - 34) / (c * 1.4 - 0.12), (H - 26) / (rw * 1.4 - 0.12));
      all.push({ ts, c });
    }
    // 가장 큰 배치와 비슷한 것(72% 이상) 중에서: 마지막 줄에 하나만 남지 않고, 한 줄이 6개를 넘지 않는 쪽 → 그다음 큰 쪽
    const top = Math.max(...all.map((x) => x.ts)),
      odd = (x) => (n > x.c && n % x.c === 1 ? 1 : 0) + (x.c > 6 ? 1 : 0);
    const best = all.filter((x) => x.ts >= top * 0.72).sort((x, y) => odd(x) - odd(y) || y.ts - x.ts || y.c - x.c)[0];
    const ts = Math.floor(best.ts),
      gap = Math.floor(ts * 0.12),
      tw = ts * 1.28,
      in1 = best.c * tw + (best.c - 1) * gap + 3; // 한 줄에 딱 c 개만 들어가는 폭
    const px = Math.max(14, (Math.min(W, Math.max(in1 + 60, W * (innerWidth < innerHeight ? 0.8 : 0.55))) - in1) / 2);
    box.style.setProperty("--ts", ts + "px");
    box.style.gap = gap + "px";
    box.style.padding = "8px " + px + "px 10px";
    box.style.maxWidth = Math.ceil(in1 + px * 2) + "px";
  },
  /** 곰이 그 물건 쪽으로 기웃 (el 이 없으면 바로) */
  lean(ctx, el) {
    const f = ctx.tb.el;
    if (!el) return void (f.style.rotate = f.style.translate = "");
    const a = f.getBoundingClientRect(),
      b = el.getBoundingClientRect();
    const k = KP.u.clamp((b.left + b.width / 2 - a.left - a.width / 2) / (innerWidth * 0.35), -1, 1);
    f.style.rotate = (k * 10).toFixed(1) + "deg";
    f.style.translate = (k * 8).toFixed(1) + "% 4%";
  },
  /** 왜 아닌지(1초쯤): 고른 카드의 점 v 개와 물건을 하나씩 짝짓기 → 짝이 없는 쪽이 흔들흔들. 정답 수는 말하지 않음 */
  pair(ctx, things, b, v, quick) {
    const U = KP.u,
      A = KP.audio;
    ctx.unpair && ctx.unpair();
    const ts = [],
      n = things.length,
      m = Math.min(n, v),
      step = Math.min(quick ? 90 : 150, (quick ? 450 : 750) / Math.max(n, v));
    const dots = U.el("div", "cnDots", "<i></i>".repeat(v));
    b.classList.add("cnPr");
    b.appendChild(dots);
    ctx.tb.pose("wait");
    ctx.tb.el.style.rotate = "-10deg"; // 갸웃
    for (let i = 0; i < m; i++)
      ts.push(
        ctx.after(120 + i * step, () => {
          U.replay(things[i], "cnBo");
          dots.children[i].className = "y";
          A.note(A.SCALE[Math.min(i, 11)], { inst: "marimba", dur: 0.2, vol: 0.16 });
        })
      );
    ts.push(
      ctx.after(120 + m * step + 60, () => {
        things.slice(m).forEach((x) => U.replay(x, "cnNo"));
        [...dots.children].slice(m).forEach((x) => (x.className = "n"));
        A.note("E3", { inst: "marimba", dur: 0.25, vol: 0.22 });
        ctx.tb.el.style.rotate = "10deg";
      })
    );
    ctx.unpair = () => {
      ctx.unpair = null;
      ts.forEach(ctx.cancel);
      dots.remove();
      b.classList.remove("cnPr");
      things.forEach((x) => x.classList.remove("cnBo", "cnNo"));
      ctx.tb.el.style.rotate = "";
    };
    ts.push(ctx.after(120 + m * step + 800, () => ctx.unpair && ctx.unpair()));
  },
  /** 맞힌 뒤(보통 판): 물건 하나가 곰 품에 쏙, 나머지는 폴짝, 곰이 만세 — 0.6초 */
  cheer(ctx, tiles) {
    const T = ctx.tb,
      last = tiles[tiles.length - 1],
      im = last.querySelector(".e"),
      f = T.at(0.5, 0.7);
    tiles.slice(0, -1).forEach((t, k) => ctx.after(k * 30, () => KP.u.replay(t, "cnBo")));
    last.classList.remove("cnBo");
    last.classList.add("off");
    T.fly(im, f, { ms: 330, scale: Math.min(1, (f.h * 0.46) / Math.max(1, im.offsetWidth)), arc: 50, rot: 12 });
    ctx.after(320, () => {
      T.pose("wow");
      KP.audio.sfx("pop");
    });
    return ctx.wait(600);
  },
  /** 맞힌 뒤: 센 물건이 하나씩 곰 앞에 쌓임(하나마다 음 하나) → 곰이 파묻혔다가 만세, 물건은 사방으로 */
  pile(ctx, tiles) {
    const U = KP.u,
      A = KP.audio,
      T = ctx.tb,
      Sc = T.scene();
    const f = T.at(0.5, 0.62);
    const n = tiles.length;
    const s = Math.min(f.h * (n > 5 ? 0.42 : 0.5), 90); // 쌓인 물건 크기
    const rows = n < 3 ? [n] : n < 6 ? [Math.ceil(n * 0.6), n - Math.ceil(n * 0.6)] : [Math.ceil(n * 0.45), Math.ceil(n * 0.33), n - Math.ceil(n * 0.45) - Math.ceil(n * 0.33)];
    const spot = [];
    rows.forEach((c, r) => {
      for (let i = 0; i < c; i++) spot.push({ x: f.x + (i - (c - 1) / 2) * s * 0.86, y: f.y + f.h * 0.2 - r * s * 0.62 });
    });
    const step = n > 5 ? 95 : 130;
    const imgs = tiles.map((t) => t.querySelector(".e"));
    const put = tiles.map((t, k) => {
      Sc.at(k * step + 330, () => {
        A.note(A.SCALE[Math.min(k, A.SCALE.length - 1)], { inst: "marimba", dur: 0.35, vol: 0.28 });
        T.hop();
      });
      ctx.after(k * step, () => t.classList.add("off"));
      return T.fly(imgs[k], spot[k], { ms: 360, delay: k * step, scale: s / Math.max(1, imgs[k].offsetWidth), arc: 40, rot: (k % 2 ? 1 : -1) * 12 });
    });
    const t0 = n * step + 520;
    Sc.at(t0, () => {
      T.pose("wow");
      T.hop();
      A.sfx("pop");
      if (!put[0]) return;
      imgs.forEach((im, k) => {
        const at = getComputedStyle(im).transform;
        const dir = spot[k].x < f.x - 2 ? -1 : spot[k].x > f.x + 2 ? 1 : k % 2 ? 1 : -1;
        const m = (x, y, r) => "translate(" + dir * x + "px," + y + "px) " + at + " rotate(" + dir * r + "deg)";
        const w = 70 + (k % 4) * 45;
        T.mv(im, [{ transform: at, opacity: 1 }, { transform: m(w * 0.6, -60 - (k % 3) * 18, 90), opacity: 1 }, { transform: m(w * 1.5, 150, 260), opacity: 1 }, { transform: m(w * 1.8, 260, 330), opacity: 0 }], { ms: 760, ease: "ease-in" });
      });
    });
    return Sc.wait(t0 + 850);
  },
  /** 흩어진 배치: 칸(격자)마다 하나씩, 칸 안에서 조금씩 비켜 — 겹치지 않게. 빈 칸도 섞여 줄이 안 보임 */
  scatter(ctx, tiles) {
    const U = KP.u;
    const box = ctx.items;
    box.style.maxWidth = box.style.padding = box.style.gap = "";
    const M = 10; // 깔개 가장자리(접시·숫자표가 밖으로 나가지 않게)
    const W = box.clientWidth - M * 2,
      H = box.clientHeight - M;
    if (W < 1 || H < 1) return;
    const n = tiles.length;
    // 칸이 가장 커지는 줄·칸 수
    let cols = 2;
    const room = (c) => Math.min(W / c, H / Math.ceil((n + 2) / c));
    for (let c = 3; c <= n + 2; c++) if (room(c) > room(cols)) cols = c;
    const rows = Math.ceil((n + 2) / cols);
    const cw = W / cols,
      ch = H / rows;
    // 그림 크기: 칸보다 작게(배지 자리까지), 너무 작지 않게
    const ts = Math.round(Math.min(Math.min(cw, ch) * 0.58, 120));
    // 작은 화면(360×640 등)에서 타일이 64px 보다 작아지면 흩어진 판 대신 보통 줄 배치
    if (ts * 1.28 < 64) {
      box.classList.remove("scat");
      tiles.forEach((t) => (t.style.left = t.style.top = "")); // 화면을 돌려 작아졌을 때 옛 자리가 남지 않게
      ctx.scatTiles = null;
      return this.fit(ctx);
    }
    box.style.setProperty("--ts", ts + "px");
    const tw = ts * 1.28; // 타일 한 변(여백 포함)
    const jx = Math.max(0, (cw - tw) / 2 - 6),
      jy = Math.max(0, (ch - tw) / 2 - 10);
    const cells = U.shuffle([...Array(cols * rows).keys()]).slice(0, n);
    tiles.forEach((t, i) => {
      const c = cells[i];
      const x = ((c % cols) + 0.5) * cw + U.randf(-jx, jx),
        y = (Math.floor(c / cols) + 0.5) * ch + U.randf(-jy, jy) + 6;
      t.style.left = Math.round(M + x - tw / 2) + "px"; // 가운데 기준(transform 은 튀는 연출이 씀)
      t.style.top = Math.round(y - tw / 2) + "px";
    });
  },
});

;

/* ==== js/games/smart/dots.js ==== */
/* 숫자 순서 놀이 — 흩어진 숫자를 1부터 차례로 눌러요. 누를 때마다 도레미가 올라가고 선이 이어져요.
   다 이으면 풍선들이 하늘로 날아가요.
   1단계: 1~5 / 2단계: 1~8 / 3단계: 1~10
   풍선 자리: 앞 번호와 너무 멀지 않게, 이은 선이 서로 엇갈리지 않게 고름(선이 지저분해 보이던 판 줄이기)
   그림 점잇기: 2단계 판 셋 중 하나는 하트, 3단계 판 둘 중 하나는 별 모양 자리 — 끝까지 이으면 선이 닫히며 그 그림이 '짠'
   점토 화면(2026-12-25): 풍선 = assets/balloon 을 물들임(_toy.js), 연못·밤하늘 배경과 연잎은 assets/dots, 별·개구리·로켓은 assets/clay. 숫자는 코드 글자
   무대 세 가지(2026-12-24, 그림 판이 아닌 판마다 돌아가며): 풍선 → 연못(누른 연잎으로 개구리가 폴짝) → 밤하늘(누른 별로 로켓이 슝)
   틀림: 한 번호에서 처음 헛누른 것만 진짜 틀림(한 판에 2번까지), 그 뒤는 가벼운 실수 — 예전엔 10개를 다 맞게 이어도
         중간에 5번 헛누르면 그 자리에서 단계가 내려갔음. 같은 번호에서 두 번 헛누르면 눌러야 할 것이 통통 뜀 */
"use strict";
KP.game({
  id: "dots",
  icon: "1️⃣",
  name: "숫자 순서 놀이",
  cat: "study",
  levels: 3,
  art: "clay",
  hardMiss: 3, // 한 판에 5~10번 고르는 놀이 — 두 번 틀린 판까지는 '힘든 판'으로 치지 않음
  score: "⭐",
  setup(ctx) {
    // 화면 크기가 바뀌면: 진짜 회전(가로↔세로)이나 크게 바뀐 경우만 새 판으로 다시 배치하고,
    // 주소창이 숨겨지거나 나타나는 정도의 작은 변화는 풍선·선 위치만 비율로 옮겨 하던 판을 이어 감
    let rt = null;
    addEventListener("resize", () => {
      if (!ctx._active) return;
      if (rt) ctx.cancel(rt);
      rt = ctx.after(350, () => this.refit(ctx));
    });
    const U = KP.u;
    KP.css("dots", `
      .dtBoard{flex:1;min-height:0;position:relative;margin:0 12px 12px;border-radius:24px;overflow:hidden;box-shadow:var(--shadow);touch-action:none;background:#a9d8ee url(assets/balloon/bg-sky.webp) 50% 100%/cover no-repeat}
      .dtBoard img{pointer-events:none;-webkit-user-drag:none}
      .dtSvg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;transition:opacity .25s}
      .dtBoard.fin .dtSvg{opacity:0}
      .dtSvg line{stroke:#fff4d6;stroke-width:9;stroke-linecap:round;stroke-dasharray:var(--len);stroke-dashoffset:var(--len);animation:dtDraw .35s forwards}
      .dtSvg line.sh{stroke:rgba(50,40,30,.28);stroke-width:10;transform:translate(3px,6px)}
      @keyframes dtDraw{to{stroke-dashoffset:0}}
      .dtB{position:absolute;width:var(--b);height:calc(var(--b) * 1.18);margin:calc(var(--b) * -.55) 0 0 calc(var(--b) * -.5);padding:0;display:block;background:none;border-radius:50%;
        animation:itemIn .4s backwards cubic-bezier(.2,1.4,.4,1);animation-delay:calc(var(--i)*60ms)}
      .dtBody{position:absolute;left:0;top:0;width:100%;height:calc(var(--b) * 1.1);animation:dtBob 3s ease-in-out infinite;animation-delay:calc(var(--i) * -.37s)}
      .dtBody .ty-ball{clip-path:inset(0 0 13% 0)}
      @keyframes dtBob{50%{transform:translateY(-5px) rotate(2deg)}}
      /* 숫자는 늘 코드 글자: 크림색 둥근 이름표 위 남색 (별만 별 위에 바로) */
      .dtN{position:absolute;left:50%;top:52%;width:calc(var(--b)*.62);height:calc(var(--b)*.62);margin:calc(var(--b)*-.31) 0 0 calc(var(--b)*-.31);border-radius:50%;background:#fffaf0;box-shadow:0 2px 4px rgba(50,30,10,.35),inset 0 0 0 2px rgba(255,255,255,.9);
        display:flex;align-items:center;justify-content:center;color:#25306e;font-size:calc(var(--b) * .47);line-height:1}
      .dtN.two{font-size:calc(var(--b) * .4)}
      .dtB[data-done] .dtN{background:#ffe071;box-shadow:0 0 0 4px #fff,0 3px 6px rgba(50,30,10,.4)}
      .dtB:active .dtBody{animation:none;transform:scale(1.08,.9)}
      .dtB.wrong .dtBody{animation:none}
      .dtB.pop{animation:dtPop .42s}
      @keyframes dtPop{0%{transform:scale(1.16,.82)}40%{transform:scale(1.2,1.26)}70%{transform:scale(1.06,.95)}}
      .dtPic{position:absolute;left:var(--x);top:var(--y);width:var(--w);height:var(--w);margin:calc(var(--w) * -.5) 0 0 calc(var(--w) * -.5);z-index:3;pointer-events:none;animation:popBig .6s cubic-bezier(.2,1.6,.4,1)}
      .dtPic img,.dtPic .e{width:100%;height:100%;object-fit:contain;display:block}
      .dtSvg polygon{fill:var(--pf);opacity:0;animation:dtFill .6s .2s forwards}
      @keyframes dtFill{to{opacity:.45}}
      .dtB.help{z-index:2;animation:dtHelp .55s ease-in-out 5 alternate}
      @keyframes dtHelp{from{transform:scale(1)}to{transform:scale(1.18)}}
      /* 하늘: 풀밭에서 기다리는 바구니 손님 */
      .dtRide{position:absolute;bottom:2.5%;left:var(--x);width:var(--rw);height:calc(var(--rw)*1.1);margin-left:calc(var(--rw)/-2);touch-action:none}
      .dtRide.up,.dtRide.yay{pointer-events:none}
      .dtRide img{pointer-events:none}
      .dtRide::before{content:"";position:absolute;left:4%;bottom:-5%;width:108%;height:20%;border-radius:50%;background:radial-gradient(closest-side,rgba(20,45,20,.5),rgba(20,45,20,.22) 62%,transparent)}
      .dtRide.up::before{opacity:0}
      .dtRide img{position:absolute;left:0;bottom:0;width:100%}
      .dtRide .pal{left:4%;width:92%;bottom:31%;transform-origin:50% 100%;animation:dtPal 3.4s ease-in-out infinite}
      .dtRide .pal.w{opacity:0}
      .dtRide.yay .pal.w,.dtRide.pk .pal.w{opacity:1}
      .dtRide.pk .pal.s{opacity:0}
      .dtRide.pk{animation:dtPk .36s cubic-bezier(.3,1.5,.5,1)}
      @keyframes dtPk{0%{transform:scale(1.1,.88)}45%{transform:translateY(-7%) scale(.96,1.05)}75%{transform:scale(1.03,.97)}}
      .dtRide.yay .pal.s{opacity:0}
      @keyframes dtPal{50%{transform:scale(1.015,.975)}}
      /* 연못 */
      .dtBoard.pond{background:#6fc4dd url(assets/dots/bg-pond.webp) 50% 50%/100% 100% no-repeat}
      @media (max-aspect-ratio:1/1){.dtBoard.pond{background-image:url(assets/dots/bg-pond-p.webp)}}
      .dtBoard.pond .dtBody,.dtBoard.night .dtBody{height:var(--b)}
      .dtBoard.pond .dtB,.dtBoard.night .dtB{height:var(--b);margin-top:calc(var(--b) * -.5)}
      .dtBoard.pond .dtN,.dtBoard.night .dtN{top:50%}
      .dtLily{position:absolute;left:-7%;top:-7%;width:114%;height:114%;transform:rotate(var(--lr))}
      .dtBoard.pond .dtB::before{content:"";position:absolute;left:0;top:10%;width:112%;height:106%;border-radius:50%;background:radial-gradient(closest-side,rgba(8,62,84,.5) 72%,transparent)}
      .dtLily.on{opacity:0;transition:opacity .25s}
      .dtB[data-done] .dtLily.on{opacity:1}
      /* 밤하늘 */
      .dtBoard.night{background:#27306b url(assets/dots/bg-night.webp) 50% 100%/cover no-repeat}
      .dtStar{position:absolute;left:-19%;top:-20%;width:138%;height:138%}
      .dtBoard.night .dtB::before{content:"";position:absolute;inset:-45%;border-radius:50%;background:radial-gradient(closest-side,rgba(255,226,120,.85),rgba(255,214,90,.3) 60%,transparent);opacity:.25;transition:opacity .25s}
      .dtBoard.night .dtB[data-done]::before{opacity:1}
      .dtBoard.night .dtN,.dtBoard.night .dtB[data-done] .dtN{background:none;box-shadow:none;color:#3b2500;top:53%}
      .dtBoard.night .dtSvg line{stroke:#ffe27a}
      /* 길을 따라가는 친구 (개구리·로켓) */
      .dtGo{position:absolute;left:0;top:0;width:calc(var(--b) * .78);height:calc(var(--b) * .78);margin:calc(var(--b) * -1.04) 0 0 calc(var(--b) * -.39);z-index:3;pointer-events:none;transition:left .42s ease-in-out,top .42s ease-in-out}
      .dtGo .e{display:block;width:100%;height:100%;object-fit:contain}
      .dtGo.hop .e{animation:dtHop .42s ease-in-out}
      @keyframes dtHop{0%{transform:scale(1.12,.86)}50%{transform:translateY(-60%) scale(1.02,1.14)}88%{transform:scale(1.12,.86)}}
      .dtGo .dtLid{position:absolute;left:8%;top:-46%;width:84%;transform:rotate(-9deg) scaleY(.55);opacity:0}
      .dtGo.wet .dtLid{opacity:1}
      .dtGo.dive .e{animation:dtDive 1.5s ease-in both}
      @keyframes dtDive{0%{transform:scale(1.15,.8)}18%{transform:translateY(-95%) rotate(0)}34%{transform:translateY(0) rotate(180deg) scale(1)}40%,62%{transform:translateY(20%) rotate(180deg) scale(0)}63%{transform:translateY(30%) scale(.2)}78%{transform:translateY(-22%) scale(1.1,1.2)}100%{transform:none}}
      .dtDrop{position:absolute;width:var(--s);height:var(--s);border-radius:55% 45% 52% 48%;background:radial-gradient(circle at 34% 28%,#e9fbff,#8fd9ee 45%,#4fb0cf);z-index:4;pointer-events:none}
      .dtRing{position:absolute;width:calc(var(--b)*1.5);height:calc(var(--b)*1);margin:calc(var(--b)*-.5) 0 0 calc(var(--b)*-.75);border-radius:50%;border:7px solid rgba(233,251,255,.9);z-index:1;pointer-events:none;animation:dtRing .9s ease-out forwards}
      @keyframes dtRing{from{transform:scale(.2)}to{transform:scale(1.5);opacity:0}}
      @media (prefers-reduced-motion:reduce){.dtBody,.dtRide .pal{animation:none}}
    `);
    ctx.board = U.el("div", "dtBoard");
    ctx.body.appendChild(ctx.board);
    // 점토 풍선 한 장을 색마다 한 번 물들여 씀 (_toy.js) — [색, 밝은색, 어두운색]
    ctx.COLORS = [["#f5464f", "#ffaaa6", "#b8182a"], ["#ff9a2e", "#ffd6a3", "#d06a00"], ["#ffd23f", "#fff3b0", "#d6a400"], ["#3cc46c", "#b9f5cd", "#1f9a4c"], ["#3aa0ff", "#bfe0ff", "#1f6fd0"],
      ["#9a6bff", "#ddd0ff", "#6a3fd4"], ["#ff7ab8", "#ffd0e7", "#d33f8a"], ["#1fb8a8", "#b0f2e8", "#0c8377"], ["#c98552", "#f0cfae", "#8f5528"], ["#5f7cf5", "#c6d0ff", "#3450c4"]];
    ctx.COLORS.forEach((c) => KP.toy.tint(c).catch(() => {}));
    ctx.SINO = ["영", "일", "이", "삼", "사", "오", "육", "칠", "팔", "구", "십"];
    ctx.round = 0;
  },
  start(ctx) {
    ctx.round = 0;
    this.next(ctx);
  },
  /** 말할 숫자 + 조사 ("삼이에요", "이예요") — 말로만 쓰므로 숫자도 글자로(자연 음성 조각으로 이어 말하기) */
  nj(ctx, n, pair) {
    return KP.u.josa(ctx.SINO[n], pair);
  },
  /** 선분 ab 와 cd 가 엇갈리나 (끝점 공유는 제외) */
  cross(a, b, c, d) {
    const o = (p, q, r) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
    return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
  },
  /** inset: 가장자리에서 더 들어올 만큼(연못은 조약돌 안쪽) */
  place(W, H, n, B, inset = 0) {
    const U = KP.u;
    const pad = 8 + inset;
    const far = Math.hypot(W, H) * 0.45; // 앞 번호와 이만큼 안쪽이면 좋음
    for (let tries = 0; tries < 60; tries++) {
      const pts = [];
      let ok = true;
      for (let i = 0; i < n && ok; i++) {
        let placed = false;
        for (let k = 0; k < 300; k++) {
          const x = U.randf(B / 2 + pad, W - B / 2 - pad),
            y = U.randf(B * 0.6 + pad, H - B * 0.75 - pad);
          const prev = pts[i - 1];
          // 처음 200번은 '가깝고 안 엇갈리는' 자리만, 그다음은 겹치지만 않으면
          if (k < 200 && prev) {
            if (U.dist(prev.x, prev.y, x, y) > far) continue;
            const c = { x, y };
            let bad = false;
            for (let j = 0; j + 1 < i - 1 && !bad; j++) bad = this.cross(pts[j], pts[j + 1], prev, c);
            if (bad) continue;
          }
          if (pts.every((p) => U.dist(p.x, p.y, x, y) > B * 1.25)) {
            pts.push({ x, y });
            placed = true;
            break;
          }
        }
        if (!placed) ok = false;
      }
      if (ok) return pts;
      B *= 0.95;
    }
    // 안 되면 격자
    const cols = Math.ceil(Math.sqrt((n * W) / H));
    const rows = Math.ceil(n / cols);
    return U.shuffle([...Array(cols * rows).keys()]).slice(0, n).map((i) => ({ x: ((i % cols) + 0.5) * (W / cols), y: (Math.floor(i / cols) + 0.5) * (H / rows) }));
  },
  /** 그림 점잇기 자리: 하트(8개) · 별(10개, 바깥·안쪽 번갈아) — 시작 꼭짓점은 매번 달라짐 */
  shape(W, H, n, B, kind) {
    const U = KP.u;
    const R = Math.min(W / 2 - B * 0.6 - 8, (H - B * 1.4) / 2 - 8);
    if (R < B * 1.6) return null; // 너무 좁으면 그냥 흩어진 풍선
    const cx = W / 2,
      cy = H / 2 + B * 0.05;
    let pts = [];
    if (kind === "star") {
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? R * 0.5 : R,
          a = -Math.PI / 2 + (i * Math.PI) / 5;
        pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r * 0.96 });
      }
    } else {
      // 하트: 매개변수 곡선에서 8점 (위 가운데 오목한 곳부터 시계 방향)
      const T = [0, 0.98, 1.65, 2.22, Math.PI, 4.07, 4.63, 5.3]; // 둘레를 고르게 나눈 자리
      pts = T.map((t) => {
        const x = 16 * Math.pow(Math.sin(t), 3),
          y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
        return { x: cx + (x / 17) * R, y: cy + (y / 17) * R - R * 0.08 };
      });
    }
    const s = U.rand(n);
    return pts.slice(s).concat(pts.slice(0, s));
  },
  refit(ctx) {
    const g = ctx.dt;
    const W = ctx.board.clientWidth,
      H = ctx.board.clientHeight;
    if (!g || !W || !H || !g.W || !g.H) return;
    if (W === g.W && H === g.H) return;
    const rotated = W > H !== g.W > g.H;
    const big = Math.abs(W - g.W) / g.W > 0.2 && Math.abs(H - g.H) / g.H > 0.2;
    if ((rotated || big) && !g.busy()) return this.next(ctx);
    const sx = W / g.W,
      sy = H / g.H;
    g.pts.forEach((p, i) => {
      p.x *= sx;
      p.y *= sy;
      const b = g.balloons[i];
      b.style.left = p.x + "px";
      b.style.top = p.y + "px";
    });
    g.svg.querySelectorAll("line").forEach((l) => {
      ["x1", "x2"].forEach((a) => l.setAttribute(a, +l.getAttribute(a) * sx));
      ["y1", "y2"].forEach((a) => l.setAttribute(a, +l.getAttribute(a) * sy));
      l.style.animation = "none";
      l.style.strokeDashoffset = "0";
    });
    if (g.go && g.at) {
      const i = g.pts.indexOf(g.at); // 누른 점이면 pts 가 이미 옮겨짐
      if (i < 0) (g.at.x *= sx), (g.at.y *= sy);
      g.go.style.left = g.at.x + "px";
      g.go.style.top = g.at.y + "px";
    }
    g.W = W;
    g.H = H;
  },
  next(ctx) {
    const U = KP.u,
      A = KP.audio;
    const lv = ctx.level;
    const self = this;
    const n = [5, 8, 10][lv - 1];
    // 그림 점잇기 판: 2단계 셋 중 하나 하트, 3단계 둘 중 하나 별
    ctx.pn = (ctx.pn || 0) + 1;
    const kind = lv === 2 && ctx.pn % 3 === 0 ? "heart" : lv === 3 && ctx.pn % 2 === 0 ? "star" : null;
    ctx.board.innerHTML = "";
    ctx.board.classList.remove("fin");
    // 무대: 그림 판은 풍선, 나머지는 풍선 → 연못 → 밤하늘 차례로 (아래에서 그림 판이 취소되면 풍선)
    const theme = kind ? "" : ["", "pond", "night"][(ctx.thn = (ctx.thn == null ? -1 : ctx.thn) + 1) % 3];
    ctx.board.classList.toggle("pond", theme === "pond");
    ctx.board.classList.toggle("night", theme === "night");
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "dtSvg");
    ctx.board.appendChild(svg);
    const W = ctx.board.clientWidth,
      H = ctx.board.clientHeight;
    let B = Math.max(64, Math.min(116, Math.sqrt((W * H) / (n * 4.6))));
    let pts = kind ? this.shape(W, H, n, B, kind) : null;
    // 그림 판: 이웃 점 사이가 풍선보다 넉넉해야 함 → 모자라면 풍선을 조금 작게(64px 아래로는 안 줄임), 그래도 안 되면 흩어진 판
    if (pts) {
      // 모든 풍선 사이(이웃만이 아니라 별 안쪽 꼭짓점끼리도) 흩어진 판과 같은 간격(1.25배)
      let gap = Infinity;
      pts.forEach((p, i) => pts.forEach((q, j) => j > i && (gap = Math.min(gap, U.dist(p.x, p.y, q.x, q.y)))));
      B = Math.min(B, gap / 1.25);
      if (B < 64) {
        pts = null;
        B = Math.max(64, Math.min(116, Math.sqrt((W * H) / (n * 4.6))));
      }
    }
    const pic = pts ? kind : null;
    ctx.board.style.setProperty("--b", B + "px");
    if (!pts) pts = this.place(W, H, n, B, theme === "pond" ? Math.min(W, H) * 0.075 : theme === "night" ? B * 0.12 : 0);
    const cols = U.shuffle([...ctx.COLORS]);
    let step = 1,
      busy = false;
    // 화면 글자 그대로 말하기: 숫자는 lookup 이 알아서 읽음 (1단계 "1부터 5까지 차례로 눌러요!"는 자연 음성 클립)
    ctx.say((theme === "pond" ? "🐸" : theme === "night" ? "🚀" : "🎈") + " 1부터 " + n + "까지 차례로 눌러요!");
    const balloons = pts.map((p, i) => {
      const v = i + 1;
      const pic = (c, src) => '<img class="' + c + '" alt="" draggable="false" src="' + src + '">';
      const b = U.el("button", "dtB", '<span class="dtBody">' + (theme === "pond" ? pic("dtLily", "assets/dots/lily.webp") + pic("dtLily on", "assets/dots/lily-on.webp") : theme === "night" ? pic("dtStar", "assets/clay/star.webp") : "") +
        '<span class="dtN' + (v > 9 ? " two" : "") + '">' + v + "</span></span>");
      if (!theme) b.firstChild.prepend(KP.toy.ball(cols[i % cols.length]));
      b.style.cssText = "left:" + p.x + "px;top:" + p.y + "px;--lr:" + U.rand(360) + "deg;--i:" + i;
      b.dataset.seq = v;
      ctx.fast(b, () => tapB(b, v, p));
      ctx.board.appendChild(b);
      return b;
    });
    ctx.dt = { W, H, pts, svg, balloons, busy: () => busy };
    // 하늘: 바구니 손님 — 풀밭에서 풍선이 가장 먼 자리에 (숫자를 가리지 않게 풍선 뒤)
    let ride = null;
    if (!theme) {
      const who = U.pick(["pig", "cat", "bear", "rabbit", "dog", "lion"]);
      let rw = U.clamp(Math.min(W, H) * 0.3, 84, 200),
        bx = 0,
        far = -1;
      const edge = Math.min(W / 2, Math.max(rw * 0.6, Math.ceil(n / 2) * B * 0.25 + B * 0.2)); // 위에 풍선 다발이 모일 폭
      for (let i = 0; i <= 16; i++) {
        const x = edge + (i / 16) * (W - edge * 2),
          d = Math.min(...pts.map((q) => U.dist(q.x, q.y, x, H - rw * 0.55)));
        if (d > far) (far = d), (bx = x);
      }
      if (far < B * 0.55 + rw * 0.45) rw = Math.max(70, rw * 0.7);
      ride = U.el("div", "dtRide", ["fruit/basket", "blocks/f-" + who + "-peek", "blocks/f-" + who + "-peek-wow", "fruit/basket-front"].map((n, k) => '<img class="' + ["", "pal s", "pal w", ""][k] + '" alt="" draggable="false" src="assets/' + n + '.webp">').join(""));
      ride.style.cssText = "--rw:" + Math.round(rw) + "px;--x:" + ((bx / W) * 100).toFixed(1) + "%";
      ctx.board.insertBefore(ride, svg);
      // 바구니 친구를 콕 누르면 깜짝 표정 + 폴짝 (꾸밈뿐 — 차례 판정과 무관)
      const rd = ride;
      rd.addEventListener("pointerdown", () => {
        const now = performance.now();
        if (busy || now - (ctx.pokeAt || 0) < 420 || rd.classList.contains("yay")) return;
        ctx.pokeAt = now;
        U.replay(rd, "pk");
        A.sfx("boing");
        ctx.after(400, () => rd.classList.remove("pk"));
      });
    }
    /** 선 잇기 (아래 그림자 한 줄 + 점토 끈) */
    const link = (a, b) => {
      ["sh", ""].forEach((c) => {
        const l = document.createElementNS("http://www.w3.org/2000/svg", "line");
        l.setAttribute("class", c);
        l.setAttribute("x1", a.x);
        l.setAttribute("y1", a.y);
        l.setAttribute("x2", b.x);
        l.setAttribute("y2", b.y);
        l.style.setProperty("--len", Math.ceil(U.dist(a.x, a.y, b.x, b.y)));
        svg.appendChild(l);
      });
    };
    /** 다 이은 뒤 웃긴 장면(무대마다 첫 번째와 세 번에 한 번): 하늘 = 풍선이 바구니를 매달고 둥실 / 연못 = 개구리 풍덩, 연꽃 모자 / 밤 = 별들이 로켓 꼬리로 줄줄이 */
    const show = (last) => {
      const mv = (el, f, ms, delay) => el.animate && el.animate(f, { duration: ms, delay: delay || 0, fill: "forwards", easing: "linear" });
      const W = ctx.board.clientWidth,
        H = ctx.board.clientHeight;
      ctx.board.classList.add("fin");
      if (!theme) {
        const half = Math.ceil(balloons.length / 2) * B * 0.25 + B * 0.2,
          rx = U.clamp(ride.offsetLeft + ride.offsetWidth / 2, half, W - half), // 풍선 다발이 화면 옆으로 잘리지 않게
          ry = ride.offsetTop,
          up = H + ride.offsetHeight + B * 2,
          per = Math.ceil(balloons.length / 2);
        ride.classList.add("yay");
        balloons.forEach((b, k) => {
          const row = k < per ? 0 : 1,
            m = row ? balloons.length - per : per,
            c = row ? k - per : k;
          const dx = rx + (c - (m - 1) / 2) * B * 0.5 - pts[k].x,
            dy = ry - B * (0.35 + row * 0.55) - pts[k].y;
          const t = (x, y, s) => "translate(" + Math.round(x) + "px," + Math.round(y) + "px) scale(" + s + ")";
          mv(b, [{ transform: "none", easing: "cubic-bezier(.4,0,.3,1)" }, { transform: t(dx, dy, 0.72), offset: 0.3 }, { transform: t(dx, dy + 5, 0.72), offset: 0.42, easing: "cubic-bezier(.5,0,.9,.7)" }, { transform: t(dx, dy - up, 0.72) }], 2100);
        });
        mv(ride, [{ transform: "none", offset: 0 }, { transform: "scale(1.06,.92)", offset: 0.36 }, { transform: "none", offset: 0.42, easing: "cubic-bezier(.5,0,.9,.7)" }, { transform: "translateY(" + -up + "px)" }], 2100);
        ctx.after(860, () => (ride.classList.add("up"), A.sfx("boing")));
        return 2100;
      }
      if (theme === "pond") {
        const lid = U.el("img", "dtLid");
        lid.alt = "";
        lid.src = "assets/dots/lily-on.webp";
        go.appendChild(lid);
        go.classList.remove("hop");
        go.classList.add("dive");
        ctx.after(520, () => {
          A.noise({ dur: 0.35, vol: 0.16, bp: 700, bpTo: 300, q: 1.2 });
          const r = U.el("div", "dtRing");
          r.style.cssText = "left:" + last.x + "px;top:" + last.y + "px";
          ctx.board.appendChild(r);
          for (let i = 0; i < 9; i++) {
            const d = U.el("i", "dtDrop"),
              a = Math.PI * (1.1 + 0.8 * (i / 8)),
              R = B * U.randf(0.9, 1.6),
              x = Math.cos(a) * R,
              y = Math.sin(a) * R;
            d.style.cssText = "left:" + last.x + "px;top:" + last.y + "px;--s:" + Math.round(B * U.randf(0.12, 0.24)) + "px";
            ctx.board.appendChild(d);
            mv(d, [{ transform: "none", easing: "ease-out" }, { transform: "translate(" + x + "px," + y + "px)", easing: "ease-in", offset: 0.5 }, { transform: "translate(" + x * 1.5 + "px," + B * 0.4 + "px) scale(.4)", opacity: 0 }], 800);
          }
        });
        ctx.after(1000, () => (go.classList.add("wet"), A.sfx("boing")));
        return 1900;
      }
      // 밤하늘: 로켓이 왼쪽으로 크게 돌아 날아가고 별들이 꼬리로 따라감
      const path = [[W * 0.5, H * 0.25], [W * 0.2, H * 0.45], [W * 0.45, H * 0.7], [W * 0.8, H * 0.4], [W * 1.15, -B * 1.5]];
      const fly = (el, from, ms, delay, turn) => {
        let prev = [from.x, from.y];
        const fr = [{ transform: turn ? el.style.transform || "none" : "none" }];
        path.forEach((q) => {
          const deg = turn ? Math.round((Math.atan2(q[1] - prev[1], q[0] - prev[0]) * 180) / Math.PI + 45) : 0;
          prev = q;
          fr.push({ transform: "translate(" + Math.round(q[0] - from.x) + "px," + Math.round(q[1] - from.y) + "px) " + (turn ? "rotate(" + deg + "deg)" : "scale(.7)") });
        });
        mv(el, fr, ms, delay);
      };
      fly(go, last, 1700, 0, true);
      balloons.slice().reverse().forEach((b, k) => fly(b, pts[balloons.length - 1 - k], 1700, 110 + k * 70, false));
      return 1900 + balloons.length * 40;
    };
    let prev = null;
    // 길을 따라가는 친구: 누른 곳으로 옮겨 감
    let go = null;
    const put = (q) => {
      go.style.left = q.x + "px";
      go.style.top = q.y + "px";
      ctx.dt.at = q;
    };
    if (theme) {
      go = ctx.dt.go = U.el("div", "dtGo", KP.E(theme === "pond" ? "🐸" : "🚀"));
      ctx.board.appendChild(go);
      // 숫자를 가리지 않게 가장자리에서 제일 빈 곳에서 기다림
      let best = null,
        far = -1;
      for (let i = 0; i <= 8; i++)
        [[i / 8, 0], [i / 8, 1], [0, i / 8], [1, i / 8]].forEach(([a, b]) => {
          const q = { x: B * 0.45 + a * (W - B * 0.9), y: B * 1.12 + b * (H - B * 1.17) };
          const d = Math.min(...pts.map((z) => U.dist(z.x, z.y, q.x, q.y - B * 0.4)));
          if (d > far) (far = d), (best = q);
        });
      put(best);
    }
    let slips = 0, // 이번 판에 진짜로 센 틀림
      stepSlip = 0; // 지금 번호에서 헛누른 수
    const tapB = async (b, v, p) => {
      if (busy || b.dataset.done) return;
      if (v === step) {
        b.dataset.done = "1";
        stepSlip = 0;
        balloons.forEach((x) => x.classList.remove("help"));
        U.replay(b, "pop");
        if (go) {
          if (theme === "night") {
            // 로켓 그림은 오른쪽 위(45도)를 봄 → 가는 쪽으로 돌림
            const q = ctx.dt.at;
            go.style.transform = "rotate(" + Math.round((Math.atan2(p.y - q.y, p.x - q.x) * 180) / Math.PI + 45) + "deg)";
          } else U.replay(go, "hop");
          put(p);
        }
        A.note(A.SCALE[Math.min(v - 1, A.SCALE.length - 1)], { inst: "bell", dur: 0.6, vol: 0.3 });
        const num = KP.voice.say(String(v));
        if (prev) {
          link(prev, p);
        }
        prev = p;
        step++;
        if (step > n) {
          busy = true;
          ctx.score.add();
          ctx.round++;
          const sess0 = ctx._session;
          const numEnd = Promise.race([num, ctx.wait(1200)]); // 마지막 수를 끝까지 말한 뒤 다음 말
          if (pic) {
            // 마지막 점 → 첫 점으로 선이 닫히고 안이 살짝 칠해짐 + 그 그림이 가운데에 '짠'
            await ctx.wait(350);
            link(p, pts[0]);
            const pg = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
            pg.setAttribute("points", pts.map((q) => q.x.toFixed(1) + "," + q.y.toFixed(1)).join(" "));
            pg.style.setProperty("--pf", pic === "star" ? "#ffd23f" : "#ff7eb9");
            svg.insertBefore(pg, svg.firstChild);
            await Promise.all([ctx.wait(450), numEnd]);
            const xs = pts.map((q) => q.x),
              ys = pts.map((q) => q.y);
            const pe = U.el("div", "dtPic", pic === "star" ? KP.E("⭐") : '<img alt="" src="assets/bubble/heart.webp">');
            pe.style.cssText = "--x:" + (Math.min(...xs) + Math.max(...xs)) / 2 + "px;--y:" + (Math.min(...ys) + Math.max(...ys)) / 2 + "px;--w:" + Math.round(B * 1.3) + "px";
            ctx.board.appendChild(pe);
            A.sfx("sparkle");
            await Promise.race([KP.voice.say(pic === "star" ? "우와! 별이 됐어요!" : "와! 하트가 됐어요!"), ctx.wait(2600)]);
          }
          await Promise.all([ctx.wait(350), numEnd]);
          if (!ctx._active || ctx._session !== sess0) return;
          A.melody(A.SCALE.slice(0, 8).map((x) => [x, 1]), { beat: 0.09, inst: "marimba", vol: 0.2 });
          A.sfx("whoosh");
          const seen = (ctx.seen = ctx.seen || {});
          seen[theme] = (seen[theme] || 0) + 1;
          const long = seen[theme] % 3 === 1; // 무대마다 첫 번째와 그 뒤 세 번에 한 번은 길게
          const nat = (a, b) => (KP.voice._natUrls && KP.voice._natUrls(a) ? a : b);
          const said = KP.voice.say(theme === "night" ? nat("로켓이 별나라로 슝!", "로켓은 우주로 슝!") : theme ? nat("개구리가 연못을 다 건넜어요!", "와아, 성공!") : "풍선이 날아가요! 와아!");
          let ms = 700;
          if (long) ms = show(p);
          else {
            // 짧게: 다 같이 통통 + 한 번 폴짝
            balloons.forEach((x, k) => ctx.after(k * 40, () => U.replay(x, "pop")));
            if (ride) ride.classList.add("yay");
            if (theme === "night") {
              go.style.transform = "rotate(-45deg)";
              put({ x: p.x, y: -B });
            } else if (go) U.replay(go, "hop");
          }
          // 말이 끝날 때까지(최대 3초) 기다리되, 0.4초 뒤부터 새로 콕 누르면 건너뜀
          const sess = ctx._session;
          await new Promise((res) => {
            const end = () => {
              ctx.board.removeEventListener("pointerdown", end);
              if (ctx._active && ctx._session === sess) res(); // 나갔다 다시 들어온 뒤의 누름이 옛 판을 끝내지 않게
            };
            ctx.after(400, () => ctx.board.addEventListener("pointerdown", end));
            Promise.all([ctx.wait(ms), Promise.race([said, ctx.wait(3000)])]).then(end);
          });
          const big = ctx.round % 5 === 0;
          // 1단계 "1부터 5까지 다 했어요!"는 클립 있음. 8·10 은 클립이 없어 말은 자연 음성 "차례차례 잘했어요!"로
          const msg = big ? "{부름} 숫자 박사!" : "1부터 " + n + "까지 다 했어요!";
          const ok = await ctx.win({ big, msg, say: big || n === 5 ? undefined : "차례차례 잘했어요!" });
          if (ok) self.next(ctx);
        } else hint();
      } else {
        // "이건 칠! 오를 찾아요!" — 모두 자연 음성 조각 ("이건 칠!", "오를", "찾아요!")
        // 한 번호에서 처음 것만, 한 판에 2번까지만 진짜 틀림으로 셈 (여러 번 이어 누르다 단계가 뚝 떨어지지 않게)
        const soft = stepSlip > 0 || slips >= 2;
        stepSlip++;
        if (!soft) slips++;
        ctx.miss(b, "이건 " + ctx.SINO[v] + "! " + self.nj(ctx, step, "을/를") + " 찾아요!", { soft });
        if (stepSlip >= 2) U.replay(balloons[step - 1], "help");
      }
    };
    const hint = () => ctx.hint(() => balloons[step - 1], self.nj(ctx, step, "을/를") + " 찾아요!", { answer: true });
    hint();
  },
});

;

/* ==== js/games/smart/feed.js ==== */
/* 동물 먹이 주기 — 배고픈 동물에게 맞는 먹이를 끌어다(또는 톡 눌러) 입에 쏙! (2026-12-25 점토 소풍 식탁으로 화면을 다시 만듦)
   1단계: 동물 1마리, 먹이 3개 / 2단계: 동물 1마리, 먹이 4개 / 3단계: 동물 2마리, 먹이 5개(둘 다 먹여야 끝)
   2단계 판 셋 중 하나는 '두 개 먹이기': 좋아하는 것이 둘인 동물(강아지 뼈다귀+고기 등) — 하나 먹으면 생각 풍선에 남은 먹이, 말 '하나 더!'
   (예전 1단계 먹이 2개는 틀려도 남은 하나가 정답이라 찍어도 열쇠 별이 나왔음 → 보기 3개 이상으로)
   음성: 동물×먹이 조합 문장은 녹음이 없어서 이미 있는 조각("냠냠!" "당근!" "토끼가" "좋아해요!")으로 이어 말함
   - 끌면 동물이 먹이 쪽으로 몸을 기울이고, 가까우면 입을 벌림 → 세 입에 나눠 먹고 냠냠 씹음
   - 톡 누르기: 배고픈 동물이 하나면 바로 날아감. 둘이면 먹이가 들리고, 줄 동물을 누름. 톡으로 틀린 것은 단계·통계에 안 넣음(끌어서 틀린 것만 셈)
   - 첫 판과 세 판에 한 번은 배부른 장면(끄억 / 풍선처럼 둥실 / 덩실덩실), 콕 누르면 건너뜀
   - 그림: 사자·코끼리·토끼 assets/pizza, 강아지·곰 assets/icecream, 나머지 아홉은 assets/feed(<동물>-wait·open·chew·yum·full).
     먹이는 assets/clay 에 없는 것만 assets/feed/f-*.webp. 굽기: tools/out/newgames4/b2-animalplay/(sdf·foods·heads·pose·cloth.py) */
"use strict";
KP.game({
  id: "feed",
  icon: "🥕",
  name: "동물 먹이 주기",
  cat: "smart",
  levels: 3,
  score: "⭐",
  art: "clay",
  setup(ctx) {
    const U = KP.u;
    KP.css("feed", `
      .fd{flex:1;min-height:0;position:relative;overflow:hidden;border-radius:inherit;background:#bfe0ee;user-select:none;-webkit-user-select:none;touch-action:manipulation}
      .fd img{display:block;pointer-events:none;-webkit-user-drag:none}
      .fd-bg{position:absolute;left:0;right:0;top:0;background:url(assets/play-clay/seasons/spring.jpg) 50% 46%/cover}
      .fd.tall .fd-bg{background-size:auto 172%;background-position:4% 34%}
      .fd-bg::after{content:"";position:absolute;inset:0;background:linear-gradient(rgba(255,250,235,.12),rgba(255,248,228,.34))}
      .fd-top{position:absolute;left:0;right:0;bottom:0;background:url(assets/feed/cloth.webp) 50% 0/cover;box-shadow:inset 0 5px 0 rgba(255,253,244,.9),inset 0 9px 7px rgba(40,80,90,.2),0 -5px 9px rgba(60,50,20,.2)}
      .fd-sh{position:absolute;pointer-events:none;background:radial-gradient(closest-side,rgba(40,42,40,.44),rgba(40,42,40,.2) 60%,transparent)}
      /* 동물 */
      .fd-ani{position:absolute;pointer-events:none}
      .fd-pop{position:absolute;inset:0;-webkit-clip-path:inset(-80% -80% 0);clip-path:inset(-80% -80% 0)}
      .fd-pop.free{-webkit-clip-path:none;clip-path:none}
      .fd-pop.np:not(.free){-webkit-clip-path:inset(-80% -80% 5.6%);clip-path:inset(-80% -80% 5.6%)}
      .fd-lean{position:absolute;inset:0;transform-origin:50% 100%;transition:transform .16s ease-out}
      .fd-lean.in{animation:fdIn .46s cubic-bezier(.25,1.45,.5,1) backwards}
      @keyframes fdIn{from{transform:translateY(104%)}}
      .fd-body{position:absolute;inset:0;transform-origin:50% 100%;animation:fdBreath 3.4s ease-in-out infinite}
      @keyframes fdBreath{50%{transform:scale(.993,1.018)}}
      .fd-ani.fly .fd-body{animation:fdHover 1.9s ease-in-out infinite}
      @keyframes fdHover{50%{transform:translateY(-6%) rotate(-2deg)}}
      .fd-body img,.fd-body svg{position:absolute;inset:0;width:100%;height:100%;opacity:0}
      .fd-body img.on,.fd-body.blink svg{opacity:1}
      .fd-hit{position:absolute;pointer-events:auto;cursor:pointer;-webkit-tap-highlight-color:transparent}
      .fd-hit.dropHover{outline:none;background:none;box-shadow:none}
      .fd-name{position:absolute;z-index:2;transform:translateX(-50%);background:#fff7e3;color:#5b3a24;border-radius:14px;padding:3px 14px 2px;line-height:1.25;white-space:nowrap;pointer-events:none;box-shadow:0 4px 0 #dcbd8d,0 7px 7px rgba(40,50,40,.22),inset 0 2px 0 #fff}
      /* 생각 풍선: 크림색 점토 */
      .fd-think{position:absolute;z-index:3;pointer-events:none;border-radius:50%;background:radial-gradient(circle at 36% 28%,#fff 0,#fffaf0 45%,#f4e6cb 100%);box-shadow:0 5px 0 #e3cda6,0 9px 9px rgba(60,50,30,.22);display:flex;align-items:center;justify-content:center;color:#a86a3a;line-height:1;transition:opacity .2s,transform .2s}
      .fd-think::before,.fd-think::after{content:"";position:absolute;border-radius:50%;background:#fff6e4;box-shadow:0 3px 0 #e3cda6}
      .fd-think::before{width:24%;height:24%;left:-9%;bottom:-3%}
      .fd-think::after{width:14%;height:14%;left:-20%;bottom:-13%}
      .fd-think img{width:78%;height:78%;object-fit:contain}
      .fd-think.fdSil img{filter:brightness(0);opacity:.62}
      .fd-think.off{opacity:0;transform:scale(.3)}
      /* 먹이 */
      .fd-dish{position:absolute;pointer-events:none}
      .fd-dish img{position:relative;width:100%}
      .fd-dish .fd-sh{left:4%;right:-7%;bottom:-14%;height:62%}
      .fd-food{position:absolute;border-radius:32%;z-index:4;cursor:pointer;-webkit-tap-highlight-color:transparent}
      .fd-food.dragging{z-index:40}
      .fd-food .im{position:absolute;inset:0;transform-origin:50% 88%}
      .fd-food .im img{width:100%;height:100%;object-fit:contain}
      .fd-food:active .im{transform:scale(1.05,.92)}
      .fd-food.dragging .im{transform:none}
      .fd-food.sel .im{animation:fdSel .7s ease-in-out infinite}
      @keyframes fdSel{0%,100%{transform:translateY(-16%) rotate(-4deg)}50%{transform:translateY(-24%) rotate(4deg)}}
      .fd-food.sel::before{content:"";position:absolute;left:-14%;right:-14%;bottom:-12%;height:58%;border-radius:50%;box-shadow:0 0 0 6px #ffcb2e,0 0 0 10px rgba(255,255,255,.7)}
      .fd-food.eaten{pointer-events:none}
      .fd-fx{position:absolute;left:0;top:0;z-index:45;pointer-events:none}
      .fd-crumb{border-radius:46% 54% 50% 50%;box-shadow:inset -2px -3px 3px rgba(60,20,0,.28),inset 2px 2px 2px rgba(255,255,255,.35)}
      .fd-puff{border-radius:50%;background:radial-gradient(circle at 38% 32%,#fff,#f3efe2 60%,rgba(230,222,200,.75))}
    `);
    const stage = U.el("div", "fd"), bg = U.el("div", "fd-bg"), top = U.el("div", "fd-top");
    stage.append(bg, top);
    ctx.body.appendChild(stage);
    Object.assign(ctx, { stage, bgEl: bg, topEl: top, A: [], F: [] });
    // 2단계 '두 개 먹이기': 동물 이름 → [둘째 먹이 그림, 이름] (이름은 자연 음성 조각이 있는 것만)
    ctx.MORE = { 원숭이: ["🥜", "땅콩"], 강아지: ["🥩", "고기"], 판다: ["🍃", "나뭇잎"], 다람쥐: ["🥜", "땅콩"], 꿀벌: ["🍯", "꿀"], 닭: ["🌾", "풀"], 사자: ["🦴", "뼈다귀"] }; // (코알라는 대나무를 먹지 않아 뺌)
    // 그 동물이 실제로 먹는 것 전부 — 정답이 아닌 것은 보기에서 뺌
    // (예전엔 닭에게 나뭇잎, 고양이에게 고기를 줘도 "안 먹어요"라고 했음: 3단계 판의 83%에 이런 보기가 있었음)
    ctx.EATS = {
      토끼: "🥕🌾🍃🌼🥬🍌🎋", 원숭이: "🍌🥜🌽🍃🥕🌰🌼", 강아지: "🦴🥩🧀🐟🥕🍌🥜🌽", 고양이: "🐟🥩🧀", 판다: "🎋🍃🌾🥕🍌", 다람쥐: "🌰🥜🌽🥕🌼🍃", 소: "🌾🌽🍃🥕🥬🌼🎋",
      꿀벌: "🌼🍯", 곰: "🍯🐟🥩🌰🌽🍌🥕🥜🌾🍃🌼", 쥐: "🧀🌽🌰🥜🌾🥕🍌🌼🍃", 코끼리: "🥜🍌🌾🍃🎋🥕🌽🌼", 닭: "🌽🌾🥜🍃🥕🌼", 사자: "🥩🦴🐟", 코알라: "🍃",
    };
    // 먹이 그림 (모두 점토): 공용 소품 또는 이 놀이 그림
    const C = "assets/clay/", D = "assets/feed/f-";
    ctx.PIC = { "🥕": C + "carrot", "🍌": C + "banana", "🐟": C + "fish", "🌽": C + "ear-of-corn", "🌼": C + "blossom", "⚽": C + "soccer-ball",
      "🦴": D + "bone", "🎋": D + "bamboo", "🌰": D + "nut", "🌾": D + "grass", "🍯": D + "honey", "🧀": D + "cheese", "🥜": D + "peanut", "🥩": D + "meat", "🍃": D + "leaf", "🧦": D + "sock", "👟": D + "shoe", "🧢": D + "cap" };
    ctx.pic = (em) => '<img src="' + ctx.PIC[em] + '.webp" alt="" draggable="false">';
    // 부스러기 색
    ctx.CRUMB = { "🥕": "#f0822c", "🍌": "#f7d34a", "🐟": "#4f93cf", "🌽": "#f7c838", "🌼": "#f8c62e", "🦴": "#f6e8cc", "🎋": "#8cc04a", "🌰": "#8a4a26", "🌾": "#7fb23c", "🍯": "#f9b521", "🧀": "#f7c640", "🥜": "#d3a05c", "🥩": "#d9483a", "🍃": "#6fae3e" };
    /* 동물: f 그림, a 가로/세로, k 키 비율, mouth 입, lid 눈꺼풀 색, line 감은 눈 줄, eyes [x,y,가로 반지름,세로 반지름] — 그림 안 비율. fly = 식탁 위에 떠 있음 */
    const e2 = (list, a) => list.map(([x, y, r]) => [x, y, r, r * a]);
    ctx.WHO = {
      곰: { f: "icecream/bear", k: 1, a: 418 / 480, mouth: [0.5, 0.6], lid: "#b3734f", eyes: e2([[0.316, 0.483, 0.063], [0.689, 0.483, 0.063]], 418 / 480) },
      강아지: { f: "icecream/dog", k: 0.87, a: 480 / 401, mouth: [0.52, 0.53], lid: "#f0ab5e", eyes: e2([[0.386, 0.461, 0.06], [0.665, 0.453, 0.06]], 480 / 401) },
      사자: { f: "pizza/lion", k: 1, a: 433 / 480, mouth: [0.54, 0.6], lid: "#f0b843", eyes: e2([[0.37, 0.53, 0.066], [0.7, 0.495, 0.066]], 433 / 480) },
      코끼리: { f: "pizza/elephant", k: 0.87, a: 480 / 372, mouth: [0.55, 0.57], lid: "#84b0c5", eyes: e2([[0.38, 0.42, 0.06], [0.66, 0.395, 0.06]], 480 / 372) },
      토끼: { f: "pizza/rabbit", k: 1, a: 480 / 475, mouth: [0.55, 0.59], lid: "#f5d2ae", eyes: e2([[0.38, 0.5, 0.068], [0.7, 0.475, 0.068]], 480 / 475) },
      고양이: { f: "feed/cat", k: 0.98, a: 350 / 432, mouth: [0.52, 0.607], lid: "#f3ab32", eyes: [[0.322, 0.431, 0.074, 0.06], [0.715, 0.432, 0.071, 0.06]] },
      판다: { f: "feed/panda", k: 0.98, a: 355 / 423, mouth: [0.526, 0.603], lid: "#2f2e31", line: "#f3e3cb", eyes: [[0.316, 0.418, 0.071, 0.059], [0.736, 0.418, 0.071, 0.059]] },
      원숭이: { f: "feed/monkey", k: 0.98, a: 415 / 403, mouth: [0.509, 0.583], lid: "#eeb06c", eyes: [[0.374, 0.448, 0.048, 0.053], [0.649, 0.448, 0.048, 0.053]] },
      코알라: { f: "feed/koala", k: 0.95, a: 435 / 387, mouth: [0.503, 0.638], lid: "#9a9395", eyes: [[0.348, 0.411, 0.048, 0.058], [0.657, 0.407, 0.048, 0.058]] },
      소: { f: "feed/cow", k: 1, a: 404 / 439, mouth: [0.517, 0.664], lid: "#ece2d2", eyes: [[0.367, 0.381, 0.054, 0.058], [0.672, 0.381, 0.054, 0.058]] },
      쥐: { f: "feed/mouse", k: 0.94, a: 401 / 435, mouth: [0.5, 0.633], lid: "#a7a5b0", eyes: [[0.35, 0.441, 0.056, 0.058], [0.652, 0.441, 0.056, 0.058]] },
      다람쥐: { f: "feed/squirrel", k: 0.98, a: 421 / 418, mouth: [0.394, 0.568], lid: "#b0602b", eyes: [[0.242, 0.374, 0.064, 0.074], [0.543, 0.374, 0.064, 0.074]] },
      닭: { f: "feed/chicken", k: 1, a: 412 / 471, mouth: [0.505, 0.639], lid: "#ece4d6", eyes: [[0.328, 0.461, 0.066, 0.066], [0.689, 0.461, 0.063, 0.066]] },
      꿀벌: { f: "feed/bee", k: 0.74, a: 432 / 389, mouth: [0.16, 0.73], lid: "#f3bb1c", fly: 1, eyes: [[0.088, 0.586, 0.03, 0.046], [0.252, 0.617, 0.035, 0.049]] },
    };
    this.stageKit(ctx);
    // 먹이가 아닌 엉뚱한 것 (웃음 + 보기 채우기): FEED 와 같은 모양
    ctx.SILLY = [["", "", "⚽", "공"], ["", "", "🧦", "양말"], ["", "", "👟", "신발"], ["", "", "🧢", "모자"]];
    // [동물, 이름, 먹이, 먹이 이름]
    ctx.FEED = [
      ["🐰", "토끼", "🥕", "당근"], ["🐵", "원숭이", "🍌", "바나나"], ["🐶", "강아지", "🦴", "뼈다귀"],
      ["🐱", "고양이", "🐟", "생선"], ["🐼", "판다", "🎋", "대나무"], ["🐿️", "다람쥐", "🌰", "밤"],
      ["🐮", "소", "🌾", "풀"], ["🐝", "꿀벌", "🌼", "꽃"], ["🐻", "곰", "🍯", "꿀"], ["🐭", "쥐", "🧀", "치즈"],
      ["🐘", "코끼리", "🥜", "땅콩"], ["🐔", "닭", "🌽", "옥수수"], ["🦁", "사자", "🥩", "고기"], ["🐨", "코알라", "🍃", "나뭇잎"],
    ];
    ctx.round = 0;
  },
  start(ctx) {
    ctx.round = 0;
    ctx.gagN = KP.u.rand(3);
    this.blink(ctx);
    this.next(ctx);
  },
  stop(ctx) {
    ctx.turn = (ctx.turn || 0) + 1;
  },
  /* ---------- 화면 도구: 자리·표정·움직임 ---------- */
  stageKit(ctx) {
    const U = KP.u,
      { stage } = ctx;
    const place = (el, x, y, w, h) => Object.assign(el.style, { left: x + "px", top: y + "px", width: w + "px", height: h + "px" });
    ctx.layout = () => {
      const W = stage.clientWidth, H = stage.clientHeight, n = ctx.A.length, m = ctx.F.length;
      if (!W || !H) return;
      const tall = W / H < 1.05, low = H < 330;
      stage.classList.toggle("tall", tall);
      const edge = Math.round(H * (tall ? (n === 2 ? 0.4 : 0.42) : low ? 0.56 : 0.53));
      ctx.bgEl.style.height = edge + 8 + "px";
      ctx.topEl.style.top = edge + "px";
      const fs = U.clamp(Math.min(W, H * 1.5) * 0.03, 15, 26);
      // 동물: 앞발이 식탁에 살짝 올라옴
      const colW = Math.min(W / n, H * 0.95), sit = edge * 0.06;
      const ah = Math.min(edge * 0.95, (colW * (n === 1 ? 0.62 : tall ? 0.95 : 0.72)) / 1.05);
      ctx.ah = ah;
      ctx.A.forEach((a, i) => {
        const w = a.w, h = ah * w.k, cx = n === 1 ? W / 2 - (tall ? W * 0.06 : 0) : W / 2 + (i - 0.5) * colW * (tall ? 1 : 0.98) - (tall ? 6 : 0), y = edge + sit - h - (w.fly ? ah * 0.12 : 0);
        a.cx = cx;
        a.h = h;
        place(a.el, cx - (h * w.a) / 2, y, h * w.a, h);
        place(a.hit, cx - (h * w.a) / 2, y, h * w.a, h);
        place(a.sh, cx - h * w.a * (w.fly ? 0.3 : 0.44), edge + sit - h * (w.fly ? 0.03 : 0.065), h * w.a * (w.fly ? 0.66 : 0.95), h * 0.12);
        Object.assign(a.name.style, { left: cx + "px", top: edge + sit + (low ? 1 : fs * 0.35) + "px", fontSize: fs + "px" });
        const t = ah * (n === 1 ? 0.42 : 0.36), tx = Math.min(cx + (h * w.a) / 2 - t * (n === 1 ? 0.02 : tall ? 0.42 : 0.2), n === 2 && !i && tall ? W / 2 - t * 0.9 : W - t - 6);
        if (tall && n === 2) place(a.think, cx - t * 0.1, Math.max(6, edge + sit - ah * 1.0 - t * 1.02), t, t); // 폰 세로 두 마리: 머리 위
        else place(a.think, tx, Math.max(6, edge + sit - ah * 1.0), t, t);
        a.think.style.fontSize = t * 0.62 + "px";
      });
      // 먹이 접시: 세로 화면은 두세 개씩 줄, 가로 화면은 한 줄
      const y0 = edge + sit + fs * (low ? 1.5 : 2.1), rows = tall ? (m <= 3 ? [2, 1] : m === 4 ? [2, 2] : [3, 2]) : [m];
      const most = Math.max(...rows), rh = (H - y0 - 6) / rows.length;
      const fz = Math.min((rh * 0.86) / 1.12, (Math.min(W, H * 2.3) / most) * 0.7, 210);
      let k = 0;
      rows.forEach((c, r) => {
        const cw = Math.min(W / most, fz * 1.75);
        for (let j = 0; j < c && k < m; j++, k++) {
          const f = ctx.F[k], cx = W / 2 + (j - (c - 1) / 2) * cw, by = y0 + rh * r + rh * 0.5 + fz * 0.56, dw = fz * 1.26;
          place(f.dish, cx - dw / 2, by - dw * 0.45, dw, dw * 0.57);
          place(f.el, cx - fz / 2, by - fz * 1.13, fz, fz);
        }
      });
    };
    if (window.ResizeObserver) new ResizeObserver(ctx.layout).observe(stage);
    else window.addEventListener("resize", ctx.layout);
    ctx.pose = (a, p) => {
      U.$$("img", a.body).forEach((im) => im.classList.toggle("on", im.dataset.p === p));
      a.body.classList.remove("blink");
      a.popEl.classList.toggle("np", !a.w.f.startsWith("feed/") && (p === "yum" || p === "full")); // 앞발을 식탁에서 뗀 그림은 식탁 뒤로
      a.pose = p;
    };
    ctx.spot = (el, fx = 0.5, fy = 0.5) => {
      const r = el.getBoundingClientRect(), o = stage.getBoundingClientRect();
      return [r.left - o.left + r.width * fx, r.top - o.top + r.height * fy];
    };
    // 입 자리: 움직이는 중에도 흔들리지 않게 놓인 자리(el)로 셈
    ctx.mouthOf = (a) => ctx.spot(a.el, a.w.mouth[0], a.w.mouth[1]);
    ctx.fx = (el, size, frames, opt) => {
      el.classList.add("fd-fx");
      Object.assign(el.style, { width: size + "px", height: size + "px", marginLeft: -size / 2 + "px", marginTop: -size / 2 + "px" });
      stage.appendChild(el);
      const end = () => el.remove();
      if (el.animate) el.animate(frames, Object.assign({ duration: 600, fill: "forwards" }, opt)).onfinish = end;
      else end();
    };
    ctx.at = (x, y, s = 1, r = 0) => `translate(${x}px,${y}px) scale(${s}) rotate(${r}deg)`;
    /** 손가락(먹이)이 있는 쪽으로 몸을 기울이고, 가까우면 입을 벌림. x == null → 제자리 */
    ctx.look = (x, y) => {
      for (const a of ctx.A) {
        if (a.full || a.eating) continue;
        if (x == null) {
          a.lean.style.transform = "";
          ctx.pose(a, "wait");
          continue;
        }
        const [mx, my] = ctx.mouthOf(a), d = Math.hypot(x - mx, y - my), t = U.clamp((x - mx) / (ctx.ah * 1.4), -1, 1), near = d < ctx.ah * 1.05;
        a.lean.style.transform = `translateX(${t * 5}%) rotate(${t * 7}deg) scale(${near ? "1.05,1.04" : "1.01,.985"})`;
        const p = near ? "open" : "wait";
        if (a.pose !== p) ctx.pose(a, p);
      }
    };
    // 배부른 장면은 콕 누르면 건너뜀
    stage.addEventListener("pointerdown", () => ctx.skip && ctx.skip());
  },
  blink(ctx) {
    ctx.after(KP.u.randf(2600, 5200), () => {
      const a = ctx.A.length && KP.u.pick(ctx.A);
      if (a && a.pose === "wait") {
        a.body.classList.add("blink");
        ctx.after(140, () => a.body.classList.remove("blink"));
      }
      this.blink(ctx);
    });
  },
  makeAnimal(ctx, name) {
    const U = KP.u, w = ctx.WHO[name], vh = 100 / w.a;
    const el = U.el("div", "fd-ani" + (w.fly ? " fly" : ""), '<div class="fd-pop"><div class="fd-lean in"><div class="fd-body"></div></div></div>');
    const a = { name0: name, w, el, popEl: el.firstChild, lean: el.querySelector(".fd-lean"), body: el.querySelector(".fd-body"), sh: U.el("div", "fd-sh"), hit: U.el("div", "fd-hit"), name: U.el("div", "fd-name", name), think: U.el("div", "fd-think", "?"), need: 1, seq: 0 };
    a.hit.dataset.drop = name;
    a.imgs = ["wait", "open", "chew", "yum", "full"].map((p) => {
      const im = U.el("img");
      im.src = "assets/" + w.f + "-" + p + ".webp";
      im.alt = "";
      im.dataset.p = p;
      a.body.appendChild(im);
      return im;
    });
    a.body.insertAdjacentHTML("beforeend", '<svg viewBox="0 0 100 ' + vh + '">' + w.eyes.map(([x, y, rx, ry]) => {
      const X = x * 100, Y = y * vh, q = rx * 100, h = ry * vh;
      return '<ellipse cx="' + X + '" cy="' + Y + '" rx="' + q * 1.12 + '" ry="' + h * 1.18 + '" fill="' + w.lid + '"/><path d="M' + (X - q * 0.9) + " " + (Y + h * 0.1) + " Q" + X + " " + (Y + h * 1.1) + " " + (X + q * 0.9) + " " + (Y + h * 0.1) + '" fill="none" stroke="' + (w.line || "#4a2c20") + '" stroke-width="' + q * 0.24 + '" stroke-linecap="round"/>';
    }).join("") + "</svg>");
    ctx.pose(a, "wait");
    return a;
  },
  async next(ctx) {
    const U = KP.u;
    const lv = ctx.level;
    const self = this;
    const turn = (ctx.turn = (ctx.turn || 0) + 1);
    const nAni = lv === 3 ? 2 : 1;
    const nFood = [3, 4, 5][lv - 1];
    // 2단계: 판 셋 중 하나는 한 동물에게 좋아하는 것 두 개
    if (lv === 2) ctx.l2 = (ctx.l2 || 0) + 1;
    const two = lv === 2 && ctx.l2 % 3 === 0;
    let pool = ctx.FEED.filter((f) => f !== ctx.last && (!two || ctx.MORE[f[1]]));
    // 3단계: 한 동물의 정답이 다른 동물도 먹는 것이면 다시 고름 (곰·고양이와 생선처럼 답이 둘이 되지 않게)
    const eats = (a, em) => ctx.EATS[a[1]].includes(em);
    let ani;
    do ani = U.sample(pool, nAni);
    while (nAni === 2 && (eats(ani[0], ani[1][2]) || eats(ani[1], ani[0][2])));
    ctx.last = ani[0];
    // 두 번째 먹이: [동물 그림, 동물 이름, 먹이 그림, 먹이 이름] 모양으로 만들어 같은 길로 끌기
    const extra = two ? [ani[0][0], ani[0][1], ctx.MORE[ani[0][1]][0], ctx.MORE[ani[0][1]][1]] : null;
    // 보기 먹이: 이번 동물들이 (함께) 먹는 것은 빼기 → 헷갈리는 정답 없음
    const ok = (f) => !ani.some((a) => eats(a, f[2])) && (!extra || f[2] !== extra[2]);
    const nD = nFood - nAni - (extra ? 1 : 0);
    // 판 셋 중 하나쯤은 엉뚱한 것(양말·공)도 하나 섞임. 진짜 먹이가 모자랄 때도 채움
    const wild = U.sample(ctx.FEED.filter((f) => !ani.includes(f) && ok(f)), U.rand(3) === 0 ? nD - 1 : nD);
    const distract = wild.concat(U.sample(ctx.SILLY, nD - wild.length));
    const foods = U.shuffle([...ani, ...(extra ? [extra] : []), ...distract]);
    // 그림을 미리 풀어 두고 차림 (여는 순간 멈칫하지 않게)
    const A = ani.map((a) => self.makeAnimal(ctx, a[1]));
    const F = foods.map((f) => {
      const el = U.el("div", "fd-food", '<div class="im">' + ctx.pic(f[2]) + "</div>");
      return { f, el, im: el.firstChild, dish: U.el("div", "fd-dish", '<div class="fd-sh"></div><img src="assets/play-clay/table/dish.webp" alt="" draggable="false">') };
    });
    const imgs = A.flatMap((a) => a.imgs).concat(F.map((o) => o.im.querySelector("img")));
    await Promise.race([Promise.all(imgs.map((im) => im.decode().catch(() => 0))), new Promise((r) => setTimeout(r, 2500))]);
    if (turn !== ctx.turn || !ctx._active) return;
    U.$$(".fd-ani,.fd-sh,.fd-hit,.fd-name,.fd-think,.fd-dish,.fd-food,.fd-fx", ctx.stage).forEach((e) => e.remove());
    ctx.A = A;
    ctx.F = F;
    A.forEach((a) => ctx.stage.append(a.sh, a.el, a.hit, a.name, a.think));
    F.forEach((o) => ctx.stage.append(o.dish, o.el));
    ctx.layout();
    F.forEach((o, i) => [o.el, o.dish].forEach((e) => e.animate && e.animate([{ transform: "scale(.2)", opacity: 0 }, { transform: "scale(1.08,.93)", opacity: 1, offset: 0.7 }, { transform: "none" }], { duration: 340, delay: 160 + i * 70, fill: "backwards", easing: "ease-out" })));
    const who = ani.map((a, i) => (i < ani.length - 1 ? U.josa(a[1], "이랑/랑") : a[1])).join(" "); // 곰이랑 토끼
    const ask = nAni === 1 && !extra ? U.josa(ani[0][1], "이/가") + " 배고파요! 맛있는 걸 끌어서 입에 쏙 넣어 줘요!" : nAni === 1 ? U.josa(ani[0][1], "이/가") + " 배고파요! 좋아하는 걸 하나씩 먹여 줘요!" : U.josa(who, "이/가") + " 배고파요! 좋아하는 걸 하나씩 먹여 줘요!";
    // 음성: "곰이랑" 녹음이 없어 "곰 하고 토끼가"(이미 있는 조각)로
    const tail = nAni === 1 && !extra ? " 배고파요! 맛있는 걸 끌어서 입에 쏙 넣어 줘요!" : " 배고파요! 좋아하는 걸 하나씩 먹여 줘요!"; // 두 개 먹이기 판은 '하나씩'
    const askV = nAni === 1 ? [ask, ani[0][1] + "!" + tail] : [ask, ani[0][1] + " 하고 " + U.josa(ani[1][1], "이/가") + tail, ani[0][1] + " 하고 " + ani[1][1] + "!" + tail];
    ctx.say("🍽️ " + ask, self.nat(...askV));
    KP.audio.tone(160, { to: 90, dur: 0.35, type: "triangle", vol: 0.18, when: 0.2 });
    let left = nAni + (extra ? 1 : 0),
      flying = false, // 톡 눌러 날아가는 중
      sel = null, // 3단계: 들고 있는 먹이
      tapNo = 0; // 톡 눌러 틀린 횟수
    if (extra) A[0].need = 2;
    const pickUp = (o) => {
      if (sel) sel.el.classList.remove("sel");
      sel = o;
      if (o) o.el.classList.add("sel");
      A.forEach((a) => !a.full && !a.eating && ctx.pose(a, o ? "open" : "wait"));
    };
    const isFood = (a, o) => o.f[1] === a.name0;
    const gone = () => turn !== ctx.turn || !ctx._active;
    /** 먹이가 (지금 자리에서) 동물 입으로 포물선 */
    const toMouth = (a, o, ms) => {
      const [mx, my] = ctx.mouthOf(a), [x, y] = ctx.spot(o.im), dx = mx - x, dy = my - y, S = Math.min(1, (ctx.ah * 0.42) / o.el.offsetWidth);
      const to = `translate(${dx}px,${dy}px) scale(${S})`;
      o.im.style.transformOrigin = "50% 50%";
      if (o.im.animate) o.im.animate([{ transform: "none" }, { transform: `translate(${dx * 0.5}px,${Math.min(dy, 0) * 0.62 - (ms > 200 ? ctx.ah * 0.16 : 0)}px) scale(${(1 + S) / 2 + 0.06}) rotate(${ms > 200 ? 14 : 0}deg)`, offset: 0.5 }, { transform: to }], { duration: ms, easing: "ease-in-out", fill: "forwards" });
      return { to, dx, dy, S };
    };
    const fed = (a, o, ms) => {
      o.drag.lock();
      o.el.dataset.done = "1";
      o.el.classList.add("eaten");
      o.el.style.zIndex = 41;
      a.need--;
      left--;
      const last = left === 0;
      const p = self.eat(ctx, a, o, toMouth(a, o, ms), ms, a.need > 0);
      if (last) done(p, a);
      else hint();
    };
    /** tap: 톡 눌러서 틀린 것 — 예전에는 톡이 아무 일도 안 했으므로 단계·힘든 판·통계의 틀림에는 넣지 않음(noLevel: 도움은 빨리, 열쇠 별만 없음). 끌어서 틀린 것은 예전 그대로 */
    const no = (a, o, tap) => {
      const { f } = o;
      self.meh(ctx, a, ctx.SILLY.includes(f));
      self.clue(ctx, a, F.find((x) => isFood(a, x) && !x.el.dataset.done));
      const m = U.josa(a.name0, "은/는") + " " + U.josa(f[3], "을/를") + " 안 먹어요. 다른 걸 찾아봐요!";
      ctx.miss(null, self.nat(m, f[3] + "! " + U.josa(a.name0, "은/는") + " 이건 안 먹어요. 다른 걸 찾아봐요!", f[3] + "! 이건 안 먹어요. 다른 걸 찾아봐요!"), tap ? { noLevel: true } : undefined);
    };
    /** 톡 눌러서 주기: 입까지 날아가고, 안 먹는 것이면 톡 뱉어 접시로 돌아옴 */
    const throwTo = async (a, o) => {
      pickUp(null);
      ctx.pose(a, "open");
      KP.audio.sfx("whoosh");
      if (isFood(a, o)) {
        flying = true;
        fed(a, o, 380);
        await ctx.wait(400);
        flying = false;
        return;
      }
      flying = true;
      o.el.style.zIndex = 41;
      const { to } = toMouth(a, o, 340);
      await ctx.wait(350);
      if (gone()) return;
      tapNo++;
      no(a, o, true);
      if (o.im.animate) {
        o.im.getAnimations().forEach((x) => x.cancel());
        const [x, y] = [0, -ctx.ah * 0.3];
        o.im.animate([{ transform: to }, { transform: `translate(${x}px,${y}px) scale(1.05) rotate(200deg)`, offset: 0.55 }, { transform: "rotate(360deg)", offset: 0.82 }, { transform: "rotate(360deg) scale(1.1,.86)", offset: 0.9 }, { transform: "rotate(360deg)" }], { duration: 480, easing: "ease-in-out" });
      }
      await ctx.wait(480);
      o.el.style.zIndex = "";
      o.im.style.transformOrigin = "";
      flying = false;
    };
    F.forEach((o) => {
      const { f, el } = o;
      if (ani.includes(f) || f === extra) el.dataset.go = f[1];
      let sx = 0, sy = 0, down = false, far = false;
      o.drag = KP.drag(el, {
        targets: () => A.filter((a) => !a.full).map((a) => a.hit),
        accept: (t) => t.dataset.drop === f[1],
        pad: 20,
        snap: false,
        onMove: (x, y) => {
          if (Math.hypot(x - sx, y - sy) < 14 && !far) return;
          if (!far && sel) pickUp(null);
          far = true;
          const r = ctx.stage.getBoundingClientRect();
          ctx.look(x - r.left, y - r.top);
        },
        onReject: (t) => {
          if (!far) return; // 톡 누른 것은 아래 pointerup 이 처리
          no(A.find((a) => a.hit === t), o);
        },
        onDrop: (t) => {
          if (!t || !far) return;
          el.style.transition = "";
          el.style.transform = el.style.transform.replace(/ ?scale\([^)]*\)/, "");
          A.forEach((a) => (a.lean.style.transform = ""));
          fed(A.find((a) => a.hit === t), o, 130);
        },
      });
      el.addEventListener("pointerdown", (e) => {
        if (down) return;
        down = e.pointerId;
        far = false;
        sx = e.clientX;
        sy = e.clientY;
      });
      const up = (e) => {
        if (e.pointerId !== down) return;
        down = false;
        if (far) return ctx.look(null);
        if (e.type === "pointercancel" || flying || el.dataset.done || gone()) return;
        const hungry = A.filter((a) => !a.full);
        if (hungry.length === 1) throwTo(hungry[0], o);
        else if (hungry.length > 1) {
          // 두 마리: 먹이를 들고 누구에게 줄지 기다림
          pickUp(sel === o ? null : o);
          if (sel) KP.voice.say(f[3] + "!");
        }
      };
      el.addEventListener("pointerup", up);
      el.addEventListener("pointercancel", up);
    });
    A.forEach((a) =>
      ctx.tap(a.hit, () => {
        if (flying || a.full || gone()) return;
        if (sel) return throwTo(a, sel);
        // 먹이 없이 누르면: 입을 아 벌리고 생각 풍선이 콩
        if (a.eating) return;
        KP.audio.sfx("boing");
        ctx.pose(a, "open");
        U.replay(a.think, "pop");
        const s = a.seq;
        ctx.after(450, () => a.seq === s && !a.full && ctx.pose(a, sel ? "open" : "wait"));
      })
    );
    const hint = () => ctx.hint(() => (F.find((o) => o.el.dataset.go && !o.el.dataset.done) || {}).el, "먹이를 끌어서 동물 입에 쏙 넣어 줘요!", { answer: true });
    ctx.foodEls = F.map((o) => o.el); // 점검용
    hint();
    const done = async (eaten, a) => {
      ctx.hint(null);
      ctx.score.add();
      ctx.round++;
      await eaten;
      for (let i = 0; i < 25 && !gone() && KP.voice.busy(); i++) await ctx.wait(80); // 소리 파일을 처음 받을 때는 말이 늦게 시작함
      if (gone()) return;
      if (ctx.round % 3 === 1) await self.gag(ctx, a);
      if (gone()) return;
      const big = ctx.round % 5 === 0;
      // 톡으로 두 번 넘게 틀린(이것저것 눌러 본) 판은 단계를 올리지도 내리지도 않음 — 끌어서 틀린 판과 같은 기준(2번)으로 '연속 성공'에서만 뺌
      const okk = await ctx.win({ big, msg: big ? "{부름} 먹이 주기 대장!" : "배불러요! 고마워요!", noLevel: tapNo >= 2 });
      if (okk) self.next(ctx);
    };
  },
  /** 같은 뜻 문장들 중 자연 음성(이미 녹음된 조각)으로 말할 수 있는 첫 문장, 없으면 첫 문장(기기 목소리) */
  nat(...list) {
    const N = KP.voice._natUrls;
    return (N && list.find((t) => N(t))) || list[0];
  },
  /** 틀렸을 때 도움: 생각 풍선의 "?"가 첫 번엔 먹이 그림자, 두 번째엔 먹이 그림으로 (글·말 없이도 알 수 있게) */
  clue(ctx, a, o) {
    if (!o) return;
    a.no = (a.no || 0) + 1;
    a.think.classList.toggle("fdSil", a.no < 2);
    a.think.innerHTML = ctx.pic(o.f[2]);
    KP.u.replay(a.think, "pop");
  },
  /** 안 먹는 것: 시큰둥한 얼굴로 도리도리 */
  meh(ctx, a, silly) {
    const s = ++a.seq;
    a.eating = true;
    a.lean.style.transform = "";
    ctx.pose(a, "full");
    if (silly) KP.audio.sfx("boing");
    if (a.lean.animate) a.lean.animate([0, -7, 7, -7, 6, -3, 0].map((d) => ({ transform: `translateX(${d * 0.7}%) rotate(${d}deg)` })), { duration: 760, easing: "ease-in-out" });
    ctx.after(1000, () => {
      if (a.seq !== s) return;
      a.eating = false;
      ctx.pose(a, "wait");
    });
  },
  /** 먹이가 입에 닿은 뒤 세 입에 나눠 먹고 씹기. 다 씹고 말도 끝나면 resolve */
  async eat(ctx, a, o, m, ms, more) {
    const U = KP.u, Au = KP.audio, { f } = o, seq = ++a.seq, now = () => a.seq === seq && ctx._active;
    a.no = 0;
    a.eating = true;
    if (!more) a.full = true;
    a.think.classList.remove("fdSil");
    if (!more) a.think.classList.add("off");
    else {
      // 아직 하나 더: 생각 풍선이 남은 먹이 그림으로 (두 개 먹이기 판)
      const m2 = ctx.MORE[f[1]], main = ctx.FEED.find((x) => x[1] === f[1]);
      a.think.innerHTML = ctx.pic(f[2] === main[2] ? m2[0] : main[2]);
      U.replay(a.think, "pop");
    }
    ctx.pose(a, "open");
    await ctx.wait(ms);
    if (!ctx._active) return;
    const t = "냠냠! " + U.josa(f[1], "은/는") + " " + U.josa(f[3], "을/를") + " 좋아해요!";
    const said = KP.voice.say(this.nat(t, "냠냠! " + f[3] + "! " + U.josa(f[1], "이/가") + " 좋아해요!", "냠냠! " + f[3] + "! " + f[1] + "! 좋아해요!"));
    // 말이 끝나면 "하나 더!" — 그새 두 번째 먹이까지 먹였으면(full) 말하지 않음(뒤 '냠냠' 말을 끊고 틀린 말이 나왔음)
    if (more) Promise.resolve(said).then(() => ctx._active && a.el.isConnected && !a.full && KP.voice.say("하나 더!"));
    const bite = (k) => a.body.animate && a.body.animate([{ transform: "none" }, { transform: `scale(${1 + 0.08 * k},${1 - 0.09 * k})` }, { transform: `scale(${1 - 0.02 * k},${1 + 0.03 * k})` }, { transform: "none" }], { duration: 210 });
    const sizes = [0.7, 0.4, 0];
    for (let i = 0; i < 3; i++) {
      Au.noise({ bp: 700 + i * 90, q: 1.5, dur: 0.09, vol: 0.22 });
      const z = m.S * sizes[i], to = `translate(${m.dx}px,${m.dy + ctx.ah * 0.02 * i}px) scale(${z}) rotate(${i * 9}deg)`;
      if (o.im.animate) o.im.animate([{ transform: to }], { duration: 70, fill: "forwards" });
      if (i === 2) o.el.style.visibility = "hidden";
      this.crumbs(ctx, a, f, 4);
      if (now()) {
        ctx.pose(a, "chew");
        bite(1);
      }
      await ctx.wait(130);
      if (i < 2 && now()) ctx.pose(a, "open");
      await ctx.wait(i < 2 ? 90 : 60);
      if (!ctx._active) return;
    }
    // 우물우물
    for (let i = 0; i < 3 && now(); i++) {
      bite(0.7);
      Au.noise({ bp: 520, q: 1.6, dur: 0.07, vol: 0.12 });
      if (i === 1) this.crumbs(ctx, a, f, 2);
      await ctx.wait(230);
    }
    if (now()) {
      ctx.pose(a, "yum");
      Au.sfx("good");
      this.hearts(ctx, a);
      if (more)
        ctx.after(700, () => {
          if (!now()) return;
          a.eating = false;
          ctx.pose(a, "wait");
        });
    }
    // 말을 끝까지 듣고 다음으로
    await Promise.all([said, ctx.wait(500)]);
  },
  crumbs(ctx, a, f, n) {
    const U = KP.u, [x, y] = ctx.mouthOf(a), h = ctx.ah;
    for (let i = 0; i < n; i++) {
      const c = U.el("i", "fd-crumb"), dx = U.randf(-0.34, 0.34) * h, z = U.randf(0.035, 0.075) * h, r = U.randf(-200, 200), up = U.randf(0.06, 0.18) * h;
      c.style.background = ctx.CRUMB[f[2]] || "#e0b070";
      ctx.fx(c, z, [{ transform: ctx.at(x, y, 1) }, { transform: ctx.at(x + dx * 0.55, y - up, 1, r * 0.5), offset: 0.35, easing: "ease-in" }, { transform: ctx.at(x + dx, y + h * 0.42, 1, r), opacity: 1, offset: 0.85 }, { transform: ctx.at(x + dx * 1.05, y + h * 0.42, 0.7, r), opacity: 0 }], { duration: U.randf(480, 700) });
    }
  },
  hearts(ctx, a) {
    const U = KP.u, h = ctx.ah;
    for (let i = 0; i < 4; i++)
      ctx.after(i * 110, () => {
        const [x, y] = ctx.spot(a.el, 0.14 + 0.24 * i, 0.22), im = U.el("img");
        im.src = "assets/icecream/heart.webp";
        im.alt = "";
        ctx.fx(im, h * 0.17, [{ transform: ctx.at(x, y, 0.3), opacity: 1 }, { transform: ctx.at(x + U.randf(-14, 14), y - h * 0.42, 1.1, U.randf(-20, 20)), opacity: 0 }], { duration: 1050, easing: "ease-out" });
      });
  },
  /** 배부른 순간 (첫 판, 그 뒤 세 판에 한 번) — 콕 누르면 건너뜀 */
  async gag(ctx, a) {
    const U = KP.u, Au = KP.audio;
    let over = false, skip;
    const stopP = new Promise((r) => (skip = r));
    ctx.skip = () => {
      over = true;
      skip();
    };
    const wait = (ms) => Promise.race([ctx.wait(ms), stopP]);
    const go = () => !over && ctx._active;
    const anims = [], run = (el, fr, op) => el.animate && anims.push(el.animate(fr, op));
    const rest = ctx.F.filter((o) => !o.el.dataset.done);
    const hop = (up, delay = 0) => rest.forEach((o, i) => run(o.im, [{ transform: "none" }, { transform: `translateY(${-up}%) rotate(${i % 2 ? 9 : -9}deg)`, offset: 0.4 }, { transform: "scale(1.08,.88)", offset: 0.8 }, { transform: "none" }], { duration: 380, delay }));
    const full = a.w.f.startsWith("feed/") ? "chew" : "full";
    const others = ctx.A.filter((x) => x !== a);
    ctx.gagN = (ctx.gagN + 1) % 3;
    const h = ctx.ah;
    if (ctx.gagN === 0) {
      // 끄억! 배가 빵빵해졌다가 트림 → 접시 위 먹이가 깜짝 뜀
      ctx.pose(a, full);
      run(a.lean, [{ transform: "none" }, { transform: "scale(1.14,1.02)" }, { transform: "scale(1.17,.98)" }], { duration: 620, easing: "ease-out", fill: "forwards" });
      Au.tone(150, { to: 330, dur: 0.55, vol: 0.13, type: "sine" });
      await wait(680);
      if (go()) {
        ctx.pose(a, "open");
        KP.voice.say("꺼억!");
        run(a.lean, [{ transform: "scale(1.17,.98)" }, { transform: "scale(.92,1.1)", offset: 0.3 }, { transform: "scale(1.04,.97)", offset: 0.65 }, { transform: "none" }], { duration: 560, fill: "forwards" });
        const [x, y] = ctx.mouthOf(a);
        for (let i = 0; i < 6; i++) {
          const t = U.randf(-0.5, 0.5) + (i % 2 ? 0 : Math.PI);
          ctx.fx(U.el("i", "fd-puff"), h * U.randf(0.12, 0.2), [{ transform: ctx.at(x, y, 0.3), opacity: 0.95 }, { transform: ctx.at(x + Math.cos(t) * h * 0.6, y + Math.sin(t) * h * 0.4 - h * 0.1, 1.5), opacity: 0 }], { duration: 780, delay: i * 35, easing: "ease-out" });
        }
        hop(46, 60);
        others.forEach((o) => ctx.pose(o, "open"));
        await wait(1000);
      }
    } else if (ctx.gagN === 1) {
      // 풍선처럼 빵빵 → 둥실 떠올랐다가 뿌우웅 내려앉음
      a.popEl.classList.add("free");
      ctx.pose(a, full);
      const up = Math.min(h * 0.24, Math.max(0, parseFloat(a.el.style.top)) + h * 0.07);
      run(a.lean, [{ transform: "none" }, { transform: "scale(1.2,1.06)", offset: 0.3 }, { transform: `translateY(${-up}px) scale(1.2,1.06) rotate(-5deg)`, offset: 0.62 }, { transform: `translateY(${-up * 0.85}px) scale(1.2,1.06) rotate(5deg)` }], { duration: 1250, easing: "ease-in-out", fill: "forwards" });
      run(a.sh, [{ transform: "none" }, { transform: "scale(.6)", opacity: 0.4 }], { duration: 1200, fill: "forwards" });
      Au.tone(220, { to: 520, dur: 1.1, vol: 0.1, type: "sine" });
      others.forEach((o) => ctx.pose(o, "open"));
      await wait(1280);
      if (go()) {
        ctx.pose(a, "open");
        Au.tone(420, { to: 120, dur: 0.5, vol: 0.14, type: "triangle" });
        run(a.lean, [{ transform: `translateY(${-up * 0.85}px) scale(1.2,1.06) rotate(5deg)` }, { transform: `translate(-7%,${-up}px) scale(1.05) rotate(-9deg)`, offset: 0.25 }, { transform: `translate(6%,${-up * 0.6}px) rotate(8deg)`, offset: 0.5 }, { transform: "scale(1.16,.8)", offset: 0.74 }, { transform: "scale(.96,1.05)", offset: 0.88 }, { transform: "none" }], { duration: 760, fill: "forwards" });
        run(a.sh, [{ transform: "scale(.6)", opacity: 0.4 }, { transform: "none", opacity: 1 }], { duration: 520, fill: "forwards" });
        ctx.after(540, () => go() && (Au.sfx("drop"), hop(38)));
        await wait(860);
      }
    } else {
      // 덩실덩실: 먹이들도 박자에 맞춰 콩콩
      for (const [i, n] of ["C5", "E5", "G5", "E5", "C6"].entries()) {
        if (!go()) break;
        ctx.A.forEach((x) => {
          ctx.pose(x, i % 2 ? "yum" : full === "chew" ? "chew" : "full");
          run(x.lean, [{ transform: "none" }, { transform: `translateX(${i % 2 ? 7 : -7}%) rotate(${i % 2 ? 9 : -9}deg) scale(1.03,.97)`, offset: 0.5 }, { transform: "none" }], { duration: 330, easing: "ease-in-out" });
        });
        Au.note(n, { inst: "marimba", dur: 0.25, vol: 0.24 });
        hop(26);
        await wait(330);
      }
    }
    ctx.skip = null;
    if (!ctx._active) return;
    anims.forEach((x) => x.cancel());
    a.popEl.classList.remove("free");
    ctx.A.forEach((x) => ctx.pose(x, "yum"));
    // "꺼억!" 을 끝까지 (건너뛰면 바로)
    for (let i = 0; i < 10 && !over && KP.voice.busy(); i++) await ctx.wait(80);
  },
});

;

/* ==== js/games/smart/floatsink.js ==== */
/* 둥실? 퐁당! — 점토 실험대 위 둥근 어항에 물건을 넣어 뜨는지 가라앉는지 직접 보는 탐구 놀이
   - 배경: 점토 방의 실험대 위 둥근 어항(물 2/3, 바닥 자갈). 물건은 점토 그림(15종)
   - 물건을 끌어 어항에 놓으면: 떨어짐 → 물보라(첨벙) → 뜨는 것은 물 위에서 둥실 흔들리고, 가라앉는 것은 거품을 내며 내려가 바닥에 '톡'
     물속에 잠긴 부분만 푸르게(그림을 물높이에서 둘로 나눠 아래쪽만 물빛·살짝 굴절) — 물건마다 잠기는 정도가 다름(얼음은 거의 다 잠김)
   - 아이가 칠한 3D 인형 1마리가 어항 옆에서 관찰 친구: 예상 고를 때 고개 갸웃(?) · 뜨면 폴짝 · 가라앉으면 아래를 내려다봄 · 생각이랑 다르면 깜짝(!)
   1단계: 자유롭게 넣어 보기 (물건 4개) — 별 없는 탐구형 (해 본 것을 칭찬)
   2단계: 넣기 전에 '뜰까? 가라앉을까?' 예상(둥실/퐁당 그림) → 넣어서 확인 (물건 3개)
   3단계: 두 물건 비교 — "어느 게 둥실 뜰까?" 하나 고르고 같이 넣기 (3쌍)
          묻는 말은 판마다 "어느 게 둥실 뜰까요?" / "어느 게 퐁당 가라앉을까요?" 번갈아
   모든 단계 사이사이: '배에 돌 싣기' — 떠 있는 배에 돌을 하나씩 실으며 세기, 많이 실으면 배가 꼬르륵 퐁당 (별 없는 탐구 판)
   3단계는 넷 중 한 판이 '마음껏 넣기'(1단계 놀이에 물건 6개) — 3단계에서는 직접 넣어 볼 일이 없었음
          판 차례는 저장(floatsink:n) — 한 번 열어 한 판만 하고 나가도 다음에 열면 다른 판
   열쇠 별: 2·3단계는 보기가 2개라 한 번만으로는 '찍어도 반' → 한 판의 예상 3번이 모두 맞을 때만 깨끗한 판
            (찍어서 다 맞힐 확률 1/8 — 보기 3개 한 문제(1/3)보다 낮음). 하나라도 다르면 _fewChoice 로 별 없음.
            예상이 달라도 틀림 소리·단계 내림 없음(직접 해 보고 알게 되는 놀이).
   물건: 실제로 결과가 분명한 것만. "큰 건 가라앉아" 같은 잘못된 일반화가 안 생기게
         큰데 뜨는 것(나무토막·수박)과 작은데 가라앉는 것(동전·열쇠·나사·반지)을 판마다 꼭 섞고,
         말도 "커도 둥실 떠요 / 작아도 퐁당 가라앉아요". '가벼워서 뜬다' 같은 이유는 말하지 않음(동전도 가벼움).
   공용: _shared/clay-stage.js(무대) · doll-actor.js(인형) · doll-follow.js(말풍선 따라가기) */
"use strict";
KP.game({
  id: "floatsink",
  icon: "🦆",
  name: "둥실? 퐁당!",
  cat: "smart",
  levels: 3,
  score: "⭐",
  setup(ctx) {
    const U = KP.u;
    const IMG = (ctx.IMG = "assets/play-clay/floatsink/");
    KP.css("floatsink", `
      .fsWrap{flex:1;min-height:0;display:flex;flex-direction:column;gap:clamp(6px,1.2vh,12px);padding:2px 12px 12px}
      /* 어항 아래 빈 단색 면 → 나무 탁자(있는 그림 재사용). 쟁반이 탁자 위에 놓인 것처럼 */
      .fsWrap{padding-top:10px;border-radius:22px;background:#d9a469 url(assets/play-clay/table/wood-count.webp) center/cover}
      .fsTray{box-shadow:inset 0 -6px 0 rgba(160,110,60,.16),0 5px 0 rgba(96,58,24,.3),0 12px 14px rgba(60,35,15,.22)!important}
      .fsScene{position:relative;flex:1 1 0;min-height:150px;border-radius:28px;overflow:hidden;box-shadow:var(--shadow);background:#e9dcc6}
      .fsGlass{position:absolute;left:0;top:0;width:100%;height:100%;background-repeat:no-repeat;pointer-events:none;mix-blend-mode:screen;opacity:.32;z-index:0}
      .fsZone{position:absolute;left:0;top:0;border-radius:46% 46% 44% 44%;pointer-events:none!important;transition:box-shadow .2s}
      .fsZone.dropHover{box-shadow:0 0 0 8px rgba(255,214,90,.55),inset 0 0 40px rgba(255,236,170,.35)}
      .fsObjL{position:absolute;inset:0;pointer-events:none!important;z-index:0;overflow:hidden}
      .fo{position:absolute;left:0;top:0;width:var(--s,80px);height:var(--s,80px);pointer-events:none;will-change:transform}
      .fo img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;display:block}
      .fo .a{filter:drop-shadow(0 4px 3px rgba(40,60,80,.18))}
      .fo .w{position:absolute;inset:0}
      .fo .w img{transform:translateX(3%) scale(1.05,1);filter:saturate(.7) brightness(.92)}
      .fo .w i{position:absolute;inset:0;transform:translateX(3%) scale(1.05,1);background:linear-gradient(rgba(120,205,240,.26),rgba(50,140,205,.4));
        -webkit-mask-size:contain;mask-size:contain;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;-webkit-mask-position:center;mask-position:center}
      .fo .ln{position:absolute;left:8%;right:8%;height:6px;margin-top:-3px;border-radius:50%;border:2px solid rgba(255,255,255,.85);border-bottom-color:rgba(255,255,255,.25);display:none}
      .fsBoat .up{position:absolute;inset:0}
      .fsBoat .w img{transform:none;filter:saturate(.75) brightness(.95) hue-rotate(-8deg) opacity(.82)}
      .fsBoat .hull{inset:auto 0 0 0;top:auto;width:100%;height:47%;object-fit:fill}
      .fsLoads img{inset:auto;width:27%;height:27%;transform:translateX(-50%)!important;animation:fsLoad .38s cubic-bezier(.5,0,.9,.6)}
      @keyframes fsLoad{from{margin-top:-55%}}
      .fsTag{position:absolute;left:0;top:0;transform:translate(-50%,-100%);font-size:clamp(14px,1.9vw,20px);background:#fffaf2;border-radius:999px;padding:2px 10px;white-space:nowrap;box-shadow:0 3px 0 rgba(120,80,40,.15);animation:fsTagIn .3s cubic-bezier(.2,1.5,.4,1);pointer-events:none!important;z-index:5}
      @keyframes fsTagIn{from{scale:.5;opacity:0}}
      .fsDrop{position:absolute;left:0;top:0;width:12px;height:16px;border-radius:50% 50% 50% 50%/60% 60% 40% 40%;background:#bfe8ff;box-shadow:inset -2px -3px 0 rgba(60,150,220,.35);pointer-events:none!important;z-index:6;animation:fsDrop .75s ease-out forwards}
      @keyframes fsDrop{0%{transform:translate(var(--x),var(--y)) translate(-50%,0) scale(.6);opacity:1}55%{transform:translate(calc(var(--x) + var(--dx)*.7),calc(var(--y) + var(--dy))) translate(-50%,0) scale(1)}100%{transform:translate(calc(var(--x) + var(--dx)),calc(var(--y) + var(--dy)*.2 + 30px)) translate(-50%,0) scale(.5);opacity:0}}
      .fsRing{position:absolute;left:0;top:0;width:var(--w,60px);height:calc(var(--w,60px)*.24);border:3px solid rgba(255,255,255,.9);border-radius:50%;pointer-events:none!important;z-index:2;animation:fsRing .9s ease-out forwards}
      @keyframes fsRing{from{transform:translate(var(--x),var(--y)) translate(-50%,-50%) scale(.4);opacity:1}to{transform:translate(var(--x),var(--y)) translate(-50%,-50%) scale(2.2);opacity:0}}
      .fsBub{position:absolute;left:0;top:0;width:var(--b,12px);height:var(--b,12px);border-radius:50%;border:2px solid rgba(255,255,255,.9);background:radial-gradient(circle at 35% 35%,rgba(255,255,255,.7),rgba(255,255,255,.1) 60%);pointer-events:none!important;z-index:2;animation:fsBub 1.4s ease-in forwards}
      @keyframes fsBub{from{transform:translate(var(--x),var(--y)) translate(-50%,-50%)}to{transform:translate(calc(var(--x) + var(--dx)),calc(var(--y) + var(--rise))) translate(-50%,-50%) scale(1.3);opacity:0}}
      .fsThink{display:flex;align-items:center;justify-content:center;min-width:1.5em;height:1.5em;padding:0 .2em;border-radius:999px;background:#fffaf2;box-shadow:0 4px 0 rgba(120,80,40,.15);font-size:clamp(20px,calc(var(--dh,200px)*.12),40px);font-weight:bold;color:#7b6ad8;animation:popIn .35s cubic-bezier(.2,1.5,.4,1)}
      .fsThink.ex{color:#ff7a3d}
      .fsThink.q{animation:fsWob 1.6s ease-in-out infinite}
      @keyframes fsWob{0%,100%{transform:rotate(-8deg)}50%{transform:rotate(8deg)}}
      .fsLoad{position:absolute;left:50%;top:45%;transform:translate(-50%,-50%);z-index:9;background:rgba(255,250,240,.9);border-radius:999px;padding:.4em 1em;font-size:22px}
      .fsSide{flex:0 0 auto;display:flex;flex-direction:row;gap:clamp(8px,1.6vw,18px);align-items:center;justify-content:center;flex-wrap:wrap}
      .fsPred{display:flex;gap:clamp(10px,2vw,22px);justify-content:center}
      .fsPred[hidden]{display:none}
      .fsPB{display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 12px 6px;border-radius:24px;background:#fffaf2;box-shadow:0 6px 0 rgba(140,95,50,.18);font-size:clamp(18px,2.4vw,24px);color:var(--ink);min-width:96px}
      .fsPB:active{transform:translateY(3px);box-shadow:0 3px 0 rgba(140,95,50,.18)}
      .fsPB.picked{background:#fff3c4;box-shadow:0 0 0 5px #ffc531,0 6px 0 rgba(140,95,50,.18)}
      .fsPB.off{opacity:.45}
      .fsMini{position:relative;width:var(--mw,84px);height:calc(var(--mw,84px)*.8);border-radius:40% 40% 34% 34%;overflow:hidden;background:#f2f8fb;border:3px solid #cfe4ef}
      .fsMini::before{content:"";position:absolute;left:0;right:0;top:40%;bottom:0;background:linear-gradient(180deg,#8fd4f5,#4aa6e0)}
      .fsMini::after{content:"";position:absolute;left:0;right:0;bottom:0;height:16%;background:radial-gradient(circle at 30% 40%,#d9c08f 3px,transparent 4px) 0 0/12px 8px,#e6cf9e}
      .fsMini img{position:absolute;left:50%;width:46%;height:46%;object-fit:contain;transform:translate(-50%,-50%);z-index:1}
      .fsMini.up img{top:38%;animation:fsBob 2.2s ease-in-out infinite}
      .fsMini.down img{top:66%}
      @keyframes fsBob{50%{transform:translate(-50%,-44%) rotate(4deg)}}
      .fsMini .fsArrow{position:absolute;right:3px;top:50%;width:24%;transform:translateY(-50%);z-index:2}
      .fsMini .fsArrow .e{width:100%;height:auto}
      .fsTray{display:flex;flex-wrap:wrap;justify-content:center;gap:clamp(8px,2vw,22px);padding:clamp(8px,1.4vh,14px) clamp(12px,2.4vw,26px);border-radius:28px;
        background:linear-gradient(#f7ead6,#efdcc0);box-shadow:inset 0 -6px 0 rgba(160,110,60,.16),0 4px 0 rgba(120,80,40,.12);max-width:100%}
      .fsItem{width:var(--is,84px);height:var(--is,84px);display:flex;align-items:center;justify-content:center;border-radius:24px;background:radial-gradient(circle at 50% 38%,#fffaf2,#f6e7d2);box-shadow:0 6px 0 rgba(140,95,50,.18);position:relative;animation:itemIn .4s backwards cubic-bezier(.2,1.4,.4,1)}
      .fsItem img{width:calc(78% * var(--sc,1));height:calc(78% * var(--sc,1));object-fit:contain;pointer-events:none;filter:drop-shadow(0 4px 3px rgba(80,40,20,.22))}
      .fsItem.dragging{background:transparent;box-shadow:none;z-index:20}
      .fsItem.used{visibility:hidden}
      .fsTray.fsGone{visibility:hidden}
      .fsItem.dim{opacity:.35}
      .fsItem.cur{box-shadow:0 0 0 5px #ffc531,0 6px 0 rgba(140,95,50,.18);animation:fsCur 1.4s ease-in-out infinite}
      @keyframes fsCur{50%{transform:scale(1.06)}}
      .fsItem.picked{background:#fff3c4;box-shadow:0 0 0 6px #ffc531,0 6px 0 rgba(140,95,50,.18)}
      .fsWrap.pair .fsItem{--is:var(--is2,110px)}
      @media (orientation:portrait){
        .fsScene{flex:0 1 auto;height:min(calc((100vw - 24px) / 1.08), 64vh)}
        .fsSide{flex:1 1 0;flex-direction:column;justify-content:center}
      }
      @media (orientation:landscape) and (max-height:520px){
        .fsWrap{flex-direction:row;padding:2px 10px 8px}
        .fsScene{min-height:0}
        .fsSide{width:min(40vw,300px);flex-direction:column;flex-wrap:nowrap}
        .fsTray{gap:8px;padding:8px 10px}
      }
    `);
    const wrap = (ctx.fsWrap = U.el("div", "fsWrap"));
    const scene = (ctx.scene = U.el("div", "fsScene"));
    // 인형 친구를 콕 누르면 폴짝 + 소리 (꾸밈뿐 — 판정과 무관)
    scene.addEventListener("pointerdown", (e) => {
      const act = ctx.actor,
        now = performance.now();
      if (!act || !act.hit || KP.celebrating || now - (ctx.pokeAt || 0) < 400 || ctx._entering || (e.target.closest && e.target.closest("button,.fsItem,.fo"))) return;
      if (act._jump || (act.a && act.a.state !== "idle")) return;
      const r = scene.getBoundingClientRect();
      if (!act.hit(e.clientX - r.left, e.clientY - r.top)) return;
      ctx.pokeAt = now;
      act.hop();
      KP.audio.sfx("boing");
    });
    const side = U.el("div", "fsSide");
    ctx.pred = U.el("div", "fsPred");
    ctx.pred.hidden = true;
    ctx.shelf = U.el("div", "fsTray");
    side.append(ctx.pred, ctx.shelf);
    wrap.append(scene, side);
    ctx.body.appendChild(wrap);
    // 무대 위 층들 (무대를 새로 만들 때마다 옮겨 붙임)
    ctx.zone = U.el("div", "fsZone");
    ctx.objL = U.el("div", "fsObjL");
    ctx.glass = U.el("div", "fsGlass");

    // [그림, 이름, 뜨나?, 크기(big/mid/small), 결과 말, 잠기는 정도(뜨는 것)]
    // 크기는 그림 크기(sc)로도 보여 줌 — 큰데 뜨는 것·작은데 가라앉는 것을 눈으로 보게
    const T = (img, name, fl, sz, line, sub) => ({ img: IMG + img + ".png", em: img, name, fl, sz, line, sub: sub || 0 });
    ctx.FLOAT = [
      T("wood", "나무토막", true, "big", "나무토막은 커도 둥실 떠요!", 0.5),
      T("melon", "수박", true, "big", "수박은 커도 둥실 떠요!", 0.6),
      T("duck", "오리", true, "mid", "오리는 둥실 떠요!", 0.3),
      T("apple", "사과", true, "mid", "사과는 둥실 떠요!", 0.72),
      T("ball", "공", true, "mid", "공은 둥실 떠요!", 0.16),
      T("ice", "얼음", true, "mid", "얼음은 둥실 떠요!", 0.86),
      T("leaf", "나뭇잎", true, "small", "나뭇잎은 둥실 떠요!", 0.12),
      T("feather", "깃털", true, "small", "깃털은 둥실 떠요!", 0.08),
    ];
    ctx.SINK = [
      T("stone", "돌", false, "big", "돌은 퐁당 가라앉아요!"),
      T("anchor", "닻", false, "big", "닻은 퐁당 가라앉아요!"),
      T("spoon", "숟가락", false, "mid", "숟가락은 퐁당 가라앉아요!"),
      T("coin", "동전", false, "small", "동전은 작아도 퐁당 가라앉아요!"),
      T("key", "열쇠", false, "small", "열쇠는 작아도 퐁당 가라앉아요!"),
      T("bolt", "나사", false, "small", "나사는 작아도 퐁당 가라앉아요!"),
      T("ring", "반지", false, "small", "반지는 작아도 퐁당 가라앉아요!"),
    ];
    ctx.SC = { big: 1.3, mid: 1, small: 0.76 };
    // 잘못된 일반화를 깨는 물건: 큰데 뜸 / 작은데 가라앉음
    ctx.isCounter = (t) => (t.fl && t.sz === "big") || (!t.fl && t.sz === "small");
    // 어항 그림(1344×752) 안의 자리 (그림 px): 물높이·바닥(자갈 위)·물 안쪽 좌우
    ctx.TANK = { surf: 311, rest: 588, l: 352, r: 992, slots: [452, 562, 672, 782, 892], top: 140 };
    ctx.BG = {
      file: IMG + "bg.jpg", img: [1344, 752], vh: 0.52, near: 0.2, fov: 34, focus: [0.55, 0.5], focusP: [0.558, 0.5],
      sun: [-0.6, 1, 0.5], sunCol: "#fff3e0",
    };
    ctx.fsSize = () => {
      const vw = innerWidth, vh = innerHeight;
      const row = getComputedStyle(wrap).flexDirection === "row";
      const portrait = vh > vw;
      const n = ctx.shelf.children.length || 4;
      let is;
      const cols = n > 4 ? 3 : 2; // 물건 6개 판은 3개씩 두 줄
      if (row) is = U.clamp(n > 4 ? Math.min((Math.min(vw * 0.4, 300) - 30) / 3 - 10, vh * 0.2) : Math.min((Math.min(vw * 0.4, 300) - 30) / Math.min(n, 2) - 10, vh * 0.2), 58, 96);
      else if (portrait) is = U.clamp(Math.min((vw - 60) / n - 14, vh * 0.18), 64, 120); // 세로 폰: 어항 아래 빈 곳이 커서 조금 크게(64px 이상)
      else is = U.clamp(Math.min((vw * 0.55) / n - 14, vh * 0.12), 60, 104);
      // 좁은 세로 화면(폰): 한 줄 4개면 물건이 68px 안팎이고 쟁반 아래가 비어 → 남는 높이가 되면 쟁반을 두 줄(2+2·2+1)로, 물건을 크게
      let twoRow = false;
      if (!row && portrait && vw <= 600 && n >= 3 && !wrap.classList.contains("pair")) {
        const sh = side.clientHeight - (ctx.pred.hidden ? 0 : ctx.pred.offsetHeight + 12) - 40;
        const is2 = Math.min((vw - 60) / cols - 14, sh / 2 - 14, 120);
        if (is2 > is * 1.2) {
          is = Math.round(is2);
          twoRow = true;
        }
      }
      ctx.shelf.style.maxWidth = twoRow ? cols * Math.round(is) + 22 * cols + "px" : "";
      wrap.style.setProperty("--is", Math.round(is) + "px");
      wrap.style.setProperty("--is2", Math.round(row ? U.clamp(Math.min(vw * 0.17, vh * 0.3), 70, 120) : U.clamp(Math.min(vw * 0.3, vh * 0.15), 80, 136)) + "px");
      ctx.pred.style.setProperty("--mw", Math.round(row ? U.clamp(vh * 0.2, 60, 84) : U.clamp(Math.min(vw * 0.18, vh * 0.1), 64, 96)) + "px");
    };
    addEventListener("resize", () => ctx._active && ctx.fsSize());
    ctx.token = 0;
    ctx.objs = [];
  },

  /* ---------- 무대 · 인형 (병원·목욕과 같은 방식) ---------- */
  async makeStage(ctx) {
    const CS = KP.clayStage;
    this.dropStage(ctx);
    const tok = (ctx._stTok = (ctx._stTok || 0) + 1); // 기다리는 사이 다시 불렸으면 옛 호출은 무대를 만들지 않음
    const slow = KP.store.get("floatsink:flat", null);
    let flat = !CS.supported() || (slow && Date.now() - (slow.t || 0) < 7 * 864e5);
    if (!flat) {
      try {
        await CS.load();
      } catch (e) {
        flat = true;
      }
    }
    if (!ctx._active || tok !== ctx._stTok) return null;
    let st;
    const opt = {
      flat,
      qKey: "play3d:q",
      // 그래픽이 끊기거나 느려 그림으로 바꿀 때: 무대·인형만 다시 만들고 하던 판(쟁반·물속 물건·예상)은 그대로 이어 감
      onLost: () => ctx._active && ctx.st === st && this.swap(ctx),
      onSlow: () => {
        if (!ctx._active || ctx.st !== st) return;
        KP.store.set("floatsink:flat", { t: Date.now() });
        KP.toast("기기가 바빠서 그림으로 바꿨어요");
        this.swap(ctx);
      },
    };
    try {
      st = CS.create(ctx.scene, ctx.BG, opt);
    } catch (e) {
      opt.flat = true;
      st = CS.create(ctx.scene, ctx.BG, opt);
    }
    ctx.st = st;
    // 물건 층·유리 반사는 배경 바로 위(3D 인형 아래) — 인형은 어항 앞에 서 있으니 늘 물건보다 앞
    st.ui.append(ctx.zone);
    ctx.scene.insertBefore(ctx.objL, st.bgEl.nextSibling);
    ctx.scene.insertBefore(ctx.glass, ctx.objL.nextSibling); // 어항 유리 반사: 물건 위에 살짝 (물건이 유리 안에 있는 느낌)
    ctx.glass.style.backgroundImage = 'url("' + ctx.BG.file + '")';
    st.onResize = () => this.layout(ctx);
    this.layout(ctx);
    return st;
  },
  dropStage(ctx) {
    ctx.track = null;
    if (ctx.fw) ctx.fw.clear();
    ctx.fw = null;
    if (ctx.actor) ctx.actor.dispose();
    ctx.actor = null;
    if (ctx.st) ctx.st.dispose();
    ctx.st = null;
    ctx.glass.remove();
    ctx.objL.remove();
  },
  /** 화면 크기에 맞춰: 넣는 곳(어항)·유리 반사·인형 자리 */
  layout(ctx) {
    const st = ctx.st, U = KP.u;
    if (!st || !st.bc) return;
    const v = st.bc.view, k = v.fw / 1344, TK = ctx.TANK;
    const p = (x, y) => ({ x: x * k - v.ox, y: y * k - v.oy });
    const a = p(TK.l - 10, 170), b = p(TK.r + 10, 660);
    ctx.zone.style.cssText = `width:${b.x - a.x}px;height:${b.y - a.y}px;transform:translate(${a.x}px,${a.y}px)`;
    // 유리 반사 층: 배경과 같은 크기·자리, 어항 모양만
    const g = ctx.glass.style;
    g.backgroundSize = v.fw + "px " + v.fh + "px";
    g.backgroundPosition = -v.ox + "px " + -v.oy + "px";
    const c = p((TK.l + TK.r) / 2 - 2, 405), rx = 330 * k, ry = 262 * k;
    g.clipPath = `ellipse(${rx}px ${ry}px at ${c.x}px ${c.y}px)`;
    ctx.K = k;
    ctx.P = p;
    // 인형: 어항 오른쪽 실험대 위 (좁은 화면은 화면 안쪽으로 — 어항 앞 오른쪽)
    const act = ctx.actor;
    if (act) {
      const foot = p(1080, 690);
      // 옆으로 긴 화면(1334×800 등)은 그림 아래가 잘려 인형이 머리만 보였음 → 발이 늘 장면 안에
      foot.y = Math.min(foot.y, st.h - 14);
      const gr = (x, y) => st.bc.ground((x + v.ox) / v.fw, (y + v.oy) / v.fh);
      const g0 = gr(foot.x, foot.y) || st.spot("x");
      act.setH(st.fitH(g0[0], g0[1], st.h > st.w * 0.95 ? 0.3 : 0.4));
      const bw = act.box().w || 120;
      const right = p(TK.r, 500).x;
      const dx = U.clamp(Math.max(foot.x, right + bw * 0.42), bw * 0.6, st.w - bw * 0.55);
      ctx.dollAt = gr(dx, foot.y) || g0;
      if (act.a.state === "idle" && !act._jump && !ctx._entering) act.place(ctx.dollAt[0], ctx.dollAt[1]);
    }
  },
  pickDoll(ctx) {
    const U = KP.u, D = KP.DOLL;
    const list = ctx.dolls || [];
    if (list.length) {
      const c = list.length > 1 ? list.filter((x) => x.id !== ctx.lastDoll) : list;
      const it = U.pick(c);
      ctx.lastDoll = it.id;
      return { item: it };
    }
    const sp = U.pick(D.ORDER.filter((s) => s !== ctx.lastDoll));
    ctx.lastDoll = sp;
    return { species: sp };
  },
  async start(ctx, again) {
    if (!again) ctx.round = 0;
    ctx.rid = ctx.rid || 0; // 판 번호는 계속 올림 (다시 열어도 done 중복 막기와 겹치지 않게)
    const tok = ++ctx.token;
    ctx.shelf.innerHTML = "";
    ctx.shelf.classList.remove("fsGone");
    ctx.pred.hidden = true;
    this.clearObjs(ctx);
    ctx.scene.querySelectorAll(".fsLoad").forEach((e) => e.remove());
    const wait = KP.u.el("div", "fsLoad", KP.E("🦆") + " 준비 중");
    const wt = ctx.after(400, () => ctx.scene.appendChild(wait));
    ctx.dolls = await KP.dollActor.painted().catch(() => []); // 저장 인형을 못 읽으면 기본 인형으로
    if (tok !== ctx.token || !ctx._active) {
      ctx.cancel(wt); // '준비 중' 표시가 뒤늦게 붙거나 남지 않게
      wait.remove();
      return;
    }
    const st = await this.makeStage(ctx);
    if (!st || tok !== ctx.token || !ctx._active) {
      ctx.cancel(wt);
      wait.remove();
      return;
    }
    const okb = await this.boot(ctx, st, tok, true);
    ctx.cancel(wt);
    wait.remove();
    if (!okb) return;
    this.next(ctx);
  },
  /** 무대 위 인형·장면 돌리기 (처음 열 때 · 그림으로 바꿀 때 공용). enter: 오른쪽에서 폴짝 들어옴 */
  async boot(ctx, st, tok, enter) {
    // 관찰 친구 인형
    let act = null;
    const pick = enter || !ctx.curPick ? this.pickDoll(ctx) : ctx.curPick; // 무대를 바꿀 때는 같은 인형 친구
    ctx.curPick = pick;
    try {
      act = st.gl ? await KP.dollActor.create(st, pick) : await KP.dollActor.create2D(st, pick);
    } catch (e) {
      console.warn("인형 준비 실패", e && e.message);
      if (tok === ctx.token && ctx.st === st && !st.dead) act = await KP.dollActor.create2D(st, { species: "bear" }).catch(() => null);
    }
    if (tok !== ctx.token || !ctx._active || ctx.st !== st || st.dead) {
      if (act) act.dispose();
      return false;
    }
    ctx.actor = act;
    ctx.fw = act ? KP.dollFollow(st.ui, act, { cls: "dfT" }) : null;
    ctx.poseT = {};
    if (act) {
      this.layout(ctx);
      const tgt = ctx.dollAt;
      if (enter) {
        ctx._entering = true;
        act.place(tgt[0] + st.pxToWorld(tgt[0], tgt[1], st.w * 0.45), tgt[1]);
        act.jumpTo(tgt[0], tgt[1], 0.8, 0.5).then(() => {
          ctx._entering = false;
          this.layout(ctx);
        });
      } else {
        ctx._entering = false;
        act.place(tgt[0], tgt[1]);
      }
    }
    ctx.loop((dt) => {
      if (ctx.st !== st || st.dead) return false;
      st.tick(dt);
      this.poseStep(ctx, dt, st.time);
      if (ctx.fw) ctx.fw.update();
      this.stepObjs(ctx, dt, st.time);
      if (ctx.boat) this.stepBoat(ctx, dt, st.time);
    });
    // 점검용
    ctx.fsState = () => ({ gl: !!st.gl, painted: !!(act && act.painted), who: act && act.name, objs: ctx.objs.map((o) => ({ n: o.t.name, fl: o.t.fl, st: o.state, wl: Math.round(o.wl) })), level: ctx.level, rid: ctx.rid, swaps: ctx.fsSwaps || 0 });
    return true;
  },
  /** 하던 판은 그대로 두고 무대만 새로(그림 모드) — 쟁반 물건·물속 물건(ctx.objs, ctx.objL 안)·예상 단추·판 번호(rid) 유지.
      바꾸는 동안 물건 움직임은 잠깐 멈췄다가 이어서 움직이고, 끝난 판(축하 뒤 다음 판)은 바꾼 뒤에 이어서 시작 */
  async swap(ctx) {
    const tok = ctx.token;
    ctx.fsSwaps = (ctx.fsSwaps || 0) + 1;
    const st = await this.makeStage(ctx);
    if (!st || tok !== ctx.token || !ctx._active) return;
    if (!(await this.boot(ctx, st, tok, false))) return;
    ctx.fsSize();
    if (ctx.thinkCh) this.think(ctx, ctx.thinkCh); // 머리 위 "?" 다시
    if (ctx._fsNeedNext) {
      ctx._fsNeedNext = false;
      this.next(ctx);
    }
  },
  stop(ctx) {
    ctx.token++;
    this.clearObjs(ctx);
    this.dropStage(ctx);
  },

  /* ---------- 인형 몸짓 ---------- */
  pose(ctx, o) {
    ctx.poseT = o || {};
  },
  poseStep(ctx, dt, t) {
    const act = ctx.actor;
    if (!act || !act.play) return;
    const p = act.play, k = Math.min(1, dt * 7), T = ctx.poseT || {};
    for (const key of ["fR", "fL", "uR", "uL", "nod", "tilt", "sway", "bob"]) p[key] += ((T[key] || 0) - p[key]) * k;
    if (ctx.tiltOn) p.tilt += Math.sin(t * 2.4) * 0.014;
  },
  /** 머리 위 생각 말풍선: "?" (궁금) · "!" (깜짝) · null (없앰) */
  think(ctx, ch) {
    ctx.thinkCh = ch;
    if (!ctx.fw) return;
    if (ctx.thinkEl) ctx.fw.kill(ctx.thinkEl);
    ctx.thinkEl = null;
    if (!ch) return;
    const el = KP.u.el("span", "fsThink " + (ch === "?" ? "q" : "ex"), ch);
    ctx.thinkEl = el;
    ctx.fw.add(el, "headTop", -0.3, -0.12); // 머리 왼쪽 위(어항 쪽) — 인형이 화면 오른쪽 끝에 있어도 잘리지 않게
    ctx.scene.style.setProperty("--dh", ctx.fw.dh + "px");
  },
  /** 결과 보고 반응: 뜨면 폴짝·만세, 가라앉으면 아래를 내려다봄 → 끄덕 */
  react(ctx, fl, surprised) {
    const act = ctx.actor;
    if (!act) return;
    ctx.tiltOn = false;
    if (surprised) this.think(ctx, "!");
    else this.think(ctx, null);
    if (fl) {
      act.happy();
      this.pose(ctx, { uR: 1.6, uL: 1.6 });
      ctx.after(700, () => this.pose(ctx, {}));
    } else {
      this.pose(ctx, { nod: 0.32, tilt: -0.08 });
      ctx.after(900, () => {
        this.pose(ctx, {});
        act.hop();
      });
    }
    if (surprised) ctx.after(1400, () => this.think(ctx, null));
  },

  /** 물건 고르기: 뜨는 것 nF, 가라앉는 것 nS — 반드시 '반대 예'(큰데 뜸/작은데 가라앉음) 하나 이상 */
  pick(ctx, nF, nS) {
    const U = KP.u;
    let f, s;
    do {
      f = U.sample(ctx.FLOAT, nF);
      s = U.sample(ctx.SINK, nS);
    } while (![...f, ...s].some(ctx.isCounter) || (ctx.lastSet && [...f, ...s].every((t) => ctx.lastSet.includes(t.em))));
    ctx.lastSet = [...f, ...s].map((t) => t.em);
    return { f, s };
  },
  /** 이번 판이 아직 그대로인가 (나갔다 오거나 다음 판으로 넘어가면 false) */
  alive(ctx, rid, sess) {
    return ctx._active && ctx._session === sess && ctx.rid === rid;
  },
  clearObjs(ctx) {
    ctx.objs.forEach((o) => o.el.remove());
    ctx.objs = [];
    ctx.boat = null;
    ctx.objL.innerHTML = "";
  },
  next(ctx) {
    ctx.rid++;
    this.clearObjs(ctx);
    ctx.slots = { true: [], false: [] };
    ctx.shelf.innerHTML = "";
    ctx.shelf.classList.remove("fsGone");
    ctx.pred.hidden = true;
    ctx.tiltOn = false;
    this.think(ctx, null);
    this.pose(ctx, {});
    ctx.fsWrap.classList.toggle("pair", ctx.level === 3);
    const lv = ctx.level;
    const n = KP.store.get("floatsink:n", 0) || 0;
    KP.store.set("floatsink:n", (n + 1) % 12);
    ctx.askSink = n % 4 === 2;
    const boat = lv === 3 ? n % 4 === 1 : n % 3 === 1;
    if (boat || (lv === 3 && n % 4 === 3)) ctx.fsWrap.classList.remove("pair");
    if (boat) this.boatRound(ctx);
    else if (lv === 1 || (lv === 3 && n % 4 === 3)) this.free(ctx, lv === 1 ? 2 : 3);
    else if (lv === 2) this.guess(ctx);
    else this.pair(ctx);
    ctx.fsSize();
  },
  item(ctx, t, i) {
    const U = KP.u;
    const el = U.el("div", "fsItem item", '<img alt="" draggable="false" src="' + t.img + '">');
    el.style.setProperty("--sc", ctx.SC[t.sz]);
    el.style.setProperty("--i", i);
    el.dataset.fl = t.fl ? "1" : "0"; // 점검용 (힌트는 이 값을 보지 않음)
    el.setAttribute("aria-label", t.name);
    ctx.shelf.appendChild(el);
    return el;
  },
  /** 끌어서 어항에 넣기 — 놓은 자리(가로 위치)로 떨어짐 */
  dragIn(ctx, el, t, opt) {
    const self = this;
    let lx = 0;
    const d = KP.drag(el, {
      targets: () => (ctx.st ? [ctx.zone] : []),
      pad: 30,
      snap: false,
      onPick: () => opt.pick && opt.pick(),
      onMove: (x) => (lx = x),
      onDrop: (tg) => {
        if (!tg || !ctx.st) return;
        d.lock();
        el.classList.add("used");
        el.style.transform = "";
        const r = ctx.scene.getBoundingClientRect(), v = ctx.st.bc.view;
        const ix = (lx - r.left + v.ox) / ctx.K; // 그림 px
        opt.drop(self.dropIn(ctx, t, ix));
      },
    });
    return d;
  },
  /** 떠 있는 줄 / 바닥 줄에서 비어 있는 가장 가까운 칸 (그림 px) */
  slot(ctx, fl, ix) {
    const S = ctx.TANK.slots;
    const used = ctx.slots[fl];
    const free = S.filter((s) => !used.includes(s));
    const list = free.length ? free : S;
    let best = list[0];
    list.forEach((s) => Math.abs(s - ix) < Math.abs(best - ix) && (best = s));
    used.push(best);
    return best;
  },

  /* ---------- 물에 넣기: 떨어짐 → 첨벙 → 둥실 / 퐁당·톡 (그림 px 좌표로 움직이고 매 장면 화면에 옮김) ---------- */
  dropIn(ctx, t, ix) {
    const U = KP.u;
    const x = this.slot(ctx, t.fl, U.clamp(ix, ctx.TANK.l + 60, ctx.TANK.r - 60));
    const size = 150 * ctx.SC[t.sz];
    const el = U.el("div", "fo", '<img class="a" alt="" src="' + t.img + '"><div class="w"><img alt="" src="' + t.img + '"><i></i></div><span class="ln"></span>');
    el.querySelector(".w i").style.maskImage = el.querySelector(".w i").style.webkitMaskImage = 'url("' + t.img + '")';
    ctx.objL.appendChild(el);
    const rid = ctx.rid;
    return new Promise((res) => {
      const o = {
        t, el, x, y: ctx.TANK.top, vy: 0, size, rot: U.randf(-10, 10), vr: U.randf(-40, 40), state: "fall", ph: Math.random() * 6, wl: 0, res, rid, tt: 0,
        a: el.querySelector(".a"), w: el.querySelector(".w"), ln: el.querySelector(".ln"),
      };
      // 그림 비율 (세로가 짧은 것은 실제로 차지하는 높이가 작음)
      const im = new Image();
      im.onload = () => (o.ar = im.naturalHeight / im.naturalWidth);
      im.src = t.img;
      o.ar = 1;
      ctx.objs.push(o);
      KP.audio.tone(700, { to: 300, dur: 0.25, vol: 0.06, type: "sine" }); // 휘익
    });
  },
  /** 매 장면: 물건 움직이기 + 물에 잠긴 부분 나누기 */
  stepObjs(ctx, dt, time) {
    if (!ctx.objs.length || !ctx.P) return;
    const TK = ctx.TANK, k = ctx.K, A = KP.audio, U = KP.u;
    for (const o of ctx.objs) {
      const hh = (o.size * Math.min(1, o.ar || 1)) / 2; // 실제 그림 반 높이 (그림 px)
      o.tt += dt;
      if (o.state === "fall") {
        o.vy += 2200 * dt;
        o.y += o.vy * dt;
        o.rot += o.vr * dt;
        if (o.y + hh >= TK.surf) {
          o.state = o.t.fl ? "float" : "sink";
          o.vy *= o.t.fl ? 0.35 : 0.3;
          this.splash(ctx, o.x, o.size);
          o.splashT = o.tt;
        }
      } else if (o.state === "float") {
        // 잠기는 정도(sub)만큼 물에 잠긴 자리로 — 출렁이며 자리 잡기
        const eq = TK.surf - hh + o.t.sub * hh * 2;
        o.vy += ((eq - o.y) * 60 - o.vy * 5) * dt;
        o.y += o.vy * dt;
        o.rot += (Math.sin(time * 1.7 + o.ph) * 4 - o.rot) * Math.min(1, dt * 3);
        if (!o.done && o.tt - o.splashT > 1.1) {
          o.done = true;
          [0, 0.12, 0.24].forEach((w, i) => A.note(["C5", "E5", "G5"][i], { inst: "marimba", dur: 0.25, vol: 0.2, when: w }));
          this.tag(ctx, o, "둥실");
          o.res();
        }
        if (o.done) o.y = eq + Math.sin(time * 2 + o.ph) * 2.5; // 둥실 흔들림
      } else if (o.state === "sink") {
        // 물속에서는 천천히 (끝 속도) · 좌우로 살랑
        o.vy += (230 - o.vy) * Math.min(1, dt * 3);
        o.y += o.vy * dt;
        o.rot += (Math.sin(o.tt * 3.2 + o.ph) * 12 - o.rot) * Math.min(1, dt * 4);
        o.bubT = (o.bubT || 0) - dt;
        if (o.bubT <= 0 && o.y < TK.rest - hh - 30) {
          o.bubT = 0.22;
          this.bubble(ctx, o, hh);
        }
        if (o.y + hh >= TK.rest) {
          o.y = TK.rest - hh;
          o.state = "land";
          o.vy = -60;
          o.settle = U.randf(-12, 12);
          A.tone(950, { to: 620, dur: 0.06, vol: 0.16, type: "triangle" }); // 톡
          A.noise({ dur: 0.08, vol: 0.08, bp: 900, q: 1.5 });
          if (ctx.st) KP.pfx.ring(ctx.objL, ctx.P(o.x, TK.rest).x, ctx.P(o.x, TK.rest).y, "rgba(255,255,255,.8)", ctx, o.size * k * 0.9);
        }
      } else if (o.state === "land") {
        o.vy += 900 * dt;
        o.y = Math.min(TK.rest - hh, o.y + o.vy * dt);
        o.rot += (o.settle - o.rot) * Math.min(1, dt * 6);
        if (!o.done && o.y >= TK.rest - hh - 0.5 && o.vy > 0) {
          o.done = true;
          this.tag(ctx, o, "퐁당");
          o.res();
        }
      }
      // 화면에 옮기기
      const c = ctx.P(o.x, o.y), s = o.size * k;
      o.el.style.setProperty("--s", s + "px");
      o.el.style.transform = `translate(${c.x - s / 2}px,${c.y - s / 2}px) rotate(${o.rot}deg)`;
      // 물높이 = 상자 위에서 몇 % 인가 (상자 = 정사각형 s, 가운데 o.y)
      const wl = U.clamp(((TK.surf - (o.y - o.size / 2)) / o.size) * 100, 0, 100);
      if (Math.abs(wl - o.wl) > 0.3 || o.tt < 0.05) {
        o.wl = wl;
        o.a.style.clipPath = `inset(0 0 ${100 - wl}% 0)`;
        o.w.style.clipPath = `inset(${wl}% 0 0 0)`;
        const show = wl > 1 && wl < 99 && o.state !== "fall";
        o.ln.style.display = show ? "block" : "none";
        if (show) o.ln.style.top = wl + "%";
      }
      if (o.tagEl) this.tagAt(ctx, o, hh);
    }
  },
  tag(ctx, o, txt) {
    o.tagEl = KP.u.el("span", "fsTag", txt);
    this.tagAt(ctx, o, (o.size * Math.min(1, o.ar || 1)) / 2);
    ctx.objL.appendChild(o.tagEl);
  },
  tagAt(ctx, o, hh) {
    const tp = ctx.P(o.x, o.y - hh - 6);
    o.tagEl.style.transform = `translate(${tp.x}px,${tp.y}px) translate(-50%,-100%)`;
  },
  splash(ctx, x, size) {
    const U = KP.u, A = KP.audio, P = ctx.P(x, ctx.TANK.surf), k = ctx.K;
    A.noise({ dur: 0.4, vol: 0.28, bp: 1400, bpTo: 400, q: 0.9 });
    A.sfx("water");
    const ring = U.el("span", "fsRing");
    ring.style.cssText = `--x:${P.x}px;--y:${P.y}px;--w:${size * k * 1.1}px`;
    ctx.objL.appendChild(ring);
    ctx.after(950, () => ring.remove());
    const n = 9, sp = size * k * 0.22;
    for (let i = 0; i < n; i++) {
      const d = U.el("span", "fsDrop");
      d.style.cssText = `--x:${P.x}px;--y:${P.y - 8}px;--dx:${(i - (n - 1) / 2) * sp * 0.5 + U.randf(-6, 6)}px;--dy:${-U.randf(30, 80) * Math.max(0.7, k * 1.6)}px`;
      ctx.objL.appendChild(d);
      ctx.after(800, () => d.remove());
    }
  },
  bubble(ctx, o, hh) {
    const U = KP.u, TK = ctx.TANK, k = ctx.K;
    const p = ctx.P(o.x + U.randf(-0.25, 0.25) * o.size, o.y - hh * 0.4);
    const b = U.el("span", "fsBub");
    const sz = U.randf(8, 16) * Math.max(0.7, k * 1.4);
    b.style.cssText = `--x:${p.x}px;--y:${p.y}px;--b:${sz}px;--dx:${U.randf(-12, 12)}px;--rise:${-Math.max(10, (o.y - hh * 0.4 - TK.surf) * k)}px`;
    ctx.objL.appendChild(b);
    KP.audio.tone(U.randf(700, 1100), { to: 1500, dur: 0.07, type: "sine", vol: 0.05 });
    ctx.after(1450, () => b.remove());
  },

  /* ---------- 1단계: 자유롭게 넣어 보기 ---------- */
  free(ctx, each) {
    const U = KP.u;
    const self = this;
    const rid = ctx.rid,
      sess = ctx._session;
    const { f, s } = this.pick(ctx, each, each);
    const list = U.shuffle([...f, ...s]);
    let left = list.length;
    const els = list.map((t, i) => {
      const el = this.item(ctx, t, i);
      this.dragIn(ctx, el, t, {
        pick: () => KP.voice.say(t.name),
        drop: (p) => {
          setHint();
          if (ctx.actor) ctx.tiltOn = true;
          p.then(async () => {
            if (!self.alive(ctx, rid, sess)) return;
            self.react(ctx, t.fl, false);
            await KP.voice.say(t.line);
            left--;
            if (left === 0 && self.alive(ctx, rid, sess)) self.done(ctx, "다 넣어 봤어요!", false);
          });
        },
      });
      return el;
    });
    const setHint = () => {
      const e = els.find((x) => !x.classList.contains("used"));
      ctx.hint(e ? () => e : null, "물건을 끌어서 물에 넣어 봐요!");
    };
    ctx.say("🫗 물건을 끌어서 물에 넣어 봐요!");
    setHint();
  },

  /* ---------- 배에 돌 싣기: 하나씩 세며 싣다가 많이 실으면 퐁당 ---------- */
  boatRound(ctx) {
    const U = KP.u,
      A = KP.audio;
    const self = this;
    const rid = ctx.rid,
      sess = ctx._session;
    const cap = 3 + U.rand(3); // 이만큼까지는 뜨고, 하나 더 실으면 가라앉음
    const stone = ctx.SINK[0];
    const S = 330; // 배 상자 한 변 (그림 px)
    // 배 그림: 코드로 그린 나무배
    const svg =
      "data:image/svg+xml," +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 150"><defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#c9803a"/><stop offset="1" stop-color="#7a431a"/></linearGradient></defs>' +
          '<path d="M10 22 Q160 52 310 22 Q300 104 244 140 Q160 152 76 140 Q20 104 10 22Z" fill="url(#g)"/><path d="M22 62 Q160 92 298 62 M44 100 Q160 124 276 100" fill="none" stroke="#4a260c" stroke-opacity=".5" stroke-width="5"/>' +
          '<path d="M10 22 Q160 52 310 22" fill="none" stroke="#e2a45c" stroke-width="15" stroke-linecap="round"/></svg>'
      );
    const inner = '<span class="fsLoads"></span><img class="hull" alt="" src="' + svg + '">';
    const el = U.el("div", "fo fsBoat", '<div class="up">' + inner + '</div><div class="w dn">' + inner + "</div>");
    ctx.objL.appendChild(el);
    const o = (ctx.boat = { el, x: 672, y: 0, vy: 0, rot: 0, size: S, load: 0, cap, state: "float", up: el.querySelector(".up"), dn: el.querySelector(".dn"), bubT: 0 });
    o.y = this.boatEq(ctx, o);
    const SEAT = [[50, 40], [26, 40], [74, 40], [38, 22], [62, 22], [50, 5]];
    let placed = 0;
    const els = SEAT.map((_, i) => {
      const it = this.item(ctx, stone, i);
      const d = KP.drag(it, {
        targets: () => (ctx.st && o.state === "float" && placed <= cap ? [ctx.zone] : []),
        pad: 30,
        snap: false,
        onDrop: (tg) => {
          if (!tg || !ctx.st) return;
          d.lock();
          it.classList.add("used");
          it.style.transform = "";
          const n = placed++;
          el.querySelectorAll(".fsLoads").forEach((b) => {
            const im = U.el("img");
            im.src = stone.img;
            im.alt = "";
            im.style.cssText = "left:" + SEAT[n][0] + "%;top:" + SEAT[n][1] + "%";
            b.appendChild(im);
          });
          A.tone(700, { to: 300, dur: 0.25, vol: 0.06, type: "sine" });
          ctx.after(380, () => self.alive(ctx, rid, sess) && land());
          setHint();
        },
      });
      return it;
    });
    const land = () => {
      o.load++;
      o.vy += 90;
      A.sfx("drop");
      if (o.load <= cap) {
        A.note(A.SCALE[o.load], { inst: "marimba", dur: 0.35, vol: 0.28 });
        KP.voice.say(U.NAT[o.load] + "!");
        if (ctx.actor) o.load === cap ? self.think(ctx, "!") : ctx.actor.hop();
        return;
      }
      ctx.hint(null);
      this.splash(ctx, o.x, 200);
      o.state = "sink";
      o.vy = 0;
      o.res = async () => {
        if (!self.alive(ctx, rid, sess)) return;
        self.react(ctx, false, true);
        await ctx.say("🛶 돌을 많이 실어서 배가 퐁당 가라앉았어요!");
        if (self.alive(ctx, rid, sess)) self.done(ctx, "배에 돌을 실어 봤어요!", false, true);
      };
    };
    const setHint = () => {
      const e = els.find((x) => !x.classList.contains("used"));
      ctx.hint(e && placed <= cap ? () => e : null, "돌을 끌어서 배에 실어 봐요!");
    };
    ctx.say("🛶 돌을 끌어서 배에 실어 봐요!");
    setHint();
  },
  /** 배가 떠 있을 자리: 돌이 많을수록 깊이 잠김 (물높이 = 상자 위에서 86% → 63%) */
  boatEq(ctx, o) {
    const wl = 0.86 - 0.23 * Math.min(1, o.load / o.cap);
    return ctx.TANK.surf + o.size * (0.5 - wl);
  },
  stepBoat(ctx, dt, time) {
    const o = ctx.boat, TK = ctx.TANK, k = ctx.K, U = KP.u;
    if (!ctx.P) return;
    if (o.state === "float") {
      o.vy += ((this.boatEq(ctx, o) - o.y) * 40 - o.vy * 4) * dt;
      o.y += o.vy * dt;
      o.rot = Math.sin(time * 1.6) * (o.load >= o.cap ? 3.5 : 2);
    } else if (o.state === "sink") {
      o.vy += (150 - o.vy) * Math.min(1, dt * 2);
      o.y += o.vy * dt;
      o.rot += (9 - o.rot) * Math.min(1, dt * 1.5);
      o.bubT -= dt;
      if (o.bubT <= 0) {
        o.bubT = 0.14;
        this.bubble(ctx, o, 0);
      }
      if (o.y + o.size * 0.5 >= TK.rest) {
        o.state = "land";
        KP.audio.tone(420, { to: 260, dur: 0.12, vol: 0.18, type: "triangle" });
        o.res();
      }
    }
    const c = ctx.P(o.x, o.y), s = o.size * k;
    o.el.style.setProperty("--s", s + "px");
    o.el.style.transform = `translate(${c.x - s / 2}px,${c.y - s / 2}px) rotate(${o.rot}deg)`;
    const wl = U.clamp(((TK.surf - (o.y - o.size / 2)) / o.size) * 100, 0, 100);
    // 위쪽은 상자 밖(막 떨어지는 돌)까지 보이게
    o.up.style.clipPath = `inset(-60% -10% ${100 - wl}% -10%)`;
    o.dn.style.clipPath = `inset(${wl}% -10% -10% -10%)`;
  },

  /* ---------- 2단계: 예상하고 넣기 ---------- */
  guess(ctx) {
    const U = KP.u,
      A = KP.audio;
    const self = this;
    const rid = ctx.rid,
      sess = ctx._session;
    const two = U.rand(2) === 0;
    const { f, s } = this.pick(ctx, two ? 2 : 1, two ? 1 : 2);
    const list = U.shuffle([...f, ...s]);
    ctx.allRight = true;
    const els = [],
      drags = [];
    list.forEach((t, i) => {
      const el = this.item(ctx, t, i);
      els.push(el);
      const d = this.dragIn(ctx, el, t, {
        pick: () => KP.voice.say(t.name),
        drop: (p) => {
          ctx.hint(null);
          p.then(async () => {
            if (!self.alive(ctx, rid, sess)) return;
            const right = ctx.myGuess === t.fl;
            if (right) A.sfx("good");
            else ctx.allRight = false;
            self.react(ctx, t.fl, !right);
            await ctx.say((right ? "⭕ 맞았어요! " : "👀 어? 생각이랑 달라요! ") + t.line);
            await ctx.wait(400);
            if (!self.alive(ctx, rid, sess)) return;
            if (k + 1 < list.length) ask(k + 1);
            else self.done(ctx, "예상하고 확인했어요!", ctx.allRight);
          });
        },
      });
      d.lock();
      drags.push(d);
    });
    let k = 0;
    const ask = (n) => {
      k = n;
      const t = list[n],
        el = els[n];
      els.forEach((e, j) => {
        e.classList.toggle("cur", j === n);
        e.classList.toggle("dim", j > n);
      });
      ctx.myGuess = null;
      // 관찰 친구: 고개 갸웃 + "?"
      ctx.tiltOn = true;
      this.pose(ctx, { tilt: 0.14 });
      this.think(ctx, "?");
      // 예상 단추: 같은 물건이 물 위에 뜬 그림 / 바닥에 가라앉은 그림
      ctx.pred.innerHTML = "";
      ctx.pred.hidden = false;
      const mk = (fl) => {
        const b = U.el("button", "fsPB", '<span class="fsMini ' + (fl ? "up" : "down") + '"><img alt="" src="' + t.img + '"><span class="fsArrow">' + KP.E(fl ? "⬆️" : "⬇️") + "</span></span><b>" + (fl ? "둥실" : "퐁당") + "</b>");
        b.dataset.fl = fl ? "1" : "0";
        ctx.tap(b, () => {
          if (ctx.myGuess !== null) return;
          ctx.myGuess = fl;
          b.classList.add("picked");
          [...ctx.pred.children].forEach((x) => x !== b && x.classList.add("off"));
          A.sfx("tap");
          this.pose(ctx, { tilt: 0.05, nod: 0.08 });
          KP.voice.say(fl ? "둥실!" : "퐁당!").then(() => {
            if (!self.alive(ctx, rid, sess) || k !== n) return;
            ctx.say("🫗 그럼 물에 넣어 봐요!");
          });
          drags[n].unlock();
          ctx.hint(() => el, "그럼 물에 넣어 봐요!");
        });
        return b;
      };
      ctx.pred.append(mk(true), mk(false));
      ctx.fsSize();
      ctx.say("🤔 이건 뜰까요? 가라앉을까요?");
      // 힌트는 물건을 가리킴 (정답 단추를 가리키지 않게)
      ctx.hint(() => el, "이건 뜰까요? 가라앉을까요?");
    };
    ask(0);
  },

  /* ---------- 3단계: 두 물건 비교 ---------- */
  pair(ctx) {
    const U = KP.u,
      A = KP.audio;
    const self = this;
    const rid = ctx.rid,
      sess = ctx._session;
    // 세 쌍: 큰데 뜨는 것 vs 작은데 가라앉는 것 / 작은데 뜨는 것 vs 큰데 가라앉는 것 / 아무거나
    const F = ctx.FLOAT,
      S = ctx.SINK;
    const by = (arr, sz) => arr.filter((t) => t.sz === sz);
    const pairs = [];
    const usedEm = new Set();
    const take = (arr) => {
      const c = U.pick(arr.filter((t) => !usedEm.has(t.em)));
      usedEm.add(c.em);
      return c;
    };
    pairs.push([take(by(F, "big")), take(by(S, "small"))]);
    pairs.push([take(by(F, "small")), take(by(S, "big"))]);
    pairs.push([take(F), take(S)]);
    const order = U.shuffle(pairs);
    ctx.allRight = true;
    const sinkQ = ctx.askSink; // 이번 판은 '가라앉는 것' 찾기
    const Q = sinkQ ? "어느 게 퐁당 가라앉을까요? 하나를 눌러 봐요!" : "어느 게 둥실 뜰까요? 하나를 눌러 봐요!";
    const run = (n) => {
      const pr = U.shuffle(order[n].slice());
      ctx.shelf.innerHTML = "";
      ctx.shelf.classList.remove("fsGone");
      this.clearObjs(ctx);
      ctx.slots = { true: [], false: [] };
      let chosen = null;
      ctx.tiltOn = true;
      this.pose(ctx, { tilt: 0.14 });
      this.think(ctx, "?");
      const els = pr.map((t, i) => {
        const el = this.item(ctx, t, i);
        ctx.tap(el, () => {
          if (chosen) return;
          chosen = t;
          el.classList.add("picked");
          els.forEach((e) => e !== el && e.classList.add("dim"));
          A.sfx("tap");
          ctx.hint(null);
          ctx.say("🫗 같이 넣어 볼까요?");
          ctx.after(1300, async () => {
            // 그림 모드로 바꾸는 중이면 무대가 다시 생길 때까지 잠깐 기다림(판을 버리지 않게)
            for (let w = 0; w < 50 && self.alive(ctx, rid, sess) && !ctx.st; w++) await ctx.wait(100);
            if (!self.alive(ctx, rid, sess) || !ctx.st) return;
            els.forEach((e) => e.classList.add("used"));
            ctx.shelf.classList.add("fsGone"); // 빈 쟁반 상자가 남지 않게(자리는 그대로 — 화면이 흔들리지 않게)
            const TK = ctx.TANK, mid = (TK.l + TK.r) / 2;
            const ps = pr.map((p, j) => (j === 0 ? self.dropIn(ctx, p, mid - 150) : new Promise((r) => ctx.after(150, () => r(self.dropIn(ctx, p, mid + 150))))));
            await Promise.all(ps);
            if (!self.alive(ctx, rid, sess)) return;
            const right = chosen.fl === !sinkQ;
            if (right) A.sfx("good");
            else ctx.allRight = false;
            self.react(ctx, true, !right);
            const fl = pr.find((p) => p.fl),
              sk = pr.find((p) => !p.fl);
            await ctx.say((right ? "⭕ 맞았어요! " : "👀 어? 생각이랑 달라요! ") + fl.line + " " + sk.line);
            await ctx.wait(500);
            if (!self.alive(ctx, rid, sess)) return;
            if (n + 1 < order.length) run(n + 1);
            else self.done(ctx, "둘을 비교해 봤어요!", ctx.allRight);
          });
        });
        return el;
      });
      ctx.fsSize();
      ctx.say("🤔 " + Q);
      // 힌트는 늘 왼쪽 물건 (자리가 매번 섞여 정답을 알려 주지 않음)
      ctx.hint(() => els[0], Q);
    };
    run(0);
  },

  /** 한 판 끝: clean=false 면 열쇠 별 없음(보기 2개 판 규칙) */
  async done(ctx, msg, clean, noLevel) {
    if (ctx._fsDone === ctx.rid) return;
    ctx._fsDone = ctx.rid;
    ctx.hint(null);
    ctx.pred.hidden = true;
    ctx.tiltOn = false;
    this.think(ctx, null);
    // 1단계(자유 탐색)와 예상이 하나라도 달랐던 판은 별 없음 — 보기 2개라 '찍어도 반'이므로
    if (!clean) ctx._fewChoice = true;
    ctx.score.add();
    ctx.round++;
    if (ctx.actor) {
      ctx.actor.happy();
      ctx.actor.wave(1.4);
    }
    await ctx.wait(600);
    const big = ctx.round % 4 === 0;
    const ok = await ctx.win({ big, msg: big ? "{부름} 꼬마 과학자!" : msg, noLevel });
    if (!ok) return;
    if (ctx.st) this.next(ctx);
    else ctx._fsNeedNext = true; // 무대를 바꾸는 중 → 바꾼 뒤 다음 판 (swap)
  },
});

;

/* ==== js/games/smart/hangul.js ==== */
/* 한글 놀이 — 위쪽 버튼: [자음] [모음] [글자 합체 → 새 놀이 hmerge] [쓰기 → hwrite] [퀴즈]
   만 3~4세 발달 단계에 맞춰 '받아쓰기'나 정답 강요 없이 놀면서 익히는 구성.
   - 자음/모음: 카드를 누르면 크게 보여 주고 이름 + 낱말 첫소리("기역! 고양이의 고!").
     크게 본 화면에서 [따라 쓰기](획 순서 안내, 순서 틀려도 괜찮음) · [다른 낱말]
   - 글자 합체: 따로 떨어진 놀이 '글자 합체'(hmerge.js)로 옮김 — 버튼은 그 놀이를 엶(숨긴 놀이면 버튼도 숨김).
   - 퀴즈(단계별): 1단계 첫소리 그림 찾기·자음 찾기(보기 2개)
                   2단계 + 모음 찾기·글자 듣고 찾기(보기 3개)
                   3단계 + 그림 보고 첫 글자(보기 4개)·낱말 읽기(첫 글자 강조, 읽을 거리가 많아 보기 3개) — '글자 만들기'는 글자 합체 2단계로 옮김
                   (2026-11-28) 2·3단계 + 소리 듣고 자음 찾기("그! 소리를 찾아요!" → ㄱ). '첫 소리' 문제(first·reverse·findS)에는 이응을 내지 않음
                   4단계(형님) 받침 낱말 읽기: 받침 그림 카드 25장(KP.hangul.CARDS), 보기는 첫 글자가 같은 낱말끼리 → 끝까지 읽어야 풂
                   (2026-12-24) 다섯 판 중 세 번째는 '자음 모두 찾기'(KP.letterHunt)
   배우기 카드(자음): "기역! 그! 기차의 기!" — 이름 + 소리 + 낱말. 이응은 "이응은 소리가 없어요!"
   말: 오답·정답 설명은 이미 녹음된 조각("이건 기차!", "기역을 찾아봐요!")을 이어 자연 음성으로 (natPick)
   KP.hangul: 자음·모음 표와 글자 합치기 도우미(이 파일이 내보내고 hmerge.js 가 setup 때 읽음) */
"use strict";
/* ---------- 공용 한글 자료 KP.hangul ----------
   H: [자음, 이름, [[낱말, 그림]...]] · V: [모음, 소리, [[낱말, 그림]...]] (자음 14 · 모음 10, 표 순서)
   compose(초성, 중성[, 종성]) → 글자 · cho/jung/jong(글자) → 자모 · wordFor(글자) → 그 글자로 시작하는 낱말
   LIKE/VLIKE: 모양이 닮은 자음·모음 묶음(보기 섞기용) */
KP.hangul = (function () {
  const D = {};
  const JONG = ["", "ㄱ", "ㄲ", "ㄳ", "ㄴ", "ㄵ", "ㄶ", "ㄷ", "ㄹ", "ㄺ", "ㄻ", "ㄼ", "ㄽ", "ㄾ", "ㄿ", "ㅀ", "ㅁ", "ㅂ", "ㅄ", "ㅅ", "ㅆ", "ㅇ", "ㅈ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ"];

  const CHO = (D.CHO = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ");
  const JUNG = (D.JUNG = "ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ");
  D.cho = (w) => {
    const c = w.charCodeAt(0) - 0xac00;
    return c >= 0 && c < 11172 ? CHO[Math.floor(c / 588)] : "";
  };
  D.jung = (w) => {
    const c = w.charCodeAt(0) - 0xac00;
    return c >= 0 && c < 11172 ? JUNG[Math.floor((c % 588) / 28)] : "";
  };
  /** 받침 자음 (없으면 "") */
  D.jong = (w) => {
    const c = w.charCodeAt(0) - 0xac00;
    return c >= 0 && c < 11172 ? JONG[c % 28] : "";
  };
  /** 자음 + 모음 (+ 받침) → 글자 */
  D.compose = (c, v, j) => String.fromCharCode(0xac00 + (CHO.indexOf(c) * 21 + JUNG.indexOf(v)) * 28 + (j ? Math.max(0, JONG.indexOf(j)) : 0));
  /** 세로 모음(ㅏㅑㅓㅕㅣ: 자음 오른쪽)인가 — 아니면 가로 모음(ㅗㅛㅜㅠㅡ: 자음 아래) */
  D.isTall = (v) => "ㅏㅐㅑㅒㅓㅔㅕㅖㅣ".includes(v);

  // [자음, 이름, [[낱말, 그림], ...]] — 첫 낱말은 받침 없는 첫 글자 위주
  D.H = [
    ["ㄱ", "기역", [["기차", "🚂"], ["고양이", "🐱"], ["기린", "🦒"], ["거북이", "🐢"], ["고래", "🐳"], ["가방", "👜"]]],
    ["ㄴ", "니은", [["나비", "🦋"], ["나무", "🌳"], ["눈사람", "⛄"], ["너구리", "🦝"]]],
    ["ㄷ", "디귿", [["다람쥐", "🐿️"], ["도토리", "🌰"], ["돼지", "🐷"], ["돌고래", "🐬"], ["도넛", "🍩"]]],
    ["ㄹ", "리을", [["라디오", "📻"], ["로켓", "🚀"], ["레몬", "🍋"], ["리본", "🎀"], ["라면", "🍜"]]],
    ["ㅁ", "미음", [["모자", "🎩"], ["무지개", "🌈"], ["문어", "🐙"], ["물고기", "🐟"], ["말", "🐴"]]],
    ["ㅂ", "비읍", [["바나나", "🍌"], ["버스", "🚌"], ["비행기", "✈️"], ["별", "⭐"], ["부엉이", "🦉"]]],
    ["ㅅ", "시옷", [["사자", "🦁"], ["사과", "🍎"], ["소", "🐮"], ["수박", "🍉"], ["상어", "🦈"]]],
    ["ㅇ", "이응", [["오리", "🦆"], ["원숭이", "🐵"], ["우산", "☂️"], ["아이스크림", "🍦"], ["양", "🐑"]]],
    ["ㅈ", "지읒", [["자전거", "🚲"], ["자동차", "🚗"], ["지구", "🌍"], ["주스", "🧃"], ["쥐", "🐭"]]],
    ["ㅊ", "치읓", [["치즈", "🧀"], ["치마", "👗"], ["초콜릿", "🍫"], ["체리", "🍒"], ["축구공", "⚽"]]],
    ["ㅋ", "키읔", [["코끼리", "🐘"], ["코알라", "🐨"], ["케이크", "🍰"], ["쿠키", "🍪"], ["카메라", "📷"]]],
    ["ㅌ", "티읕", [["토끼", "🐰"], ["토마토", "🍅"], ["트럭", "🚛"], ["텐트", "⛺"], ["트랙터", "🚜"]]],
    ["ㅍ", "피읖", [["포도", "🍇"], ["피자", "🍕"], ["판다", "🐼"], ["펭귄", "🐧"], ["피아노", "🎹"]]],
    ["ㅎ", "히읗", [["하마", "🦛"], ["호랑이", "🐯"], ["해바라기", "🌻"], ["헬리콥터", "🚁"], ["하트", "❤️"]]],
  ];
  // [모음, 소리, [[낱말, 그림], ...]] — 모음은 이름이 곧 소리
  D.V = [
    ["ㅏ", "아", [["아기", "👶"], ["아이스크림", "🍦"]]],
    ["ㅑ", "야", [["야구", "⚾"], ["야자수", "🌴"]]],
    ["ㅓ", "어", [["어묵", "🍢"], ["엄마", "👩"]]],
    ["ㅕ", "여", [["여우", "🦊"], ["여름", "🏖️"]]],
    ["ㅗ", "오", [["오리", "🦆"], ["오이", "🥒"]]],
    ["ㅛ", "요", [["요요", "🪀"], ["요리", "🍳"]]],
    ["ㅜ", "우", [["우유", "🥛"], ["우산", "☂️"]]],
    ["ㅠ", "유", [["유니콘", "🦄"], ["유령", "👻"]]],
    ["ㅡ", "으", [["음악", "🎵"], ["으르렁", "🦁"]]], // '으쌰💪'는 그림만 보고 떠올리기 어려워 '음악🎵'으로 (2026-11-28)
    ["ㅣ", "이", [["이불", "🛏️"], ["이", "🦷"]]],
  ];
  // 글자 합체·퀴즈에서 보여 줄 낱말(그 글자로 시작하는 쉬운 낱말)
  const EXTRA = [
    ["가지", "🍆"], ["고구마", "🍠"], ["구름", "☁️"], ["거미", "🕷️"], ["나무", "🌳"], ["너구리", "🦝"], ["누나", "👧"],
    ["다리", "🦵"], ["도토리", "🌰"], ["라마", "🦙"], ["로봇", "🤖"], ["모기", "🦟"], // "무"는 그림이 당근이라 뺌(무 그림이 생기면 다시)
    ["바다", "🌊"], ["비", "🌧️"], ["보라", "💜"], ["사슴", "🦌"], ["소", "🐮"], ["시계", "⏰"], ["아기", "👶"], ["오이", "🥒"],
    ["우유", "🥛"], ["이", "🦷"], ["지도", "🗺️"], ["차", "🚙"], ["치마", "👗"], ["초", "🕯️"],
    ["코", "👃"], ["키위", "🥝"], ["카레", "🍛"], ["토끼", "🐰"], ["포크", "🍴"], ["피아노", "🎹"],
    ["하마", "🦛"], ["호박", "🎃"], ["휴지", "🧻"], ["모자", "🎩"], ["버스", "🚌"], ["새", "🐦"],
  ];
  D.WORDS = [];
  D.H.forEach((h) => h[2].forEach((w) => D.WORDS.push(w)));
  D.V.forEach((v) => v[2].forEach((w) => D.WORDS.push(w)));
  EXTRA.forEach((w) => D.WORDS.push(w));
  /** 이 글자로 시작하는 낱말 (짧은 것 먼저) */
  D.wordFor = (syl) => D.WORDS.filter((w) => w[0][0] === syl).sort((a, b) => a[0].length - b[0].length)[0] || null;
  D.H.forEach(([c, , ws]) => ws.forEach(([w]) => D.cho(w) !== c && console.warn("hangul 자료: 첫소리 다름", c, w)));
  D.V.forEach(([v, , ws]) => ws.forEach(([w]) => (D.jung(w) !== v || D.cho(w) !== "ㅇ") && console.warn("hangul 자료: 모음 다름", v, w)));
  D.LIKE = ["ㄱㅋㄴ", "ㄷㅌㄹ", "ㅁㅂㅍ", "ㅅㅈㅊ", "ㅇㅎ"];
  D.VLIKE = ["ㅏㅓㅑ", "ㅑㅕㅏ", "ㅓㅏㅕ", "ㅕㅑㅓ", "ㅗㅜㅛ", "ㅛㅠㅗ", "ㅜㅗㅠ", "ㅠㅛㅜ", "ㅡㅣㅜ", "ㅣㅡㅏ"];
  D.CC = ["#ff5b6e", "#ff8a3d", "#e6a700", "#3fbf6a", "#14b8a6", "#2f95f5", "#5b7cfa", "#8a63ee", "#d94fc2", "#ff7452", "#2fb466", "#e0564f", "#3a86ff", "#c77dff"];
  D.VC = ["#ff5b6e", "#ff8a3d", "#e6a700", "#3fbf6a", "#14b8a6", "#2f95f5", "#5b7cfa", "#8a63ee", "#d94fc2", "#2fb466"];
  D.nameOfC = (c) => (D.H.find((h) => h[0] === c) || [c, c])[1];
  D.nameOfV = (v) => (D.V.find((x) => x[0] === v) || [v, v])[1];
  /* 자음 '소리'(이름이 아니라 읽을 때 나는 소리): ㄱ 은 [그]. ㅇ 은 첫소리에서 소리가 없어 "" (2026-11-28 검토 A) */
  D.SND = { ㄱ: "그", ㄴ: "느", ㄷ: "드", ㄹ: "르", ㅁ: "므", ㅂ: "브", ㅅ: "스", ㅇ: "", ㅈ: "즈", ㅊ: "츠", ㅋ: "크", ㅌ: "트", ㅍ: "프", ㅎ: "흐" };
  D.sndOfC = (c) => D.SND[c] || "";
  /* 받침 있는 낱말 그림 카드 25장 [낱말, 이모지, 그림 이름] — assets/cards/<그림 이름>.webp, 그림을 못 읽으면 이모지로 */
  D.CARDS = [
    ["사탕", "🍬", "satang"], ["수박", "🍉", "subak"], ["우산", "☂️", "usan"], ["기린", "🦒", "girin"], ["공룡", "🦕", "gongryong"],
    ["가방", "🎒", "gabang"], ["김밥", "🍙", "gimbap"], ["양말", "🧦", "yangmal"], ["연필", "✏️", "yeonpil"], ["호박", "🎃", "hobak"],
    ["풍선", "🎈", "pungseon"], ["달걀", "🥚", "dalgyal"], ["침대", "🛏️", "chimdae"], ["문어", "🐙", "muneo"], ["인형", "🧸", "inhyeong"],
    ["장갑", "🧤", "janggap"], ["신발", "👟", "sinbal"], ["거울", "🪞", "geoul"], ["선물", "🎁", "seonmul"], ["반지", "💍", "banji"],
    ["망치", "🔨", "mangchi"], ["수건", "🧺", "sugeon"], ["단추", "🔘", "danchu"], ["거북", "🐢", "geobuk"], ["사슴", "🦌", "saseum"],
  ];
  /** 그림 카드 HTML (KP.E 처럼 .e 크기 규칙을 따름). 카드가 아닌 낱말이면 이모지 */
  D.card = (w, em, cls) => {
    const k = D.CARDS.find((x) => x[0] === w);
    if (!k) return KP.E(em, cls || "");
    return '<img class="e ecard ' + (cls || "") + '" src="assets/cards/' + k[2] + '.webp" data-em="' + k[1] + '" alt="" draggable="false">';
  };
  /** root 안의 그림 카드에 '못 읽으면 이모지' 연결 (CSP: 인라인 onerror 금지라 JS 로) — innerHTML 직후에 부를 것 */
  D.wire = (root) => {
    if (!root) return;
    root.querySelectorAll("img.ecard:not([data-w])").forEach((img) => {
      img.dataset.w = "1";
      const bad = () => {
        if (!img.parentNode) return;
        const t = document.createElement("span");
        t.innerHTML = KP.E(img.dataset.em, img.className.replace(/\b(e|ecard)\b/g, "").trim());
        img.replaceWith(...t.childNodes);
      };
      if (img.complete && !img.naturalWidth) bad();
      else img.addEventListener("error", bad, { once: true });
    });
  };
  KP.css("kpcard", "img.e.ecard{width:1.18em;height:1.18em;margin:-.09em;vertical-align:-.23em}");
  return D;
})();

KP.game({
  id: "hangul",
  icon: "📖",
  name: "한글 놀이",
  cat: "study",
  levels: 4,
  score: "⭐",
  setup(ctx) {
    const U = KP.u;
    const self = this;
    ctx.desk = KP.clayDesk(ctx, { who: "pig" }); // 점토 책상(글자 카드는 그대로, 바깥만)
    KP.css("hangul", `
      .hgModes{display:flex;gap:clamp(6px,1.2vw,12px);justify-content:center;padding:10px 10px 6px;flex:0 0 auto;flex-wrap:wrap}
      .hgMode{font-size:clamp(16px,2.2vw,23px);background:#fff;color:var(--night);border-radius:20px;padding:6px 16px;min-height:64px;display:flex;align-items:center;gap:6px;border:4px solid #fff;box-shadow:0 5px 0 rgba(27,37,80,.18)}
      .hgMode .e{font-size:1.35em}
      .hgTabCh{font-weight:400;font-size:1.3em;color:var(--coral)}
      .hgMode.sel .hgTabCh{color:var(--star)}
      .hgMode.sel{background:var(--night);border-color:var(--night);color:#fff;box-shadow:0 5px 0 var(--deep)}
      @media (orientation:portrait) and (max-width:480px){.hgModes{flex-wrap:wrap;gap:6px;padding:6px 4px 4px}.hgMode{font-size:16px;padding:4px 10px;min-height:64px;border-width:3px;gap:3px;flex:1 1 auto;justify-content:center}}
      .hgMode.glow{animation:glow 1s ease-in-out 3}
      @media (max-width:520px){.hgModes{gap:5px;padding:8px 6px 4px;flex-wrap:nowrap}.hgMode{font-size:14px;padding:3px 7px;min-height:64px;border-width:3px;gap:3px;white-space:nowrap}.hgMode .e{display:none}}
      @media (orientation:portrait) and (min-width:381px) and (max-width:520px){.hgModes{gap:4px}.hgMode{min-width:64px;padding:3px 4px}}
      .hgView{flex:1;min-height:0;display:none;flex-direction:column;position:relative}
      .hgView.on{display:flex}
      /* 점토 책상 위: 카드 묶음은 펼친 공책 종이에, 카드·단추는 두께·그림자 */
      .dkOn .hgMode{box-shadow:0 5px 0 #dcc7a2,3px 8px 9px rgba(60,35,15,.25)}
      .dkOn .hgMode.sel{box-shadow:0 5px 0 var(--deep),3px 8px 9px rgba(60,35,15,.25)}
      .dkOn .hgGrid{align-self:center;width:calc(100% - 10px);padding-left:calc(clamp(10px,2vw,22px) - 5px);padding-right:calc(clamp(10px,2vw,22px) - 5px);margin:2px 0 12px;background:#fffdf6;border-radius:22px;padding-top:12px;box-shadow:0 0 0 3px #f3e3c5,0 7px 0 #e2cfae,7px 16px 18px rgba(60,35,15,.3)}
      /* 진행 점: 나무 위에서는 노란 점이 묻혀 크림색 띠 위에 */
      .dkOn .hgProg{background:#fff7e3;border-radius:999px;padding:4px 8px;box-shadow:0 2px 0 #e2c9a0,2px 4px 6px rgba(60,35,15,.2)}
      .dkOn .hgProg i{background:#fff}
      .dkOn .hgProg i.on{background:#ffc83d;box-shadow:inset 0 0 0 2px #e39b00}
      .dkOn .hgBig,.dkOn .lhAsk{box-shadow:0 6px 0 #e2cfae,6px 13px 15px rgba(60,35,15,.3)}
      .dkOn .lhO{box-shadow:0 6px 0 #e2cfae,5px 12px 12px rgba(60,35,15,.3)}
      .dkOn .lhO.hit{box-shadow:0 0 0 5px rgba(255,210,63,.85),5px 12px 12px rgba(60,35,15,.3)}
      .hgGrid{flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;display:grid;grid-template-columns:repeat(auto-fill,minmax(clamp(96px,12.5vw,136px),1fr));gap:clamp(10px,1.6vw,16px);padding:6px clamp(10px,2vw,22px) 24px;align-content:start}
      .hgCard{position:relative;background:#fff;border-radius:24px;padding:8px 4px 8px;display:flex;flex-direction:column;align-items:center;gap:2px;box-shadow:0 6px 0 color-mix(in srgb,var(--c) 55%,#fff);border:3px solid color-mix(in srgb,var(--c) 30%,#fff);
        animation:itemIn .35s backwards;animation-delay:calc(var(--i)*30ms)}
      .hgCard:active{transform:translateY(4px)}
      .hgCh{font-size:clamp(46px,6.4vw,66px);line-height:1;color:var(--c)}
      .hgCard .e{font-size:clamp(34px,4.6vw,48px)}
      .hgCard .hgW{font-size:clamp(15px,2vw,19px)}
      .hgCard.seen::after{content:"";position:absolute;top:8px;right:8px;width:12px;height:12px;border-radius:50%;background:var(--sun)}
      .hgCard.traced::before{content:"✓";position:absolute;top:2px;left:9px;font-size:18px;color:var(--grass)}
      /* 크게 보기 */
      .hgSpot{position:absolute;inset:0;display:none;align-items:center;justify-content:center;z-index:5;background:rgba(255,255,255,.55)}
      .hgSpot.on{display:flex}
      .hgSpotBox{display:flex;flex-direction:column;align-items:center;gap:clamp(8px,2vh,16px);background:#fff;border-radius:40px;padding:clamp(14px,3vw,28px) clamp(20px,4vw,46px);box-shadow:0 10px 0 rgba(47,58,102,.15),0 20px 60px rgba(47,58,102,.25);border:6px solid var(--c);animation:popBig .45s cubic-bezier(.2,1.6,.4,1);max-width:94%}
      .hgSpotRow{display:flex;align-items:center;gap:clamp(10px,3vw,40px)}
      .hgSpotBox .hgCh{font-size:clamp(96px,min(15vw,26vh),190px)}
      .hgPic{display:flex;flex-direction:column;align-items:center;border-radius:28px;padding:4px 10px}
      .hgPic .e{font-size:clamp(84px,min(13vw,22vh),160px)}
      .hgPic .hgW{font-size:clamp(26px,4vw,44px)}
      .hgPic .hgW b{color:var(--c);font-weight:400}
      .hgBtns{display:flex;gap:12px;flex-wrap:wrap;justify-content:center}
      .hgChCol{display:flex;flex-direction:column;align-items:center;gap:4px}
      .hgSnd{font-size:clamp(24px,min(3.6vw,6vh),40px);min-height:64px;min-width:96px;padding:4px 18px;border-radius:999px;background:color-mix(in srgb,var(--c) 14%,#fff);color:var(--c);
        border:3px solid color-mix(in srgb,var(--c) 45%,#fff);box-shadow:0 4px 0 color-mix(in srgb,var(--c) 40%,#fff);display:flex;align-items:center;justify-content:center;gap:6px}
      .hgSnd .e{font-size:.8em}
      .hgOpt.word.long{font-size:calc(var(--sz) * .44)}
      @media (max-aspect-ratio:1/1){.hgSpotRow{flex-direction:column;gap:4px}}
      /* 퀴즈 */
      .hgProg{position:absolute;top:6px;left:10px;display:flex;gap:clamp(5px,.8vw,8px);pointer-events:none;z-index:2}
      .hgProg i{display:block;width:clamp(14px,1.9vw,20px);aspect-ratio:1;border-radius:50%;background:rgba(255,255,255,.8);box-shadow:inset 0 0 0 3px rgba(47,58,102,.16)}
      .hgProg i.on{background:#ffc83d;box-shadow:0 2px 0 rgba(47,58,102,.18)}
      .hgProg i.pop{animation:popIn .4s}
      @media (max-width:420px){.hgProg{top:2px;left:6px;gap:5px}.hgProg i{width:12px}}
      .hgQ{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(12px,3vh,30px);padding:4px 12px 18px}
      .hgBig{font-size:clamp(90px,min(30vw,17vh),160px);line-height:1;background:#fff;border-radius:34px;padding:6px 36px 14px;box-shadow:var(--shadow);color:var(--c);display:flex;align-items:center;gap:12px}
      .hgBig .e{font-size:.9em}
      .hgBig.ear{font-size:clamp(70px,min(22vw,13vh),120px);cursor:pointer}
      .hgBig.small{font-size:clamp(60px,min(20vw,12vh),110px)}
      .hgBig.yay{animation:jumpA .5s 2}
      .hgAns{--sz:var(--szl);display:grid;grid-template-columns:repeat(var(--cl),auto);gap:clamp(12px,2.4vw,26px)}
      @media (max-aspect-ratio:1/1){.hgAns{--sz:var(--szp);grid-template-columns:repeat(var(--cp),auto)}}
      .hgOpt{font-size:var(--sz);border-radius:28px}
      .choice.hgOpt.hgOut{opacity:.38;pointer-events:none;transition:opacity .3s .5s}
      .hgOpt.letter{color:var(--ink);font-size:calc(var(--sz) * .9)}
      .hgOpt.word{font-size:calc(var(--sz) * .5);padding:10px 22px;color:var(--ink)}
      .hgOpt.word .hgFirst{font-weight:400;font-size:1.3em;color:var(--coral)}
    `);

    /* ---------- 글자 자료 (KP.hangul 공용) ---------- */
    const D = KP.hangul;
    ["cho", "jung", "jong", "compose", "H", "V", "WORDS", "wordFor", "LIKE", "VLIKE", "CC", "VC", "nameOfC", "sndOfC", "CARDS", "card", "wire"].forEach((k) => (ctx[k] = D[k]));

    /* ---------- 화면 틀 ---------- */
    const modes = U.el("div", "hgModes");
    ctx.bCons = U.btn('<b class="hgTabCh">ㄱ</b>자음', "hgMode");
    ctx.bVow = U.btn('<b class="hgTabCh">ㅏ</b>모음', "hgMode");
    ctx.bMerge = U.btn(KP.ui("hm-merge", "🧲") + "글자 합체", "hgMode"); // 새 놀이 '글자 합체'(hmerge)로
    ctx.bQuiz = U.btn(KP.ui("quiz", "❓") + "퀴즈", "hgMode");
    ctx.bWrite = U.btn(KP.ui("write", "✍️") + "쓰기", "hgMode");
    modes.append(ctx.bCons, ctx.bVow, ctx.bMerge, ctx.bWrite, ctx.bQuiz);
    ctx.tap(ctx.bWrite, () => {
      KP.audio.sfx("open");
      KP.nbWant = { id: "hwrite", ch: null, from: { id: "hangul", mode: ctx.m, name: "한글 놀이" } };
      KP.open("hwrite");
    });
    ctx.tap(ctx.bCons, () => self.mode(ctx, "cons"));
    ctx.tap(ctx.bVow, () => self.mode(ctx, "vow"));
    ctx.tap(ctx.bMerge, () => {
      KP.audio.sfx("open");
      KP.open("hmerge");
    });
    ctx.tap(ctx.bQuiz, () => self.mode(ctx, "quiz"));

    // 자음·모음 배우기 화면
    const mkLearn = (list, colors, kind) => {
      const view = U.el("div", "hgView");
      const grid = U.el("div", "hgGrid");
      view.append(grid);
      const cards = list.map((h, i) => {
        const [c, , ws] = h;
        const card = U.btn('<span class="hgCh">' + c + "</span>" + KP.E(ws[0][1]) + '<span class="hgW">' + ws[0][0] + "</span>", "hgCard");
        card.style.setProperty("--c", colors[i]);
        card.style.setProperty("--i", i);
        card.dataset.ch = c;
        ctx.tap(card, () => self.learn(ctx, kind, i, card));
        grid.appendChild(card);
        return card;
      });
      return { view, cards };
    };
    const L1 = mkLearn(ctx.H, ctx.CC, "cons");
    const L2 = mkLearn(ctx.V, ctx.VC, "vow");
    ctx.vCons = L1.view;
    ctx.consCards = L1.cards;
    ctx.vVow = L2.view;
    ctx.vowCards = L2.cards;

    // 크게 보기 (자음·모음 공용, 둘 다의 위에 뜸)
    ctx.spot = U.el("div", "hgSpot");
    ctx.spot.addEventListener("click", (e) => {
      if (e.target === ctx.spot) self.closeSpot(ctx);
    });

    // 퀴즈
    ctx.vQuiz = U.el("div", "hgView");
    ctx.q = U.el("div", "hgQ");
    ctx.vQuiz.appendChild(ctx.q);
    // 5문제 진행 표시 (동그라미 5개가 하나씩 차고 5번째에 큰 축하)
    ctx.prog = U.el("div", "hgProg", "<i></i><i></i><i></i><i></i><i></i>");
    ctx.vQuiz.appendChild(ctx.prog);

    ctx.body.append(modes, ctx.vCons, ctx.vVow, ctx.vQuiz, ctx.spot);
  },

  start(ctx) {
    ctx.desk.crowd.reset(); // 정답 직후 나갔다 오면 구석 친구가 만세 그림으로 남던 것(푸는 타이머가 나갈 때 지워짐)
    ctx.round = 0;
    ctx.seen = new Set();
    ctx.wordIdx = {};
    ctx.suggested = false;
    // 설정에서 '글자 합체' 놀이를 숨겼으면 바로 가는 버튼·권유도 숨김
    ctx.bMerge.style.display = this.mergeOn() ? "" : "none";
    // 쓰기 공책에서 [↩ 한글 놀이]로 돌아옴 → 하던 화면으로
    const back = KP.nbBack;
    KP.nbBack = null;
    if (back && back.id === "hangul" && Date.now() - back.at < 10000 && back.mode) return this.mode(ctx, back.mode, true);
    this.mode(ctx, ctx.level === 1 ? "cons" : "quiz", true);
  },

  mode(ctx, m, first) {
    ctx._resetFew(); // 모드를 바꾸면 새 판 — 앞 모드의 '보기 적은 판' 표시를 지움
    ctx.m = m;
    ctx.qToken = (ctx.qToken || 0) + 1;
    [["cons", ctx.bCons, ctx.vCons], ["vow", ctx.bVow, ctx.vVow], ["quiz", ctx.bQuiz, ctx.vQuiz]].forEach(([k, b, v]) => {
      b.classList.toggle("sel", m === k);
      v.classList.toggle("on", m === k);
    });
    this.closeSpot(ctx, true);
    if (!first) KP.audio.sfx("select");
    ctx.hint(null);
    if (m === "cons" || m === "vow") {
      const cards = m === "cons" ? ctx.consCards : ctx.vowCards;
      ctx.say(m === "cons" ? "자음을 눌러 봐요! 무슨 소리일까요?" : "모음을 눌러 봐요! 아, 야, 어, 여!");
      const hw = KP.store.get("hw:stars", {}) || {};
      ctx.traced = new Set(Object.keys(hw).filter((k) => hw[k]).map((k) => k.slice(1)));
      cards.forEach((c) => {
        c.classList.toggle("seen", ctx.seen.has(c.dataset.ch));
        c.classList.toggle("traced", ctx.traced.has(c.dataset.ch));
      });
      ctx.hint(() => cards.find((c) => !ctx.seen.has(c.dataset.ch)), "글자를 눌러 봐요!");
    } else this.quiz(ctx);
  },

  /** 글자 합체 놀이로 가는 길이 열려 있나 (놀이가 있고 설정에서 숨기지 않음) */
  mergeOn() {
    return !!KP.GAMES.hmerge && !(KP.settings.get().hidden || {}).hmerge;
  },

  /* ================= 자음 · 모음 배우기 ================= */
  learn(ctx, kind, i, card) {
    const U = KP.u;
    const list = kind === "cons" ? ctx.H : ctx.V;
    const colors = kind === "cons" ? ctx.CC : ctx.VC;
    const [c, nm, ws] = list[i];
    const key = kind + i;
    const k = (ctx.wordIdx[key] = ctx.wordIdx[key] == null ? 0 : (ctx.wordIdx[key] + 1) % ws.length);
    const [w, em] = ws[k];
    ctx.seen.add(c);
    card.classList.add("seen");
    U.replay(card, "wig");
    KP.audio.note(KP.audio.SCALE[i % 8], { inst: "marimba", dur: 0.3, vol: 0.25 });
    ctx.spotCur = { kind, i };
    ctx.spot.style.setProperty("--c", colors[i]);
    ctx.spot.innerHTML = "";
    const box = U.el("div", "hgSpotBox");
    const row = U.el("div", "hgSpotRow");
    const pic = U.btn(KP.E(em) + '<span class="hgW"><b>' + w[0] + "</b>" + w.slice(1) + "</span>", "hgPic");
    // 자음은 '소리' 단추를 글자 아래에: [그] 누르면 "그! 그!" (ㅇ 은 소리가 없어 🤫)
    const snd = kind === "cons" ? ctx.sndOfC(c) : "";
    if (kind === "cons") {
      const col = U.el("div", "hgChCol");
      const chip = U.btn(snd ? KP.E("🔊") + snd : KP.E("🤫"), "hgSnd");
      chip.setAttribute("aria-label", snd ? snd + " 소리" : "소리 없음");
      ctx.tap(chip, () => {
        U.replay(chip, "wig");
        KP.voice.say(snd ? snd + "! " + snd + "! " + w + "의 " + w[0] + "!" : "이응은 소리가 없어요! " + w + "의 " + w[0] + "!");
      });
      col.append(U.el("span", "hgCh", c), chip);
      row.append(col, pic);
    } else row.append(U.el("span", "hgCh", c), pic);
    const btns = U.el("div", "hgBtns");
    const bWrite = U.btn(KP.ui("write", "✍️") + "따라 쓰기", "btn big primary");
    const bNext = U.btn(KP.ui("redo", "🔄") + "다른 낱말", "btn big");
    btns.append(bWrite, bNext);
    box.append(row, btns);
    ctx.spot.appendChild(box);
    ctx.spot.classList.add("on");
    ctx.tap(pic, () => KP.voice.say(this.natPick([w + "! " + w[0] + "!", w + "의 " + w[0] + "!"]))); // "돼!"처럼 한 글자 음성이 없으면 "돼지의 돼!"
    ctx.tap(bNext, () => this.learn(ctx, kind, i, card));
    ctx.tap(bWrite, () => {
      KP.nbWant = { id: "hwrite", ch: c, from: { id: "hangul", mode: ctx.m, name: "한글 놀이" } }; // 쓰기 공책에서 이 글자로 바로 (돌아오는 단추도)
      KP.open("hwrite");
    });
    // "기역! 그! 기차의 기!" (자음은 이름 + 소리) / "이응! 이응은 소리가 없어요! 오리의 오!" / "아! 아기의 아!"
    if (kind === "cons") KP.voice.say(nm + "! " + (snd ? snd + "! " : "이응은 소리가 없어요! ") + w + "의 " + w[0] + "!");
    else KP.voice.say(nm + "! " + w + "의 " + w[0] + "!");
    if (ctx.seen.size >= 6 && !ctx.suggested && this.mergeOn()) {
      ctx.suggested = true;
      ctx.after(3200, () => {
        if (ctx.m !== kind) return;
        U.replay(ctx.bMerge, "glow");
        KP.voice.say("글자 박사! 글자 합체도 해 볼까요?", { queue: true }); // 막 누른 카드 설명을 자르지 않게
      });
    }
    ctx.hint(() => (ctx.spot.classList.contains("on") ? bWrite : null), "손가락으로 따라 써 볼까요?");
  },
  closeSpot(ctx, quiet) {
    if (!ctx.spot.classList.contains("on")) return;
    ctx.spot.classList.remove("on");
    if (quiet) return;
    const cards = ctx.m === "cons" ? ctx.consCards : ctx.vowCards;
    ctx.hint(() => (cards || []).find((c) => !ctx.seen.has(c.dataset.ch)) || null, "다른 글자도 눌러 봐요!");
  },

  /* ================= 퀴즈 ================= */
  quiz(ctx) {
    const U = KP.u;
    const lv = ctx.level;
    // 다섯 판 중 세 번째: 자음 모두 찾기 (KP.letterHunt — abc.js 가 내보냄). 한 글자 고르기만 이어지지 않게
    if (ctx.round % 5 === 2 && KP.letterHunt) return this.quizHunt(ctx);
    // 낱말 읽기(read)는 첫 글자 단서가 있어도 어려워 3단계에만
    // findS(소리 듣고 자음 찾기, 2026-11-28)는 2·3단계에 하나 더. 4단계(형님): 받침 낱말 읽기(read2) 위주 + 소리·글자
    const types =
      lv === 1 ? ["first", "first", "findC"]
      : lv === 2 ? ["first", "findC", "findV", "hear", "findS"]
      : lv === 3 ? ["first", "reverse", "findV", "hear", "read", "findS"]
      : ["read2", "findS", "read2", "reverse", "read2", "hear"];
    let t = U.pick(types);
    if (t === ctx.lastType && types.length > 1) t = U.pick(types.filter((x) => x !== t));
    ctx.lastType = t;
    ctx.q.innerHTML = "";
    const n = lv === 1 ? 2 : lv === 2 ? 3 : 4;
    const cfg = this["q_" + t](ctx, n);
    this.ask(ctx, cfg);
  },
  /** 모두 찾기: "기역! 모두 찾아요!" — 1단계 8개 중 3개 · 2단계 10개 중 3개 · 3단계부터 12개 중 4개(닮은 자음 섞음) */
  quizHunt(ctx) {
    const U = KP.u;
    const self = this;
    const lv = ctx.level;
    const tk = ctx.qToken;
    ctx.lastType = "hunt";
    ctx.q.innerHTML = "";
    const ti = this.pickIdx(ctx);
    const [c, nm, ws] = ctx.H[ti];
    const nT = lv >= 3 ? 4 : 3,
      nO = lv === 1 ? 5 : lv === 2 ? 7 : 8;
    const like = [...ctx.LIKE.filter((g) => g.includes(c)).join("")].filter((x) => x !== c);
    const far = U.shuffle(ctx.H.map((h) => h[0]).filter((x) => x !== c && !like.includes(x)));
    const others = (lv >= 3 ? like.concat(far) : far).slice(0, nO);
    this.prog(ctx, ctx.round % 5);
    const ask = this.natPick([nm + "! 모두 찾아요!", U.josa(nm, "을/를") + " 찾아요!"]);
    const speak = () => KP.voice.say(ask);
    ctx.say("🔎 " + ask, false);
    ctx.instr = ask;
    speak();
    const next = KP.letterHunt(ctx, ctx.q, {
      targets: Array(nT).fill(c),
      others,
      color: ctx.CC[ti],
      big: KP.E("🔊"),
      onAsk: speak,
      onHit: () => KP.voice.say(nm + "!"),
      wrongMsg: (v) => this.natPick(["이건 " + ctx.nameOfC(v) + "! " + U.josa(nm, "을/를") + " 찾아봐요!", "이건 " + U.josa(ctx.nameOfC(v), "이에요/예요") + ". " + U.josa(nm, "을/를") + " 찾아봐요!"]),
      onDone: async (big) => {
        ctx.hint(null);
        U.replay(big, "pop");
        KP.audio.sfx("good");
        big.firstElementChild.innerHTML = KP.E(ws[0][1]);
        ctx.score.add();
        ctx.round++;
        self.prog(ctx, ((ctx.round - 1) % 5) + 1, true);
        const said = KP.voice.say(nm + "! " + ws[0][0] + "의 " + ws[0][0][0] + "!");
        await Promise.all([ctx.wait(1300), said]);
        if (!ctx._active || tk !== ctx.qToken) return;
        const ok = await ctx.win({ msg: "다 찾았어요!", quiet: true });
        if (ok && ctx.m === "quiz" && tk === ctx.qToken) self.quiz(ctx);
      },
    });
    ctx.hint(next, U.josa(nm, "을/를") + " 찾아요!");
  },
  /** 진행 표시: n 개 채움 (pop = 방금 찬 칸 통통) */
  prog(ctx, n, pop) {
    if (!ctx.prog) return;
    [...ctx.prog.children].forEach((d, i) => {
      d.classList.toggle("on", i < n);
      d.classList.remove("pop");
      if (pop && i === n - 1) KP.u.replay(d, "pop");
    });
  },
  /** 공통 묻기: cfg = {big, bigCls, color, list, right, render, cls, ask, speak, wrongMsg, sayRight, cl, cp, szl, szp} */
  ask(ctx, cfg) {
    const U = KP.u;
    const self = this;
    const tk = ctx.qToken;
    this.prog(ctx, ctx.round % 5);
    const big = U.el("div", "hgBig " + (cfg.bigCls || ""));
    big.style.setProperty("--c", cfg.color || "var(--ink)");
    big.innerHTML = cfg.big;
    KP.hangul.wire(big); // 받침 낱말 그림 카드: 못 읽으면 이모지로
    const ans = U.el("div", "hgAns");
    ans.style.setProperty("--cl", cfg.cl || cfg.list.length);
    ans.style.setProperty("--cp", cfg.cp || (cfg.list.length === 4 ? 2 : Math.min(cfg.list.length, 3)));
    ans.style.setProperty("--szl", cfg.szl || "clamp(70px,min(12vw,22vh),130px)");
    // 세로 화면 4지선다(2×2)는 가운데 작게 모여 아래가 비었음 → 보기를 키움
    const four = cfg.list.length === 4 && (cfg.cp || 2) === 2;
    ans.style.setProperty("--szp", four ? "clamp(80px,27vw,124px)" : cfg.szp || "clamp(64px,22vw,110px)");
    ctx.q.append(big, ans);
    let solved = false; // 정답 뒤 👂 을 누르면 정답 설명이 잘리던 것 막기
    if (cfg.bigCls === "ear") ctx.tap(big, () => !solved && KP.voice.say(cfg.speak));
    ctx.say(cfg.bubble || cfg.ask, false);
    ctx.instr = cfg.speak || cfg.ask;
    KP.voice.say(cfg.speak || cfg.ask);
    const btns = ctx.choices(ans, cfg.list, {
      cls: cfg.cls,
      render: cfg.render,
      right: cfg.right,
      wrongMsg: cfg.wrongMsg,
      onRight: async (v, b) => {
        U.replay(big, "yay");
        U.replay(b, "jump");
        KP.audio.sfx("good");
        solved = true;
        const said = KP.voice.say(cfg.sayRight(v));
        if (cfg.after) cfg.after(big, v);
        ctx.score.add();
        ctx.round++;
        self.prog(ctx, ((ctx.round - 1) % 5) + 1, true);
        await Promise.all([ctx.wait(1300), said]); // "기역! 그! 기차의 기!" 를 끝까지 듣고 다음 문제
        if (!ctx._active || tk !== ctx.qToken) return; // 그새 모드를 바꿨으면 지난 판 축하 안 함
        const bg = ctx.round % 5 === 0;
        const ok = await ctx.win({ big: bg, msg: bg ? "{부름} 한글 박사!" : ["딩동댕!", "맞았어요!", "참 잘했어요!", "멋져요!", "최고예요!"][(ctx.round - 1) % 5], quiet: !bg });
        if (ok && ctx.m === "quiz" && tk === ctx.qToken) self.quiz(ctx);
      },
    });
    // 틀린 보기는 흐려져 다시 못 누름 — 같은 것을 여러 번 눌러 단계가 내려가지 않게, 남은 것에서 찾게 (2026-12-24)
    btns.forEach((b) => !b.dataset.right && b.addEventListener("click", () => b.classList.add("hgOut")));
    ctx.hint(() => btns.find((b) => b.dataset.right), cfg.speak || cfg.ask);
  },
  /** 자연 음성(녹음 조각)이 있는 첫 문장 — 모두 없으면 첫 문장(기기 목소리) */
  natPick(list) {
    const nat = (t) => !!(KP.voice._natUrls && KP.voice._natUrls(t));
    return list.find(nat) || list[0];
  },
  /** 그림 보고 첫 자음: "기역으로 시작하는 건?" */
  q_first(ctx, n) {
    const U = KP.u;
    const ti = this.pickIdx(ctx, true);
    const [c, nm, ws] = ctx.H[ti];
    const t = U.pick(ws);
    const others = U.sample(ctx.H.filter((h) => h[0] !== c), n - 1).map((h) => U.pick(h[2]).concat([h[1]]));
    const ask = U.josa(nm, "으로/로") + " 시작하는 건 뭘까요?";
    return {
      big: c,
      color: ctx.CC[ti],
      list: U.shuffle([t.concat([nm]), ...others]),
      right: (v) => v[0] === t[0],
      render: (v) => KP.E(v[1]),
      cls: "hgOpt",
      bubble: c + " " + ask,
      ask,
      // "이건 기차! 기차의 기! 니은을 찾아봐요!" (조각이 없으면 "이건 기차! 니은을 찾아봐요!")
      wrongMsg: (v) =>
        this.natPick([
          "이건 " + v[0] + "! " + v[0] + "의 " + v[0][0] + "! " + U.josa(nm, "을/를") + " 찾아봐요!",
          "이건 " + v[0] + "! " + U.josa(nm, "을/를") + " 찾아봐요!",
          "이건 " + U.josa(v[0], "이에요/예요") + ". " + U.josa(v[0], "은/는") + " " + U.josa(v[2], "으로/로") + " 시작해요!",
        ]),
      sayRight: (v) => nm + "! " + v[0] + "!",
      cl: n,
      cp: n === 3 ? 3 : 2,
      szp: n === 3 ? "clamp(64px,22vw,96px)" : "clamp(70px,30vw,120px)",
    };
  },
  /** 자음 하나 고르기 (지난번과 다르게). noO: 이응 빼기 — '첫 소리' 문제에서 우산의 첫 소리는 [우]라 이응이 헷갈림(검토 A) */
  pickIdx(ctx, noO) {
    const n = ctx.H.length;
    let i = KP.u.rand(n);
    for (let k = 0; k < n && (i === ctx.lastI || (noO && ctx.H[i][0] === "ㅇ")); k++) i = (i + 1) % n;
    ctx.lastI = i;
    return i;
  },
  /** 그림 보고 첫 글자(자음) 고르기 — 모양이 닮은 글자끼리 */
  q_reverse(ctx, n) {
    const U = KP.u;
    const ti = this.pickIdx(ctx, true);
    const [c, nm, ws] = ctx.H[ti];
    const t = U.pick(ws);
    const like = (ctx.LIKE.find((g) => g.includes(c)) || "").replace(c, "");
    const pool = [...like].concat(U.shuffle(ctx.H.map((h) => h[0]).filter((x) => x !== c && !like.includes(x))));
    const ask = U.josa(t[0], "은/는") + " 무슨 글자로 시작할까요?";
    // 말은 "기차! 무슨 글자로 시작할까요?" 처럼 조각으로 (화면 글자는 그대로)
    const speak = this.natPick([ask, t[0] + "! 무슨 글자로 시작할까요?"]);
    return {
      big: KP.E(t[1]),
      list: U.shuffle([c, ...pool.slice(0, Math.min(3, n - 1))]),
      right: (v) => v === c,
      render: (v) => v,
      cls: "hgOpt letter",
      bubble: "❓ " + ask,
      ask,
      speak,
      wrongMsg: (v) => this.natPick(["이건 " + ctx.nameOfC(v) + "! " + t[0] + "! 첫 소리를 들어 봐요!", "이건 " + U.josa(ctx.nameOfC(v), "이에요/예요") + ". " + t[0] + "! 첫 소리를 들어 봐요!"]),
      sayRight: () => this.natPick([t[0] + "! " + U.josa(nm, "으로/로") + " 시작해요!", nm + "! " + t[0] + "의 " + t[0][0] + "!", t[0] + "! " + nm + "!"]),
      szl: "clamp(80px,min(12vw,22vh),130px)",
      szp: "clamp(70px,22vw,96px)",
    };
  },
  /** 자음 이름 듣고 찾기: "니은을 찾아요!" */
  q_findC(ctx, n) {
    const U = KP.u;
    const ti = this.pickIdx(ctx);
    const [c, nm] = ctx.H[ti];
    const like = (ctx.LIKE.find((g) => g.includes(c)) || "").replace(c, "");
    const pool = U.shuffle([...like]).concat(U.shuffle(ctx.H.map((h) => h[0]).filter((x) => x !== c && !like.includes(x))));
    const speak = U.josa(nm, "을/를") + " 찾아요!";
    return {
      big: KP.E("👂"),
      bigCls: "ear",
      speak,
      ask: speak,
      bubble: speak,
      list: U.shuffle([c, ...pool.slice(0, n - 1)]),
      right: (v) => v === c,
      render: (v) => v,
      cls: "hgOpt letter",
      wrongMsg: (v) => this.natPick(["이건 " + ctx.nameOfC(v) + "! " + U.josa(nm, "을/를") + " 찾아봐요!", "이건 " + U.josa(ctx.nameOfC(v), "이에요/예요") + ". " + U.josa(nm, "을/를") + " 찾아봐요!"]),
      sayRight: () => nm + "! 맞아요!",
      szl: "clamp(80px,min(12vw,22vh),130px)",
      szp: "clamp(70px,22vw,96px)",
    };
  },
  /** 모음 소리 듣고 찾기: "오를 찾아요!" — 닮은 모음끼리 */
  q_findV(ctx, n) {
    const U = KP.u;
    let vi = U.rand(ctx.V.length);
    if (vi === ctx.lastV) vi = (vi + 1) % ctx.V.length;
    ctx.lastV = vi;
    const [v, snd, ws] = ctx.V[vi];
    const like = (ctx.VLIKE.find((g) => g[0] === v) || "").slice(1);
    const pool = [...like].concat(U.shuffle(ctx.V.map((x) => x[0]).filter((x) => x !== v && !like.includes(x))));
    // "○○의 으!" 는 첫 글자가 그 모음 소리 그대로인 낱말로 (음악처럼 받침이 붙으면 "음악의 으"가 어색함 — 콜드 리뷰 2026-11-28)
    const w0 = (ws.find((w) => w[0][0] === snd) || ws[0])[0];
    const speak = U.josa(snd, "을/를") + " 찾아요! " + w0 + "의 " + snd + "!";
    const nameV = (x) => ctx.V.find((y) => y[0] === x)[1];
    return {
      big: KP.E("👂"),
      bigCls: "ear",
      speak,
      ask: speak,
      bubble: U.josa(snd, "을/를") + " 찾아요!",
      list: U.shuffle([v, ...pool.slice(0, n - 1)]),
      right: (x) => x === v,
      render: (x) => x,
      cls: "hgOpt letter",
      wrongMsg: (x) => this.natPick(["이건 " + nameV(x) + "! " + U.josa(snd, "을/를") + " 찾아봐요!", "이건 " + U.josa(nameV(x), "이에요/예요") + ". " + U.josa(snd, "을/를") + " 찾아봐요!"]),
      sayRight: () => snd + "! " + w0 + "의 " + snd + "!",
      szl: "clamp(80px,min(12vw,22vh),130px)",
      szp: "clamp(70px,22vw,96px)",
    };
  },
  /** 글자 듣고 찾기: "나를 찾아요!" — 같은 모음, 다른 자음 (나·다·라) */
  q_hear(ctx, n) {
    const U = KP.u;
    const vi = U.rand(5); // ㅏ ㅑ ㅓ ㅕ ㅗ 위주(쉬운 소리)
    const v = ["ㅏ", "ㅗ", "ㅜ", "ㅣ", "ㅓ"][vi];
    const cs = U.sample(ctx.H.map((h) => h[0]), n);
    const target = ctx.compose(cs[0], v);
    const list = U.shuffle(cs.map((c) => ctx.compose(c, v)));
    const ask = U.josa(target, "을/를") + " 찾아요!";
    // "가를 찾아요!" 녹음이 없는 글자가 많아 "가! 이 글자를 찾아요!" 조각으로 (화면 글자는 그대로)
    const speak = this.natPick([ask, target + "! 이 글자를 찾아요!"]);
    const w = ctx.wordFor(target);
    return {
      big: KP.E("👂"),
      bigCls: "ear",
      speak,
      ask,
      bubble: ask,
      list,
      right: (x) => x === target,
      render: (x) => x,
      cls: "hgOpt letter",
      wrongMsg: (x) => this.natPick(["이건 " + x + "! " + U.josa(target, "을/를") + " 찾아봐요!", "이건 " + x + "! 잘 듣고 찾아요! " + target + "!", "이건 " + U.josa(x, "이에요/예요") + ". " + U.josa(target, "을/를") + " 찾아봐요!"]),
      sayRight: () => target + "!" + (w ? " " + w[0] + "의 " + target + "!" : ""),
      after: (big) => {
        if (w) big.innerHTML = KP.E(w[1]) + "<span>" + target + "</span>";
      },
      szl: "clamp(80px,min(12vw,22vh),130px)",
      szp: "clamp(70px,22vw,96px)",
    };
  },
  /** 그림 보고 낱말 읽기: 첫 글자가 서로 다른 낱말들 중에서 */
  q_read(ctx, n) {
    const U = KP.u;
    const pool = U.shuffle(ctx.WORDS.filter((w) => w[0].length <= 3));
    const picked = [];
    for (const w of pool) {
      if (picked.length >= Math.min(n, 3)) break;
      if (picked.some((p) => p[0][0] === w[0][0] || p[1] === w[1])) continue;
      picked.push(w);
    }
    const t = picked[0];
    const ask = "이건 뭘까요? 글자를 찾아요!";
    return {
      big: KP.E(t[1]),
      list: U.shuffle(picked),
      right: (v) => v[0] === t[0],
      // 첫 글자를 크게·진하게 — 그림의 첫소리와 맞춰 볼 수 있게
      render: (v) => '<b class="hgFirst">' + v[0][0] + "</b>" + v[0].slice(1),
      cls: "hgOpt word",
      bubble: "❓ " + ask,
      ask,
      wrongMsg: (v) => this.natPick(["이건 " + v[0] + "! 첫 글자를 잘 봐요! " + t[0][0] + "!", "이건 " + v[0] + "! 첫 글자를 잘 봐요!", "이건 " + U.josa(v[0], "이에요/예요") + ". 첫 글자를 잘 봐요! " + t[0][0] + "!"]),
      sayRight: () => this.natPick([t[0] + "! " + U.josa(t[0][0], "으로/로") + " 시작해요!", t[0] + "! " + t[0] + "의 " + t[0][0] + "!", t[0] + "! " + t[0][0] + "!", t[0] + "!"]),
      cl: picked.length,
      cp: 1,
      szl: "clamp(80px,min(12vw,20vh),120px)",
      szp: "clamp(80px,24vw,110px)",
    };
  },

  /** 소리 듣고 자음 찾기: "그! 소리를 찾아요!" → ㄱ (이름이 아니라 소리, 2026-11-28 검토 A) — 이응은 소리가 없어 뺌 */
  q_findS(ctx, n) {
    const U = KP.u;
    const ti = this.pickIdx(ctx, true);
    const [c, nm, ws] = ctx.H[ti];
    const snd = ctx.sndOfC(c);
    const like = (ctx.LIKE.find((g) => g.includes(c)) || "").replace(c, "").replace("ㅇ", "");
    const pool = U.shuffle([...like]).concat(U.shuffle(ctx.H.map((h) => h[0]).filter((x) => x !== c && x !== "ㅇ" && !like.includes(x))));
    const w = ws[0][0];
    const speak = snd + "! " + snd + "! 소리를 찾아요!";
    return {
      big: KP.E("👂"), // 소리 글자(브)를 쓰면 모양으로 맞힐 수 있어 귀만
      bigCls: "ear",
      color: ctx.CC[ti],
      speak,
      ask: speak,
      bubble: "👂 소리를 찾아요!",
      list: U.shuffle([c, ...pool.slice(0, Math.min(n, 3) - 1)]),
      right: (v) => v === c,
      render: (v) => v,
      cls: "hgOpt letter",
      // "이건 니은! 느! 그! 소리를 찾아요!"
      wrongMsg: (v) => "이건 " + ctx.nameOfC(v) + "! " + ctx.sndOfC(v) + "! " + snd + "! 소리를 찾아요!",
      sayRight: () => nm + "! " + snd + "! " + w + "의 " + w[0] + "!",
      szl: "clamp(80px,min(12vw,22vh),130px)",
      szp: "clamp(70px,22vw,96px)",
    };
  },
  /** 4단계 받침 낱말 읽기: 그림(받침 낱말 카드)을 보고 낱말 고르기.
      보기는 첫 글자가 같거나(사탕·사자·사슴) 받침만 다른(공룡·고래) 낱말을 먼저 넣어서, 첫 글자만 보면 못 풂 → 끝까지 읽기 */
  q_read2(ctx, n) {
    const U = KP.u;
    const D = KP.hangul;
    let t = U.pick(ctx.CARDS);
    if (t[0] === ctx.lastR2) t = U.pick(ctx.CARDS.filter((x) => x[0] !== t[0]));
    ctx.lastR2 = t[0];
    const tw = t[0], f = tw[0];
    // 낱말 모음(받침 카드 + 한글 놀이 낱말), 같은 낱말·같은 그림은 한 번만
    const all = [];
    const seenW = new Set([tw]), seenE = new Set([t[1]]);
    ctx.CARDS.concat(ctx.WORDS).forEach((x) => {
      if (seenW.has(x[0]) || x[0].length > 3) return;
      seenW.add(x[0]);
      all.push(x);
    });
    // 헷갈리는 정도: 첫 글자 같음 3 > 받침만 다름(첫 글자의 자음+모음 같음) 2 > 첫 자음 같음 1
    const score = (x) => (x[0][0] === f ? 3 : D.cho(x[0]) === D.cho(f) && D.jung(x[0]) === D.jung(f) ? 2 : D.cho(x[0]) === D.cho(f) ? 1 : 0);
    const ranked = U.shuffle(all).sort((a, b) => score(b) - score(a));
    const k = Math.min(n, 3);
    const picked = [];
    for (const x of ranked) {
      if (picked.length >= k - 1) break;
      if (seenE.has(x[1])) continue;
      seenE.add(x[1]);
      picked.push(x);
    }
    const ask = "이건 뭘까요? 끝까지 읽어 봐요!";
    const list = U.shuffle([t, ...picked]);
    return {
      big: ctx.card(tw, t[1]),
      list,
      right: (v) => v[0] === tw,
      render: (v) => v[0],
      cls: "hgOpt word" + (list.some((v) => v[0].length > 2) ? " long" : ""),
      bubble: "❓ " + ask,
      ask,
      wrongMsg: (v) => "이건 " + v[0] + "! 끝까지 읽어 봐요!",
      sayRight: () => tw + "! " + tw + "!",
      cl: list.length,
      cp: 1,
      szl: "clamp(80px,min(12vw,20vh),120px)",
      szp: "clamp(80px,24vw,110px)",
    };
  },
});

;

/* ==== js/games/smart/hmerge.js ==== */
/* 글자 합체 — '점토 글자 공방': 작업대 위 점토 접시 두 개에 자모 조각을 올리면, 조각이 점토 기계 깔때기로 쏙 →
   덜컹·뿅! 하고 완성 글자 타일이 기계 창에서 나옴 (한글 놀이에서 떨어져 나옴)
   화면: 배경 그림(작업대·접시·기계, assets/play-clay/hmerge/bg.jpg — _shared/clay-stage.js 의 자르기만, 3D 없음)
     + 코드로 그리는 점토 글자 타일(자음 살구색·모음 하늘색·글자 크림색, 글자 모양은 글꼴 — 생성 그림에 글자를 맡기지 않음)
     + 아이가 칠한 인형(정면 그림, 없으면 기본 인형)이 작업대 옆에서 반응(맞으면 폴짝·하트)
   위쪽 작은 그림 단추로 단계를 고름(잠금 없음, 마지막으로 고른 단계를 "hmerge:stage" 에 기억, 처음은 1):
   1 합체(자유): 아래 받침판의 자음·모음 조각(각 3~4개, ›로 넘겨 보기)을 접시로 끌기(눌러도 됨) → 기계 → 글자 탄생
     "기역에 아 하면, 가! 가방의 가!" — 글자 타일 안에서 세로 모음(ㅏㅑㅓㅕㅣ)은 자음 오른쪽, 가로 모음(ㅗㅛㅜㅠㅡ)은 아래로 미끄러져 붙음.
     🔄 모음 돌리기: 같은 자음에 다음 모음(가→갸→거→겨…). 새 글자 6개마다 칭찬(자유 놀이라 열쇠 별은 없음)
   2 만들기: 소리(👂) 또는 그림(🦊 "여우의 여!")을 보고 자음 → 모음 조각을 차례로 접시에 (보기 3개, 닮은 모양 섞기)
   3 낱말: 받침 없는 두 글자 낱말 그림을 보고 접시 두 개에 글자를 하나씩 → 기계에서 낱말 타일 (보기 3개)
   4 쪼개기: 글자 타일을 가위로 싹둑 → 빈 홈에 맞는 자음·모음 조각을 끼우기 (보기 3개)
   5 받침(형님): 작은 단추 3개로 고름("hmerge:sub5", 2026-11-28 받침 계단)
     5-1 한 글자: 받침 없는 글자 + 받침 조각 → 기계 → 받침이 아래로 쏙 붙은 글자 (보기 3개)
     5-2 낱말: 받침 있는 두 글자 낱말(그림 카드 25장, KP.hangul.CARDS)을 보고 접시 두 개에 글자 → 낱말 타일.
         받침 글자 보기는 같은 글자에 받침만 다른 것(탕·탄·타)이라 받침을 봐야 풂
     5-3 소리: "감! 감!" 듣고 각·간·감 중에서 고르기 (대표 받침 ㄱㄴㄹㅁㅂㅇ, 모음은 ㅏ 하나로 받침 소리에만 귀 기울이게)
   📒 도감: 1~4단계에서 만든 받침 없는 글자 140칸(자음 14 × 모음 10)이 점토 판에 채워짐. 줄 하나를 다 채우면 도장·칭찬.
     가나다 노래판: 자음 칸(ㄱ)을 누르면 그 줄 "가 갸 거 겨…", 모음 칸(ㅏ)을 누르면 그 세로 줄 "가 나 다 라…", 🎵 는 가나다…하.
       한 글자씩 말이 끝나기를 기다렸다가(say 의 Promise) 다음 글자 — 칸이 차례로 반짝. 다른 칸을 누르거나 단계를 바꾸면 멈춤
     저장: KP.store "hmerge:dex" (만든 글자를 이어 붙인 문자열) — 설정의 백업/복원에 포함됨(store.js okKey 의 "이름:키" 규칙)
   글자 자료(자음·모음 표, compose 등)는 한글 놀이(hangul.js)가 내보내는 KP.hangul 을 setup 때 읽음 */
"use strict";
KP.game({
  id: "hmerge",
  icon: "🧲",
  name: "글자 합체",
  cat: "study",
  score: "⭐",
  setup(ctx) {
    const U = KP.u;
    const self = this;
    const D = (ctx.D = KP.hangul);
    const IMG = "assets/play-clay/hmerge/bg.jpg";
    KP.css("hmerge", `
      .hmWrap{flex:1;min-height:0;position:relative;margin:0 12px 10px;border-radius:24px;overflow:hidden;box-shadow:var(--shadow);
        background:linear-gradient(#b9763f,#97582c);touch-action:none;user-select:none;-webkit-user-select:none;--mh:56px;
        --hmC1:#ffa286;--hmC2:#ec6447;--hmC3:#b5462f;--hmV1:#8ccfff;--hmV2:#3a93e4;--hmV3:#276aab;--hmS1:#fff6da;--hmS2:#f1cd86;--hmS3:#bd8a43}
      .hmWrap [hidden]{display:none!important}
      .hmStage{position:absolute;left:0;top:0;z-index:0}
      /* 가로로 긴 화면(폰 가로): 양옆 자모판 뒤도 작업실 그림으로 — 가운데 그림을 이음매에서 거울처럼 뒤집어 이어 붙임(예전엔 갈색 빈 면) */
      .hmSide{position:absolute;z-index:0;pointer-events:none;background-repeat:no-repeat;transform:scaleX(-1)}
      .hmSide::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(70,38,14,.08),rgba(70,38,14,.34))}
      .hmSide.r::after{background:linear-gradient(270deg,rgba(70,38,14,.08),rgba(70,38,14,.34))}
      /* 단계 단추: 작업대 위 나무 선반의 작은 점토 단추 */
      .hmModes{position:absolute;left:0;right:0;top:0;height:var(--mh);z-index:10;display:flex;align-items:center;justify-content:center;gap:clamp(5px,1.2vw,12px);
        background:linear-gradient(#a86a3b,#8a532b);box-shadow:inset 0 -3px 0 rgba(0,0,0,.14),0 3px 6px rgba(60,30,10,.3)}
      /* 2026-11-28 Gemini 시안 '미니 스티커 팝': 둥근 네모(스퀴클)·흰 테두리·밝은 카라멜 그림자, 선택은 골드+노란 고리 */
      .hmMode{position:relative;width:var(--mb,calc(var(--mh) - 9px));height:var(--mb,calc(var(--mh) - 9px));flex:0 0 auto;border-radius:32%;display:flex;align-items:center;justify-content:center;padding:0;font-size:calc(var(--mb,var(--mh)) * .5);line-height:1;
        background:linear-gradient(#fff,#f5ede0);border:2.5px solid #fff;box-shadow:0 4px 0 #b3855c;transition:transform .15s}
      .hmMode .eui,.hmSubB .eui{width:76%;height:76%}
      .hmMode i{position:absolute;right:-6px;top:-6px;width:19px;height:19px;border-radius:50%;background:#8a532b;border:2px solid #fff;color:#fff;font-size:11px;line-height:15px;font-style:normal;text-align:center;box-sizing:border-box}
      .hmMode.sel{background:linear-gradient(#fff8db,#fcd34d);box-shadow:0 5px 0 #b45309,0 0 0 3px #fde047;transform:translateY(-2px)}
      .hmMode.sel i{background:#ef4444}
      .hmMode.glow{animation:glow 1s ease-in-out 3}
      /* 단추가 화면 폭 때문에 64px 보다 작을 때(폰): 누르는 자리는 위아래·옆 틈까지 넓힘 */
      .hmMode::before{content:"";position:absolute;inset:min(0px,calc((var(--mb,56px) - 66px) / 2)) -3px;border-radius:30%}

      /* 기계: 배경 그림의 기계 부분을 한 장 더 겹쳐 흔들기 · 창 빛 */
      .hmMach{position:absolute;z-index:1;background-repeat:no-repeat;
        -webkit-mask-image:radial-gradient(ellipse 50% 50% at 50% 50%,#000 72%,transparent 100%);mask-image:radial-gradient(ellipse 50% 50% at 50% 50%,#000 72%,transparent 100%)}
      .hmMach.run{animation:hmRattle .55s}
      @keyframes hmRattle{12%{transform:translate(-3px,1px) rotate(-1.4deg)}30%{transform:translate(3px,-2px) rotate(1.3deg)}50%{transform:translate(-2px,1px) rotate(-.9deg)}70%{transform:translate(2px,-1px) rotate(.6deg)}88%{transform:translate(-1px,0)}}
      .hmWinG{position:absolute;z-index:2;pointer-events:none;border-radius:50%;opacity:0;transition:opacity .3s;
        background:radial-gradient(circle,rgba(255,252,215,.95),rgba(255,224,130,.65) 42%,rgba(255,200,80,0) 72%)}
      .hmWinG.on{opacity:1;animation:hmPulse .28s ease-in-out infinite alternate}
      @keyframes hmPulse{to{transform:scale(1.18)}}

      /* 접시(놓는 자리) */
      .hmPlate{position:absolute;z-index:3;border-radius:50%;pointer-events:none;transition:box-shadow .2s,background .2s}
      /* 지금 놓을 접시 빛은 가장 밝은 모습을 따로 한 장(::after)에 그려 두고 밝기만 바꿈 (매번 다시 칠하면 저가 태블릿이 버벅임) */
      .hmPlate::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;opacity:0;
        box-shadow:0 0 0 6px rgba(255,232,130,.95),0 0 26px 10px rgba(255,240,170,.7);background:rgba(255,246,205,.3)}
      .hmPlate.now{animation:none}
      .hmPlate.now::after{animation:hmPlateGlow 1.1s ease-in-out infinite alternate}
      @keyframes hmPlateGlow{to{opacity:1}}
      .hmPlate.dropHover,.hmTile.dropHover{box-shadow:0 0 0 7px rgba(255,255,255,.95),0 0 26px 10px rgba(255,236,160,.8)!important;animation:none}
      .hmPlate.dropHover::after{animation:none}
      .hmPlate.dropHover{background:rgba(255,250,222,.3)!important}

      /* 점토 글자 타일: 두께(아래 그림자) · 위 하이라이트 · 약한 결 */
      .hmTile{position:absolute;left:0;top:0;z-index:4;width:var(--t);height:var(--t);border-radius:30%;padding:0;border:0;display:flex;align-items:center;justify-content:center;line-height:1;
        font-size:calc(var(--t) * .62);color:#fff;touch-action:none;
        background:radial-gradient(58% 38% at 30% 17%,rgba(255,255,255,.5),rgba(255,255,255,0) 72%),
          repeating-radial-gradient(circle at 72% 84%,rgba(255,255,255,0) 0 3px,rgba(255,255,255,.06) 3px 4px),
          linear-gradient(165deg,var(--a),var(--b));
        box-shadow:inset 0 calc(var(--t) * -.07) calc(var(--t) * .08) rgba(0,0,0,.16),inset 0 calc(var(--t) * .03) calc(var(--t) * .03) rgba(255,255,255,.55),
          0 calc(var(--t) * .07) 0 var(--d),0 calc(var(--t) * .12) calc(var(--t) * .1) rgba(70,35,10,.33);
        text-shadow:0 calc(var(--t) * .025) 0 rgba(0,0,0,.2),0 calc(var(--t) * -.012) 0 rgba(255,255,255,.35)}
      .hmTile .g{pointer-events:none;transform:translateY(-3%)}
      .hmTile.c{--a:var(--hmC1);--b:var(--hmC2);--d:var(--hmC3)}
      .hmTile.v{--a:var(--hmV1);--b:var(--hmV2);--d:var(--hmV3)}
      .hmTile.s{--a:var(--hmS1);--b:var(--hmS2);--d:var(--hmS3);color:#5a3a86;text-shadow:0 calc(var(--t) * .02) 0 rgba(255,255,255,.75)}
      .hmTile.word{width:calc(var(--t) * 1.8);border-radius:calc(var(--t) * .3);font-size:calc(var(--t) * .56);letter-spacing:.04em}
      .hmTile.land{animation:hmLand .4s cubic-bezier(.3,1.5,.5,1)}
      @keyframes hmLand{0%{transform:scale(1.12,.8)}50%{transform:scale(.94,1.07)}100%{transform:none}}
      .hmTile.boom{animation:popBig .5s cubic-bezier(.2,1.6,.4,1)}
      .hmTile.yay{animation:jumpA .5s 2}
      .hmTile.now{animation:hmTileGlow 1.1s ease-in-out infinite alternate}
      @keyframes hmTileGlow{to{box-shadow:inset 0 -6px 8px rgba(0,0,0,.12),0 6px 0 var(--d),0 0 0 6px rgba(255,228,120,.85),0 0 24px 8px rgba(255,236,160,.6)}}
      .hmTile.fly{z-index:7;pointer-events:none}
      .hmTag{position:absolute;left:-14%;bottom:-14%;display:flex;flex-direction:column;align-items:center;background:#fffaf0;border-radius:18px;padding:3px 9px 2px;
        box-shadow:0 4px 0 #d6b993,0 6px 8px rgba(70,35,10,.25);font-size:clamp(13px,calc(var(--t) * .1),19px);color:#5a3a86;text-shadow:none;letter-spacing:0;animation:popIn .35s}
      .hmTag .e{font-size:calc(var(--t) * .26)}

      /* 글자 상자: 조각(자음 c·모음 v·받침 j)이 모음 모양에 따라 자리를 잡고, 합체(fused)하면 글꼴 글자 하나로 */
      .hmSyl{position:relative;width:var(--s);height:var(--s);font-size:var(--s);line-height:1;flex:0 0 auto}
      .hmP,.hmG{position:absolute;display:flex;align-items:center;justify-content:center;line-height:1}
      .hmP{left:0;top:0;width:100%;height:100%;font-size:.62em;
        transition:left .45s cubic-bezier(.3,1.3,.5,1),top .45s cubic-bezier(.3,1.3,.5,1),width .45s,height .45s,font-size .45s,opacity .3s}
      .hmP.j{opacity:0;top:72%;height:28%}
      .hmSyl.T .hmP.c{left:3%;width:53%}
      .hmSyl.T .hmP.v{left:50%;width:47%}
      .hmSyl.W .hmP.c{top:3%;height:52%}
      .hmSyl.W .hmP.v{top:43%;height:52%}
      .hmSyl.apart .hmP{font-size:.5em}
      .hmSyl.apart .hmP.c{left:0;width:46%;top:0;height:100%}
      .hmSyl.apart .hmP.v{left:54%;width:46%;top:0;height:100%}
      .hmSyl.J .hmP{font-size:.47em}
      .hmSyl.J.T .hmP.c,.hmSyl.J.T .hmP.v{top:1%;height:57%}
      .hmSyl.J.W .hmP.c{top:0;height:37%}
      .hmSyl.J.W .hmP.v{top:24%;height:37%}
      .hmSyl.J .hmP.j{opacity:1;top:57%;height:42%}
      .hmP.q{color:rgba(120,80,40,.38)!important;text-shadow:none}
      .hmP.q::before{content:"";position:absolute;inset:8%;border-radius:24%;background:rgba(150,100,45,.16);
        box-shadow:inset 0 4px 6px rgba(110,65,20,.42),inset 0 -2px 2px rgba(255,255,255,.6)}
      .hmP.got{animation:popIn .35s cubic-bezier(.2,1.5,.4,1)}
      .hmG{inset:0;font-size:.84em;opacity:0;transform:scale(.5);transition:opacity .25s,transform .45s cubic-bezier(.2,1.6,.4,1)}
      .hmSyl.fused .hmG{opacity:1;transform:translateY(-3%)}
      .hmSyl.fused .hmP{opacity:0}
      .hmSyl.noAnim .hmP,.hmSyl.noAnim .hmG{transition:none}

      /* 묻는 카드(그림·귀) — 점토 판 */
      .hmAsk{position:absolute;z-index:4;width:var(--t);height:var(--t);display:flex;flex-direction:column;align-items:center;justify-content:center;border-radius:24%;line-height:1;
        background:radial-gradient(90% 70% at 30% 14%,#fff,rgba(255,255,255,0) 60%),linear-gradient(170deg,#fffaf0,#efdfc2);
        box-shadow:inset 0 -6px 8px rgba(140,100,50,.18),0 6px 0 #c6a273,0 10px 14px rgba(70,35,10,.3)}
      .hmAsk .e{font-size:calc(var(--t) * .56)}
      .hmAsk .hmW{font-size:calc(var(--t) * .17);color:#5a3a86;margin-top:3%;letter-spacing:.06em}
      .hmAsk .hmW i{font-style:normal;color:#e8604a}
      .hmAsk.yay{animation:jumpA .5s 2}

      /* 인형 친구 */
      .hmDoll{position:absolute;z-index:5;transform-origin:50% 100%}
      .hmDoll::before{content:"";position:absolute;left:18%;right:18%;bottom:-2%;height:10%;border-radius:50%;background:rgba(60,28,8,.3);filter:blur(3px)}
      .hmDoll img{position:relative;width:100%;height:100%;object-fit:contain;display:block;pointer-events:none;filter:drop-shadow(0 4px 4px rgba(60,30,10,.3));transform-origin:50% 100%;animation:hmBreath 2.8s ease-in-out infinite}
      @keyframes hmBreath{50%{transform:scale(1.015,1.03)}}
      .hmDoll.hop{animation:hmHop .5s cubic-bezier(.3,0,.5,1) 2}
      @keyframes hmHop{0%,100%{transform:none}22%{transform:scale(1.07,.9)}55%{transform:translateY(-20%) scale(.96,1.06)}}
      .hmDoll.huh{animation:hmHuh .6s ease-in-out}
      @keyframes hmHuh{25%{transform:rotate(-7deg)}70%{transform:rotate(6deg)}}

      /* 받침판(조각 놓는 곳) */
      .hmTray{position:absolute;z-index:6;pointer-events:none;--tt:84px;--gap:8px}
      .hmGrp{position:absolute;left:0;top:0;display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:var(--gap);padding:calc(var(--gap) * 1.2);pointer-events:auto;
        border-radius:calc(var(--tt) * .38);background:linear-gradient(#f7e9d3,#e9d0aa);
        box-shadow:inset 0 4px 6px rgba(120,80,30,.24),inset 0 -2px 0 rgba(255,255,255,.6),0 4px 0 #a9773f,0 8px 12px rgba(50,25,8,.3)}
      .hmGrp .hmTile{position:relative;z-index:1;--t:var(--tt);flex:0 0 auto}
      .hmGrp .hmTile.dragging{z-index:30}
      .hmGrp .hmTile.used{opacity:.28}
      .hmGrp .hmTile.pin{animation:popIn .3s cubic-bezier(.2,1.5,.4,1) both;animation-delay:calc(var(--i) * 40ms)}
      .hmPg{position:relative;width:calc(var(--tt) * .6);height:var(--tt);border-radius:calc(var(--tt) * .3);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8%;padding:0;flex:0 0 auto;
        background:linear-gradient(#fffaf0,#eedbbd);box-shadow:inset 0 -3px 4px rgba(120,80,30,.2),0 4px 0 #c49966;color:#8a532b;font-size:calc(var(--tt) * .5);line-height:.8}
      .hmPg:active{transform:translateY(3px)}
      .hmPg span{display:flex;gap:3px}
      .hmPg span b{width:6px;height:6px;border-radius:50%;background:#d8bb92}
      .hmPg span b.on{background:#8a532b}
      [data-l="wide"] .hmPg{width:var(--tt)}
      .hmSpin{position:absolute;z-index:7;width:var(--sz);height:var(--sz);border-radius:50%;padding:0;display:flex;align-items:center;justify-content:center;font-size:calc(var(--sz) * .5);
        background:radial-gradient(circle at 35% 28%,#fffaf0,#f0ddc0 60%,#d6b993);box-shadow:inset 0 -3px 4px rgba(120,80,40,.25),0 4px 0 #a9773f,0 6px 10px rgba(60,30,10,.3)}
      .hmSpin:active{transform:translateY(3px)}
      .hmSpin.go .e{animation:spin .5s}
      .hmFx{position:absolute;inset:0;z-index:8;pointer-events:none;overflow:hidden}
      .hmCut{position:absolute;left:0;top:0;line-height:1;transition:transform .75s ease-in-out}

      /* 도감: 점토 판에 글자 조각이 채워짐 */
      .hmDexV{position:absolute;left:0;right:0;bottom:0;top:var(--mh);z-index:9;overflow-y:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y;
        padding:10px 10px 18px;display:flex;flex-direction:column;align-items:center;gap:8px;background:rgba(80,42,16,.45)}
      .hmDexTop{display:flex;align-items:center;gap:8px;font-size:clamp(18px,2.4vw,26px);color:#5a3a86;flex:0 0 auto;background:#fffaf0;border-radius:20px;padding:4px 16px;box-shadow:0 4px 0 #c6a273}
      .hmDexTop .e{font-size:1.3em}
      .hmDexTop b{font-weight:400;color:#e8604a}
      .hmSlab{flex:0 0 auto;border-radius:clamp(16px,3vw,30px);padding:clamp(7px,1.6vw,16px);
        background:radial-gradient(120% 80% at 30% 8%,#eeb083,#cd8150 70%);box-shadow:inset 0 6px 10px rgba(255,222,186,.55),inset 0 -8px 12px rgba(90,40,10,.32),0 7px 0 #8a4a22,0 12px 20px rgba(30,15,5,.4)}
      .hmGridD{display:grid;grid-template-columns:repeat(11,minmax(0,1fr));gap:clamp(3px,.6vw,7px);width:min(calc(100vw - 70px),860px,max(290px,calc((100dvh - 250px) * .72)))}
      .hmDc,.hmDh{aspect-ratio:1;min-height:0;height:auto;border-radius:26%;display:flex;align-items:center;justify-content:center;font-size:clamp(12px,min(1.9vw,2.5vh),26px);line-height:1;min-width:0;padding:0;overflow:hidden;border:0}
      .hmDc{background:#b8693a;color:rgba(255,215,180,.32);box-shadow:inset 0 3px 4px rgba(70,28,5,.5),inset 0 -1px 0 rgba(255,212,170,.4)}
      .hmDc.on{color:var(--c);background:radial-gradient(90% 70% at 32% 16%,rgba(255,255,255,.7),rgba(255,255,255,0) 60%),linear-gradient(165deg,#fffaf0,#f3dcae);
        box-shadow:inset 0 -3px 4px rgba(120,70,20,.2),0 3px 0 #8a4a22}
      .hmDc.new{animation:hmNew 1.2s ease-in-out 2}
      @keyframes hmNew{50%{transform:scale(1.18);box-shadow:0 0 0 5px rgba(255,226,110,.85)}}
      .hmDh{color:#fff6e6;background:transparent;position:relative;overflow:visible;text-shadow:0 2px 0 rgba(90,40,10,.45)}
      .hmDh .hmStamp{position:absolute;inset:-12%;display:flex;align-items:center;justify-content:center;pointer-events:none;animation:popBig .5s cubic-bezier(.2,1.6,.4,1)}
      .hmDh .hmStamp .e{width:100%;height:100%;opacity:.9}
      /* 가나다 노래판: 읽는 칸이 차례로 반짝 */
      button.hmDh{cursor:pointer}
      .hmDh.song{background:rgba(255,236,150,.35);border-radius:26%}
      .hmDc.sing{animation:hmSing .5s ease-out;box-shadow:0 0 0 4px #ffe27a,0 0 18px 6px rgba(255,236,160,.85)!important;position:relative;z-index:2}
      .hmDc.sing:not(.on){color:#fff6e0;background:#d58a52}
      @keyframes hmSing{0%{transform:scale(1)}35%{transform:scale(1.28)}100%{transform:scale(1.08)}}
      /* 5단계 작은 단추(한 글자·낱말·소리) */
      .hmSub{position:absolute;z-index:9;display:flex;gap:8px}
      .hmSub.col{flex-direction:column}
      .hmSubB{position:relative;width:var(--sb);height:var(--sb);border-radius:32%;padding:0;display:flex;align-items:center;justify-content:center;font-size:calc(var(--sb) * .5);line-height:1;
        background:linear-gradient(#fff,#f5ede0);border:2.5px solid #fff;box-shadow:0 4px 0 #b3855c}
      .hmSubB.sel{background:linear-gradient(#fff8db,#fcd34d);box-shadow:0 5px 0 #b45309,0 0 0 3px #fde047}
      .hmSubB.glow{animation:glow 1s ease-in-out 3}
      .hmSubB i{position:absolute;right:-6px;top:-6px;min-width:19px;height:19px;border-radius:10px;background:#8a532b;border:2px solid #fff;color:#fff;font-size:11px;line-height:15px;font-style:normal;text-align:center;padding:0 3px;box-sizing:border-box}
      .hmSubB.sel i{background:#ef4444}
      .hmAsk.ear .hmW{font-size:calc(var(--t) * .22)}
    `);

    /* ---------- 자료 ---------- */
    // 받침 없는 글자 140칸 (자음 14 × 모음 10, 표 순서)
    ctx.ALL = [];
    D.H.forEach(([c]) => D.V.forEach(([v]) => ctx.ALL.push(D.compose(c, v))));
    ctx.ALLSET = new Set(ctx.ALL);
    const ci = (s) => D.H.findIndex((h) => h[0] === D.cho(s));
    const vi = (s) => D.V.findIndex((x) => x[0] === D.jung(s));
    ctx.ci = ci;
    ctx.vi = vi;
    // 받침판에 놓는 차례: 자음은 표 순서, 모음은 쉬운 것부터(세로·가로 모음이 섞이게)
    ctx.CORD = D.H.map((h, i) => i);
    ctx.VORD = [..."ㅏㅓㅗㅜㅡㅣㅑㅕㅛㅠ"].map((ch) => D.V.findIndex((x) => x[0] === ch)).filter((i) => i >= 0);
    // 그림이 있는 첫 글자 (2단계 그림 문제): 표 안의 글자마다 wordFor 낱말
    ctx.PIC = ctx.ALL.map((s) => D.wordFor(s)).filter(Boolean);
    // 3단계 낱말: 받침 없는 두 글자 (두 글자 모두 140칸 안)
    ctx.W2 = [
      ["나무", "🌳"], ["하마", "🦛"], ["오이", "🥒"], ["기차", "🚂"], ["포도", "🍇"], ["바다", "🌊"], ["우유", "🥛"], ["모자", "🎩"],
      ["나비", "🦋"], ["사자", "🦁"], ["치마", "👗"], ["피자", "🍕"], ["지구", "🌍"], ["거미", "🕷️"], ["가지", "🍆"], ["다리", "🦵"],
      ["모기", "🦟"], ["지도", "🗺️"], ["아기", "👶"], ["여우", "🦊"], ["야구", "⚾"], ["버스", "🚌"], ["치즈", "🧀"],
      ["주스", "🧃"], ["라마", "🦙"], ["휴지", "🧻"], ["비누", "🧼"], ["기타", "🎸"], ["커피", "☕"], ["고추", "🌶️"],
    ].filter((w) => {
      const ok = w[0].length === 2 && [...w[0]].every((s) => ctx.ALLSET.has(s));
      if (!ok) console.warn("hmerge: 3단계 낱말 아님", w[0]);
      return ok;
    });
    // 5단계 받침 낱말: 앞 글자(받침 없는 글자)가 140칸 안 + 받침은 쉬운 홑받침
    ctx.JPOOL = "ㄱㄴㄹㅁㅂㅅㅇ";
    ctx.BAT = [
      ["곰", "🐻"], ["달", "🌙"], ["밤", "🌰"], ["문", "🚪"], ["산", "⛰️"], ["밥", "🍚"], ["공", "⚽"], ["물", "💧"],
      ["불", "🔥"], ["눈", "👀"], ["별", "⭐"], ["말", "🐴"], ["집", "🏠"], ["손", "✋"], ["발", "🦶"], ["돈", "💰"],
      ["잠", "😴"], ["국", "🍲"], ["약", "💊"], ["옷", "👕"], ["귤", "🍊"],
    ].filter((w) => {
      const s = w[0];
      const ok = ctx.ALLSET.has(D.compose(D.cho(s), D.jung(s))) && ctx.JPOOL.includes(D.jong(s)) && D.jong(s) !== "";
      if (!ok) console.warn("hmerge: 5단계 낱말 아님", s);
      return ok;
    });

    // 5-2 받침 낱말: 받침 있는 두 글자 낱말 그림 카드 25장 (hangul.js 의 KP.hangul.CARDS — 쓰기 공책과 같은 낱말)
    ctx.BW = (D.CARDS || []).filter((w) => w[0].length === 2 && [...w[0]].some((x) => D.jong(x)));
    // 5-3 받침 소리: 대표 받침 6개 × 쉬운 글자(ㅏ 줄 8개) — "각? 간? 감?"
    ctx.JREP = "ㄱㄴㄹㅁㅂㅇ";
    ctx.SBASE = "가나다마바사아자";
    /* ---------- 배경 그림과 그림 위 자리 (그림 비율 0~1, 1600×896) ---------- */
    ctx.BG = { file: IMG, img: [1600, 896], vh: 0.3, near: 0.2, fov: 34, focus: [0.55, 0.62], focusP: [0.56, 0.6] };
    ctx.UV = {
      pl: [[0.318, 0.728, 0.298, 0.215], [0.665, 0.728, 0.303, 0.215]], // 접시 [가운데 u, v, 폭, 높이]
      fun: [0.845, 0.215], // 깔때기 입구
      win: [0.811, 0.465, 0.085, 0.17], // 빛나는 창
      mach: [0.735, 0.17, 0.945, 0.67], // 기계 전체 (흔들 부분)
      wall: 0.27, // 빈 벽 왼쪽 끝 (오른쪽 끝은 기계)
      table: 0.585, // 작업대 윗면 뒤쪽 가장자리
      doll: [0.085, 0.86], // 인형 발 자리(작업대 왼쪽)
    };

    /* ---------- 화면 틀 ---------- */
    const wrap = (ctx.wrap = U.el("div", "hmWrap"));
    ctx.stage = U.el("div", "hmStage");
    ctx.sides = [U.el("div", "hmSide"), U.el("div", "hmSide r")];
    ctx.sides.forEach((el) => ((el.style.backgroundImage = 'url("' + IMG + '")'), (el.hidden = true)));
    ctx.mach = U.el("div", "hmMach");
    ctx.mach.style.backgroundImage = 'url("' + IMG + '")';
    ctx.winGlow = U.el("div", "hmWinG");
    ctx.plates = [0, 1].map((i) => U.el("div", "hmPlate p" + i));
    ctx.doll = U.el("div", "hmDoll", '<img alt="" draggable="false">');
    ctx.dollImg = ctx.doll.firstChild;
    ctx.doll.hidden = true;
    ctx.tray = U.el("div", "hmTray");
    ctx.gC = U.el("div", "hmGrp c");
    ctx.gV = U.el("div", "hmGrp v");
    ctx.gO = U.el("div", "hmGrp o");
    ctx.tray.append(ctx.gC, ctx.gV, ctx.gO);
    ctx.spin = U.btn(KP.ui("redo", "🔄"), "hmSpin");
    ctx.spin.setAttribute("aria-label", "모음 돌리기");
    ctx.spin.hidden = true;
    ctx.fx = U.el("div", "hmFx");
    ctx.dexV = U.el("div", "hmDexV");
    ctx.dexV.hidden = true;
    ctx.modes = U.el("div", "hmModes");
    wrap.append(ctx.stage, ...ctx.sides, ctx.mach, ctx.winGlow, ...ctx.plates, ctx.doll, ctx.tray, ctx.spin, ctx.fx, ctx.dexV, ctx.modes);
    ctx.body.appendChild(wrap);

    ctx.STAGES = [
      [1, "🧲", "합체", "hm-merge"],
      [2, "🔨", "만들기", "hm-build"],
      [3, "🧱", "낱말", "hm-blocks"],
      [4, "✂️", "쪼개기", "hm-split"],
      [5, "👇", "받침", "hm-batchim"],
    ];
    ctx.bSt = ctx.STAGES.map(([n, em, t, ui]) => {
      const b = U.btn(KP.ui(ui, em) + "<i>" + n + "</i>", "hmMode");
      b.setAttribute("aria-label", t);
      ctx.tap(b, () => self.go(ctx, n));
      ctx.modes.appendChild(b);
      return b;
    });
    ctx.bDex = U.btn(KP.ui("hm-dex", "📒"), "hmMode dex");
    ctx.bDex.setAttribute("aria-label", "도감");
    ctx.tap(ctx.bDex, () => self.go(ctx, "dex"));
    ctx.modes.appendChild(ctx.bDex);

    // 5단계 작은 단추: 1 한 글자(곰) · 2 낱말(사탕) · 3 소리(👂)
    ctx.sub = U.el("div", "hmSub");
    ctx.sub.hidden = true;
    ctx.SUBS = [[1, "🐻", "한 글자", "sub-one"], [2, "🍬", "받침 낱말", "sub-word"], [3, "👂", "받침 소리", "sub-listen"]];
    ctx.bSub = ctx.SUBS.map(([n, em, t, ui]) => {
      const b = U.btn(KP.ui(ui, em) + "<i>5-" + n + "</i>", "hmSubB");
      b.setAttribute("aria-label", t);
      ctx.tap(b, () => {
        if (ctx.sub5 === n && ctx.st === 5) return;
        ctx.sub5 = n;
        KP.store.set("hmerge:sub5", n);
        self.go(ctx, 5);
      });
      ctx.sub.appendChild(b);
      return b;
    });
    wrap.insertBefore(ctx.sub, ctx.dexV);
    ctx.tap(ctx.spin, () => self.spinV(ctx));
    ctx.tap(ctx.mach, () => {
      if (ctx.st === 1 && ctx.fs && !ctx.busy) self.sayMerge(ctx, ctx.fc, ctx.fv);
    });
    ctx.tap(ctx.doll, () => {
      KP.pfx.sound("boing");
      self.dollYay(ctx, 2);
    });
    ctx.onPlate = [null, null];
    ctx.token = 0;
    if (window.ResizeObserver) new ResizeObserver(() => self.layout(ctx)).observe(wrap);
  },

  async start(ctx) {
    const U = KP.u;
    ctx.round = 0;
    ctx.wins = {};
    ctx.freeNew = 0;
    ctx.freeMade = 0;
    ctx.dexNew = new Set();
    ctx.dex = this.loadDex();
    ctx.pgC = ctx.pgV = 0;
    const tok = ++ctx.token;
    if (ctx.cs) ctx.cs.dispose();
    ctx.cs = KP.clayStage.create(ctx.stage, ctx.BG, { flat: true });
    ctx.cs.onResize = () => this.layout(ctx);
    ctx.sub5 = +KP.store.get("hmerge:sub5", 1);
    if (!(ctx.sub5 >= 1 && ctx.sub5 <= 3)) ctx.sub5 = 1;
    let st = +KP.store.get("hmerge:stage", 1);
    if (!(st >= 1 && st <= 5)) st = 1;
    this.layout(ctx);
    this.go(ctx, st, true);
    // 반응하는 인형 친구: 아이가 칠한 인형(정면 그림) → 없으면 기본 인형 (2D 그림만 — 가벼움)
    let src = "";
    try {
      const ds = KP.dollActor ? await KP.dollActor.painted() : [];
      const it = ds.length ? U.pick(ds) : null;
      src = (it && KP.safeImg(it.thumb)) || "";
    } catch (e) {}
    if (tok !== ctx.token || !ctx._active) return;
    if (!src && KP.DOLL && KP.DOLL.thumbUrl) src = KP.DOLL.thumbUrl(U.pick(KP.DOLL.ORDER || ["bear"]));
    if (src) {
      ctx.dollImg.src = src;
      ctx.doll.hidden = false;
      this.layout(ctx);
    }
  },
  stop(ctx) {
    ctx.token++;
    ctx.songTk = (ctx.songTk || 0) + 1; // 가나다 노래 멈춤
    ctx.tk = (ctx.tk || 0) + 1;
    ctx.wrap.querySelectorAll(".hmDyn").forEach((e) => e.remove());
    ctx.onPlate = [null, null];
    ctx.winGlow.classList.remove("on"); // 빛나는 중에 나가도 다시 들어왔을 때 계속 깜박이지 않게
    if (ctx.cs) ctx.cs.dispose();
    ctx.cs = null;
  },

  /* ================= 말하는 문장 (게임과 lines() 가 같이 씀 — 녹음된 조각을 최대한 재사용) ================= */
  TX: {
    intro: "자음 하나, 모음 하나를 골라요. 둘이 만나면 글자가 돼요!",
    hintC: "자음을 눌러 봐요!",
    hintV: "이번엔 모음!",
    spin: "모음을 돌려 봐요!",
    // 2단계
    make: (s, w) => (w && w[0] !== s ? w[0] + "의 " + s + "! " : s + "! ") + "만들어 봐요! 먼저 자음!",
    cWrong: (s) => "첫 소리를 잘 들어 봐요! " + s + "!",
    vWrong: (s, snd) => s + "! " + snd + " 소리를 찾아요!",
    cRight: (nm) => nm + "! 이번엔 모음!",
    // 3단계
    w1: (w) => w + "! 첫 글자를 찾아요!",
    w2: (t) => t + "! 다음 글자를 찾아요!",
    wWrong: (w, k) => w + "! " + (k ? "다음 글자를 찾아요!" : "첫 글자를 찾아요!"),
    wDone: (w) => w + "! " + w + "!",
    // 4단계
    cut: (s) => s + "! 싹둑싹둑!",
    cutC: "먼저 자음!",
    cutCWrong: (s) => s + "! 첫 소리를 잘 들어 봐요!",
    cutVWrong: (s, snd) => s + "! " + snd + " 소리를 찾아요!",
    // 5단계
    bat: (s, base) => s + "! " + base + "! 받침을 붙여 봐요!",
    batWrong: (s) => s + "! 잘 들어 봐요!",
    batRight: (base, jn, s) => base + "에 " + jn + " 받침, " + s + "!",
    // 5-2 받침 낱말 (첫·다음 글자 안내는 3단계 w1·w2 를 같이 씀)
    bwWrong: (w) => w + "! 받침을 잘 봐요!",
    bwJ: (s, jn) => s + "! " + jn + " 받침!",
    // 5-3 받침 소리
    bs: (s) => s + "! " + s + "! 받침 소리를 잘 들어요!",
    bsWrong: (x, s) => "이건 " + x + "! " + s + "! 받침 소리를 잘 들어요!",
    bsRight: (s, jn) => s + "! " + jn + " 받침!",
    // 도감
    dexIn: "만든 글자가 여기 모여요! 눌러 보면 읽어 줘요!",
    dexNone: "글자 합체도 해 볼까요?",
    dexEmpty: "아직 빈칸이에요! 합체 기계로 만들어 봐요!",
    dexTap: "글자를 눌러 봐요!",
    dexSong: "줄 이름을 누르면 노래처럼 읽어 줘요!",
  },
  // 조각 글자 색 (글자 타일 안에서 자음·모음을 구분) — 점토 타일 색과 같은 계열
  COL: { c: "#e2583f", v: "#2f86d6", j: "#e2583f" },

  /* ================= 도감 저장 ================= */
  loadDex() {
    const raw = KP.store.get("hmerge:dex", "");
    const set = new Set();
    const ok = new Set(this._all || (this._all = (() => {
      const D = KP.hangul, a = [];
      D.H.forEach(([c]) => D.V.forEach(([v]) => a.push(D.compose(c, v))));
      return a;
    })()));
    if (typeof raw === "string") for (const s of raw) if (ok.has(s)) set.add(s); // 조작·깨진 값은 버림
    return set;
  },
  /** 만든 글자 기록 → {fresh: 처음 만듦, row: 다 채운 자음 줄 번호(-1), all: 140칸 다 채움} */
  addDex(ctx, s) {
    const r = { fresh: false, row: -1, all: false };
    if (!ctx.ALLSET.has(s) || ctx.dex.has(s)) return r;
    ctx.dex.add(s);
    ctx.dexNew.add(s);
    r.fresh = true;
    KP.store.set("hmerge:dex", ctx.ALL.filter((x) => ctx.dex.has(x)).join(""));
    const ci = ctx.ci(s);
    if (ctx.ALL.slice(ci * 10, ci * 10 + 10).every((x) => ctx.dex.has(x))) r.row = ci;
    r.all = ctx.dex.size >= ctx.ALL.length;
    return r;
  },
  /** 도감 칭찬이 있으면 그것으로 (다 채움 > 한 줄) */
  dexWin(r, base) {
    if (r.all) return { big: true, msg: "{부름} 글자 도감 완성!" };
    if (r.row >= 0) return { big: true, msg: "한 줄 다 채웠어요! 도장 쾅!" };
    return base;
  },

  /* ================= 자리 잡기 ================= */
  /** 배치 모양: tall(세로 화면 — 위 작업대·아래 받침판) / land(가로 — 작업대 꽉, 아래 받침판) / wide(납작한 폰 가로 — 양옆 받침판) */
  layout(ctx) {
    const cs = ctx.cs;
    if (!cs || ctx._inLay) return;
    const U = KP.u, wrap = ctx.wrap, W = wrap.clientWidth, H = wrap.clientHeight;
    if (!W || !H) return;
    ctx._inLay = true;
    try {
      const L = (ctx.L = { W, H });
      // 단계 단추 선반: 단추는 64px 이상(가능하면) — 폭이 좁은 폰은 6개가 들어가는 만큼만 (누르는 자리는 ::before 로 넓힘)
      const mh = H < 440 ? 62 : W < 520 ? 70 : 76;
      const gap = W < 520 ? 4 : Math.max(5, Math.min(12, W * 0.012));
      const mb = Math.max(44, Math.min(mh - 8, 68, Math.floor((W - 12 - gap * 5) / 6)));
      Object.assign(L, { mh, mb, gap }); // 5단계 작은 단추 자리 계산용
      wrap.style.setProperty("--mh", mh + "px");
      wrap.style.setProperty("--mb", mb + "px");
      ctx.modes.style.gap = gap + "px";
      const r = W / H;
      const mode = (L.mode = r >= 2.05 ? "wide" : r < 1 ? "tall" : "land");
      wrap.dataset.l = mode;
      let sx = 0, sy = mh, sw = W, sh = H - mh, tray;
      if (mode === "tall") {
        sh = Math.round(Math.min(W / 1.38, (H - mh) * 0.56));
        tray = { x: 0, y: sy + sh, w: W, h: H - sy - sh };
      } else if (mode === "wide") {
        const cw = Math.round(U.clamp(W * 0.19, 124, 220));
        sx = cw;
        sw = W - cw * 2;
        tray = { x: 0, y: mh, w: W, h: H - mh, cw };
      } else {
        const th = Math.round(U.clamp(H * 0.19, 84, 128));
        tray = { x: 0, y: H - th, w: W, h: th };
      }
      Object.assign(L, { sx, sy, sw, sh, tray });
      this.box(ctx.stage, sx, sy, sw, sh);
      cs.resize();
      if (!cs.bc) return;
      const v = cs.bc.view, UV = ctx.UV;
      // 양옆 그림(가로로 긴 화면만): 이음매에서 가운데 그림과 같은 줄이 만나게 자리 맞춤
      ctx.sides.forEach((el, i) => {
        el.hidden = mode !== "wide";
        if (mode !== "wide") return;
        this.box(el, i ? sx + sw : 0, sy, sx, sh);
        el.style.backgroundSize = v.fw + "px " + v.fh + "px";
        el.style.backgroundPosition = (i ? sx - v.ox - sw : -v.ox) + "px " + -v.oy + "px";
      });
      const P = (u, vv) => ({ x: sx + u * v.fw - v.ox, y: sy + vv * v.fh - v.oy });
      L.P = P;
      // 접시와 접시 위 조각 자리
      L.plate = UV.pl.map((p, i) => {
        const c = P(p[0], p[1]), w = p[2] * v.fw, h = p[3] * v.fh;
        this.box(ctx.plates[i], c.x - w / 2, c.y - h / 2, w, h);
        return { cx: c.x, cy: c.y, w, h };
      });
      const T = U.clamp(Math.min(L.plate[0].w * (mode === "tall" ? 0.62 : 0.52), sh * 0.42), 54, 170); // 세로 화면은 접시가 작아 조각을 조금 크게
      L.slot = L.plate.map((p) => ({ x: p.cx - T / 2, y: p.cy + p.h * 0.16 - T, t: T }));
      ctx.onPlate.forEach((el, i) => el && this.place(el, L.slot[i]));
      // 기계 · 깔때기 · 창
      const f = P(UV.fun[0], UV.fun[1]);
      L.fun = { x: f.x, y: Math.max(sy + 10, f.y) };
      const wc = P(UV.win[0], UV.win[1]), ww = UV.win[2] * v.fw, wh = UV.win[3] * v.fh;
      L.win = { x: wc.x, y: wc.y, w: ww, h: wh };
      this.box(ctx.winGlow, wc.x - ww * 0.8, wc.y - wh * 0.65, ww * 1.6, wh * 1.3);
      const m = UV.mach, m0 = P(m[0], m[1]), m1 = P(m[2], m[3]);
      this.box(ctx.mach, m0.x, m0.y, m1.x - m0.x, m1.y - m0.y);
      ctx.mach.style.backgroundSize = v.fw + "px " + v.fh + "px";
      ctx.mach.style.backgroundPosition = -m[0] * v.fw + "px " + -m[1] * v.fh + "px";
      // 묻는 카드·완성 글자 자리: 빈 벽(접시 위)
      const x0 = mode === "tall" ? sx + 8 : Math.max(sx + 8, P(UV.wall, 0).x);
      const x1 = Math.min(sx + sw - 8, m0.x + (m1.x - m0.x) * 0.06);
      const y1 = Math.min(P(0, UV.table).y + 4, L.slot[0].y - 4);
      L.area = { x0, x1, y0: sy + 8, y1 };
      this.layoutAskShow(ctx);
      // 인형: 작업대 왼쪽 (세로 화면은 받침판 빈 곳 — layoutTray 에서)
      if (mode !== "tall") {
        const d = P(UV.doll[0], UV.doll[1]);
        const dh = Math.min(U.clamp(v.fh * 0.3, 60, 210), (L.plate[0].cx - L.plate[0].w / 2 - sx) * 1.15);
        let y = d.y - dh;
        if (mode === "land") y = Math.min(y, tray.y - dh * 0.82);
        L.doll = { x: Math.max(sx + 2, d.x - dh / 2), y, h: dh };
      }
      const per = mode === "land" || (mode === "tall" && W >= 600) ? 4 : 3;
      if (ctx.st === 1 && ctx._per !== per) {
        ctx._per = per;
        this.renderFree(ctx);
      }
      ctx._per = per;
      this.layoutTray(ctx);
      this.sizeDex(ctx); // 도감을 연 채 화면이 바뀌어도 표가 넘치지 않게
    } finally {
      ctx._inLay = false;
    }
  },
  /** 도감 점토 판 크기: 한 화면에 들어가게 (11칸 × 15줄 — 너무 작아지면 아래로 밀어 보기) */
  sizeDex(ctx) {
    const L = ctx.L,
      grid = ctx.dexV && ctx.dexV.querySelector(".hmGridD");
    if (!L || !grid) return;
    const avail = L.H - L.sy - 96;
    grid.style.width = Math.round(Math.min(L.W - 48, 860, Math.max(290, (avail * 11) / 15.6))) + "px";
  },
  box(el, x, y, w, h) {
    const s = el.style;
    s.left = x + "px";
    s.top = y + "px";
    s.width = w + "px";
    s.height = h + "px";
  },
  /** 타일을 자리 {x,y,t} 에 */
  place(el, p) {
    el.style.left = p.x + "px";
    el.style.top = p.y + "px";
    el.style.setProperty("--t", p.t + "px");
  },
  /** 묻는 카드(왼쪽)와 완성 글자(오른쪽) 자리 — 1단계는 완성 글자만 가운데 크게 */
  layoutAskShow(ctx) {
    const L = ctx.L;
    let a = L && L.area;
    if (!a) return;
    // 5단계 작은 단추: 왼쪽 벽에 자리가 있으면 세로로, 없으면 위쪽에 가로로 놓고 그만큼 묻는 칸을 내림.
    // 세로 화면(폰)은 묻는 칸이 작아 받침판 쪽(보기 묶음 아래)에 놓음 — layoutTray
    ctx.sub.hidden = ctx.st !== 5;
    if (ctx.st === 5 && L.mode === "tall") {
      ctx.sub.style.setProperty("--sb", "64px");
      ctx.sub.classList.remove("col");
      ctx.bSub.forEach((b, i) => b.classList.toggle("sel", ctx.sub5 === i + 1));
    } else if (ctx.st === 5 && (L.W - (6 * L.mb + 5 * L.gap)) / 2 >= Math.round(L.mb * 0.86) * 3 + 40) {
      // 가로 화면에서 선반 옆이 비면 선반 오른쪽 끝에 (묻는 칸을 줄이지 않음)
      const sb = Math.round(L.mb * 0.86);
      ctx.sub.style.setProperty("--sb", sb + "px");
      ctx.sub.classList.remove("col");
      ctx.sub.style.left = L.W - (sb * 3 + 16) - 14 + "px";
      ctx.sub.style.top = (L.mh - sb) / 2 + "px";
      ctx.sub.style.zIndex = 11;
      ctx.bSub.forEach((b, i) => b.classList.toggle("sel", ctx.sub5 === i + 1));
    } else if (ctx.st === 5) {
      ctx.sub.style.zIndex = "";
      const sb = Math.round(KP.u.clamp((a.y1 - a.y0) * 0.24, 48, 64));
      ctx.sub.style.setProperty("--sb", sb + "px");
      const side = a.x0 - L.sx;
      const col = side >= sb + 16 && a.y1 - a.y0 >= sb * 3 + 16;
      ctx.sub.classList.toggle("col", col);
      if (col) {
        ctx.sub.style.left = Math.max(L.sx + 6, a.x0 - sb - 12) + "px";
        ctx.sub.style.top = a.y0 + "px";
      } else {
        ctx.sub.style.left = a.x0 + "px";
        ctx.sub.style.top = a.y0 + "px";
        a = Object.assign({}, a, { y0: a.y0 + sb + 8 });
      }
      ctx.bSub.forEach((b, i) => b.classList.toggle("sel", ctx.sub5 === i + 1));
    }
    const aw = a.x1 - a.x0, ah = a.y1 - a.y0, cy = (a.y0 + a.y1) / 2;
    const word = ctx.st === 3 || (ctx.st === 5 && ctx.sub5 === 2) ? 1.8 : 1;
    if (ctx.st === 1) {
      const t = Math.max(40, Math.min(ah, aw * 0.62, 280));
      L.ask = null;
      L.show = { x: (a.x0 + a.x1) / 2 - t / 2, y: cy - t / 2, t };
    } else {
      const gap = Math.min(16, aw * 0.05);
      const t = Math.max(40, Math.min(ah, (aw - gap) / (1 + word), 250));
      const sx = a.x0 + (aw - t * (1 + word) - gap) / 2;
      L.ask = { x: sx, y: cy - t / 2, t };
      L.show = ctx.noAsk ? { x: (a.x0 + a.x1) / 2 - t / 2, y: cy - t / 2, t } : { x: sx + t + gap, y: cy - t / 2, t }; // 묻는 카드가 없으면 가운데
    }
    if (ctx.askEl && L.ask) this.place(ctx.askEl, L.ask);
    if (ctx.showEl) this.placeShow(ctx, ctx.showEl);
    const sz = Math.round(KP.u.clamp(L.show.t * 0.34, 50, 78));
    ctx.spin.style.setProperty("--sz", sz + "px");
    this.box(ctx.spin, Math.min(L.show.x + L.show.t * word - sz * 0.45, a.x1 + 6 - sz * 0.4), L.show.y + L.show.t - sz * 0.62, sz, sz);
  },
  placeShow(ctx, el) {
    this.place(el, ctx.L.show);
    if (el.box) el.box.style.setProperty("--s", ctx.L.show.t * 0.86 + "px");
  },
  /** 받침판: 조각 크기와 묶음 자리 */
  layoutTray(ctx) {
    const L = ctx.L, tr = L && L.tray;
    if (!tr) return;
    const U = KP.u;
    this.box(ctx.tray, tr.x, tr.y, tr.w, tr.h);
    const quiz = ctx.st >= 2 && ctx.st <= 5;
    const gap = tr.w < 520 || tr.h < 110 ? 6 : 9, pad = gap * 1.2;
    let tt;
    if (L.mode === "land") tt = quiz ? Math.min(tr.h - pad * 2 - 8, 116) : Math.min(tr.h - pad * 2 - 8, (tr.w / 2 - 28 - gap * 5) / 4.6, 110);
    else if (L.mode === "wide") tt = quiz ? Math.min(tr.cw - pad * 2 - 14, (tr.h - pad * 2 - gap * 2 - 24) / 3, 104) : Math.min((tr.cw - pad * 2 - gap - 14) / 2, (tr.h - pad * 2 - gap - 30) / 2, 100);
    else {
      const aw = tr.w >= 600 ? tr.w - 200 : tr.w, per = ctx._per || 3; // 넓은 세로 화면은 옆에 인형 자리
      tt = quiz ? Math.min((aw - pad * 2 - gap * 2 - 24) / 3, tr.h * 0.4, 132) : Math.min((aw - pad * 2 - gap * per - 24) / (per + 0.6), (tr.h - pad * 4 - gap * 2 - 16) / 2.5, 118);
    }
    tt = Math.max(46, Math.floor(tt));
    ctx.tray.style.setProperty("--tt", tt + "px");
    ctx.tray.style.setProperty("--gap", gap + "px");
    const wh = (g) => [g.offsetWidth, g.offsetHeight];
    const at = (g, x, y) => {
      const [gw, gh] = wh(g);
      g.style.left = U.clamp(x, 4, tr.w - gw - 4) + "px";
      g.style.top = U.clamp(y, 4, Math.max(4, tr.h - gh - 4)) + "px";
    };
    // 재기 전에 왼쪽 위로 (옛 자리에서 재면 폭이 모자라 두 줄로 접힌 크기가 나옴)
    [ctx.gC, ctx.gV, ctx.gO].forEach((g) => {
      g.style.width = "";
      g.style.left = g.style.top = "0px";
    });
    if (L.mode === "wide") {
      const colW = tt * 2 + gap + pad * 2;
      ctx.gC.style.width = ctx.gV.style.width = colW + "px";
      ctx.gO.style.width = tt + pad * 2 + "px";
    }
    let bottom = 0; // 세로 화면: 묶음 아래 끝 (인형 자리 계산)
    if (!ctx.gC.hidden || !ctx.gV.hidden) {
      const [cw, ch] = wh(ctx.gC), [vw, vh] = wh(ctx.gV);
      if (L.mode === "land") {
        let cx = L.plate[0].cx - cw / 2, vx = L.plate[1].cx - vw / 2;
        if (cx + cw + 10 > vx) {
          cx = tr.w / 2 - 6 - cw;
          vx = tr.w / 2 + 6;
        }
        at(ctx.gC, cx, (tr.h - ch) / 2 - 2);
        at(ctx.gV, vx, (tr.h - vh) / 2 - 2);
      } else if (L.mode === "wide") {
        at(ctx.gC, (tr.cw - cw) / 2, (tr.h - ch) / 2);
        at(ctx.gV, tr.w - tr.cw + (tr.cw - vw) / 2, (tr.h - vh) / 2);
      } else {
        const y0 = Math.max(10, Math.min(18, tr.h * 0.04));
        at(ctx.gC, (tr.w - cw) / 2, y0);
        at(ctx.gV, (tr.w - vw) / 2, y0 + ch + gap * 1.6);
        bottom = y0 + ch + gap * 1.6 + vh;
      }
    }
    if (!ctx.gO.hidden) {
      const [ow, oh] = wh(ctx.gO);
      const tg = ctx.optTarget;
      if (L.mode === "land") {
        const cx = tg === 0 || tg === 1 ? L.plate[tg].cx : L.show ? L.show.x + L.show.t / 2 : tr.w / 2;
        at(ctx.gO, cx - ow / 2, (tr.h - oh) / 2 - 2);
      } else if (L.mode === "wide") at(ctx.gO, tg === 1 ? tr.w - tr.cw + (tr.cw - ow) / 2 : (tr.cw - ow) / 2, (tr.h - oh) / 2);
      else {
        at(ctx.gO, (tr.w - ow) / 2, Math.max(12, tr.h * 0.06));
        bottom = Math.max(12, tr.h * 0.06) + oh;
      }
    }
    // 세로 화면 5단계: 작은 단추 줄을 보기 묶음 아래에
    if (L.mode === "tall" && ctx.st === 5 && !ctx.sub.hidden) {
      const sb = 64, sw = sb * 3 + 16;
      ctx.sub.style.left = tr.x + (tr.w - sw) / 2 + "px";
      ctx.sub.style.top = tr.y + bottom + 14 + "px";
      bottom += sb + 22;
    }
    // 세로 화면 인형: 받침판 아래 빈 곳 → 모자라면 작업대 오른쪽 아래 구석에 작게
    if (L.mode === "tall") {
      const free = tr.h - bottom - 14;
      const vis = [ctx.gC, ctx.gV, ctx.gO].filter((g) => !g.hidden);
      const rowW = Math.max(0, ...vis.map((g) => g.offsetWidth));
      const side = tr.w - rowW - 30;
      if (free < 120 && side >= 110) {
        // 넓은 세로 화면(태블릿): 묶음은 왼쪽, 인형은 오른쪽 옆에
        const dy = Math.max(0, (tr.h - bottom - 14) / 2);
        vis.forEach((g) => {
          g.style.left = Math.max(10, (tr.w - rowW - Math.min(side, 230)) / 2) + "px";
          g.style.top = parseFloat(g.style.top) + dy + "px";
        });
        if (ctx.st === 5 && !ctx.sub.hidden) {
          ctx.sub.style.top = parseFloat(ctx.sub.style.top) + dy + "px";
          ctx.sub.style.left = tr.x + Math.max(10, (tr.w - rowW - Math.min(side, 230)) / 2) + (rowW - 208) / 2 + "px";
        }
        const gx = parseFloat(vis[0] ? vis[0].style.left : 10) + rowW;
        const h = Math.min(tr.w - gx - 16, tr.h - 24, 220);
        L.doll = { x: gx + (tr.w - gx - h) / 2, y: tr.y + Math.min(tr.h - h - 8, bottom + dy - h + 10), h };
      } else if (free >= 78) {
        const h = Math.min(free, 190);
        L.doll = { x: (tr.w - h) / 2, y: tr.y + tr.h - h - 6, h };
      } else {
        const h = Math.min(86, L.sh * 0.34);
        L.doll = { x: L.sx + L.sw - h - 2, y: L.sy + L.sh - h - 2, h };
      }
    }
    if (L.doll) this.box(ctx.doll, L.doll.x, L.doll.y, L.doll.h, L.doll.h);
  },
  /** 화면 좌표 사각형 → 놀이판(wrap) 기준 가운데·크기 */
  local(ctx, r) {
    const w = ctx.wrap.getBoundingClientRect();
    return { x: r.left - w.left + r.width / 2, y: r.top - w.top + r.height / 2, w: r.width, h: r.height };
  },

  /* ================= 단계 고르기 ================= */
  go(ctx, st, first) {
    ctx.tk = (ctx.tk || 0) + 1; // 판·연출 무효화 표시
    ctx.songTk = (ctx.songTk || 0) + 1; // 가나다 노래 멈춤
    ctx.st = st;
    ctx.busy = false;
    if (st !== "dex") KP.store.set("hmerge:stage", st);
    ctx.bSt.forEach((b, i) => b.classList.toggle("sel", st === i + 1));
    ctx.bDex.classList.toggle("sel", st === "dex");
    ctx.wrap.querySelectorAll(".hmDyn").forEach((e) => e.remove());
    ctx.onPlate = [null, null];
    ctx.showEl = ctx.askEl = null;
    ctx.pc = ctx.pv = -1;
    ctx.fs = "";
    ctx.drops = [];
    ctx.optTarget = null;
    ctx.plates.forEach((p) => p.classList.remove("now"));
    ctx.spin.hidden = true;
    ctx.gO.hidden = true;
    ctx.gO.innerHTML = "";
    ctx.gC.hidden = ctx.gV.hidden = st !== 1;
    ctx.dexV.hidden = st !== "dex";
    if (!first) KP.audio.sfx("select");
    ctx.hint(null);
    this.layoutAskShow(ctx);
    if (st === 1) this.freeStart(ctx);
    else if (st === "dex") this.dexShow(ctx);
    else this.next(ctx);
  },
  /** 한 단계에서 여러 번 맞히면 다음 단계 단추를 반짝 */
  suggestNext(ctx) {
    let said = null;
    const key = ctx.st === 5 ? "5-" + ctx.sub5 : ctx.st;
    const n = (ctx.wins[key] = (ctx.wins[key] || 0) + 1);
    if (n === 5 && (ctx.st < 5 || ctx.sub5 < 3)) {
      KP.u.replay(ctx.st < 5 ? ctx.bSt[ctx.st] : ctx.bSub[ctx.sub5], "glow");
      said = ctx.wait(300).then(() => KP.voice.say("다음 단계도 해 볼까요?", { queue: true }));
    }
    return said; // 이 말이 끝날 때까지 다음 판을 기다리게 (다음 문제 안내가 자르지 않게)
  },

  /* ================= 점토 타일 · 글자 상자 ================= */
  mkTile(kind, glyph, tag) {
    const el = KP.u.el(tag || "div", "hmTile " + kind, '<span class="g">' + glyph + "</span>");
    if (tag === "button") el.type = "button";
    // 나타나기(pin)가 끝나면 빼야 틀렸을 때 흔들기(.wrong)·힌트 반짝이 보임
    if (el.classList.contains("pin")) el.addEventListener("animationend", () => el.classList.remove("pin"), { once: true });
    return el;
  },
  mkSyl() {
    const U = KP.u;
    const el = U.el("div", "hmSyl fused");
    el.pc = U.el("span", "hmP c");
    el.pv = U.el("span", "hmP v");
    el.pj = U.el("span", "hmP j");
    el.g = U.el("span", "hmG", "");
    el.append(el.pc, el.pv, el.pj, el.g);
    return el;
  },
  /** 조각 배치: 모음 모양(lay)으로 세로(T)/가로(W) 자리, j 가 있으면 받침 자리(J), apart 면 나란히 떨어져 있음. 빈 조각은 q 면 빈 홈 */
  sylSet(el, o) {
    const D = KP.hangul, C = this.COL;
    el.classList.remove("fused", "T", "W", "J", "apart");
    el.classList.add(D.isTall(o.lay || o.v) ? "T" : "W");
    if (o.apart) el.classList.add("apart");
    if (o.j) el.classList.add("J");
    [["pc", o.c, C.c], ["pv", o.v, C.v], ["pj", o.j, C.j]].forEach(([k, t, col]) => {
      const p = el[k];
      p.textContent = t || (o.q && k !== "pj" ? "?" : "");
      p.classList.toggle("q", !t && !!o.q);
      p.style.color = t ? col : "";
    });
  },
  fuse(el, glyph) {
    el.g.textContent = glyph;
    el.classList.add("fused");
  },
  /** 접시 i 에 조각 올리기 (from: 화면 좌표 사각형 — 그 자리에서 날아옴, 없으면 톡 나타남) */
  placeTile(ctx, i, kind, glyph, from) {
    const old = ctx.onPlate[i];
    if (old) {
      old.animate([{ transform: "none", opacity: 1 }, { transform: "translateY(-30%) scale(.4)", opacity: 0 }], { duration: 260, fill: "forwards" });
      ctx.after(280, () => old.remove());
    }
    const L = ctx.L, p = L.slot[i];
    const el = this.mkTile(kind + " hmDyn", glyph);
    this.place(el, p);
    ctx.wrap.appendChild(el);
    ctx.onPlate[i] = el;
    if (from) {
      const f = this.local(ctx, from);
      const k = Math.max(0.3, Math.min(2.5, f.w / p.t));
      el.animate([{ transform: "translate(" + (f.x - p.x - p.t / 2) + "px," + (f.y - p.y - p.t / 2) + "px) scale(" + k + ")" }, { transform: "none" }], {
        duration: 280,
        easing: "cubic-bezier(.3,1.1,.5,1)",
      });
    } else el.animate([{ transform: "scale(0)" }, { transform: "none" }], { duration: 340, easing: "cubic-bezier(.2,1.5,.4,1)" });
    ctx.after(from ? 270 : 300, () => {
      if (!el.isConnected) return;
      KP.u.replay(el, "land");
      KP.audio.sfx("drop");
      const pl = L.plate[i];
      KP.pfx.ring(ctx.fx, pl.cx, pl.cy, kind === "v" ? "#9fd6ff" : kind === "c" ? "#ffc2ad" : "#ffe7a6", ctx, pl.w * 0.7);
    });
    return el;
  },
  /** 완성 글자 타일 (글자 상자 들어 있음) — 지난 것은 작아지며 사라짐 */
  newShow(ctx, kind) {
    const old = ctx.showEl;
    if (old) {
      old.animate([{ transform: "none", opacity: 1 }, { transform: "scale(.3)", opacity: 0 }], { duration: 240, fill: "forwards" });
      ctx.after(260, () => old.remove());
    }
    const el = this.mkTile("s hmDyn " + (kind || ""), "");
    el.innerHTML = "";
    ctx.showEl = el;
    ctx.wrap.appendChild(el);
    return el;
  },
  newShowSyl(ctx, o) {
    const el = this.newShow(ctx);
    const box = (el.box = this.mkSyl());
    el.appendChild(box);
    box.classList.add("noAnim");
    this.sylSet(box, o);
    this.placeShow(ctx, el);
    void box.offsetWidth;
    box.classList.remove("noAnim");
    ctx.tap(el, () => ctx.showGlyph && KP.voice.say(ctx.showGlyph + "!"));
    return el;
  },
  /** 덜컹 소리 */
  clunk() {
    const A = KP.audio;
    A.tone(140, { to: 80, dur: 0.12, type: "square", vol: 0.1 });
    A.tone(120, { to: 70, dur: 0.12, type: "square", vol: 0.1, when: 0.16 });
  },
  boomFx(ctx, el) {
    KP.audio.sfx("sparkle");
    KP.u.replay(el, "boom");
    const r = el.getBoundingClientRect(), p = this.local(ctx, r);
    KP.pfx.burst(ctx.fx, p.x, p.y, "spark", 8, ctx);
    KP.confetti && KP.confetti(24, r.left + r.width / 2, r.top + r.height / 2);
  },
  /** 인형 친구: 폴짝 + 하트 */
  dollYay(ctx, n) {
    if (ctx.doll.hidden || !ctx.L || !ctx.L.doll) return;
    KP.u.replay(ctx.doll, "hop");
    const d = ctx.L.doll;
    KP.pfx.hearts(ctx.fx, d.x + d.h / 2, d.y + d.h * 0.15, n || 3, ctx);
  },
  dollHuh(ctx) {
    if (!ctx.doll.hidden) KP.u.replay(ctx.doll, "huh");
  },
  /** 조각이 깔때기로 날아 들어감 */
  flyTo(ctx, el, x, y, delay) {
    const cx = el.offsetLeft + el.offsetWidth / 2,
      cy = el.offsetTop + el.offsetHeight / 2;
    const dx = x - cx, dy = y - cy, lift = Math.max(50, Math.abs(dx) * 0.3), rot = dx > 0 ? 1 : -1;
    el.classList.add("fly");
    el.animate(
      [
        { transform: "none", opacity: 1 },
        { transform: "translate(" + dx * 0.5 + "px," + (Math.min(dy, 0) * 0.5 - lift) + "px) scale(.8) rotate(" + 12 * rot + "deg)", opacity: 1, offset: 0.5 },
        { transform: "translate(" + dx + "px," + dy + "px) scale(.2) rotate(" + 24 * rot + "deg)", opacity: 0.15 },
      ],
      { duration: 540, delay, easing: "ease-in", fill: "forwards" }
    );
    ctx.after(delay + 120, () => KP.audio.sfx("whoosh"));
    ctx.after(delay + 560, () => el.remove());
  },
  /** 완성 타일이 기계 창에서 톡 튀어나와 자리로 */
  emerge(ctx, el, quick) {
    const L = ctx.L, cx = el.offsetLeft + el.offsetWidth / 2, cy = el.offsetTop + el.offsetHeight / 2;
    const dx = L.win.x - cx, dy = L.win.y - cy;
    el.animate(
      [
        { transform: "translate(" + dx + "px," + dy + "px) scale(.16)", opacity: 0 },
        { transform: "translate(" + dx * 0.9 + "px," + (dy - 30) + "px) scale(.34)", opacity: 1, offset: 0.25 },
        { transform: "none", opacity: 1 },
      ],
      { duration: quick ? 400 : 540, easing: "cubic-bezier(.3,1.15,.5,1)" }
    );
  },
  /** 기계: 조각들이 깔때기로 → 덜컹덜컹(창이 빛남) → 뿅! make() 가 만든 타일이 창에서 나옴. 판이 바뀌었으면 null */
  async runMachine(ctx, tk, tiles, make, quick) {
    const U = KP.u, L = ctx.L;
    tiles = tiles.filter(Boolean);
    if (tiles.length) {
      tiles.forEach((el, i) => this.flyTo(ctx, el, L.fun.x, L.fun.y, i * 110));
      await ctx.wait(540 + (tiles.length - 1) * 110);
      if (tk !== ctx.tk) return null;
    }
    U.replay(ctx.mach, "run");
    this.clunk();
    ctx.winGlow.classList.add("on");
    KP.pfx.burst(ctx.fx, L.fun.x, L.fun.y + 10, "dust", 6, ctx);
    await ctx.wait(quick ? 280 : 460);
    if (tk !== ctx.tk) {
      ctx.winGlow.classList.remove("on");
      return null;
    }
    const el = make();
    KP.audio.sfx("pop");
    this.emerge(ctx, el, quick);
    ctx.after(380, () => ctx.winGlow.classList.remove("on"));
    await ctx.wait(quick ? 420 : 540);
    return tk === ctx.tk ? el : null;
  },
  /** 글자 상자 조각을 제자리로(세로·가로·받침 자리 규칙) → 뿅 합체 */
  async assemble(ctx, tk, el, o, glyph) {
    this.sylSet(el.box, o);
    await ctx.wait(o.j ? 680 : 460);
    if (tk !== ctx.tk) return false;
    this.clunk();
    this.fuse(el.box, glyph);
    ctx.showGlyph = glyph;
    this.boomFx(ctx, el);
    return true;
  },
  /** "기역에 아 하면, 가! 가방의 가!" */
  mergeLine(ci, vi, withWord) {
    const D = KP.hangul;
    const s = D.compose(D.H[ci][0], D.V[vi][0]);
    const w = withWord && D.wordFor(s);
    return D.H[ci][1] + "에 " + D.V[vi][1] + " 하면, " + s + "!" + (w && w[0] !== s ? " " + w[0] + "의 " + s + "!" : "");
  },
  sayMerge(ctx, ci, vi) {
    KP.voice.say(this.mergeLine(ci, vi, true));
  },

  /* ================= 끌기 · 보기 ================= */
  /** 조각 끌기(놓을 자리 ctx.drops 에 놓으면 put) + 눌러도 put. put(화면 사각형, 놓은 자리|null) → true 면 받아들임 */
  dragCard(ctx, t, put) {
    let sx = 0,
      sy = 0,
      far = false;
    t.addEventListener("pointerdown", (e) => {
      sx = e.clientX;
      sy = e.clientY;
      far = false;
    }, true);
    t.addEventListener("pointermove", (e) => {
      if (Math.hypot(e.clientX - sx, e.clientY - sy) > 12) far = true;
    }, true);
    KP.drag(t, {
      targets: () => ctx.drops || [],
      pad: 34,
      snap: false,
      onDrop: (tg) => {
        if (!tg) return;
        const r = t.getBoundingClientRect();
        const ok = put(r, tg);
        if (ok) {
          t.style.transition = "none";
          t.style.transform = "";
        } else {
          t.style.transition = "transform .28s cubic-bezier(.3,1.4,.5,1)";
          t.style.transform = "";
        }
      },
    });
    t.addEventListener("click", () => {
      if (far) return; // 끌다가 놓은 것은 이미 처리(또는 제자리로)
      KP.audio.unlock();
      KP.pfx.press(t);
      put(t.getBoundingClientRect(), null);
    });
  },
  /** 보기 조각 묶음 (보기 3개 이상 — 열쇠 별 규칙). target: 놓을 접시 0/1 또는 "show"(4단계 빈 홈) */
  opts(ctx, kind, list, o) {
    const g = ctx.gO;
    g.innerHTML = "";
    if (list.length < 3) ctx._fewChoice = true;
    ctx.optTarget = o.target;
    ctx.drops = o.target === "show" ? [ctx.showEl] : ctx.plates.slice();
    ctx.plates.forEach((p, i) => p.classList.toggle("now", o.target === i));
    if (ctx.showEl) ctx.showEl.classList.toggle("now", o.target === "show");
    let done = false;
    const btns = list.map((x, i) => {
      const b = this.mkTile(kind + " pin", x, "button");
      b.style.setProperty("--i", i);
      if (o.right(x)) b.dataset.right = "1";
      this.dragCard(ctx, b, (rect) => {
        if (done || ctx.busy) return false;
        if (o.right(x)) {
          done = true;
          b.classList.add("used");
          ctx.plates.forEach((p) => p.classList.remove("now"));
          if (ctx.showEl) ctx.showEl.classList.remove("now");
          ctx.drops = [];
          o.onRight(x, rect, b);
          return true;
        }
        ctx.miss(b, o.wrongMsg(x));
        this.dollHuh(ctx);
        return false;
      });
      g.appendChild(b);
      return b;
    });
    g.hidden = false;
    this.layoutTray(ctx);
    return btns;
  },

  /* ================= 1단계: 자유 합체 ================= */
  /** 받침판: 자음·모음 각 한 쪽(3~4개)씩, › 로 넘겨 보기 */
  renderFree(ctx) {
    const U = KP.u, D = ctx.D, per = ctx._per || 4;
    const fill = (g, kind, ord, pageKey) => {
      g.innerHTML = "";
      const pages = Math.ceil(ord.length / per);
      ctx[pageKey] = (ctx[pageKey] || 0) % pages;
      ord.slice(ctx[pageKey] * per, ctx[pageKey] * per + per).forEach((idx, i) => {
        const t = this.mkTile(kind + " pin", kind === "c" ? D.H[idx][0] : D.V[idx][0], "button");
        t.style.setProperty("--i", i);
        t.dataset.idx = idx;
        this.dragCard(ctx, t, (r) => this.putFree(ctx, kind, idx, r));
        g.appendChild(t);
      });
      if (pages > 1) {
        const pg = U.btn("›<span>" + "<b></b>".repeat(pages) + "</span>", "hmPg");
        pg.setAttribute("aria-label", "넘겨 보기");
        pg.querySelectorAll("b")[ctx[pageKey]].className = "on";
        ctx.tap(pg, () => {
          ctx[pageKey] = (ctx[pageKey] + 1) % pages;
          KP.pfx.sound("touch");
          fill(g, kind, ord, pageKey);
          this.layoutTray(ctx);
        });
        g.appendChild(pg);
      }
    };
    fill(ctx.gC, "c", ctx.CORD, "pgC");
    fill(ctx.gV, "v", ctx.VORD, "pgV");
  },
  freeStart(ctx) {
    ctx.fc = ctx.fv = -1;
    ctx.mTok = (ctx.mTok || 0) + 1;
    ctx.drops = ctx.plates.slice();
    this.renderFree(ctx);
    this.layoutTray(ctx);
    ctx.plates[0].classList.add("now");
    ctx.say("🧲 " + this.TX.intro);
    ctx.hint(() => ctx.gC.querySelector(".hmTile"), this.TX.hintC);
  },
  /** 조각을 접시에 (자음은 왼쪽, 모음은 오른쪽 — 다른 접시에 놓아도 제 접시로) */
  putFree(ctx, kind, idx, rect) {
    if (ctx.st !== 1 || ctx.busy) return false;
    const D = ctx.D, T = this.TX;
    ctx.spin.hidden = true; // 접시에 새 조각이 있으면 돌리기는 쉬기 (합체가 끝나면 다시)
    if (kind === "c") {
      ctx.pc = idx;
      this.placeTile(ctx, 0, "c", D.H[idx][0], rect);
    } else {
      ctx.pv = idx;
      this.placeTile(ctx, 1, "v", D.V[idx][0], rect);
    }
    ctx.plates[0].classList.toggle("now", ctx.pc < 0);
    ctx.plates[1].classList.toggle("now", ctx.pc >= 0 && ctx.pv < 0);
    if (ctx.pc >= 0 && ctx.pv >= 0) this.freeMerge(ctx);
    else if (kind === "c") {
      KP.voice.say(D.H[idx][1] + "!");
      ctx.hint(() => ctx.gV.querySelector(".hmTile"), T.hintV);
    } else {
      KP.voice.say(D.V[idx][1] + "!");
      ctx.hint(() => ctx.gC.querySelector(".hmTile"), T.hintC);
    }
    return true;
  },
  /** 🔄 모음 돌리기: 자음은 그대로, 모음만 다음 것으로 (가→갸→거→겨…) */
  spinV(ctx) {
    if (ctx.st !== 1 || ctx.fc < 0 || ctx.busy) return;
    KP.u.replay(ctx.spin, "go");
    ctx.fv = (ctx.fv + 1) % ctx.D.V.length;
    this.freeMerge(ctx, true);
  },
  /** 두 조각 → 기계 → 글자 상자 안에서 조각이 모음 모양대로 제자리에 → 뿅! 글자 */
  async freeMerge(ctx, quick) {
    const D = ctx.D, U = KP.u, self = this;
    const tk = ctx.tk;
    ctx.busy = true;
    ctx.hint(null);
    ctx.plates.forEach((p) => p.classList.remove("now"));
    let tiles = [];
    if (!quick) {
      ctx.fc = ctx.pc;
      ctx.fv = ctx.pv;
      ctx.pc = ctx.pv = -1;
      tiles = ctx.onPlate.slice();
      ctx.onPlate = [null, null];
    }
    ctx.spin.hidden = true;
    const ci = ctx.fc, vi = ctx.fv;
    const c = D.H[ci][0], v = D.V[vi][0], s = D.compose(c, v);
    if (!quick) await ctx.wait(260); // 놓는 '쏙'이 끝나고
    if (tk !== ctx.tk) return;
    const el = await this.runMachine(ctx, tk, tiles, () => self.newShowSyl(ctx, { c, v, apart: true }), quick);
    if (!el) return;
    ctx.fs = s;
    if (!(await this.assemble(ctx, tk, el, { c, v }, s))) return;
    const w = D.wordFor(s);
    if (w) el.appendChild(U.el("span", "hmTag", KP.E(w[1]) + "<span>" + w[0] + "</span>"));
    if (quick) KP.voice.say(s + "!");
    else self.sayMerge(ctx, ci, vi);
    self.dollYay(ctx);
    ctx.busy = false;
    ctx.spin.hidden = false;
    ctx.plates[0].classList.add("now");
    ctx.freeMade++;
    const r = self.addDex(ctx, s);
    if (r.fresh) ctx.freeNew++;
    const mt = ++ctx.mTok;
    if (ctx.freeMade === 3) ctx.after(2600, () => ctx.st === 1 && mt === ctx.mTok && KP.voice.say("모음만 바꿔 봐요! 가, 갸, 거, 겨!"));
    ctx.hint(() => (ctx.spin.hidden ? null : ctx.spin), self.TX.spin);
    // 칭찬: 도감 한 줄·전부 채움, 또는 새 글자 6개마다 (자유 놀이라 열쇠 별은 없음)
    const o = self.dexWin(r, r.fresh && ctx.freeNew % 6 === 0 ? { msg: "{부름} 글자 박사!" } : null);
    if (o)
      ctx.after(quick ? 900 : 2400, async () => {
        if (ctx.st !== 1 || tk !== ctx.tk) return;
        ctx._fewChoice = true; // 자유 놀이: 열쇠 별 없이 칭찬만
        ctx.score.add();
        await ctx.win(o);
      });
  },

  /* ================= 2~5단계 공통 ================= */
  next(ctx) {
    ctx.tk = (ctx.tk || 0) + 1;
    ctx.wrap.querySelectorAll(".hmDyn").forEach((e) => e.remove());
    ctx.onPlate = [null, null];
    ctx.showEl = ctx.askEl = null;
    ctx.showGlyph = "";
    ctx.busy = false;
    ctx.noAsk = false;
    if (ctx.st === 4) {
      // 4단계 글자를 먼저 골라 둠: 그림 낱말이 없으면 묻는 카드 없이 글자 타일을 가운데로
      ctx.next4 = this.pickNew(ctx, ctx.ALL.filter((x) => ctx.D.wordFor(x)).concat(ctx.ALL), "last4");
      ctx.noAsk = !ctx.D.wordFor(ctx.next4);
    }
    this.layoutAskShow(ctx);
    ctx.hint(null);
    if (ctx.st === 5 && ctx.sub5 === 2 && ctx.BW.length) this.st5w(ctx, ctx.tk);
    else if (ctx.st === 5 && ctx.sub5 === 3) this.st5s(ctx, ctx.tk);
    else this["st" + ctx.st](ctx, ctx.tk);
  },
  /** 맞힌 뒤: 점수·칭찬 → 다음 판 */
  async done(ctx, tk, base, r, wait) {
    ctx.score.add();
    ctx.round++;
    const said = this.suggestNext(ctx);
    await Promise.all([ctx.wait(wait || 1500), said]);
    if (!ctx._active || tk !== ctx.tk) return; // 그새 단계를 바꿨으면 지난 판 축하 안 함
    const bg = ctx.round % 5 === 0;
    const o = this.dexWin(r || {}, { big: bg, msg: bg ? "{부름} 글자 박사!" : base, quiet: !bg });
    const ok = await ctx.win(o);
    if (ok && tk === ctx.tk) this.next(ctx);
  },
  /** 닮은 자음 섞어 보기 n개 */
  consOpts(ctx, c, n, pool) {
    const U = KP.u,
      D = ctx.D;
    const all = pool ? [...pool] : D.H.map((h) => h[0]);
    const like = (D.LIKE.find((g) => g.includes(c)) || "").replace(c, "");
    const p = U.shuffle([...like].filter((x) => all.includes(x))).concat(U.shuffle(all.filter((x) => x !== c && !like.includes(x))));
    return U.shuffle([c, ...p.slice(0, n - 1)]);
  },
  /** 닮은 모음 섞어 보기 n개 */
  vowOpts(ctx, v, n) {
    const U = KP.u,
      D = ctx.D;
    const like = (D.VLIKE.find((g) => g[0] === v) || "").slice(1);
    const p = [...like].concat(U.shuffle(D.V.map((x) => x[0]).filter((x) => x !== v && !like.includes(x))));
    return U.shuffle([v, ...p.slice(0, n - 1)]);
  },
  pickNew(ctx, list, key) {
    let x = KP.u.pick(list);
    if (list.length > 1 && x === ctx[key]) x = KP.u.pick(list.filter((y) => y !== x));
    ctx[key] = x;
    return x;
  },
  /** 묻는 카드: 그림(+낱말, 첫 글자는 ?) 또는 귀 — 점토 판 */
  setAsk(ctx, o) {
    const U = KP.u;
    const a = U.el("div", "hmAsk hmDyn");
    a.innerHTML = (o.html || KP.E(o.em)) + (o.word ? '<span class="hmW">' + o.word + "</span>" : "");
    if (o.em === "👂") a.classList.add("ear");
    if (o.html) KP.hangul.wire(a); // 받침 낱말 그림 카드: 못 읽으면 이모지로
    if (o.say) ctx.tap(a, () => KP.voice.say(o.say));
    ctx.askEl = a;
    ctx.wrap.appendChild(a);
    if (ctx.L && ctx.L.ask) this.place(a, ctx.L.ask);
    a.animate([{ transform: "scale(.4)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 320, easing: "cubic-bezier(.2,1.5,.4,1)" });
    return a;
  },

  /* ---------- 2단계: 글자 만들기 ---------- */
  st2(ctx, tk) {
    const U = KP.u,
      D = ctx.D,
      self = this;
    const pic = Math.random() < 0.5;
    let s, w;
    if (pic) {
      w = this.pickNew(ctx, ctx.PIC, "last2");
      s = w[0][0];
    } else s = this.pickNew(ctx, ctx.ALL, "last2");
    const ci = ctx.ci(s),
      vi = ctx.vi(s);
    const [c, nm] = D.H[ci];
    const [v, snd] = D.V[vi];
    const ask = pic
      ? this.setAsk(ctx, { em: w[1], word: "<i>?</i>" + w[0].slice(1), say: w[0] + "!" })
      : this.setAsk(ctx, { em: "👂", say: s + "!" });
    const T = this.TX;
    ctx.say("🔨 " + U.josa(s, "을/를") + " 만들어 봐요!", T.make(s, pic && w));
    const askV = () => {
      const b2 = self.opts(ctx, "v", self.vowOpts(ctx, v, 3), {
        target: 1,
        right: (x) => x === v,
        wrongMsg: () => T.vWrong(s, snd),
        onRight: async (x, rect) => {
          self.placeTile(ctx, 1, "v", v, rect);
          await ctx.wait(420);
          if (tk !== ctx.tk) return;
          const tiles = ctx.onPlate.slice();
          ctx.onPlate = [null, null];
          const el = await self.runMachine(ctx, tk, tiles, () => self.newShowSyl(ctx, { c, v, apart: true }));
          if (!el || !(await self.assemble(ctx, tk, el, { c, v }, s))) return;
          if (pic) {
            ask.innerHTML = KP.E(w[1]) + '<span class="hmW"><i>' + s + "</i>" + w[0].slice(1) + "</span>";
            U.replay(ask, "yay");
          }
          KP.voice.say(self.mergeLine(ci, vi, true));
          self.dollYay(ctx);
          self.done(ctx, tk, "글자 완성!", self.addDex(ctx, s), 2200);
        },
      });
      ctx.hint(() => b2.find((b) => b.dataset.right), T.vWrong(s, snd));
    };
    const b1 = this.opts(ctx, "c", this.consOpts(ctx, c, 3), {
      target: 0,
      right: (x) => x === c,
      wrongMsg: () => T.cWrong(s),
      onRight: async (x, rect) => {
        self.placeTile(ctx, 0, "c", c, rect);
        KP.audio.sfx("good");
        KP.voice.say(T.cRight(nm));
        await ctx.wait(700);
        if (tk !== ctx.tk) return;
        askV();
      },
    });
    ctx.hint(() => b1.find((b) => b.dataset.right), T.cWrong(s));
  },

  /* ---------- 3단계: 낱말 만들기 ---------- */
  /** 글자 s 와 헷갈리는 받침 없는 글자 2개 (같은 모음·닮은 자음 / 같은 자음·닮은 모음) */
  sylOpts(ctx, s, avoid) {
    const U = KP.u,
      D = ctx.D;
    const c = D.cho(s),
      v = D.jung(s);
    const cs = this.consOpts(ctx, c, 4).filter((x) => x !== c).map((x) => D.compose(x, v));
    const vs = this.vowOpts(ctx, v, 3).filter((x) => x !== v).map((x) => D.compose(c, x));
    const cand = [...new Set(U.shuffle([cs[0], vs[0]]).concat(U.shuffle(cs.slice(1).concat(vs.slice(1)))))].filter((x) => x !== s && !avoid.includes(x) && ctx.ALLSET.has(x));
    return U.shuffle([s, ...cand.slice(0, 2)]);
  },
  st3(ctx, tk) {
    const U = KP.u,
      self = this;
    const w = this.pickNew(ctx, ctx.W2, "last3");
    const syl = [...w[0]];
    const ask = this.setAsk(ctx, { em: w[1], say: w[0] + "!" });
    const T = this.TX;
    ctx.say("🧱 " + w[0] + "! 글자 칸을 채워요!", T.w1(w[0]));
    const made = [];
    const ask1 = (k) => {
      const t = syl[k];
      const btns = this.opts(ctx, "s", this.sylOpts(ctx, t, syl.filter((x) => x !== t)), {
        target: k,
        right: (x) => x === t,
        wrongMsg: () => T.wWrong(w[0], k),
        onRight: async (x, rect) => {
          self.placeTile(ctx, k, "s", t, rect);
          KP.audio.sfx("good");
          made.push(self.addDex(ctx, t));
          if (k + 1 < syl.length) {
            KP.voice.say(T.w2(t));
            await ctx.wait(650);
            if (tk !== ctx.tk) return;
            ask1(k + 1);
            return;
          }
          await ctx.wait(450);
          if (tk !== ctx.tk) return;
          const tiles = ctx.onPlate.slice();
          ctx.onPlate = [null, null];
          const el = await self.runMachine(ctx, tk, tiles, () => {
            const e = self.newShow(ctx, "word");
            e.innerHTML = '<span class="g">' + w[0] + "</span>";
            self.placeShow(ctx, e);
            return e;
          });
          if (!el) return;
          ctx.showGlyph = w[0];
          ctx.tap(el, () => KP.voice.say(w[0] + "!"));
          self.boomFx(ctx, el);
          U.replay(ask, "yay");
          KP.voice.say(T.wDone(w[0]));
          self.dollYay(ctx);
          const r = { all: made.some((m) => m.all), row: (made.find((m) => m.row >= 0) || { row: -1 }).row };
          self.done(ctx, tk, "딩동댕!", r, 1500);
        },
      });
      ctx.hint(() => btns.find((b) => b.dataset.right), k ? T.w2(syl[0]) : T.w1(w[0]));
    };
    ask1(0);
  },

  /* ---------- 4단계: 글자 쪼개기 ---------- */
  st4(ctx, tk) {
    const U = KP.u,
      D = ctx.D,
      self = this;
    const s = ctx.next4;
    const ci = ctx.ci(s),
      vi = ctx.vi(s);
    const [c, nm] = D.H[ci];
    const [v, snd] = D.V[vi];
    const w = D.wordFor(s);
    if (w) this.setAsk(ctx, { em: w[1], word: w[0], say: w[0] === s ? s + "!" : w[0] + "의 " + s + "!" });
    // 글자 타일이 기계에서 톡 나와 자리로
    const el = this.newShowSyl(ctx, { c, v });
    const box = el.box;
    this.fuse(box, s);
    ctx.showGlyph = s;
    this.emerge(ctx, el);
    KP.audio.sfx("pop");
    const T = this.TX;
    ctx.say("✂️ " + T.cut(s));
    // 가위가 자음과 모음 사이(세로 모음은 세로로, 가로 모음은 가로로)를 지나감
    const tall = D.isTall(v);
    ctx.after(800, () => {
      if (tk !== ctx.tk) return;
      const L = ctx.L, p = L.show, sz = Math.max(40, p.t * 0.42);
      const cut = U.el("div", "hmCut hmDyn", KP.E("✂️"));
      cut.style.fontSize = sz + "px";
      ctx.fx.appendChild(cut);
      let x0, y0, x1, y1;
      if (tall) {
        x0 = x1 = p.x + p.t * 0.52 - sz / 2;
        y0 = p.y - sz * 0.8;
        y1 = p.y + p.t - sz * 0.1;
      } else {
        y0 = y1 = p.y + p.t * 0.5 - sz / 2;
        x0 = p.x - sz * 0.8;
        x1 = p.x + p.t - sz * 0.1;
      }
      const rot = tall ? " rotate(90deg)" : "";
      cut.style.transform = "translate(" + x0 + "px," + y0 + "px)" + rot;
      requestAnimationFrame(() => requestAnimationFrame(() => (cut.style.transform = "translate(" + x1 + "px," + y1 + "px)" + rot)));
      KP.audio.noise({ dur: 0.08, vol: 0.18, hp: 2500 });
      KP.audio.noise({ dur: 0.08, vol: 0.18, hp: 2500, when: 0.3 });
      ctx.after(850, () => cut.remove());
    });
    ctx.after(1650, () => {
      if (tk !== ctx.tk) return;
      self.sylSet(box, { lay: v, q: true });
      KP.audio.sfx("pop");
      askC();
    });
    // 맞는 조각이 빈 홈으로 날아가 끼워짐
    const fit = (rect, piece, kind, glyph, then) => {
      const f = self.local(ctx, rect), pr = self.local(ctx, piece.getBoundingClientRect());
      const t = f.w;
      const fly = self.mkTile(kind + " fly hmDyn", glyph);
      self.place(fly, { x: f.x - t / 2, y: f.y - t / 2, t });
      ctx.wrap.appendChild(fly);
      const k = Math.min(pr.w, pr.h) / t;
      fly.animate([{ transform: "none" }, { transform: "translate(" + (pr.x - f.x) + "px," + (pr.y - f.y) + "px) scale(" + k + ")", opacity: 0.6 }], {
        duration: 360,
        easing: "cubic-bezier(.4,0,.6,1)",
        fill: "forwards",
      });
      ctx.after(350, () => {
        fly.remove();
        if (tk !== ctx.tk) return;
        then();
        KP.u.replay(piece, "got");
        KP.audio.sfx("drop");
      });
    };
    const askC = () => {
      KP.voice.say(T.cutC, { queue: true }); // "미! 싹둑싹둑!" 뒤에 이어서 (자르지 않게)
      const b1 = self.opts(ctx, "c", self.consOpts(ctx, c, 3), {
        target: "show",
        right: (x) => x === c,
        wrongMsg: () => T.cutCWrong(s),
        onRight: async (x, rect) => {
          fit(rect, box.pc, "c", c, () => self.sylSet(box, { lay: v, c, q: true }));
          KP.audio.sfx("good");
          KP.voice.say(T.cRight(nm));
          await ctx.wait(800);
          if (tk !== ctx.tk) return;
          const b2 = self.opts(ctx, "v", self.vowOpts(ctx, v, 3), {
            target: "show",
            right: (x2) => x2 === v,
            wrongMsg: () => T.cutVWrong(s, snd),
            onRight: async (x2, r2) => {
              fit(r2, box.pv, "v", v, () => self.sylSet(box, { c, v }));
              await ctx.wait(900);
              if (tk !== ctx.tk) return;
              self.clunk();
              self.fuse(box, s);
              self.boomFx(ctx, el);
              KP.voice.say(self.mergeLine(ci, vi, false));
              self.dollYay(ctx);
              self.done(ctx, tk, "딩동댕!", self.addDex(ctx, s), 1900);
            },
          });
          ctx.hint(() => b2.find((b) => b.dataset.right), T.vWrong(s, snd));
        },
      });
      ctx.hint(() => b1.find((b) => b.dataset.right), T.cWrong(s));
    };
  },

  /* ---------- 5단계: 받침 합체 ---------- */
  st5(ctx, tk) {
    const U = KP.u,
      D = ctx.D,
      self = this;
    const w = this.pickNew(ctx, ctx.BAT, "last5");
    const s = w[0];
    const c = D.cho(s),
      v = D.jung(s),
      j = D.jong(s);
    const base = D.compose(c, v);
    const jn = D.nameOfC(j);
    const ask = this.setAsk(ctx, { em: w[1], say: s + "!" });
    // 받침 없는 글자는 왼쪽 접시에 먼저 놓여 있음, 받침 조각은 오른쪽 접시로
    const bt = this.placeTile(ctx, 0, "s", base, null);
    ctx.tap(bt, () => KP.voice.say(base + "!"));
    const T = this.TX;
    ctx.say("👇 " + T.bat(s, base));
    const btns = this.opts(ctx, "c", this.consOpts(ctx, j, 3, ctx.JPOOL), {
      target: 1,
      right: (x) => x === j,
      wrongMsg: () => T.batWrong(s),
      onRight: async (x, rect) => {
        self.placeTile(ctx, 1, "c", j, rect);
        await ctx.wait(420);
        if (tk !== ctx.tk) return;
        const tiles = ctx.onPlate.slice();
        ctx.onPlate = [null, null];
        // 기계에서 나온 글자 상자: 받침 없는 글자 조각 → 위로 올라가고 받침이 아래로 쏙
        const el = await self.runMachine(ctx, tk, tiles, () => self.newShowSyl(ctx, { c, v }));
        if (!el || !(await self.assemble(ctx, tk, el, { c, v, j }, s))) return;
        U.replay(ask, "yay");
        KP.voice.say(T.batRight(base, jn, s));
        self.dollYay(ctx);
        self.done(ctx, tk, "글자 완성!", null, 2000);
      },
    });
    ctx.hint(() => btns.find((bb) => bb.dataset.right), T.batWrong(s).replace("아니에요! ", ""));
  },

  /** 받침 글자 s 의 헷갈리는 보기 2개: 받침을 뺀 글자(타) + 다른 대표 받침(탄·탐) */
  jongOpts(ctx, s) {
    const U = KP.u,
      D = ctx.D;
    const c = D.cho(s),
      v = D.jung(s),
      j = D.jong(s);
    const others = U.shuffle([...ctx.JREP].filter((x) => x !== j)).map((x) => D.compose(c, v, x));
    return U.shuffle([s, D.compose(c, v), others[0]]);
  },
  /* ---------- 5-2: 받침 있는 두 글자 낱말 ---------- */
  st5w(ctx, tk) {
    const U = KP.u,
      D = ctx.D,
      self = this;
    const w = this.pickNew(ctx, ctx.BW, "last5w");
    const word = w[0],
      syl = [...word];
    const ask = this.setAsk(ctx, { html: D.card(word, w[1]), say: word + "!" });
    const T = this.TX;
    ctx.say("🍬 글자 칸을 채워요!", T.w1(word)); // 낱말 글자는 말로만 (말풍선에 쓰면 보고 맞힘)
    const ask1 = (k) => {
      const t = syl[k],
        j = D.jong(t);
      // 받침 있는 글자는 받침만 다른 보기, 받침 없는 글자는 3단계처럼 닮은 글자 보기
      const list = j ? this.jongOpts(ctx, t) : this.sylOpts(ctx, t, syl.filter((x) => x !== t));
      const btns = this.opts(ctx, "s", list, {
        target: k,
        right: (x) => x === t,
        wrongMsg: () => (j ? T.bwWrong(word) : T.wWrong(word, k)),
        onRight: async (x, rect) => {
          self.placeTile(ctx, k, "s", t, rect);
          KP.audio.sfx("good");
          if (!j) self.addDex(ctx, t);
          if (k + 1 < syl.length) {
            KP.voice.say(j ? T.bwJ(t, D.nameOfC(j)) + " 다음 글자를 찾아요!" : T.w2(t));
            await ctx.wait(j ? 1300 : 650);
            if (tk !== ctx.tk) return;
            ask1(k + 1);
            return;
          }
          if (j) await KP.voice.say(T.bwJ(t, D.nameOfC(j)));
          else await ctx.wait(450);
          if (tk !== ctx.tk) return;
          const tiles = ctx.onPlate.slice();
          ctx.onPlate = [null, null];
          const el = await self.runMachine(ctx, tk, tiles, () => {
            const e = self.newShow(ctx, "word");
            e.innerHTML = '<span class="g">' + word + "</span>";
            self.placeShow(ctx, e);
            return e;
          });
          if (!el) return;
          ctx.showGlyph = word;
          ctx.tap(el, () => KP.voice.say(word + "!"));
          self.boomFx(ctx, el);
          U.replay(ask, "yay");
          KP.voice.say(T.wDone(word));
          self.dollYay(ctx);
          self.done(ctx, tk, "딩동댕!", null, 1500);
        },
      });
      ctx.hint(() => btns.find((b) => b.dataset.right), k ? T.w2(syl[0]) : T.w1(word));
    };
    ask1(0);
  },
  /* ---------- 5-3: 받침 소리 듣고 고르기 ("감! 감!" → 각·간·감) ---------- */
  st5s(ctx, tk) {
    const U = KP.u,
      D = ctx.D,
      self = this;
    const base = U.pick([...ctx.SBASE]);
    const js = U.sample([...ctx.JREP], 3);
    const j = js[0];
    const c = D.cho(base),
      v = D.jung(base);
    const s = D.compose(c, v, j);
    if (s === ctx.last5s) return this.st5s(ctx, tk); // 같은 글자 연속 안 나오게
    ctx.last5s = s;
    const list = U.shuffle(js.map((x) => D.compose(c, v, x)));
    const T = this.TX;
    this.setAsk(ctx, { em: "👂", word: "?", say: T.bs(s) });
    ctx.say("👂 받침 소리를 잘 들어요!", T.bs(s)); // 글자는 말로만 (말풍선에 쓰면 모양으로 맞힘)
    const btns = this.opts(ctx, "s", list, {
      target: 0,
      right: (x) => x === s,
      wrongMsg: (x) => T.bsWrong(x, s),
      onRight: async (x, rect) => {
        self.placeTile(ctx, 0, "s", s, rect);
        KP.audio.sfx("good");
        await ctx.wait(420);
        if (tk !== ctx.tk) return;
        const tiles = ctx.onPlate.slice();
        ctx.onPlate = [null, null];
        // 기계에서 나온 글자 상자: 자음·모음 위로, 받침이 아래로 쏙 (받침 자리를 눈으로 보게)
        const el = await self.runMachine(ctx, tk, tiles, () => self.newShowSyl(ctx, { c, v }));
        if (!el || !(await self.assemble(ctx, tk, el, { c, v, j }, s))) return;
        if (ctx.askEl) {
          ctx.askEl.innerHTML = KP.E("👂") + '<span class="hmW"><i>' + s + "</i></span>";
          U.replay(ctx.askEl, "yay");
        }
        KP.voice.say(T.bsRight(s, D.nameOfC(j)));
        self.dollYay(ctx);
        self.done(ctx, tk, "딩동댕!", null, 2000);
      },
    });
    ctx.hint(() => btns.find((b) => b.dataset.right), T.bs(s));
  },

  /* ================= 도감: 점토 판 ================= */
  dexShow(ctx) {
    const U = KP.u,
      D = ctx.D,
      self = this;
    const box = ctx.dexV;
    box.innerHTML = "";
    box.scrollTop = 0;
    const n = ctx.dex.size;
    box.appendChild(U.el("div", "hmDexTop", KP.E("📒") + "<span><b>" + n + "</b> / " + ctx.ALL.length + "</span>"));
    const slab = U.el("div", "hmSlab");
    const grid = U.el("div", "hmGridD");
    const cells = []; // cells[자음 줄][모음 칸]
    // 가나다 노래: 칸 목록을 차례로 — 한 글자 말이 끝나면(say 의 Promise) 다음 글자. 다른 칸·단계로 가면 멈춤
    const sing = async (list, head) => {
      const tk = (ctx.songTk = (ctx.songTk || 0) + 1);
      grid.querySelectorAll(".sing,.song").forEach((e) => e.classList.remove("sing", "song"));
      if (head) head.classList.add("song");
      ctx.hint(null); // 노래 중에 힌트 말이 끼어들지 않게
      for (const [b, sy] of list) {
        if (tk !== ctx.songTk || !ctx._active || ctx.st !== "dex") break;
        b.classList.add("sing");
        if (b.scrollIntoView && box.scrollHeight > box.clientHeight + 4) b.scrollIntoView({ block: "nearest" });
        // 말이 끝날 때까지 + 최소 0.45초 (소리를 못 받거나 꺼져 있어도 칸이 하나씩 보이게)
        await Promise.all([KP.voice.say(sy + "!"), ctx.wait(450)]);
        if (tk !== ctx.songTk) break; // 그새 새 노래가 시작됐으면 그 노래의 강조는 건드리지 않음
        b.classList.remove("sing");
        await ctx.wait(90);
      }
      if (head && tk === ctx.songTk) head.classList.remove("song");
      if (tk === ctx.songTk && ctx.st === "dex") ctx.hint(() => box.querySelector(".hmDh") || null, self.TX.dexSong);
    };
    const stopSong = () => {
      ctx.songTk = (ctx.songTk || 0) + 1;
      grid.querySelectorAll(".sing,.song").forEach((e) => e.classList.remove("sing", "song"));
      if (ctx.st === "dex") ctx.hint(() => box.querySelector(".hmDh") || null, self.TX.dexSong); // 노래 중 멈추면 힌트 되살리기
    };
    // 왼쪽 위 🎵: 가나다라…하 (ㅏ 세로 줄)
    const corner = U.btn(KP.ui("song", "🎵"), "hmDh v");
    corner.setAttribute("aria-label", "가나다 노래");
    ctx.tap(corner, () => {
      U.replay(corner, "wig");
      sing(cells.map((r) => r[0]), corner);
    });
    grid.appendChild(corner);
    D.V.forEach(([v], vi) => {
      const h = U.btn(v, "hmDh v");
      ctx.tap(h, () => {
        U.replay(h, "wig");
        sing(cells.map((r) => r[vi]), h); // 세로 줄: 가 나 다 라 …
      });
      grid.appendChild(h);
    });
    D.H.forEach(([c, nm], ci) => {
      const row = ctx.ALL.slice(ci * 10, ci * 10 + 10);
      const full = row.every((x) => ctx.dex.has(x));
      const h = U.btn(c, "hmDh");
      if (full) h.appendChild(U.el("span", "hmStamp", KP.E("💮")));
      ctx.tap(h, () => {
        U.replay(h, "wig");
        sing(cells[ci], h); // 가로 줄: 가 갸 거 겨 …
      });
      grid.appendChild(h);
      cells[ci] = [];
      row.forEach((s, vi) => {
        const on = ctx.dex.has(s);
        const b = U.btn(s, "hmDc" + (on ? " on" : "") + (ctx.dexNew.has(s) ? " new" : ""));
        b.style.setProperty("--c", D.CC[ci]);
        cells[ci].push([b, s]);
        ctx.tap(b, () => {
          stopSong();
          U.replay(b, "wig");
          if (on) {
            KP.audio.note(KP.audio.SCALE[vi % 8], { inst: "marimba", dur: 0.3, vol: 0.22 });
            self.sayMerge(ctx, ci, vi);
          } else KP.voice.say(self.TX.dexEmpty);
        });
        grid.appendChild(b);
      });
    });
    slab.appendChild(grid);
    box.appendChild(slab);
    self.sizeDex(ctx);
    ctx.dexNew.clear();
    ctx.say("📒 " + (n ? self.TX.dexIn : self.TX.dexNone) + " " + self.TX.dexSong);
    ctx.hint(() => box.querySelector(".hmDc.on") || ctx.bSt[0], n ? self.TX.dexTap : self.TX.dexNone);
  },

  /** (점검·녹음용) 이 놀이가 말할 수 있는 문장 전부 — tools/out 점검 스크립트가 씀 */
  lines(ctx) {
    const D = ctx.D,
      T = this.TX,
      out = new Set();
    const add = (t) => out.add(t.replace(/\p{Extended_Pictographic}|️/gu, "").replace(/\s+/g, " ").trim());
    [
      T.intro, T.hintC, T.hintV, "모음만 바꿔 봐요! 가, 갸, 거, 겨!", T.spin,
      "{부름} 글자 박사!", "{부름} 글자 도감 완성!", "한 줄 다 채웠어요! 도장 쾅!", "다음 단계도 해 볼까요?", "글자 완성!", "딩동댕!",
      T.cutC, T.dexIn, T.dexNone, T.dexEmpty, T.dexTap, T.dexSong,
    ].forEach(add);
    D.H.forEach(([c, nm], ci) => {
      add(nm + "!");
      add(T.cRight(nm));
      const row = [];
      D.V.forEach(([v, snd], vi) => {
        const s = D.compose(c, v);
        row.push(s + "!");
        add(this.mergeLine(ci, vi, true));
        add(this.mergeLine(ci, vi, false));
        add(s + "!");
        add(T.make(s, null));
        add(T.cWrong(s));
        add(T.vWrong(s, snd));
        add(T.cut(s));
        add(T.cutCWrong(s));
        add(T.cutVWrong(s, snd));
        const w = D.wordFor(s);
        if (w) {
          add(w[0] === s ? s + "!" : w[0] + "의 " + s + "!");
          add(T.make(s, w));
        }
      });
      add(row.join(" "));
    });
    D.V.forEach(([, snd]) => add(snd + "!"));
    ctx.W2.forEach(([w]) => {
      add(w + "!");
      add(T.w1(w));
      add(T.w2(w[0]));
      add(T.wDone(w));
      add(T.wWrong(w, 0));
      add(T.wWrong(w, 1));
    });
    ctx.BAT.forEach(([s]) => {
      const base = D.compose(D.cho(s), D.jung(s));
      add(s + "!");
      add(base + "!");
      add(T.bat(s, base));
      add(T.batWrong(s));
      add(T.batRight(base, D.nameOfC(D.jong(s)), s));
    });
    // 5-2 받침 낱말 · 5-3 받침 소리 (2026-11-28)
    ctx.BW.forEach(([w]) => {
      add(w + "!");
      add(T.w1(w));
      add(T.wDone(w));
      add(T.bwWrong(w));
      add(T.wWrong(w, 0));
      add(T.wWrong(w, 1));
      [...w].forEach((x) => {
        add(T.w2(x));
        if (D.jong(x)) add(T.bwJ(x, D.nameOfC(D.jong(x))) + " 다음 글자를 찾아요!");
      });
    });
    [...ctx.SBASE].forEach((b) =>
      [...ctx.JREP].forEach((j) => {
        const x = D.compose(D.cho(b), D.jung(b), j);
        add(T.bs(x));
        add(T.bsRight(x, D.nameOfC(j)));
        [...ctx.JREP].filter((k) => k !== j).forEach((k) => add(T.bsWrong(D.compose(D.cho(b), D.jung(b), k), x)));
      })
    );
    return [...out];
  },
});

;

/* ==== js/games/smart/hwrite.js ==== */
/* 한글 쓰기 공책 — 학습지(따라 쓰기 교재) 방식을 태블릿으로
   차례: (내 이름) → ① 선 긋기(운필) → ② 모음 → ③ 자음 → ④ 글자(가~하, 고~호) → ⑤ 낱말 → ⑥ 받침 글자 → ⑦ 받침 낱말
   내 이름: 설정의 아이 이름(한글)이 있을 때만 보임. 저장 키는 이름의 지문(K+fnv) — 기록에 이름 글자를 남기지 않음
   한 글자 쓰기 = 공책 한 줄 3칸
     1칸 '보고 따라 쓰기' : 획순 시범 애니메이션 → 진한 점선 + 획 번호 + 방향 화살표
     2칸 '흐린 글씨'       : 흐린 글씨 위에 쓰기 (다음 획 시작점만 표시)
     3칸 '혼자 쓰기'       : 빈 칸에 옆의 본보기 글자를 보고 쓰기
   다 쓰면 칸마다 채점(얼마나 따라 썼나 + 선 밖으로 덜 나갔나) → 별 1~3개, '참 잘했어요' 도장.
   - 획 순서는 보여 주기만 하고 강요하지 않음(만 3~4세). 막히지 않게 [다 썼어요] 버튼.
   - 펜(애플펜슬 등)을 쓰면 손바닥 터치는 무시, 펜은 누르는 힘에 따라 굵기 변화.
   - 획순: 국어 교과서식 일반 기준(가로는 왼→오, 세로는 위→아래, ㅇ은 위에서 시계 반대 방향).
     ㄹ=ㄱ·가운데 가로·ㄴ(3획), ㅈ=가로·삐침·내림(3획), ㅊ=꼭지+ㅈ(4획), ㅎ=꼭지·가로·ㅇ(3획) */
"use strict";
(function () {
  /* ---------- 획 자료 (100×100 칸, 점 목록 / {o:[x,y,r]} 는 동그라미) ---------- */
  const ST = {
    ㄱ: [[[20, 22], [78, 22], [78, 82]]],
    ㄴ: [[[24, 18], [24, 78], [84, 78]]],
    ㄷ: [[[22, 22], [78, 22]], [[22, 22], [22, 78], [80, 78]]],
    ㄹ: [[[22, 16], [78, 16], [78, 48]], [[22, 48], [78, 48]], [[22, 48], [22, 82], [80, 82]]],
    ㅁ: [[[22, 20], [22, 80]], [[22, 20], [78, 20], [78, 80]], [[22, 80], [78, 80]]],
    ㅂ: [[[24, 16], [24, 82]], [[76, 16], [76, 82]], [[24, 48], [76, 48]], [[24, 82], [76, 82]]],
    ㅅ: [[[52, 16], [18, 84]], [[45, 44], [84, 84]]],
    ㅇ: [{ o: [50, 50, 32] }],
    ㅈ: [[[20, 20], [80, 20]], [[56, 20], [18, 84]], [[47, 48], [84, 84]]],
    ㅊ: [[[42, 6], [58, 14]], [[20, 30], [80, 30]], [[56, 30], [18, 88]], [[47, 54], [84, 88]]],
    ㅋ: [[[20, 20], [78, 20], [78, 82]], [[20, 50], [78, 50]]],
    ㅌ: [[[22, 18], [78, 18]], [[22, 48], [74, 48]], [[22, 18], [22, 80], [80, 80]]],
    ㅍ: [[[16, 20], [84, 20]], [[36, 20], [36, 78]], [[64, 20], [64, 78]], [[16, 78], [84, 78]]],
    ㅎ: [[[40, 8], [60, 8]], [[18, 26], [82, 26]], { o: [50, 62, 22] }],
    ㅏ: [[[40, 10], [40, 90]], [[40, 50], [72, 50]]],
    ㅑ: [[[38, 10], [38, 90]], [[38, 38], [70, 38]], [[38, 62], [70, 62]]],
    ㅓ: [[[28, 50], [60, 50]], [[60, 10], [60, 90]]],
    ㅕ: [[[30, 38], [62, 38]], [[30, 62], [62, 62]], [[62, 10], [62, 90]]],
    ㅗ: [[[50, 30], [50, 62]], [[12, 62], [88, 62]]],
    ㅛ: [[[38, 30], [38, 62]], [[62, 30], [62, 62]], [[12, 62], [88, 62]]],
    ㅜ: [[[12, 38], [88, 38]], [[50, 38], [50, 74]]],
    ㅠ: [[[12, 38], [88, 38]], [[38, 38], [38, 74]], [[62, 38], [62, 74]]],
    ㅡ: [[[10, 50], [90, 50]]],
    ㅣ: [[[50, 10], [50, 90]]],
  };
  // 겹받침 모음·쌍자음 등 (이름 쓰기용) — 기본 모양을 나란히 놓거나 이어 붙여 만듦
  Object.assign(ST, {
    ㅐ: [[[34, 10], [34, 90]], [[34, 50], [56, 50]], [[68, 10], [68, 90]]],
    ㅒ: [[[32, 10], [32, 90]], [[32, 38], [54, 38]], [[32, 62], [54, 62]], [[68, 10], [68, 90]]],
    ㅔ: [[[22, 50], [44, 50]], [[46, 10], [46, 90]], [[70, 10], [70, 90]]],
    ㅖ: [[[20, 38], [42, 38]], [[20, 62], [42, 62]], [[46, 10], [46, 90]], [[70, 10], [70, 90]]],
  });
  const CHO = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
  const JUNG = "ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ";
  const JONG = ["", "ㄱ", "ㄲ", "ㄳ", "ㄴ", "ㄵ", "ㄶ", "ㄷ", "ㄹ", "ㄺ", "ㄻ", "ㄼ", "ㄽ", "ㄾ", "ㄿ", "ㅀ", "ㅁ", "ㅂ", "ㅄ", "ㅅ", "ㅆ", "ㅇ", "ㅈ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ"];
  // 두 자음을 나란히 (쌍자음 ㄲ, 겹받침 ㄳ·ㄺ…)
  const PAIR = { ㄲ: "ㄱㄱ", ㄸ: "ㄷㄷ", ㅃ: "ㅂㅂ", ㅆ: "ㅅㅅ", ㅉ: "ㅈㅈ", ㄳ: "ㄱㅅ", ㄵ: "ㄴㅈ", ㄶ: "ㄴㅎ", ㄺ: "ㄹㄱ", ㄻ: "ㄹㅁ", ㄼ: "ㄹㅂ", ㄽ: "ㄹㅅ", ㄾ: "ㄹㅌ", ㄿ: "ㄹㅍ", ㅀ: "ㄹㅎ", ㅄ: "ㅂㅅ" };
  // 섞인 모음 = 아래 가로 모음 + 오른쪽 세로 모음
  const MIX = { ㅘ: "ㅗㅏ", ㅙ: "ㅗㅐ", ㅚ: "ㅗㅣ", ㅝ: "ㅜㅓ", ㅞ: "ㅜㅔ", ㅟ: "ㅜㅣ", ㅢ: "ㅡㅣ" };
  const compose = (c, v, j) => String.fromCharCode(0xac00 + (CHO.indexOf(c) * 21 + JUNG.indexOf(v)) * 28 + (j ? JONG.indexOf(j) : 0));
  const split = (s) => {
    const k = s.charCodeAt(0) - 0xac00;
    if (!(k >= 0 && k < 11172)) return [null, null, 0];
    return [CHO[Math.floor(k / 588)], JUNG[Math.floor((k % 588) / 28)], k % 28];
  };
  const mapStrokes = (strokes, [x0, y0, x1, y1]) =>
    strokes.map((s) => {
      const sx = (x1 - x0) / 100,
        sy = (y1 - y0) / 100;
      if (s.o) return { o: [x0 + s.o[0] * sx, y0 + s.o[1] * sy, s.o[2] * Math.min(sx, sy)] };
      return s.map(([x, y]) => [x0 + x * sx, y0 + y * sy]);
    });
  /** 자음 하나(쌍자음·겹받침이면 두 개를 나란히)의 획 — 못 그리면 null */
  const cons = (c) => {
    if (ST[c]) return ST[c];
    const p = PAIR[c];
    if (!p || !ST[p[0]] || !ST[p[1]]) return null;
    return mapStrokes(ST[p[0]], [0, 6, 52, 94]).concat(mapStrokes(ST[p[1]], [48, 6, 100, 94]));
  };
  const VERT = "ㅏㅐㅑㅒㅓㅔㅕㅖㅣ";
  /** 글자 → 획. 받침 없는 글자: 세로 모음은 오른쪽, 가로 모음은 아래 (예전 모양 그대로).
      받침 있는 글자(3층): 첫 자음·모음을 위로 줄이고 받침을 아래 칸에. 섞인 모음(ㅘ·ㅢ…)은 가로+세로로 나눠 놓음 */
  function sylStrokes(syl) {
    const [c, v, jong] = split(syl);
    const C = c && cons(c);
    const J = jong ? cons(JONG[jong]) : null;
    if (!C || !v || (jong && !J)) return null;
    const mix = MIX[v];
    if (!mix && !ST[v]) return null;
    if (!jong && !mix) {
      const vert = VERT.includes(v);
      const cb = vert ? [2, 14, 62, 86] : [18, 2, 82, 56];
      const vb = vert ? [38, 2, 98, 98] : [2, 34, 98, 100];
      return mapStrokes(C, cb).concat(mapStrokes(ST[v], vb));
    }
    let out;
    if (mix) {
      // 섞인 모음: 첫 자음(왼쪽 위) → 가로 모음(아래) → 세로 모음(오른쪽)
      const [h, w] = [...mix];
      const narrow = "ㅓㅔ".includes(w); // ㅝ·ㅞ: 세로 모음의 왼쪽 가지와 겹치지 않게 가로 모음을 좁게
      out = jong
        ? mapStrokes(C, [6, 2, 56, 32]).concat(mapStrokes(ST[h], [2, 14, narrow ? 56 : 64, 56]), mapStrokes(ST[w], [42, 2, 98, 62]))
        : mapStrokes(C, [6, 6, 58, 46]).concat(mapStrokes(ST[h], [2, 26, narrow ? 60 : 70, 84]), mapStrokes(ST[w], [44, 2, 98, 98]));
    } else if (VERT.includes(v)) out = mapStrokes(C, [4, 4, 58, 54]).concat(mapStrokes(ST[v], [38, 2, 98, 60]));
    else {
      // 가로 모음 + 받침: 모음의 가로줄이 첫 자음 아래 39~42 쯤 오게 모음마다 칸을 맞춤 (ㅎ·ㅍ 처럼 높은 자음과 겹치지 않게)
      const hb = "ㅗㅛ".includes(v) ? [2, 16.8, 98, 57.4] : "ㅜㅠ".includes(v) ? [2, 24.2, 98, 63.1] : [2, 20, 98, 60];
      out = mapStrokes(C, [26, 1, 74, 27]).concat(mapStrokes(ST[v], hb));
    }
    return jong ? out.concat(mapStrokes(J, [14, 60, 86, 99])) : out;
  }
  /** 칸 크기 단계: 3 = 받침·섞인 모음(획이 더 작음 → 안내 선을 가늘게), true = 받침 없는 글자 */
  const tier = (s) => {
    const [, v, jong] = split(s);
    return jong || MIX[v] ? 3 : true;
  };
  /** 그림 카드(assets/cards/<slug>.webp)가 있는 낱말 */
  const CARD = { 사탕: "satang", 수박: "subak", 우산: "usan", 기린: "girin", 공룡: "gongryong", 가방: "gabang", 김밥: "gimbap", 양말: "yangmal", 연필: "yeonpil", 호박: "hobak", 풍선: "pungseon", 달걀: "dalgyal", 문어: "muneo", 인형: "inhyeong", 장갑: "janggap", 신발: "sinbal", 거울: "geoul", 선물: "seonmul", 반지: "banji", 망치: "mangchi", 수건: "sugeon", 단추: "danchu", 거북: "geobuk", 사슴: "saseum" };
  // 선 긋기: [이름, 출발 그림, 도착 그림, 획들, 안내]
  const wave = () => {
    const p = [];
    for (let i = 0; i <= 24; i++) p.push([10 + (80 * i) / 24, 50 + Math.sin((i / 24) * Math.PI * 3) * 18]);
    return [p];
  };
  const spiral = () => {
    const p = [];
    for (let i = 0; i <= 60; i++) {
      const t = (i / 60) * Math.PI * 4.2;
      const r = 36 - (i / 60) * 30;
      p.push([50 + Math.cos(t - Math.PI / 2) * r, 50 + Math.sin(t - Math.PI / 2) * r]);
    }
    return [p];
  };
  const LINES = [
    ["가로선", "🐶", "🦴", [[[12, 50], [88, 50]]], "강아지가 뼈다귀까지 쭉!"],
    ["세로선", "☁️", "🌷", [[[50, 12], [50, 88]]], "비가 주룩주룩, 꽃까지 내려가요!"],
    ["비스듬한 선", "🐿️", "🌰", [[[16, 16], [84, 84]]], "다람쥐가 미끄럼틀을 쭉!"],
    ["반대로 비스듬히", "🐝", "🌻", [[[84, 16], [16, 84]]], "꿀벌이 해바라기까지 슝!"],
    ["꺾은선", "🚗", "🏠", [[[14, 22], [80, 22], [80, 84]]], "자동차가 꺾어서 집까지!"],
    ["뾰족뾰족 산", "🐰", "🥕", [[[8, 72], [26, 30], [44, 72], [62, 30], [80, 72], [92, 50]]], "토끼가 산을 넘어 당근까지!"],
    ["구불구불 파도", "🐳", "🏝️", wave(), "고래가 파도를 타고 섬까지!"],
    ["동그라미", "🐞", "🐞", [{ o: [50, 50, 32] }], "무당벌레처럼 동글동글!"],
    ["달팽이", "🐌", "🐌", spiral(), "달팽이 집을 빙글빙글!"],
  ];
  const H = [
    ["ㄱ", "기역", "기차", "🚂"], ["ㄴ", "니은", "나비", "🦋"], ["ㄷ", "디귿", "다람쥐", "🐿️"], ["ㄹ", "리을", "라디오", "📻"],
    ["ㅁ", "미음", "모자", "🎩"], ["ㅂ", "비읍", "바나나", "🍌"], ["ㅅ", "시옷", "사자", "🦁"], ["ㅇ", "이응", "오리", "🦆"],
    ["ㅈ", "지읒", "자전거", "🚲"], ["ㅊ", "치읓", "치즈", "🧀"], ["ㅋ", "키읔", "코끼리", "🐘"], ["ㅌ", "티읕", "토끼", "🐰"],
    ["ㅍ", "피읖", "포도", "🍇"], ["ㅎ", "히읗", "하마", "🦛"],
  ];
  const V = [
    ["ㅏ", "아", "아기", "👶"], ["ㅑ", "야", "야구", "⚾"], ["ㅓ", "어", "어묵", "🍢"], ["ㅕ", "여", "여우", "🦊"], ["ㅗ", "오", "오리", "🦆"],
    ["ㅛ", "요", "요요", "🪀"], ["ㅜ", "우", "우유", "🥛"], ["ㅠ", "유", "유니콘", "🦄"], ["ㅡ", "으", "으르렁", "🦁"], ["ㅣ", "이", "이", "🦷"],
  ];
  const WORDS = [
    ["코", "👃"], ["소", "🐮"], ["아기", "👶"], ["오이", "🥒"], ["우유", "🥛"], ["오리", "🦆"], ["여우", "🦊"], ["나비", "🦋"],
    ["모자", "🎩"], ["기차", "🚂"], ["사자", "🦁"], ["하마", "🦛"], ["바다", "🌊"], ["포도", "🍇"], ["피자", "🍕"], ["치마", "👗"],
    ["거미", "🕷️"], ["고기", "🍖"], ["가지", "🍆"], ["야구", "⚾"], ["피아노", "🎹"], ["라디오", "📻"], ["너구리", "🦝"], ["도토리", "🌰"],
  ];
  const SYLW = {}; // 글자 → 그 글자로 시작하는 낱말
  [["가지", "🍆"], ["나비", "🦋"], ["다리", "🦵"], ["라디오", "📻"], ["마스크", "😷"], ["바다", "🌊"], ["사자", "🦁"], ["아기", "👶"], ["자전거", "🚲"],
    ["차", "🚙"], ["카메라", "📷"], ["타조", "🐦"], ["파도", "🌊"], ["하마", "🦛"], ["고래", "🐳"], ["노래", "🎵"], ["도토리", "🌰"], ["로봇", "🤖"],
    ["모자", "🎩"], ["보물", "💎"], ["소", "🐮"], ["오리", "🦆"], ["조개", "🐚"], ["초", "🕯️"], ["코", "👃"], ["토끼", "🐰"], ["포도", "🍇"], ["호랑이", "🐯"]]
    .forEach((w) => (SYLW[w[0][0]] = SYLW[w[0][0]] || w));
  const COLORS = ["#ff5b6e", "#ff8a3d", "#e6a700", "#3fbf6a", "#14b8a6", "#2f95f5", "#5b7cfa", "#8a63ee", "#d94fc2", "#2fb466", "#e0564f", "#3a86ff", "#c77dff", "#ff7452"];

  // 받침 글자 [글자, 그림 낱말, 그림] — 대표 받침(ㄱㄴㄹㅁㅂㅇ)부터, 한 글자 낱말 위주
  const BAT = [
    ["각", null, null], ["간", null, null], ["갈", null, null], ["감", "감", "🍊"], ["갑", null, null], ["강", "강", "🏞️"],
    ["곰", "곰", "🐻"], ["공", "공", "⚽"], ["눈", "눈", "⛄"], ["달", "달", "🌙"], ["문", "문", "🚪"], ["밤", "밤", "🌰"],
    ["산", "산", "⛰️"], ["집", "집", "🏠"], ["물", "물", "💧"], ["별", "별", "⭐"],
  ];
  // 받침 낱말 (그림 카드가 있는 낱말)
  const BWORDS = [
    ["사탕", "🍬"], ["수박", "🍉"], ["우산", "☂️"], ["기린", "🦒"], ["가방", "🎒"], ["김밥", "🍙"],
    ["양말", "🧦"], ["연필", "✏️"], ["호박", "🎃"], ["풍선", "🎈"], ["거북", "🐢"], ["사슴", "🦌"],
  ];
  /** 이름 글자 → 저장 키에 쓸 짧은 지문 (기록에 이름 글자를 그대로 남기지 않음) */
  const fnv = (t) => {
    let h = 0x811c9dc5;
    for (const ch of t) {
      h ^= ch.codePointAt(0);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h.toString(36);
  };
  /** 설정의 아이 이름 — 한글 1~4글자이고 모든 글자를 그릴 수 있을 때만 */
  const kidName = () => {
    const n = String((KP.kid && KP.kid.name && KP.kid.name()) || "").trim();
    if (!/^[가-힣]{1,4}$/.test(n)) return "";
    return [...n].every((ch) => sylStrokes(ch)) ? n : "";
  };
  // 내 이름 쓰기(myname.js)가 같은 글자 획·이름 확인을 씀
  KP.hangulWrite = { sylStrokes, tier, kidName };
  /* ---------- 목차 만들기 ---------- */
  function buildBook() {
    const sec = [];
    sec.push({ id: "line", name: "선 긋기", icon: "〰️", items: LINES.map((l, i) => ({ id: "L" + i, kind: "line", label: l[1], name: l[0], color: COLORS[i % 14], strokes: l[3], from: l[1], to: l[2], guide: l[4] })) });
    sec.push({ id: "vow", name: "모음", items: V.map((v, i) => ({ id: "V" + v[0], kind: "jamo", label: v[0], ch: v[0], say: v[1], color: COLORS[i], strokes: ST[v[0]], word: [v[2], v[3]] })) });
    sec.push({ id: "cons", name: "자음", items: H.map((h, i) => ({ id: "C" + h[0], kind: "jamo", label: h[0], ch: h[0], say: h[1], color: COLORS[i], strokes: ST[h[0]], word: [h[2], h[3]] })) });
    const syl = [];
    ["ㅏ", "ㅗ"].forEach((v) =>
      H.forEach((h, i) => {
        const s = compose(h[0], v);
        syl.push({ id: "S" + s, kind: "jamo", label: s, ch: s, say: s, color: COLORS[i], strokes: sylStrokes(s), word: SYLW[s] || null, syl: true });
      })
    );
    sec.push({ id: "syl", name: "글자", items: syl });
    sec.push({ id: "word", name: "낱말", items: WORDS.map((w, i) => ({ id: "W" + w[0], kind: "word", label: w[0], ch: w[0], say: w[0], color: COLORS[i % 14], word: w, parts: [...w[0]] })) });
    // ⑥ 받침 글자 (3층 글자: 첫 자음 + 모음 + 받침)
    sec.push({ id: "bat", name: "받침 글자", items: BAT.map((b, i) => ({ id: "S" + b[0], kind: "jamo", label: b[0], ch: b[0], say: b[0], color: COLORS[i % 14], strokes: sylStrokes(b[0]), word: b[1] ? [b[1], b[2]] : null, syl: 3 })) });
    // ⑦ 받침 낱말
    sec.push({ id: "bword", name: "받침 낱말", items: BWORDS.map((w, i) => ({ id: "W" + w[0], kind: "word", label: w[0], ch: w[0], say: w[0], color: COLORS[(i + 5) % 14], word: w, card: CARD[w[0]], parts: [...w[0]] })) });
    // 맨 앞: 내 이름 쓰기 (설정에 이름이 있을 때만). '이어서 쓰기' 차례에는 넣지 않음(noNext) — 아이가 골라서 씀
    const nm = kidName();
    if (nm)
      sec.unshift({ id: "name", name: "내 이름", mark: "★", items: [{ id: "K" + fnv(nm), kind: "word", label: nm, ch: nm, say: nm, color: "#ff5b6e", word: ["내 이름", "🧒"], parts: [...nm], noNext: true, intro: "{부름} 이름을 써 봐요! 한 글자씩!", doneSay: "{부름} 이름 완성!" }] });
    return sec;
  }

  KP.notebook({
    id: "hwrite",
    icon: "📓",
    name: "한글 쓰기 공책",
    cat: "study",
    key: "hw:stars",
    paper: "han",
    book: buildBook,
    partStrokes: sylStrokes,
    partSmall: true,
    partSyl: tier, // 받침 글자 칸은 3층(안내 선을 가늘게)
    bookSig: kidName, // 이름을 바꾸면 목차를 다시 만듦
    firstHint: "선 긋기부터 시작해 볼까요?",
    // 점토 책상(바깥 꾸밈만 — 공책 칸·획은 그대로): 구석에서 지켜보는 친구가 칸을 다 쓰면 폴짝, 한 줄을 다 쓰면 만세
    setup: (ctx) => (ctx.desk = KP.clayDesk(ctx, { who: "rabbit" })),
    onCell: (ctx) => ctx.desk.clap(),
    onDone: (ctx) => void (ctx.desk.cheer(), ctx.desk.yayIn(ctx.stamp)),
  });
  // 정답 직후 나갔다 오면 구석 친구가 만세 그림으로 남던 것 → 열 때마다 처음 자세 (공책 엔진의 start 는 그대로 부름)
  {
    const G = KP.GAMES.hwrite,
      start0 = G.start;
    G.start = function (ctx) {
      if (ctx.desk) ctx.desk.crowd.reset();
      return start0.apply(this, arguments);
    };
  }
})();

;

/* ==== js/games/smart/listen.js ==== */
/* 소리 듣고 찾기 — 울음소리를 듣고 어떤 동물인지 골라요. 🔊 버튼으로 다시 듣기.
   1단계: 보기 3개(사는 곳이 모두 다른 동물) / 2단계: 3개(같은 곳 1마리 섞임) / 3단계: 4개(같은 곳에 사는 동물 2마리 섞임, 모자라면 다른 곳에서 채움)
   3단계는 판 둘 중 하나가 '숨은 친구': 보기가 까만 그림자(이름 없음)라 모습 대신 소리만 믿고 고르기 → 맞히면 색이 돌아옴
   좁은 세로 화면(폰) 보기 3개는 2+1 (셋째는 가운데) — 한 줄 세로 나열보다 그림이 큼
   점토 장면(2026-12-25): 숲속 덤불 뒤에 누가 숨어 소리를 냄(덤불이 소리에 맞춰 흔들, 눈만 깜빡) → 맞히면 그 친구가 덤불에서 쏙.
   덤불을 누르면 다시 듣기. 한 문제의 그림은 모두 한 화풍 — 정답이 점토면 보기도 점토에서만, 그림자 판은 늘 SVG(또렷한 그림자)
   동물 목록·울음소리·점토 그림은 animals.js 의 KP.smartAnimals 사용 */
"use strict";
KP.game({
  id: "listen",
  icon: "👂",
  name: "소리 듣고 찾기",
  cat: "smart",
  levels: 3,
  score: "⭐",
  art: "clay",
  setup(ctx) {
    const U = KP.u;
    KP.css("listen", `
      .stage.lsWood{background:linear-gradient(rgba(10,60,40,.06),rgba(255,252,226,.14)),url(assets/zoo-bg/bg-A-zoo.jpg) 50% 100%/122% auto}
      @media (max-aspect-ratio:1/1){.stage.lsWood{background-size:cover,auto 150%}}
      .lsTop{position:relative;flex:0 0 auto;display:flex;justify-content:center;align-items:flex-end;height:var(--bh);margin-top:calc(var(--bh)*.27)}
      .lsWood{--bh:clamp(92px,26vh,240px)}
      .lsSpk{position:relative;width:calc(var(--bh)*1.62);height:100%;padding:0;background:none;touch-action:manipulation}
      .lsSpk::before{content:"";position:absolute;left:2%;right:-6%;bottom:-5%;height:22%;background:radial-gradient(closest-side,rgba(10,40,14,.6),rgba(10,40,14,.3) 60%,rgba(10,40,14,0))}
      .lsBush{position:absolute;inset:0;transform-origin:50% 100%;transition:transform .08s}
      .lsSpk:active .lsBush{transform:scale(1.05,.92)}
      .lsBush img{position:absolute;bottom:0;height:62%;width:auto}
      .lsBush img:nth-child(1){left:50%;margin-left:-29%;height:80%}
      .lsBush img:nth-child(2){right:50%;margin-right:-29%;height:80%}
      .lsBush img:nth-child(3){left:-1%;height:52%}
      .lsBush img:nth-child(4){right:-1%;height:52%}
      .lsSpk.on .lsBush{animation:lsRus .26s ease-in-out 4}
      @keyframes lsRus{25%{transform:rotate(-2.5deg) scale(1.03,.96)}75%{transform:rotate(2.5deg) scale(.98,1.04)}}
      /* 덤불 속 눈 — 누군지는 안 보임 */
      .lsEye{position:absolute;left:50%;top:31%;width:26%;height:19%;margin-left:-13%;border-radius:50%;background:radial-gradient(closest-side,#0e2a12 70%,rgba(14,42,18,0))}
      .lsEye i{position:absolute;top:30%;width:22%;height:44%;border-radius:50%;background:radial-gradient(circle at 36% 30%,#fff 0 20%,#2a1a10 24% 52%,#fff 56%);animation:lsBl 3.6s infinite}
      .lsEye i:first-child{left:23%}.lsEye i:last-child{right:23%}
      @keyframes lsBl{0%,91%,100%{transform:none}95%{transform:scaleY(.08)}}
      .lsSpk.out .lsEye{display:none}
      .lsPop{position:absolute;left:50%;bottom:6%;width:64%;height:150%;margin-left:-32%;overflow:hidden;pointer-events:none}
      .lsPop .e{position:absolute;left:50%;bottom:0;width:calc(var(--bh)*.8);height:calc(var(--bh)*.8);margin-left:calc(var(--bh)*-.4)}
      .lsBtn{position:absolute;right:3%;bottom:5%;z-index:2;display:flex;flex-direction:column;align-items:center}
      .lsBtn b{display:flex;align-items:center;justify-content:center;width:calc(var(--bh)*.32);height:calc(var(--bh)*.32);font-size:calc(var(--bh)*.21);border-radius:50%;background:radial-gradient(circle at 34% 28%,#fff0ae,#ffcb3c 60%,#f3b11f);box-shadow:inset 2px 3px 3px rgba(255,255,255,.7),0 4px 0 #bd8300,4px 9px 8px rgba(10,40,14,.4)}
      .lsBtn small{margin-top:7px;font-size:clamp(15px,2vw,19px);line-height:1.35;color:#5b3413;white-space:nowrap;padding:0 .6em;border-radius:999px;background:#fff6dd;box-shadow:0 2px 0 #c98f4e}
      .lsRing{position:absolute;left:50%;top:40%;width:46%;padding-top:46%;margin:-23% 0 0 -23%;border-radius:50%;border:6px solid #fff3a8;opacity:0;pointer-events:none}
      .lsSpk.on .lsRing{animation:lsRing 1s ease-out 2}
      .lsSpk.on .lsRing.b{animation-delay:.35s}
      .lsSpk.on b .e{animation:wig .3s 4}
      @keyframes lsRing{from{transform:scale(.7);opacity:.95}to{transform:scale(1.9);opacity:0}}
      .lsGrid{--sz:var(--szl);flex:1;min-height:0;display:grid;grid-template-columns:repeat(var(--cl),auto);justify-content:center;align-content:center;gap:clamp(12px,2.4vw,28px);padding:10px 12px 14px}
      @media (max-aspect-ratio:1/1){.lsWood{--bh:clamp(120px,21vh,240px)}.lsGrid{--sz:var(--szp);grid-template-columns:repeat(var(--cp),auto)}
        .lsGrid.three>.lsCh:nth-child(3){grid-column:1/-1;justify-self:center}}
      .lsGrid.hide .lsCh .e{filter:brightness(0) opacity(.78);transition:filter .5s}
      .lsGrid.hide .lsCh span{visibility:hidden}
      .lsGrid.hide .lsCh.lsYay .e{filter:none}
      .lsGrid.hide .lsCh.lsYay span{visibility:visible}
      /* 도톰한 흰 점토 카드 */
      .lsWood .lsCh{position:relative;flex-direction:column;gap:2px;border-radius:30px;padding:clamp(8px,1.4vh,14px) clamp(12px,1.6vw,22px) clamp(16px,3vh,26px);background:url(assets/play-clay/table/card.webp) 0 0/100% 100% no-repeat;box-shadow:none;transition:transform .08s}
      .lsWood .lsCh::before{content:"";position:absolute;z-index:-1;left:4%;right:-7%;bottom:-7%;height:24%;background:radial-gradient(closest-side,rgba(10,40,14,.6),rgba(10,40,14,.3) 60%,rgba(10,40,14,0))}
      .lsWood .lsCh.right{background-image:url(assets/play-clay/table/card-ok.webp)}
      .lsWood .lsCh:active{transform:translateY(3px) scale(.95,.92)}
      .lsCh .e{font-size:var(--sz)}
      .lsCh span{font-size:clamp(18px,2.4vw,24px);line-height:1.2}
      /* 들어오기: 그림이 카드 위로 통 / 닿는 순간 꾹 눌렸다 튐 / 틀리면 덤불이 도리도리 */
      .lsCh .e{animation:lsIn .5s backwards cubic-bezier(.3,.7,.4,1);animation-delay:calc(var(--i)*90ms + 80ms)}
      @keyframes lsIn{0%{transform:translateY(-55%) scale(.3);opacity:0}55%{transform:translateY(0) scale(1.16,.84);opacity:1}76%{transform:translateY(-10%) scale(.95,1.06)}}
      .lsCh.lsPk .e{animation:lsSq .34s}
      @keyframes lsSq{0%{transform:scale(1.2,.74)}45%{transform:translateY(-9%) scale(.92,1.1)}75%{transform:scale(1.05,.95)}}
      .lsSpk.lsNo .lsBush{animation:lsNo .52s}
      @keyframes lsNo{20%{transform:rotate(-5deg)}45%{transform:rotate(5deg)}70%{transform:rotate(-3deg)}90%{transform:rotate(2deg)}}
      .lsSpk.lsNo .lsEye i{animation:none;transform:scaleY(.3)}
      .lsEye{animation:lsLook 5.2s 1.2s infinite}
      @keyframes lsLook{0%,58%,100%{transform:none}64%,72%{transform:translateX(-13%)}80%,88%{transform:translateX(13%)}}
      .lsCh.lsYay .e{animation:jumpA .5s 3}
      .lsCh .lsBub{position:absolute;top:-16px;left:50%;transform:translateX(-50%);background:var(--coral);color:#fff;font-size:clamp(18px,2.4vw,24px);padding:4px 12px;border-radius:999px;white-space:nowrap;box-shadow:inset 2px 2px 2px rgba(255,255,255,.4),0 3px 0 rgba(120,30,20,.55);animation:popIn .3s}
    `);
    ctx.top = U.el("div", "lsTop");
    ctx.spk = U.btn('<i class="lsRing"></i><i class="lsRing b"></i><span class="lsPop"></span><span class="lsBush">' + ["fg-l", "fg-r", "fg-l", "fg-r"].map((f) => '<img src="assets/blocks/' + f + '.webp" alt="" draggable="false">').join("") + '<span class="lsEye"><i></i><i></i></span></span><span class="lsBtn"><b>' + KP.ui("speaker", "🔊") + "</b><small>다시 듣기</small></span>", "lsSpk");
    ctx.top.appendChild(ctx.spk);
    ctx.grid = U.el("div", "lsGrid");
    ctx.body.classList.add("lsWood");
    ctx.body.append(ctx.top, ctx.grid);
    ctx.tap(ctx.spk, () => this.play(ctx));
    // 보기에 손이 닿는 순간: 그림이 꾹 눌렸다 튀고 통 소리 (고르기·정답과 무관한 꾸밈)
    ctx.grid.addEventListener("pointerdown", (e) => {
      const b = e.target.closest && e.target.closest(".lsCh");
      if (!b || KP.celebrating) return;
      KP.audio.unlock();
      U.replay(b, "lsPk");
      KP.audio.note(KP.audio.SCALE[2 + (+b.style.getPropertyValue("--i") || 0) * 2], { inst: "marimba", dur: 0.14, vol: 0.12 });
    });
    ctx.round = 0;
  },
  start(ctx) {
    ctx.round = 0;
    this.next(ctx);
  },
  /** 정답 친구가 덤불 뒤에서 쏙! */
  pop(ctx, html) {
    const box = ctx.spk.querySelector(".lsPop");
    box.innerHTML = html;
    ctx.spk.classList.remove("on");
    ctx.spk.classList.add("out");
    KP.u.replay(ctx.spk.querySelector(".lsBush"), "bump");
    const im = box.querySelector(".e");
    if (!im) return;
    const y = "translateY(-52%)";
    if (!im.animate) return void (im.style.transform = y);
    im.animate([{ transform: "translateY(20%) scale(.9)" }, { transform: "translateY(-62%) scale(.92,1.1)", offset: 0.22 }, { transform: y + " scale(1.06,.95)", offset: 0.34 }, { transform: y, offset: 0.44 }, { transform: y + " rotate(-9deg)", offset: 0.58 }, { transform: y + " rotate(9deg)", offset: 0.74 }, { transform: y + " rotate(-6deg)", offset: 0.88 }, { transform: y }], { duration: 1100, fill: "forwards", easing: "ease-out" });
  },
  play(ctx) {
    const U = KP.u;
    const a = ctx.target;
    if (!a || ctx.spk.classList.contains("out")) return; // 맞힌 뒤(친구가 나와 있을 때)는 다시 듣기 쉼
    ctx.spk.classList.remove("on");
    void ctx.spk.offsetWidth;
    ctx.spk.classList.add("on");
    KP.smartAnimals.cry(a[4]);
    ctx.after(850, () => KP.voice.say(a[3] + " " + a[3]));
  },
  next(ctx) {
    const U = KP.u;
    const lv = ctx.level;
    const self = this;
    const Z = KP.smartAnimals;
    let pool = Z.LIST.filter((a) => a[5]);
    let target = U.pick(pool.filter((a) => a !== ctx.target));
    // 3단계 판 둘 중 하나: 숨은 친구(그림자 보기)
    if (lv === 3) ctx.l3 = (ctx.l3 || 0) + 1;
    const hide = lv === 3 && ctx.l3 % 2 === 0;
    // 정답이 점토 그림이면 보기도 점토 그림이 있는 친구에서만 (그림자 판은 늘 SVG 라 모두에서)
    if (!hide && Z.hasClay(target[0])) pool = pool.filter((a) => Z.hasClay(a[0]));
    let others;
    const pickFrom = (list, k, avoid) => U.sample(list.filter((a) => a !== target && !avoid.includes(a)), k);
    if (lv === 1) {
      // 사는 곳이 모두 다른 3마리(정답 + 2) — 쉬운 보기 3개라 1단계도 열쇠 별을 받을 수 있음
      const habs = U.sample([...new Set(pool.map((a) => a[2]))].filter((h) => h !== target[2]), 2);
      others = habs.map((h) => U.pick(pool.filter((a) => a[2] === h)));
    } else if (lv === 2) {
      // 같은 곳 1마리 + 다른 곳 1마리 → 1단계보다 조금 헷갈림
      const same = pickFrom(pool.filter((a) => a[2] === target[2]), 1, []);
      others = same.concat(pickFrom(pool.filter((a) => a[2] !== target[2]), 2 - same.length, same));
    } else {
      // 같은 곳 2마리 + 1마리. 같은 곳 친구가 모자라면(바다 등) 다른 곳에서 채워 늘 보기 4개
      const same = pickFrom(pool.filter((a) => a[2] === target[2]), 2, []);
      others = same.concat(pickFrom(pool, 3 - same.length, same));
    }
    ctx.target = target;
    const list = U.shuffle([target, ...others]);
    ctx.grid.style.setProperty("--cl", list.length);
    ctx.grid.style.setProperty("--cp", 2);
    ctx.grid.classList.toggle("three", list.length === 3);
    const cls = hide ? "flat" : Z.cls(list.map((a) => a[0]));
    ctx.spk.classList.remove("out", "on", "lsNo");
    U.replay(ctx.spk.querySelector(".lsBush"), "bump"); // 새 친구가 숨는 순간 덤불이 들썩
    list.forEach((_, i) => ctx.after(i * 90 + 300, () => KP.audio.note(KP.audio.SCALE[i * 2], { inst: "marimba", dur: 0.1, vol: 0.08 })));
    ctx.spk.querySelector(".lsPop").innerHTML = "";
    ctx.grid.classList.toggle("hide", hide);
    ctx.grid.style.setProperty("--szl", ["", "", "clamp(76px,min(16vw,24vh),180px)", "clamp(76px,min(15vw,24vh),180px)", "clamp(70px,min(13vw,22vh),165px)"][list.length]);
    ctx.grid.style.setProperty("--szp", ["", "", "clamp(80px,min(34vw,17vh),190px)", "clamp(80px,min(31vw,15vh),190px)", "clamp(70px,min(29vw,14vh),180px)"][list.length]);
    const ask = "누구 소리일까요? 잘 들어 봐요!";
    const nat = (...l) => (KP.voice._natUrls && l.find((t) => KP.voice._natUrls(t))) || l[0]; // 같은 뜻 중 자연 음성(이미 있는 조각)이 있는 문장
    ctx.say("👂 " + ask, false);
    const short = ctx.round > 0; // 둘째 판부터는 짧게 묻고 바로 소리 (말이 길어 소리가 늦게 났음)
    let played = false;
    const go = () => {
      if (played || ctx.target !== target) return;
      played = true;
      self.play(ctx);
    };
    KP.voice.say(short ? "누구 소리일까요?" : ask, { onend: () => ctx.after(150, go) });
    ctx.after(short ? 1700 : 2600, go);

    const btns = ctx.choices(ctx.grid, list, {
      cls: "lsCh",
      render: (a) => Z.pic(a[0], cls) + "<span>" + a[1] + "</span>",
      right: (a) => a === target,
      wrongMsg: (a) =>
        nat(
          "이건 " + U.josa(a[1], "이에요/예요") + ". " + U.josa(a[1], "은/는") + " " + a[3] + " 다시 들어 봐요!",
          "이건 " + a[1] + "! " + U.josa(a[1], "은/는") + " " + a[3] + " 다시 들어 봐요!",
          "이건 " + a[1] + "! " + a[3] + " 다시 들어 봐요!"
        ),
      onRight: async (a, b) => {
        b.classList.add("lsYay");
        b.appendChild(U.el("span", "lsBub", a[3].split("!")[0] + "!"));
        KP.smartAnimals.cry(a[4]);
        this.pop(ctx, Z.pic(a[0], cls));
        let talk = null; // 긴 울음 말("고래! 푸우! 물을 뿜어요!")이 다음 문제 말에 잘리지 않게
        ctx.after(500, () => (talk = KP.voice.say(a[1] + "! " + a[3])));
        ctx.score.add();
        ctx.round++;
        await ctx.wait(1700);
        await Promise.race([talk, ctx.wait(2500)]);
        const big = ctx.round % 5 === 0;
        for (let i = 0; big && i < 20 && KP.voice.busy(); i++) await ctx.wait(80); // 큰 축하(칭찬 말이 나옴)만: 끝 소식이 온 뒤에도 소리가 남으면 더 기다림(최대 1.6초) — 축하 말이 "뱀! 쉬이익!" 끝을 잘랐음. 보통 판은 조용한 축하라 기다리지 않음
        const ok = await ctx.win({ big, msg: big ? "{부름} 소리 박사!" : a[1] + "!", quiet: !big });
        if (ok) self.next(ctx);
      },
    });
    // 틀리면 설명 뒤에 정답 소리를 다시 들려주기
    let again = 0;
    btns.forEach((b) => {
      if (!b.dataset.right)
        b.addEventListener("click", (e) => {
          if (KP._ghostTap(e, b)) return; // 축하 화면을 누르던 손가락을 뗀 것 — 새 보기가 저절로 '아니야' 하지 않게 (코어 보기와 같은 검사)
          if (again) ctx.cancel(again);
          // 덤불 속 친구가 '아니야' 도리도리
          ctx.spk.classList.remove("on");
          U.replay(ctx.spk, "lsNo");
          ctx.cancel(ctx.lsNoT);
          ctx.lsNoT = ctx.after(800, () => ctx.spk.classList.remove("lsNo"));
          // 3.2초 뒤, 그리고 방금 한 설명("이건 참새예요… 다시 들어 봐요!")이 끝난 뒤에 — 시간만 기다리면 설명 끝이 소리에 잘렸음
          const said = KP.voice.last,
            n = (ctx.lsAgain = (ctx.lsAgain || 0) + 1);
          again = ctx.after(3200, () => Promise.race([said, ctx.wait(2500)]).then(() => ctx._active && n === ctx.lsAgain && ctx.target === target && self.play(ctx)));
        });
    });
    ctx.hint(() => btns.find((b) => b.dataset.right), "소리를 듣고 동물을 눌러 봐요!");
  },
});

;

/* ==== js/games/smart/memory.js ==== */
/* 짝 맞추기 — 카드를 두 장씩 뒤집어 같은 그림 짝을 찾아요. 짝이 맞으면 반짝이며 이름을 말해요.
   1단계: 2쌍(처음에 모두 보여 줌) / 2단계: 3쌍(잠깐 보여 줌) / 3단계: 4쌍 → 6쌍 번갈아 (6쌍 판은 처음 0.9초 '번쩍' 보여 줌)
   찾은 짝은 아래 '모음 줄'에 하나씩 모임(진행이 보이게).
   열쇠 별: 틀린 짝은 소리 없이(부드러운 '통' 소리만) 세고, 쌍 수+1 번을 넘게 틀리면 그 판은 별 없음(마구 누르기 방지)
   점토 장면(2026-12-25): 캠핑장 풀밭의 체크 돗자리 위 도톰한 점토 카드(옆면까지 있어 뒤집을 때 두께가 보임).
   짝이 맞으면 두 그림이 카드에서 튀어나와 가운데서 콩 부딪치고 나무 쟁반으로 쏙. 한 판의 그림은 모두 한 화풍(KP.clayCls) */
"use strict";
KP.game({
  id: "memory",
  icon: "🃏",
  name: "짝 맞추기",
  cat: "smart",
  levels: 3,
  score: "⭐",
  art: "clay",
  setup(ctx) {
    const U = KP.u;
    KP.css("memory", `
      .stage.mmCamp{background:url(assets/zoo-bg/bg-E-camp.jpg) 50% 0/cover}
      .mmGrid{--clay:url(assets/play-clay/table/clay-tile.webp);position:relative;flex:1;min-height:0;display:grid;justify-content:center;align-content:center;gap:var(--gap);padding:10px 12px 14px}
      /* 돗자리: 도톰한 체크 천 */
      .mmGrid::before{content:"";position:absolute;left:50%;top:calc(50% - 2px);width:calc(var(--gw) + 36px);height:calc(var(--gh) + 34px);transform:translate(-50%,-50%);border-radius:34px;
        background:var(--clay),repeating-linear-gradient(0deg,rgba(244,128,108,.3) 0 34px,rgba(244,128,108,0) 34px 68px),repeating-linear-gradient(90deg,rgba(244,128,108,.3) 0 34px,rgba(244,128,108,0) 34px 68px),#fff0d8;
        box-shadow:inset 3px 4px 4px rgba(255,255,255,.8),inset -4px -5px 7px rgba(150,70,40,.25),0 7px 0 #d9a27c,6px 15px 12px rgba(28,56,10,.35)}
      .mmCard{position:relative;width:var(--cw);height:calc(var(--cw) * 1.22);perspective:900px;padding:0;border-radius:24px;--d:calc(var(--cw) * .07);--r:calc(var(--cw) * .13);animation:itemIn .35s backwards cubic-bezier(.2,1.4,.4,1);animation-delay:calc(var(--i)*50ms)}
      .mmSh{position:absolute;inset:5% -4% -9% 3%;border-radius:30px;background:radial-gradient(closest-side,rgba(96,40,16,.6) 60%,rgba(96,40,16,0))}
      .mmL,.mmIn{position:absolute;inset:0;display:block;transform-style:preserve-3d}
      .mmIn{transition:transform .46s cubic-bezier(.3,1.3,.5,1)}
      .mmCard.lift .mmL{animation:mmLift .46s ease-out}
      @keyframes mmLift{35%{transform:translateY(-9%) scale(1.09)}78%{transform:scale(1.03,.95)}}
      .mmCard:active .mmL{transform:scale(1.03,.95)}
      /* 안 뒤집은 카드의 곰이 가끔 갸웃(눌러 보라고), 틀린 짝은 둘이 '아니야' 도리도리 */
      .mmCard:not(.open):not(.done) .mmBack .e{animation:mmPeek 4.2s calc(var(--i) * -.9s) infinite}
      @keyframes mmPeek{0%,86%,100%{transform:none}90%{transform:rotate(-13deg) scale(1.12)}95%{transform:rotate(11deg) scale(1.12)}}
      .mmCard.mmNo .mmFront .e{animation:wig .34s .3s 2}
      .mmCard.mmWig .mmFront .e{animation:wig .4s}
      .mmCard.open .mmIn,.mmCard.done .mmIn{transform:rotateY(180deg)}
      .mmFace{position:absolute;inset:0;border-radius:var(--r);display:flex;align-items:center;justify-content:center;-webkit-backface-visibility:hidden;backface-visibility:hidden}
      /* 옆면: 뒤집는 동안 보이는 카드 두께 */
      .mmEdge{position:absolute;top:calc(var(--r) * .8);bottom:calc(var(--r) * .8);width:var(--d);left:calc(var(--d) * -.5);transform:rotateY(-90deg);background:linear-gradient(180deg,#f7d9a6,#dba765)}
      .mmEdge.r{left:auto;right:calc(var(--d) * -.5);transform:rotateY(90deg)}
      .mmBack{transform:translateZ(calc(var(--d) * .5));font-size:calc(var(--cw) * .46);
        background:var(--clay),radial-gradient(circle at 50% 50%,#fff2d4 0 31%,rgba(255,242,212,0) 32%),radial-gradient(circle at 42% 38%,#ffe08a 0 22%,#f5b945 34%,rgba(60,30,120,.35) 38%,rgba(60,30,120,0) 50%) 0 0/calc(var(--cw) * .25) calc(var(--cw) * .244),linear-gradient(145deg,#a78bf0,#7a58d6);
        box-shadow:inset 0 0 0 calc(var(--cw) * .045) #b9a2f7,inset 5px 6px 6px rgba(255,255,255,.45),inset -5px -7px 8px rgba(50,20,120,.35),0 calc(var(--d) * .7) 0 #5a3cae}
      .mmBack .e{display:block;width:1em;height:1em}
      .mmFront{transform:rotateY(180deg) translateZ(calc(var(--d) * .5));font-size:calc(var(--cw) * .76);
        background:var(--clay),radial-gradient(90% 80% at 35% 22%,#fffefa,#fff6e4 70%,#fbe6c4);
        box-shadow:inset 0 0 0 calc(var(--cw) * .045) #ffd98e,inset 5px 6px 6px rgba(255,255,255,.8),inset -5px -7px 8px rgba(160,96,30,.28),0 calc(var(--d) * .7) 0 #d39a55}
      .mmFront .e{display:block;width:1em;height:1em}
      .mmCard.done .mmFront{background:var(--clay),radial-gradient(90% 80% at 35% 22%,#fbfff6,#e6fad9 70%,#c6ecb8);
        box-shadow:inset 0 0 0 calc(var(--cw) * .045) #8fd68c,inset 5px 6px 6px rgba(255,255,255,.8),inset -5px -7px 8px rgba(40,110,40,.25),0 calc(var(--d) * .7) 0 #5da862}
      .mmCard.done::after{content:"";position:absolute;inset:-9px;border-radius:32px;border:9px solid #ffd24d;opacity:0;animation:mmShine 1s;pointer-events:none}
      @keyframes mmShine{40%{opacity:.95;transform:scale(1.02)}100%{opacity:0;transform:scale(1.08)}}
      .mmCard.done{animation:mmHop .5s}
      @keyframes mmHop{40%{transform:translateY(-14px) scale(1.06)}}
      .mmStar{position:absolute;font-size:calc(var(--cw) * .26);pointer-events:none;animation:mmStar .9s forwards;z-index:3}
      .mmStar .e{display:block;width:1em;height:1em}
      @keyframes mmStar{from{transform:translate(0,0) scale(.3);opacity:1}to{transform:translate(var(--dx),var(--dy)) scale(1);opacity:0}}
      .mmFly{position:absolute;left:0;top:0;z-index:6;pointer-events:none;transform-origin:50% 50%}
      .mmFly .e{display:block;width:100%;height:100%}
      /* 모음 쟁반: 나무 쟁반에 오목한 자리 */
      .mmGot{--g:min(clamp(32px,6.4vh,54px),calc((100vw - 118px) / 6));position:relative;flex:0 0 auto;align-self:center;display:flex;justify-content:center;align-items:center;gap:8px;margin:0 0 clamp(8px,1.6vh,14px);padding:6px 14px;border-radius:999px;
        background:linear-gradient(180deg,rgba(255,232,186,.85),rgba(246,178,98,.55) 20%,rgba(214,134,64,.5) 80%,rgba(120,58,18,.55)),url(assets/pizza/board.webp) 50% 42%/170%;
        box-shadow:inset 3px 3px 3px rgba(255,240,210,.6),0 6px 0 #8a4f20,5px 13px 10px rgba(28,56,10,.35)}
      .mmGot i{display:block;width:var(--g);height:var(--g);border-radius:50%;background:radial-gradient(circle at 62% 70%,#e9b87a,#b87639);box-shadow:inset 3px 5px 6px rgba(84,38,6,.55),inset -2px -2px 3px rgba(255,232,190,.5)}
      .mmGot i .e{display:block;width:100%;height:100%;transform:scale(.94)}
      .mmGot i.on{animation:popBig .45s cubic-bezier(.2,1.6,.4,1)}
      .mmGot.party i .e{animation:mmDance .36s ease-in-out calc(var(--i) * -.09s) infinite alternate}
      @keyframes mmDance{from{transform:translateY(6%) rotate(-12deg) scale(1.02,.9)}to{transform:translateY(-22%) rotate(12deg) scale(1.05)}}
    `);
    ctx.grid = U.el("div", "mmGrid");
    ctx.got = U.el("div", "mmGot");
    ctx.body.classList.add("mmCamp");
    ctx.body.append(ctx.grid, ctx.got);
    // 쟁반에 모인 그림도 누르면 폴짝 (꾸밈)
    ctx.got.addEventListener("pointerdown", (e) => {
      const g = e.target.closest && e.target.closest("i.on");
      if (!g || KP.celebrating) return;
      U.replay(g, "on");
      KP.audio.sfx("pop");
    });
    ctx.POOL = [
      ["🐶", "강아지"], ["🐱", "고양이"], ["🐰", "토끼"], ["🦁", "사자"], ["🐼", "판다"], ["🐸", "개구리"], ["🚗", "자동차"], ["🍓", "딸기"],
      ["⭐", "별"], ["🌈", "무지개"], ["🎈", "풍선"], ["🐥", "병아리"], ["🦒", "기린"], ["🐘", "코끼리"], ["🍌", "바나나"], ["🚀", "로켓"],
    ];
    // 점토 그림이 있는 것만 (없는 그림은 assets/clay 에 들어오면 저절로 나옴). 점토를 못 쓰는 기기는 모두 예전 그림
    const cl = ctx.POOL.filter((t) => KP.clayAll(t[0]));
    if (cl.length >= 12) ctx.POOL = cl;
    ctx.round = 0;
    // 화면 돌리면 카드 크기 다시 맞추기
    addEventListener("resize", () => {
      if (!ctx._active || !ctx.nCards) return;
      this.apply(ctx, this.fit(ctx, ctx.nCards));
    });
  },
  apply(ctx, f) {
    ctx.grid.style.gridTemplateColumns = "repeat(" + f.cols + ", auto)";
    ctx.grid.style.setProperty("--cw", Math.floor(f.cw) + "px");
    const gap = Math.floor(f.gap || 12), rows = Math.ceil(ctx.nCards / f.cols);
    ctx.grid.style.setProperty("--gap", gap + "px");
    ctx.grid.style.setProperty("--gw", f.cols * Math.floor(f.cw) + gap * (f.cols - 1) + "px");
    ctx.grid.style.setProperty("--gh", rows * Math.floor(f.cw) * 1.22 + gap * (rows - 1) + "px");
  },
  start(ctx) {
    ctx.round = 0;
    this.next(ctx);
  },
  /** 카드가 가장 크게 들어가는 칸 수 찾기 */
  fit(ctx, n) {
    const W = ctx.grid.clientWidth - (ctx.grid.clientWidth > 700 ? 80 : 46),
      H = ctx.grid.clientHeight - 58;
    let best = { cols: 2, cw: 60 };
    for (let cols = 2; cols <= n; cols++) {
      const rows = Math.ceil(n / cols);
      if (cols * rows - n >= cols) continue;
      const gap = Math.max(12, Math.min(24, W * 0.022));
      const cw = Math.min((W - gap * (cols - 1)) / cols, (H - gap * (rows - 1)) / rows / 1.22, 240);
      if (cw > best.cw * 1.04) best = { cols, cw, gap };
    }
    return best;
  },
  next(ctx) {
    const U = KP.u;
    const lv = ctx.level;
    const self = this;
    const pairs = lv === 1 ? 2 : lv === 2 ? 3 : ctx.round % 2 ? 6 : 4;
    const peek = lv === 1 ? 2600 : lv === 2 ? 1400 : pairs === 6 ? 900 : 0; // 3단계 6쌍(12장)은 처음 잠깐 '번쩍' — 미리보기 없이는 운에 가까움
    const pick = U.sample(ctx.POOL, pairs);
    const deck = U.shuffle([...pick, ...pick]);
    const cls = KP.clayCls(pick.map((x) => x[0]).concat("🐻", "⭐")); // 뒷면·별까지 한 화풍
    ctx.grid.innerHTML = "";
    ctx.got.classList.remove("party");
    // 모음 줄: 쌍 수만큼 빈 동그라미 → 짝을 찾으면 그 그림이 폴짝 들어감
    ctx.got.innerHTML = "";
    const gotEls = pick.map((x, i) => {
      const g = ctx.got.appendChild(U.el("i"));
      g.style.setProperty("--i", i);
      return g;
    });
    ctx.nCards = deck.length;
    this.apply(ctx, this.fit(ctx, deck.length));
    let first = null,
      lock = true,
      left = pairs;
    const cards = deck.map(([em, name], i) => {
      const c = U.el("button", "mmCard", '<i class="mmSh"></i><span class="mmL"><span class="mmIn"><i class="mmEdge"></i><i class="mmEdge r"></i><span class="mmFace mmBack">' + KP.E("🐻", cls) + '</span><span class="mmFace mmFront">' + KP.E(em, cls) + "</span></span></span>");
      c.style.setProperty("--i", i);
      c.dataset.k = em;
      ctx.fast(c, () => flip(c, em, name));
      ctx.grid.appendChild(c);
      return c;
    });
    // 카드가 차례로 놓이는 소리
    cards.forEach((_, i) => ctx.after(i * 50 + 120, () => KP.audio.note(KP.audio.SCALE[i % 8], { inst: "marimba", dur: 0.09, vol: 0.07 })));
    if (peek) {
      ctx.say("🃏 그림을 잘 봐요! 어디에 있는지 기억해요!");
      ctx.after(500, () => cards.forEach((c) => c.classList.add("open")));
      ctx.after(500 + peek, () => {
        cards.forEach((c) => c.classList.remove("open"));
        KP.audio.sfx("whoosh");
        lock = false;
        ctx.say("🃏 카드를 두 장 뒤집어서 같은 그림 짝을 찾아요!", true, { queue: true }); // 줄 세움: "그림을 잘 봐요!…" 를 자르지 않게 (카드는 바로 누를 수 있음)
        hint();
      });
    } else {
      lock = false;
      ctx.say("🃏 카드를 두 장 뒤집어서 같은 그림 짝을 찾아요!");
    }
    // 한 장 뒤집은 뒤의 힌트는 '짝 카드(정답)'를 가리킴 → 그 판은 열쇠 별 없음
    const hint = () =>
      first
        ? ctx.hint(() => cards.find((c) => c !== first && c.dataset.k === first.dataset.k), "같은 그림을 찾아요!", { answer: true })
        : ctx.hint(() => cards.find((c) => !c.classList.contains("done")), "카드를 눌러 뒤집어 봐요!");
    let wrong = 0; // 틀린 짝 수 — 소리 없이 세기만, 쌍 수+1 번을 넘으면 그 판은 별 없음(마구 누르기로 별 받기 방지)
    if (!peek) hint();

    const sparkle = (c) => {
      for (let i = 0; i < 5; i++) {
        const s = U.el("span", "mmStar", KP.E("⭐", cls));
        const a = (i / 5) * Math.PI * 2;
        s.style.cssText = "left:40%;top:40%;--dx:" + Math.cos(a) * 70 + "px;--dy:" + Math.sin(a) * 70 + "px";
        c.appendChild(s);
        ctx.after(1000, () => s.remove());
      }
    };
    /** 짝꿍 그림 둘이 카드에서 튀어나와 가운데서 콩 → 쟁반 자리로 쏙 */
    const kiss = (a, c, em, g) => {
      const B = ctx.body.getBoundingClientRect(), S = a.offsetWidth * 0.76;
      const mid = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2 - B.left - ctx.body.clientLeft, r.top + r.height / 2 - B.top - ctx.body.clientTop]; };
      const [p, q] = [mid(a), mid(c)].sort((x, y) => x[0] - y[0]), t = mid(g), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], k = g.offsetWidth / S;
      const at = (x, y, sx = 1, sy = sx, r = 0) => "translate(" + (x - S / 2).toFixed(1) + "px," + (y - S / 2).toFixed(1) + "px) rotate(" + r + "deg) scale(" + sx + "," + sy + ")";
      [[p, -1], [q, 1]].forEach(([o, d]) => {
        const f = U.el("span", "mmFly", KP.E(em, cls));
        f.style.width = f.style.height = S + "px";
        ctx.body.appendChild(f);
        f.animate(
          [
            { transform: at(...o, 1), easing: "ease-out" },
            { transform: at(...o, 1.22), offset: 0.12, easing: "cubic-bezier(.5,0,.9,.6)" },
            { transform: at(m[0] + d * S * 0.4, m[1], 1.1, 1.1, d * 10), offset: 0.42 },
            { transform: at(m[0] + d * S * 0.34, m[1], 0.8, 1.28), offset: 0.48, easing: "ease-out" },
            { transform: at(m[0] + d * S * 0.62, m[1] - S * 0.12, 1.1, 1, d * 14), offset: 0.62, easing: "ease-in" },
            { transform: at(...t, k) },
          ],
          { duration: 1000, fill: "forwards" }
        );
        ctx.after(1000, () => f.remove());
      });
      ctx.after(460, () => KP.audio.sfx("boing"));
      ctx.after(960, () => {
        g.innerHTML = KP.E(em, cls);
        g.classList.add("on");
        KP.audio.sfx("pop");
      });
    };
    function flip(c, em, name) {
      if (lock || c.classList.contains("open") || c.classList.contains("done")) {
        // 미리 보는 중·이미 연 카드·찾은 카드도 누르면 들썩(뒤집기·짝 판정과 무관한 꾸밈) — 눌렀는데 가만있지 않게
        if (KP.celebrating) return;
        U.replay(c, "lift");
        U.replay(c, "mmWig");
        KP.audio.note("G5", { inst: "marimba", dur: 0.12, vol: 0.12 });
        return;
      }
      c.classList.add("open");
      U.replay(c, "lift");
      KP.audio.sfx("tap2");
      if (!first) {
        first = c;
        KP.voice.say(name);
        hint();
        return;
      }
      const a = first;
      first = null;
      if (a.dataset.k === c.dataset.k) {
        lock = true;
        ctx.after(380, () => {
          [a, c].forEach((x) => {
            x.classList.remove("open");
            x.classList.add("done");
            x.dataset.done = "1";
            sparkle(x);
          });
          KP.audio.sfx("sparkle");
          KP.audio.sfx("good");
          KP.voice.say(name + " 짝꿍! 찾았다!");
          const g = gotEls[pairs - left];
          if (g) kiss(a, c, em, g);
          left--;
          lock = false;
          if (left === 0) finish();
          else hint();
        });
      } else {
        lock = true;
        KP.voice.say(name);
        [a, c].forEach((x) => (x.classList.remove("mmWig"), x.classList.add("mmNo")));
        wrong++; // 틀림 소리('bad') 없이 — 짝 맞추기는 틀리며 기억하는 놀이
        KP.audio.note("E4", { inst: "soft", dur: 0.25, vol: 0.14, when: 0.15 });
        ctx.after(1100, () => {
          a.classList.remove("open", "mmNo");
          c.classList.remove("open", "mmNo");
          lock = false;
          hint();
        });
      }
    }
    const finish = async () => {
      lock = true;
      ctx.score.add();
      ctx.round++;
      await ctx.wait(1100);
      ctx.got.classList.add("party");
      cards.forEach((c, i) => ctx.after(i * 60, () => U.replay(c, "jump")));
      await ctx.wait(400);
      for (let i = 0; i < 20 && KP.voice.busy(); i++) await ctx.wait(80); // 마지막 "○○ 짝꿍! 찾았다!" 를 다 말한 뒤에 축하 (최대 1.6초)
      const big = ctx.round % 5 === 0;
      // 예전 규칙과 같은 기준: 쌍 수를 넘은 틀림은 가벼운 실수, 그게 2번 이상이면 별 없음 → 틀린 짝 > 쌍 수+1
      if (wrong > pairs + 1) ctx.noStar();
      const ok = await ctx.win({ big, msg: big ? "{부름} 기억력 대장!" : "짝을 다 찾았어요!" });
      if (ok) self.next(ctx);
    };
  },
});

;

/* ==== js/games/smart/mix.js ==== */
/* =====================================================================
   🥣 색깔 섞기 — 점토 물감 작업실에 3D 인형 손님이 와서 색을 주문해요
   - 무대: 물감 실험실과 같은 점토 작업실 그림(KP.clayStage) + 아이가 칠한 3D 인형 손님(KP.dollActor)
   - 말풍선에 '견본 색 + 레시피 방울'(어떤 물감을 몇 번 짜는지) — 목표색은 진짜 물감 계산(KP.paint.mix)으로 만든 색
   - 튜브를 꾹 짜서 그릇(그림 속 팔레트 자리)에 넣고 주걱으로 저으면, 고르게 섞였을 때 인형이 색을 봄
     · 가까우면: 그 색이 인형에게 날아가 몸이 그 색으로 물듦 + 폴짝·하트 → 도감·내 물감에 저장
     · 멀면: "조금 더 노랗게?" 처럼 가장 가까워지는 물감을 알려 줌(KP.paint.advise, 색 주문 맞추기와 같은 계산)
     · 되돌릴 수 없으면 "비우고 다시" (그릇을 억지로 비우지 않음)
   - 단계: 1) 두 색 1:1 (빨·노·파 중 둘, 빨+하양 분홍·파+하양 하늘색 — 주문 5가지)  2) 양 조절·세 색 (2:1, 셋 다)  3) 하양으로 연하게·검정으로 진하게
   - 엉뚱한 물감이 들어간 채 도움말을 2번 들으면 '비우기' 단추가 반짝이며 먼저 권함(긴 판 줄이기)
   - 기기가 느려 그림으로 바꿀 때: 무대·인형만 다시 만들고 지금 주문·그릇 속 물감은 그대로(예전엔 판이 처음부터)
   - 열쇠 별: 도움말(색이 달라요)을 2번 이상 들으면 그 판은 별 없음 (가벼운 실수 1번까지 봐줌 — ui.js win 규칙)
   - 3D 가 안 되거나 느리면 인형 그림(create2D)으로
===================================================================== */
"use strict";
KP.game({
  id: "mix",
  icon: "🥣",
  name: "색깔 섞기",
  cat: "smart",
  levels: 3,
  score: "⭐",
  setup(ctx) {
    const U = KP.u,
      P = KP.paint;
    KP.css("mix", `
      .mxWrap{flex:1;min-height:0;display:flex;flex-direction:column;padding:0 12px 10px}
      .mxRoom{flex:1;min-height:0;position:relative;border-radius:28px;overflow:hidden;box-shadow:var(--shadow);background:#c98b4e}
      .mxRoom .psMeter{display:none}
      .mxRoom .psBowlBox{position:absolute;left:0;top:0;z-index:4}
      .mxRoom .psJars{position:absolute;z-index:5;background:rgba(255,251,242,.6);border-radius:22px;padding:6px 8px 8px}
      .mxRoom .psJars.col{display:grid;grid-template-columns:repeat(2,auto);gap:4px 6px}
      .mxRoom .psJars.row{flex-wrap:nowrap;gap:4px}
      .mxRoom .psJar{width:clamp(64px,10vmin,92px);height:clamp(90px,14vmin,128px)}
      .mxRoom .psJars.row.tight{gap:1px;padding:6px 3px 8px}
      .mxRoom .psJars.row.wrap{display:grid;grid-template-columns:repeat(3,auto);justify-content:center;gap:4px 8px}
      .mxRoom .psJars.row.wrap .psJar{height:76px}
      .mxBub{position:absolute;left:0;top:0;z-index:6;display:flex;align-items:center;gap:.35em;background:#fffaf2;border-radius:26px;padding:.3em .5em .3em .35em;box-shadow:0 5px 0 rgba(120,80,40,.16);font-size:max(20px,min(34px,calc(var(--dh,300px)*.13)));color:var(--ink);cursor:pointer;will-change:transform}
      .mxBub:after{content:"";position:absolute;left:var(--tx,18%);bottom:-.4em;width:.8em;height:.8em;background:#fffaf2;transform:rotate(45deg);border-radius:0 0 .18em 0}
      .mxBub.in{animation:popIn .4s .5s backwards}
      .mxSw{width:2.3em;height:2.3em;border-radius:46% 54% 50% 50%/52% 46% 54% 48%;background:var(--t);box-shadow:inset -.2em -.25em 0 rgba(0,0,0,.14),inset .2em .2em 0 rgba(255,255,255,.3),0 0 0 .14em #fff;flex:0 0 auto}
      .mxRec{display:flex;flex-direction:column;align-items:flex-start;gap:.12em}
      .mxRec b{font-weight:400;font-size:.9em;line-height:1.1;white-space:nowrap}
      .mxDrops{display:flex;align-items:center;gap:.12em;font-size:.8em;color:var(--ink2)}
      .mxDrops i{width:.8em;height:1em;border-radius:50% 50% 50% 50%/60% 60% 40% 40%;background:var(--c);box-shadow:inset -.12em -.14em 0 rgba(0,0,0,.14),0 0 0 .1em #fff}
      .mxDrops i.w{box-shadow:inset -.12em -.14em 0 rgba(0,0,0,.1),0 0 0 .1em #d9cfbf}
      .mxDrops .pl{margin:0 .08em}
      .mxB{position:absolute;z-index:6;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;width:clamp(64px,10vmin,88px);height:clamp(64px,10vmin,88px);border-radius:22px;background:rgba(255,251,242,.95);box-shadow:0 6px 0 rgba(110,70,30,.2);font-size:13px;color:var(--ink)}
      .mxB img{width:60%;height:50%;object-fit:contain}
      .mxB:active{transform:translateY(4px)}
      .mxFly{position:fixed;z-index:80;width:64px;height:64px;border-radius:50%;border:5px solid #fff;pointer-events:none;box-shadow:0 6px 14px rgba(0,0,0,.2);transition:transform .75s cubic-bezier(.5,-0.2,.5,1),opacity .75s}
      .mxB.mxBlink{animation:mxBlink 1s ease-in-out infinite;box-shadow:0 0 0 5px #ffc531,0 6px 0 rgba(110,70,30,.2)}
      @keyframes mxBlink{50%{transform:scale(1.12)}}
      .mxLoad{position:absolute;left:50%;top:40%;transform:translate(-50%,-50%);font-size:22px;background:rgba(255,251,242,.9);border-radius:999px;padding:8px 18px;z-index:9}
    `);
    ctx.wrap = U.el("div", "mxWrap");
    ctx.room = U.el("div", "mxRoom");
    ctx.wrap.appendChild(ctx.room);
    ctx.body.appendChild(ctx.wrap);
    // 점토 물감 작업실 (실험실과 같은 그림) — 지평선·화각은 탁자 윗면에 인형이 서도록, 자르기(focus·zoom)는 layout 이 정함
    ctx.BG = { file: P.STAGE.file, img: P.STAGE.img, vh: 0.3, near: 0.24, fov: 34, focus: [0.5, 0.6], focusP: [0.5, 0.6], sun: [-0.6, 1, 0.7], sunCol: "#fff3df" };
    ctx.TILT = 0.74;
    const studio = (ctx.studio = P.studio({
      ctx,
      capacity: 30,
      dab: 0.13, // 방울이 적으니 덩어리를 조금 크게, 가운데 가까이 (젓기 쉽게)
      spread: 0.11,
      tilt: ctx.TILT,
      onPour: () => {
        ctx.dirty = true;
        ctx.poured = true;
        if (ctx.order && !ctx.order.stirTold) ctx.hint(() => studio.bowl.cv, "숟가락으로 빙글빙글 저어요!");
      },
      onStir: () => {},
    }));
    studio.bowlEl.addEventListener("pointerdown", () => ctx.order && (ctx.order.stirTold = true));
    ctx.bDrain = U.btn('<img alt="" draggable="false" src="' + P.ART + 'cloth.png"><span>비우기</span>', "mxB");
    ctx.bub = U.el("div", "mxBub");
    ctx.tap(ctx.bDrain, () => this.drain(ctx));
    ctx.bub.addEventListener("click", () => {
      U.replay(ctx.bub, "pop");
      if (ctx.order) KP.voice.say(this.nat("이런 색 물감 주세요! " + U.josa(ctx.order.name, "이에요/예요") + ".", "이런 색 물감 주세요! " + ctx.order.name + "!"));
      if (ctx.actor) ctx.actor.react("headTop");
    });
    // 인형 친구를 콕 누르면 폴짝 + 소리 (꾸밈뿐 — 판정과 무관)
    ctx.room.addEventListener("pointerdown", (e) => {
      const act = ctx.actor,
        now = performance.now();
      if (!act || !act.hit || KP.celebrating || now - (ctx.pokeAt || 0) < 400 || ctx.busy || (e.target.closest && e.target.closest("button,.mxBub")) || studio.bowlEl.contains(e.target) || studio.jarsEl.contains(e.target)) return;
      if (act._jump || (act.a && act.a.state !== "idle")) return;
      const r = ctx.room.getBoundingClientRect();
      if (!act.hit(e.clientX - r.left, e.clientY - r.top)) return;
      ctx.pokeAt = now;
      act.hop();
      KP.audio.sfx("boing");
    });
    ctx.round = 0;
    ctx.token = 0;
  },

  /* ---------- 단계별 주문 (물감 양 [빨,노,파,하,검] — 튜브 한 번 = 한 방울) ---------- */
  ORDERS: {
    1: [[1, 1, 0, 0, 0], [0, 1, 1, 0, 0], [1, 0, 1, 0, 0], [1, 0, 0, 1, 0], [0, 0, 1, 1, 0]],
    2: [[2, 1, 0, 0, 0], [1, 2, 0, 0, 0], [0, 2, 1, 0, 0], [1, 1, 1, 0, 0]],
    3: [[1, 0, 0, 2, 0], [0, 0, 1, 2, 0], [1, 0, 1, 2, 0], [1, 1, 0, 3, 0], [0, 0, 0, 2, 1], [0, 0, 2, 0, 1], [0, 1, 1, 0, 1]],
  },
  JARS: { 1: [0, 1, 2, 3], 2: [0, 1, 2], 3: [0, 1, 2, 3, 4] },
  /* 허용 거리 (Lab): 각 물감 양을 ±s 바꿨을 때의 평균 색 차이 → 단계별 범위로 자름 (colororder 와 같은 방식, 더 너그럽게) */
  TOL: { 1: [0.35, 12, 22], 2: [0.3, 10, 18], 3: [0.25, 9, 16] },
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
  MORE: ["빨갛게", "노랗게", "파랗게", "밝게", "어둡게"],

  /* ---------- 무대 · 인형 (병원 놀이와 같은 틀) ---------- */
  async makeStage(ctx) {
    const CS = KP.clayStage;
    this.dropStage(ctx);
    const tok = (ctx._stTok = (ctx._stTok || 0) + 1); // 기다리는 사이 다시 불렸으면 옛 호출은 무대를 만들지 않음
    const slow = KP.store.get("mix:flat", null);
    let flat = !CS.supported() || (slow && Date.now() - (slow.t || 0) < 7 * 864e5);
    if (!flat) {
      try {
        await CS.load();
      } catch (e) {
        flat = true;
      }
    }
    if (!ctx._active || tok !== ctx._stTok) return null;
    const opt = {
      flat,
      qKey: "play3d:q",
      onLost: () => {
        if (!ctx._active || ctx.st !== st) return;
        this.swap(ctx);
      },
      onSlow: () => {
        if (!ctx._active || ctx.st !== st) return;
        KP.store.set("mix:flat", { t: Date.now() });
        KP.toast("기기가 바빠서 그림으로 바꿨어요");
        this.swap(ctx);
      },
    };
    let st;
    try {
      st = CS.create(ctx.room, ctx.BG, opt);
    } catch (e) {
      opt.flat = true;
      st = CS.create(ctx.room, ctx.BG, opt);
    }
    ctx.st = st;
    st.ui.append(ctx.studio.bowlEl, ctx.studio.jarsEl, ctx.bDrain, ctx.bub);
    let busyLayout = false;
    st.onResize = () => {
      if (busyLayout) return;
      busyLayout = true;
      try {
        this.layout(ctx);
      } finally {
        busyLayout = false;
      }
    };
    this.layout(ctx);
    return st;
  },
  dropStage(ctx) {
    ctx.track = null;
    if (ctx.actor) ctx.actor.dispose();
    ctx.actor = null;
    if (ctx.st) ctx.st.dispose();
    ctx.st = null;
  },

  /** 화면 배치: 그릇(그림 속 팔레트 자리)·튜브·비우기·손님 자리 — 그림 자르기(focus·zoom)를 그릇 자리에 맞춤 */
  layout(ctx) {
    const st = ctx.st,
      P = KP.paint,
      S = P.STAGE;
    if (!st || st.dead) return;
    const w = ctx.room.clientWidth,
      h = ctx.room.clientHeight;
    if (!w || !h) return;
    const T = ctx.TILT,
      land = w >= h * 1.05,
      jars = ctx.studio.jarsEl;
    jars.classList.toggle("col", land);
    jars.classList.toggle("row", !land);
    // 세로 폰에서 물감 5개(3단계): 한 줄에 64px 로 들어가면 간격만 좁히고(390px), 그래도 안 되면 두 줄(3+2, 360px) — 터치 64px 지키기
    const nJar = [...jars.children].filter((j) => j.style.display !== "none").length;
    const jarW = Math.min(92, Math.max(64, Math.min(innerWidth, innerHeight) * 0.1)); // CSS clamp(64px,10vmin,92px) 와 같게
    const fitRow = (gap, pad) => nJar * jarW + (nJar - 1) * gap + pad * 2 <= w - 6;
    jars.classList.toggle("tight", !land && !fitRow(4, 8) && fitRow(1, 3));
    jars.classList.toggle("wrap", !land && !fitRow(1, 3));
    const jw = jars.offsetWidth || 160,
      jh = jars.offsetHeight || 100;
    let D, cx, cy;
    if (land) {
      const left = jw + 16;
      D = Math.min((w - left) * 0.56, ((h - 20) / T) * 0.8, 580);
      cx = left + (w - left) * 0.4;
      cy = Math.min(h - 14 - (D * T) / 2, h * 0.6);
      jars.style.left = "10px";
      jars.style.top = Math.max(8, (h - jh) / 2) + "px";
      ctx.bDrain.style.left = "";
      ctx.bDrain.style.right = "12px";
      ctx.bDrain.style.top = "";
      ctx.bDrain.style.bottom = "12px";
    } else {
      D = Math.min(w * 0.86, ((h - jh - 24) / T) * (jars.classList.contains("wrap") ? 0.5 : 0.6), 560); // 물감 두 줄이면 그릇을 조금 작게(손님 인형이 가려지지 않게)
      cx = w / 2;
      cy = h - jh - 18 - (D * T) / 2;
      jars.style.left = Math.max(3, (w - jw) / 2) + "px";
      jars.style.top = h - jh - 8 + "px";
      ctx.bDrain.style.right = "";
      ctx.bDrain.style.left = "10px";
      ctx.bDrain.style.bottom = "";
      ctx.bDrain.style.top = "10px";
    }
    D = Math.max(160, Math.round(D));
    // 그림 자르기: 팔레트 폭 ≈ 그릇 지름, 팔레트 가운데 = 그릇 가운데
    const IW = S.img[0],
      IH = S.img[1];
    const k0 = Math.max(w / IW, h / IH);
    const zm = Math.max(1, Math.min(2.2, D / (S.pal[2] * IW * k0)));
    const fw = IW * k0 * zm,
      fh = IH * k0 * zm;
    const fu = (S.pal[0] * fw - cx + w / 2) / fw,
      fv = (S.pal[1] * fh - cy + h / 2) / fh;
    const B = ctx.BG;
    B.zoom = B.zoomP = zm;
    B.focus = B.focusP = [fu, fv];
    st.resize(true);
    // 실제 팔레트 자리(자르기 한계로 조금 어긋날 수 있음)에 그릇을 놓음
    const p = st.uvToPx(S.pal[0], S.pal[1]);
    const bx = U_clamp(p.x, D / 2 + 4, w - D / 2 - 4),
      by = U_clamp(p.y, (D * T) / 2 + 4, h - (D * T) / 2 - 4 - (land ? 0 : jh + 6)); // 세로: 물감 통 줄 위에(가리지 않게)
    ctx.studio.fit(D);
    const be = ctx.studio.bowlEl;
    be.style.transform = "translate(" + Math.round(bx - D / 2) + "px," + Math.round(by - (D * T) / 2) + "px)";
    ctx.bowlC = { x: bx, y: by, D };
    // 손님 자리: 가로 화면은 그릇 오른쪽 탁자, 세로 화면은 그릇 뒤
    const view = st.bc.view;
    let sx, sy;
    if (land) {
      sx = Math.min(w - 70, bx + D / 2 + (w - (bx + D / 2)) * 0.5);
      sy = by - D * T * 0.18;
    } else {
      sx = bx + D * 0.08;
      sy = by - D * T * 0.42;
    }
    const g = st.bc.ground((sx + view.ox) / view.fw, (sy + view.oy) / view.fh) || st.bc.ground(0.6, 0.62) || [0, -5];
    ctx.spot = g;
    ctx.guestFrac = land ? (h < 480 ? 0.42 : 0.36) : h > 900 ? 0.3 : 0.27;
    if (ctx.actor && !ctx.leaving) {
      ctx.actor.setH(st.fitH(g[0], g[1], ctx.guestFrac));
      if (ctx.actor.a.state === "idle" && !ctx.actor._jump) ctx.actor.place(g[0], g[1]);
    }
    function U_clamp(v, a, b) {
      return b < a ? (a + b) / 2 : Math.max(a, Math.min(b, v));
    }
  },
  pickDoll(ctx) {
    const U = KP.u,
      D = KP.DOLL;
    const list = ctx.dolls || [];
    if (list.length) {
      const c = list.length > 1 ? list.filter((x) => x.id !== ctx.lastDoll) : list;
      const it = U.pick(c);
      ctx.lastDoll = it.id;
      return { item: it };
    }
    const sp = U.pick(D.ORDER.filter((s) => s !== ctx.lastDoll));
    ctx.lastDoll = sp;
    return { species: sp };
  },

  async start(ctx, again) {
    ctx.round = again ? ctx.round : 0;
    const tok = ++ctx.token;
    ctx.order = null;
    ctx.busy = true;
    ctx.room.querySelectorAll(".mxLoad").forEach((e) => e.remove());
    const wait = KP.u.el("div", "mxLoad", KP.E("🧸") + " 준비 중");
    const wt = ctx.after(400, () => ctx.room.appendChild(wait));
    ctx.dolls = await KP.dollActor.painted();
    if (tok !== ctx.token || !ctx._active) return;
    const st = await this.makeStage(ctx);
    ctx.cancel(wt);
    wait.remove();
    if (!st || tok !== ctx.token || !ctx._active) return;
    ctx.studio.bowl.clear();
    this.run(ctx, st);
    return this.next(ctx, !again);
  },
  /** 장면 돌리기(무대마다 하나) */
  run(ctx, st) {
    let acc = 0,
      stirTold = 0;
    ctx.loop((dt, now) => {
      if (ctx.st !== st || st.dead) return false;
      st.tick(dt);
      ctx.studio.tick(dt);
      if (ctx.track) ctx.track();
      acc += dt;
      if (acc < 0.25) return;
      acc = 0;
      const o = ctx.order,
        s = ctx.studio.state,
        vol = ctx.studio.bowl.volume();
      if (!o || ctx.busy) return;
      // 넣고 가만히 있으면 젓기 안내
      if (ctx.poured && vol > 0.6 && s.even < 0.72 && now - s.lastPourAt > 3200 && now - s.lastStirAt > 3200 && now - stirTold > 10000) {
        stirTold = now;
        KP.voice.say("숟가락으로 빙글빙글 저어요!");
      }
      this.check(ctx, now);
    });
  },
  /** 그림 모드로 바꾸기: 손님이 주문을 기다리는 중이면 주문·그릇 속 물감·도움말 횟수를 그대로 두고 무대·같은 인형만 새로.
      손님이 오가는 중(축하·떠남·등장)이면 예전처럼 새 손님부터(그때는 아이가 하던 것이 없음) */
  async swap(ctx) {
    ctx.mxSwaps = (ctx.mxSwaps || 0) + 1;
    for (let w = 0; w < 40 && ctx.draining; w++) await ctx.wait(100); // 비우는 중이면 끝날 때까지
    const o = ctx.order;
    if (!o || ctx.busy || ctx.leaving || !ctx.curPick) return this.start(ctx, true);
    const tok = ++ctx.token;
    ctx.busy = true;
    ctx.track = null;
    ctx.studio.setEnabled(false);
    const st = await this.makeStage(ctx);
    if (!st || tok !== ctx.token || !ctx._active) return;
    const live = () => tok === ctx.token && ctx._active && ctx.st === st && !st.dead;
    this.run(ctx, st);
    this.layout(ctx);
    let act;
    try {
      act = st.gl ? await KP.dollActor.create(st, ctx.curPick) : await KP.dollActor.create2D(st, ctx.curPick);
    } catch (e) {
      if (!live()) return;
      act = await KP.dollActor.create2D(st, { species: "bear" }).catch(() => null);
    }
    if (!live()) return act && act.dispose();
    ctx.actor = act;
    ctx.leaving = false;
    if (act) {
      const g = ctx.spot;
      act.setH(st.fitH(g[0], g[1], ctx.guestFrac));
      act.place(g[0], g[1]);
      ctx.track = this.tracker(ctx, act, st);
    }
    ctx.bub.style.display = "";
    ctx.busy = false;
    ctx.studio.setEnabled(true);
    const firstId = o.v.findIndex((x) => x > 0);
    ctx.hint(() => ctx.studio.jar(firstId), "물감 통을 눌러 그릇에 넣어요!");
  },
  /** 말풍선이 손님 머리 위를 따라다니게 */
  tracker(ctx, act, st) {
    const U = KP.u,
      B = ctx.bub;
    return () => {
      const bx = act.box(),
        hp = act.anchor("headTop");
      const dh = Math.max(80, bx.h);
      B.style.setProperty("--dh", Math.min(dh, 320) + "px");
      const bsz = U.sizeOf(B), // 매 장면 재지 않고 바뀔 때만
        bw = bsz.w,
        bh = bsz.h;
      // 머리 위 (자리가 없으면 옆) — 그릇과 겹치지 않게
      let x = hp.x - bw * 0.2,
        y = hp.y - bh - dh * 0.1;
      if (y < 6) {
        y = 6;
        x = bx.r + 8;
        if (x + bw > st.w - 6) x = bx.l - bw - 8;
      }
      x = U.clamp(x, 6, st.w - bw - 6);
      B.style.setProperty("--tx", U.clamp(hp.x - x - 8, 10, bw - 24) + "px");
      B.style.transform = "translate(" + Math.round(x) + "px," + Math.round(y) + "px)";
    };
  },
  stop(ctx) {
    ctx.token++;
    ctx.order = null;
    this.dropStage(ctx);
  },

  /** 같은 뜻 문장 중 자연 음성(이미 녹음된 조각)으로 말할 수 있는 첫 문장, 없으면 첫 문장 */
  nat(...l) {
    const N = KP.voice._natUrls;
    return (N && l.find((t) => N(t))) || l[0];
  },
  async next(ctx, first) {
    const U = KP.u,
      P = KP.paint,
      A = KP.audio,
      st = ctx.st;
    const lv = ctx.level;
    const tok = ++ctx.token;
    const live = () => tok === ctx.token && ctx._active && ctx.st === st && !st.dead;
    ctx.busy = true;
    ctx.order = null;
    ctx.track = null;
    ctx.bub.style.display = "none";
    // 주문: 지난번과 다른 색
    const list = this.ORDERS[lv];
    let v;
    do v = U.pick(list);
    while (list.length > 1 && ctx.lastV && v === ctx.lastV);
    ctx.lastV = v;
    const target = P.mix(v);
    const name = P.nameOf(target).n;
    // 튜브: 이 단계에서 쓰는 것만
    const jars = this.JARS[lv];
    [0, 1, 2, 3, 4].forEach((id) => (ctx.studio.jar(id).style.display = jars.includes(id) ? "" : "none"));
    ctx.studio.bowl.clear();
    ctx.studio.setEnabled(false);
    this.layout(ctx);

    /* 인형 손님 */
    if (ctx.actor) ctx.actor.dispose();
    ctx.actor = null;
    const pick = this.pickDoll(ctx);
    ctx.curPick = pick; // 그림 모드로 바꿀 때 같은 손님
    ctx.bDrain.classList.remove("mxBlink");
    let act;
    try {
      act = st.gl ? await KP.dollActor.create(st, pick) : await KP.dollActor.create2D(st, pick);
    } catch (e) {
      console.warn("인형 준비 실패", e && e.message);
      if (!live()) return;
      act = await KP.dollActor.create2D(st, { species: "bear" });
    }
    if (!act) return;
    if (!live()) return act.dispose();
    ctx.actor = act;
    ctx.leaving = false;
    const g = ctx.spot;
    act.setH(st.fitH(g[0], g[1], ctx.guestFrac));
    const offX = (side) => {
      const b = act.box(),
        hw = b.w / 2 + 20,
        px = st.project(g[0], 0, g[1]).x;
      return g[0] + st.pxToWorld(g[0], g[1], side > 0 ? st.w - px + hw : -px - hw);
    };
    act.place(g[0], g[1]);
    act.place(offX(1), g[1]);
    act.mood("normal");
    const enter = act.jumpTo(g[0], g[1], 0.8, 0.5);
    A.sfx("boing");

    /* 말풍선: 견본 색 + 레시피 방울 */
    const B = ctx.bub;
    const drops = v
      .map((x, i) => {
        if (!x) return "";
        let h = "";
        for (let k = 0; k < x; k++) h += '<i class="' + (i === 3 ? "w" : "") + '" style="--c:' + P.BASE[i].hex + '"></i>';
        return h;
      })
      .filter(Boolean)
      .join('<span class="pl">+</span>');
    B.innerHTML = '<span class="mxSw" style="--t:' + P.hex(target) + '"></span><span class="mxRec"><b>' + name + '</b><span class="mxDrops">' + drops + "</span></span>";
    B.style.display = "";
    U.replay(B, "in");
    ctx.track = this.tracker(ctx, act, st);

    ctx.order = { v, target, name, hex: P.hex(target), tol: this.tolFor(v, lv), lv, advN: 0, asked: 0, stirTold: false };
    ctx.poured = false;
    ctx.dirty = false;
    const hello = first ? "안녕! 나는 " + U.josa(act.name, "이에요/예요") + ". " : "";
    // 음성: "다홍이에요." 처럼 녹음 없는 조합은 "다홍!"(이미 있는 조각)으로
    const req = "이런 색 물감 주세요! " + U.josa(name, "이에요/예요") + ".";
    const reqV = this.nat(req, "이런 색 물감 주세요! " + name + "!");
    const helloV = first ? this.nat(hello.trim(), "안녕! 나는 " + act.name + "!") + " " : "";
    const asked = ctx.say("🎨 " + hello + req, this.nat(helloV + reqV, helloV + req));
    // 첫 판: 두 동작(짜기→젓기)을 처음부터 알려 주기 — 이미 넣기 시작했으면 생략
    if (first && asked) asked.then(() => live() && ctx.order && !ctx.poured && KP.voice.say("물감 통을 눌러 그릇에 넣어요! 숟가락으로 빙글빙글 저어요!"));
    await Promise.race([enter, ctx.wait(1200)]);
    if (!live()) return;
    act.wave(1.4);
    ctx.busy = false;
    ctx.studio.setEnabled(true);
    const firstId = v.findIndex((x) => x > 0);
    ctx.hint(() => ctx.studio.jar(firstId), "물감 통을 눌러 그릇에 넣어요!");
    // 점검용
    ctx.mxState = () => ({ lv, v, name, hex: ctx.order && ctx.order.hex, tol: ctx.order && ctx.order.tol, busy: ctx.busy, gl: !!st.gl, painted: act.painted, even: ctx.studio.state.even, adv: ctx.order && ctx.order.advN });
  },

  /** 고르게 섞였으면 색 보기: 맞으면 성공, 아니면 도움말 (새로 넣은 뒤 한 번만) */
  check(ctx, now) {
    const P = KP.paint,
      U = KP.u,
      o = ctx.order,
      studio = ctx.studio,
      s = studio.state,
      bowl = studio.bowl;
    if (!ctx.dirty || s.pending > 0.01 || now - s.lastPourAt < 900 || s.even < 0.74) return;
    const tot = bowl.total();
    const vol = tot.reduce((a, b) => a + b, 0);
    if (vol < 0.5) return;
    const has = (i) => tot[i] >= 0.45;
    const need = o.v.map((x, i) => (x > 0 ? i : -1)).filter((i) => i >= 0);
    const missing = need.filter((i) => !has(i));
    const foreign = tot.some((x, i) => x >= 0.45 && !o.v[i]);
    const d = P.dist(P.mix(tot), o.target);
    if (d <= o.tol) return this.success(ctx);
    if (missing.length && !foreign) {
      // 아직 다 안 넣음 → 다음 물감 안내 (실수 아님)
      if (now - (o.askT || 0) < 6000) return;
      o.askT = now;
      ctx.dirty = false;
      KP.voice.say("좋아요! 하나 더 넣어 볼까요?", { queue: true }); // 줄 세움: 방금 비우며 한 말("쏴아! 비웠어요…")을 자르지 않게
      ctx.hint(() => studio.jar(missing[0]), "물감 통을 눌러 그릇에 넣어요!");
      return;
    }
    ctx.dirty = false;
    o.advN++;
    const act = ctx.actor;
    if (act) {
      act.react("headTop");
      act.mood("normal");
    }
    const best = P.advise(tot, o.v, o.target, o.tol, bowl.capacity);
    ctx.miss(null, null, { soft: true });
    // 되돌릴 수 없거나, 엉뚱한 물감이 든 채 도움말 2번째부터: 비우기 단추를 반짝여 먼저 권함 (넣어서 맞추기보다 빠름)
    if ((foreign && o.advN >= 2) || !best) {
      ctx.bDrain.classList.add("mxBlink");
      KP.voice.say("앗, 물감이 너무 많이 들어갔어요. 비우고 다시 해 볼까요?", { queue: true }); // 줄 세움: 앞 말("쏴아! 비웠어요…")을 자르지 않게
      ctx.hint(() => ctx.bDrain, "비우기를 누르고 다시 해 봐요!");
      return;
    }
    const p = P.BASE[best.id];
    const tip = U.josa(p.n, "을/를") + (best.lot ? " 많이 넣어 봐요!" : " 조금 더 넣어 봐요!");
    KP.voice.say("음, 조금 달라요. " + (best.lot ? "훨씬 더 " : "조금 더 ") + this.MORE[best.id] + " 해 볼까요? " + tip, { queue: true });
    ctx.hint(() => studio.jar(best.id), tip);
  },

  async drain(ctx) {
    if (ctx.busy || !ctx.order) return;
    const studio = ctx.studio;
    if (studio.bowl.volume() < 0.05) return KP.voice.say("그릇이 벌써 비어 있어요!");
    ctx.busy = true;
    ctx.draining = true;
    ctx.bDrain.classList.remove("mxBlink");
    KP.voice.say("쏴아! 비웠어요. 다시 섞어 봐요.");
    await studio.drain();
    ctx.draining = false;
    ctx.busy = false;
    ctx.dirty = false;
    ctx.poured = false;
    const o = ctx.order;
    if (o) ctx.hint(() => studio.jar(o.v.findIndex((x) => x > 0)), "물감 통을 눌러 그릇에 넣어요!");
  },

  async success(ctx) {
    const U = KP.u,
      P = KP.paint,
      A = KP.audio,
      FX = KP.pfx;
    const o = ctx.order,
      st = ctx.st,
      act = ctx.actor;
    const tok = ctx.token;
    const live = () => tok === ctx.token && ctx._active && ctx.st === st && st && !st.dead;
    ctx.busy = true;
    ctx.dirty = false;
    ctx.hint(null);
    ctx.studio.setEnabled(false);
    const tot = ctx.studio.bowl.total();
    const made = ctx.studio.bowl.color(),
      hex = P.hex(made);
    // 그릇에서 손님에게 물감이 날아감
    const a = ctx.studio.bowl.cv.getBoundingClientRect(),
      r = ctx.room.getBoundingClientRect(),
      c = act.anchor("belly");
    const fly = U.el("div", "mxFly");
    fly.style.background = hex;
    fly.style.left = a.left + a.width / 2 - 32 + "px";
    fly.style.top = a.top + a.height / 2 - 32 + "px";
    document.body.appendChild(fly);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        fly.style.transform = "translate(" + (r.left + c.x - a.left - a.width / 2) + "px," + (r.top + c.y - a.top - a.height / 2) + "px) scale(.5)";
        fly.style.opacity = ".2";
      })
    );
    setTimeout(() => fly.remove(), 800);
    A.sfx("whoosh");
    await ctx.wait(750);
    if (!live()) return;
    // 인형이 그 색으로 물듦 + 폴짝
    act.glow("belly", hex, 0.85, 1.25);
    act.mood("happy");
    act.happy();
    A.sfx("good");
    A.melody([["C5", 1], ["E5", 1], ["G5", 1], ["C6", 2]], { beat: 0.14, inst: "marimba", vol: 0.2, when: 0.2 });
    const hp = act.anchor("headTop");
    if (FX) FX.hearts(st.ui, hp.x, hp.y, 6, ctx);
    ctx.bub.innerHTML = '<span class="mxSw" style="--t:' + hex + '"></span><span class="mxRec"><b>' + KP.E("💖") + "</b></span>";
    const isNew = P.discover(o.name);
    P.saveMine(hex, o.name, tot); // 만든 물감은 내 물감 통에도 (색칠 공방·그림 그리기 팔레트)
    const thx = U.pick(["와, 똑같아요! 고마워요!", "딱 이 색이에요! 고마워요!", "우와, 정말 예뻐요! 고마워요!"]);
    KP.voice.say(isNew ? this.nat(thx + " 도감에 " + U.josa(o.name, "이/가") + " 생겼어요!", thx + " " + o.name + "! 도감에 생겼어요!") : thx);
    ctx.after(900, () => live() && act.happy());
    ctx.score.add(1);
    ctx.round++;
    await ctx.wait(1500);
    if (!live()) return;
    const big = ctx.round % 4 === 0;
    const ok = await ctx.win({ msg: big ? "{부름} 색깔 마법사!" : o.name + " 완성!", big });
    if (!ok || !live()) return;
    // 손님은 인사하고 떠남 → 그릇 비우고 다음 손님
    ctx.leaving = true;
    ctx.bub.style.display = "none";
    act.wave(1.2);
    await ctx.wait(500);
    if (!live()) return;
    const g = ctx.spot,
      b = act.box(),
      px = st.project(g[0], 0, g[1]).x;
    const ox = g[0] + st.pxToWorld(g[0], g[1], -px - b.w / 2 - 20);
    A.sfx("whoosh");
    await Promise.race([act.jumpTo(ox, g[1], 0.9, 0.3), ctx.wait(1300)]);
    if (!live()) return;
    await ctx.studio.drain();
    if (!live()) return;
    this.next(ctx);
  },
});

;

/* ==== js/games/smart/more.js ==== */
/* 많은 쪽 찾기 — 접시 중 많은 쪽/적은 쪽을 골라요. 맞히면 접시 위 과일이 하나씩 폴짝 뛰며 함께 세어요.
   1단계: 접시 3개 — 확 많은 접시 1개 + 적은 접시 2개 중 "많은 쪽"
   2단계: 접시 3개 — 세 접시 모두 개수가 달라요(1~2개 차이씩). 가장 많은/적은 접시가 정답
          (예전엔 두 접시가 같아 '혼자 다른 접시'만 찍으면 맞았음 → 세어 비교해야 맞히게)
   3단계: 위 접시와 "같은 개수" 찾기(접시 3개) 또는 1개 차이 두 접시(최대 9개, 이 판은 열쇠 별 제외)
   화면(2026-12-25): 점토 탁자(_shared/clay-table.js) 위 점토 접시. 맞히면 사자가 그 접시 과일을 다 먹고 배가 빵빵(첫 판과 3판에 한 번, 누르면 건너뜀)
   접시를 누르면 꾹 눌리고 과일이 달그락. 틀리면 그 접시 과일이 하나씩 뛰며 세어 주고 숫자표가 남음(정답은 안 알려 줌)
   맞히면 다 센 뒤 모든 접시의 과일을 줄 세워 대 봄 → 정답 줄이 반짝 (compare)
   (보기 3개 이상이 열쇠 별 규칙 — 2개뿐인 3단계 '1개 차이' 판은 ctx.choices 가 _fewChoice 로 표시) */
"use strict";
KP.game({
  id: "more",
  icon: "🍎",
  name: "많은 쪽 찾기",
  cat: "study",
  levels: 3,
  score: "⭐",
  art: "clay",
  setup(ctx) {
    const U = KP.u;
    KP.css("more", `
      .mrWrap{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(8px,2.4vh,26px);padding:calc(var(--hz) + 8px) 8px 14px}
      .mrRef{display:none;flex-direction:column;align-items:center;gap:4px}
      .mrRef.on{display:flex}
      .mrRef .mrPlate{--ps:var(--rs);cursor:default;background-image:url(assets/play-clay/table/plate-gold.webp)}
      .mrRow{--ps:var(--psl);display:flex;gap:clamp(10px,4vw,56px);justify-content:center;align-items:center}
      @media (max-aspect-ratio:1/1){.mrRow{--ps:var(--psp)}.mrRef .mrPlate{--ps:var(--rsp)}.mrRow.two{flex-direction:column;gap:clamp(12px,2.4vh,30px)}}
      .mrRow.three{flex-wrap:wrap;row-gap:clamp(10px,2.4vh,30px);max-width:100%}
      .tbOn .mrPlate{position:relative;width:var(--ps);height:calc(var(--ps) * .9);min-width:0;min-height:0;padding:0;border-radius:50%;
        background:url(assets/play-clay/table/plate-mint.webp) 0 0/100% 100% no-repeat;box-shadow:7px 10px 14px rgba(60,35,15,.32)}
      .tbOn .mrRow .mrPlate:nth-child(2){background-image:url(assets/play-clay/table/plate-pink.webp)}
      .tbOn .mrRow .mrPlate:nth-child(3){background-image:url(assets/play-clay/table/plate-sky.webp)}
      .tbOn .mrRef .mrPlate{background-image:url(assets/play-clay/table/plate-gold.webp)}
      .tbOn .mrPlate.right{box-shadow:0 0 0 7px #7fd99b,7px 12px 14px rgba(60,35,15,.32)}
      .tbOn .mrRow .mrPlate:active{transform:scale(.92)}
      /* 누름: 과일이 달그락 */
      .mrRat .mrIt .e{animation:mrRat .34s}
      .mrRat .mrIt:nth-child(2n) .e{animation-name:mrRat2}
      @keyframes mrRat{20%{transform:translate(-9%,5%) rotate(-13deg)}45%{transform:translate(8%,-14%) rotate(11deg)}72%{transform:translate(-4%,3%) rotate(-6deg)}}
      @keyframes mrRat2{20%{transform:translate(8%,-12%) rotate(12deg)}45%{transform:translate(-9%,5%) rotate(-12deg)}72%{transform:translate(4%,-3%) rotate(6deg)}}
      /* 틀린 접시: 세는 동안은 또렷하게, 그 뒤엔 숫자표를 단 채 조금 흐리게 */
      .tbOn .mrPlate.tried{opacity:.72}
      .tbOn .mrPlate.cnt{opacity:1}
      .mrPlate.tried .mrCnt{background:#7d7466}
      .stage.tbOn.mrBig{--hz:25vh}
      @media (max-aspect-ratio:1/1){.stage.tbOn.mrBig{--hz:17vh}}
      @media (max-height:500px){.stage.tbOn.mrBig{--hz:21vh}}
      .tbOn .tbFr{transition:left .35s,rotate .2s}
      /* 정답 뒤: 줄 세워 대 보기 */
      .tbOn>.mrCmp{position:absolute;z-index:5;left:50%;top:calc(var(--hz) + (100% - var(--hz)) * .5);transform:translate(-50%,-50%);pointer-events:none;display:flex;flex-direction:column;gap:calc(var(--ci) * .16);
        padding:calc(var(--ci) * .34) calc(var(--ci) * .42);border:1px solid transparent;border-image:url(assets/play-clay/table/mat.webp) 56 fill/36px stretch;border-radius:26px;box-shadow:7px 12px 18px rgba(60,35,15,.4);animation:mrCin .24s cubic-bezier(.2,1.5,.4,1)}
      @keyframes mrCin{from{transform:translate(-50%,-50%) scale(.7);opacity:0}}
      .mrCr{display:flex;align-items:center;gap:calc(var(--ci) * .1);border-radius:calc(var(--ci) * .5);padding:calc(var(--ci) * .06) calc(var(--ci) * .14)}
      .mrCr>img{width:var(--ci);height:calc(var(--ci) * .9);margin-right:calc(var(--ci) * .14)}
      .mrCmp.up{flex-direction:row;padding:calc(var(--ci) * .42) calc(var(--ci) * .34)}
      .up .mrCr{flex-direction:column-reverse;padding:calc(var(--ci) * .14) calc(var(--ci) * .06)}
      .up .mrCr>img{margin:calc(var(--ci) * .14) 0 0}
      .mrCr .e{width:var(--ci);height:var(--ci);display:block;animation:mrCi .3s cubic-bezier(.2,1.6,.4,1) backwards;animation-delay:calc(var(--k) * var(--kt) + .14s)}
      @keyframes mrCi{from{transform:translateY(-60%) scale(.3);opacity:0}}
      .mrCr.win{background:#ffe27a;box-shadow:0 0 0 4px #f7bd2e;animation:mrCw .5s .1s}
      @keyframes mrCw{35%{transform:scale(1.06)}65%{transform:scale(.98)}}
      .mrIt{position:absolute;isolation:isolate;width:var(--is);height:var(--is);margin:calc(var(--is) / -2) 0 0 calc(var(--is) / -2);font-size:var(--is);line-height:1}
      .mrIt .e{display:block;width:100%;height:100%}
      /* 들어오기: 과일이 접시마다 위에서 통통 떨어짐 */
      .mrPlate .mrIt{pointer-events:none;animation:mrDrop .5s backwards cubic-bezier(.3,.7,.4,1);animation-delay:calc(var(--i,0)*110ms + var(--k,0)*45ms + 90ms)}
      @keyframes mrDrop{0%{transform:translateY(-60vh) scale(.85,1.15)}55%{transform:translateY(0) scale(1.18,.78)}75%{transform:translateY(-22%) scale(.95,1.06)}90%{transform:translateY(0) scale(1.04,.96)}}
      .mrPlate .mrIt.jump{animation:jumpA .45s}
      .mrIt.ate::after{opacity:0}
      .tbOn .tbFr.mrF{left:13%}
      @media (max-aspect-ratio:1/1){.tbOn .tbFr.mrF{left:50%}}
      .mrIt.jump{animation:jumpA .45s}
      .mrCnt{position:absolute;bottom:-12px;left:50%;transform:translateX(-50%);min-width:48px;height:48px;border-radius:24px;padding:0 10px;background:#d8432a;color:#fff;font-size:30px;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 0 rgba(0,0,0,.15);animation:popBig .35s}
    `);
    ctx.tb = KP.clayTable(ctx, { skin: "more", who: "lion" });
    // 친구를 콕 누르면 폴짝 + 소리 (꾸밈뿐 — 정답·단계와 무관). 친구 그림은 손가락을 받지 않아 무대에서 자리를 재어 봄
    ctx.stage.addEventListener("pointerdown", (e) => {
      if (KP.celebrating || (e.target.closest && e.target.closest("button,.choice,.item"))) return;
      const r = ctx.tb.el.getBoundingClientRect(),
        now = performance.now();
      if (e.clientX < r.left + r.width * 0.1 || e.clientX > r.right - r.width * 0.1 || e.clientY < r.top || e.clientY > r.bottom || now - (ctx.pokeAt || 0) < 320) return;
      ctx.pokeAt = now;
      ctx.tb.hop();
      KP.audio.sfx("boing");
    });
    ctx.stage.addEventListener("pointerdown", (e) => {
      // 닿는 순간: 접시가 꾹(:active) + 과일 달그락 + 접시 소리
      const b = e.target.closest && e.target.closest(".mrRow .mrPlate");
      if (!b || ctx.solved || KP.celebrating) return;
      KP.audio.unlock();
      U.replay(b, "mrRat");
      KP.audio.note("A5", { inst: "marimba", dur: 0.12, vol: 0.14 });
      KP.audio.note("E6", { inst: "marimba", dur: 0.1, vol: 0.09, when: 0.06 });
    });
    ctx.wrap = U.el("div", "mrWrap");
    ctx.ref = U.el("div", "mrRef");
    ctx.row = U.el("div", "mrRow");
    ctx.wrap.append(ctx.ref, ctx.row);
    ctx.body.appendChild(ctx.wrap);
    // 앞 판부터 누르고 있던 손가락을 떼는 순간 새로 나온 보기가 눌리지 않게: 보기가 나타난 뒤 새로 누른 것만 받음
    ctx.stage.addEventListener("pointerdown", () => (ctx.downAt = performance.now()), true);
    ctx.stage.addEventListener("click", (e) => e.isTrusted && ctx.downAt < ctx.madeAt && (e.stopPropagation(), e.preventDefault()), true);
    ctx.THINGS = [["🍎", "사과"], ["🍓", "딸기"], ["🍪", "쿠키"], ["🍊", "귤"], ["🍩", "도넛"], ["🍇", "포도"], ["🍒", "체리"], ["🧁", "컵케이크"], ["🍌", "바나나"], ["🍑", "복숭아"]];
    ctx.CNT = ["", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉", "열"];
    ctx.round = 0;
  },
  start(ctx) {
    ctx.round = 0;
    this.next(ctx);
  },
  /** 접시 안 그림 배치 (0~1 좌표). is: 그림 크기(접시 폭 비율) — 그림 칸이 서로 겹치지 않는 각도만 씀 */
  layout(n, is) {
    const U = KP.u;
    if (n === 1) return [[0.5, 0.5]];
    const mid = n > 6 ? 1 : 0; // 7개부터는 가운데 하나
    const m = n - mid;
    const r = n <= 3 ? 0.22 : n <= 6 ? 0.28 : 0.315;
    let best = null;
    for (let k = 0; k < 24; k++) {
      const rot = U.randf(0, Math.PI * 2);
      const pts = mid ? [[0.5, 0.5]] : [];
      for (let i = 0; i < m; i++) pts.push([0.5 + Math.cos(rot + (i / m) * Math.PI * 2) * r, 0.5 + Math.sin(rot + (i / m) * Math.PI * 2) * r]);
      let gap = 1; // 가장 가까운 두 칸 사이 (세로는 접시가 눌려 보이는 만큼 0.86)
      pts.forEach((a, i) => pts.forEach((b, j) => i < j && (gap = Math.min(gap, Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]) * 0.86) - is))));
      if (!best || gap > best.gap) best = { gap, pts };
      if (gap > 0.012) break;
    }
    return best.pts.sort((a, b) => a[1] - b[1]); // 뒤쪽부터 그려 앞의 것이 위로
  },
  /** 접시 하나. 크기 착시가 없도록 한 판의 모든 접시는 같은 그림 크기(가장 많은 접시 기준) */
  plate(n, em, maxN, cls) {
    const m = maxN || n;
    const is = m <= 3 ? 0.27 : m <= 6 ? 0.21 : 0.165;
    let h = "";
    this.layout(n, is).forEach(([x, y], k) => {
      h += '<span class="mrIt tbSh" style="--k:' + k + ";left:" + (x * 100).toFixed(1) + "%;top:" + (47.8 + (y - 0.5) * 95.6).toFixed(1) + "%;--is:calc(var(--ps) * " + is + ')">' + KP.E(em, cls) + "</span>";
    });
    return h;
  },
  /** 센 다음: 사자가 접시의 과일을 하나씩 받아먹고 배가 빵빵 */
  eat(ctx, b, n, Sc) {
    const T = ctx.tb,
      A = KP.audio;
    const its = [...b.querySelectorAll(".mrIt")];
    const step = Math.min(130, 700 / n);
    T.pose("open");
    T.hop();
    const m = T.at(0.54, 0.6);
    its.forEach((it, i) => {
      Sc.at(i * step, () => it.classList.add("ate"));
      T.fly(it.querySelector(".e"), m, { ms: 380, delay: i * step, scale: 0.5, arc: 50, rot: 160, fade: true });
      Sc.at(i * step + 330, () => A.sfx("pop"));
    });
    Sc.at(n * step + 330, () => T.pose("chew"));
    Sc.at(n * step + 800, () => {
      T.pose("full");
      A.sfx("boing");
    });
  },
  /** 틀린 접시: 과일이 하나씩 뛰며 세어 주고 숫자표를 붙임 (1초 안, 두 번째 틀림부터는 더 짧게) */
  tell(ctx, b, n, quick) {
    const U = KP.u,
      A = KP.audio;
    if (ctx.untell) ctx.untell();
    const old = b.querySelector(".mrCnt");
    if (old) old.remove();
    const ts = [],
      step = Math.min(quick ? 80 : 150, (quick ? 380 : 750) / n);
    b.classList.add("cnt");
    ctx.tb.pose("wait");
    ctx.tb.el.style.rotate = "-10deg"; // 사자가 갸웃
    [...b.querySelectorAll(".mrIt")].forEach((it, i) =>
      ts.push(
        ctx.after(150 + i * step, () => {
          U.replay(it, "jump");
          A.note(A.SCALE[Math.min(i, 11)], { inst: "marimba", dur: 0.2, vol: 0.18 });
        })
      )
    );
    const tag = () => b.querySelector(".mrCnt") || b.appendChild(U.el("span", "mrCnt", n));
    ts.push(ctx.after(150 + n * step + 40, () => (tag(), (ctx.tb.el.style.rotate = "10deg"))));
    ctx.untell = () => {
      ctx.untell = null;
      ts.forEach(ctx.cancel);
      tag();
      b.classList.remove("cnt");
      ctx.tb.el.style.rotate = "";
    };
    ts.push(ctx.after(150 + n * step + 650, () => ctx.untell && ctx.untell()));
  },
  /** 정답 뒤: 접시마다 과일을 한 줄로 세워 길이를 대 봄 → 정답 줄(같은 개수 판은 위 접시까지 두 줄)이 반짝 */
  compare(ctx, rows, em, cls) {
    const U = KP.u,
      st = ctx.stage,
      m = Math.max(...rows.map((r) => r.n));
    const old = U.$(".mrCmp", st);
    if (old) old.remove();
    const hz = ctx.tb.el.parentNode.firstChild.offsetHeight;
    // 가로로 누인 줄 / 폰 세로는 위로 쌓은 기둥 — 과일이 더 크게 나오는 쪽
    const W = st.clientWidth * 0.94 - 6,
      H = st.clientHeight - hz - 16,
      sz = (len, wid) => Math.min(len / ((m + 1) * 1.1 + 1.35), wid / (rows.length * 1.28 + 0.7), 92);
    const up = sz(H, W) > sz(W, H),
      ci = up ? sz(H, W) : sz(W, H);
    const c = U.el("div", "mrCmp" + (up ? " up" : ""));
    c.style.setProperty("--ci", Math.floor(ci) + "px");
    const kt = Math.min(60, 380 / m);
    c.style.setProperty("--kt", kt + "ms");
    rows.forEach((r) => {
      const e = U.el("div", "mrCr", '<img alt="" src="assets/play-clay/table/plate-' + r.pl + '.webp">' + KP.E(em, cls).repeat(r.n));
      [...e.querySelectorAll(".e")].forEach((x, k) => x.style.setProperty("--k", k));
      if (r.win) ctx.after(m * kt + 300, () => e.classList.add("win"));
      c.appendChild(e);
    });
    st.appendChild(c);
    ctx.after(m * kt + 300, () => KP.audio.sfx("sparkle"));
    return c;
  },
  /** 접시 위 그림을 하나씩 세기 */
  countUp(ctx, b, n) {
    const U = KP.u;
    [...b.querySelectorAll(".mrIt")].forEach((it, i) =>
      ctx.after(i * 260, () => {
        U.replay(it, "jump");
        KP.audio.note(KP.audio.SCALE[Math.min(i, 11)], { inst: "marimba", dur: 0.3, vol: 0.26 });
      })
    );
    ctx.after(n * 260 + 100, () => b.appendChild(U.el("span", "mrCnt", n)));
  },
  next(ctx) {
    const U = KP.u;
    const lv = ctx.level;
    const self = this;
    let [em, name] = U.pick(ctx.THINGS);
    const cls = KP.clayCls([em]); // 점토 그림이 없으면 이 문제는 모두 SVG
    ctx.tb.pose("wait");
    ctx.tb.el.style.rotate = "";
    ctx.untell = null;
    ctx.solved = false;
    U.$$(".mrCmp", ctx.stage).forEach((e) => e.remove());
    const C = ctx.CNT;
    const same = lv === 3 && U.rand(2) === 0;
    ctx.ref.classList.toggle("on", same);
    ctx.tb.el.classList.toggle("mrF", same);
    const three = !same && lv < 3; // 1·2단계: 접시 3개 (위 접시 없음 → 조금 더 크게, 폰 세로는 2+1 줄)
    ctx.stage.classList.toggle("mrBig", three); // 접시 한 줄 판은 사자도 크게
    ctx.row.classList.toggle("three", three || same); // 접시 3개: 폰 세로는 2+1 줄
    ctx.row.classList.toggle("two", !same && !three);
    ctx.wrap.style.setProperty("--psl", same ? "clamp(104px,min(22vw,30vh),220px)" : three ? "clamp(130px,min(27vw,50vh),340px)" : "clamp(150px,min(34vw,54vh),400px)");
    // 세로 화면: 1개 차이 판은 접시 둘을 위아래로(더 크게), 나머지는 2+1 줄
    ctx.wrap.style.setProperty("--psp", same ? "clamp(92px,min(36vw,16vh),230px)" : three ? "clamp(120px,min(42vw,27vh),330px)" : "clamp(150px,min(66vw,29vh),400px)");
    ctx.wrap.style.setProperty("--rs", "clamp(104px,min(22vw,24vh),190px)");
    ctx.wrap.style.setProperty("--rsp", "clamp(96px,min(40vw,17vh),230px)");
    // 자연 음성 클립이 있으면 그 문장, 없으면 이름을 떼어 말하기 ("귤이 더 많은…" → "귤! 더 많은…")
    const nat = (a, b) => (KP.voice._natUrls && KP.voice._natUrls(a) ? a : b);
    let list, target, ask, spoken, wrongMsg, rightMsg;
    if (same) {
      const r = 1 + U.rand(5);
      const opts = new Set([r]);
      while (opts.size < 3) opts.add(U.clamp(r + U.pick([-2, -1, 1, 2]), 1, 6));
      list = U.shuffle([...opts]);
      target = r;
      ctx.ref.innerHTML = '<div class="mrPlate">' + this.plate(r, em, Math.max(...list), cls) + "</div>";
      ask = "위 접시랑 똑같은 개수를 찾아요!";
      wrongMsg = (n) => "이 접시는 " + C[n] + " 개예요. 위 접시를 세어 봐요!";
      rightMsg = (n) => "똑같이 " + C[n] + " 개! " + ["딩동댕!", "맞았어요!", "참 잘했어요!", "멋져요!", "최고예요!"][ctx.round % 5]; // 칭찬 돌려 쓰기(모두 녹음된 말)
    } else {
      let a, b;
      const many = lv === 1 || U.rand(2) === 0;
      if (lv === 1) {
        // 적은 접시 2개(1~3개, 서로 다름) + 확 많은 접시 1개
        const lows = U.sample([1, 2, 3], 2);
        b = Math.max(...lows) + 3 + U.rand(2);
        list = U.shuffle([...lows, b]);
        target = b;
      } else if (lv === 2) {
        // 세 접시 모두 다른 개수 (a < m < b) — 가운데 접시가 있어 '혼자 다른 접시' 찍기로는 못 맞힘
        a = 1 + U.rand(3);
        const m = a + 1 + U.rand(2);
        b = m + 1 + U.rand(2);
        list = U.shuffle([a, m, b]);
        target = many ? b : a;
      } else {
        a = 3 + U.rand(6);
        b = a + 1;
        list = U.shuffle([a, b]);
        target = many ? b : a;
      }
      const word = many ? "많은" : "적은";
      ask = U.josa(name, "이/가") + " 더 " + word + " 접시를 찾아요!";
      spoken = nat(ask, name + "! 더 " + word + " 접시를 찾아요!");
      wrongMsg = (n) => "이 접시는 " + C[n] + " 개예요. 더 " + word + " 쪽을 찾아봐요!";
      // "이쪽이 더 적어요!"는 클립이 없어 적은 쪽은 "딩동댕!"으로
      rightMsg = (n) => name + " " + C[n] + " 개! " + (many ? "이쪽이 더 많아요!" : ["딩동댕!", "맞았어요!", "참 잘했어요!", "멋져요!", "최고예요!"][ctx.round % 5]);
    }
    ctx.say((same ? "🟰 " : "🍽️ ") + ask, spoken || true);
    const btns = ctx.choices(ctx.row, list, {
      cls: "mrPlate",
      render: (n) => this.plate(n, em, Math.max(...list), cls),
      right: (n) => n === target,
      wrongMsg,
      onRight: async (n, b) => {
        ctx.solved = true;
        if (ctx.untell) ctx.untell();
        self.countUp(ctx, b, n);
        const T = ctx.tb,
          Sc = T.scene(),
          done = n * 260 + 200, // 다 센 때
          t0 = done + 1300; // 긴 판: 대 보기를 본 뒤 사자가 냠냠
        // 다 센 뒤 줄 세워 대 보기 (기다리던 시간 안에서 — 보통 판은 길어지지 않음)
        const PL = ["mint", "pink", "sky"];
        const rows = list.map((v, i) => ({ n: v, pl: PL[i], win: v === n }));
        if (same) rows.unshift({ n: target, pl: "gold", win: true });
        let cmp;
        Sc.at(done, () => (cmp = self.compare(ctx, rows, em, cls)));
        let said;
        ctx.after(n * 260 + 200, () => {
          said = KP.voice.say(rightMsg(n));
          T.pose("wow");
          T.hop();
        });
        ctx.score.add();
        ctx.round++;
        const big = ctx.round % 5 === 0;
        if (T.long(ctx.round)) {
          Sc.at(t0, () => {
            if (cmp) cmp.remove();
            self.eat(ctx, b, n, Sc);
          });
          await Sc.wait(t0 + Math.min(130 * n, 700) + 1450, done);
        } else await Sc.wait(done + 1400, done);
        const sess = ctx._session;
        // 앞 말이 끝나길 기다림(최대 ms) — 그사이 나갔으면 false
        const talked = (ms) => Promise.race([said, ctx.wait(ms)]).then(() => ctx._active && ctx._session === sess);
        if (!(await talked(big ? 3000 : 2400))) return; // 보통 판도 "…이쪽이 더 많아요!" 를 다 들은 뒤 다음 문제 (다음 묻는 말에 잘렸음)
        const ok = await ctx.win({ big, msg: big ? "{부름} 세기 대장!" : ["딩동댕!", "맞았어요!", "참 잘했어요!", "멋져요!", "최고예요!"][(ctx.round - 1) % 5], quiet: !big });
        if (ok && (await talked(2000))) self.next(ctx);
      },
    });
    ctx.madeAt = performance.now();
    // 들어오는 장면: 접시마다 과일이 통통(소리 세 번), 사자는 입을 벌리고 폴짝 — 판 시간과 무관한 꾸밈
    list.forEach((_, i) => ctx.after(i * 110 + 360, () => KP.audio.note(KP.audio.SCALE[i * 2], { inst: "marimba", dur: 0.1, vol: 0.09 })));
    ctx.tb.pose("open");
    ctx.tb.hop();
    ctx.after(700, () => ctx.solved || ctx.untell || ctx.tb.pose("wait"));
    let bad = 0;
    btns.forEach((b, i) => !b.dataset.right && b.addEventListener("click", () => ctx.solved || self.tell(ctx, b, list[i], bad++ > 0)));
    ctx.hint(() => btns.find((b) => b.dataset.right), spoken || ask);
  },
});

;

/* ==== js/games/smart/myname.js ==== */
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

;

/* ==== js/games/smart/n100.js ==== */
/* 100까지 숫자 — 위쪽 버튼: [100판] [10씩 세기] [퀴즈] [쓰기]
   - 100판: 1~100 판에서 수를 누르면 크게 보여 주고 "이십삼! 스물셋!" + 십 막대·낱개 블록으로 크기를 보여 줌
   - 10씩 세기: 10, 20, … 100 을 차례로 누르면 십 막대가 하나씩 쌓이며 "십! 이십!…" (고유어도 함께)
   - 퀴즈(단계별 범위 1단계 1~10 / 2단계 1~20 / 3단계 1~50, 몇십 찾기는 10~100) — 만 3~4세에 맞게 작은 수부터
       수 듣고 찾기 · 블록 보고 몇인지 · 다음 수는?(2단계~) · 몇십 찾기(3단계)
   - 10씩 세기 완성은 큰 축하만 하고 열쇠 별·단계에는 넣지 않음(반짝이는 단추만 눌러도 끝나므로)
   - 쓰기: 숫자 쓰기 공책으로 */
"use strict";
KP.game({
  id: "n100",
  icon: "🧮",
  name: "100까지 숫자",
  cat: "study",
  levels: 3,
  score: "⭐",
  setup(ctx) {
    const U = KP.u;
    const self = this;
    ctx.desk = KP.clayDesk(ctx, { who: "elephant" }); // 점토 책상(숫자판·막대는 그대로, 바깥만)
    KP.css("n100", `
      .n1Modes{display:flex;gap:clamp(6px,1.2vw,12px);justify-content:center;padding:10px 10px 6px;flex:0 0 auto;flex-wrap:wrap}
      .n1Mode{font-size:clamp(16px,2.2vw,23px);background:#fff;color:var(--night);border-radius:20px;padding:6px 16px;min-height:64px;display:flex;align-items:center;gap:6px;border:4px solid #fff;box-shadow:0 5px 0 rgba(27,37,80,.18)}
      .n1Mode .e{font-size:1.3em}
      .n1Mode.sel{background:var(--night);border-color:var(--night);color:#fff}
      @media (max-width:560px){.n1Modes{gap:5px;padding:8px 4px 4px;flex-wrap:nowrap}.n1Mode{font-size:14px;padding:3px 9px;min-height:64px;white-space:nowrap}.n1Mode .e{display:none}}
      .n1View{flex:1;min-height:0;display:none;position:relative}
      .n1View.on{display:flex}
      /* 점토 책상 위: 숫자판은 크림색 쟁반에, 글자는 판에, 카드는 두께·그림자 */
      .dkOn .n1Mode{box-shadow:0 5px 0 #dcc7a2,3px 8px 9px rgba(60,35,15,.25)}
      .dkOn .n1Mode.sel{box-shadow:0 5px 0 #0f1738,3px 8px 9px rgba(60,35,15,.25)}
      .dkOn .n1Chart{background:#fff7e3;border-radius:6px;box-shadow:0 0 0 7px #fff7e3,0 7px 0 7px #e2cfae,8px 16px 16px 7px rgba(60,35,15,.3)}
      /* 진행 점: 나무 위에서는 노란 점이 묻혀 크림색 띠 위에 */
      .dkOn .n1Prog{background:#fff7e3;border-radius:999px;padding:4px 8px;box-shadow:0 2px 0 #e2c9a0,2px 4px 6px rgba(60,35,15,.2)}
      .dkOn .n1Prog i{background:#fff}
      .dkOn .n1Prog i.on{background:#ffc83d;box-shadow:inset 0 0 0 2px #e39b00}
      .dkOn .n1N{box-shadow:0 2px 0 #e3d6bd}
      .dkOn .n1Say{background:#fff7e3;border-radius:16px;padding:2px 14px;box-shadow:0 3px 0 #e2c9a0,3px 7px 9px rgba(60,35,15,.22)}
      .dkOn .n1Big,.dkOn .n1Ask,.dkOn .n1Cnt{box-shadow:0 6px 0 #e2cfae,6px 13px 15px rgba(60,35,15,.3)}
      .dkOn .n1Panel .n1Blocks,.dkOn .n1Stack{background:#fff7e3;border-radius:18px;padding:8px 12px;box-shadow:0 3px 0 #e2c9a0,3px 7px 9px rgba(60,35,15,.22)}
      .dkOn .n1Stack:empty{visibility:hidden}
      .dkOn .n1T{box-shadow:0 5px 0 color-mix(in srgb,var(--c) 45%,#fff),4px 10px 10px rgba(60,35,15,.28)}
      /* 100판 */
      .n1Learn{flex:1;min-height:0;display:flex;gap:clamp(10px,2vw,24px);align-items:center;justify-content:center;padding:4px 12px 12px}
      .n1Chart{display:grid;grid-template-columns:repeat(10,1fr);gap:clamp(2px,.45vw,5px);width:min(100%,var(--cw));aspect-ratio:1;flex:0 0 auto}
      .n1N{border-radius:clamp(5px,.8vw,10px);background:#fff;font-size:calc(var(--cw) / 24);line-height:1;color:var(--ink);display:flex;align-items:center;justify-content:center;box-shadow:0 2px 0 #e1e5f0;padding:0}
      .n1N.t{color:#fff;background:var(--c)}
      .n1N.seen{background:color-mix(in srgb,var(--c) 22%,#fff)}
      .n1N.t.seen{background:var(--c)}
      .n1N.on{outline:4px solid var(--star);outline-offset:-1px;transform:scale(1.12);z-index:1;position:relative}
      .n1Panel{flex:1 1 300px;max-width:420px;min-width:0;display:flex;flex-direction:column;align-items:center;gap:10px}
      .n1Big{font-size:clamp(70px,min(11vw,16vh),130px);line-height:1;color:var(--c);background:#fff;border-radius:28px;padding:8px 24px;box-shadow:var(--shadow);min-width:2.2em;text-align:center}
      .n1Say{font-size:clamp(20px,2.6vw,30px);color:var(--ink);text-align:center}
      .n1Say b{color:var(--c);font-weight:400}
      .n1Blocks{display:flex;align-items:flex-end;gap:clamp(4px,.7vw,8px);flex-wrap:wrap;justify-content:center;min-height:clamp(90px,16vh,170px);max-width:100%}
      .n1Ten{display:flex;flex-direction:column;gap:1px;padding:2px;background:color-mix(in srgb,var(--bc) 55%,#000);border-radius:5px;animation:nbPop .35s backwards}
      .n1Ten i,.n1One{display:block;width:clamp(10px,1.4vw,15px);height:clamp(7px,1.25vh,13px);background:var(--bc);border-radius:2px}
      .n1One{width:clamp(14px,1.9vw,20px);height:clamp(14px,1.9vw,20px);border-radius:4px;box-shadow:inset 0 -3px 0 rgba(0,0,0,.15);animation:nbPop .35s backwards}
      .n1Ones{display:grid;grid-template-columns:repeat(5,auto);gap:3px;align-self:flex-end}
      @keyframes nbPop{from{transform:scale(0) translateY(30px)}}
      @media (max-aspect-ratio:1/1){.n1Learn{flex-direction:column}.n1Panel{flex:0 0 auto;max-width:none;width:100%}}
      /* 10씩 세기 */
      .n1Tens{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(10px,2.4vh,22px);padding:4px 12px 14px}
      .n1Stack{display:flex;gap:clamp(5px,1vw,12px);align-items:flex-end;min-height:clamp(110px,22vh,210px)}
      .n1Stack .n1Ten i{width:clamp(14px,2vw,22px);height:clamp(9px,1.7vh,18px)}
      .n1Row{display:grid;grid-template-columns:repeat(10,1fr);gap:clamp(5px,1vw,10px);width:min(100%,900px)}
      @media (max-aspect-ratio:1/1){.n1Row{grid-template-columns:repeat(5,1fr)}}
      .n1T{font-size:clamp(24px,3.4vw,40px);border-radius:18px;background:#fff;color:var(--c);min-height:clamp(64px,8vw,84px);box-shadow:0 5px 0 color-mix(in srgb,var(--c) 45%,#fff);border:3px solid color-mix(in srgb,var(--c) 30%,#fff)}
      .n1T.done{background:var(--c);color:#fff}
      .n1T.next{border-color:var(--star);position:relative;animation:none}
      /* 다음 칸 반짝: 빛을 따로 한 장(::after)에 그려 두고 밝기만 바꿈 (glowLoop, app.css) — 매번 다시 칠하면 저가 태블릿이 버벅임. inset:-3px = 테두리 두께. 예전 glow 의 brightness(1.12)가 빛까지 밝혔으므로 빛 색을 미리 12% 밝게(197,49→221,55) */
      .n1T.next::after{content:"";position:absolute;inset:-3px;border-radius:inherit;pointer-events:none;opacity:0;background:rgba(255,255,255,.1);
        box-shadow:0 0 0 10px rgba(255,221,55,.85),0 0 30px 10px rgba(255,221,55,.6);animation:glowLoop 1.2s ease-in-out infinite}
      /* 퀴즈 */
      .n1Q{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(12px,3vh,28px);padding:4px 12px 18px}
      .n1Ask{font-size:clamp(60px,min(10vw,15vh),120px);line-height:1;background:#fff;border-radius:30px;padding:10px 30px;box-shadow:var(--shadow);color:var(--ocean);display:flex;align-items:center;gap:14px;cursor:pointer}
      .n1Ask.yay{animation:jumpA .5s 2}
      .n1Ask .n1Blocks{min-height:0}
      .n1Q .choice{font-size:clamp(40px,6.4vw,74px);min-width:clamp(96px,14vw,150px);color:var(--ocean)}
      /* 진행 표시 (5문제) */
      .n1Prog{position:absolute;top:6px;left:10px;display:flex;gap:clamp(5px,.8vw,8px);pointer-events:none;z-index:2}
      .n1Prog i{display:block;width:clamp(14px,1.9vw,20px);aspect-ratio:1;border-radius:50%;background:rgba(255,255,255,.8);box-shadow:inset 0 0 0 3px rgba(47,58,102,.16)}
      .n1Prog i.on{background:#ffc83d;box-shadow:0 2px 0 rgba(47,58,102,.18)}
      .n1Prog i.pop{animation:popIn .4s}
      @media (max-width:420px){.n1Prog{top:2px;left:6px;gap:5px}.n1Prog i{width:12px}}
      /* 손가락으로 세기 (1단계): 하나씩 눌러 세고 → 몇 개인지 고르기 */
      .n1Cnt{display:flex;flex-wrap:wrap;justify-content:center;gap:clamp(6px,1.2vw,12px);max-width:min(94vw,760px);background:#fff;border-radius:30px;padding:clamp(8px,1.6vw,16px);box-shadow:var(--shadow)}
      .n1Thing{position:relative;width:clamp(64px,min(9vw,12vh),96px);height:clamp(64px,min(9vw,12vh),96px);font-size:clamp(40px,min(6.4vw,8.5vh),68px);border-radius:20px;background:#f4f6fb;line-height:1;display:flex;align-items:center;justify-content:center;padding:0}
      /* 폰 세로: 세는 칸이 64px 로 작고 아래위가 비어 있었음 → 한 줄 4칸이 들어가는 만큼 크게(390 폭 78px) */
      @media (max-width:560px) and (max-aspect-ratio:1/1){.n1Thing{width:clamp(64px,20vw,84px);height:clamp(64px,20vw,84px);font-size:clamp(40px,13vw,54px)}}
      .n1Thing.on{background:color-mix(in srgb,var(--c) 22%,#fff);box-shadow:inset 0 0 0 3px var(--c)}
      .n1Thing b{position:absolute;top:-6px;right:-6px;min-width:26px;height:26px;border-radius:13px;background:var(--c);color:#fff;font-size:16px;line-height:26px;text-align:center;display:none}
      .n1Thing.on b{display:block}
      .n1Q .qAns.wait{visibility:hidden}
      @media (orientation:portrait) and (max-width:480px){
        .n1Modes{flex-wrap:wrap;gap:6px;padding:6px 4px 4px}
        .n1Mode{font-size:16px;padding:4px 12px;min-height:64px;flex:1 1 auto;justify-content:center;border-width:3px}
        .n1Learn{padding:2px 4px 8px;gap:8px}
        .n1Chart{gap:2px}
        .n1N{font-size:calc(var(--cw) / 21);border-radius:5px}
        .n1Learn{align-items:flex-start;justify-content:flex-start}
        .n1Panel{display:grid;grid-template-columns:auto 1fr;gap:2px 12px;align-items:center;justify-items:center}
        .n1Big{grid-row:1 / 4;font-size:64px;padding:6px 14px;border-radius:20px;min-width:0}
        .n1Panel .n1Say{font-size:20px}
        .n1Blocks{min-height:0;gap:3px}
        .n1Ten i{height:5px;width:9px}
        .n1One{width:12px;height:12px}
      }
      @media (orientation:landscape) and (max-height:500px){
        .n1Body{flex-direction:row}
        .n1Body .n1Modes{flex-direction:column;flex-wrap:nowrap;justify-content:center;gap:6px;padding:4px 2px 4px 6px;width:108px}
        .n1Body .n1Mode{font-size:16px;padding:4px 6px;min-height:64px;justify-content:center;border-width:3px;border-radius:16px}
        .n1Body .n1Mode .e{display:none}
        .n1Learn{padding:4px 8px 4px 4px;gap:10px}
        .n1Chart{gap:2px;aspect-ratio:auto;width:var(--cw);height:var(--ch)}
        .n1N{font-size:calc(var(--ch) / 17);border-radius:4px}
        .n1Panel{gap:6px}
        .n1Big{font-size:clamp(56px,20vh,90px);padding:4px 18px;border-radius:22px}
        .n1Blocks{min-height:0}
      }
    `);
    ctx.CC = ["#ff5b6e", "#ff9f1c", "#e6a700", "#3fbf6a", "#14b8a6", "#2f95f5", "#5b7cfa", "#8a63ee", "#d94fc2", "#ff7452"];
    ctx.colorOf = (n) => ctx.CC[Math.floor((n - 1) / 10) % 10];
    const modes = U.el("div", "n1Modes");
    ctx.bChart = U.btn(KP.ui("board100", "💯") + "100판", "n1Mode");
    ctx.bTens = U.btn(KP.ui("ten", "🔟") + "10씩 세기", "n1Mode");
    ctx.bQuiz = U.btn(KP.ui("quiz", "❓") + "퀴즈", "n1Mode");
    ctx.bWrite = U.btn(KP.ui("write", "📝") + "쓰기", "n1Mode");
    modes.append(ctx.bChart, ctx.bTens, ctx.bQuiz, ctx.bWrite);
    ctx.tap(ctx.bChart, () => self.mode(ctx, "chart"));
    ctx.tap(ctx.bTens, () => self.mode(ctx, "tens"));
    ctx.tap(ctx.bQuiz, () => self.mode(ctx, "quiz"));
    ctx.tap(ctx.bWrite, () => {
      KP.audio.sfx("open");
      KP.nbWant = { id: "nwrite", ch: ctx.cur ? String(ctx.cur) : null, from: { id: "n100", mode: ctx.m, name: "100까지" } };
      KP.open("nwrite");
    });

    // 100판
    ctx.vChart = U.el("div", "n1View");
    const learn = U.el("div", "n1Learn");
    ctx.chart = U.el("div", "n1Chart");
    ctx.panel = U.el("div", "n1Panel");
    learn.append(ctx.chart, ctx.panel);
    ctx.vChart.appendChild(learn);
    ctx.nums = [];
    for (let n = 1; n <= 100; n++) {
      const b = U.btn(String(n), "n1N" + (n % 10 === 0 ? " t" : ""));
      b.style.setProperty("--c", ctx.colorOf(n));
      ctx.tap(b, () => self.show(ctx, n));
      ctx.chart.appendChild(b);
      ctx.nums.push(b);
    }
    // 10씩 세기
    ctx.vTens = U.el("div", "n1View");
    const tens = U.el("div", "n1Tens");
    ctx.tSay = U.el("div", "n1Say");
    ctx.stack = U.el("div", "n1Stack");
    ctx.tRow = U.el("div", "n1Row");
    tens.append(ctx.tSay, ctx.stack, ctx.tRow);
    ctx.vTens.appendChild(tens);
    ctx.tBtns = [];
    for (let t = 1; t <= 10; t++) {
      const b = U.btn(String(t * 10), "n1T");
      b.style.setProperty("--c", ctx.CC[t - 1]);
      ctx.tap(b, () => self.tenTap(ctx, t));
      ctx.tRow.appendChild(b);
      ctx.tBtns.push(b);
    }
    // 퀴즈
    ctx.vQuiz = U.el("div", "n1View");
    ctx.q = U.el("div", "n1Q");
    ctx.vQuiz.appendChild(ctx.q);
    // 5문제 진행 표시 (동그라미 5개가 하나씩 차고 5번째에 큰 축하)
    ctx.prog = U.el("div", "n1Prog", "<i></i><i></i><i></i><i></i><i></i>");
    ctx.vQuiz.appendChild(ctx.prog);
    ctx.body.classList.add("n1Body");
    ctx.body.append(modes, ctx.vChart, ctx.vTens, ctx.vQuiz);
    addEventListener("resize", () => ctx._active && ctx.m === "chart" && self.fit(ctx));
  },
  start(ctx) {
    if (ctx.desk) ctx.desk.crowd.reset(); // 정답 직후 바로 나갔다 오면 구석 친구가 만세 그림으로 남던 것(만세를 푸는 타이머가 나갈 때 지워짐)
    ctx.round = 0;
    ctx.seen = new Set(KP.store.get("n100:seen", []));
    ctx.cur = 0;
    // 쓰기 공책에서 [↩ 100까지]로 돌아옴 → 하던 화면으로
    const back = KP.nbBack;
    KP.nbBack = null;
    if (back && back.id === "n100" && Date.now() - back.at < 10000 && back.mode) return this.mode(ctx, back.mode, true);
    this.mode(ctx, ctx.level === 1 ? "chart" : "quiz", true);
  },
  mode(ctx, m, first) {
    ctx._resetFew(); // 모드를 바꾸면 새 판 — 앞 모드의 '보기 적은 판' 표시를 지움
    ctx.m = m;
    ctx.tok = (ctx.tok || 0) + 1;
    [["chart", ctx.bChart, ctx.vChart], ["tens", ctx.bTens, ctx.vTens], ["quiz", ctx.bQuiz, ctx.vQuiz]].forEach(([k, b, v]) => {
      b.classList.toggle("sel", k === m);
      v.classList.toggle("on", k === m);
    });
    if (!first) KP.audio.sfx("select");
    ctx.hint(null);
    if (m === "chart") {
      this.fit(ctx);
      ctx.nums.forEach((b, i) => b.classList.toggle("seen", ctx.seen.has(i + 1)));
      ctx.say("💯 수를 눌러 봐요! 1부터 100까지!");
      this.show(ctx, ctx.cur || 1, true);
      ctx.hint(() => ctx.nums.find((b, i) => !ctx.seen.has(i + 1)), "수를 눌러 봐요!");
    } else if (m === "tens") {
      ctx.tDone = 0;
      ctx.stack.innerHTML = "";
      ctx.tSay.innerHTML = "10씩 차례로 눌러요!";
      ctx.tBtns.forEach((b, i) => {
        b.classList.remove("done");
        b.classList.toggle("next", i === 0);
      });
      ctx.say("🔟 10, 20, 30… 차례로 눌러요! 막대 하나가 열 개예요.");
      ctx.hint(() => ctx.tBtns[ctx.tDone] || null, "다음 수를 눌러요!");
    } else this.quiz(ctx);
  },
  fit(ctx) {
    const v = ctx.vChart.getBoundingClientRect();
    if (!v.width) return;
    const port = v.height > v.width;
    const phoneP = port && matchMedia("(max-width:480px)").matches;
    const phoneL = !port && matchMedia("(max-height:500px)").matches;
    const cw = port ? Math.min(v.width - (phoneP ? 8 : 24), v.height * 0.62) : Math.min(v.height - (phoneL ? 8 : 20), v.width * (phoneL ? 0.58 : 0.6));
    if (phoneL) {
      const ch = Math.floor(v.height - 8);
      ctx.chart.style.setProperty("--ch", ch + "px");
      ctx.chart.style.setProperty("--cw", Math.max(220, Math.floor(Math.min(v.width - 250, ch * 1.5))) + "px");
      return;
    }
    ctx.chart.style.setProperty("--cw", Math.max(220, Math.floor(cw)) + "px");
  },
  /** 십 막대·낱개 블록 */
  blocks(n, color) {
    const U = KP.u;
    const box = U.el("div", "n1Blocks");
    box.style.setProperty("--bc", color);
    const t = Math.floor(n / 10),
      o = n % 10;
    for (let i = 0; i < t; i++) {
      const bar = U.el("div", "n1Ten", "<i></i>".repeat(10));
      bar.style.animationDelay = i * 60 + "ms";
      box.appendChild(bar);
    }
    if (o) {
      const ones = U.el("div", "n1Ones");
      for (let i = 0; i < o; i++) {
        const c = U.el("span", "n1One");
        c.style.animationDelay = t * 60 + i * 40 + "ms";
        ones.appendChild(c);
      }
      box.appendChild(ones);
    }
    return box;
  },
  show(ctx, n, quiet) {
    const U = KP.u;
    ctx.cur = n;
    ctx.nums.forEach((b, i) => b.classList.toggle("on", i + 1 === n));
    const col = ctx.colorOf(n);
    ctx.panel.style.setProperty("--c", col);
    ctx.panel.innerHTML = "";
    const t = Math.floor(n / 10),
      o = n % 10;
    const big = U.el("div", "n1Big", String(n));
    const say = U.el("div", "n1Say", "<b>" + U.numSino(n) + "</b>" + (n < 100 ? " · " + U.numNative(n) : ""));
    const how = U.el("div", "n1Say", n === 100 ? "십 막대 열 개 = 백!" : (t ? "십 막대 " + t + "개" : "") + (t && o ? " + " : "") + (o ? "하나짜리 " + o + "개" : ""));
    how.style.fontSize = "clamp(15px,1.8vw,20px)";
    ctx.panel.append(big, say, this.blocks(n, col), how);
    if (quiet) return;
    U.replay(big, "pop");
    KP.audio.note(KP.audio.SCALE[(n - 1) % 8], { inst: "marimba", dur: 0.25, vol: 0.22 });
    KP.voice.say(U.numSino(n) + "! " + (n < 100 ? U.numNative(n) + "!" : ""));
    if (!ctx.seen.has(n)) {
      ctx.seen.add(n);
      ctx.nums[n - 1].classList.add("seen");
      KP.store.set("n100:seen", [...ctx.seen]);
    }
  },
  tenTap(ctx, t) {
    const U = KP.u;
    if (t !== ctx.tDone + 1) {
      // 순서가 아니면 다음 수를 알려 줌
      U.replay(ctx.tBtns[t - 1], "wrong");
      KP.audio.sfx("bad");
      KP.voice.say("다음은 " + U.numSino((ctx.tDone + 1) * 10) + "!"); // "다음은 사십!" (자연 음성 조각)
      return;
    }
    ctx.tDone = t;
    const b = ctx.tBtns[t - 1];
    b.classList.add("done");
    b.classList.remove("next");
    if (ctx.tBtns[t]) ctx.tBtns[t].classList.add("next");
    const bar = U.el("div", "n1Ten", "<i></i>".repeat(10));
    bar.style.setProperty("--bc", ctx.CC[t - 1]);
    ctx.stack.appendChild(bar);
    ctx.tSay.innerHTML = "<b style='color:" + ctx.CC[t - 1] + "'>" + U.numSino(t * 10) + "</b>" + (t < 10 ? " · " + U.numNative(t * 10) : "");
    KP.audio.note(KP.audio.SCALE[(t - 1) % 8], { inst: "marimba", dur: 0.3, vol: 0.25 });
    KP.voice.say(U.numSino(t * 10) + "!" + (t < 10 ? " " + U.numNative(t * 10) + "!" : ""));
    if (t === 10) {
      ctx.hint(null);
      const tk = ctx.tok;
      ctx.after(900, async () => {
        if (tk !== ctx.tok) return;
        const talk = KP.voice.say("십이 열 개면 백! 백까지 다 셌어요!");
        ctx.score.add();
        // 반짝이는 다음 단추만 차례로 눌러도 끝나는 놀이 → 열쇠 별·단계·스티커 없이 축하만 (noLevel)
        // ctx.win 을 거쳐야 시간이 끝난 '마지막 판'도 여기서 바로 마무리됨
        await Promise.race([talk, ctx.wait(3500)]);
        if (tk !== ctx.tok || !ctx._active) return;
        const ok = await ctx.win({ noLevel: true, big: true, msg: "백까지 성공!", sticker: false });
        if (ok && ctx._active && ctx.m === "tens" && tk === ctx.tok) this.mode(ctx, "tens", true);
      });
    }
  },
  quiz(ctx) {
    const U = KP.u;
    const lv = ctx.level;
    const max = lv === 1 ? 10 : lv === 2 ? 20 : 50;
    // 1단계는 '손가락으로 세기'(count) 위주 — 하나씩 눌러 세고 몇 개인지 고름(보기 3개 → 열쇠 별 대상)
    const types = lv === 1 ? ["hear", "count", "blocks", "count"] : lv === 2 ? ["hear", "blocks", "next"] : ["hear", "blocks", "next", "tens", "before"];
    let t = U.pick(types);
    if (t === ctx.lastT && types.length > 2) t = U.pick(types.filter((x) => x !== t));
    ctx.lastT = t;
    let n = 1 + U.rand(max);
    if (t === "count") n = 3 + U.rand(7); // 3~9개
    if (t === "tens") n = 10 * (1 + U.rand(10)); // 몇십은 100까지
    if (t === "next") n = Math.min(n, max - 1);
    if (t === "before") n = Math.max(n, 2);
    const answer = t === "next" ? n + 1 : t === "before" ? n - 1 : n;
    // 헷갈리기 쉬운 보기: 십의 자리·일의 자리를 바꾼 수, ±1, ±10
    const cand = new Set();
    const swap = Number(String(answer).split("").reverse().join(""));
    // 다음/앞의 수 문제에서는 화면에 보이는 수(n)는 보기에서 뺌
    const lim = t === "tens" ? 100 : max; // 보기도 그 단계 범위 안에서만
    const ok = (x) => x >= 1 && x <= lim && x !== answer && !((t === "next" || t === "before") && x === n);
    [swap, answer + 1, answer - 1, answer + 10, answer - 10].forEach((x) => ok(x) && cand.add(x));
    if (t === "tens") [answer + 10, answer - 10, answer + 20].forEach((x) => x >= 10 && x <= 100 && x !== answer && cand.add(x));
    while (cand.size < 6) {
      const x = 1 + U.rand(max);
      if (ok(x)) cand.add(x);
    }
    const nOpt = t === "count" ? 3 : lv === 1 ? 2 : lv === 2 ? 3 : 4;
    // 세기: 헷갈리는 보기는 가까운 수 둘 — 정답이 가운데·가장 작은·가장 큰 수가 고르게 (예전엔 늘 ±1 둘이라 정답이 언제나 '가운데 수')
    let near = [];
    if (t === "count") {
      const sets = [[answer - 1, answer + 1], [answer + 1, answer + 2], [answer - 2, answer - 1]].filter((x) => x.every(ok));
      near = sets.length ? U.pick(sets) : [];
    }
    const list = U.shuffle([answer, ...(near.length >= nOpt - 1 ? near.slice(0, nOpt - 1) : U.shuffle([...cand]).slice(0, nOpt - 1))]);
    this.prog(ctx, ctx.round % 5);
    ctx.q.innerHTML = "";
    const ask = U.el("div", "n1Ask");
    const ans = U.el("div", "qAns");
    ctx.q.append(ask, ans);
    let speak, bubble;
    if (t === "hear" || t === "tens") {
      ask.innerHTML = KP.E("👂");
      speak = U.josa(U.numSino(answer), "을/를") + " 찾아요!" + (answer < 100 ? " " + U.numNative(answer) + "!" : "");
      bubble = "🔊 수를 듣고 찾아요!";
    } else if (t === "count") {
      ask.className = "n1Cnt";
      speak = "하나씩 눌러서 세어 봐요!";
      bubble = "👆 하나씩 눌러서 세어 봐요!";
    } else if (t === "blocks") {
      ask.appendChild(this.blocks(answer, ctx.colorOf(answer)));
      speak = "블록이 모두 몇 개일까요? 막대 하나는 열 개!";
      bubble = "🧱 모두 몇 개일까요?";
    } else if (t === "next") {
      ask.innerHTML = n + ' <span style="color:#c9cede">→</span> ?';
      speak = U.numSino(n) + " 다음은 뭘까요?";
      bubble = n + " 다음 수는?";
    } else {
      ask.innerHTML = '? <span style="color:#c9cede">→</span> ' + n;
      speak = U.numSino(n) + " 바로 앞의 수는 뭘까요?";
      bubble = n + " 앞의 수는?";
    }
    ctx.say(bubble, false);
    ctx.instr = speak;
    KP.voice.say(speak);
    if (t !== "count") ctx.tap(ask, () => KP.voice.say(speak));
    const tk = ctx.tok;
    let things = null,
      recount = null;
    if (t === "count") {
      // 하나씩 누르면 "하나, 둘…" — 다 세면 "모두 몇 개예요?" 하고 보기가 나타남
      const em = U.pick(["🍎", "🐥", "⭐", "🍓", "🚗", "🐟", "🎈", "🌼", "🍪", "🦋"]);
      const col = ctx.colorOf(answer);
      let k = 0;
      ans.classList.add("wait");
      things = [];
      // 틀린 수를 고르면 "다시 세어 볼까요?" → 센 표시를 지워 처음부터 다시 셀 수 있게 (보기는 그대로 보임)
      recount = () => {
        if (tk !== ctx.tok || !ask.isConnected || k < answer) return;
        k = 0;
        things.forEach((x) => {
          x.classList.remove("on");
          x.querySelector("b").textContent = "";
        });
        ctx.hint(() => things.find((x) => !x.classList.contains("on")) || btns.find((x) => x.dataset.right), "하나씩 눌러서 세어 봐요!");
      };
      for (let i = 0; i < answer; i++) {
        const b = U.btn(KP.E(em) + "<b></b>", "n1Thing");
        b.style.setProperty("--c", col);
        ctx.tap(b, () => {
          if (b.classList.contains("on")) return U.replay(b, "wig");
          k++;
          b.classList.add("on");
          b.querySelector("b").textContent = k;
          U.replay(b, "pop");
          KP.audio.note(KP.audio.SCALE[(k - 1) % 8], { inst: "marimba", dur: 0.25, vol: 0.25 });
          KP.voice.say(U.NAT[k]);
          if (k < answer) return;
          ctx.after(700, () => {
            if (tk !== ctx.tok || !ask.isConnected) return;
            ans.classList.remove("wait");
            ctx.instr = "모두 몇 개예요?";
            ctx.say("🔢 모두 몇 개예요?", false);
            KP.voice.say("모두 몇 개예요?", { queue: true });
            ctx.hint(() => btns.find((x) => x.dataset.right), "모두 몇 개예요?");
          });
        });
        ask.appendChild(b);
        things.push(b);
      }
    }
    const btns = ctx.choices(ans, list, {
      cls: "num",
      render: (v) => String(v),
      right: (v) => v === answer,
      // 수 읽기 통일(2026-11-28): 개수(세기 판)는 고유어 "이건 셋!", 숫자 글자는 한자어 "이건 삼! 사를 찾아요! 넷!" — 모두 이미 있는 조각
      wrongMsg: (v) => (t === "count" ? "이건 " + U.NAT[v] + "! 다시 세어 볼까요?" : "이건 " + U.numSino(v) + "! " + speak),
      onRight: async (v, b) => {
        U.replay(ask, "yay");
        U.replay(b, "jump");
        KP.audio.sfx("good");
        // 세기 판은 개수(고유어)를 먼저: "일곱! 숫자 7!" (숫자 배우기와 같은 말), 나머지는 "칠! 일곱!"
        const said = KP.voice.say(t === "count" ? U.NAT[answer] + "! 숫자 " + answer + "!" : U.numSino(answer) + "! " + (answer < 100 ? U.numNative(answer) + "!" : ""));
        ctx.score.add();
        ctx.round++;
        this.prog(ctx, ((ctx.round - 1) % 5) + 1, true);
        await Promise.all([ctx.wait(1300), said]); // 정답 말을 끝까지 듣고 칭찬
        if (!ctx._active || tk !== ctx.tok) return; // 그새 탭(100판·10씩 세기)을 바꿨으면 그 화면에서 축하하지 않음
        const bg = ctx.round % 5 === 0;
        const ok = await ctx.win({ big: bg, msg: bg ? "{부름} 숫자 박사!" : ["딩동댕!", "맞았어요!", "참 잘했어요!", "멋져요!", "최고예요!"][(ctx.round - 1) % 5], quiet: !bg });
        if (ok && ctx.m === "quiz" && tk === ctx.tok) this.quiz(ctx);
      },
    });
    if (recount) btns.forEach((b) => !b.dataset.right && b.addEventListener("click", () => ctx.after(400, recount)));
    if (things) ctx.hint(() => things.find((x) => !x.classList.contains("on")) || null, speak);
    else ctx.hint(() => btns.find((x) => x.dataset.right), speak);
  },
  /** 진행 표시: n 개 채움 (pop = 방금 찬 칸 통통) */
  prog(ctx, n, pop) {
    if (!ctx.prog) return;
    [...ctx.prog.children].forEach((d, i) => {
      d.classList.toggle("on", i < n);
      d.classList.remove("pop");
      if (pop && i === n - 1) KP.u.replay(d, "pop");
    });
  },
});

;

/* ==== js/games/smart/numbers.js ==== */
/* 숫자 배우기 — 위쪽 버튼으로 [배우기]/[퀴즈] 전환. (1단계는 배우기로, 2단계부터 퀴즈로 시작)
   배우기: 1~10 카드를 누르면 큰 숫자가 나오고, 숫자만큼 그림이 하나씩 튀어나오며 "하나, 둘, 셋…" 함께 세기.
           큰 숫자의 점선을 손가락으로 따라 써 볼 수 있어요.
   퀴즈 1단계: "삼을 찾아요! 셋!" 1~5 중 3개 / 2단계: 1~10 중 4개 (숫자 글자=한자어+고유어, 그림 묶음=고유어 "셋을 찾아요!")
     · 판 셋 중 하나는 '그림 묶음 고르기': 큰 숫자를 보여 주고 보기가 그림 묶음(●●● 처럼) — 숫자 모양 ↔ 양 잇기
   배우기는 숫자 3개를 보면 퀴즈로 이어 감(예전 5개, 첫 '맞혔다'까지 약 27초 → 약 12초).
   오늘 이미 배우기를 본 아이는 다음에 열면 바로 퀴즈부터(📖 배우기 단추는 그대로)
   퀴즈 3단계: 큰 숫자만큼 사과를 바구니에 담고 ✔ 누르기 (빼기도 가능)
   (2026-12-24) 배우기 첫 화면: 빈칸 대신 숫자 계단(1칸~10칸, 칸을 눌러도 배우기) · 퀴즈: 다시 듣기 카드, 다섯 판에 한 번 '모두 찾기',
     틀린 보기는 흐려지고 숫자마다 점(개수)이 나와 세어 볼 수 있음 · 담기: 3~5개부터 시작해 맞힐수록 9개까지(numbers:mk),
     틀리면 바구니에 빈자리가 보임. 담기 단추·초록 단추를 연달아 눌러도 진짜 틀림은 한 판에 2번까지
     (예전엔 담기 연타 18번 = 틀림 8번으로 1.5초 만에 단계가 내려갔음)
   [쓰기 공책]·[100까지]는 다른 놀이로 가는 버튼 → 한 번 누르면 반짝이며 "한 번 더!", 3초 안에 한 번 더 눌러야 이동
   (글 못 읽는 아이가 아무거나 누르다 갑자기 다른 놀이로 튕기지 않게) */
"use strict";
KP.game({
  id: "numbers",
  icon: "💯",
  name: "숫자 배우기",
  cat: "study",
  levels: 3,
  score: "⭐",
  setup(ctx) {
    const U = KP.u;
    ctx.desk = KP.clayDesk(ctx, { who: "dino" }); // 점토 책상(숫자·막대 색은 그대로, 바깥만)
    KP.css("numbers", `
      .nbModes{display:flex;gap:10px;justify-content:center;padding:8px 10px 6px;flex:0 0 auto;flex-wrap:wrap}
      @media (max-width:560px){.nbModes{gap:5px;padding:8px 4px 4px;flex-wrap:nowrap}.nbMode{font-size:14px !important;padding:3px 9px !important;min-height:64px !important;white-space:nowrap}.nbMode .e{display:none}}
      .nbMode{font-size:clamp(18px,2.4vw,24px);background:rgba(255,255,255,.7);border-radius:999px;padding:8px 22px;min-height:64px;display:flex;align-items:center;gap:8px;border-bottom:5px solid transparent}
      .nbMode .e{font-size:1.4em}
      .nbMode.sel{background:#fff;border-bottom-color:var(--cat);color:var(--cat);box-shadow:var(--shadow)}
      @media (orientation:portrait) and (max-width:480px){.nbModes{flex-wrap:wrap;gap:6px;padding:6px 4px 4px}.nbMode{font-size:16px !important;padding:4px 12px !important;min-height:64px !important;flex:1 1 auto;justify-content:center}}
      .nbMode.glow{animation:glow 1s ease-in-out 3}
      .nbMode.go{opacity:.78}
      .nbMode.go .e{opacity:.8}
      .nbMode.arm{background:#fff;color:var(--cat);box-shadow:0 0 0 4px var(--cat),var(--shadow);opacity:1;animation:nbArm .5s ease-in-out infinite alternate}
      @keyframes nbArm{to{transform:scale(1.07)}}
      .nbView{flex:1;min-height:0;display:none;flex-direction:column}
      .nbView.on{display:flex}
      /* 점토 책상 위: 세는 물건은 무늬 없는 크림색 판에, 카드·단추는 두께·그림자 */
      .dkOn .nbMode{background:#fff7e3;box-shadow:0 4px 0 #dcc7a2,3px 8px 9px rgba(60,35,15,.25)}
      .dkOn .nbMode.sel{background:#fff;box-shadow:3px 8px 9px rgba(60,35,15,.25)}
      .dkOn .nbMode.arm{box-shadow:0 0 0 4px var(--cat),3px 8px 9px rgba(60,35,15,.25)}
      .dkOn .nbBig,.dkOn .nbTarget,.dkOn .nbAsk{box-shadow:0 6px 0 #e2cfae,6px 13px 15px rgba(60,35,15,.3)}
      .dkOn .nbObjs{background:#fff7e3;border-radius:26px;padding:10px;box-shadow:0 5px 0 #e2c9a0,5px 11px 13px rgba(60,35,15,.26)}
      .dkOn .nbObjs:empty{background:none;box-shadow:none}
      @media (max-aspect-ratio:1/1){.dkOn .nbObjs{align-self:stretch;margin:0 10px}}
      .dkOn .nbCard{box-shadow:0 6px 0 color-mix(in srgb,var(--c) 65%,#000),5px 12px 12px rgba(60,35,15,.3)}
      .dkOn .nbCard:active,.dkOn .nbCard.on{box-shadow:0 2px 0 color-mix(in srgb,var(--c) 65%,#000),2px 4px 5px rgba(60,35,15,.3)}
      .dkOn .nbStep i{box-shadow:inset 0 -3px 0 rgba(0,0,0,.12),2px 3px 3px rgba(60,35,15,.22)}
      .dkOn .nbAdd,.dkOn .nbOk{box-shadow:0 7px 0 #dcc7a2,5px 13px 13px rgba(60,35,15,.3)}
      .dkOn .nbOk{box-shadow:0 7px 0 #1f8a4c,5px 13px 13px rgba(60,35,15,.3)}
      .nbShow{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;gap:clamp(10px,3vw,40px);padding:4px 12px}
      @media (max-aspect-ratio:1/1){.nbShow{flex-direction:column}}
      .nbBig{position:relative;flex:0 0 auto;width:var(--nb);height:var(--nb);background:#fff;border-radius:30px;box-shadow:var(--shadow)}
      .nbBig svg,.nbBig canvas{position:absolute;inset:0;width:100%;height:100%}
      .nbBig canvas{touch-action:none}
      .nbBig text{font-family:var(--font);font-size:92px;text-anchor:middle;dominant-baseline:central;fill:#fff3d6;stroke:#ffb020;stroke-width:3;stroke-dasharray:7 6;stroke-linecap:round}
      .nbBig.two text{font-size:72px}
      .nbPen{position:absolute;right:8px;bottom:6px;font-size:clamp(14px,1.8vw,18px);color:var(--ink2);display:flex;align-items:center;gap:4px;pointer-events:none}
      .nbBig.pop{animation:popIn .35s}
      .nbObjs{flex:1 1 auto;min-width:0;max-width:560px;min-height:clamp(90px,16vh,200px);display:flex;flex-wrap:wrap;align-content:center;justify-content:center;gap:clamp(4px,1vw,10px)}
      .nbObj{position:relative;font-size:var(--os);line-height:1;animation:nbPop .45s cubic-bezier(.2,1.6,.4,1)}
      @keyframes nbPop{from{transform:scale(0) translateY(40px)}}
      .nbObj b{position:absolute;right:-6px;top:-8px;font-size:18px;min-width:26px;height:26px;border-radius:13px;background:var(--coral);color:#fff;font-weight:400;display:flex;align-items:center;justify-content:center}
      /* 숫자 계단 (배우기 첫 화면): 숫자 카드와 같은 열·같은 색, 1칸부터 10칸까지 */
      .nbStairs{flex:1;min-height:0;display:grid;grid-template-columns:repeat(10,1fr);grid-template-rows:minmax(0,1fr);gap:clamp(6px,1vw,10px);padding:4px 12px 2px}
      .nbView.count .nbStairs,.nbView:not(.count) .nbShow{display:none}
      .nbStep{display:grid;grid-template-rows:repeat(11,minmax(0,1fr));gap:clamp(2px,.5vh,5px);min-width:0;padding:0;background:none;animation:itemIn .35s backwards;animation-delay:calc(var(--i)*50ms)}
      .nbStep i{display:block;border-radius:clamp(4px,1vh,10px);background:var(--c);box-shadow:inset 0 -3px 0 rgba(0,0,0,.12)}
      .nbStep .e{align-self:end;justify-self:center;font-size:min(4.6vh,5vw);line-height:1}
      .nbStep:active{transform:translateY(3px)}
      /* 세로 화면: 숫자 카드처럼 다섯 칸씩 두 줄 (열 칸이면 폰에서 한 칸이 31px 라 누르기 어려움) */
      @media (max-aspect-ratio:1/1){.nbStairs{grid-template-columns:repeat(5,1fr);grid-template-rows:minmax(0,1fr) minmax(0,1.7fr);gap:12px 5px;padding:10px 8px 6px}.nbStep:nth-child(-n+5){grid-template-rows:repeat(6,minmax(0,1fr))}.nbStep .e{font-size:min(3.4vh,9vw)}}
      .nbCards{flex:0 0 auto;display:grid;grid-template-columns:repeat(10,1fr);gap:clamp(6px,1vw,10px);padding:6px 12px 16px}
      @media (max-aspect-ratio:1/1){.nbCards{grid-template-columns:repeat(5,1fr);gap:5px;padding:6px 8px 14px}}
      .nbCard{font-size:clamp(34px,4.6vw,52px);color:#fff;border-radius:22px;min-height:clamp(72px,9vw,96px);background:var(--c);box-shadow:0 6px 0 color-mix(in srgb,var(--c) 65%,#000);animation:itemIn .35s backwards;animation-delay:calc(var(--i)*40ms);text-shadow:0 2px 0 rgba(0,0,0,.15)}
      .nbCard:active,.nbCard.on{transform:translateY(4px);box-shadow:0 2px 0 color-mix(in srgb,var(--c) 65%,#000)}
      .nbCard.seen::after{content:"";position:absolute;top:6px;right:8px;width:10px;height:10px;border-radius:50%;background:#fff}
      .nbCard{position:relative}
      .nbQ{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(10px,2.4vh,24px);padding:4px 12px 18px}
      .nbQ .qAns{padding:0}
      .nbQ .choice{font-size:clamp(52px,8vw,90px);min-width:clamp(96px,14vw,150px);min-height:clamp(96px,14vw,150px)}
      .nbMake{display:flex;align-items:center;gap:clamp(12px,3vw,40px)}
      @media (max-aspect-ratio:1/1){.nbMake{flex-direction:column;gap:62px}}
      .nbTarget{font-size:clamp(80px,12vw,140px);line-height:1;color:var(--ocean);background:#fff;border-radius:30px;padding:6px 30px;box-shadow:var(--shadow)}
      .nbBasket{position:relative;width:clamp(260px,40vw,460px);min-height:clamp(120px,20vh,190px);background:#f7d9a8;border-radius:16px 16px 60px 60px;
        border:6px solid #d79b4f;box-shadow:inset 0 -10px 0 rgba(0,0,0,.08);display:flex;flex-wrap:wrap;align-content:flex-end;justify-content:center;gap:2px;padding:10px 10px 16px}
      .nbBasket::before{content:"";position:absolute;left:12%;right:12%;top:-50px;height:60px;border:7px solid #d79b4f;border-bottom:none;border-radius:120px 120px 0 0;pointer-events:none}
      .nbBasket .nbG{font-size:clamp(40px,5.4vw,58px);line-height:1;padding:2px;opacity:.26;filter:grayscale(.7)}
      .nbBasket .nbA.over{animation:wig .4s 3}
      .nbOk.ready{animation:nbArm .5s ease-in-out infinite alternate}
      /* 다시 듣기 카드 */
      .nbAsk{font-size:clamp(44px,min(7vw,10vh),80px);line-height:1;background:#fff;border-radius:28px;padding:8px 30px;min-height:72px;box-shadow:var(--shadow);display:flex;align-items:center}
      .nbAsk:active{transform:translateY(4px)}
      @media (max-height:500px){.nbAsk{font-size:40px;min-height:64px;padding:4px 24px}}
      .choice.nbOut{opacity:.38;pointer-events:none;transition:opacity .3s .6s}
      /* 틀린 뒤 도움: 숫자 아래 점(개수) */
      .nbDots{position:absolute;left:6px;right:6px;bottom:7px;display:grid;grid-template-columns:repeat(var(--dc),auto);justify-content:center;gap:3px;pointer-events:none;animation:popIn .3s}
      .nbDots i{display:block;width:clamp(8px,1vw,12px);aspect-ratio:1;border-radius:50%;background:var(--coral)}
      .nbQ .choice{position:relative}
      .nbQ .choice.num.dots{padding-bottom:clamp(26px,3vw,36px)}
      .nbTag{position:absolute;right:-8px;top:-10px;min-width:40px;height:40px;border-radius:20px;background:var(--coral);color:#fff;font-size:26px;display:flex;align-items:center;justify-content:center;animation:popIn .3s}
      /* 폰 가로(낮은 화면): 손잡이가 위 모드 단추 줄을 덮지 않게 낮추고 위 여백 확보 */
      @media (max-height:500px){.nbBasket::before{top:-26px;height:32px;border-width:6px}.nbQ{padding-top:30px}}
      .nbBasket .nbA{font-size:clamp(40px,5.4vw,58px);line-height:1;padding:2px;animation:nbPop .35s}
      .nbBasket .nbA b{display:none}
      .nbTools{display:flex;gap:clamp(14px,3vw,30px);align-items:center}
      .nbAdd,.nbOk{font-size:clamp(46px,6vw,64px);border-radius:28px;padding:10px 22px;min-width:110px;min-height:96px;display:flex;align-items:center;justify-content:center;gap:4px;background:#fff;box-shadow:0 7px 0 rgba(47,58,102,.14)}
      .nbAdd span{font-size:.7em;color:var(--grass)}
      .nbOk{background:var(--grass);box-shadow:0 7px 0 #1f8a4c}
      .nbAdd:active,.nbOk:active{transform:translateY(5px)}
      .nbGrpQ{display:flex;flex-direction:column;align-items:center;gap:clamp(8px,2vh,20px)}
      .nbGrpQ .nbTarget{font-size:clamp(64px,min(10vw,13vh),120px);padding:8px 26px 2px}
      .nbQ .choice.nbGrp{min-width:clamp(96px,14vw,150px);min-height:clamp(96px,14vw,150px);padding:8px;display:grid;grid-template-columns:repeat(var(--gc),auto);align-content:center;justify-content:center;gap:2px;font-size:var(--ge)}
      .nbGrp .e{display:block;line-height:1}
      @media (max-height:500px){.nbGrpQ{flex-direction:row;gap:24px}.nbQ .choice.nbGrp{min-width:96px;min-height:96px}}
      .nbChk{display:block;width:.42em;height:.8em;border:solid #fff;border-width:0 .16em .16em 0;border-radius:4px;transform:rotate(45deg) translate(-.06em,-.08em)}
    `);
    ctx.THINGS = [["🍎", "사과"], ["🐥", "병아리"], ["⭐", "별"], ["🍓", "딸기"], ["🚗", "자동차"], ["🐟", "물고기"], ["🎈", "풍선"], ["🌼", "꽃"], ["🍪", "쿠키"], ["🦋", "나비"]];
    ctx.CC = ["#ff5b6e", "#ff9f1c", "#f5b800", "#3fbf6a", "#14b8a6", "#2f95f5", "#5b7cfa", "#8a63ee", "#d94fc2", "#ff7452"];
    // 모드 버튼
    const modes = U.el("div", "nbModes");
    ctx.bLearn = U.btn(KP.ui("learn", "📖") + "배우기", "nbMode");
    ctx.bQuiz = U.btn(KP.ui("quiz", "❓") + "퀴즈", "nbMode");
    ctx.bWrite = U.btn(KP.ui("write", "📝") + "쓰기 공책", "nbMode go");
    ctx.b100 = U.btn(KP.ui("abacus", "🧮") + "100까지", "nbMode go");
    modes.append(ctx.bLearn, ctx.bQuiz, ctx.bWrite, ctx.b100);
    // 다른 놀이로 가는 버튼: 두 번 눌러야 이동 (첫 번째는 반짝 + "쓰기 공책! 한 번 더!")
    let armed = null,
      armT = null;
    const disarm = () => {
      if (armed) armed.classList.remove("arm");
      armed = null;
      if (armT) ctx.cancel(armT);
      armT = null;
    };
    ctx.disarm = disarm;
    const twice = (b, say, go) =>
      ctx.tap(b, () => {
        if (armed === b) {
          disarm();
          KP.audio.sfx("open");
          return go();
        }
        disarm();
        armed = b;
        b.classList.add("arm");
        KP.audio.sfx("tap");
        KP.voice.say(say);
        armT = ctx.after(3000, disarm);
      });
    twice(ctx.bWrite, "쓰기 공책! 한 번 더!", () => {
      if (ctx.lastN != null) KP.nbWant = { id: "nwrite", ch: String(ctx.lastN), from: { id: "numbers", mode: ctx.m, name: "숫자 배우기" } };
      else KP.nbWant = { id: "nwrite", ch: null, from: { id: "numbers", mode: ctx.m, name: "숫자 배우기" } };
      KP.open("nwrite");
    });
    twice(ctx.b100, "1부터 100까지! 한 번 더!", () => KP.open("n100"));
    ctx.tap(ctx.bLearn, () => this.mode(ctx, "learn"));
    ctx.tap(ctx.bQuiz, () => this.mode(ctx, "quiz"));
    // 배우기 화면
    ctx.vLearn = U.el("div", "nbView");
    ctx.show = U.el("div", "nbShow");
    ctx.big = U.el("div", "nbBig");
    ctx.objs = U.el("div", "nbObjs");
    ctx.show.append(ctx.big, ctx.objs);
    ctx.cards = U.el("div", "nbCards");
    // 숫자 계단: 한 줄이 숫자 하나 — 눌러도 그 숫자 배우기
    ctx.stairs = U.el("div", "nbStairs");
    for (let n = 1; n <= 10; n++) {
      const s = U.btn("", "nbStep");
      s.style.setProperty("--c", ctx.CC[n - 1]);
      s.style.setProperty("--i", n);
      s.innerHTML = KP.E(ctx.THINGS[n - 1][0]) + "<i></i>".repeat(n);
      // 아래에서부터 쌓음 (음수 줄 번호 = 끝에서 세기): 블록 1~n, 그 위에 그림 친구
      [...s.children].forEach((e, k) => (e.style.gridRow = -((k || n + 1) + 1)));
      ctx.tap(s, () => this.learn(ctx, n));
      ctx.stairs.appendChild(s);
    }
    ctx.vLearn.append(ctx.stairs, ctx.show, ctx.cards);
    ctx.cardEls = [];
    for (let n = 1; n <= 10; n++) {
      const c = U.btn(String(n), "nbCard");
      c.style.setProperty("--c", ctx.CC[n - 1]);
      c.style.setProperty("--i", n);
      ctx.tap(c, () => this.learn(ctx, n));
      ctx.cards.appendChild(c);
      ctx.cardEls.push(c);
    }
    // 퀴즈 화면
    ctx.vQuiz = U.el("div", "nbView");
    ctx.q = U.el("div", "nbQ");
    ctx.vQuiz.appendChild(ctx.q);
    ctx.body.append(modes, ctx.vLearn, ctx.vQuiz);
    // 따라 쓰기 캔버스
    this.setupTrace(ctx);
  },
  setupTrace(ctx) {
    const U = KP.u;
    const cv = (ctx.cv = document.createElement("canvas"));
    const g = (ctx.g = cv.getContext("2d"));
    let last = null,
      pid = null; // 쓰고 있는 손가락 (다른 손가락·손바닥은 무시)
    const pos = (e) => {
      const r = cv.getBoundingClientRect();
      return { x: (e.clientX - r.left) * (cv.width / r.width), y: (e.clientY - r.top) * (cv.height / r.height) };
    };
    cv.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      KP.audio.unlock();
      if (last) return;
      try {
        cv.setPointerCapture(e.pointerId);
      } catch (_) {}
      pid = e.pointerId;
      last = pos(e);
      ctx.hue = (ctx.hue || 0) + 40;
    });
    cv.addEventListener("pointermove", (e) => {
      if (!last || e.pointerId !== pid) return;
      const p = pos(e);
      g.strokeStyle = "hsl(" + ctx.hue + ",85%,55%)";
      g.lineWidth = cv.width * 0.06;
      g.lineCap = g.lineJoin = "round";
      g.beginPath();
      g.moveTo(last.x, last.y);
      g.lineTo(p.x, p.y);
      g.stroke();
      if (U.dist(last.x, last.y, p.x, p.y) > 2 && Math.random() < 0.25) KP.audio.sfx("rub");
      last = p;
    });
    const end = (e) => {
      if (e.pointerId === pid) last = null;
    };
    cv.addEventListener("pointerup", end);
    cv.addEventListener("pointercancel", end);
  },
  start(ctx) {
    if (ctx.desk) ctx.desk.crowd.reset(); // 정답 직후 바로 나갔다 오면 구석 친구가 만세 그림으로 남던 것(만세를 푸는 타이머가 나갈 때 지워짐)
    ctx.round = 0;
    ctx.qn = 0; // 퀴즈 판 수 (그림 묶음 판 고르기)
    ctx.seen = new Set();
    ctx.suggested = false;
    // 쓰기 공책에서 [↩ 숫자 배우기]로 돌아옴 → 하던 화면으로
    const back = KP.nbBack;
    KP.nbBack = null;
    if (back && back.id === "numbers" && Date.now() - back.at < 10000 && back.mode) return this.mode(ctx, back.mode, true);
    // 1단계는 배우기로 시작 — 오늘 이미 배우기를 보고 퀴즈로 넘어간 아이는 바로 퀴즈부터(한국 날짜 기준)
    const today = KP.gate && KP.gate.today ? KP.gate.today() : "";
    const learned = today && KP.store.get("numbers:learned", "") === today;
    this.mode(ctx, ctx.level === 1 && !learned ? "learn" : "quiz", true);
  },
  mode(ctx, m, first) {
    ctx._resetFew(); // 모드를 바꾸면 새 판 — 앞 모드의 '보기 적은 판' 표시를 지움
    if (ctx.disarm) ctx.disarm();
    ctx.m = m;
    ctx.token = (ctx.token || 0) + 1; // 세던 중이면 멈추기
    ctx.bLearn.classList.toggle("sel", m === "learn");
    ctx.bQuiz.classList.toggle("sel", m === "quiz");
    ctx.vLearn.classList.toggle("on", m === "learn");
    ctx.vQuiz.classList.toggle("on", m === "quiz");
    if (!first) KP.audio.sfx("select");
    ctx.hint(null);
    if (m === "learn") {
      ctx.say("🔢 숫자를 눌러 봐요! 같이 세어 봐요!");
      ctx.big.innerHTML = "";
      ctx.objs.innerHTML = "";
      ctx.vLearn.classList.remove("count"); // 숫자 계단부터
      ctx.cardEls.forEach((c) => c.classList.remove("on"));
      ctx.cardEls.forEach((c) => c.classList.toggle("seen", ctx.seen.has(+c.textContent)));
      ctx.hint(() => ctx.cardEls.find((c) => !ctx.seen.has(+c.textContent)), "숫자를 눌러 봐요!");
    } else this.quiz(ctx);
  },
  /* ---------------- 배우기 ---------------- */
  learn(ctx, n) {
    if (ctx.disarm) ctx.disarm();
    ctx.lastN = n;
    const U = KP.u,
      A = KP.audio;
    ctx.token = (ctx.token || 0) + 1;
    const tk = ctx.token;
    ctx.cardEls.forEach((c, i) => c.classList.toggle("on", i === n - 1));
    ctx.seen.add(n);
    ctx.cardEls[n - 1].classList.add("seen");
    ctx.vLearn.classList.add("count"); // 계단 → 큰 숫자 (크기를 재기 전에)
    const portrait = innerHeight > innerWidth;
    let nb = portrait ? Math.min(innerWidth * 0.5, innerHeight * 0.24) : Math.min(innerWidth * 0.26, innerHeight * 0.44);
    // 낮은 가로 화면(폰 가로): 큰 숫자가 위 단추 줄·아래 숫자 카드 줄을 덮지 않게 무대 남은 높이로 제한
    const room = ctx.show.clientHeight - 12;
    if (!portrait && room > 60) nb = Math.min(nb, room);
    // 세로 작은 폰(360×640): 아래 그림 줄(최소 높이 16vh)을 빼고 남는 만큼만
    if (portrait && room > 160) nb = Math.min(nb, room - Math.max(90, innerHeight * 0.16) - 14);
    ctx.big.style.setProperty("--nb", Math.round(nb) + "px");
    ctx.big.className = "nbBig" + (n === 10 ? " two" : "");
    ctx.big.innerHTML = '<svg viewBox="0 0 120 120"><text x="60" y="64">' + n + "</text></svg>";
    ctx.big.appendChild(ctx.cv);
    ctx.big.appendChild(U.el("span", "nbPen", KP.E("✏️") + "따라 써요"));
    ctx.cv.width = ctx.cv.height = Math.round(nb * Math.min(devicePixelRatio || 1, 2));
    U.replay(ctx.big, "pop");
    A.note(A.SCALE[n - 1], { inst: "bell", dur: 0.5, vol: 0.3 });
    let said = KP.voice.say("숫자 " + n + "!");
    // 사물 하나씩
    const [em, name] = ctx.THINGS[(n - 1) % ctx.THINGS.length];
    ctx.objs.innerHTML = "";
    const os = portrait ? (n <= 4 ? 70 : n <= 6 ? 58 : 52) : n <= 5 ? 84 : 66;
    ctx.objs.style.setProperty("--os", os + "px");
    // 하나씩 세기: 앞 숫자 말이 끝난 뒤 다음 (예전엔 0.62초마다 — "여덟"이 "아홉"에 잘림)
    // 말 끝 소식은 글자 수 어림으로 먼저 올 수 있음(음성을 처음 받아 늦게 시작할 때) → 소리가 실제로 끝날 때까지 조금 더(최대 1.5초) 기다림
    const quiet = async () => {
      for (let k = 0; k < 15 && KP.voice.busy(); k++) await ctx.wait(100);
    };
    (async () => {
      await ctx.wait(700);
      for (let i = 1; i <= n; i++) {
        await Promise.all([ctx.wait(620), said]);
        await quiet();
        if (!ctx._active || ctx.token !== tk) return;
        const o = U.el("span", "nbObj", KP.E(em) + "<b>" + i + "</b>");
        ctx.objs.appendChild(o);
        A.note(A.SCALE[i - 1], { inst: "marimba", dur: 0.35, vol: 0.28 });
        said = KP.voice.say(U.NAT[i]);
      }
      await Promise.all([ctx.wait(700), said]);
      await quiet();
      if (!ctx._active || ctx.token !== tk) return;
      const sum = KP.voice.say(name + " " + U.NAT[n] + "! 숫자 " + n + "!");
      // 다 세고 그 말이 끝난 뒤에 '다른 숫자' 손가락 — 세는 동안(8~10은 8초 넘게 걸림) 손가락 안내 말이 세는 말을 자르지 않게
      Promise.race([sum, ctx.wait(4000)]).then(() => ctx.wait(1200)).then(() => {
        if (ctx._active && ctx.m === "learn" && ctx.token === tk) ctx.hint(() => ctx.cardEls.find((c) => !ctx.seen.has(+c.textContent)) || null, "다른 숫자도 눌러 봐요!");
      });
      ctx.objs.querySelectorAll(".nbObj").forEach((o, i) => ctx.after(i * 60, () => U.replay(o, "jump")));
      if (ctx.seen.size >= 3 && !ctx.suggested) {
        ctx.suggested = true;
        // 숫자 3개를 봤으면 퀴즈로 자연스럽게 이어 가기 (그사이 다른 카드를 누르면 배우기 계속) — 예전 5개·2.2초 뒤
        if (KP.gate && KP.gate.today) KP.store.set("numbers:learned", KP.gate.today());
        // 방금 센 말("사과 하나! 숫자 1!")이 끝난 뒤에 퀴즈 권유 — 예전엔 1초 뒤 바로 말해 앞 말이 잘릴 수 있었음
        Promise.all([Promise.race([sum, ctx.wait(4000)]), ctx.wait(1000)]).then(quiet).then(async () => {
          if (!ctx._active || ctx.m !== "learn" || ctx.token !== tk) return;
          U.replay(ctx.bQuiz, "glow");
          await Promise.race([KP.voice.say("우와, 숫자 박사! 퀴즈도 해 볼까요?"), ctx.wait(3500)]);
          await ctx.wait(700);
          if (ctx._active && ctx.m === "learn" && ctx.token === tk) this.mode(ctx, "quiz");
        });
      }
    })();
    ctx.hint(null); // 세는 동안에는 손가락 안내를 쉼 (다 센 뒤 위에서 다시 검)
  },
  /* ---------------- 퀴즈 ---------------- */
  quiz(ctx) {
    const U = KP.u,
      A = KP.audio;
    const lv = ctx.level;
    const self = this;
    ctx.q.innerHTML = "";
    if (lv < 3) {
      ctx.qn = (ctx.qn || 0) + 1;
      if (ctx.qn % 5 === 2 && KP.letterHunt) return this.hunt(ctx); // 다섯 판에 한 번 '모두 찾기'
      // 판 셋 중 하나: 큰 숫자 보고 그림 묶음 고르기 (2단계는 묶음이 너무 작아지지 않게 1~6)
      const grp = ctx.qn % 3 === 0;
      const tk = ctx.token; // 배우기로 바꾸면 달라짐
      const hi = lv === 1 ? 5 : grp ? 6 : 10;
      const nC = lv === 1 ? 3 : 4;
      let t = 1 + U.rand(hi);
      if (t === ctx.lastT) t = (t % hi) + 1;
      ctx.lastT = t;
      const opts = new Set([t]);
      while (opts.size < nC) opts.add(1 + U.rand(hi));
      // 수 읽기 통일(2026-11-28, 100까지 숫자와 같게): 숫자 글자를 고르는 판은 한자어 + 고유어 "삼을 찾아요! 셋!",
      // 그림 묶음(개수)을 고르는 판은 고유어 "셋을 찾아요!"
      const ask = grp ? U.josa(U.NAT[t], "을/를") + " 찾아요!" : U.josa(U.numSino(t), "을/를") + " 찾아요! " + U.NAT[t] + "!";
      ctx.say("🔢 " + ask);
      let solved = false;
      const box = U.el("div", "qAns");
      const [gem] = ctx.THINGS[ctx.qn % ctx.THINGS.length];
      if (grp) {
        const gq = U.el("div", "nbGrpQ");
        gq.append(U.el("div", "nbTarget", String(t)), box);
        ctx.q.appendChild(gq);
      } else {
        const ear = U.btn(KP.E("🔊"), "nbAsk"); // 다시 듣기
        ctx.tap(ear, () => !solved && (U.replay(ear, "pop"), KP.voice.say(ask)));
        ctx.q.append(ear, box);
      }
      const btns = ctx.choices(box, U.shuffle([...opts]), {
        cls: grp ? "nbGrp" : "num",
        render: (v) => (grp ? KP.E(gem).repeat(v) : String(v)),
        right: (v) => v === t,
        // "이건 둘! 셋을 찾아요!"(그림 묶음) / "이건 이! 삼을 찾아요! 셋!"(숫자 글자) — 모두 자연 음성 조각
        wrongMsg: (v) => "이건 " + (grp ? U.NAT[v] : U.numSino(v)) + "! " + ask,
        onRight: async (v, b) => {
          solved = true;
          U.replay(b, "jump");
          A.sfx("good");
          KP.voice.say(U.NAT[v] + "! 숫자 " + v + "!");
          await this.done(ctx, "숫자 " + v + "!");
        },
      });
      if (grp)
        btns.forEach((b) => {
          const n = b.childElementCount; // 묶음 그림 수
          b.style.setProperty("--gc", n <= 3 ? n : n === 4 ? 2 : 3);
          b.style.setProperty("--ge", n <= 2 ? "clamp(34px,4.6vw,52px)" : n <= 4 ? "clamp(28px,3.6vw,42px)" : "clamp(24px,3vw,36px)");
        });
      // 틀리면: 그 보기는 흐려지고(다시 못 누름), 숫자마다 점이 나와 세어서 찾을 수 있음 / 그림 묶음은 몇 개였는지 숫자표
      btns.forEach((b, i) => {
        b.dataset.v = b.textContent;
        if (!b.dataset.right)
          b.addEventListener("click", () => {
            if (b.classList.contains("nbOut")) return;
            b.classList.add("nbOut");
            if (grp) b.appendChild(U.el("span", "nbTag", String(b.querySelectorAll(".e").length)));
            else
              ctx.after(500, () => {
                if (solved || tk !== ctx.token) return;
                btns.forEach((x) => {
                  if (x.classList.contains("dots")) return;
                  x.classList.add("dots");
                  const d = U.el("span", "nbDots", "<i></i>".repeat(+x.dataset.v));
                  d.style.setProperty("--dc", Math.min(5, +x.dataset.v)); // 다섯 개씩 한 줄
                  x.appendChild(d);
                });
              });
          });
      });
      ctx.hint(() => btns.find((b) => b.dataset.right), ask);
      return;
    }
    // 3단계: 숫자만큼 담기 (관형사: 한/두/세/네 개)
    const CNT = ["하나도 없는", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉", "열"];
    // 처음엔 3~5개, 세 번 맞히면 7개까지, 여섯 번 맞히면 9개까지 (만 3~4세는 5개를 넘으면 세다가 놓침)
    const mk = +KP.store.get("numbers:mk", 0) || 0;
    const top = mk < 3 ? 5 : mk < 6 ? 7 : 9;
    let t = 3 + U.rand(top - 2);
    if (t === ctx.lastT) t = t === top ? 3 : t + 1;
    ctx.lastT = t;
    // 동물(병아리)은 "개"로 세면 틀린 말("병아리 세 개") → 물건만 (2026-12-25 글 교정)
    const [em, name] = U.pick([0, 2, 3, 8].map((i) => ctx.THINGS[i]));
    const nat = (a, b) => (KP.voice._natUrls && KP.voice._natUrls(a) ? a : b); // 자연 음성이 없으면 "딸기! …" 조각으로
    const ask = nat(U.josa(name, "을/를") + " " + CNT[t] + " 개 담아요! 다 담으면 초록 ✅ 버튼을 눌러요!", name + "! " + CNT[t] + " 개 담아요! 다 담으면 초록 ✅ 버튼을 눌러요!");
    ctx.say("🧺 " + ask);
    const wrap = U.el("div", "nbMake");
    const tg = U.el("div", "nbTarget", String(t));
    const basket = U.el("div", "nbBasket");
    wrap.append(tg, basket);
    const tools = U.el("div", "nbTools");
    const add = U.btn(KP.E(em) + "<span>+</span>", "nbAdd");
    const ok = U.btn('<span class="nbChk"></span>', "nbOk");
    tools.append(add, ok);
    ctx.q.append(wrap, tools);
    let cnt = 0,
      busy = false,
      help = false, // 틀린 뒤: 바구니에 남은 빈자리를 흐리게 보여 줌
      slips = 0,
      slipAt = 0;
    // 진짜 틀림은 한 판에 2번까지, 1.5초 안에 이어 누른 것은 한 번으로 (초록 단추 연타로 단계가 뚝 떨어지지 않게)
    const slip = (msg) => {
      const now = Date.now();
      const soft = slips >= 2 || now - slipAt < 1500;
      slipAt = now;
      if (!soft) slips++;
      ctx.miss(ok, msg, { soft });
      help = true;
      mark();
      hint();
    };
    const mark = () => {
      if (help) {
        basket.querySelectorAll(".nbG").forEach((x) => x.remove());
        for (let i = cnt; i < t; i++) basket.appendChild(U.el("span", "nbG", KP.E(em)));
        ok.classList.toggle("ready", cnt === t);
      }
      if (cnt < t) add.dataset.right = "1";
      else delete add.dataset.right;
      if (cnt === t) ok.dataset.right = "1";
      else delete ok.dataset.right;
    };
    let fullAt = 0;
    const say = () => KP.voice.say(U.NAT[cnt] || "영");
    ctx.fast(add, () => {
      if (busy) return;
      if (cnt >= 10) {
        // 가득 참은 틀린 게 아니라 알려 주기만
        U.replay(basket, "wig");
        if (Date.now() - fullAt > 1800) (fullAt = Date.now()), A.sfx("boing"), KP.voice.say("바구니가 꽉 찼어요! 바구니에서 눌러서 빼요!");
        return;
      }
      cnt++;
      const a = U.el("button", "nbA", KP.E(em));
      ctx.fast(a, () => {
        if (busy) return;
        a.remove();
        cnt--;
        A.sfx("slide");
        say();
        mark();
        hint();
      });
      basket.insertBefore(a, basket.querySelector(".nbG"));
      U.replay(add, "pop");
      A.note(A.SCALE[cnt - 1], { inst: "marimba", dur: 0.3, vol: 0.28 });
      say();
      mark();
      hint();
    });
    ctx.fast(ok, async () => {
      if (busy) return;
      if (cnt === t) {
        busy = true;
        ok.classList.remove("ready");
        KP.store.set("numbers:mk", mk + 1);
        basket.querySelectorAll(".nbA").forEach((x, i) => ctx.after(i * 90, () => U.replay(x, "jump")));
        U.replay(tg, "jump");
        ctx.nbPr = (ctx.nbPr || 0) + 1;
        KP.voice.say(name + " " + CNT[t] + " 개! " + ["딩동댕!", "맞았어요!", "참 잘했어요!", "멋져요!", "최고예요!"][(ctx.nbPr - 1) % 5]); // 칭찬 돌려 쓰기(모두 녹음된 말)
        await this.done(ctx, CNT[t] + " 개 담았어요!");
      } else if (cnt === 0) slip(nat("아직 하나도 없어요. " + U.josa(name, "을/를") + " 담아 봐요!", "아직 하나도 없어요. " + name + "! 담아 봐요!"));
      else if (cnt < t) slip("지금 " + CNT[cnt] + " 개예요. " + (t - cnt === 1 ? "하나 더" : "더") + " 담아요!");
      else {
        slip("지금 " + CNT[cnt] + " 개예요. 너무 많아요! 바구니에서 눌러서 빼요!");
        [...basket.querySelectorAll(".nbA")].slice(t).forEach((x) => U.replay(x, "over")); // 넘친 것만 흔들흔들
      }
    });
    const hint = () => ctx.hint(() => (cnt < t ? add : cnt === t ? ok : [...basket.querySelectorAll(".nbA")].pop()), cnt < t ? "더 담아요!" : cnt === t ? "초록 버튼을 눌러요!" : "하나 빼요!");
    mark();
    hint();
  },
  /** 모두 찾기: "삼! 모두 찾아요!" — 1단계 8개 중 3개(1~5), 2단계 10개 중 3개(1~9) */
  hunt(ctx) {
    const U = KP.u;
    const lv = ctx.level;
    const hi = lv === 1 ? 5 : 9;
    let t = 1 + U.rand(hi);
    if (t === ctx.lastT) t = (t % hi) + 1;
    ctx.lastT = t;
    const pool = U.shuffle(Array.from({ length: hi }, (_, i) => i + 1).filter((x) => x !== t));
    const nO = lv === 1 ? 5 : 7;
    const others = Array.from({ length: nO }, (_, i) => pool[i % pool.length]);
    const sino = U.numSino(t);
    const old = U.josa(sino, "을/를") + " 찾아요! " + U.NAT[t] + "!";
    const nw = sino + "! 모두 찾아요!";
    const ask = KP.voice._natUrls && KP.voice._natUrls(nw) ? nw : old;
    ctx.say("🔎 " + ask);
    const next = KP.letterHunt(ctx, ctx.q, {
      targets: Array(3).fill(t),
      others,
      color: ctx.CC[t - 1],
      big: KP.E("🔊"),
      onAsk: () => KP.voice.say(ask),
      onHit: () => KP.voice.say(sino + "!"),
      wrongMsg: (v) => "이건 " + U.numSino(v) + "! " + U.josa(sino, "을/를") + " 찾아요!",
      onDone: async (big) => {
        ctx.hint(null);
        U.replay(big, "pop");
        KP.audio.sfx("good");
        const said = KP.voice.say("다 찾았어요! 숫자 " + t + "!");
        await this.done(ctx, "숫자 " + t + "!", said);
      },
    });
    ctx.hint(next, U.josa(sino, "을/를") + " 찾아요!");
  },
  async done(ctx, msg, said) {
    ctx.score.add();
    ctx.round++;
    await ctx.wait(1000);
    const big = ctx.round % 5 === 0;
    // said: 방금 한 말("다 찾았어요! 숫자 4!") — 다 들은 뒤 다음 문제(다음 묻는 말에 잘렸음). 보통 판은 조용한 축하와 함께 기다려 판이 거의 길어지지 않음
    const heard = said ? Promise.race([said, ctx.wait(2600)]) : Promise.resolve();
    if (big) await heard; // 큰 축하는 칭찬 말이 나오므로 먼저 다 들음
    const [ok] = await Promise.all([ctx.win({ big, msg: big ? "{부름} 숫자 박사!" : msg, quiet: !big }), heard]);
    if (ok && ctx.m === "quiz") this.quiz(ctx);
  },
});

;

/* ==== js/games/smart/nwrite.js ==== */
/* 숫자 쓰기 공책 — 0~9 획순 따라 쓰기, 그다음 몇십(10~100) · 11~19 · 21~99(접어 둠)
   획순(초등 수학 쓰기 일반): 위에서 시작, 0은 위에서 시계 반대 방향, 4는 2획(ㄴ자 → 세로),
   5는 2획(세로·배 → 윗줄), 그 밖에는 한 번에. 두 자리 수는 한 칸에 두 숫자를 나란히. */
"use strict";
(function () {
  const arc = (cx, cy, rx, ry, a0, a1) => {
    const n = Math.max(4, Math.ceil(Math.abs(a1 - a0) / 8));
    const out = [];
    for (let i = 0; i <= n; i++) {
      const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
      out.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]);
    }
    return out;
  };
  const P = (...segs) => {
    const out = [];
    segs.forEach((s) =>
      s.forEach((p) => {
        const l = out[out.length - 1];
        if (!l || Math.hypot(l[0] - p[0], l[1] - p[1]) > 0.6) out.push(p);
      })
    );
    return out;
  };
  const D = {
    0: [arc(50, 50, 24, 36, -90, -450)],
    1: [[[50, 14], [50, 86]]],
    2: [P(arc(50, 34, 22, 20, -160, 20), [[70.7, 40.8], [28, 86], [74, 86]])],
    3: [P(arc(48, 32, 21, 18, -150, 90), arc(48, 68, 23, 18, -90, 150))],
    4: [[[58, 14], [24, 62], [80, 62]], [[60, 14], [60, 86]]],
    5: [P([[34, 14], [35.9, 46.1]], arc(50, 63, 22, 22, -130, 140)), [[34, 14], [72, 14]]],
    6: [P([[66, 15], [52, 26], [40, 40], [32, 56]], arc(50, 66, 20, 20, 180, -180))],
    7: [[[24, 14], [76, 14], [42, 86]]],
    8: [P(arc(50, 32, 15, 18, -40, -270), arc(50, 68, 19, 18, -90, 270), arc(50, 32, 15, 18, 90, -40))],
    9: [P(arc(50, 34, 19, 20, 0, -360), [[69, 34], [66, 86]])],
  };
  const map = (strokes, [x0, y0, x1, y1]) =>
    strokes.map((s) => {
      const sx = (x1 - x0) / 100,
        sy = (y1 - y0) / 100;
      return s.map(([x, y]) => [x0 + x * sx, y0 + y * sy]);
    });
  /** 수 → 한 칸 획 (두 자리는 반씩, 100은 세 칸으로) */
  function numStrokes(n) {
    const s = String(n);
    if (s.length === 1) return D[s];
    if (s.length === 2) return map(D[s[0]], [0, 4, 54, 96]).concat(map(D[s[1]], [46, 4, 100, 96]));
    return map(D[s[0]], [0, 10, 38, 90]).concat(map(D[s[1]], [31, 10, 69, 90]), map(D[s[2]], [62, 10, 100, 90]));
  }
  const G = {};
  for (let i = 0; i <= 9; i++) G[i] = D[i];
  KP.GLYPHS = Object.assign(KP.GLYPHS || {}, { num: G, numFull: numStrokes });

  const THINGS = ["🍎", "🐥", "⭐", "🍓", "🚗", "🐟", "🎈", "🌼", "🍪", "🦋"];
  const COLORS = ["#ff5b6e", "#ff9f1c", "#e6a700", "#3fbf6a", "#14b8a6", "#2f95f5", "#5b7cfa", "#8a63ee", "#d94fc2", "#ff7452"];
  function book() {
    const U = KP.u;
    const one = [];
    for (let n = 0; n <= 9; n++)
      one.push({ id: "D" + n, kind: "jamo", label: String(n), ch: String(n), say: n ? U.numNative(n) : "영", color: COLORS[n], strokes: D[n], word: n ? [U.numNative(n) + " · " + U.numSino(n), THINGS[n]] : ["영 · 하나도 없어요", "🧺"] });
    const two = (n) => ({ id: "N" + n, kind: "jamo", label: String(n), ch: String(n), say: U.numSino(n), color: COLORS[Math.floor(n / 10) % 10], strokes: numStrokes(n), syl: true, cells: 2, word: [U.numSino(n) + (n < 100 ? " · " + U.numNative(n) : ""), "🔢"] });
    // 두 자리 수는 양이 많아(91개) 나눔: 몇십(10·20…100) → 11~19 → 나머지(접어 둠). 저장 키(N+수)는 예전과 같음
    const tens = [],
      teen = [],
      rest = [];
    for (let n = 10; n <= 100; n++) (n % 10 === 0 ? tens : n < 20 ? teen : rest).push(two(n));
    return [
      { id: "digit", name: "숫자 0~9", items: one },
      { id: "tens", name: "몇십 10~100", items: tens },
      { id: "teen", name: "11~19", items: teen },
      { id: "big", name: "21~99", items: rest, fold: true },
    ];
  }
  KP.notebook({
    id: "nwrite",
    icon: "📝",
    name: "숫자 쓰기 공책",
    cat: "study",
    key: "nw:stars",
    paper: "num",
    book,
    firstHint: "숫자 0부터 써 볼까요?",
    // 점토 책상(바깥 꾸밈만 — 공책 칸·획은 그대로): 구석에서 지켜보는 친구가 칸을 다 쓰면 폴짝, 한 줄을 다 쓰면 만세
    setup: (ctx) => (ctx.desk = KP.clayDesk(ctx, { who: "bear" })),
    onCell: (ctx) => ctx.desk.clap(),
    onDone: (ctx) => void (ctx.desk.cheer(), ctx.desk.yayIn(ctx.stamp)),
  });
  // 한 줄을 다 쓴 직후 바로 나갔다 오면 구석 친구가 만세 그림으로 남던 것(만세를 푸는 타이머가 나갈 때 지워짐) → 열 때마다 처음 자세로
  const NW = KP.GAMES.nwrite,
    start0 = NW && NW.start;
  if (start0)
    NW.start = function (ctx) {
      if (ctx.desk) ctx.desk.crowd.reset();
      return start0.apply(this, arguments);
    };
})();

;

/* ==== js/games/smart/odd.js ==== */
/* 다른 그림 찾기 — 똑같은 그림들 사이에서 하나만 다른 걸 찾아요.
   1단계: 4개, 확 다른 것(강아지 속 고양이)
   2단계: 6개, 비슷한 것(빨간 사과 속 초록 사과)
   3단계: 9개, 혼자 반대쪽을 보거나 거꾸로 있거나 아주 비슷한 것
   2·3단계 판 넷 중 하나는 '춤추는 친구들': 모두 같은 그림이 춤추는데 하나만 가만히 */
"use strict";
KP.game({
  id: "odd",
  icon: "🔍",
  name: "다른 그림 찾기",
  cat: "smart",
  levels: 3,
  score: "⭐",
  art: "clay", // 한 문제의 그림은 KP.clayCls 로 한 화풍 — 점토 그림이 없는 물건이 섞인 판은 그 판 전체가 옛 그림
  setup(ctx) {
    const U = KP.u;
    KP.css("odd", `
      .oddGrid{--sz:var(--szl);flex:1;min-height:0;display:grid;grid-template-columns:repeat(var(--cl),auto);justify-content:center;align-content:center;gap:clamp(10px,2vw,22px);padding:8px 12px 20px}
      @media (max-aspect-ratio:1/1){.oddGrid{--sz:var(--szp);grid-template-columns:repeat(var(--cp),auto)}}
      /* 폰 가로(낮은 가로 화면): 9칸을 3줄 대신 5+4 두 줄로 — 3줄이면 위·아래가 잘림 */
      @media (min-aspect-ratio:1/1) and (max-height:500px){.oddGrid{--sz:var(--szs);grid-template-columns:repeat(var(--cs),auto);padding:4px 12px 10px}}
      .oddBtn{font-size:var(--sz);border-radius:28px;padding:clamp(8px,1.2vw,14px)}
      .oddBtn .e{transition:transform .2s}
      .oddFlip .e{transform:scaleX(-1)}
      .oddTurn .e{transform:rotate(180deg)}
      .oddBtn.right{animation:oddWin .6s 2}
      @keyframes oddWin{30%{transform:translateY(-20px) scale(1.12)}60%{transform:none}}
      .oddDance .oddBtn:not(.oddStill):not(.right) .e{animation:oddDance .9s ease-in-out infinite}
      @keyframes oddDance{0%,100%{transform:rotate(-13deg)}50%{transform:translateY(-9%) rotate(13deg)}}
      .oddLook{animation:wig .5s}
      .oddMag{position:absolute;font-size:.55em;right:-10px;bottom:-10px;animation:popIn .3s}
      /* 점토 탁자(공용 clay-table): 벽·탁자·탁자 뒤 사자 → 보기는 도톰한 흰 점토 카드. 그림·칸 수·크기 규칙은 그대로 */
      .tbOn .oddGrid{padding-top:calc(var(--hz) + 10px)}
      .tbOn .oddBtn{position:relative;border-radius:30px;padding:clamp(7px,1.1vw,13px) clamp(9px,1.3vw,15px) clamp(13px,1.9vw,21px);background:url(assets/play-clay/table/card.webp) 0 0/100% 100% no-repeat;box-shadow:none;transition:transform .08s,opacity .2s}
      .tbOn .oddBtn::before{content:"";position:absolute;z-index:-1;left:6%;right:-6%;bottom:-6%;height:22%;background:radial-gradient(closest-side,rgba(60,35,15,.5),rgba(60,35,15,.24) 60%,rgba(60,35,15,0))}
      .tbOn .oddBtn.right{background-image:url(assets/play-clay/table/card-ok.webp)}
      .tbOn .oddBtn:active{transform:translateY(3px) scale(.95,.92)}
      @media (min-aspect-ratio:1/1) and (max-height:500px){.tbOn .oddGrid{padding-top:calc(var(--hz) + 2px);gap:8px 14px}}
      /* 태블릿 가로: 벽만큼 낮아진 탁자에 9칸 3줄이 안 들어가 카드가 납작해지고 사자·아래 테두리와 겹쳤음 → 폰 가로처럼 5+4 두 줄 (4칸·6칸은 --cs 가 --cl 과 같아 그대로, 그림 크기도 그대로) */
      @media (min-aspect-ratio:1/1) and (min-height:501px){.tbOn .oddGrid{grid-template-columns:repeat(var(--cs),auto)}}
    `);
    ctx.tb = KP.clayTable(ctx, { skin: "count", who: "lion" });
    ctx.grid = U.el("div", "oddGrid");
    ctx.body.appendChild(ctx.grid);
    // 1단계: 서로 확 다른 것들
    ctx.EASY = [
      ["🐶", "강아지"], ["🐱", "고양이"], ["🐰", "토끼"], ["🐸", "개구리"], ["🐻", "곰"], ["🐵", "원숭이"], ["🐷", "돼지"],
      ["🍎", "사과"], ["🍌", "바나나"], ["🚗", "자동차"], ["⭐", "별"], ["🎈", "풍선"], ["🐟", "물고기"], ["🌻", "해바라기"], ["🦋", "나비"],
    ];
    // 2단계: 비슷한 짝 [같은 것, 다른 것, 같은 것 이름, 다른 것 이름]
    ctx.SIMILAR = [
      ["🍎", "🍏", "빨간 사과", "초록 사과"], ["🚗", "🚙", "빨간 자동차", "파란 자동차"], ["🐟", "🐠", "파란 물고기", "노란 물고기"],
      ["🌻", "🌼", "해바라기", "작은 꽃"], ["🍊", "🍋", "귤", "레몬"], ["🐻", "🐼", "곰", "판다"], ["🐯", "🦁", "호랑이", "사자"],
      ["💙", "💜", "파란 하트", "보라 하트"], ["⚽", "🏀", "축구공", "농구공"], ["📘", "📗", "파란 책", "초록 책"], ["🐶", "🐺", "강아지", "늑대"],
      ["🐮", "🐷", "소", "돼지"], ["🍓", "🍒", "딸기", "체리"], ["🐔", "🐤", "닭", "병아리"],
    ];
    // (💛🧡 는 지금 그림에서 둘 다 주황, 🐤🐥 는 거의 같은 그림, 🐊 는 뒤집어도 차이가 안 보여 뺌)
    // 3단계: 방향이 보이는 그림 (좌우 반전·뒤집기)
    ctx.SIDE = [
      ["🦆", "오리"], ["🐌", "달팽이"], ["🦒", "기린"], ["🚒", "소방차"], ["🐘", "코끼리"], ["🐢", "거북이"],
      ["🐿️", "다람쥐"], ["🦖", "공룡"], ["🚂", "기차"], ["🚜", "트랙터"], ["🦜", "앵무새"], ["🐬", "돌고래"], ["🍌", "바나나"], ["🚗", "자동차"],
    ];
    ctx.SUBTLE = [["🌷", "🌸", "튤립", "벚꽃"], ["🐟", "🐡", "물고기", "복어"], ["🚗", "🚓", "자동차", "경찰차"], ["🍩", "🍪", "도넛", "쿠키"]];
    ctx.round = 0;
  },
  start(ctx) {
    ctx.round = 0;
    this.next(ctx);
  },
  next(ctx) {
    const U = KP.u;
    const lv = ctx.level;
    const self = this;
    const n = [4, 6, 9][lv - 1];
    let same, odd, sameName, oddName, mode = "pic",
      why;
    // 기기의 '움직임 줄이기'가 켜져 있으면 춤이 멈춰 답을 알 수 없음 → 이 판은 건너뜀
    if (lv > 1 && ctx.round % 4 === 2 && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const p = U.pick(ctx.SIDE);
      same = odd = p[0];
      sameName = oddName = p[1];
      mode = "still";
      why = "혼자 가만히 있어요!";
    } else if (lv === 1) {
      const [a, b] = U.sample(ctx.EASY, 2);
      [same, sameName, odd, oddName] = [a[0], a[1], b[0], b[1]];
      why = U.josa(oddName, "이/가") + " 숨어 있었어요!";
    } else if (lv === 2) {
      const p = U.pick(ctx.SIMILAR);
      [same, odd, sameName, oddName] = U.rand(2) ? p : [p[1], p[0], p[3], p[2]];
      why = U.josa(oddName, "이/가") + " 숨어 있었어요!";
    } else {
      const r = U.rand(3);
      if (r < 2) {
        const p = U.pick(ctx.SIDE);
        same = odd = p[0];
        sameName = oddName = p[1];
        mode = r === 0 ? "flip" : "turn";
        why = mode === "flip" ? U.josa(oddName, "이/가") + " 혼자 반대쪽을 봐요!" : U.josa(oddName, "이/가") + " 혼자 거꾸로예요!";
      } else {
        const p = U.pick(ctx.SUBTLE);
        [same, odd, sameName, oddName] = p;
        why = U.josa(oddName, "이/가") + " 숨어 있었어요!";
      }
    }
    const list = [];
    for (let i = 0; i < n - 1; i++) list.push({ odd: false });
    list.push({ odd: true });
    U.shuffle(list);
    const cols = { 4: [4, 2, 4], 6: [3, 2, 3], 9: [3, 3, 5] }[n]; // [가로, 세로, 낮은 가로]
    ctx.grid.style.setProperty("--cl", cols[0]);
    ctx.grid.style.setProperty("--cp", cols[1]);
    ctx.grid.style.setProperty("--cs", cols[2]);
    ctx.grid.style.setProperty("--szl", { 4: "clamp(80px,min(14vw,30vh),170px)", 6: "clamp(70px,min(13vw,22vh),150px)", 9: "clamp(60px,min(11vw,16vh),140px)" }[n]);
    ctx.grid.style.setProperty("--szs", { 4: "clamp(80px,min(14vw,30vh),170px)", 6: "clamp(60px,min(13vw,20vh),150px)", 9: "clamp(56px,min(11vw,22vh),110px)" }[n]);
    ctx.grid.style.setProperty("--szp", { 4: "clamp(80px,34vw,160px)", 6: "clamp(70px,min(32vw,16vh),140px)", 9: "clamp(60px,min(22vw,14vh),110px)" }[n]);
    const ask = "하나만 달라요! 다른 걸 찾아요!";
    const nat = (...l) => (KP.voice._natUrls && l.find((t) => KP.voice._natUrls(t))) || l[0]; // 같은 뜻 중 자연 음성(이미 있는 조각)이 있는 문장
    // 이 판의 두 그림이 모두 점토로 있으면 점토, 하나라도 없으면 둘 다 옛 그림.
    // 점토 기린·코끼리·공룡은 앞을 보고 있어 좌우로 뒤집어도 차이가 안 보임 → '반대쪽 보기' 판은 옛 그림으로
    const cls = mode === "flip" && ["🦒", "🐘", "🦖"].includes(same) ? "flat" : KP.clayCls([same, odd]);
    ctx.tb.pose("wait");
    ctx.say("🔍 " + ask);
    const btns = ctx.choices(ctx.grid, list, {
      cls: "oddBtn",
      render: (v) => KP.E(v.odd ? odd : same, cls),
      right: (v) => v.odd,
      wrongMsg: () => nat("이건 똑같은 " + U.josa(sameName, "이에요/예요") + ". 다른 걸 찾아봐요!", "이건 똑같은 " + sameName + "! 다른 걸 찾아봐요!", "이건 똑같아요. 다른 걸 찾아봐요!"),
      onRight: async (v, b) => {
        b.appendChild(U.el("span", "oddMag", KP.E("🔍", "flat")));
        ctx.tb.pose("wow"); // 탁자 뒤 사자가 깜짝 + 폴짝
        ctx.tb.hop();
        btns.forEach((x, i) => x !== b && ctx.after(i * 50, () => U.replay(x, "oddLook")));
        KP.audio.sfx("sparkle");
        const said = KP.voice.say(nat("찾았다! " + why, "찾았다! " + oddName + "!", "찾았다!"));
        ctx.score.add();
        ctx.round++;
        await ctx.wait(1300);
        const big = ctx.round % 5 === 0;
        // 설명("…거꾸로예요!")을 다 들은 뒤 다음 문제 — 예전엔 다음 묻는 말에 잘렸음. 보통 판은 조용한 축하와 함께 기다려 판이 거의 길어지지 않음(길어도 3초)
        const heard = Promise.race([said, ctx.wait(3000)]);
        if (big) await heard; // 큰 축하는 칭찬 말이 나오므로 설명을 먼저 다 들음
        const [ok] = await Promise.all([ctx.win({ big, msg: big ? "{부름} 눈이 반짝!" : "찾았다!", quiet: !big }), heard]);
        if (ok) self.next(ctx);
      },
    });
    if (mode !== "pic") btns.find((b) => b.dataset.right).classList.add({ flip: "oddFlip", turn: "oddTurn", still: "oddStill" }[mode]);
    ctx.grid.classList.toggle("oddDance", mode === "still");
    ctx.hint(() => btns.find((b) => b.dataset.right), ask);
  },
});

;

/* ==== js/games/smart/seasons.js ==== */
/* 사계절 나무 — 점토 정원 언덕의 흙 자리에서 씨앗이 나무가 되고, 봄 → 여름 → 가을 → 겨울 → 다시 봄 (계절 변화와 순환)
   - 배경: 같은 구도의 점토 정원 4장(계절별). 계절이 바뀌면 두 장을 부드럽게 겹쳐 바꿈(지금·다음 두 장만)
   - 나무: 코드로 그린 점토 나무(둥근 수관 덩어리·굵은 줄기·점토 결) — 계절 색(봄 분홍 꽃·여름 짙은 초록·가을 주황 빨강+열매·겨울 앙상한 가지+눈)
     배경과 같은 쪽 빛·그림자. 계절이 바뀌면 나무도 두 장을 겹쳐 바꿈. 화면 크기에 맞춰 다시 그림(바뀔 때만 — 저사양 기기)
   - 아이가 칠한 3D 인형 1마리가 나무 옆에서 함께(작은 도움 동작): 씨앗 심기(고개 숙여 톡톡)·물뿌리개 들기·비 오면 만세·
     열매 바구니 들기·눈사람 토닥토닥. 칠한 인형이 없으면 기본 인형. 3D 가 안 되면 그림 인형(같은 동작 일부)
   1단계: 씨앗 심기·물·해님 → 나무. 계절마다 행동 하나 (봄 꽃봉오리 콕콕 / 여름 구름 눌러 소나기 / 가을 사과 따서 바구니 / 겨울 눈사람)
          한 바퀴(사계절)는 단계가 올라가도 끝까지 이어서 함. 단계 계산은 '한 바퀴 = 한 판'(겨울 큰 축하만 셈) —
          봄·여름·가을 축하는 그대로 하되 연승에 넣지 않음(예전엔 3계절 연승으로 첫 바퀴 만에 2단계가 되어 반복 체험이 없었음)
   2단계: 지금 계절을 보고 '다음은 어떤 계절?' (보기 4개 — 점토 정원 작은 그림)
   3단계: 계절 물건(벚꽃·수박·밤·장갑…)을 끌어서 알맞은 계절 나무에 넣기 (나무 4그루, 물건 그림은 점토 느낌으로 바꿔 그림)
          판 셋 중 하나(둘째 판부터)는 '이상한 것 찾기': 여름 그림 옆 물건 4개 중 여름이 아닌 것 하나
   공용: _shared/clay-stage.js(무대) · doll-actor.js(인형) · doll-follow.js(손에 든 물건) · play-feedback.js(반짝임)
   - 날씨 옷 입히기(dress)와 달리 옷이 아니라 '자연이 바뀌는 모습' 중심. 한국 사계절 기준 */
"use strict";
(function () {
  /* =================================================================
     점토 그리기 도구 (이 놀이 안에서만)
  ================================================================= */
  const hex = (c) => {
    c = c.replace("#", "");
    return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)];
  };
  const toHex = (a) => "#" + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
  const mix = (a, b, t) => {
    const A = hex(a), B = hex(b);
    return toHex(A.map((v, i) => v + (B[i] - v) * t));
  };
  const lit = (c, t) => mix(c, "#fffaf0", t);
  const drk = (c, t, d) => mix(c, d || "#2a1606", t);
  const rng = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
  let noiseCv = null;
  /** 점토 결 (아주 약한 밝고 어두운 점) — 그린 것 위에만 */
  function grain(g, w, h, k = 1) {
    if (!noiseCv) {
      noiseCv = document.createElement("canvas");
      noiseCv.width = noiseCv.height = 96;
      const ng = noiseCv.getContext("2d"), im = ng.createImageData(96, 96), r = rng(31);
      for (let i = 0; i < 96 * 96; i++) {
        const v = r(), on = v > 0.5;
        im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = on ? 255 : 30;
        im.data[i * 4 + 3] = Math.round(Math.abs(v - 0.5) * 2 * 20);
      }
      ng.putImageData(im, 0, 0);
    }
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = "source-atop";
    g.globalAlpha = k;
    g.fillStyle = g.createPattern(noiseCv, "repeat");
    g.fillRect(0, 0, w, h);
    g.restore();
  }
  /** 손으로 빚은 듯 살짝 울퉁불퉁한 타원 경로 */
  function lumpPath(g, x, y, rx, ry, seed = 1, rot = 0) {
    const r = rng(Math.abs(Math.floor(seed * 1000)) + 7), N = 9, pts = [];
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2, k = 1 + (r() - 0.5) * 0.07;
      const px = Math.cos(a) * rx * k, py = Math.sin(a) * ry * k;
      pts.push([x + px * Math.cos(rot) - py * Math.sin(rot), y + px * Math.sin(rot) + py * Math.cos(rot)]);
    }
    g.beginPath();
    for (let i = 0; i <= N; i++) {
      const p = pts[i % N], q = pts[(i + 1) % N], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      if (i === 0) g.moveTo(m[0], m[1]);
      else g.quadraticCurveTo(p[0], p[1], m[0], m[1]);
    }
    g.closePath();
  }
  /** 점토 덩어리: 그림자(뒤에 닿는) + 빛 쪽 밝게·반대쪽 어둡게 + 작은 윤기. L = 빛이 오는 쪽 [x,y] (화면, 위가 -) */
  function blob(g, x, y, rx, ry, col, L, o = {}) {
    const rot = o.rot || 0, seed = o.seed == null ? x * 13 + y * 7 : o.seed;
    const sc = g.getTransform().a; // 그림자 크기는 변환을 따르지 않음 → 직접 곱함
    g.save();
    if (o.shadow !== false) {
      g.shadowColor = o.sc || "rgba(55,32,12,.3)";
      g.shadowBlur = Math.max(rx, ry) * (o.sb || 0.35) * sc;
      g.shadowOffsetX = -L[0] * rx * 0.14 * sc;
      g.shadowOffsetY = -L[1] * ry * 0.16 * sc;
    }
    g.fillStyle = col;
    lumpPath(g, x, y, rx, ry, seed, rot);
    g.fill();
    g.restore();
    const R = Math.max(rx, ry);
    const gr = g.createRadialGradient(x + L[0] * rx * 0.42, y + L[1] * ry * 0.46, R * 0.04, x, y, R * 1.2);
    gr.addColorStop(0, lit(col, o.hiK || 0.34));
    gr.addColorStop(0.5, col);
    gr.addColorStop(1, drk(col, o.dkK || 0.34, o.dk));
    g.fillStyle = gr;
    lumpPath(g, x, y, rx, ry, seed, rot);
    g.fill();
    if (o.gloss !== false) {
      const hx = x + L[0] * rx * 0.46, hy = y + L[1] * ry * 0.5, hr = R * 0.36;
      const hg = g.createRadialGradient(hx, hy, 0, hx, hy, hr);
      hg.addColorStop(0, "rgba(255,255,255," + (o.gl || 0.3) + ")");
      hg.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = hg;
      g.beginPath();
      g.ellipse(hx, hy, hr, hr * 0.7, -0.6, 0, 6.283);
      g.fill();
    }
  }
  /** 흐린 타원 (그림자) — 캔버스 filter 가 없는 기기(옛 Safari)에서도 같은 모양: 둥근 그러데이션 */
  function softEllipse(g, x, y, rx, ry, col, a) {
    g.save();
    g.translate(x, y);
    g.scale(1, ry / rx);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
    gr.addColorStop(0, "rgba(" + col + "," + a + ")");
    gr.addColorStop(0.55, "rgba(" + col + "," + a * 0.7 + ")");
    gr.addColorStop(1, "rgba(" + col + ",0)");
    g.fillStyle = gr;
    g.beginPath();
    g.arc(0, 0, rx, 0, 6.283);
    g.fill();
    g.restore();
  }
  /** 점토 막대(가지·줄기·손잡이): 점을 따라 동그라미를 찍어 굵기가 점점 변하게 — 아래 그림자·가운데·빛 쪽 줄 3겹 */
  function rod(g, pts, r0, r1, col, L, o = {}) {
    const seg = [];
    let tot = 0;
    for (let i = 1; i < pts.length; i++) {
      const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      seg.push(d);
      tot += d;
    }
    const at = (s) => {
      let i = 0;
      while (i < seg.length - 1 && s > seg[i]) s -= seg[i++];
      const t = seg[i] ? Math.min(1, s / seg[i]) : 0, a = pts[i], b = pts[i + 1];
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    };
    const step = Math.max(0.002, Math.min(r0, r1) * 0.35);
    const n = Math.max(2, Math.ceil(tot / step));
    const layer = (c, kr, ox, oy, alpha) => {
      g.save();
      g.globalAlpha = alpha;
      g.fillStyle = c;
      g.beginPath();
      for (let i = 0; i <= n; i++) {
        const s = (i / n) * tot, p = at(s), r = (r0 + (r1 - r0) * (i / n)) * kr;
        g.moveTo(p[0] + ox * r + r, p[1] + oy * r);
        g.arc(p[0] + ox * r, p[1] + oy * r, r, 0, 6.283);
      }
      g.fill();
      g.restore();
    };
    if (o.shadow !== false) layer(o.sc || "rgba(55,32,12,.22)", 1.15, -L[0] * 0.35, -L[1] * 0.4, 1);
    layer(drk(col, 0.3, o.dk), 1, -L[0] * 0.12, -L[1] * 0.14, 1);
    layer(col, 0.84, L[0] * 0.06, L[1] * 0.06, 1);
    layer(lit(col, 0.38), 0.4, L[0] * 0.55, L[1] * 0.55, 0.75);
  }

  /* ---------- 나무 ---------- */
  // 단위: 나무 키 = 1, 밑동 (0,0), 위쪽은 -y
  const CANOPY = [
    // [x, y, r] — 위(뒤)부터 그리면 아래(앞) 덩어리가 겹쳐 보임
    [0, -0.9, 0.14], [-0.14, -0.84, 0.15], [0.13, -0.85, 0.15],
    [-0.25, -0.7, 0.15], [0.25, -0.71, 0.15], [-0.08, -0.69, 0.18], [0.1, -0.7, 0.18],
    [-0.28, -0.55, 0.14], [0.28, -0.56, 0.14], [-0.15, -0.51, 0.15], [0.14, -0.52, 0.15], [0, -0.55, 0.16],
  ];
  // 꽃·봉오리·사과 자리 (수관 앞면)
  const DECO = [[-0.25, -0.57], [0.01, -0.86], [0.25, -0.6], [-0.12, -0.72], [0.14, -0.73]];
  const DECO2 = [[-0.31, -0.7], [0.31, -0.72], [-0.02, -0.62], [-0.18, -0.88], [0.18, -0.9], [0.08, -0.52], [-0.08, -0.52]];
  const PAL = [
    ["#9ad673", "#86c962", "#b1e18b"], // 봄: 연두 (꽃이 피면 분홍이 섞임)
    ["#3f9a43", "#32863a", "#4caa4e"], // 여름: 짙은 초록
    ["#f08c2e", "#e0582c", "#f6b53a"], // 가을: 주황·빨강·노랑
    null, // 겨울: 잎 없음
  ];
  const PINK = ["#ffc2d6", "#ffadc8", "#ffd4e2"];
  const PINKI = [0, 1, 4, 6, 7, 10]; // 꽃 핀 덩어리 (좌우 고르게)
  const BARK = "#8b5a33";
  /** 가지 뼈대 (늘 같은 모양 — 계절이 바뀌어도 같은 나무) */
  function skeleton() {
    const r = rng(11), out = [];
    const grow = (x, y, a, len, w, d) => {
      const bend = (r() - 0.5) * 0.5;
      const mx = x + Math.sin(a + bend * 0.5) * len * 0.5, my = y - Math.cos(a + bend * 0.5) * len * 0.5;
      const ex = x + Math.sin(a + bend) * len, ey = y - Math.cos(a + bend) * len;
      out.push({ pts: [[x, y], [mx, my], [ex, ey]], w0: w, w1: w * 0.62, d });
      if (d >= 3) return;
      const n = d === 0 ? 3 : 2;
      for (let i = 0; i < n; i++) {
        const sp = n === 3 ? [-0.62, 0.05, 0.6][i] : i ? 0.42 : -0.42;
        grow(ex, ey, a + bend + sp + (r() - 0.5) * 0.2, len * (0.68 + r() * 0.1), w * 0.62, d + 1);
      }
    };
    grow(0, -0.42, -0.08, 0.26, 0.046, 0);
    return out;
  }
  const SKEL = skeleton();
  /** 나무 한 장 그리기: g 는 (0,0)=밑동, 단위 1=키 로 맞춘 상태. k 계절, v 'act'(장식 없음) | 'full'(꽃·사과 그려 넣음), thumb(작은 그림: 눈사람까지) */
  function drawTree(g, k, v, L, cw, ch, thumb) {
    const S = g.getTransform().a; // 1 단위 = S px
    // 땅 그림자 (빛 반대쪽으로 길게)
    softEllipse(g, -L[0] * 0.09, 0.006, 0.34, 0.06, k === 3 ? "80,100,140" : "50,28,10", k === 3 ? 0.3 : 0.38);
    // 줄기 (뿌리 쪽이 넓게)
    const trunk = () => {
      g.save();
      const tg = g.createLinearGradient(-0.07, 0, 0.07, 0);
      tg.addColorStop(L[0] < 0 ? 0 : 1, lit(BARK, 0.22));
      tg.addColorStop(0.5, BARK);
      tg.addColorStop(L[0] < 0 ? 1 : 0, drk(BARK, 0.38));
      g.shadowColor = "rgba(50,28,10,.3)";
      g.shadowBlur = S * 0.02;
      g.shadowOffsetX = -L[0] * S * 0.01;
      g.fillStyle = tg;
      g.beginPath();
      g.moveTo(-0.12, 0.012);
      g.quadraticCurveTo(-0.062, -0.03, -0.06, -0.14);
      g.quadraticCurveTo(-0.05, -0.3, -0.046, -0.44);
      g.lineTo(0.046, -0.44);
      g.quadraticCurveTo(0.052, -0.3, 0.062, -0.14);
      g.quadraticCurveTo(0.066, -0.03, 0.125, 0.012);
      g.quadraticCurveTo(0, 0.04, -0.12, 0.012);
      g.fill();
      g.restore();
      // 나무껍질 홈
      g.save();
      g.strokeStyle = drk(BARK, 0.45);
      g.globalAlpha = 0.35;
      g.lineCap = "round";
      g.lineWidth = 0.009;
      [[-0.026, -0.04, -0.018, -0.3], [0.022, -0.07, 0.026, -0.36], [-0.002, -0.18, 0.006, -0.4]].forEach((p) => {
        g.beginPath();
        g.moveTo(p[0], p[1]);
        g.quadraticCurveTo(p[0] - 0.008, (p[1] + p[3]) / 2, p[2], p[3]);
        g.stroke();
      });
      g.restore();
    };
    trunk();
    // 가지
    const winter = k === 3;
    for (const b of SKEL) {
      if (!winter && b.d > 1) continue;
      rod(g, b.pts, b.w0, b.w1, BARK, L, { shadow: b.d < 2 });
    }
    if (winter) {
      // 가지 위 눈: 위쪽에 하얀 덩어리
      const r = rng(5);
      for (const b of SKEL) {
        if (b.d > 2) continue;
        const p0 = b.pts[0], p2 = b.pts[2];
        const ang = Math.atan2(p2[1] - p0[1], p2[0] - p0[0]);
        if (Math.abs(Math.abs(ang) - Math.PI / 2) < 0.35) continue; // 거의 서 있는 가지에는 눈이 덜 쌓임
        const pts = [];
        for (let i = 1; i <= 4; i++) {
          const t = i / 5, x = p0[0] + (p2[0] - p0[0]) * t, y = p0[1] + (p2[1] - p0[1]) * t;
          const w = b.w0 + (b.w1 - b.w0) * t;
          pts.push([x, y - w * 0.85 - r() * w * 0.2]);
        }
        rod(g, pts, b.w0 * 0.8, b.w1 * 0.75, "#f6f9ff", L, { dk: "#7f97bd", sc: "rgba(80,100,140,.12)" });
      }
      // 밑동의 눈 더미
      const so = { dk: "#8aa1c4", sc: "rgba(70,90,130,.25)", gl: 0.4 };
      blob(g, -0.1, -0.012, 0.1, 0.062, "#f6f9ff", L, Object.assign({ seed: 3 }, so));
      blob(g, 0.11, -0.008, 0.09, 0.056, "#f6f9ff", L, Object.assign({ seed: 4 }, so));
      blob(g, 0.0, 0.01, 0.13, 0.05, "#ffffff", L, Object.assign({ seed: 5 }, so));
    } else {
      const pal = PAL[k];
      CANOPY.forEach((c, i) => {
        let col = pal[i % 3];
        if (k === 0 && v === "full" && PINKI.includes(i)) col = PINK[i % 3];
        const x = c[0] * 1.12, y = c[1], r = c[2] * 1.06;
        blob(g, x, y, r * 1.04, r * 0.95, col, L, { seed: i + 1, gl: 0.16, hiK: 0.26, dkK: 0.44, sb: 0.42 });
        // 잎 뭉치: 빛 쪽 위 둘레에 작은 덩어리
        [-2.35, -1.55, -0.75].forEach((a, j) => {
          const rr = r * (0.4 + ((i + j) % 3) * 0.03);
          blob(g, x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.48, rr, rr * 0.9, j % 2 ? lit(col, 0.05) : col, L, { seed: i * 7 + j, gl: 0.1, hiK: 0.2, dkK: 0.22, sb: 0.3, sc: "rgba(40,25,10,.12)" });
        });
      });
      if (v === "full") {
        if (k === 0) {
          [...DECO, ...DECO2].forEach((p, i) => drawFlower(g, p[0], p[1], i < 5 ? 0.062 : 0.05, L, i));
        } else if (k === 2) DECO.forEach((p) => drawApple(g, p[0], p[1], 0.06, L));
      }
    }
    if (thumb && winter) drawSnowman(g, 0.29, 0.02, 0.36, 3, L);
    if (thumb && k === 1) drawCicada(g, 0.02, -0.25, 0.06, L);
    grain(g, cw, ch, thumb ? 0.25 : 0.5);
  }
  function drawFlower(g, x, y, r, L, seed = 0) {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2 + seed;
      blob(g, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.46, r * 0.46, i % 2 ? "#ffb3cb" : "#ffa3c2", L, { sb: 0.2, gl: 0.25, seed: seed * 5 + i });
    }
    blob(g, x, y, r * 0.3, r * 0.3, "#ffd34a", L, { shadow: false, gl: 0.35 });
  }
  function drawApple(g, x, y, r, L) {
    rod(g, [[x, y - r * 0.75], [x + r * 0.12, y - r * 1.25]], r * 0.09, r * 0.07, "#6b4524", L, { shadow: false });
    blob(g, x, y, r, r * 0.92, "#dc2a2a", L, { sb: 0.3, gl: 0.42, seed: x * 9 });
    blob(g, x + r * 0.42, y - r * 1.05, r * 0.36, r * 0.17, "#4aa64c", L, { rot: -0.5, shadow: false, gl: 0.2 });
  }
  function drawCicada(g, x, y, r, L) {
    g.save();
    g.fillStyle = "rgba(225,240,255,.75)";
    g.strokeStyle = "rgba(90,120,140,.7)";
    g.lineWidth = r * 0.06;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.ellipse(x + s * r * 0.38, y + r * 0.35, r * 0.32, r * 0.75, s * 0.28, 0, 6.283);
      g.fill();
      g.stroke();
    }
    g.restore();
    blob(g, x, y + r * 0.3, r * 0.3, r * 0.62, "#5b4030", L, { sb: 0.2, gl: 0.3 });
    blob(g, x, y - r * 0.3, r * 0.4, r * 0.3, "#6b4c38", L, { shadow: false, gl: 0.3 });
    g.fillStyle = "#24170e";
    for (const s of [-1, 1]) {
      g.beginPath();
      g.arc(x + s * r * 0.3, y - r * 0.34, r * 0.13, 0, 6.283);
      g.fill();
    }
  }
  /** 눈사람 (n: 0 눈 더미, 1 아래 공, 2 공 두 개, 3 얼굴·목도리까지) — (x,y) 바닥 가운데, h 키 */
  function drawSnowman(g, x, y, h, n, L) {
    const W = "#f7fbff", o = { dk: "#7d95bb", sc: "rgba(70,90,130,.28)", gl: 0.45 };
    if (n === 0) {
      blob(g, x, y - h * 0.08, h * 0.36, h * 0.12, W, L, o);
      return;
    }
    blob(g, x, y - h * 0.24, h * 0.27, h * 0.25, W, L, o);
    if (n >= 2) blob(g, x, y - h * 0.6, h * 0.2, h * 0.19, W, L, o);
    if (n >= 3) {
      rod(g, [[x - h * 0.17, y - h * 0.5], [x - h * 0.15, y - h * 0.47], [x + h * 0.16, y - h * 0.47], [x + h * 0.18, y - h * 0.5]], h * 0.05, h * 0.05, "#ff5d6e", L, { shadow: false });
      rod(g, [[x + h * 0.08, y - h * 0.46], [x + h * 0.13, y - h * 0.32]], h * 0.045, h * 0.04, "#ff5d6e", L, { shadow: false });
      g.fillStyle = "#2b2a33";
      for (const s of [-1, 1]) {
        g.beginPath();
        g.arc(x + s * h * 0.065, y - h * 0.66, h * 0.022, 0, 6.283);
        g.fill();
      }
      g.fillStyle = "#ff8a2a";
      g.beginPath();
      g.moveTo(x - h * 0.01, y - h * 0.62);
      g.lineTo(x + h * 0.13, y - h * 0.595);
      g.lineTo(x - h * 0.01, y - h * 0.575);
      g.closePath();
      g.fill();
      rod(g, [[x - h * 0.19, y - h * 0.3], [x - h * 0.33, y - h * 0.42]], h * 0.018, h * 0.012, "#6b4524", L, { shadow: false });
      rod(g, [[x + h * 0.19, y - h * 0.3], [x + h * 0.33, y - h * 0.44]], h * 0.018, h * 0.012, "#6b4524", L, { shadow: false });
    }
  }

  /* ---------- 작은 점토 그림 (img 로 씀) — 이름별·크기별로 한 번만 ---------- */
  const SPR = {
    bud(g, L) {
      blob(g, 0.4, 0.8, 0.12, 0.08, "#5cae4f", L, { rot: 0.5, shadow: false, gl: 0.2 });
      blob(g, 0.6, 0.8, 0.12, 0.08, "#5cae4f", L, { rot: -0.5, shadow: false, gl: 0.2 });
      blob(g, 0.5, 0.55, 0.2, 0.27, "#ff8db3", L, { gl: 0.45 });
    },
    flower(g, L) {
      drawFlower(g, 0.5, 0.5, 0.36, L, 0.3);
    },
    apple(g, L) {
      drawApple(g, 0.5, 0.58, 0.3, L);
    },
    seed(g, L) {
      blob(g, 0.5, 0.5, 0.22, 0.3, "#8a5a2b", L, { rot: 0.4, gl: 0.4 });
    },
    hole(g) {
      softEllipse(g, 0.5, 0.5, 0.42, 0.2, "40,20,8", 0.7);
    },
    sprout(g, L) {
      rod(g, [[0.5, 0.97], [0.49, 0.75], [0.5, 0.5]], 0.035, 0.03, "#4ea845", L, { shadow: false });
      blob(g, 0.32, 0.44, 0.19, 0.09, "#69c35c", L, { rot: 0.45, gl: 0.3 });
      blob(g, 0.68, 0.4, 0.19, 0.09, "#69c35c", L, { rot: -0.45, gl: 0.3 });
    },
    cloud(g, L) {
      const o = { dk: "#8ea6c4", sc: "rgba(70,90,130,.2)", gl: 0.35 };
      blob(g, 0.5, 0.66, 0.38, 0.14, "#f4f8ff", L, o);
      blob(g, 0.28, 0.58, 0.18, 0.15, "#f7faff", L, o);
      blob(g, 0.72, 0.58, 0.18, 0.15, "#f7faff", L, o);
      blob(g, 0.5, 0.46, 0.24, 0.22, "#ffffff", L, o);
    },
    rainCloud(g, L) {
      const o = { dk: "#5f7393", sc: "rgba(50,70,100,.25)", gl: 0.25 };
      blob(g, 0.5, 0.66, 0.38, 0.14, "#d7e1ee", L, o);
      blob(g, 0.28, 0.58, 0.18, 0.15, "#dfe7f2", L, o);
      blob(g, 0.72, 0.58, 0.18, 0.15, "#dfe7f2", L, o);
      blob(g, 0.5, 0.46, 0.24, 0.22, "#e8eef6", L, o);
    },
    sun(g, L) {
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        blob(g, 0.5 + Math.cos(a) * 0.37, 0.5 + Math.sin(a) * 0.37, 0.07, 0.04, "#ffbf2e", L, { rot: a, shadow: false, gl: 0.3 });
      }
      blob(g, 0.5, 0.5, 0.25, 0.25, "#ffd84a", L, { gl: 0.5 });
    },
    can(g, L) {
      rod(g, [[0.62, 0.62], [0.78, 0.48], [0.9, 0.34]], 0.055, 0.04, "#3c9fd6", L);
      blob(g, 0.92, 0.31, 0.065, 0.055, "#2f88bd", L, { rot: -0.7, shadow: false });
      rod(g, [[0.2, 0.58], [0.11, 0.42], [0.2, 0.26], [0.42, 0.28]], 0.042, 0.042, "#2f88bd", L);
      blob(g, 0.42, 0.62, 0.26, 0.24, "#4fb3e8", L, { gl: 0.42 });
      g.fillStyle = "rgba(20,60,90,.35)";
      g.beginPath();
      g.ellipse(0.42, 0.42, 0.16, 0.05, 0, 0, 6.283);
      g.fill();
    },
    basket(g, L) {
      rod(g, [[0.16, 0.5], [0.24, 0.16], [0.5, 0.06], [0.76, 0.16], [0.84, 0.5]], 0.035, 0.035, "#a8692f", L);
      g.save();
      const bg = g.createLinearGradient(0, 0.45, 0, 0.92);
      bg.addColorStop(0, "#d79a55");
      bg.addColorStop(1, "#9a5f2b");
      g.fillStyle = bg;
      g.shadowColor = "rgba(55,32,12,.3)";
      g.shadowBlur = 6;
      g.shadowOffsetY = 3;
      g.beginPath();
      g.moveTo(0.1, 0.5);
      g.lineTo(0.9, 0.5);
      g.quadraticCurveTo(0.86, 0.9, 0.74, 0.92);
      g.lineTo(0.26, 0.92);
      g.quadraticCurveTo(0.14, 0.9, 0.1, 0.5);
      g.fill();
      g.restore();
      g.strokeStyle = "rgba(110,60,20,.45)";
      g.lineWidth = 0.022;
      for (let i = 1; i < 4; i++) {
        g.beginPath();
        g.moveTo(0.13 + i * 0.012, 0.5 + i * 0.1);
        g.lineTo(0.87 - i * 0.012, 0.5 + i * 0.1);
        g.stroke();
      }
      rod(g, [[0.08, 0.5], [0.92, 0.5]], 0.04, 0.04, "#c27f3e", L, { shadow: false });
    },
    butterfly(g, L) {
      blob(g, 0.3, 0.36, 0.2, 0.17, "#ffb347", L, { rot: -0.5, gl: 0.35 });
      blob(g, 0.7, 0.36, 0.2, 0.17, "#ffb347", L, { rot: 0.5, gl: 0.35 });
      blob(g, 0.33, 0.66, 0.14, 0.12, "#ff7eb6", L, { rot: 0.4, gl: 0.3 });
      blob(g, 0.67, 0.66, 0.14, 0.12, "#ff7eb6", L, { rot: -0.4, gl: 0.3 });
      rod(g, [[0.5, 0.28], [0.5, 0.74]], 0.04, 0.03, "#5b3a2a", L, { shadow: false });
    },
    cicada(g, L) {
      drawCicada(g, 0.5, 0.42, 0.42, L);
    },
    sm0(g, L) {
      drawSnowman(g, 0.5, 0.97, 0.95, 0, L);
    },
    sm1(g, L) {
      drawSnowman(g, 0.5, 0.97, 0.95, 1, L);
    },
    sm2(g, L) {
      drawSnowman(g, 0.5, 0.97, 0.95, 2, L);
    },
    sm3(g, L) {
      drawSnowman(g, 0.5, 0.97, 0.95, 3, L);
    },
  };
  const sprCache = new Map();
  const DPR = () => Math.min(window.devicePixelRatio || 1, 2);
  /** 점토 그림 → data URL (크기 px, 빛 방향 L) */
  function spr(name, px, L) {
    const c = Math.max(16, Math.round((px * DPR()) / 8) * 8), key = name + "|" + c + "|" + L.join(",");
    if (sprCache.has(key)) return sprCache.get(key);
    const cv = document.createElement("canvas");
    cv.width = cv.height = c;
    const g = cv.getContext("2d");
    g.setTransform(c, 0, 0, c, 0, 0);
    SPR[name](g, L);
    grain(g, c, c, 0.8);
    const url = cv.toDataURL("image/png");
    if (sprCache.size > 80) sprCache.clear();
    sprCache.set(key, url);
    return url;
  }

  /* ---------- 이모지 → 점토 느낌 (3단계 물건) ----------
     그림을 캔버스에 그린 뒤: 모양(알파)을 흐려 높이로 → 빛 쪽 밝게·반대쪽 어둡게 + 가장자리 살짝 어둡게 + 색을 조금 뭉개고 결 */
  const clayECache = new Map();
  function clayEmoji(ch, px) {
    const S = Math.max(48, Math.round((px * DPR()) / 8) * 8), key = ch + "|" + S;
    if (clayECache.has(key)) return Promise.resolve(clayECache.get(key));
    return KP.loadE([ch]).then(() => {
      const im = KP.eImage(ch);
      if (!im || !im.naturalWidth) return null;
      const cv = document.createElement("canvas");
      cv.width = cv.height = S;
      const g = cv.getContext("2d", { willReadFrequently: true });
      const pad = S * 0.1;
      g.drawImage(im, pad, pad, S - pad * 2, S - pad * 2);
      const id = g.getImageData(0, 0, S, S), d = id.data, n = S * S;
      const A = new Float32Array(n), H = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        A[i] = d[i * 4 + 3] / 255;
        const lum = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255;
        H[i] = A[i] * (0.82 + lum * 0.18);
      }
      // 상자 흐림 3번 (가로·세로) ≈ 부드러운 언덕
      const tmp = new Float32Array(n);
      const blur = (src, r) => {
        for (let pass = 0; pass < 3; pass++) {
          for (let y = 0; y < S; y++) {
            let s = 0;
            for (let x = -r; x <= r; x++) s += src[y * S + Math.min(S - 1, Math.max(0, x))];
            for (let x = 0; x < S; x++) {
              tmp[y * S + x] = s / (2 * r + 1);
              s += src[y * S + Math.min(S - 1, x + r + 1)] - src[y * S + Math.max(0, x - r)];
            }
          }
          for (let x = 0; x < S; x++) {
            let s = 0;
            for (let y = -r; y <= r; y++) s += tmp[Math.min(S - 1, Math.max(0, y)) * S + x];
            for (let y = 0; y < S; y++) {
              src[y * S + x] = s / (2 * r + 1);
              s += tmp[Math.min(S - 1, y + r + 1) * S + x] - tmp[Math.max(0, y - r) * S + x];
            }
          }
        }
      };
      blur(H, Math.max(2, Math.round(S * 0.035)));
      // 색 살짝 뭉개기 (잔선 줄이기)
      const C = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) C[i * 3 + k] = d[i * 4 + k] * A[i];
      const ch3 = new Float32Array(n);
      for (let k = 0; k < 3; k++) {
        for (let i = 0; i < n; i++) ch3[i] = C[i * 3 + k];
        blur(ch3, 1);
        for (let i = 0; i < n; i++) C[i * 3 + k] = ch3[i];
      }
      const Ab = A.slice();
      blur(Ab, 1);
      const lx = -0.5, ly = -0.62, lz = 0.6, ln = Math.hypot(lx, ly, lz);
      const r = rng(17), k2 = S / 60;
      for (let y = 1; y < S - 1; y++)
        for (let x = 1; x < S - 1; x++) {
          const i = y * S + x;
          if (A[i] < 0.01) continue;
          const nx = (H[i - 1] - H[i + 1]) * k2 * 6, ny = (H[i - S] - H[i + S]) * k2 * 6, nz = 1;
          const nn = Math.hypot(nx, ny, nz);
          const sh = (nx * lx + ny * ly + nz * lz) / (nn * ln);
          const ao = 0.78 + 0.22 * Math.min(1, H[i] * 2.2);
          const spec = Math.pow(Math.max(0, sh), 18) * 55;
          const ab = Math.max(0.01, Ab[i]);
          for (let k = 0; k < 3; k++) {
            let c = C[i * 3 + k] / ab;
            const gray = (C[i * 3] + C[i * 3 + 1] + C[i * 3 + 2]) / 3 / ab;
            c = c * 0.9 + gray * 0.1; // 채도 조금 낮춤 (점토는 무광)
            c = c * (0.62 + 0.5 * sh) * ao + spec + (r() - 0.5) * 9;
            d[i * 4 + k] = c;
          }
        }
      g.putImageData(id, 0, 0);
      const url = cv.toDataURL("image/png");
      clayECache.set(key, url);
      return url;
    });
  }
  const loadImg = (url) =>
    new Promise((res) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = () => res(null);
      im.src = url;
    });

  KP.game({
    id: "seasons",
    icon: "🌳",
    name: "사계절 나무",
    cat: "smart",
    levels: 3,
    score: "⭐",
    setup(ctx) {
      const U = KP.u,
        A = KP.audio;
      const IMG = "assets/play-clay/seasons/";
      KP.css("seasons", `
      .ss{flex:1;min-height:0;display:flex;flex-direction:column;gap:10px;padding:0 12px 12px}
      .ssScene{flex:1;min-height:0;position:relative;border-radius:28px;overflow:hidden;box-shadow:var(--shadow);background:#cfe6f5}
      .ssBg2{position:absolute;left:0;top:0;width:100%;height:100%;background-repeat:no-repeat;pointer-events:none;z-index:0;opacity:0}
      .ssTreeL{position:absolute;left:0;top:0;z-index:0;pointer-events:none;transform-origin:50% 96.3%;transition:transform 1.6s cubic-bezier(.3,1.25,.5,1)}
      .ssTreeL.t0{transform:scale(0)}
      .ssTreeL.t1{transform:scale(.3)}
      .ssSw{position:absolute;inset:0;transform-origin:50% 96.3%;animation:ssSway 6s ease-in-out infinite}
      @keyframes ssSway{0%,100%{transform:rotate(-.5deg)}50%{transform:rotate(.5deg)}}
      .ssSw canvas{position:absolute;inset:0;width:100%;height:100%;transition:opacity 1.2s}
      .ssSw canvas.off{opacity:0}
      .ssSpr{position:absolute;width:var(--s,40px);height:var(--s,40px);margin:calc(var(--s,40px)*-.5) 0 0 calc(var(--s,40px)*-.5);pointer-events:none;transition:transform .3s,opacity .5s}
      .ssSpr img{width:100%;height:100%;display:block}
      .ssSpr{animation:ssIn .8s .35s backwards}
      @keyframes ssIn{from{opacity:0;transform:scale(.4)}}
      .ssSpr.bud img{animation:ssBud 1.8s ease-in-out infinite}
      @keyframes ssBud{50%{transform:scale(1.12)}}
      .ssSpr.open{animation:ssBloom .5s cubic-bezier(.3,1.6,.5,1)}
      @keyframes ssBloom{from{transform:scale(.2) rotate(-40deg)}}
      .ssSpr.fruit img{animation:ssSwing 2.6s ease-in-out infinite;transform-origin:50% 10%}
      @keyframes ssSwing{50%{transform:rotate(8deg)}}
      .ssSpr.gone{opacity:0;transform:scale(.3)}
      .ssSpr.sing img{animation:ssBuzz .12s linear infinite}
      @keyframes ssBuzz{50%{transform:translateX(2px)}}
      .ssUi{position:absolute;left:0;top:0;pointer-events:none}
      .ssBtn{position:absolute;left:0;top:0;width:var(--s,90px);height:var(--s,90px);pointer-events:auto;touch-action:none;transition:opacity .45s,scale .45s}
      .ssBtn img{width:100%;height:100%;display:block;pointer-events:none;filter:drop-shadow(0 6px 5px rgba(60,40,20,.22))}
      .ssBtn.off{opacity:0;pointer-events:none!important;scale:.4}
      .ssSoil{border-radius:50%;background:radial-gradient(ellipse,rgba(255,236,170,.0),rgba(255,236,170,.0));transition:background .3s}
      /* 누를 흙 빛 고리는 가장 밝은 모습을 따로 한 장(::after)에 그려 두고 밝기만 바꿈 (매번 다시 칠하면 저가 태블릿이 버벅임) */
      .ssSoil::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;opacity:0;box-shadow:0 0 0 10px rgba(255,214,90,.45)}
      .ssSoil.ask{animation:none}
      .ssSoil.ask::after{animation:ssAsk 1.6s ease-in-out infinite}
      @keyframes ssAsk{50%{opacity:1}}
      .ssSoil.wet{background:radial-gradient(ellipse,rgba(40,20,6,.4) 30%,rgba(40,20,6,0) 70%)}
      .ssSoil .hole,.ssSoil .sprout{position:absolute;left:50%;transform:translate(-50%,-50%)}
      .ssSoil .hole{top:50%;width:36%;height:auto;opacity:0;transition:opacity .3s}
      .ssSoil.seeded .hole{opacity:1}
      .ssSoil .sprout{top:10%;width:34%;height:auto;transform:translate(-50%,-50%) scale(0);transform-origin:50% 100%;transition:transform .7s cubic-bezier(.3,1.6,.5,1)}
      .ssSoil.sprouted .sprout{transform:translate(-50%,-50%) scale(1)}
      .ssSun.shine::before{content:"";position:absolute;inset:-50%;border-radius:50%;background:radial-gradient(circle,rgba(255,236,120,.9),rgba(255,236,120,0) 65%);animation:ssGlow 1.4s ease-out forwards}
      @keyframes ssGlow{from{transform:scale(.4);opacity:1}to{transform:scale(1.6);opacity:0}}
      .ssSun img{animation:ssSpin 14s linear infinite}
      @keyframes ssSpin{to{transform:rotate(360deg)}}
      .ssCloud.ssHop img{animation:ssJump .4s}
      @keyframes ssJump{40%{transform:translateY(-8%) scale(1.06)}}
      .ssMan{width:var(--w,90px);height:var(--s,120px)}
      .ssMan img{position:absolute;inset:0;filter:drop-shadow(0 6px 5px rgba(70,90,130,.25))}
      .ssMan.ssSqz img{animation:ssBump .35s}
      @keyframes ssBump{40%{transform:scale(1.08,.94)}}
      .ssHeld{pointer-events:auto!important;touch-action:none}
      .ssHeld img{width:100%;height:100%;display:block;pointer-events:none;filter:drop-shadow(0 5px 4px rgba(60,40,20,.25));transition:transform .3s;transform-origin:30% 60%}
      .ssHeld.pour img{transform:rotate(28deg)}
      .ssBasket b{position:absolute;right:-8%;top:-10%;min-width:1.6em;height:1.6em;border-radius:1em;background:#fffaf2;color:#e0582c;font-size:max(16px,calc(var(--s,80px)*.24));display:flex;align-items:center;justify-content:center;box-shadow:0 3px 0 rgba(120,80,40,.18)}
      .ssBasket.ssSqz img{animation:ssBump .35s}
      .ssFly{position:absolute;left:0;top:0;z-index:8;pointer-events:none;width:var(--s,40px);height:var(--s,40px);transition:transform .7s cubic-bezier(.5,-0.3,.6,1)}
      .ssFly img{width:100%;height:100%}
      .ssBug{position:absolute;left:0;top:0;width:var(--s,44px);height:var(--s,44px);pointer-events:none!important;display:none;z-index:6}
      .ssBug.on{display:block}
      .ssBug img{width:100%;height:100%;animation:ssFlap .25s ease-in-out infinite alternate;transform-origin:50% 50%}
      @keyframes ssFlap{to{transform:scaleX(.55)}}
      .ssMeme{position:absolute;left:0;top:0;z-index:7;background:#fffaf2;border-radius:16px;padding:3px 10px;font-size:max(16px,2.4vmin);color:var(--ink);box-shadow:0 3px 0 rgba(120,80,40,.15);opacity:0;transition:opacity .4s;pointer-events:none!important;white-space:nowrap}
      .ssMeme.on{opacity:1}
      .ssFx{position:absolute;left:0;top:0;pointer-events:none!important;z-index:5}
      .ssTap{position:absolute;left:0;top:0;pointer-events:none;touch-action:none}
      .ssTap.on{pointer-events:auto}
      .ssLoad{position:absolute;left:50%;top:45%;transform:translate(-50%,-50%);z-index:9;background:rgba(255,250,240,.9);border-radius:999px;padding:.4em 1em;font-size:22px}
      .ssAsk{display:flex;gap:clamp(8px,1.6vw,18px);justify-content:center;flex:0 0 auto}
      .ssAsk .choice{flex:0 1 clamp(96px,min(18vw,22vh),180px);min-width:0;aspect-ratio:1/1.12;min-height:0;padding:6px;flex-direction:column;gap:2px;font-size:clamp(18px,2.6vw,26px);background:#fffaf2;border-radius:26px;box-shadow:0 6px 0 rgba(140,95,50,.18)}
      .ssAsk .choice img,.ssMini img.th{width:100%;flex:1;min-height:0;display:block;object-fit:cover;border-radius:18px}
      .ssSort{flex:1;min-height:0;display:grid;grid-template-columns:repeat(4,1fr);grid-template-rows:minmax(0,1fr) auto;gap:clamp(8px,1.4vw,16px)}
      .ssMini{min-height:0;border-radius:26px;padding:6px 6px 4px;display:flex;flex-direction:column;align-items:center;background:#fffaf2;box-shadow:0 6px 0 rgba(140,95,50,.16);font-size:clamp(18px,2.6vw,28px);color:var(--ink);transition:transform .2s;position:relative}
      .ssMini.dropHover{transform:scale(1.05);box-shadow:0 0 0 5px #ffd23f,0 6px 0 rgba(140,95,50,.16)}
      .ssMini.ssTell{animation:ssTell .7s 3}
      @keyframes ssTell{50%{transform:scale(1.05);box-shadow:0 0 0 7px #ffd23f,0 6px 0 rgba(140,95,50,.16)}}
      .ss .ssSort.odd{grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);grid-template-rows:minmax(0,1fr)}
      .ssOdd{min-width:0;min-height:0;display:grid;grid-template-columns:repeat(2,auto);gap:clamp(10px,2vw,24px);place-content:center}
      .ssOb.choice{width:var(--os);height:var(--os);--os:clamp(96px,min(18vw,25vh),200px);min-width:0;min-height:0;padding:6px;background:radial-gradient(circle at 50% 38%,#fffaf2,#f6e7d2)}
      .ssOb img{width:88%;height:88%;object-fit:contain;filter:drop-shadow(0 4px 3px rgba(80,40,20,.25));pointer-events:none}
      @media (orientation:portrait){.ss .ssSort.odd{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr) auto}.ssOb.choice{--os:clamp(96px,min(36vw,17vh),210px)}}
      .ssMini .got{position:absolute;left:6px;right:6px;bottom:2.2em;display:flex;flex-wrap:wrap;justify-content:center;gap:2px}
      .ssMini .got img{width:clamp(30px,4vw,48px);height:clamp(30px,4vw,48px);animation:popIn .3s;filter:drop-shadow(0 3px 2px rgba(60,40,20,.3))}
      .ssTray{grid-column:1/-1;display:flex;gap:clamp(14px,3vw,36px);justify-content:center;align-items:center;min-height:clamp(88px,14vh,134px);
        background:linear-gradient(#f7ead6,#efdcc0);border-radius:28px;padding:8px 12px;box-shadow:inset 0 -6px 0 rgba(160,110,60,.16),0 4px 0 rgba(120,80,40,.12)}
      .ssItem{width:clamp(76px,min(11vw,13vh),116px);height:clamp(76px,min(11vw,13vh),116px);border-radius:26px;background:radial-gradient(circle at 50% 38%,#fffaf2,#f6e7d2);box-shadow:0 6px 0 rgba(140,95,50,.18);position:relative;flex:none}
      .ssItem img{position:absolute;left:4%;top:4%;width:92%;height:92%;filter:drop-shadow(0 4px 3px rgba(80,40,20,.25));pointer-events:none}
      .ssItem.dragging{z-index:50;background:transparent;box-shadow:none}
      @media (max-aspect-ratio:3/4){
        .ssSort{grid-template-columns:repeat(2,1fr);grid-template-rows:minmax(0,1fr) minmax(0,1fr) auto}
        /* 세로 폰: 보기 4개를 2×2 로 크게(한 줄 4개는 그림이 작아 계절 구분이 어려웠음) */
        .ssAsk{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
        .ssAsk .choice{aspect-ratio:auto;height:clamp(100px,16vh,180px)}
      }
      @media (orientation:landscape) and (max-height:520px){
        .ss{flex-direction:row}
        .ssAsk{display:grid;grid-template-columns:repeat(2,auto);align-content:center}
        .ssAsk .choice{width:min(25vh,124px);height:min(38vh,134px);aspect-ratio:auto;flex:none;font-size:16px}
        .ssSort{grid-template-columns:repeat(4,1fr) auto;grid-template-rows:minmax(0,1fr)}
        .ssTray{grid-column:auto;flex-direction:column;gap:8px;min-height:0}
        .ssItem{width:min(22vh,84px);height:min(22vh,84px)}
        .ssMini .got img{width:28px;height:28px}
      }
    `);

      /* ---------- 계절 · 물건 ---------- */
      const SEA = [
        { name: "봄", em: "🌸" },
        { name: "여름", em: "☀️" },
        { name: "가을", em: "🍁" },
        { name: "겨울", em: "❄️" },
      ];
      // 계절 물건 (3단계) — [그림, 이름, 계절, 맞게 넣었을 때 말]
      const ITEMS = [
        ["🌸", "벚꽃", 0, "벚꽃은 봄에 활짝 펴요!"],
        ["🌷", "튤립", 0, "튤립은 봄에 펴요!"],
        ["🦋", "나비", 0, "봄에는 나비가 팔랑팔랑!", 1, "나비! 팔랑팔랑!"], // 여름에도 날아다님 → 여름에 넣어도 맞음
        ["🌱", "새싹", 0, "봄에는 새싹이 쏙 나와요!"],
        ["🐸", "개구리", 0, "봄에는 개구리가 깨어나요!", 1, "개구리! 딩동댕!"], // 여름에도 흔히 보임 → 여름도 맞음
        ["🍉", "수박", 1, "여름에는 시원한 수박!"],
        ["👙", "수영복", 1, "여름에는 수영복 입고 물놀이!"],
        ["🌻", "해바라기", 1, "해바라기는 여름에 펴요!"],
        ["⛱️", "파라솔", 1, "여름에는 바닷가에 가요!"],
        ["🍦", "아이스크림", 1, "여름에는 시원한 아이스크림!"],
        ["🌰", "밤", 2, "밤은 가을에 열려요!"],
        ["🍁", "단풍잎", 2, "가을에는 단풍잎이 빨개요!"],
        ["🍂", "낙엽", 2, "가을에는 낙엽이 떨어져요!"],
        ["🌾", "벼", 2, "가을에는 벼가 노랗게 익어요!"],
        ["🧤", "장갑", 3, "겨울에는 장갑을 껴요!"],
        ["⛄", "눈사람", 3, "겨울에는 눈사람을 만들어요!"],
        ["❄️", "눈송이", 3, "눈송이는 겨울에 내려요!"],
        ["🛷", "썰매", 3, "겨울에는 썰매를 타요!"],
        ["🧣", "목도리", 3, "겨울에는 목도리를 둘러요!"],
      ];
      // 배경 4장(1344×752, 같은 구도): 가운데 흙 자리 [u, v, 가로 반지름, 세로 반지름] — 계절마다 조금 다름
      const BGF = ["spring", "summer", "autumn", "winter"].map((n) => IMG + n + ".jpg");
      const SPOT = [
        [0.503, 0.806, 0.197, 0.083],
        [0.497, 0.767, 0.147, 0.067],
        [0.503, 0.739, 0.197, 0.083],
        [0.497, 0.783, 0.178, 0.072],
      ];
      // 빛이 오는 쪽(화면): 여름 그림은 해가 오른쪽 위
      const LIGHT = [[-0.6, -0.75], [0.55, -0.8], [-0.6, -0.72], [-0.45, -0.8]];
      ctx.BG = {
        file: BGF[0], img: [1344, 752], vh: 0.5, near: 0.2, fov: 34, focus: [0.5, 0.56], focusP: [0.5, 0.6],
        sun: [-0.5, 1, 0.7], sunCol: "#fff4e2", spots: { tree: [0.5, 0.79] },
      };

      /* ---------- 화면 ---------- */
      const wrap = U.el("div", "ss");
      const scene = U.el("div", "ssScene");
      const ask = U.el("div", "ssAsk");
      const sort = U.el("div", "ssSort");
      wrap.append(scene, ask, sort);
      ctx.body.appendChild(wrap);
      // 무대에 붙는 것들 (무대를 새로 만들 때마다 옮겨 붙임)
      const bg2 = U.el("div", "ssBg2");
      const treeL = U.el("div", "ssTreeL t0");
      const sw = U.el("div", "ssSw");
      const cvA = U.el("canvas", ""), cvB = U.el("canvas", "off");
      sw.append(cvA, cvB);
      treeL.appendChild(sw);
      const soil = U.el("button", "ssBtn ssSoil off", '<img class="hole" alt="" src=""><img class="sprout" alt="" src="">');
      soil.setAttribute("aria-label", "흙");
      const sun = U.el("button", "ssBtn ssSun off", '<img alt="" src="">');
      const cloud = U.el("button", "ssBtn ssCloud off", '<img alt="" src="">');
      const man = U.el("button", "ssBtn ssMan off", '<img alt="" src="">');
      const tapZone = U.el("div", "ssTap"); // 나무 근처 아무 데나 누르면 가장 가까운 꽃봉오리·사과
      const can = U.el("div", "ssHeld ssCan", '<img alt="" src="">');
      const basket = U.el("div", "ssHeld ssBasket", '<img alt="" src=""><b>0</b>');
      const bugs = [0, 1].map(() => U.el("div", "ssBug", '<img alt="" src="">'));
      const meme = U.el("div", "ssMeme", "맴맴");
      const fx = U.el("canvas", "ssFx");
      const fg = fx.getContext("2d");
      [soil, sun, cloud, man, tapZone, can].forEach((el) => ctx.fast(el, (e) => el._on && el._on(e)));
      const tapOnce = (el) =>
        new Promise((res) => {
          el._on = (e) => {
            el._on = null;
            res(e);
          };
        });

      /* ---------- 상태 ---------- */
      let season = 0,
        grown = false,
        rid = 0,
        sprites = [],
        bugsOn = false,
        leafRate = 0,
        treeKey = "",
        treeV = "act",
        bgK = -1,
        st = null,
        act = null,
        fw = null,
        TL = { x: 0, y: 0, w: 100, h: 100, S: 100 }; // 나무 층 자리 (px)
      const alive = (r) => r === rid && ctx._active;
      const off = (el, v) => el.classList.toggle("off", v);
      const L = () => LIGHT[season];

      /* ---------- 무대 ---------- */
      async function makeStage() {
        const CS = KP.clayStage;
        dropStage();
        const tok = (ctx._stTok = (ctx._stTok || 0) + 1); // 기다리는 사이 다시 불렸으면 옛 호출은 무대를 만들지 않음
        const slow = KP.store.get("seasons:flat", null);
        let flat = !CS.supported() || (slow && Date.now() - (slow.t || 0) < 7 * 864e5);
        if (!flat) {
          try {
            await CS.load();
          } catch (e) {
            flat = true;
          }
        }
        if (!ctx._active || tok !== ctx._stTok) return null;
        let s;
        const opt = {
          flat,
          qKey: "play3d:q",
          onLost: () => ctx._active && st === s && ctx.begin(true),
          onSlow: () => {
            if (!ctx._active || st !== s) return;
            KP.store.set("seasons:flat", { t: Date.now() });
            KP.toast("기기가 바빠서 그림으로 바꿨어요");
            ctx.begin(true);
          },
        };
        ctx.BG.file = BGF[Math.max(0, bgK)];
        try {
          s = CS.create(scene, ctx.BG, opt);
        } catch (e) {
          opt.flat = true;
          s = CS.create(scene, ctx.BG, opt);
        }
        st = ctx.st = s;
        // 배경 겹침 층·나무 층은 배경 바로 위(3D 인형 아래), 누르는 것들은 맨 위 층
        scene.insertBefore(treeL, s.bgEl.nextSibling);
        scene.insertBefore(bg2, treeL);
        bg2.style.opacity = 0;
        s.ui.append(fx, tapZone, soil, sun, cloud, man, meme, ...bugs);
        treeKey = "";
        s.onResize = () => layout();
        layout();
        return s;
      }
      function dropStage() {
        ctx.track = null;
        if (fw) fw.clear();
        fw = null;
        if (act) act.dispose();
        act = ctx.actor = null;
        if (st) st.dispose();
        st = ctx.st = null;
        treeL.remove();
        bg2.remove();
      }
      async function makeActor(s) {
        const U2 = KP.u, D = KP.DOLL;
        const dolls = await KP.dollActor.painted();
        if (st !== s || s.dead) return null;
        let pick;
        if (dolls.length) {
          const c = dolls.length > 1 ? dolls.filter((x) => x.id !== ctx.lastDoll) : dolls;
          const it = U2.pick(c);
          ctx.lastDoll = it.id;
          pick = { item: it };
        } else {
          const sp = U2.pick(D.ORDER.filter((x) => x !== ctx.lastDoll));
          ctx.lastDoll = sp;
          pick = { species: sp };
        }
        let a;
        try {
          a = s.gl ? await KP.dollActor.create(s, pick) : await KP.dollActor.create2D(s, pick);
        } catch (e) {
          console.warn("인형 준비 실패", e && e.message);
          if (st !== s || s.dead) return null;
          a = await KP.dollActor.create2D(s, { species: "bear" });
        }
        if (!a) return null;
        if (st !== s || s.dead) {
          a.dispose();
          return null;
        }
        return a;
      }

      /* ---------- 자리 잡기 (화면 크기가 바뀔 때마다) ---------- */
      const pxToGround = (x, y) => {
        const v = st.bc.view;
        return st.bc.ground((x + v.ox) / v.fw, (y + v.oy) / v.fh);
      };
      let dollAt = null,
        renderT = null;
      function layout() {
        if (!st || !st.bc) return;
        const W = st.w, H = st.h, sp = SPOT[season];
        fx.width = Math.round(W * Math.min(1.5, devicePixelRatio || 1));
        fx.height = Math.round(H * Math.min(1.5, devicePixelRatio || 1));
        fx.style.width = W + "px";
        fx.style.height = H + "px";
        fg.setTransform(fx.width / W, 0, 0, fx.height / H, 0, 0);
        if (bg2.style.backgroundImage) {
          bg2.style.backgroundSize = st.bgEl.style.backgroundSize;
          bg2.style.backgroundPosition = st.bgEl.style.backgroundPosition;
        }
        // 나무: 밑동 = 흙 자리 가운데(조금 뒤), 키 = 그림 높이의 62% (위로 잘리지 않게, 폭이 화면을 넘지 않게)
        const base = st.uvToPx(sp[0], sp[1] - sp[3] * 0.15);
        const fh = st.bc.view.fh;
        const S = Math.max(80, Math.min(fh * 0.62, (base.y - Math.max(14, H * 0.035)) / 1.07, (W * 0.96) / 0.92)); // 꼭대기 잎 뭉치까지 화면 안
        const cw = S * 1.12, chh = S * 1.08; // 수관 덩어리·그림자가 잘리지 않게 여유
        TL = { x: base.x, y: base.y, w: cw, h: chh, S };
        Object.assign(treeL.style, { width: cw + "px", height: chh + "px", left: base.x - cw / 2 + "px", top: base.y - chh + S * 0.04 + "px" });
        // 흙 자리 (누르는 곳)
        const sv = st.uvToPx(sp[0], sp[1]), rx = sp[2] * st.bc.view.fw, ry = sp[3] * fh;
        const sw2 = Math.min(W * 0.9, Math.max(110, rx * 1.5)), sh2 = Math.max(70, ry * 2.4);
        soil.style.cssText = `width:${sw2}px;height:${sh2}px;transform:translate(${sv.x - sw2 / 2}px,${sv.y - sh2 / 2}px)`;
        const hs = Math.max(60, S * 0.22);
        soil.querySelector(".sprout").style.width = hs + "px";
        soil.querySelector(".hole").style.width = Math.max(40, S * 0.12) + "px";
        // 해님(오른쪽 위)·구름(나무 왼쪽 위)·눈사람(나무 오른쪽)
        const ss = U.clamp(Math.min(W, H) * 0.2, 80, 150);
        sun.style.cssText = `--s:${ss}px;transform:translate(${W - ss * 1.08}px,${Math.max(6, H * 0.03)}px)`;
        const cs = U.clamp(S * 0.5, 110, 240);
        cloud.style.cssText = `--s:${cs}px;transform:translate(${U.clamp(base.x - cs * 0.95, 4, W - cs - 4)}px,${Math.max(4, base.y - S * 1.08 - cs * 0.1)}px)`;
        const mh = U.clamp(S * 0.42, 100, 260), mw = mh * 0.8;
        const mx = U.clamp(base.x + S * 0.34, mw * 0.5 + 4, W - mw * 0.5 - 4);
        man.style.cssText = `--s:${mh}px;--w:${mw}px;transform:translate(${mx - mw / 2}px,${base.y + ry * 0.6 - mh}px)`;
        tapZone.style.cssText = `width:${S}px;height:${S * 0.85}px;transform:translate(${base.x - S * 0.5}px,${base.y - S * 1.02}px)`;
        clearTimeout(renderT);
        renderT = setTimeout(() => ctx._active && st && renderTree(true), treeKey ? 220 : 0);
        placeSprites();
        // 인형: 나무 왼쪽 앞 (좁은 화면은 화면 안쪽으로)
        if (act) {
          const g0 = pxToGround(base.x, base.y + ry * 0.9) || st.spot("tree");
          act.setH(st.fitH(g0[0], g0[1], H > W ? 0.24 : 0.32));
          const bw = act.box().w || S * 0.3;
          // 세로 화면: 흙 자리가 화면 폭을 거의 다 차지해 옆에 설 곳이 없음 → 흙 자리 '뒤쪽 왼편'(풀밭)에 세워 흙을 가리지 않게
          const tall = H > W;
          const dx = U.clamp(tall ? sv.x - sw2 * 0.3 : base.x - cw * 0.44, bw * 0.6 + 4, W - bw * 0.6 - 4);
          dollAt = pxToGround(dx, tall ? sv.y - ry * 1.15 : base.y + ry * 1.05) || g0;
          if (act.a.state === "idle" && !act._jump && !ctx._dollEntering) act.place(dollAt[0], dollAt[1]);
        }
      }

      /* ---------- 나무 그리기 ---------- */
      let front = cvA;
      function renderTree(force) {
        if (!st) return;
        const key = season + treeV + "|" + Math.round(TL.S) + "|" + TL.w;
        if (!force && key === treeKey) return;
        const same = treeKey && treeKey.split("|")[0] === key.split("|")[0]; // 크기만 바뀜 → 겹치지 않고 바로
        treeKey = key;
        const d = Math.min(devicePixelRatio || 1, 1.5);
        const back = same ? front : front === cvA ? cvB : cvA;
        const cw = Math.round(TL.w * d), ch = Math.round(TL.h * d);
        back.width = cw;
        back.height = ch;
        const g = back.getContext("2d");
        g.clearRect(0, 0, cw, ch);
        const S = TL.S * d;
        g.setTransform(S, 0, 0, S, cw / 2, ch - S * 0.04);
        drawTree(g, season, treeV, L(), cw, ch);
        g.setTransform(1, 0, 0, 1, 0, 0);
        if (!same) {
          back.classList.remove("off");
          front.classList.add("off");
          front = back;
        }
      }
      /** 계절 장면 바꾸기. mode: "act"(아이가 할 일 준비) / "full"(다 된 모습) / "seed"(씨앗 심기 전) */
      function setSeason(k, mode) {
        const prev = season;
        season = k;
        setBg(k);
        [sun, cloud, man, soil].forEach((b) => {
          off(b, true);
          b._on = null;
        });
        tapZone._on = null;
        tapZone.classList.remove("on");
        soil.classList.remove("seeded", "wet", "sprouted", "ask");
        meme.classList.remove("on");
        setBugs(false);
        leafRate = 0;
        holdNone();
        // 다른 계절의 꽃잎·낙엽·눈은 스르르 사라짐
        parts.forEach((q) => {
          if ((q.k === "snow" && k !== 3) || (q.k === "leaf" && k !== 2) || (q.k === "petal" && k !== 0)) q.f = q.f || 1;
        });
        clearSprites();
        treeV = mode === "full" ? "full" : "act";
        if (mode === "seed") {
          treeL.className = "ssTreeL t0";
          off(soil, false);
        } else if (grown) treeL.className = "ssTreeL";
        if (prev !== k) layout();
        else renderTree();
        if (mode === "seed") return;
        if (k === 0) {
          if (mode === "act") addSprites("bud", DECO);
          else setBugs(true);
        } else if (k === 1) {
          if (mode === "act") {
            cloud.querySelector("img").src = spr("cloud", 200, L());
            off(cloud, false);
          } else addSprites("cicada", [[0.02, -0.25]], 0.13);
        } else if (k === 2) {
          addSprites("fruit", DECO);
          leafRate = mode === "act" ? 0.5 : 1.6;
        } else {
          man.dataset.n = mode === "act" ? "0" : "3";
          man.querySelector("img").src = spr("sm" + man.dataset.n, 200, L());
          off(man, false);
        }
      }
      /** 배경 바꾸기: 지금 그림을 위 층에 두고 아래에 새 그림 → 위 층을 서서히 투명하게 (두 장만) */
      let bgTok = 0;
      async function setBg(k, instant) {
        if (bgK === k || !st) return;
        const my = ++bgTok, s = st;
        const im = await Promise.race([loadImg(BGF[k]), new Promise((r) => setTimeout(r, 2500))]);
        if (my !== bgTok || st !== s || s.dead) return;
        const url = 'url("' + BGF[k] + '")';
        if (instant || bgK < 0 || !im) {
          s.bgEl.style.backgroundImage = url;
          bg2.style.opacity = 0;
          bgK = k;
          return;
        }
        bg2.style.transition = "none";
        bg2.style.backgroundImage = s.bgEl.style.backgroundImage;
        bg2.style.backgroundSize = s.bgEl.style.backgroundSize;
        bg2.style.backgroundPosition = s.bgEl.style.backgroundPosition;
        bg2.style.opacity = 1;
        s.bgEl.style.backgroundImage = url;
        void bg2.offsetWidth;
        bg2.style.transition = "opacity 1.3s ease";
        bg2.style.opacity = 0;
        bgK = k;
      }

      /* ---------- 나무 위 작은 그림 (꽃봉오리·사과·매미) ---------- */
      function clearSprites() {
        const old = sprites;
        sprites = [];
        old.forEach((s) => s.classList.add("gone"));
        setTimeout(() => old.forEach((s) => s.remove()), 600);
      }
      function addSprites(cls, pts, k) {
        const name = cls === "bud" ? "bud" : cls === "fruit" ? "apple" : cls;
        sprites = pts.map(([x, y]) => {
          const s = U.el("div", "ssSpr " + cls, '<img alt="" src="">');
          s._p = [x, y];
          s._k = k || (cls === "fruit" ? 0.15 : 0.14);
          s._name = name;
          sw.appendChild(s);
          return s;
        });
        placeSprites();
      }
      function placeSprites() {
        for (const s of sprites) {
          const px = Math.max(cls0(s) ? 46 : 30, s._k * TL.S);
          s.style.setProperty("--s", px + "px");
          s.style.left = 50 + (s._p[0] / 1.12) * 100 + "%";
          s.style.top = ((1.04 + s._p[1]) / 1.08) * 100 + "%";
          const name = s.classList.contains("open") ? "flower" : s._name;
          const img = s.querySelector("img"), src = spr(name, px, L());
          if (img.getAttribute("src") !== src) img.src = src;
        }
      }
      const cls0 = (s) => s.classList.contains("bud") || s.classList.contains("fruit") || s.classList.contains("open");
      function setBugs(on) {
        bugsOn = on;
        bugs.forEach((b) => {
          b.classList.toggle("on", on);
          if (on) b.querySelector("img").src = spr("butterfly", 48, LIGHT[0]);
        });
      }

      /* ---------- 인형 손에 든 것 (물뿌리개·바구니) ---------- */
      function holdNone() {
        if (fw) fw.clear();
        can._on = null;
        can.classList.remove("pour");
        if (act) {
          act.hug(false);
          pose({});
        }
      }
      function hold(el, nm, dx, dy, k, img) {
        if (!fw || !act) return;
        fw.clear();
        el.querySelector("img").src = img;
        const sz = Math.max(70, act.box().h * k);
        el.style.width = el.style.height = sz + "px";
        el.style.setProperty("--s", sz + "px");
        fw.add(el, nm, dx, dy);
      }

      /* ---------- 인형 몸짓: 놀이가 정하는 덧붙임 자세로 부드럽게 ---------- */
      let poseT = {},
        tiltOn = false;
      const pose = (o) => (poseT = o || {});
      const KEYS = ["fR", "fL", "uR", "uL", "nod", "tilt", "sway", "bob"];
      function poseStep(dt, t) {
        if (!act || !act.play) return;
        const p = act.play, k = Math.min(1, dt * 7);
        for (const key of KEYS) p[key] += ((poseT[key] || 0) - p[key]) * k;
        if (tiltOn) p.tilt += Math.sin(t * 2.6) * 0.012;
      }
      async function nodPat(n = 2) {
        for (let i = 0; i < n; i++) {
          pose({ nod: 0.38, fL: 0.7, fR: 0.4 });
          await ctx.wait(280);
          pose({ nod: 0.22, fL: 0.3, fR: 0.2 });
          await ctx.wait(220);
        }
        pose({});
      }

      /* ---------- 캔버스 (꽃잎 · 비 · 낙엽 · 눈 · 물) ---------- */
      let rainT = 0,
        waterT = 0;
      const parts = [];
      const rel = (el) => {
        const a = el.getBoundingClientRect(),
          s = scene.getBoundingClientRect();
        return { x: a.left - s.left, y: a.top - s.top, w: a.width, h: a.height };
      };
      let bugT = 0,
        drew = false;
      function step(dt) {
        if (!st || !st.w) return;
        const W = st.w, H = st.h, r = Math.random;
        const n = (kind) => parts.reduce((c, p) => c + (p.k === kind), 0);
        const ground = TL.y + SPOT[season][3] * st.bc.view.fh * 0.4;
        if (season === 0 && bugsOn && r() < dt * 1.6 && n("petal") < 14) parts.push({ k: "petal", x: TL.x + (r() - 0.5) * TL.w, y: TL.y - TL.S * 0.7, vx: 10 + r() * 20, vy: 22 + r() * 18, a: r() * 6, s: 4 + r() * 3 });
        if (season === 2 && leafRate && r() < dt * leafRate && n("leaf") < 18)
          parts.push({ k: "leaf", x: TL.x + (r() - 0.5) * TL.w * 0.7, y: TL.y - TL.S * (0.5 + r() * 0.35), vx: (r() - 0.5) * 30, vy: 26 + r() * 20, a: r() * 6, s: 6 + r() * 4, c: U.pick(["#ff9b3d", "#e8563b", "#ffc935", "#c9772f"]), fl: ground + r() * 20 });
        if (season === 3 && n("snow") < 60 && r() < dt * 14) parts.push({ k: "snow", x: r() * W, y: -6, vx: (r() - 0.5) * 14, vy: 26 + r() * 30, a: r() * 6, s: 2 + r() * 3 });
        if (rainT > 0) {
          rainT -= dt;
          const c = rel(cloud);
          for (let i = 0; i < 4; i++) parts.push({ k: "rain", x: c.x + c.w * (0.15 + r() * 0.7), y: c.y + c.h * 0.62, vx: 0, vy: 420 + r() * 160, a: 0, s: 1, fl: ground });
        }
        if (waterT > 0) {
          waterT -= dt;
          const c = rel(can);
          const wx = c.x + c.w * 0.9, wy = c.y + c.h * 0.36;
          for (let i = 0; i < 3; i++) parts.push({ k: "drop", x: wx + (r() - 0.5) * 10, y: wy, vx: 50 + r() * 40, vy: 20 + r() * 40, a: 0, s: 1, g: 1, fl: ground + 6 });
        }
        if (parts.length > 260) parts.splice(0, parts.length - 260);
        if (!parts.length && !drew) return;
        fg.clearRect(0, 0, W, H);
        drew = parts.length > 0;
        for (let i = parts.length - 1; i >= 0; i--) {
          const p = parts[i];
          p.a += dt * 2;
          if (p.f) {
            p.f -= dt * 1.5;
            if (p.f <= 0) {
              parts.splice(i, 1);
              continue;
            }
          }
          if (p.g) p.vy += 600 * dt;
          p.x += (p.vx + (p.k === "petal" || p.k === "leaf" || p.k === "snow" ? Math.sin(p.a) * 18 : 0)) * dt;
          p.y += p.vy * dt;
          if (p.y > (p.fl || H + 12) || p.x < -20 || p.x > W + 20) {
            parts.splice(i, 1);
            continue;
          }
          if (p.k === "rain" || p.k === "drop") {
            fg.strokeStyle = "rgba(110,190,240,.85)";
            fg.lineWidth = 3;
            fg.lineCap = "round";
            fg.beginPath();
            fg.moveTo(p.x, p.y);
            fg.lineTo(p.x, p.y + (p.k === "rain" ? 12 : 6));
            fg.stroke();
          } else {
            fg.globalAlpha = p.f ? Math.max(0, p.f) : 1;
            fg.fillStyle = p.k === "petal" ? "#ffb3cf" : p.k === "snow" ? "#ffffff" : p.c;
            fg.beginPath();
            if (p.k === "snow") fg.arc(p.x, p.y, p.s, 0, 6.29);
            else fg.ellipse(p.x, p.y, p.s, p.s * 0.55, p.a, 0, 6.29);
            fg.fill();
            fg.globalAlpha = 1;
          }
        }
      }
      function bugStep(dt) {
        if (!bugsOn || !st) return;
        bugT += dt;
        const bs = U.clamp(TL.S * 0.12, 36, 70);
        bugs.forEach((b, i) => {
          const t = bugT * (0.5 + i * 0.15) + i * 2;
          const x = TL.x + Math.sin(t * 0.8) * TL.w * 0.55 - bs / 2,
            y = TL.y - TL.S * (0.75 + Math.sin(t * 1.9) * 0.12 - i * 0.18);
          b.style.setProperty("--s", bs + "px");
          b.style.transform = "translate(" + x + "px," + y + "px) scaleX(" + (Math.cos(t * 0.8) > 0 ? -1 : 1) + ") rotate(" + Math.sin(t * 9) * 8 + "deg)";
        });
      }

      /* ---------- 소리 ---------- */
      const chime = (i) => A.note(A.SCALE[i % A.SCALE.length], { inst: "bell", dur: 0.45, vol: 0.18 });
      const arp = (ns) => ns.forEach((nn, i) => A.note(nn, { inst: "bell", dur: 0.5, vol: 0.14, when: i * 0.09 }));
      function cicadaSing() {
        const c = sprites.find((s) => s._name === "cicada");
        if (c) c.classList.add("sing");
        const r = c ? rel(c) : { x: TL.x, y: TL.y - TL.S * 0.3, w: 40, h: 40 };
        meme.style.transform = `translate(${r.x + r.w * 0.9}px,${r.y - r.h * 0.2}px)`;
        meme.classList.add("on");
        for (let i = 0; i < 4; i++) A.tone(1300, { to: 1500, dur: 0.16, vol: 0.03, when: i * 0.32, type: "triangle" });
        ctx.after(1500, () => {
          if (c) c.classList.remove("sing");
          meme.classList.remove("on");
        });
      }
      const sparkle = (x, y, n = 8) => KP.pfx.burst(st.ui, x, y, "spark", n, ctx);

      /* ---------- 1단계: 씨앗 → 나무 ---------- */
      async function seedPhase(r) {
        setSeason(0, "seed");
        soil.querySelector(".hole").src = spr("hole", 60, L());
        soil.querySelector(".sprout").src = spr("sprout", 90, L());
        soil.classList.add("ask");
        ctx.say("씨앗을 콕 심어 봐요!");
        ctx.hint(() => soil, "흙을 콕 눌러요!");
        await tapOnce(soil);
        if (!alive(r)) return false;
        soil.classList.remove("ask");
        ctx.hint(null);
        // 인형이 손에 든 씨앗을 흙에 쏙 → 고개 숙여 톡톡
        const sr = rel(soil);
        const from = act ? act.anchor("handL") : { x: sr.x, y: sr.y - 80 };
        await flyTo("seed", Math.max(30, TL.S * 0.07), from, { x: sr.x + sr.w / 2, y: sr.y + sr.h / 2 }, 600);
        if (!alive(r)) return false;
        soil.classList.add("seeded");
        A.sfx("drop");
        await nodPat(2);
        if (!alive(r)) return false;
        // 물뿌리개: 인형이 들고 있음 → 아이가 누르면 기울여 물을 줌
        hold(can, "handL", 0.16, -0.02, 0.42, spr("can", 120, L()));
        ctx.say("씨앗을 심었어요! 물뿌리개를 눌러 물을 줘요!");
        ctx.hint(() => can, "물뿌리개를 눌러요!");
        await tapOnce(can);
        if (!alive(r)) return false;
        can.classList.add("pour");
        pose({ fL: 0.75, nod: 0.15 });
        waterT = 1.2;
        A.sfx("water");
        ctx.after(400, () => A.sfx("water"));
        ctx.hint(null);
        await ctx.wait(1300);
        if (!alive(r)) return false;
        holdNone();
        soil.classList.add("wet", "sprouted");
        A.sfx("sparkle");
        sun.querySelector("img").src = spr("sun", 150, L());
        off(sun, false);
        ctx.say("새싹이 쏙 나왔어요! 해님을 눌러요!");
        ctx.hint(() => sun, "해님을 눌러요!");
        await tapOnce(sun);
        if (!alive(r)) return false;
        U.replay(sun, "shine");
        arp(["C5", "E5", "G5", "C6"]);
        ctx.hint(null);
        await ctx.wait(600);
        if (!alive(r)) return false;
        off(sun, true);
        soil.classList.remove("sprouted");
        treeL.className = "ssTreeL";
        A.sfx("levelup");
        for (let i = 0; i < 4; i++) ctx.after(i * 260, () => st && sparkle(TL.x + U.randf(-0.3, 0.3) * TL.w, TL.y - TL.S * U.randf(0.3, 0.9), 6));
        grown = true;
        if (act) act.happy();
        await ctx.say("쑥쑥 자라서 나무가 됐어요!");
        await ctx.wait(800);
        off(soil, true);
        return alive(r);
      }
      /** 작은 그림 하나를 a → b 로 휙 (포물선 느낌) */
      function flyTo(name, size, a, b, ms) {
        const f = U.el("div", "ssFly", '<img alt="" src="' + spr(name, size, L()) + '">');
        f.style.setProperty("--s", size + "px");
        f.style.transition = "none";
        f.style.transform = `translate(${a.x - size / 2}px,${a.y - size / 2}px)`;
        st.ui.appendChild(f);
        void f.offsetWidth;
        f.style.transition = `transform ${ms}ms cubic-bezier(.5,-0.4,.6,1)`;
        f.style.transform = `translate(${b.x - size / 2}px,${b.y - size / 2}px) scale(.8)`;
        return ctx.wait(ms + 30).then(() => f.remove());
      }

      /* ---------- 1단계: 계절마다 할 일 ---------- */
      function nearSpot(e, list) {
        let best = null,
          bd = 1e9;
        list.forEach((s) => {
          const b = s.getBoundingClientRect();
          const d = Math.hypot(e.clientX - (b.left + b.width / 2), e.clientY - (b.top + b.height / 2));
          if (d < bd) {
            bd = d;
            best = s;
          }
        });
        return best;
      }
      function spotsDone(cls, onEach) {
        return new Promise((res) => {
          const left = () => sprites.filter((s) => s.classList.contains(cls));
          const hint = () => {
            if (left().length) ctx.hint(() => left()[0], null);
          };
          hint();
          tapZone.classList.add("on");
          tapZone._on = (e) => {
            const s = nearSpot(e, left());
            if (!s) return;
            onEach(s);
            if (!left().length) {
              tapZone._on = null;
              tapZone.classList.remove("on");
              ctx.hint(null);
              res();
            } else hint();
          };
        });
      }
      async function spring(r) {
        setSeason(0, "act");
        ctx.say("봄이 왔어요! 꽃봉오리를 콕콕 눌러 꽃을 피워요!");
        let i = 0;
        await spotsDone("bud", (s) => {
          s.classList.remove("bud");
          s.classList.add("open");
          s.querySelector("img").src = spr("flower", s._k * TL.S, L());
          U.replay(s, "open");
          A.sfx("pop");
          chime(i++ * 2);
          if (act) {
            if (i % 2) act.hop();
            else pose({ uR: 1.2 });
            ctx.after(400, () => pose({}));
          }
        });
        if (!alive(r)) return false;
        treeV = "full";
        renderTree();
        ctx.after(1200, () => alive(r) && season === 0 && clearSprites());
        setBugs(true);
        A.sfx("sparkle");
        if (act) act.wave(1.6);
        await ctx.say("꽃이 활짝 피었어요! 나비가 날아왔어요!");
        await ctx.wait(900);
        if (!alive(r)) return false;
        return seasonWin({ msg: "봄 🌸", quiet: true });
      }
      async function summer(r) {
        setSeason(1, "act");
        ctx.say("여름이 왔어요! 구름을 눌러 비를 내려요!");
        for (let k = 0; k < 3; k++) {
          ctx.hint(() => cloud, "구름을 눌러요!");
          await tapOnce(cloud);
          if (!alive(r)) return false;
          ctx.hint(null);
          U.replay(cloud, "ssHop");
          cloud.querySelector("img").src = spr("rainCloud", 200, L());
          rainT = 1.2;
          pose({ uR: 2.3, uL: 2.3, nod: -0.1 }); // 비 온다! 두 손을 머리 위로
          A.sfx("water");
          ctx.after(350, () => A.sfx("water"));
          ctx.after(700, () => A.sfx("water"));
          await ctx.wait(1300);
          if (!alive(r)) return false;
          pose({});
          cloud.querySelector("img").src = spr("cloud", 200, L());
        }
        off(cloud, true);
        arp(["G5", "C6", "E6"]);
        await ctx.wait(700);
        if (!alive(r)) return false;
        addSprites("cicada", [[0.02, -0.25]], 0.13);
        cicadaSing();
        if (act) act.happy();
        await ctx.say("시원한 소나기! 매미가 맴맴 노래해요!");
        await ctx.wait(700);
        if (!alive(r)) return false;
        return seasonWin({ msg: "여름 ☀️", quiet: true });
      }
      async function autumn(r) {
        setSeason(2, "act");
        // 인형이 바구니를 두 손으로 들고 있음
        if (act) act.hug(true);
        hold(basket, "belly", 0, 0.1, 0.42, spr("basket", 120, L()));
        basket.querySelector("b").textContent = "0";
        ctx.say("가을이 왔어요! 빨간 사과를 따서 바구니에 담아요!");
        let got = 0;
        await spotsDone("fruit", (s) => {
          s.classList.remove("fruit");
          const a = rel(s), b = rel(basket);
          s.style.visibility = "hidden";
          flyTo("apple", a.w, { x: a.x + a.w / 2, y: a.y + a.h / 2 }, { x: b.x + b.w / 2, y: b.y + b.h * 0.35 }, 700);
          A.sfx("pick");
          const n = ++got;
          ctx.after(700, () => {
            basket.querySelector("b").textContent = n;
            U.replay(basket, "ssSqz");
            A.sfx("drop");
            if (act) act.hop();
          });
        });
        if (!alive(r)) return false;
        await ctx.wait(800);
        if (!alive(r)) return false;
        leafRate = 2.2;
        A.sfx("whoosh");
        if (act) act.happy();
        await ctx.say("사과를 다 땄어요! 나뭇잎이 알록달록 떨어져요!");
        await ctx.wait(900);
        if (!alive(r)) return false;
        holdNone();
        return seasonWin({ msg: "가을 🍁", quiet: true });
      }
      async function winter(r) {
        setSeason(3, "act");
        ctx.say("겨울이 왔어요! 눈을 콕콕 눌러 눈사람을 만들어요!");
        for (let k = 1; k <= 3; k++) {
          ctx.hint(() => man, "눈을 콕 눌러요!");
          await tapOnce(man);
          if (!alive(r)) return false;
          man.dataset.n = String(k);
          man.querySelector("img").src = spr("sm" + k, 200, L());
          U.replay(man, "ssSqz");
          const mr = rel(man);
          sparkle(mr.x + mr.w / 2, mr.y + mr.h * 0.5, 5);
          A.sfx(k === 3 ? "sparkle" : "boing");
          chime(k * 2);
          nodPat(1); // 인형도 토닥토닥
        }
        ctx.hint(null);
        if (act) {
          act.happy();
          act.wave(1.4);
        }
        await ctx.say("눈사람 완성!");
        await ctx.wait(600);
        if (!alive(r)) return false;
        ctx.score.add();
        ctx.noStar(); // 한 바퀴(틀릴 수 없는 판) — 단계는 올리되 열쇠 별은 2·3단계에서만
        return ctx.win({ big: true, msg: "{부름} 사계절 박사!" });
      }
      /** 봄·여름·가을 축하: 빛나는 것을 누르기만 하는(틀릴 수 없는) 판 → 축하·마지막 판 처리만, 단계·열쇠 별에는 넣지 않음 */
      function seasonWin(o) {
        return ctx.win(Object.assign({}, o, { noLevel: true }));
      }
      async function cycle(r) {
        if (!grown && !(await seedPhase(r))) return;
        for (const f of [spring, summer, autumn, winter]) if (!(await f(r)) || !alive(r)) return;
        setSeason(0, "full");
        A.sfx("sparkle");
        await ctx.say("다시 봄이 와요!");
        await ctx.wait(900);
        if (alive(r)) next();
      }

      /* ---------- 작은 정원 그림 (2·3단계 보기) ---------- */
      const thumbs = {};
      async function thumb(k) {
        if (thumbs[k]) return thumbs[k];
        const im = await loadImg(BGF[k]);
        const cw = 320, ch = 380, c = document.createElement("canvas");
        c.width = cw;
        c.height = ch;
        const g = c.getContext("2d");
        const sp = SPOT[k];
        // 흙 자리 둘레를 잘라 그림 (가로 0.5 · 세로 0.45 정도)
        const sw0 = 0.4 * 1344, sh0 = sw0 * (ch / cw);
        const sx = sp[0] * 1344 - sw0 / 2, sy = U.clamp(sp[1] * 752 + sh0 * 0.2 - sh0, 0, 752 - sh0);
        if (im) g.drawImage(im, sx, sy, sw0, sh0, 0, 0, cw, ch);
        else {
          g.fillStyle = ["#bfe6c8", "#9fd6ff", "#ffd9a8", "#e6eef8"][k];
          g.fillRect(0, 0, cw, ch);
        }
        const bx = ((sp[0] * 1344 - sx) / sw0) * cw, by = ((sp[1] * 752 - sp[3] * 752 * 0.15 - sy) / sh0) * ch;
        const S = ch * 0.64;
        g.setTransform(S, 0, 0, S, bx, by);
        drawTree(g, k, "full", LIGHT[k], cw, ch, true);
        g.setTransform(1, 0, 0, 1, 0, 0);
        thumbs[k] = c.toDataURL("image/jpeg", 0.85);
        return thumbs[k];
      }

      /* ---------- 2단계: 다음은 어떤 계절? ---------- */
      let lastQ = -1,
        round2 = 0;
      async function quizNext(r) {
        let k = U.rand(4);
        if (k === lastQ) k = (k + 1 + U.rand(3)) % 4;
        lastQ = k;
        grown = true;
        treeL.className = "ssTreeL";
        setSeason(k, "full");
        const nx = (k + 1) % 4,
          now = SEA[k].name,
          nxt = SEA[nx].name;
        const th = await Promise.all([0, 1, 2, 3].map(thumb));
        if (!alive(r)) return;
        const q = now + " 다음은 어떤 계절일까요?";
        ctx.say("지금은 " + now + "이에요. 다음은 어떤 계절일까요?");
        if (act) {
          tiltOn = true;
          pose({ tilt: 0.12 });
        }
        // 보기는 늘 봄·여름·가을·겨울 순서(순서 익히기) — 다만 판 넷 중 하나는 섞어서 '지금 바로 오른쪽' 자리로 맞히지 않게(3단계 전 연습)
        let seq = [0, 1, 2, 3];
        if (round2 % 4 === 3) while (seq.every((v, i) => v === i)) seq = U.shuffle(seq);
        const btns = ctx.choices(ask, seq, {
          cls: "ssCh",
          render: (v) => '<img alt="" src="' + th[v] + '"><span>' + SEA[v].name + "</span>",
          right: (v) => v === nx,
          wrongMsg: (v) => {
            if (act) {
              pose({ tilt: -0.2 }); // 갸웃
              ctx.after(900, () => pose({ tilt: 0.12 }));
            }
            return v === k ? "지금이 " + now + "이에요. 그 다음 계절을 찾아봐요!" : q;
          },
          onRight: async () => {
            ctx.hint(null);
            tiltOn = false;
            pose({});
            setSeason(nx, "full");
            if (nx === 1) ctx.after(400, cicadaSing);
            if (act) act.happy();
            arp(["C5", "E5", "G5", "C6"]);
            KP.voice.say("딩동댕! " + now + " 다음은 " + nxt + "!");
            ctx.score.add();
            round2++;
            await ctx.wait(2200);
            if (!alive(r)) return;
            const big = round2 % 4 === 0;
            const ok = await ctx.win({ big, msg: big ? "{부름} 계절 박사!" : nxt + " " + SEA[nx].em, quiet: !big });
            if (ok) next();
          },
        });
        ctx.hint(() => btns.find((b) => b.dataset.right), q);
      }

      /* ---------- 3단계: 계절 물건 나누기 ---------- */
      let lastItems = [],
        round3 = 0;
      async function sortNext(r) {
        sort.innerHTML = "";
        sort.classList.remove("odd");
        if (round3 % 3 === 1) return oddNext(r);
        const th = await Promise.all([0, 1, 2, 3].map(thumb));
        if (!alive(r)) return;
        const trees = SEA.map((s, k) => {
          const t = U.el("div", "ssMini k" + k, '<img class="th" alt="" src="' + th[k] + '"><span>' + s.name + '</span><div class="got"></div>');
          t.dataset.k = k;
          sort.appendChild(t);
          return t;
        });
        const tray = U.el("div", "ssTray");
        sort.appendChild(tray);
        // 서로 다른 계절 3개 (지난 판과 같은 물건은 되도록 피함)
        const ks = U.sample([0, 1, 2, 3], 3);
        const pick = ks.map((k) => {
          const pool = ITEMS.filter((it) => it[2] === k && !lastItems.includes(it[0]));
          return U.pick(pool.length ? pool : ITEMS.filter((it) => it[2] === k));
        });
        lastItems = pick.map((p) => p[0]);
        const imgs = await Promise.all(pick.map((it) => clayEmoji(it[0], 110).catch(() => null)));
        if (!alive(r)) return;
        const src = (it) => imgs[pick.indexOf(it)] || KP.esrc(it[0]);
        // 나무 4그루(놓을 곳 4곳) 중에서 고르는 판 = 보기 충분 → 열쇠 별 받을 수 있음.
        // fewChoice(false): 놀이가 직접 정함(KP.drag 자동 판정 끔). 자동 판정도 놓을 곳이 4곳이라 같은 결과지만 뜻을 분명히 함
        ctx.fewChoice(false);
        let left = pick.length;
        const els = U.shuffle(pick.slice()).map((it, i) => {
          const el = U.el("div", "ssItem item", '<img alt="" draggable="false" src="' + src(it) + '">');
          el.style.setProperty("--i", i);
          el.dataset.k = it[2]; // 점검용
          tray.appendChild(el);
          let no = 0;
          const d = KP.drag(el, {
            targets: () => trees,
            accept: (t) => +t.dataset.k === it[2] || +t.dataset.k === it[4],
            // 두 번째부터는 물건 이야기로 계절을 알려 주고 그 나무가 반짝 (예전엔 몇 번을 틀려도 같은 말뿐)
            onReject: (t) => {
              ctx.miss(t, ++no < 2 ? "음, 다른 계절일까요?" : it[3]);
              if (no > 1) U.replay(trees[it[2]], "ssTell");
            },
            onDrop: (t) => {
              if (!t || !alive(r)) return;
              d.lock();
              el.remove();
              t.querySelector(".got").insertAdjacentHTML("beforeend", '<img alt="" src="' + src(it) + '">');
              U.replay(t, "jump");
              A.sfx("snap");
              chime(it[2] * 2);
              KP.voice.say(+t.dataset.k === it[2] ? it[3] : it[5]);
              left--;
              if (!left) done();
              else hint();
            },
          });
          return el;
        });
        const hint = () => {
          const el = els.find((x) => x.isConnected);
          if (el) ctx.hint(() => (el.isConnected ? el : null), "물건을 끌어서 알맞은 계절 나무에 넣어요!");
        };
        ctx.say("물건을 끌어서 알맞은 계절 나무에 넣어요!");
        hint();
        const done = async () => {
          ctx.hint(null);
          ctx.score.add();
          round3++;
          await ctx.wait(1600);
          if (!alive(r)) return;
          const big = round3 % 3 === 0;
          const ok = await ctx.win({ big, msg: big ? "{부름} 계절 박사!" : "다 넣었다!" });
          if (ok) next();
        };
      }

      /** 이상한 것 찾기: 계절 그림 + 물건 4개 중 그 계절이 아닌 것 하나 */
      let lastOddK = -1;
      async function oddNext(r) {
        const k = U.pick([0, 1, 2, 3].filter((x) => x !== lastOddK));
        lastOddK = k;
        const s = SEA[k];
        const inK = U.sample(ITEMS.filter((it) => it[2] === k), 3);
        const it0 = U.pick(ITEMS.filter((it) => it[2] !== k && it[4] == null));
        const list = U.shuffle([...inK, it0]);
        const [th, ...imgs] = await Promise.all([thumb(k), ...list.map((it) => clayEmoji(it[0], 130).catch(() => null))]);
        if (!alive(r)) return;
        sort.classList.add("odd");
        const pic = sort.appendChild(U.el("div", "ssMini", '<img class="th" alt="" src="' + th + '"><span>' + s.name + "</span>"));
        const box = sort.appendChild(U.el("div", "ssOdd"));
        const q = s.name + "인데 이상한 게 있어요! 찾아봐요!";
        ctx.say("🔍 " + q);
        const btns = ctx.choices(box, list, {
          cls: "ssOb",
          render: (it) => '<img alt="" src="' + (imgs[list.indexOf(it)] || KP.esrc(it[0])) + '">',
          right: (it) => it === it0,
          wrongMsg: (it) => it[3],
          onRight: async (it) => {
            ctx.hint(null);
            A.sfx("sparkle");
            chime(it[2] * 2);
            U.replay(pic, "jump");
            ctx.score.add();
            round3++;
            await KP.voice.say("찾았다! " + it[3]);
            await ctx.wait(500);
            if (!alive(r)) return;
            const ok = await ctx.win({ msg: "찾았다!", quiet: true });
            if (ok) next();
          },
        });
        ctx.hint(() => btns.find((b) => b.dataset.right), q);
      }

      /* ---------- 판 고르기 ---------- */
      async function next() {
        const r = ++rid;
        const lv = ctx.level;
        ctx.hint(null);
        tiltOn = false;
        pose({});
        scene.style.display = lv === 3 ? "none" : "";
        ask.style.display = lv === 2 ? "" : "none";
        sort.style.display = lv === 3 ? "" : "none";
        ask.innerHTML = "";
        if (lv === 3) {
          if (st) dropStage(); // 3단계는 무대(3D) 없이 — 그래픽 메모리 돌려줌
          return sortNext(r);
        }
        if (!st) {
          if (!(await ready(r))) return;
        }
        if (lv === 1) cycle(r);
        else quizNext(r);
      }
      /** 무대 + 인형 준비 (처음·다시 만들 때) */
      async function ready(r) {
        scene.querySelectorAll(".ssLoad").forEach((e) => e.remove());
        const wait = U.el("div", "ssLoad", KP.E("🌳") + " 준비 중");
        const wt = ctx.after(400, () => scene.appendChild(wait));
        const s = await makeStage();
        if (!s || !alive(r)) {
          ctx.cancel(wt);
          wait.remove();
          return false;
        }
        const a = await makeActor(s);
        ctx.cancel(wt);
        wait.remove();
        if (!alive(r) || st !== s) {
          if (a) a.dispose();
          return false;
        }
        act = ctx.actor = a;
        fw = a ? KP.dollFollow(s.ui, a, { cls: "dfT" }) : null;
        if (a) {
          // 왼쪽 밖에서 폴짝 들어옴
          layout();
          ctx._dollEntering = true;
          const tgt = dollAt || s.spot("tree");
          a.place(tgt[0] - s.pxToWorld(tgt[0], tgt[1], s.w * 0.5), tgt[1]);
          a.jumpTo(tgt[0], tgt[1], 0.8, 0.5).then(() => {
            ctx._dollEntering = false;
            layout();
          });
        }
        ctx.loop((dt) => {
          if (st !== s || s.dead) return false;
          s.tick(dt);
          poseStep(dt, s.time);
          if (fw) fw.update();
          step(dt);
          bugStep(dt);
        });
        // 점검용
        ctx.ssState = () => ({ season, grown, gl: !!(st && st.gl), painted: !!(act && act.painted), who: act && act.name, tree: treeL.className, bg: bgK, sprites: sprites.length, level: ctx.level });
        return true;
      }
      ctx.begin = (again) => {
        rid++;
        parts.length = 0;
        rainT = waterT = 0;
        if (!again) round2 = round3 = 0;
        dropStage();
        if (!again) {
          grown = false;
          bgK = -1;
          season = 0;
        }
        next();
      };
      ctx.drop = () => {
        rid++;
        dropStage();
        holdNone();
      };
      ctx.ssParts = {
        soil, sun, cloud, man, can, tapZone,
        sprites: () => sprites,
      };
      // 점검용
      ctx.ssDbg = { setSeason, tree: () => [cvA.className, cvB.className, front === cvA ? "A" : "B", treeKey, getComputedStyle(cvA).opacity, getComputedStyle(cvB).opacity] };
    },
    start(ctx) {
      ctx.begin();
    },
    stop(ctx) {
      ctx.drop();
    },
  });
})();

;

/* ==== js/games/smart/shadow.js ==== */
/* 그림자 찾기 — 위 그림과 똑같은 그림자를 골라요. 맞히면 그림자에 색이 아래부터 차올라요.
   1단계: 3개, 모양이 확 다른 것 / 2단계: 3개, 같은 무리(바다·새·탈것·과일)
   3단계: 4개, 윤곽이 비슷한 무리(동물 얼굴 등) */
"use strict";
KP.game({
  id: "shadow",
  icon: "🌓",
  name: "그림자 찾기",
  cat: "smart",
  art: "clay", // 문제의 그림·그림자는 모두 "flat"(또렷한 SVG) — 맞힌 뒤 나타나는 주인공 그림만 점토
  levels: 3,
  score: "⭐",
  setup(ctx) {
    const U = KP.u;
    KP.css("shadow", `
      .shdWrap{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;padding:calc(var(--hz) + 6px) 12px 16px}
      /* 점토 탁자 위: 그림 카드와 그림자 판에 두께·닿은 그림자만. 그림자 그림은 또렷한 SVG 그대로 */
      .shdPic{position:relative;font-size:var(--psz);line-height:1;background:#fff;border-radius:36px;padding:clamp(12px,2vw,22px);box-shadow:0 8px 0 #e0c98f,5px 13px 12px rgba(60,35,15,.3);border:5px solid #ffe7a3}
      .shdPic .e{display:block}
      .shdPic .shdClay{position:absolute;left:8%;top:8%;width:84%;height:84%;animation:shdIn .45s cubic-bezier(.2,1.6,.4,1) backwards}
      .shdPic.clay>.e:first-child{visibility:hidden}
      @keyframes shdIn{from{transform:scale(.3) rotate(-14deg);opacity:0}}
      .shdOn .shdBtn{box-shadow:0 7px 0 #b9c3d8,5px 13px 12px rgba(60,35,15,.3)}
      .shdOn .shdBtn:active{transform:translateY(5px) scale(.94);box-shadow:0 2px 0 #b9c3d8,2px 5px 6px rgba(60,35,15,.3)}
      .shdOn .shdBtn.right{box-shadow:0 7px 0 #8fd3a3,5px 13px 12px rgba(60,35,15,.3)}
      .shdOn .tbFr{left:15%}
      @media (max-aspect-ratio:1/1){.shdOn .tbFr{left:20%}}
      /* 가로 화면: 그림은 왼쪽, 그림자는 오른쪽 (탁자 뒤 벽만큼 높이가 줄어도 그림 크기는 그대로) */
      @media (min-aspect-ratio:1/1){.shdWrap{flex-direction:row;justify-content:center;gap:clamp(16px,3.4vw,44px)}}
      .shdPic.fly{animation:shdFly .9s}
      @keyframes shdFly{30%{transform:translateY(-18px) rotate(-6deg) scale(1.08)}60%{transform:translateY(0) rotate(4deg)}}
      .shdGrid{--sz:var(--szl);display:grid;grid-template-columns:repeat(var(--cl),auto);gap:clamp(12px,2.4vw,28px);justify-content:center}
      @media (max-aspect-ratio:1/1){.shdGrid{--sz:var(--szp);grid-template-columns:repeat(var(--cp),auto)}.shdWrap{--psz:var(--pszp)!important}
        /* 세로 폰 보기 3개: 2+1 (셋째는 가운데) → 그림자를 크게 */
        .shdGrid.three>.shdBtn:nth-child(3){grid-column:1/-1;justify-self:center}}
      .shdBtn{background:#e9eef8;border-radius:28px;padding:clamp(8px,1.2vw,14px)}
      .shdBox{position:relative;display:block;width:var(--sz);height:var(--sz);font-size:var(--sz);line-height:1}
      .shdBox .e{position:absolute;inset:0;width:100%;height:100%}
      .shdSil .e{filter:brightness(0) opacity(.75)}
      .shdCol{position:absolute;inset:0;clip-path:inset(100% 0 0 0);transition:clip-path 1s ease-in-out}
      .shdSeen .shdCol,.shdFill .shdCol{clip-path:inset(0 0 0 0)}
      .shdBtn.right{background:#d9ffe4}
      .shdFill{animation:shdHop .5s 1.1s 2}
      @keyframes shdHop{40%{transform:translateY(-16px) scale(1.06)}}
    `);
    ctx.wrap = U.el("div", "shdWrap");
    ctx.pic = U.el("div", "shdPic");
    ctx.grid = U.el("div", "shdGrid");
    ctx.wrap.append(ctx.pic, ctx.grid);
    ctx.body.appendChild(ctx.wrap);
    // 점토 탁자(공용): 벽·탁자·구경하는 곰
    ctx.tb = KP.clayTable(ctx, { skin: "more", who: "bear" });
    ctx.stage.classList.add("shdOn");
    ctx.EASY = [
      ["🐘", "코끼리"], ["🦒", "기린"], ["🐌", "달팽이"], ["⭐", "별"], ["🎈", "풍선"], ["🌙", "달"], ["☂️", "우산"], ["🍌", "바나나"],
      ["✈️", "비행기"], ["🚲", "자전거"], ["🦖", "공룡"], ["🐟", "물고기"], ["🍎", "사과"], ["🐢", "거북이"], ["🦀", "꽃게"],
    ];
    ctx.GROUPS = {
      sea: [["🐟", "물고기"], ["🐠", "열대어"], ["🐡", "복어"], ["🐬", "돌고래"], ["🐳", "고래"], ["🦈", "상어"], ["🐙", "문어"], ["🦀", "꽃게"]],
      bird: [["🦆", "오리"], ["🐔", "닭"], ["🐤", "병아리"], ["🦉", "부엉이"], ["🦜", "앵무새"], ["🐧", "펭귄"], ["🦅", "독수리"], ["🕊️", "비둘기"]],
      car: [["🚗", "자동차"], ["🚌", "버스"], ["🚒", "소방차"], ["🚜", "트랙터"], ["🚑", "구급차"], ["🚓", "경찰차"], ["🚂", "기차"], ["🚁", "헬리콥터"]],
      fruit: [["🍎", "사과"], ["🍌", "바나나"], ["🍇", "포도"], ["🍓", "딸기"], ["🍉", "수박"], ["🍐", "배"], ["🍒", "체리"], ["🍍", "파인애플"]],
      // 얼굴: 판다·코알라·호랑이·개구리는 다른 그림자와 거의 같고, 사자는 그냥 동그라미라 뺌
      face: [["🐻", "곰"], ["🐷", "돼지"], ["🐵", "원숭이"], ["🐭", "쥐"], ["🐰", "토끼"], ["🐱", "고양이"], ["🦊", "여우"], ["🐮", "소"], ["🐶", "강아지"]],
    };
    // 지금 그림에서 그림자가 거의 똑같은 짝 (겹침을 재고 눈으로 확인) → 한 판에 같이 안 나옴
    ctx.ALIKE = ["곰/돼지", "원숭이/강아지", "원숭이/소", "소/강아지", "여우/고양이", "펭귄/독수리", "자동차/경찰차", "소방차/구급차", "구급차/경찰차", "자동차/구급차"];
    ctx.round = 0;
  },
  start(ctx) {
    ctx.tb.pose("wait"); // 정답 직후 바로 나갔다 오면 친구가 깜짝 놀란 그림으로 남던 것(되돌리는 타이머가 나갈 때 지워짐)
    ctx.round = 0;
    this.next(ctx);
  },
  next(ctx) {
    const U = KP.u;
    const lv = ctx.level;
    const self = this;
    const alike = (a, b) => ctx.ALIKE.includes(a[1] + "/" + b[1]) || ctx.ALIKE.includes(b[1] + "/" + a[1]);
    const take = (pool, n) => {
      const out = [];
      for (const x of U.shuffle(pool.slice())) if (out.length < n && !out.some((y) => alike(x, y))) out.push(x);
      return out;
    };
    let list;
    if (lv === 1) list = U.sample(ctx.EASY, 3);
    else if (lv === 2) list = take(ctx.GROUPS[U.pick(["sea", "bird", "car", "fruit"])], 3);
    else list = take(ctx.GROUPS[U.pick(["face", "face", "sea", "bird", "car"])], 4);
    let target = U.pick(list);
    if (ctx.last && target[0] === ctx.last) target = list.find((x) => x !== target);
    ctx.last = target[0];
    ctx.pic.classList.remove("clay");
    ctx.pic.innerHTML = KP.E(target[0], "flat");
    U.replay(ctx.pic, "pop");
    ctx.wrap.style.setProperty("--psz", "clamp(90px,min(16vw,22vh),170px)");
    ctx.wrap.style.setProperty("--pszp", "clamp(90px,34vw,150px)");
    ctx.grid.style.setProperty("--cl", list.length);
    ctx.grid.style.setProperty("--cp", 2);
    ctx.grid.classList.toggle("three", list.length === 3);
    ctx.grid.style.setProperty("--szl", list.length === 3 ? "clamp(80px,min(15vw,24vh),170px)" : "clamp(76px,min(12vw,22vh),150px)");
    ctx.grid.style.setProperty("--szp", list.length === 3 ? "clamp(80px,min(36vw,16vh),150px)" : "clamp(76px,min(34vw,15vh),130px)");
    const ask = U.josa(target[1], "이/가") + " 숨었어요! " + target[1] + " 그림자를 찾아요!";
    // "트랙터가"처럼 녹음 없는 조각이면 "트랙터! 숨었어요! …"(이미 있는 조각)로
    const askV = KP.voice._natUrls && !KP.voice._natUrls(ask) ? target[1] + "! 숨었어요! " + target[1] + " 그림자를 찾아요!" : ask;
    ctx.say("🌓 " + ask, askV);
    const btns = ctx.choices(ctx.grid, U.shuffle(list), {
      cls: "shdBtn",
      render: (v) => '<span class="shdBox"><span class="shdSil">' + KP.E(v[0], "flat") + '</span><span class="shdCol">' + KP.E(v[0], "flat") + "</span></span>",
      right: (v) => v === target,
      wrongMsg: (v) => "이건 " + v[1] + " 그림자예요. " + target[1] + " 그림자를 찾아봐요!",
      onRight: async (v, b) => {
        b.classList.add("shdFill");
        U.replay(ctx.pic, "fly");
        // 구경하던 곰이 놀라며 폴짝, 색이 다 차오르면(1초) 주인공이 점토 친구로 짠 — 점토 그림이 있는 것만
        ctx.tb.pose("wow");
        ctx.tb.hop();
        ctx.cancel(ctx.cheerT);
        ctx.cheerT = ctx.after(1500, () => ctx.tb.pose("wait"));
        if (KP.clayAll([target[0]]))
          ctx.after(1050, () => {
            ctx.pic.insertAdjacentHTML("beforeend", KP.E(target[0], "shdClay"));
            ctx.pic.classList.add("clay");
            KP.audio.sfx("pop");
          });
        [0, 0.12, 0.24, 0.36, 0.48].forEach((w, i) => KP.audio.note(KP.audio.SCALE[i * 2], { inst: "bell", dur: 0.4, vol: 0.18, when: w }));
        KP.voice.say(["딩동댕!", "맞았어요!", "참 잘했어요!", "멋져요!", "최고예요!"][ctx.round % 5] + " " + target[1] + " 그림자!"); // 칭찬 돌려 쓰기(모두 녹음된 말)
        ctx.score.add();
        ctx.round++;
        await ctx.wait(1700);
        const big = ctx.round % 5 === 0;
        const ok = await ctx.win({ big, msg: big ? "{부름} 그림자 탐정!" : "똑같아요!", quiet: !big });
        if (ok) self.next(ctx);
      },
    });
    // 틀린 그림자는 색이 차올라 정체를 보여 줌 (왜 아닌지 눈으로)
    btns.forEach((b) => b.dataset.right || b.addEventListener("click", () => b.classList.add("shdSeen")));
    ctx.hint(() => btns.find((b) => b.dataset.right), target[1] + " 그림자를 찾아요!");
  },
});

;

/* ==== js/games/smart/shape.js ==== */
/* 모양 찾기 — 말한 모양을 찾아 눌러요. 모양 친구들은 맞히면 웃으며 폴짝!
   1단계: 동그라미·네모·세모 3개 (색이 모두 다름)
   2단계: 6가지 모양 중 4개 (모두 같은 색 → 모양만 보고 찾기, 크기도 제각각 → '크기와 상관없이 모양')
   3단계: 생활 물건에서 모양 찾기 (🍕 세모, ⚽ 동그라미, 📺 네모, 🪁 마름모, ⭐ 별, 💝 하트 — 6가지 모양 모두 정답이 될 수 있음)
   음성: "도넛은 동그라미 모양이에요."처럼 녹음 없는 조합은 "이건 도넛! 동그라미 모양이에요."(이미 있는 조각)로 */
"use strict";
KP.game({
  id: "shape",
  icon: "🔷",
  name: "모양 찾기",
  cat: "smart",
  levels: 3,
  score: "⭐",
  setup(ctx) {
    const U = KP.u;
    KP.css("shape", `
      .shpWrap{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(10px,2.4vh,26px);padding:calc(var(--hz) + 10px) 12px 18px}
      /* 점토 탁자 위 크림색 점토 판: 모양은 자로 잰 듯 그대로, 판 두께와 닿은 그림자만 (빛은 왼쪽 위) */
      .shpRef{display:none;align-items:center;gap:12px;background:#fff7e3;border-radius:28px;padding:10px 22px;box-shadow:0 6px 0 #dcc8a2,5px 13px 12px rgba(60,35,15,.3)}
      .shpOn .shpBtn,.shpOn .shpObj{background:#fffaf0;box-shadow:0 7px 0 #dcc8a2,5px 13px 12px rgba(60,35,15,.3)}
      .shpOn .shpBtn:active,.shpOn .shpObj:active{transform:translateY(5px) scale(.94);box-shadow:0 2px 0 #dcc8a2,2px 5px 6px rgba(60,35,15,.3)}
      .shpOn .shpBtn.right,.shpOn .shpObj.right{background:#d9ffe4;box-shadow:0 7px 0 #8fd3a3,5px 13px 12px rgba(60,35,15,.3)}
      .shpOn .tbFr{left:15%}
      @media (max-aspect-ratio:1/1){.shpOn .tbFr{left:22%}}
      /* 키 작은 가로 폰: 본보기 모양은 왼쪽, 보기는 오른쪽 (탁자 뒤 벽만큼 높이가 줄어서) */
      @media (max-height:500px) and (min-aspect-ratio:1/1){.shpWrap{flex-direction:row;gap:clamp(14px,3vw,30px)}.shpRef{padding:8px 12px}}
      .shpRef.on{display:flex}
      .shpRef svg{width:clamp(70px,min(16vw,14vh),130px);height:clamp(70px,min(16vw,14vh),130px)}
      .shpGrid{--sz:var(--szl);display:grid;grid-template-columns:repeat(var(--cl),auto);justify-content:center;align-content:center;gap:clamp(14px,3vw,34px)}
      @media (max-aspect-ratio:1/1){.shpGrid{--sz:var(--szp);grid-template-columns:repeat(var(--cp),auto)}}
      .shpBtn{padding:clamp(8px,1.4vw,16px);border-radius:30px}
      .shpBtn svg{display:block;width:var(--sz);height:var(--sz);overflow:visible}
      .shpBtn .shpIn{display:flex;align-items:center;justify-content:center;width:var(--sz);height:var(--sz)}
      .shpBtn .shpIn svg{width:calc(var(--sz) * var(--k,1));height:calc(var(--sz) * var(--k,1))}
      .shpObj{font-size:var(--sz);border-radius:30px;padding:clamp(10px,1.4vw,16px)}
      .shpHappy{animation:shpHop .55s 2}
      @keyframes shpHop{30%{transform:translateY(-26px) rotate(8deg) scale(1.08)}60%{transform:translateY(0) scale(1.08,.92)}}
      .shpMouth2{display:none}.shpHappy .shpMouth2{display:inline}.shpHappy .shpMouth{display:none}
      .shpRing{animation:shpRing 1s ease-out}
      @keyframes shpRing{from{box-shadow:0 0 0 0 rgba(47,180,102,.7)}to{box-shadow:0 0 0 40px rgba(47,180,102,0)}}
    `);
    ctx.wrap = U.el("div", "shpWrap");
    ctx.ref = U.el("div", "shpRef");
    ctx.grid = U.el("div", "shpGrid");
    ctx.wrap.append(ctx.ref, ctx.grid);
    ctx.body.appendChild(ctx.wrap);
    // 점토 탁자(공용): 벽·탁자·구경하는 사자. 모양은 코드로 그린 그대로
    ctx.tb = KP.clayTable(ctx, { skin: "count", who: "lion" });
    ctx.stage.classList.add("shpOn");
    const star = (() => {
      const p = [];
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 21 : 47,
          a = -Math.PI / 2 + (i * Math.PI) / 5;
        p.push((50 + Math.cos(a) * r).toFixed(1) + "," + (54 + Math.sin(a) * r).toFixed(1));
      }
      return p.join(" ");
    })();
    // [키, 이름, svg 모양, 얼굴 높이]
    ctx.SHAPES = {
      circle: ["동그라미", '<circle cx="50" cy="50" r="45"/>', 50],
      square: ["네모", '<rect x="7" y="7" width="86" height="86" rx="10"/>', 50],
      triangle: ["세모", '<path d="M50 5 L96 91 L4 91 Z" stroke-linejoin="round"/>', 64],
      star: ["별", '<polygon points="' + star + '" stroke-linejoin="round"/>', 56],
      heart: ["하트", '<path d="M50 92 C22 72 4 54 4 32 C4 15 17 5 31 5 C41 5 47 11 50 19 C53 11 59 5 69 5 C83 5 96 15 96 32 C96 54 78 72 50 92 Z"/>', 40],
      diamond: ["마름모", '<polygon points="50,3 97,50 50,97 3,50" stroke-linejoin="round"/>', 50],
    };
    ctx.COLORS = ["#ff5b6e", "#ffb020", "#3fbf6a", "#3b8cff", "#a259ff", "#ff7eb9"];
    // 3단계 생활 물건 [그림, 이름, 모양]
    ctx.OBJ = [
      ["⚽", "축구공", "circle"], ["🍩", "도넛", "circle"], ["🍪", "쿠키", "circle"], ["🏀", "농구공", "circle"],
      ["🍕", "피자", "triangle"], ["🍙", "주먹밥", "triangle"], ["⛺", "텐트", "triangle"],
      ["📺", "텔레비전", "square"], ["🎁", "선물 상자", "square"], ["🖼️", "액자", "square"], ["🚪", "문", "square"],
      ["🍊", "귤", "circle"], ["🌕", "달", "circle"],
      ["🪁", "연", "diamond"], ["⭐", "별", "star"], ["🌟", "반짝별", "star"], ["❤️", "하트", "heart"], ["💝", "하트 상자", "heart"],
      // 2차 보강: 모양마다 물건 더 (이름은 모두 자연 음성 조각이 있는 것)
      // (🍉 수박은 그림이 반달 모양, 🍰 케이크는 옆에서 보면 네모라 세모 정답으로 헷갈려 뺌 — 콜드 리뷰)
      ["🌍", "지구", "circle"], ["📦", "상자", "square"], ["📘", "책", "square"],
      ["💎", "보석", "diamond"], ["💖", "반짝 하트", "heart"],
    ];
    ctx.round = 0;
  },
  start(ctx) {
    ctx.tb.pose("wait"); // 정답 직후 바로 나갔다 오면 친구가 깜짝 놀란 그림으로 남던 것(되돌리는 타이머가 나갈 때 지워짐)
    ctx.round = 0;
    this.next(ctx);
  },
  /** 모양 그림(웃는 얼굴) */
  svg(ctx, k, color, face = true, dashed = false) {
    const [, body, fy] = ctx.SHAPES[k];
    const style = dashed
      ? 'fill="#f3f6fc" stroke="#9aa6c8" stroke-width="5" stroke-dasharray="10 8"'
      : 'fill="' + color + '" stroke="rgba(0,0,0,.16)" stroke-width="4"';
    let s = '<svg viewBox="0 0 100 100">' + (dashed ? "" : '<g transform="translate(2.5,5)" fill="rgba(60,35,15,.17)">' + body + "</g>") + "<g " + style + ">" + body + "</g>";
    if (face)
      s +=
        '<g transform="translate(0,' + (fy - 50) + ')"><circle cx="39" cy="48" r="5.5" fill="#2f3a66"/><circle cx="61" cy="48" r="5.5" fill="#2f3a66"/>' +
        '<circle cx="40.5" cy="46.3" r="1.8" fill="#fff"/><circle cx="62.5" cy="46.3" r="1.8" fill="#fff"/>' +
        '<circle cx="31" cy="57" r="4" fill="rgba(255,120,150,.45)"/><circle cx="69" cy="57" r="4" fill="rgba(255,120,150,.45)"/>' +
        '<g transform="translate(0,56)"><path class="shpMouth" d="M43 0 Q50 7 57 0" fill="none" stroke="#2f3a66" stroke-width="3" stroke-linecap="round"/>' +
        '<path class="shpMouth2" d="M41 -1 Q50 13 59 -1 Z" fill="#ff7a8a" stroke="#2f3a66" stroke-width="2.5" stroke-linejoin="round"/></g></g>';
    return s + "</svg>";
  },
  next(ctx) {
    const U = KP.u;
    const lv = ctx.level;
    const self = this;
    const S = ctx.SHAPES;
    let list, target, render, nameOf, ask;
    ctx.ref.classList.toggle("on", lv === 3);
    if (lv < 3) {
      const keys = lv === 1 ? ["circle", "square", "triangle"] : U.sample(Object.keys(S), 4);
      const one = U.pick(ctx.COLORS);
      const cols = U.shuffle([...ctx.COLORS]);
      // 2단계: 크기를 제각각(0.62~1) — 큰 세모·작은 동그라미도 같은 모양
      const ks = U.shuffle([0.62, 0.74, 0.88, 1]);
      list = U.shuffle(keys.map((k, i) => ({ k, c: lv === 1 ? cols[i] : one, s: lv === 2 ? ks[i] : 1 })));
      target = U.pick(list);
      if (target.k === ctx.lastK) target = list.find((x) => x !== target);
      ctx.lastK = target.k;
      render = (v) => '<span class="shpIn" style="--k:' + v.s + '">' + self.svg(ctx, v.k, v.c) + "</span>";
      nameOf = (v) => S[v.k][0];
      ask = U.josa(S[target.k][0], "을/를") + " 찾아요!";
      ctx.grid.style.setProperty("--cl", list.length);
      ctx.grid.style.setProperty("--cp", lv === 1 ? 1 : 2);
      ctx.grid.style.setProperty("--szl", lv === 1 ? "clamp(90px,min(18vw,27vh),200px)" : "clamp(90px,min(15vw,24vh),170px)");
      ctx.grid.style.setProperty("--szp", lv === 1 ? "clamp(90px,min(40vw,16.5vh),170px)" : "clamp(90px,min(34vw,19vh),160px)");
    } else {
      const groups = ["circle", "triangle", "square", "diamond", "star", "heart"];
      let tk = U.pick(groups);
      if (tk === ctx.lastK) tk = U.pick(groups.filter((g) => g !== tk));
      ctx.lastK = tk;
      target = U.pick(ctx.OBJ.filter((o) => o[2] === tk));
      const otherKinds = U.sample(Object.keys(S).filter((k) => k !== tk), 3);
      list = U.shuffle([target, ...otherKinds.map((k) => U.pick(ctx.OBJ.filter((o) => o[2] === k)))]);
      render = (o) => KP.E(o[0]);
      nameOf = (o) => o[1];
      ctx.ref.innerHTML = self.svg(ctx, tk, "", false, true);
      ask = S[tk][0] + " 모양을 찾아요!";
      ctx.grid.style.setProperty("--cl", 4);
      ctx.grid.style.setProperty("--cp", 2);
      ctx.grid.style.setProperty("--szl", "clamp(64px,min(13vw,22vh),150px)");
      ctx.grid.style.setProperty("--szp", "clamp(64px,min(28vw,14vh),130px)");
    }
    ctx.say("🔷 " + ask);
    // 같은 뜻 문장 중 자연 음성이 있는 것
    const nat = (...l) => (KP.voice._natUrls && l.find((t) => KP.voice._natUrls(t))) || l[0];
    const btns = ctx.choices(ctx.grid, list, {
      cls: lv < 3 ? "shpBtn" : "shpObj",
      render,
      right: (v) => v === target,
      wrongMsg: (v) =>
        lv < 3
          ? "이건 " + U.josa(nameOf(v), "이에요/예요") + ". " + ask
          : nameOf(v) === S[v[2]][0]
          ? "이건 " + U.josa(nameOf(v), "이에요/예요") + ". " + ask // "별은 별 모양이에요" 같은 되풀이 말 대신
          : nat(U.josa(nameOf(v), "은/는") + " " + S[v[2]][0] + " 모양이에요. " + ask, "이건 " + nameOf(v) + "! " + S[v[2]][0] + " 모양이에요. " + ask),
      onRight: async (v, b) => {
        b.classList.add("shpHappy", "shpRing");
        KP.audio.sfx("boing");
        // 구경하던 사자가 놀라며 폴짝
        ctx.tb.pose("wow");
        ctx.tb.hop();
        ctx.cancel(ctx.cheerT);
        ctx.cheerT = ctx.after(1300, () => ctx.tb.pose("wait"));
        const pr = ["딩동댕!", "맞았어요!", "참 잘했어요!", "멋져요!", "최고예요!"][ctx.round % 5]; // 칭찬 돌려 쓰기(모두 녹음된 말)
        KP.voice.say(lv < 3 || nameOf(v) === S[v[2]][0] ? nameOf(v) + "! " + pr : nat(U.josa(nameOf(v), "은/는") + " " + S[v[2]][0] + " 모양! " + pr, nameOf(v) + "! " + S[v[2]][0] + " 모양! " + pr));
        if (lv === 3) U.replay(ctx.ref, "jump");
        ctx.score.add();
        ctx.round++;
        await ctx.wait(1000);
        const big = ctx.round % 5 === 0;
        const ok = await ctx.win({ big, msg: big ? "{부름} 모양 박사!" : (lv < 3 ? nameOf(v) : S[v[2]][0]) + "!", quiet: !big });
        if (ok) self.next(ctx);
      },
    });
    ctx.hint(() => btns.find((b) => b.dataset.right), ask);
  },
});

;

/* ==== js/games/smart/size.js ==== */
/* 큰 것 작은 것 — 같은 그림이 크기만 달라요.
   1단계: 3개 중 하나만 크기가 달라요 — 큰 것 하나+작은 것 둘(큰 것 찾기) 또는 그 반대 (크기 두 가지만, 보기 3개라 열쇠 별 가능)
   2단계: 크기가 모두 다른 3개 중 제일 큰 것/제일 작은 것
   3단계: 3~4개를 작은 것부터 큰 것까지 차례로 누르기 (누를 때마다 번호와 올라가는 소리)
          판 셋 중 하나쯤은 거꾸로 '큰 것부터 작은 것까지' (연달아 X, 3단계 첫 판은 늘 작은 것부터)
   좁은 세로 화면(폰): 3개 판은 선반 두 단(2+1), 4개 판은 두 단(2+2) — 한 줄이면 가장 작은 그림이 46~48px(4개 판 32px)로 작음
   점토 장면(2026-12-25): 벽지 방 + 도톰한 나무 선반(아래 서랍장). 같은 그림의 크기만 바꾸고 발밑을 재서 바닥선을 맞춤.
   맞히면 큰 것은 '쿵' 떨어져 옆 친구들이 튀어 오르고, 작은 것은 뱅글뱅글 — 선반 뒤에서 인형이 만세 */
"use strict";
KP.game({
  id: "size",
  icon: "⚖️",
  name: "큰 것 작은 것",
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
    KP.css("size", `
      .szWrap{--t:clamp(20px,3.6vh,32px);--cb:clamp(46px,19vh,170px);--wood:url(assets/pizza/board.webp);--clay:url(assets/play-clay/table/clay-tile.webp);
        flex:1;min-height:0;display:flex;align-items:flex-end;justify-content:center;padding:0 10px var(--cb);position:relative;overflow:hidden;
        background:linear-gradient(180deg,rgba(255,248,232,.3),rgba(255,248,232,.42)),url(assets/play-clay/hospital/bg.jpg) 100% 0/auto 165%}
      @media (max-height:500px){.szWrap{background-size:auto,125% auto}}
      @media (max-aspect-ratio:1/1){.szWrap{--cb:clamp(70px,13vh,170px);background-size:auto,auto 112%}}
      /* 폰 세로(선반 두 단): 창문 대신 벽지만 있는 자리 → 위 선반이 벽에 달려 보임 */
      .szWrap.wall{background-size:auto,auto 165%;background-position:0 0,40% 0}
      .szShelf{--sz:var(--szl);position:relative;display:flex;flex-direction:column;align-items:center;gap:clamp(20px,3.4vh,34px);max-width:100%}
      @media (max-aspect-ratio:1/1){.szShelf{--sz:var(--szp)}
        /* 세로 폰: 칸 폭을 그림 크기에 맞춰(작은 그림 칸은 좁게, 그래도 72px 이상) → 큰 그림을 더 크게 그릴 수 있어 '작은 것'도 점처럼 안 보임 */
        .szShelf .szItem{width:max(72px,calc(var(--sz) * var(--k) + 16px))}}
      .szRow{position:relative;max-width:100%;isolation:isolate}
      .szTwo .szRow{width:calc(100vw - 58px)}
      /* 벽 선반의 나무 받침 둘 */
      .szRow:not(.last)::before,.szRow:not(.last)::after{content:"";position:absolute;z-index:1;top:calc(100% - 4px);width:30px;height:calc(var(--t) * 2 + 22px);left:15%;border-radius:0 0 6px 30px;
        background:linear-gradient(120deg,#f0b978,#b06a30);box-shadow:3px 5px 5px rgba(74,38,12,.35)}
      .szRow:not(.last)::after{left:auto;right:15%;border-radius:0 0 30px 6px}
      .szSlots{position:relative;z-index:3;display:flex;align-items:flex-end;justify-content:center;gap:clamp(8px,2vw,26px);padding:0 clamp(10px,2vw,26px);margin-bottom:calc(var(--t) * -.62)}
      /* 선반: 밝은 윗면 + 도톰한 앞면(둥근 모서리) + 벽·서랍장에 지는 그림자 */
      .szPlank{position:relative;z-index:2;height:calc(var(--t) * 2.1);margin:0 -8px}
      .szPlank::before,.szPlank::after,.szPlank i{content:"";position:absolute}
      .szPlank i{left:26px;right:-6px;top:80%;height:calc(var(--t) * 1.3);border-radius:0 0 30px 30px;background:linear-gradient(180deg,rgba(74,38,12,.42),rgba(74,38,12,0))}
      .szPlank::before{left:12px;right:12px;top:0;height:calc(var(--t) * 1.25);border-radius:14px 14px 0 0;
        background:linear-gradient(180deg,rgba(255,214,150,.62),rgba(255,226,172,.78)),var(--wood) 50% 42%/170%}
      .szPlank::after{left:0;right:0;top:calc(var(--t) * .95);bottom:0;border-radius:15px 15px 17px 17px;
        background:linear-gradient(180deg,rgba(255,232,186,.85),rgba(246,178,98,.55) 16%,rgba(226,146,70,.5) 70%,rgba(130,66,22,.55)),var(--wood) 50% 42%/170%;
        box-shadow:inset 7px 0 8px -4px rgba(255,238,205,.7),inset -9px 0 10px -4px rgba(110,54,16,.5)}
      .szRow:not(.last) .szPlank{margin:0 4px}
      /* 서랍장: 화면 아래까지 이어지는 몸통 — 서랍은 알록달록 점토, 손잡이를 누르면 덜컹 */
      .szChest{position:absolute;z-index:1;left:6px;right:6px;top:calc(100% - 8px);height:calc(var(--cb) + 30px);display:flex;gap:clamp(8px,1.4vw,16px);
        padding:calc(var(--t) * .55 + 8px) clamp(10px,1.6vw,20px) 42px;border-radius:0 0 20px 20px;
        background:linear-gradient(90deg,rgba(255,226,180,.5),rgba(214,140,70,.42) 12%,rgba(196,118,54,.42) 86%,rgba(108,54,18,.6)),var(--wood) 50% 40%/170%}
      .szDrw{position:relative;flex:1;min-width:0;border-radius:18px;background:var(--clay),radial-gradient(120% 130% at 22% 0,rgba(255,255,255,.5),rgba(255,255,255,0) 55%),var(--c);
        box-shadow:inset 3px 4px 5px rgba(255,255,255,.5),inset -4px -6px 9px rgba(70,40,30,.24),0 0 0 4px rgba(96,48,16,.34),3px 6px 6px rgba(70,34,8,.34)}
      .szDrw::after{content:"";position:absolute;left:50%;top:50%;width:clamp(20px,3.6vh,34px);aspect-ratio:1;margin:calc(clamp(20px,3.6vh,34px) * -.5);border-radius:50%;
        background:radial-gradient(circle at 34% 28%,#fffdf4,#ffe6ad 45%,#dda250);box-shadow:3px 5px 4px rgba(70,34,8,.35)}
      .szDrw.wig{animation:szDrw .4s}
      @keyframes szDrw{25%{transform:translateY(7px) scale(1.04)}60%{transform:translateY(-2px) scale(.99)}}
      .szItem{position:relative;display:flex;align-items:flex-end;justify-content:center;width:calc(var(--sz) + 16px);height:calc(var(--sz) + 14px);padding:0;
        background:none;box-shadow:none;border-radius:26px}
      .szItem:active{transform:none;box-shadow:none}
      .szP{position:relative;display:block;width:calc(var(--sz) * var(--k));height:calc(var(--sz) * var(--k));margin-bottom:calc(var(--sz) * var(--k) * var(--fb,.04) * -1)}
      .szSh{position:absolute;left:var(--fx,50%);bottom:calc(var(--fb,.04) * 100%);width:var(--fw,70%);height:max(9px,calc(var(--sz) * var(--k) * .11));transform:translate(-44%,42%);border-radius:50%;
        background:radial-gradient(closest-side,rgba(70,32,6,.62),rgba(70,32,6,.34) 55%,rgba(70,32,6,0))}
      .szP .e{position:relative;display:block;width:100%;height:100%;transform-origin:50% calc(100% - var(--fb,.04) * 100%);animation:szBr 2.6s ease-in-out calc(var(--i) * -.7s) infinite}
      @keyframes szBr{50%{transform:scale(1.012,.975)}}
      .szItem:active .e{animation:none;transform:scale(1.1,.84);transition:transform .07s}
      .szItem.right,.szItem[data-done]{background:none;box-shadow:none}
      .szItem.szYay .e{animation:szYay .6s}
      @keyframes szYay{30%{transform:translateY(-22px) scale(1.08)}60%{transform:scale(1.1,.9)}}
      /* 큰 것: 숨을 들이켜 부풀었다가 높이 뛰어 '쿵' */
      .szItem.szBoom{z-index:4}
      .szItem.szBoom .e{animation:szBoom 1.15s cubic-bezier(.4,0,.5,1)}
      @keyframes szBoom{14%{transform:scale(1.2,.72)}36%{transform:translateY(-26%) scale(.94,1.14)}44%{transform:translateY(-28%) scale(1)}56%{transform:translateY(0) scale(1.3,.62)}68%{transform:scale(.92,1.12)}80%{transform:scale(1.07,.94)}90%{transform:scale(.98,1.03)}}
      /* 작은 것: 뱅글뱅글 폴짝폴짝 */
      .szItem.szTiny{z-index:4}
      .szItem.szTiny .e{animation:szTiny 1.15s linear}
      @keyframes szTiny{8%{transform:scale(1.25,.7)}22%{transform:translateY(-95%) rotate(180deg) scale(1.15)}36%{transform:translateY(0) rotate(360deg) scale(1.3,.7)}52%{transform:translateY(-70%) rotate(540deg) scale(1.15)}66%{transform:translateY(0) rotate(720deg) scale(1.25,.75)}78%{transform:translateY(-28%) rotate(720deg)}90%{transform:rotate(720deg) scale(1.12,.88)}100%{transform:rotate(720deg)}}
      .szItem.szHop .e{animation:szHop .62s ease-out}
      @keyframes szHop{30%{transform:translateY(-34%) rotate(9deg)}62%{transform:translateY(0) scale(1.16,.82) rotate(0)}80%{transform:scale(.96,1.05)}}
      .szRow.szThud{animation:szThud .4s}
      @keyframes szThud{20%{transform:translateY(9px)}50%{transform:translateY(-4px)}75%{transform:translateY(2px)}}
      .szDoll{position:absolute;z-index:0;left:0;bottom:-6%;width:calc(var(--sz) * 1.12);height:calc(var(--sz) * 1.12);margin-left:calc(var(--sz) * -.56);transform:translateY(108%);transition:transform .42s cubic-bezier(.3,1.5,.5,1);pointer-events:none}
      .szDoll.up{transform:none}
      .szDoll img{display:block;width:100%;height:100%;animation:szDoll .5s ease-in-out infinite alternate;transform-origin:50% 90%}
      @keyframes szDoll{from{transform:rotate(-5deg)}to{transform:rotate(5deg) translateY(-3%)}}
      .szNum{position:absolute;bottom:calc(var(--t) * -1.5);left:50%;margin-left:-23px;width:46px;height:46px;border-radius:50%;color:#fff;font-size:28px;display:flex;align-items:center;justify-content:center;animation:popBig .35s;
        text-shadow:0 2px 1px rgba(120,20,10,.45);background:var(--clay),radial-gradient(circle at 32% 24%,#ffa88f,#f4674d 50%,#cf4530);box-shadow:inset 2px 3px 3px rgba(255,255,255,.45),2px 5px 4px rgba(70,30,8,.4)}
    `);
    ctx.wrap = U.el("div", "szWrap");
    ctx.shelf = U.el("div", "szShelf");
    ctx.wrap.appendChild(ctx.shelf);
    ctx.body.appendChild(ctx.wrap);
    ctx.THINGS = [
      ["🐻", "곰"], ["🐘", "코끼리"], ["🍎", "사과"], ["🎈", "풍선"], ["🐟", "물고기"], ["🚗", "자동차"], ["🌻", "해바라기"], ["🐶", "강아지"],
      ["🦒", "기린"], ["⭐", "별"], ["🍉", "수박"], ["🐳", "고래"], ["🚌", "버스"], ["🐢", "거북이"], ["🧸", "곰 인형"], ["🍩", "도넛"],
    ];
    // 점토 그림이 있는 것만 (없는 그림은 assets/clay 에 들어오면 저절로 나옴). 점토를 못 쓰는 기기는 모두 예전 그림
    const cl = ctx.THINGS.filter((t) => KP.clayAll(t[0]));
    if (cl.length >= 10) ctx.THINGS = cl;
    ctx.round = 0;
    addEventListener("resize", () => {
      const two = innerWidth < innerHeight && innerWidth <= 600;
      if (ctx._active && ctx.lay && two !== ctx.shelf.classList.contains("szTwo")) ctx.lay();
    });
  },
  start(ctx) {
    ctx.round = 0;
    this.next(ctx);
  },
  next(ctx) {
    const U = KP.u;
    const lv = ctx.level;
    const self = this;
    const thing = U.pick(ctx.THINGS.filter((t) => t !== ctx.last));
    ctx.last = thing;
    const [em, name] = thing;
    const cls = KP.clayCls([em]);
    const n = lv === 3 && ctx.round % 2 ? 4 : 3;
    const big = U.rand(2) === 0; // 1·2단계: 큰 것 찾기? 작은 것 찾기?
    // 1단계: 크기 두 가지(하나만 다름) / 2·3단계: 모두 다른 크기
    const ks = lv === 1 ? (big ? [0.46, 0.46, 1] : [0.46, 1, 1]) : { 3: [0.42, 0.7, 1], 4: [0.4, 0.6, 0.8, 1] }[n];
    let order = U.shuffle(ks.map((k, i) => ({ k, rank: i })));
    if (lv === 3) while (order.every((o, i) => o.rank === i) || order.every((o, i) => o.rank === n - 1 - i)) order = U.shuffle(order);
    ctx.shelf.style.setProperty("--szl", { 3: "clamp(90px,min(22vw,40vh),240px)", 4: "clamp(80px,min(19vw,36vh),210px)" }[n]);
    // 세로: 칸 폭 합(그림 크기 합 + 칸 여백 16px·간격 8px·선반 여백) 이 화면 폭에 맞게
    let two = false;
    const measure = () => {
      two = innerWidth < innerHeight && innerWidth <= 600; // 폰 세로: 선반 두 단 (3개 2+1, 4개 2+2)
      const per = two ? 2 : n; // 한 단의 칸 수
      const kk = (o) => Math.max(o.k, 0.56); // 작은 칸도 최소 84px(.choice) → 작은 그림은 0.56 으로 셈
      const sumK = two ? Math.max(kk(order[0]) + kk(order[1]), n === 4 ? kk(order[2]) + kk(order[3]) : kk(order[2])) : ks.reduce((a, b) => a + Math.max(b, 0.56), 0);
      // 세로 화면 상한: 폰은 폭 계산이 먼저 걸리고, 세로 태블릿은 상한까지 크게 (예전 170/150px·32vh → 220/200px·36vh)
      const cap = two ? (n === 3 ? "min(190px,23vh)" : "min(170px,24vh)") : "min(" + (n === 3 ? 220 : 200) + "px,36vh)";
      ctx.shelf.style.setProperty("--szp", "clamp(64px,calc((100vw - " + (16 * per + 8 * (per - 1) + 68) + "px) / " + sumK.toFixed(2) + ")," + cap + ")");
      ctx.shelf.classList.toggle("szTwo", two);
      ctx.wrap.classList.toggle("wall", two);
    };
    // 선반 짓기: 단마다 [물건 자리 + 도톰한 선반], 맨 아래 단에는 서랍장
    const mkRows = () => {
      const rows = (two ? [0, 1] : [0]).map((r, i, all) => {
        const row = ctx.shelf.appendChild(U.el("div", "szRow" + (i === all.length - 1 ? " last" : "")));
        const slots = row.appendChild(U.el("div", "szSlots"));
        row.appendChild(U.el("div", "szPlank", "<i></i>"));
        return slots;
      });
      const chest = rows[rows.length - 1].parentNode.appendChild(U.el("div", "szChest"));
      U.sample(["#8fd0bd", "#ffd277", "#f59f8e", "#9fc4ee", "#c9aee9"], 3).forEach((c) => {
        const d = chest.appendChild(U.el("div", "szDrw"));
        d.style.setProperty("--c", c);
        ctx.fast(d, () => (U.replay(d, "wig"), KP.audio.sfx("tap2")));
      });
      return rows;
    };
    const place = (btns) => {
      btns.forEach((b, i) => {
        b.style.setProperty("--k", order[i].k);
        b.style.setProperty("--i", i);
        ctx.stand(b, em, cls);
        b.addEventListener("pointerdown", () => KP.audio.sfx("tap"));
      });
      // 화면을 돌려 단 수가 바뀌면 같은 보기를 새 선반에 옮겨 놓음 (누른 표시·정답은 그대로)
      ctx.lay = () => {
        measure();
        ctx.shelf.replaceChildren();
        const rows = mkRows();
        btns.forEach((b, i) => rows[two && i > 1 ? 1 : 0].appendChild(b));
      };
      ctx.lay();
    };
    const render = () => '<span class="szP"><i class="szSh"></i>' + KP.E(em, cls) + "</span>";
    /** 맨 아래 단에서 가장 작은 물건 뒤로 인형이 쑥 올라와 만세 */
    const doll = (btns) => {
      const last = ctx.shelf.querySelector(".szRow.last"), slots = last.firstChild;
      const b = [...slots.children].sort((x, y) => x.style.getPropertyValue("--k") - y.style.getPropertyValue("--k"))[0];
      const d = U.el("span", "szDoll", '<img src="assets/clay/pose/' + U.pick(["bear", "dog", "cat", "rabbit", "pig", "lion", "elephant", "dino"]) + '-happy.webp" alt="" draggable="false">');
      d.style.left = b.offsetLeft + b.offsetWidth / 2 + "px";
      if (+b.style.getPropertyValue("--k") > 0.65) d.style.bottom = "calc(var(--sz) * .42)"; // 앞 물건이 크면 그 위로 고개를 내밂
      last.insertBefore(d, slots);
      d.firstChild.decode().catch(() => {}).then(() => d.isConnected && requestAnimationFrame(() => (d.offsetWidth, d.classList.add("up"))));
    };
    /** 맞힌 순간: 큰 것은 쿵(옆 친구들이 튀어 오름), 작은 것은 뱅글뱅글 */
    const party = (b, btns, isBig) => {
      U.replay(b, isBig ? "szBoom" : "szTiny");
      const others = btns.filter((x) => x !== b);
      if (isBig)
        ctx.after(640, () => {
          KP.audio.sfx("boom");
          ctx.shelf.querySelectorAll(".szRow").forEach((r) => U.replay(r, "szThud"));
          others.forEach((x, i) => ctx.after(i * 70, () => U.replay(x, "szHop")));
        });
      else [400, 760].forEach((t) => ctx.after(t, () => KP.audio.sfx("pop")));
      ctx.after(isBig ? 700 : 300, () => doll(btns));
    };

    if (lv < 3) {
      const word = lv === 1 ? (big ? "큰" : "작은") : big ? "제일 큰" : "제일 작은";
      const target = big ? order.find((o) => o.rank === n - 1) : order.find((o) => o.rank === 0);
      const ask = word + " " + U.josa(name, "을/를") + " 찾아요!";
      const nat = (...l) => (KP.voice._natUrls && l.find((t) => KP.voice._natUrls(t))) || l[0]; // 같은 뜻 중 자연 음성(이미 있는 조각)이 있는 문장
      const askV = nat(ask, word + " " + name + " 찾아요!"); // "도넛을" 녹음이 없으면 "큰 도넛 찾아요!"
      ctx.say((big ? "🐘 " : "🐭 ") + ask, askV);
      const btns = ctx.choices(ctx.shelf, order, {
        cls: "szItem",
        render,
        right: (o) => o === target,
        wrongMsg: (o) =>
          lv === 1
            ? nat("이건 " + (big ? "작은 " : "큰 ") + U.josa(name, "이에요/예요") + ". " + ask, "이건 " + (big ? "작은 " : "큰 ") + name + "! " + askV)
            : "이것보다 더 " + (big ? "큰 " : "작은 ") + U.josa(name, "이/가") + " 있어요!",
        onRight: async (o, b) => {
          KP.audio.sfx(big ? "boing" : "bubble");
          party(b, btns, big);
          const said = KP.voice.say(word + " " + name + "! " + ["딩동댕!", "맞았어요!", "참 잘했어요!", "멋져요!", "최고예요!"][ctx.round % 5]); // 칭찬 돌려 쓰기(모두 녹음된 말)
          ctx.score.add();
          ctx.round++;
          const bg = ctx.round % 5 === 0;
          const sess = ctx._session;
          // 앞 말이 끝나길 기다림(최대 ms) — 그사이 나갔으면 false
          const talked = (ms) => Promise.race([said, ctx.wait(ms)]).then(() => ctx._active && ctx._session === sess);
          await ctx.wait(1500);
          if (bg && !(await talked(2500))) return;
          const ok = await ctx.win({ big: bg, msg: bg ? "{부름} 크기 박사!" : word + " " + name + "!", quiet: !bg });
          if (ok && (await talked(2000))) self.next(ctx);
        },
      });
      place(btns); // choices 가 선반을 비운 뒤 단을 만들어 보기를 옮김
      ctx.hint(() => btns.find((b) => b.dataset.right), askV);
      return;
    }

    // 3단계: 작은 것부터 차례로 — 가끔 거꾸로(큰 것부터)
    ctx.l3 = (ctx.l3 || 0) + 1;
    const rev = ctx.l3 > 1 && !ctx.lastRev && U.rand(3) === 0;
    ctx.lastRev = rev;
    const rankAt = (st) => (rev ? n - 1 - st : st); // step 번째로 눌러야 할 크기 순위
    const say = rev ? "큰 것부터 작은 것까지 차례로 눌러요!" : "작은 것부터 큰 것까지 차례로 눌러요!";
    ctx.say(rev ? "🐘➡️🐭 " + say : "🐭➡️🐘 " + say);
    let step = 0,
      busy = false;
    const btns = order.map((o) => {
      const b = U.el("button", "choice szItem", render());
      b.dataset.seq = o.rank;
      ctx.fast(b, async () => {
        if (busy || b.dataset.done) return;
        if (o.rank === rankAt(step)) {
          b.dataset.done = "1";
          b.appendChild(U.el("span", "szNum", step + 1));
          U.replay(b, "szYay");
          KP.audio.note(KP.audio.SCALE[step * 2], { inst: "marimba", dur: 0.5, vol: 0.32 });
          KP.voice.say(U.NAT[step + 1]);
          step++;
          if (step === n) {
            busy = true;
            ctx.score.add();
            ctx.round++;
            btns.forEach((x, k) => ctx.after(300 + k * 120, () => U.replay(x, "szYay")));
            KP.audio.melody([["C5", 1], ["E5", 1], ["G5", 1], ["C6", 2]], { beat: 0.12, when: 0.3 });
            ctx.after(500, () => doll(btns));
            await ctx.wait(1500);
            const bg = ctx.round % 5 === 0;
            const ok = await ctx.win({ big: bg, msg: bg ? "{부름} 크기 박사!" : "차례차례 잘했어요!" });
            if (ok) self.next(ctx);
          } else hint();
        } else {
          const more = rev ? o.rank < rankAt(step) : o.rank > rankAt(step); // 아직 더 작은(거꾸로: 큰) 것이 남음
          ctx.miss(b, more ? "이것보다 더 " + (rev ? "큰 " : "작은 ") + U.josa(name, "이/가") + " 있어요!" : "다시 해 봐요!");
        }
      });
      return b;
    });
    place(btns);
    const hint = () => ctx.hint(() => btns.find((b) => +b.dataset.seq === rankAt(step)), step === 0 ? first : rev ? "그다음 작은 걸 눌러요!" : "그다음 큰 걸 눌러요!");
    // "제일 작은 OO부터" 녹음이 없는 그림은 이미 있는 문장으로
    const f0 = "제일 " + (rev ? "큰 " : "작은 ") + name + "부터 눌러요!";
    const first = KP.voice._natUrls && !KP.voice._natUrls(f0) ? say : f0;
    hint();
  },
});

;

/* ==== js/games/smart/storybook.js ==== */
/* 동화책 — 책장에서 책을 골라 그림을 보며 이야기를 들어요 (2026-12-06)
   - 그림: 힉스필드(gpt_image_2_6) 장면 그림 → assets/books/<책>/NN.webp (00 = 표지). 원본·주문서·굽기: tools/out/book/
   - 글: 문장마다 차례로 읽어 주고, 읽는 문장을 색으로 표시. {이름} → 아이 이름+는(하늘이는/서아는), 없으면 "우리 친구는"
     (음성은 [이름 음성] + [문장 음성] 이어 붙임 — 이름은 문장 맨 앞에만 둘 것)
   - 넘기기: ▶·◀ 단추, 그림을 옆으로 밀기. 그림을 콕 → 그 장 다시 읽기. 다 읽고 4초 가만있으면 다음 장으로
   - 책장(2026-12-24, 37권): 위쪽 그림 단추로 주제별로 나눠 보기(SHELVES), '모두' 칸 맨 위에는 요즘 읽은 책, ❤️ 를 누른 책은 ❤️ 칸에.
     책을 덮고 돌아오면 읽던 칸·읽던 책 자리로. 표지는 작은 그림(t.webp 400px) — 없으면 큰 표지(00.webp)
   - 다 읽은 뒤: ❓ 듣고 그림 찾기 3문제(QUIZ — 책 문장 음성 그대로, 열쇠 별 없음) · 🧩 이 책 그림으로 조각 퍼즐
   - 새 책을 넣으면 SHELVES 한 칸과 QUIZ 에도 넣을 것(QUIZ 가 없으면 ❓ 단추만 안 나옴)
   - 저장: storybook:done(읽은 횟수) · storybook:fav(❤️) · storybook:recent(요즘 읽은 책, 앞이 최근)
   - 놀이(이기기) 아님: 열쇠 별·단계 없음. 마지막 장 뒤 '끝!' — 시간이 끝나 기다리는 중이면 여기서 마무리 */
"use strict";
(function () {
  // pages[0] 은 표지(제목만 읽음)
  const BOOKS = [
    {
      id: "brush",
      title: "치카치카 설탕 벌레",
      col: "#5bb8f5",
      pages: [
        ["{이름} 맛있는 사탕을 냠냠 먹었어요.", "달콤해서 기분이 좋아요."],
        ["그런데 이와 이 사이에서 작은 소리가 들려요.", "히히, 달콤한 집이다!"],
        ["설탕 벌레들이에요!", "설탕 벌레들이 이 사이에 숨어서 놀아요."],
        ["여기서 살 거야!", "설탕 벌레들이 이를 콕콕 찔러요."],
        ["아야, 이가 콕콕 아파!", "{이름} 깜짝 놀랐어요."],
        ["그때 칫솔 친구가 나타났어요.", "걱정 마! 내가 도와줄게!"],
        ["치약을 콩 짜고,", "위에도 치카치카, 아래도 치카치카."],
        ["거품이 뽀글뽀글!", "설탕 벌레들이 으악, 미끄러워! 하고 외쳐요."],
        ["안쪽 이도 구석구석 치카치카.", "설탕 벌레들이 숨을 곳이 없어요."],
        ["물로 우르르 퉤!", "설탕 벌레들이 안녕 하고 멀리 떠나갔어요."],
        ["거울을 보니 이가 반짝반짝!", "{이름} 활짝 웃었어요."],
        ["먹고 나면 치카치카!", "내일도 같이 닦자!"],
      ],
    },
    {
      id: "baby",
      title: "우리 집에 아기가 와요",
      col: "#f59bb8",
      pages: [
        ["엄마 배가 동그랗게 커졌어요.", "여기에 아기가 있대요!"],
        ["모두 아기 이야기만 해요.", "{이름} 마음이 쪼그매졌어요."],
        ["그때 질투 구름이 속삭였어요.", "엄마는 이제 아기만 좋아할 거야!"],
        ["{이름} 마음이 콕콕 아팠어요.", "엄마가 꼭 안아 주었어요.", "속상했구나. 그런 마음이 들어도 괜찮아."],
        ["엄마 사랑은 줄어들지 않아.", "너도 아기도 똑같이 사랑해."],
        ["드디어 아기가 태어났어요!", "아주 작고 꼬물꼬물해요."],
        ["아기가 응애응애 울어요.", "엄마가 바빠서 조금 기다려야 해요."],
        ["질투 구름이 또 왔어요.", "흥, 아기만 좋아하고!"],
        ["{이름} 숨을 후 크게 쉬었어요.", "그리고 말했어요. 나도 안아 줘!"],
        ["아빠가 번쩍 안아 주었어요.", "지금은 우리 둘만의 시간이야!"],
        ["{이름} 기저귀를 가져다줬어요.", "노래도 불러 줬어요."],
        ["아기가 방긋방긋 웃어요.", "엄마가 웃으며 말했어요.", "아기는 네가 제일 좋은가 봐!"],
        ["질투 구름이 스르르 사라졌어요.", "{이름} 이제 아기의 첫 번째 친구예요."],
      ],
    },
    {
      id: "pee",
      title: "쉬야 마려워요",
      col: "#7cc6a4",
      pages: [
        ["{이름} 블록 놀이를 하고 있어요.", "높이 높이 쌓아요!"],
        ["그런데 아랫배가 간질간질.", "쉬가 마려워요."],
        ["그때 참기 요정이 나타났어요.", "더 놀자! 참아 참아!"],
        ["{이름} 다리를 꼬고 꾹 참았어요.", "아이고, 배가 빵빵해요."],
        ["안 되겠어! 화장실로 가자!", "{이름} 화장실로 뛰어갔어요."],
        ["화장실 문을 열자 변기 친구가 웃어요.", "괜찮아, 이리 와!"],
        ["변기 뚜껑을 열고", "발판을 딛고 올라가요."],
        ["쉬이이.", "아, 시원하다!"],
        ["휴지로 닦고, 물을 내려요.", "쏴아아!"],
        ["손도 비누로 뽀득뽀득 씻어요.", "거품이 몽글몽글!"],
        ["참기 요정이 깜짝 놀라 도망가요.", "으앙, 내가 졌다!"],
        ["쉬가 마려우면 바로 화장실!", "{이름} 혼자서도 잘해요!"],
      ],
    },
    {
      id: "eat",
      title: "골고루 냠냠",
      col: "#f2a65a",
      pages: [
        ["{이름} 밥을 먹어요.", "냠냠, 맛있는 밥!"],
        ["그런데 접시에 당근과 브로콜리가 있어요.", "으, 먹기 싫어!"],
        ["그때 편식 도깨비가 나타났어요.", "안 먹어도 돼! 밀어 버려!"],
        ["{이름} 당근을 접시 밖으로 밀었어요.", "당근 친구가 시무룩해요."],
        ["당근 친구가 말해요.", "나를 먹으면 눈이 반짝반짝!"],
        ["브로콜리 친구도 말해요.", "나를 먹으면 몸이 튼튼!"],
        ["{이름} 용기를 내어 한 입!", "아삭아삭!"],
        ["어, 생각보다 맛있어요!", "달콤하고 고소해요."],
        ["편식 도깨비가 깜짝 놀라요.", "안 돼! 먹지 마!"],
        ["{이름} 골고루 냠냠 다 먹었어요.", "편식 도깨비는 점점 작아져요."],
        ["힝, 나 갈래!", "편식 도깨비가 펑! 사라졌어요."],
        ["몸이 쑥쑥, 힘이 불끈!", "골고루 먹으면 튼튼해요!"],
      ],
    },
    {
      id: "dino",
      title: "아기 공룡의 알 찾기",
      col: "#8cc63f",
      pages: [
        ["{이름} 숲으로 소풍을 갔어요.", "새들이 짹짹 노래해요."],
        ["어디선가 훌쩍훌쩍 우는 소리.", "누구지?"],
        ["아기 공룡이 울고 있어요.", "동생 알이 없어졌어!"],
        ["걱정 마, 내가 같이 찾아 줄게!", "{이름} 아기 공룡의 손을 잡았어요."],
        ["커다란 나뭇잎 밑에는?", "어, 개구리만 폴짝!"],
        ["반짝반짝 시냇물 옆에는?", "동글동글 돌멩이만 있어요."],
        ["어둑어둑한 동굴 안에는?", "조금 무섭지만 용기를 내요."],
        ["저기 봐! 파란 점박이 알이야!", "알이 데굴데굴 여기까지 굴러왔구나!"],
        ["둘이 함께 조심조심 알을 안았어요.", "영차, 영차!"],
        ["그때 알이 흔들흔들.", "톡, 톡, 쩍!"],
        ["아기 공룡 동생이 태어났어요!", "안녕, 반가워!"],
        ["엄마 공룡이 달려와 꼭 안아 줘요.", "우리 아기를 도와줘서 고마워!"],
        ["친구를 도우면", "마음이 따뜻해져요."],
      ],
    },
    {
      id: "rain",
      title: "변신 로봇과 비 오는 날",
      col: "#5aa9e6",
      pages: [
        ["비가 주룩주룩 내려요.", "{이름} 창밖을 봐요."],
        ["밖에서 놀고 싶은데", "비가 와서 심심해요."],
        ["그때 로봇 친구 두두가 왔어요!", "같이 놀자!"],
        ["하늘에서 비구름 꼬마가 웃어요.", "주룩주룩! 비를 더 뿌릴 거야!"],
        ["{이름} 비옷을 입고 장화를 신었어요.", "두두야, 나가 보자!"],
        ["첨벙첨벙! 웅덩이 놀이!", "비 오는 날도 재미있어요."],
        ["그런데 아기 새가 비에 젖어 떨고 있어요.", "어떡하지?"],
        ["두두가 변신해요!", "위잉, 헬리콥터 변신!"],
        ["{이름} 우산으로 아기 새를 씌워 줬어요.", "두두는 아기 새를 둥지에 데려다줘요."],
        ["비구름 꼬마가 깜짝 놀라요.", "비가 와도 신나게 노네?"],
        ["같이 놀래?", "비구름 꼬마도 방긋 웃었어요."],
        ["비가 그치고 무지개가 떴어요!", "와, 예쁘다!"],
        ["비 오는 날도 괜찮아.", "친구와 함께면 즐거워요!"],
      ],
    },
    {
      id: "errand",
      title: "아기 토끼의 첫 심부름",
      col: "#f4a3b8",
      pages: [
        ["오늘은 아기 토끼 토토의 첫 심부름 날이에요.", "엄마가 토토를 불렀어요."],
        ["엄마가 바구니를 주었어요.", "당근 세 개, 빵 하나 사 오렴."],
        ["엄마, 다녀오겠습니다!", "토토는 조금 떨려요.", "혼자 갈 수 있을까?"],
        ["{이름} 토토를 만났어요.", "내가 같이 가 줄게!"],
        ["흔들흔들 나무 다리를 건너요.", "천천히, 하나 둘, 하나 둘."],
        ["어? 뭘 사기로 했더라?", "토토가 깜빡 잊었어요."],
        ["{이름} 같이 생각해 봐요.", "주황색 길쭉한 거... 당근!"],
        ["가게에 도착했어요.", "토토가 작은 목소리로 말해요."],
        ["당근 세 개, 빵 하나 주세요!", "목소리가 점점 커졌어요."],
        ["곰 아저씨가 웃어요.", "씩씩하구나! 딸기 하나는 선물이야."],
        ["바구니가 무거워요.", "{이름} 한쪽을 같이 들어요."],
        ["엄마, 다녀왔습니다!", "우리 토토, 해냈구나!"],
        ["처음은 떨리지만", "해 보면 할 수 있어요!"],
      ],
    },
    {
      id: "share",
      title: "다람쥐야, 같이 하자",
      col: "#d9935a",
      pages: [
        ["{이름} 숲속 놀이터에 갔어요.", "다람쥐가 도토리를 모으고 있어요."],
        ["다람쥐야, 같이 놀자!", "그때 욕심 바람이 휘잉 불어왔어요."],
        ["다 네 거야! 아무도 주지 마!", "욕심 바람이 속삭여요."],
        ["아기 고슴도치가 다가왔어요.", "나도 하나만 줄래?"],
        ["싫어! 다 내 거야!", "다람쥐는 도토리를 꼭 끌어안았어요."],
        ["고슴도치는 시무룩해졌어요.", "다람쥐도 혼자 있으니 심심해요."],
        ["{이름} 도토리를 데굴데굴 굴려요.", "고슴도치야, 같이 하자!"],
        ["와, 같이 하니까 재미있다!", "다람쥐가 살짝 쳐다봐요."],
        ["다람쥐야, 너도 같이 하자!", "다람쥐가 용기를 냈어요."],
        ["자, 너도 하나 가져!", "다람쥐가 도토리를 나눠 줬어요."],
        ["욕심 바람이 깜짝 놀라요.", "어? 나눠 주니까 웃네?"],
        ["욕심 바람은 살랑살랑", "산들바람이 되었어요."],
        ["셋이 함께 도토리 탑을 쌓아요.", "나누면 더 즐거워요!"],
      ],
    },
    {
      id: "sled",
      title: "꼬마 펭귄 뽀글이의 썰매",
      col: "#7fb8e0",
      pages: [
        ["{이름} 눈 나라에 놀러 왔어요.", "하얀 눈이 펑펑!"],
        ["꼬마 펭귄 뽀글이를 만났어요.", "안녕! 나랑 썰매 탈래?"],
        ["뽀글이가 높은 언덕을 올라가요.", "영차, 영차!"],
        ["슈웅! 썰매가 내려가요.", "어, 어, 어?"],
        ["꽈당! 뽀글이가 눈에 굴렀어요.", "엉엉, 다시는 안 탈래."],
        ["{이름} 뽀글이를 일으켜 줬어요.", "괜찮아, 처음엔 다 넘어져."],
        ["작은 언덕부터 해 볼까?", "뽀글이가 고개를 끄덕여요."],
        ["스르르, 작은 언덕은 성공!", "와, 해냈다!"],
        ["이번엔 조금 더 높은 언덕.", "꽈당! 또 넘어졌어요."],
        ["그래도 뽀글이는 다시 일어나요.", "한 번 더!"],
        ["슈우웅! 큰 언덕도 쌩쌩!", "뽀글이가 활짝 웃어요."],
        ["아기 물범도 썰매를 타고 싶대요.", "뽀글이가 말해요.", "내가 알려 줄게!"],
        ["넘어져도 괜찮아.", "다시 하면 할 수 있어!"],
      ],
    },
    {
      id: "angry",
      title: "화가 날 땐 후~",
      col: "#f08a5d",
      pages: [
        ["{이름} 블록으로 높은 탑을 쌓아요.", "영차, 영차!"],
        ["아기 곰이 뛰어오다가", "쿵! 탑이 와르르 무너졌어요."],
        ["그때 화르륵 불꽃이 나타났어요.", "소리 질러! 발을 쾅쾅!"],
        ["{이름} 얼굴이 빨개졌어요.", "화르륵 불꽃이 점점 커져요."],
        ["거북이 할아버지가 천천히 다가왔어요.", "화가 날 땐 후~ 해 보렴."],
        ["꽃 냄새를 맡듯이 코로 흡!", "촛불을 끄듯이 입으로 후~"],
        ["흡, 후~ 흡, 후~", "화르륵 불꽃이 작아져요."],
        ["불꽃이 깜짝 놀라요.", "내가 작아지잖아!"],
        ["마음이 조금 편해졌어요.", "{이름} 아기 곰에게 말했어요."],
        ["탑이 무너져서 속상했어.", "아기 곰이 말했어요.", "미안해, 내가 도와줄게."],
        ["둘이 함께 더 높은 탑을 쌓아요.", "화르륵 불꽃은 따뜻한 빛이 되었어요."],
        ["화가 날 땐 후~", "우리 같이 해 볼까? 흡, 후~"],
      ],
    },
    {
      id: "sleep",
      title: "잠이 안 와요",
      col: "#7b7fd4",
      pages: [
        ["밤이 되었어요.", "{이름} 이불 속에 누웠어요."],
        ["그런데 눈이 말똥말똥.", "잠이 안 와요."],
        ["창밖에서 꼬마 별 반짝이가 내려왔어요.", "안녕! 잠이 안 오니?"],
        ["우리 같이 잘 자, 인사하자!", "반짝이가 손을 잡아요."],
        ["곰 인형아, 잘 자.", "자동차야, 잘 자."],
        ["강아지 몽이도 잘 자.", "몽이가 쿨쿨 자고 있어요."],
        ["달님, 잘 자요.", "달님이 빙그레 웃어요."],
        ["이제 천천히 숨을 쉬어요.", "흡, 후~ 흡, 후~"],
        ["발가락도 쉬고, 손가락도 쉬고.", "눈꺼풀이 스르르 무거워져요."],
        ["반짝이가 자장자장 노래해요.", "반짝반짝, 잘 자라."],
        ["{이름} 꿈나라로 갔어요.", "쿨쿨, 새근새근."],
        ["잘 자, 내일 또 놀자!", "안녕히 주무세요."],
      ],
    },
    {
      id: "kinder",
      title: "안녕, 유치원!",
      col: "#4fb59a",
      pages: [
        ["어린이집 선생님이 꼭 안아 줬어요.", "이제 유치원 다섯 살 반이구나!"],
        ["유치원은 어떤 곳일까?", "가슴이 콩닥콩닥."],
        ["드디어 유치원 첫날!", "커다란 문 앞에서 발이 멈췄어요."],
        ["엄마랑 하이파이브 세 번, 짝짝짝!", "점심 먹고 놀고 나면, 데리러 올게."],
        ["선생님이 웃으며 인사해요.", "안녕! 유치원 구경 같이 할까?"],
        ["여기는 내 신발장, 여기는 화장실.", "화장실 가고 싶으면 언제든 말해 줘."],
        ["우리 교실에는 블록, 그림, 책이 가득!", "와, 놀 게 정말 많다!"],
        ["옆자리 친구가 혼자 쭈뼛쭈뼛.", "지우도 오늘 처음 왔대요."],
        ["{이름} 먼저 말했어요.", "안녕! 나도 처음이야. 같이 놀래?"],
        ["점심 먹고 나면 낮잠 시간?", "유치원은 낮잠이 없대요.", "지우랑 또 신나게 놀아요!"],
        ["엄마가 데리러 왔어요!", "재밌었어! 친구도 생겼어!"],
        ["밤이 되었어요.", "{이름} 일찍 쿨쿨 잠들었어요.", "내일 또 만나, 지우야!"],
      ],
    },
    {
      id: "doctor",
      title: "따끔, 금방 끝!",
      col: "#6fa8dc",
      pages: [
        ["{이름} 엄마랑 병원에 왔어요.", "오늘은 주사 맞는 날이에요."],
        ["어디선가 엉엉 우는 소리.", "주사 싫어! 집에 갈래!"],
        ["아기 하마 포동이가 울고 있어요.", "{이름} 마음도 콩닥콩닥."],
        ["{이름} 포동이 옆에 앉았어요.", "나도 조금 무서워. 우리 같이 해 볼까?"],
        ["곰 의사 선생님이 청진기를 대 봐요.", "쿵쿵, 쿵쿵! 씩씩한 소리네!"],
        ["주사 많이 아파요?", "곰 선생님이 말했어요.", "조금 따끔해. 무서우면 울어도 괜찮아."],
        ["선생님이 비밀 주문을 알려 줬어요.", "팔은 말랑말랑 젤리 팔!", "눈은 친구 얼굴 보기!"],
        ["{이름} 먼저 용기를 냈어요.", "포동이가 손을 꼭 잡아 줘요."],
        ["팔에 차가운 솜이 쓱쓱.", "말랑말랑 젤리 팔, 하나, 둘, 셋!"],
        ["따끔! 하고 금방 끝났어요.", "솜으로 꾹꾹 눌러요."],
        ["이번엔 포동이 차례예요.", "{이름} 포동이 손을 꼭 잡아 줬어요.", "따끔! 포동이도 해냈다!"],
        ["반짝반짝 칭찬 스티커를 받았어요.", "무서워도 괜찮아. 따끔, 금방 끝!"],
      ],
    },
    {
      id: "tears",
      title: "눈물아, 잠깐만",
      col: "#6fb7e0",
      pages: [
        ["{이름} 혼자 양말을 신어요.", "낑낑, 낑낑. 잘 안 들어가요."],
        ["으앙! 눈물이 뚝뚝 떨어져요.", "엄마가 달려왔어요. 왜 그럴까?"],
        ["그때 눈물방울이 퐁! 튀어나왔어요.", "안녕, 나는 방울이야."],
        ["마음이 꽉 차면 내가 나와.", "우는 건 나쁜 게 아니야."],
        ["그런데 나는 말을 못 해.", "네 마음은 네가 말해 줘야 알아."],
        ["{이름} 눈을 쓱 닦았어요.", "눈물아, 잠깐만!", "방울이가 끄덕끄덕 기다려 줘요."],
        ["엄마, 양말이 안 들어가요. 도와주세요!", "아하! 엄마가 금방 알았어요."],
        ["앗, 풍선이 훨훨 날아갔어요.", "눈물이 그렁그렁. 눈물아, 잠깐만!"],
        ["아빠, 풍선이 가서 속상해.", "아빠가 꼭 안아 줬어요. 속상했구나."],
        ["지우랑 공놀이. 공이 자꾸 빠져요.", "눈물아, 잠깐만. 다시 해 볼래!", "지우가 천천히 굴려 줬어요."],
        ["쿵! 넘어져서 무릎이 아파요.", "아플 땐 엉엉 울어도 괜찮아.", "다 울고 나서 말하면 돼."],
        ["방울이가 반짝 웃었어요.", "눈물아, 잠깐만. 내가 말해 볼게!"],
      ],
    },
    {
      id: "stop",
      title: "싫어, 하지 마!",
      col: "#e8734a",
      pages: [
        ["{이름} 빨간 트럭으로 놀아요.", "부릉부릉, 빵빵!"],
        ["아기 너구리 동동이가 왔어요.", "휙! 트럭을 잡아당겨요."],
        ["어, 내 트럭! 서로 잡아당겨요.", "{이름} 마음이 부글부글."],
        ["주먹이 불끈! 하지만 때리면 아파요.", "{이름} 주먹을 쫙 폈어요."],
        ["손바닥을 앞으로, 배에 힘을 꽉!", "싫어, 하지 마!"],
        ["동동이가 깜짝 놀랐어요.", "슬그머니 트럭을 놓았어요."],
        ["이번엔 미끄럼틀 줄을 섰어요.", "동동이가 쓱 밀고 들어와요."],
        ["싫어, 밀지 마!", "그래도 동동이는 자꾸 밀어요."],
        ["말해도 안 되면 어른에게 가요.", "선생님, 도와주세요!"],
        ["선생님이 얼른 와 줬어요.", "잘 말했어! 같이 얘기해 보자."],
        ["동동이가 고개를 숙였어요.", "나도 얼른 타고 싶었어.", "이제 밀지 않고 기다릴게."],
        ["차례차례 슝! 같이 타니 신나요.", "싫을 땐 말로! 싫어, 하지 마!"],
      ],
    },
    {
      id: "together",
      title: "나도 같이 놀래!",
      col: "#f2b544",
      pages: [
        ["유치원 모래 놀이터예요.", "지우랑 도담이가 성을 쌓아요."],
        ["토닥토닥, 쓱쓱!", "와, 재미있겠다!"],
        ["{이름} 나무 뒤에서 보기만 해요.", "나도 하고 싶은데…"],
        ["말이 목에 걸려 안 나와요.", "가슴이 두근두근."],
        ["작은 소리로 말해 봤어요.", "나도…", "친구들은 못 들었나 봐요."],
        ["{이름} 숨을 크게 쉬었어요.", "이번엔 큰 소리로!"],
        ["나도 같이 놀래!", "지우가 활짝 웃었어요.", "좋아! 이리 와!"],
        ["셋이서 성을 쌓아요.", "토닥토닥, 쓱쓱! 성이 쑥쑥!"],
        ["어? 저기 한 친구가", "혼자 서서 보고 있어요."],
        ["{이름} 그 마음을 알아요.", "아까 나도 그랬거든요."],
        ["{이름} 손을 흔들었어요.", "하늘아, 너도 같이 놀래?", "응! 하늘이가 뛰어와요."],
        ["넷이 쌓으니 성이 더 커졌어요!", "같이 놀래? 좋아, 같이 놀자!"],
      ],
    },
    {
      id: "makeup",
      title: "우리 다시 놀자",
      col: "#e98fa8",
      pages: [
        ["{이름} 지우랑 그림을 그려요.", "커다란 종이에 쓱쓱 싹싹."],
        ["하늘은 파란색이야!", "아니야, 분홍색이야!"],
        ["내가 칠할 거야! 내가 할 거야!", "찌익! 종이가 찢어졌어요."],
        ["흥! 너랑 안 놀아!", "둘은 등을 돌리고 앉았어요."],
        ["{이름} 혼자 그려 봐요.", "그런데 하나도 재미없어요."],
        ["지우도 혼자 그려 봐요.", "지우도 하나도 재미없어요."],
        ["구름이 천천히 지나가요.", "뾰족뾰족 마음이 말랑해졌어요."],
        ["슬쩍 보다가 눈이 딱 마주쳤어요.", "{이름} 먼저 다가갔어요."],
        ["나 아까 속상했어.", "파란 하늘을 그리고 싶었어."],
        ["지우도 말했어요.", "나도 속상했어.", "분홍 하늘이 좋았거든."],
        ["그랬구나! 그럼 이건 어때?", "반은 파랑, 반은 분홍!", "찢어진 종이는 테이프로 꼭꼭."],
        ["와, 예쁜 노을 하늘이 됐어요!", "속상했어. 그랬구나. 우리 다시 놀자!"],
      ],
    },
    {
      id: "oops",
      title: "앗, 실수! 괜찮아",
      col: "#8fc9e8",
      pages: [
        ["아침 먹을 시간이에요.", "{이름} 혼자 우유를 따라요."],
        ["졸졸졸, 조금만 더...", "앗! 우유가 주르륵 넘쳤어요."],
        ["식탁이 하얀 바다가 됐어요.", "{이름} 눈물이 글썽글썽."],
        ["아빠가 와서 말했어요.", "깜짝 놀랐구나. 괜찮아."],
        ["아빠랑 같이 행주를 들었어요.", "쓱쓱, 싹싹! 닦으면 돼."],
        ["이번엔 컵을 두 손으로 꼭!", "졸졸졸, 천천히. 성공!"],
        ["{이름} 고양이 보리를 그려요.", "동글동글 얼굴, 뾰족뾰족 귀."],
        ["그때 보리가 팔에 폴짝!", "크레파스가 쭈욱, 삐뚤빼뚤!"],
        ["아앙, 그림이 망가졌어!", "아빠가 그림을 같이 봤어요.", "속상하지? 음... 이건 뭐 같아?"],
        ["{이름} 쓱쓱 줄을 더 그렸어요.", "짠! 갈기가 멋진 사자가 됐어요!", "실수가 새 그림이 됐네!"],
        ["그때 보리가 물그릇을 툭!", "{이름} 보리에게 말했어요.", "괜찮아, 닦으면 돼!"],
        ["앗, 실수! 괜찮아.", "쓱쓱 닦고, 짠! 다시 하면 돼."],
      ],
    },
    {
      id: "moon",
      title: "종이 상자 로켓, 달나라로 슝!",
      col: "#5b6cc2",
      pages: [
        ["{이름} 커다란 종이 상자를 찾았어요.", "이걸로 뭘 만들까?"],
        ["쓱쓱 색칠하고 창문도 그려요.", "짠! 종이 상자 로켓 완성!"],
        ["종이 헬멧을 쓰고 로켓에 쏙!", "셋, 둘, 하나, 발사!"],
        ["부우웅! 로켓이 하늘로 날아올라요.", "구름을 지나 높이높이!"],
        ["깜깜한 하늘에 별이 가득해요.", "안녕! 나는 별똥별 슝슝이야.", "같이 달나라에 가자!"],
        ["쿵! 달에 도착했어요.", "회색 땅에 움푹움푹 구덩이가 많아요."],
        ["달에서는 몸이 아주 가벼워요.", "통! 한 번 뛰었더니 높이 붕!"],
        ["슝슝이랑 통통 뛰기 놀이!", "바람이 없어서 발자국이 그대로예요."],
        ["저기 파랗고 동그란 건 뭐야?", "우리가 사는 지구야!"],
        ["지구를 보니 엄마가 보고 싶어요.", "슝슝이가 반짝반짝 별빛 길을 만들어요."],
        ["슝! 집으로 돌아왔어요.", "엄마가 말해요.", "우주 비행사님, 이제 잘 시간이에요."],
        ["{이름} 이불 속에서 달을 봐요.", "달님, 또 놀러 갈게!"],
      ],
    },
    {
      id: "music",
      title: "쿵쿵 짝! 숲속 음악회",
      col: "#6dbb7b",
      pages: [
        ["{이름} 숲속을 걷고 있었어요.", "어디선가 소리가 들려요."],
        ["개굴개굴, 개굴개굴!", "개구리가 연못에서 노래해요."],
        ["짹짹짹, 짹짹짹!", "작은 새가 나뭇가지에서 노래해요."],
        ["딱딱딱, 딱딱딱!", "딱따구리가 나무를 두드려요."],
        ["우리는 숲속 음악대야.", "너도 같이 할래?"],
        ["{이름} 입을 크게 벌려 봤어요.", "개굴? 짹? 에이, 안 되네."],
        ["{이름} 발을 한 번 굴렀어요.", "쿵! 어? 소리가 나네?"],
        ["이번엔 손바닥을 마주쳤어요.", "짝! 우아, 이게 내 소리야!"],
        ["쿵쿵 짝! 쿵쿵 짝!", "친구들 눈이 동그래졌어요."],
        ["자, 숲속 음악회를 시작해요.", "하나, 둘, 셋!"],
        ["개굴개굴, 짹짹짹, 딱딱딱,", "쿵쿵 짝! 쿵쿵 짝!"],
        ["너도 같이 해 볼래?", "쿵쿵 짝!"],
      ],
    },
    {
      id: "lost",
      title: "나무처럼 서서 기다려요",
      col: "#c9a26b",
      pages: [
        ["{이름} 엄마랑 마트에 왔어요.", "마트는 넓고 사람이 많아요."],
        ["엄마가 새끼손가락을 걸고 물었어요.", "엄마를 놓치면 어떻게 할까?", "나무처럼 그 자리에 서 있기!"],
        ["그리고 마트 옷 입은 직원에게", "도와주세요! 말하기!"],
        ["카트에 사과, 우유, 빵을 쏙쏙.", "어? 저기 반짝반짝 장난감이다!"],
        ["{이름} 장난감 쪽으로 쪼르르.", "구경하다 돌아보니 엄마가 없어요!"],
        ["엄마? 엄마!", "가슴이 쿵, 눈물이 핑 돌아요."],
        ["{이름} 약속이 생각났어요.", "나무처럼 그 자리에 딱!", "뛰어다니지 않고 기다려요."],
        ["저기 초록 앞치마를 입은 직원이 보여요.", "{이름} 손을 들고 말했어요.", "엄마를 잃어버렸어요. 도와주세요!"],
        ["직원 아주머니가 무릎을 굽혔어요.", "엄마 이름이 뭐니?", "{이름} 또박또박 말했어요."],
        ["집에서 노래로 연습한", "엄마 이름이랑 전화번호!", "딩동댕! 엄마를 찾는 방송이 나와요."],
        ["저기서 엄마가 달려왔어요!", "엄마가 꼭 안아 줬어요.", "약속 잘 지켰구나!"],
        ["엄마를 놓치면 나무처럼 딱!", "직원에게 도와주세요!"],
      ],
    },
    {
      id: "tidy",
      title: "장난감들아, 집에 가자!",
      col: "#f2c14e",
      pages: [
        ["{이름} 신나게 놀았어요.", "자동차, 공, 블록이 여기저기!"],
        ["간식 먹을 시간이에요.", "{이름} 후다닥 뛰어나갔어요."],
        ["그때 방에서 훌쩍훌쩍 소리.", "{이름} 살짝 들여다봤어요."],
        ["장난감들이 울고 있어요.", "집에 가고 싶어. 길을 잃었어!"],
        ["{이름} 자동차 빵빵이를 들었어요.", "부릉부릉, 차고로 들어가자!"],
        ["공 통통이는 데굴데굴,", "바구니 속으로 쏙!"],
        ["블록 친구들은 상자로 착착.", "하나, 둘, 차곡차곡!"],
        ["그런데 파랑이가 울먹여요.", "내 짝꿍 빨강이가 없어!"],
        ["{이름} 소파 밑을 들여다봤어요.", "찾았다! 여기 숨어 있었네."],
        ["빨강이도 상자로 쏙!", "블록 친구들이 꼭 껴안아요."],
        ["방이 반짝반짝 깨끗해졌어요.", "장난감들이 말해요.", "고마워, 우리 집에 데려다줘서!"],
        ["놀고 나면 제자리에 쏙!", "그럼 다음에도 금방 만날 수 있어요."],
      ],
    },
    {
      id: "bath",
      title: "거품 모자 뽀득뽀득",
      col: "#5bc0de",
      pages: [
        ["{이름} 놀이터에서 신나게 놀았어요.", "얼굴도 손도 흙투성이!"],
        ["목욕할 시간이에요.", "{이름} 고개를 도리도리."],
        ["그때 욕실에서 꽥꽥 소리!", "고무 오리 뽀득이가 불러요."],
        ["거품 바다로 모험 가자!", "{이름} 거품 속으로 쏙 들어갔어요."],
        ["몽글몽글 거품을 머리에 얹고", "짠! 거품 모자 완성!"],
        ["뽀득이도 거품 모자를 썼어요.", "하하, 우리 똑같다!"],
        ["이제 머리 감을 차례예요.", "눈에 물 들어가면 어떡해?"],
        ["뽀득이가 비밀을 알려 줘요.", "눈 꼭 감고, 하늘 보기!"],
        ["{이름} 눈 꼭 감고 하늘 보기!", "아빠가 물을 살살 부어요.", "쏴아아~"],
        ["어? 눈이 하나도 안 따가워요!", "{이름} 머리 감기 성공!"],
        ["뽀송뽀송 수건 망토를 둘러요.", "망토 휘날리며 슝슝!"],
        ["깨끗해지니 기분 최고!", "목욕은 즐거워, 뽀득뽀득!"],
      ],
    },
    {
      id: "dentist",
      title: "입 크게, 어흥 아!",
      col: "#7fd1c7",
      pages: [
        ["오늘은 치과에 가는 날이에요.", "{이름} 입을 꾹 다물었어요.", "안 갈래! 무서워!"],
        ["엄마가 살짝 알려 줬어요.", "오늘은 이를 세어 보기만 한대요."],
        ["사자 선생님이 웃으며 인사해요.", "안녕! 이 친구들 구경해도 될까?"],
        ["커다란 의자에 앉았더니", "위잉, 의자가 올라가요!", "꼭 우주선 같아요."],
        ["이건 이를 보는 꼬마 거울이야.", "{이름} 손으로 만져 봤어요.", "동글동글, 하나도 안 무섭네!"],
        ["이건 바람이 나오는 도구야.", "손바닥에 먼저 슉!", "히히, 간지러워!"],
        ["아프거나 무서우면 손을 번쩍 들어.", "그럼 선생님이 바로 멈출게."],
        ["이제 사자처럼 입을 크게!", "어흥, 아!"],
        ["꼬마 거울로 쏙, 바람이 슉!", "선생님이 이를 세어요.", "하나, 둘, 셋..."],
        ["위에 열 개, 아래 열 개.", "반짝반짝 이가 모두 스무 개!"],
        ["어? 벌써 끝났어요!", "{이름} 의자에서 폴짝 내려왔어요."],
        ["치과는 이를 지켜 주는 곳!", "입 크게, 어흥 아!"],
      ],
    },
    {
      id: "dress",
      title: "내가 혼자 입을래!",
      col: "#b08fd9",
      pages: [
        ["아기 판다 보들이가 놀러 왔어요.", "놀이터 가자! 빨리빨리!"],
        ["엄마가 옷을 입혀 주려고 해요.", "{이름} 손을 번쩍 들었어요.", "내가 혼자 입을래!"],
        ["먼저 곰돌이 윗옷을 입어요.", "머리 쏙! 팔도 쏙, 쏙!"],
        ["어? 곰돌이 그림이 안 보여요.", "곰돌이가 등에 붙어 있어요!"],
        ["엄마가 웃으며 말했어요.", "괜찮아! 거꾸로 입어도 따뜻해.", "{이름} 히히 웃었어요."],
        ["다음은 양말! 발가락부터 쏙,", "뒤꿈치까지 쭈욱!"],
        ["보들이도 따라 해요. 쏙, 쏙, 쏙, 쏙!", "네 발 모두 알록달록 양말!"],
        ["이번엔 빨간 외투 단추 차례.", "단추야, 구멍 집으로 쏙 들어가!"],
        ["단추가 자꾸 미끄러져요.", "천천히, 하나씩... 쏙! 쏙!"],
        ["마지막은 신발! 영차, 신었는데", "어? 신발이 서로 등을 돌렸어요."],
        ["신발을 바꿔 신으니", "신발 둘이 마주 보고 웃어요!"],
        ["거울 앞에서 짠!", "내가 혼자 입었어요!"],
      ],
    },
    {
      id: "road",
      title: "멈춰요, 살펴요, 건너요",
      col: "#e8736c",
      pages: [
        ["{이름} 아빠랑 공원에 가요.", "공을 통통통 튀기면서!"],
        ["앗! 공이 데굴데굴 굴러가요.", "찻길 쪽으로 데굴데굴!"],
        ["{이름} 공을 따라 뛰었어요.", "아빠가 크게 외쳤어요.", "멈춰!"],
        ["{이름} 그 자리에 딱 멈췄어요.", "빵빵! 자동차가 쌩 지나가요."],
        ["아빠가 꼭 안아 주었어요.", "공이 찻길로 가면 아빠를 불러 줘."],
        ["공은 아빠가 조심조심 주워 왔어요.", "이제 길을 건너 공원에 가요."],
        ["횡단보도 앞에 신호등 친구가 있어요.", "빨간불이야. 멈춰요!"],
        ["{이름} 아빠 손을 잡고 기다려요.", "부릉부릉, 자동차가 지나가요."],
        ["반짝! 초록불이 켜졌어요.", "신호등 친구가 말해요.", "먼저 왼쪽, 오른쪽 살펴요!"],
        ["{이름} 왼쪽 보고, 오른쪽 보고.", "자동차가 모두 멈췄어요."],
        ["손을 번쩍 들고", "아빠 손 꼭 잡고 뚜벅뚜벅!"],
        ["공원에 도착! 통통통!", "멈춰요, 살펴요, 건너요!"],
      ],
    },
    {
      id: "shy",
      title: "부끄러워도 안녕",
      col: "#f29e8e",
      pages: [
        ["{이름} 엄마랑 바닷가에 왔어요.", "철썩철썩, 파도 소리!"],
        ["아이스크림 가게 아저씨가 인사해요.", "안녕! 반가워요!"],
        ["{이름} 엄마 뒤로 쏙 숨었어요.", "얼굴이 화끈화끈."],
        ["모래 위에 작은 소라게가 있어요.", "쏙! 소라게도 껍데기에 숨었어요."],
        ["{이름} 살며시 물었어요.", "너도 부끄러워?", "소라게가 눈만 빼꼼 내밀어요."],
        ["나는 쏙이야. 부끄러우면 쏙 숨어.", "{이름} 웃었어요. 나도 그래!"],
        ["엄마가 옆에 앉아 말했어요.", "부끄러웠구나. 그럴 수 있어.", "작은 안녕부터 해 볼까?"],
        ["작은 안녕은 이렇게!", "손가락만 살랑살랑."],
        ["{이름} 아저씨에게 손가락 살랑살랑.", "아저씨가 찡긋, 손을 흔들어요."],
        ["쏙이도 집게를 살짝 흔들어요.", "어? 하나도 안 무섭네!"],
        ["모래성 옆 친구에게도 해 볼까?", "{이름} 손을 크게 흔들었어요.", "안녕! 친구도 안녕!"],
        ["부끄러워도 괜찮아.", "작게 흔들어도, 안녕!"],
      ],
    },
    {
      id: "lose",
      title: "져도 괜찮아",
      col: "#f6b94c",
      pages: [
        ["{이름} 친구들과 들판에 왔어요.", "오늘은 달리기 시합 날!"],
        ["아기 캥거루 콩콩이는 깡충깡충.", "달팽이 느릿이는 느릿느릿."],
        ["준비, 시작! 다다다다!", "{이름} 힘껏 달려요."],
        ["그런데 콩콩이가 깡충, 깡충, 휙!", "콩콩이가 먼저 도착했어요."],
        ["{이름} 털썩 주저앉았어요.", "나도 이기고 싶었는데! 으앙!"],
        ["한참 뒤에 느릿이가 도착했어요.", "속상했구나. 나도 늘 꼴찌야."],
        ["그래도 나는 달리기가 좋아.", "꽃도 보고, 바람도 느끼고!"],
        ["{이름} 눈물을 쓱 닦았어요.", "맞아, 달릴 때 정말 신났어!"],
        ["{이름} 콩콩이에게 다가갔어요.", "콩콩아, 축하해! 정말 빠르다!"],
        ["콩콩이가 활짝 웃어요.", "고마워! 우리 또 같이 놀자!"],
        ["이번엔 셋이 손잡고 달리기!", "느릿이는 어깨에 쏙 올라탔어요.", "하나, 둘! 하하 호호!"],
        ["이겨도 좋고, 져도 괜찮아.", "같이 놀면 즐거워!"],
      ],
    },
    {
      id: "words",
      title: "마음 풍선 몽실이",
      col: "#e57fa8",
      pages: [
        ["{이름} 마당에서 작은 풍선을 만났어요.", "안녕! 나는 마음 풍선 몽실이야."],
        ["예쁜 말을 들으면 나는 쑥쑥 커져!", "{이름} 고개를 갸웃했어요.", "예쁜 말이 뭐지?"],
        ["어? 연이 나무에 걸렸어요.", "아기 코끼리가 코로 쭉 꺼내 줬어요."],
        ["코끼리야, 고마워!", "뿅! 몽실이가 쑥 커졌어요."],
        ["{이름} 신나서 물웅덩이를 첨벙!", "앗, 아기 양 털이 젖었어요."],
        ["{이름} 얼른 다가가 말했어요.", "미안해. 괜찮아?"],
        ["아기 양이 방긋 웃었어요.", "괜찮아!", "뿅! 몽실이가 또 커졌어요."],
        ["몽실이가 아주아주 커졌어요.", "{이름} 끈을 꼭 잡았어요.", "둥실! 몸이 떠올라요."],
        ["둥실둥실 하늘을 날아요.", "저기 우리 집이 보여요!"],
        ["엄마 아빠가 손을 흔들어요.", "몽실이가 살포시 내려 줬어요."],
        ["{이름} 엄마 아빠를 꼭 안았어요.", "사랑해요!", "작은 하트 풍선이 퐁퐁퐁!"],
        ["고마워, 미안해, 사랑해.", "예쁜 말을 하면 마음이 둥실둥실!"],
      ],
    },
    {
      id: "wait",
      title: "할머니랑 기다림 기차",
      col: "#b48ed8",
      pages: [
        ["아침이에요. 엄마 아빠가 일하러 가요.", "{이름} 오늘은 할머니랑 있어요."],
        ["가지 마! 가지 마!", "{이름} 엄마 다리를 꼭 안았어요."],
        ["엄마가 꼭 안아 줬어요.", "보고 싶을 거야. 저녁에 꼭 올게.", "쪽! 다녀올게!"],
        ["문이 닫히자 눈물이 뚝뚝.", "할머니가 등을 토닥토닥.", "엄마 아빠 보고 싶구나."],
        ["할머니가 종이에 기차를 그렸어요.", "칙칙폭폭, 기다림 기차!"],
        ["간식 칸, 놀이터 칸, 낮잠 칸, 저녁 칸.", "칸마다 스티커를 붙이자.", "다 붙이면 엄마 아빠가 와!"],
        ["간식 칸 출발! 사과가 아삭아삭.", "{이름} 첫 칸에 스티커를 콕!"],
        ["놀이터 칸! 그네가 휘익휘익.", "할머니가 밀어 줘요. 하늘까지 슝!"],
        ["집에 와서 낮잠 칸이에요.", "할머니가 자장자장, 토닥토닥.", "{이름} 스르르 꿈나라로."],
        ["잘 잤다! 이제 저녁 칸이에요.", "할머니랑 주먹밥을 조물조물.", "엄마 아빠 것도 만들어요."],
        ["마지막 칸에도 스티커를 콕!", "그때 띵동! 누구일까요?"],
        ["{이름} 엄마 아빠 품에 폭!", "기다림 기차, 다 탔어요!", "엄마 아빠는 꼭 돌아와요."],
      ],
    },
    {
      id: "haircut",
      title: "사각사각, 얼음!",
      col: "#4fa3c7",
      pages: [
        ["{이름} 앞머리가 길게 자랐어요.", "어? 앞이 잘 안 보여!"],
        ["아빠가 말했어요. 미용실에 가자!", "{이름} 두 손으로 머리를 감쌌어요.", "가위는 무서워!"],
        ["미용실 문을 열자 딸랑딸랑!", "푸들 선생님이 반갑게 웃어요."],
        ["부릉부릉 자동차 의자에 앉아요.", "망토를 휘리릭 둘렀어요."],
        ["선생님이 가위를 꺼냈어요.", "사각사각!", "{이름} 눈을 질끈 감았어요."],
        ["선생님이 웃으며 말했어요.", "머리카락은 잘라도 안 아파.", "손톱 자를 때처럼!"],
        ["대신 약속! 사각사각 소리가 나면", "얼음! 하고 가만히 있기."],
        ["사각사각... 얼음!", "{이름} 꼼짝 않고 가만히 있어요."],
        ["머리카락이 망토 위로 사르르.", "간질간질, 히히 웃음이 나요."],
        ["이번엔 위잉위잉 소리.", "꿀벌이 노래하는 소리 같아요.", "위잉위잉... 얼음!"],
        ["솔로 탈탈, 망토를 벗었어요.", "짜잔! 거울 속에 누가 있지?"],
        ["앞이 잘 보이는 멋진 내가 있어요!", "아빠가 엄지를 척 들었어요.", "사각사각, 얼음! 멋지다!"],
      ],
    },
    {
      id: "seed",
      title: "쑥쑥 자라라, 방울토마토",
      col: "#e2604e",
      pages: [
        ["할머니가 작은 씨앗을 주셨어요.", "방울토마토 씨앗이란다."],
        ["{이름} 화분에 흙을 담아요.", "손가락으로 콕, 씨앗을 쏙!"],
        ["흙을 살살 덮어 주고", "물뿌리개 졸졸이가 물을 줘요. 졸졸졸!"],
        ["해님이 잘 드는 창가에 놓아요.", "씨앗아, 잘 자라라!"],
        ["날마다 들여다봐도 아직 그대로예요.", "언제 나와? 조금 더 기다려요."],
        ["며칠 뒤, 흙이 볼록!", "작은 싹이 쏙 올라왔어요!"],
        ["흙이 마르면 물을 졸졸.", "해님 보며 잎이 쑥쑥 자라요."],
        ["줄기가 길쭉길쭉 키가 커요.", "막대를 꽂고 살살 묶어 줘요."],
        ["노란 꽃이 피었어요!", "작은 별처럼 반짝반짝."],
        ["꽃이 지고 초록 구슬이 달렸어요.", "아직 초록색이야. 조금 더 기다려요."],
        ["초록 구슬이 빨갛게 익었어요!", "방울토마토가 주렁주렁."],
        ["똑 따서 깨끗이 씻어요.", "할머니랑 같이 냠냠!", "새콤달콤, 내가 키웠어요!"],
      ],
    },
    {
      id: "farm",
      title: "할머니 집에 또 올게요",
      col: "#8fbf5a",
      pages: [
        ["{이름} 시골 할머니 집에 왔어요.", "어서 오렴, 보고 싶었단다!"],
        ["마당에서 삐약삐약 소리가 나요.", "노란 병아리가 졸졸 따라와요."],
        ["외양간에는 커다란 소가 살아요.", "음매~ 하고 인사해요."],
        ["할아버지랑 풀을 줘요.", "우적우적, 잘도 먹네!"],
        ["이번엔 할머니랑 텃밭에 가요.", "초록 잎 아래 뭐가 숨었을까?"],
        ["흙을 살살 파 봤더니", "감자가 데굴데굴 나왔어요!"],
        ["하나 캐고, 또 하나 캐고!", "바구니가 감자로 가득 찼어요."],
        ["키 큰 옥수수도 뚝! 땄어요.", "옥수수 수염이 간질간질."],
        ["할머니가 감자랑 옥수수를 쪘어요.", "호호 불어서 냠냠, 꿀맛!"],
        ["어느새 집에 갈 시간이에요.", "{이름} 가기 싫어 입이 삐죽."],
        ["할머니가 꼭 안아 줬어요.", "또 오렴. 병아리랑 기다릴게."],
        ["새끼손가락 걸고, 약속!", "안녕, 또 올게요!"],
      ],
    },
    {
      id: "birthday",
      title: "생일 축하해!",
      col: "#f29bb4",
      pages: [
        ["생일까지 몇 밤 자야 해요?", "세 밤만 자면 된단다."],
        ["한 밤, 두 밤, 세 밤.", "기다리는 건 정말 길어요."],
        ["드디어 오늘은 내 생일!", "{이름} 벌떡 일어났어요."],
        ["아빠랑 풍선을 후후 불어요.", "딩동! 깡총이가 왔어요."],
        ["엄마가 케이크를 들고 와요.", "촛불이 반짝반짝!"],
        ["생일 축하합니다~", "모두 함께 노래해요."],
        ["소원을 빌고, 후~ 불었어요.", "짝짝짝! 생일 축하해!"],
        ["며칠 뒤, 깡총이 생일이에요.", "오늘은 깡총이의 날!"],
        ["깡총이 앞에 당근 케이크가 있어요.", "{이름} 촛불을 불고 싶었어요."],
        ["하지만 꾹 참고 노래했어요.", "생일 축하합니다~"],
        ["깡총이가 후~ 불었어요.", "{이름} 제일 크게 손뼉 쳤어요."],
        ["내 생일도, 네 생일도 좋아!", "생일 축하해, 친구야!"],
      ],
    },
    {
      id: "train",
      title: "칙칙폭폭 기차 여행",
      col: "#5aa7c9",
      pages: [
        ["{이름} 아빠랑 기차역에 왔어요.", "오늘은 바다에 가는 날!"],
        ["기다란 기차가 들어와요.", "뿌우~ 칙칙폭폭!"],
        ["{이름} 창가 자리에 앉았어요.", "기차 안에서는 소곤소곤 말해요."],
        ["덜컹덜컹, 기차가 출발해요.", "높은 건물들아, 안녕!"],
        ["창밖이 온통 초록색이 됐어요.", "넓은 들판에 하얀 새가 훨훨."],
        ["배에서 꼬르륵 소리가 나요.", "아빠랑 김밥을 냠냠 먹어요."],
        ["어? 갑자기 깜깜해졌어요!", "기차가 터널에 들어갔대요."],
        ["{이름} 아빠 손을 꼭 잡았어요.", "하나, 둘, 셋… 언제 끝날까?"],
        ["짠! 다시 환해졌어요.", "창밖에 파란 바다가 반짝반짝!"],
        ["와, 바다다! 하고 외치려다", "아차, 소곤소곤. 와, 바다다."],
        ["기차가 스르르 멈췄어요.", "아빠 손 잡고 조심조심 내려요."],
        ["기차야, 고마워!", "칙칙폭폭, 또 만나!"],
      ],
    },
    {
      id: "sea",
      title: "거북이 둥실이와 바닷속 여행",
      col: "#3fa7c9",
      pages: [
        ["{이름} 바닷가에서 모래성을 쌓아요.", "철썩철썩, 파도가 노래해요."],
        ["파도 속에서 누가 고개를 쏙!", "안녕! 나는 바다거북 둥실이야."],
        ["바닷속 구경 갈래? 내 등에 타!", "둥실이가 방울 모자를 씌워 줬어요."],
        ["풍덩! 바닷속으로 들어가요.", "와, 온통 파랗고 맑아요!"],
        ["알록달록 산호 숲을 지나요.", "물고기 떼가 살랑살랑 춤춰요."],
        ["바위 뒤에서 문어 꼬물이가 쏙!", "와, 팔이 여덟 개나 있네!"],
        ["그때 하얀 비닐이 둥둥 떠 왔어요.", "복어가 깜짝! 뽀옹 부풀었어요."],
        ["산호 위에도 비닐이 덮였어요.", "꼬마 물고기가 집에 못 들어가요."],
        ["{이름} 비닐을 살살 걷어 냈어요.", "꼬물이도 여덟 팔로 영차영차!"],
        ["꼬마 물고기가 집으로 쏙 들어가요.", "고마워! 정말 고마워!"],
        ["다 같이 바다 쓰레기를 주웠어요.", "바다가 반짝반짝 깨끗해요."],
        ["둥실이가 바닷가에 내려 줬어요.", "쓰레기는 쓰레기통에 쏙!", "바다야, 또 만나!"],
      ],
    },
    {
      id: "season",
      title: "우리 나무의 봄 여름 가을 겨울",
      col: "#e79bb4",
      pages: [
        ["{이름} 집 마당에 벚나무가 있어요.", "까치 깍깍이도 나무에 살아요."],
        ["봄이 되었어요.", "연분홍 벚꽃이 활짝 피었어요!"],
        ["바람이 살랑, 꽃잎이 팔랑팔랑.", "와, 꽃잎 비가 내려요!"],
        ["꽃이 지고 초록 잎이 쏙쏙 나와요.", "나무가 초록 옷을 입었어요."],
        ["여름이 되었어요. 햇볕이 쨍쨍!", "매미가 맴맴 노래해요."],
        ["나무 그늘 아래는 시원해요.", "{이름} 돗자리에서 수박을 냠냠."],
        ["가을이 되었어요.", "초록 잎이 빨갛고 노랗게 물들어요."],
        ["바람이 불면 낙엽이 우수수.", "바스락바스락, 낙엽 밟기!"],
        ["{이름} 예쁜 낙엽을 골라요.", "빨간 잎은 엄마, 노란 잎은 아빠 선물!"],
        ["겨울이 되었어요. 잎이 다 떨어졌어요.", "나무야, 춥지 않니?"],
        ["하얀 눈이 펑펑, 가지에 소복소복.", "가지 끝에 작은 꽃눈이 숨어 있어요.", "봄이 오면 다시 꽃이 필 거예요."],
        ["봄, 여름, 가을, 겨울.", "우리 나무야, 언제나 고마워!"],
      ],
    },
  ];
  /* 책장 칸: 글을 몰라도 그림으로 고르게. 한 책은 한 칸에만 */
  const SHELVES = [
    { id: "self", em: "🛁", name: "스스로 척척!", ids: ["brush", "pee", "eat", "sleep", "tidy", "bath", "dress", "oops"] },
    { id: "mind", em: "😊", name: "마음 이야기!", ids: ["baby", "angry", "tears", "words", "wait", "lose", "shy"] },
    { id: "friend", em: "👦👧", name: "친구 이야기!", ids: ["share", "stop", "together", "makeup", "kinder", "birthday"] },
    { id: "brave", em: "💪", name: "씩씩한 이야기!", ids: ["doctor", "dentist", "haircut", "lost", "road", "errand"] },
    { id: "trip", em: "🚀", name: "신나는 이야기!", ids: ["dino", "rain", "sled", "moon", "music", "train", "sea", "seed", "farm", "season"] },
  ];
  /* 듣고 그림 찾기: [장, 그 장의 몇 번째 문장(0부터)] — 그림을 보고 골랐음. 한 책 안에서는 문장이 한 그림에만 맞아야 함.
     (문장에 나온 것이 다른 그림에도 보이면 아이가 헷갈림: 예 '작은 소라게가 있어요' — 소라게가 두 그림에). 한 책에 3개 이상 */
  const QUIZ = {
    brush: [[1, 0], [4, 1], [10, 0], [11, 0]],
    baby: [[1, 0], [3, 0], [10, 0], [12, 0]],
    pee: [[1, 0], [5, 1], [10, 0], [11, 0]],
    eat: [[1, 0], [3, 0], [5, 0], [6, 0]],
    dino: [[3, 0], [5, 0], [6, 0], [7, 0], [12, 0]],
    rain: [[1, 1], [6, 0], [8, 0], [12, 0]],
    errand: [[2, 0], [5, 0], [10, 0], [11, 1]],
    share: [[5, 1], [7, 0], [10, 1], [12, 1], [13, 0]],
    sled: [[1, 1], [4, 0], [5, 1], [12, 0]],
    angry: [[1, 0], [2, 1], [4, 0], [5, 0]],
    sleep: [[5, 0], [6, 0], [7, 0], [11, 0]],
    kinder: [[1, 0], [4, 0], [6, 0], [12, 1]],
    doctor: [[1, 0], [2, 0], [5, 0], [12, 0]],
    tears: [[1, 0], [8, 0], [9, 1], [10, 0]],
    stop: [[1, 0], [4, 1], [9, 1], [12, 0]],
    together: [[3, 0], [6, 0], [11, 1], [12, 0]],
    makeup: [[4, 1], [5, 0], [8, 1], [12, 0]],
    oops: [[2, 1], [7, 0], [10, 1]],
    moon: [[1, 0], [4, 0], [6, 0], [12, 0]],
    music: [[2, 1], [3, 1], [4, 1], [8, 0]],
    lost: [[2, 0], [4, 0], [7, 1], [9, 0], [11, 1]],
    tidy: [[4, 0], [5, 0], [9, 0], [10, 1]],
    bath: [[1, 0], [3, 1], [5, 1], [9, 1], [11, 0]],
    dentist: [[1, 1], [5, 0], [8, 0], [11, 1]],
    dress: [[3, 1], [4, 1], [6, 0], [12, 0]],
    road: [[2, 0], [5, 0], [7, 1], [11, 1]],
    shy: [[2, 0], [3, 0], [7, 0], [11, 0]],
    lose: [[4, 1], [5, 0], [11, 0]],
    words: [[3, 1], [5, 0], [9, 0], [11, 0]],
    wait: [[2, 1], [5, 0], [8, 0], [9, 1], [10, 1]],
    haircut: [[2, 1], [3, 0], [4, 0], [12, 1]],
    seed: [[1, 0], [6, 1], [9, 0], [11, 1], [12, 1]],
    farm: [[2, 1], [4, 0], [6, 1], [8, 0], [11, 0]],
    birthday: [[3, 1], [4, 0], [5, 0], [9, 0]],
    train: [[2, 0], [6, 1], [7, 0], [9, 1]],
    sea: [[1, 0], [5, 1], [6, 0]],
    season: [[2, 1], [6, 1], [8, 1], [11, 0]],
  };
  KP.BOOKS = BOOKS.map((b) => ({ id: b.id, title: b.title })); // 조각 퍼즐(jigsaw)이 '읽은 책 그림'으로 씀
  const IMG = (b, n) => "assets/books/" + b.id + "/" + String(n).padStart(2, "0") + ".webp";
  const THUMB = (b) => "assets/books/" + b.id + "/t.webp";
  /* {이름} 자리: 이름 없으면 "우리 친구는", 있으면 "하늘이는"/"서아는" (2026-12-25 글 교정).
     예전엔 이름만("서아 엄마 아빠를 꼭 안았어요") 넣어 '서아의 엄마'로 들림 — "우리 친구 아빠랑…"과 같은 문제.
     소리: 이름 음성이 없는 이름은 [이름+는: 기기 목소리] + [문장: 자연 음성] (sayLine).
           미리 만든 이름 음성(NAME_VOICES 의 n: "OO이"/"OO")만 있는 이름은 '는'을 붙일 소리가 없어 글·소리 모두 예전대로("OO이 엄마랑…").
           NAME_VOICES 항목에 t: "OO이는"/"OO는" 음성 주소를 넣으면 그 이름도 글·소리 모두 "OO이는"이 됨 */
  const topicOf = (nk) => (/[가-힣]$/.test(nk) ? nk + "는" : nk); // nick 은 한글이면 늘 받침 없이 끝남(하늘이·서아) → "는"
  const who = () => {
    const nk = KP.kid && KP.kid.nick();
    if (!nk) return "우리 친구는";
    const tp = topicOf(nk);
    if (KP.kid.clip && KP.kid.clip(nk)) {
      // 미리 만든 이름 음성("OO이")이 있는 이름: '는' 붙인 음성(t)이 있을 때만 "OO이는"
      const v = KP.kid.voice();
      if (!v || !v.t || tp === nk || !KP.VOICE_CLIPS) return nk;
      if (!KP.VOICE_CLIPS[tp]) KP.VOICE_CLIPS[tp] = v.t;
    }
    return tp;
  };
  const U0 = (sel, el) => KP.u.$(sel, el);
  const fill = (s) => s.replace(/\{이름\}/g, who());
  /* 책 문장 말하기. 통째로 자연 음성이 되면 그대로, 아니면 [이름+는: 기기 목소리] → [나머지: 자연 음성].
     (voice.js 의 이름 떼어 말하기는 "하늘이"처럼 이름 뒤가 띄어쓰기일 때만 되어 "하늘이는"은 문장 전체가 기기 목소리가 됨)
     alive: 이름을 말하는 사이 장을 넘겼으면 나머지를 말하지 않음 */
  const sayLine = async (s, o, alive) => {
    const V = KP.voice,
      full = fill(s),
      m = /^\{이름\} (.+)$/.exec(s),
      nk = KP.kid && KP.kid.nick();
    const natOn = !KP.settings || KP.settings.get().natural !== false;
    if (!m || !nk || !natOn || !V._natUrls || V._natUrls(full) || !V._natUrls(m[1])) return V.say(full, o);
    await V.say(who(), o);
    if (alive && !alive()) return;
    return V.say(m[1], Object.assign({}, o, { queue: true }));
  };

  KP.game({
    id: "storybook",
    icon: "📚",
    name: "동화책",
    cat: "smart",
    bubble: false,
    setup(ctx) {
      const U = KP.u;
      KP.css("storybook", `
        .sb{flex:1;min-height:0;display:flex;flex-direction:column;position:relative;padding:4px 12px 10px}
        .sb-lib{flex:1;min-height:0;display:flex;flex-direction:column;gap:4px}
        .sb-tabs{flex:0 0 auto;display:flex;flex-wrap:wrap;justify-content:center;gap:clamp(6px,1.2vw,14px);padding:2px 0 6px}
        .sb-tab{flex:0 0 auto;width:clamp(76px,9.6vw,112px);height:clamp(66px,8vw,84px);border-radius:20px;background:#fff;box-shadow:0 5px 0 rgba(47,58,102,.14);padding:4px;
          display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-size:clamp(13px,1.5vw,17px);line-height:1;color:var(--ink2,#5b6475);white-space:nowrap}
        .sb-tab i{display:flex;flex:0 0 auto}
        .sb-tab .e{width:clamp(34px,4.4vw,48px);height:clamp(34px,4.4vw,48px)}
        .sb-tab.sel{background:var(--sun);color:#2f3a66;box-shadow:0 5px 0 #d9a000}
        .sb-tab:active{transform:translateY(3px)}
        .sb.low .sb-lib{flex-direction:row;gap:10px}
        .sb.low .sb-tabs{display:grid;grid-template-columns:repeat(2,72px);grid-auto-rows:66px;align-content:start;gap:8px;overflow-y:auto;padding:4px 2px 8px}
        .sb.low .sb-tab{width:72px;height:66px}
        .sb.low .sb-shelf{grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
        .sb-sec{grid-column:1/-1;display:flex;align-items:center;gap:8px;font-size:clamp(17px,2vw,23px);line-height:1;color:#6a5a3a;padding:2px 4px 0}
        .sb-sec .e{width:1.4em;height:1.4em}
        .sb-sec.line{border-top:4px dotted rgba(47,58,102,.16);padding-top:14px}
        .sb-shelf{flex:1;min-width:0;min-height:0;overflow-y:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(clamp(140px,26vw,250px),1fr));gap:clamp(12px,2vw,22px);
          grid-auto-rows:max-content;align-content:start;padding:8px 4px 16px}
        .sb-cv{position:relative;border-radius:18px;overflow:hidden;background:#fff;padding:0;border:4px solid #fff;
          box-shadow:0 7px 0 rgba(47,58,102,.16);animation:itemIn .4s backwards cubic-bezier(.2,1.4,.4,1);animation-delay:calc(var(--i)*60ms)}
        .sb-cv img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover}
        .sb-cv b{display:block;padding:6px 8px 8px;font-size:clamp(15px,2.1vw,21px);line-height:1.2;color:#fff;background:var(--c)}
        .sb-cv:active{transform:translateY(4px);box-shadow:0 3px 0 rgba(47,58,102,.16)}
        .sb-cv .sb-done{position:absolute;top:6px;right:6px;width:28%;max-width:52px}
        .sb-cv .sb-fav{position:absolute;top:6px;left:6px;width:28%;max-width:48px}
        .sb-cv .sb-fav .e{width:100%;height:auto;display:block}
        .sb-cv.last{border-color:var(--sun)}
        .sb-cv .sb-done .e{width:100%;height:auto;display:block}
        .sb-read{flex:1;min-height:0;display:none;flex-direction:column;justify-content:center;gap:8px}
        .sb.reading .sb-lib{display:none}
        .sb.reading .sb-read{display:flex}
        .sb.quiz .sb-read{display:none}
        .sb-q{flex:1;min-height:0;display:none;flex-direction:column;align-items:center;justify-content:center;gap:clamp(8px,1.6vh,16px)}
        .sb.quiz .sb-q{display:flex}
        .sb-qtop{flex:0 0 auto;display:flex;align-items:center;gap:14px;height:clamp(64px,9vw,88px)}
        .sb-qtop .sb-sbtn{width:clamp(64px,9vw,88px);height:clamp(64px,9vw,88px)}
        .sb-qst{display:flex;gap:6px}
        .sb-qst span{width:clamp(28px,4vw,42px);opacity:.25;filter:grayscale(1);transition:opacity .3s}
        .sb-qst span.on{opacity:1;filter:none}
        .sb-qst .e{width:100%;height:auto;display:block}
        .sb-qrow{flex:0 0 auto;display:grid;grid-template-columns:repeat(var(--qc,3),var(--qw,240px));gap:14px;justify-content:center}
        .sb-qc{width:var(--qw,240px);aspect-ratio:4/3;border-radius:20px;overflow:hidden;border:5px solid #fff;background:#fff;padding:0;box-shadow:0 7px 0 rgba(47,58,102,.16);
          animation:itemIn .4s backwards cubic-bezier(.2,1.4,.4,1);animation-delay:calc(var(--i)*90ms);transition:opacity .3s}
        .sb-qc img{width:100%;height:100%;object-fit:cover;display:block}
        .sb-qc.ok{border-color:#2fb466;animation:jump .6s}
        .sb-qc.help{border-color:var(--sun);animation:rl-beat 1.2s ease-in-out infinite}
        .sb-q.solved .sb-qc:not(.ok){opacity:.35}
        .sb-heart{position:absolute;right:10px;bottom:10px;z-index:3;width:clamp(64px,7vw,76px);height:clamp(64px,7vw,76px);border-radius:50%;background:rgba(255,255,255,.9);border:3px solid #fff;
          box-shadow:0 4px 0 rgba(47,58,102,.2);padding:0;display:flex;align-items:center;justify-content:center}
        .sb-heart .e{width:62%;height:62%}
        .sb-heart:not(.on) .e{filter:grayscale(1);opacity:.4}
        .sb.wide .sb-read{flex-direction:row;align-items:center;justify-content:center}
        .sb-pic{flex:0 0 auto;min-height:0;min-width:0;position:relative;display:flex;align-items:center;justify-content:center;touch-action:pan-y}
        .sb-frame{position:relative;width:var(--fw,320px);height:var(--fh,240px);flex:0 0 auto;border-radius:22px;overflow:hidden;background:#fff;
          box-shadow:0 6px 0 rgba(47,58,102,.14);border:4px solid #fff}
        .sb-frame img{width:100%;height:100%;object-fit:cover;display:block;user-select:none;-webkit-user-drag:none}
        .sb-frame.in-r{animation:sb-inr .38s cubic-bezier(.2,.9,.3,1)}
        .sb-frame.in-l{animation:sb-inl .38s cubic-bezier(.2,.9,.3,1)}
        @keyframes sb-inr{from{transform:translateX(18%) rotate(2deg);opacity:0}}
        @keyframes sb-inl{from{transform:translateX(-18%) rotate(-2deg);opacity:0}}
        .sb-title{position:absolute;left:4%;right:4%;top:5%;text-align:center;font-size:clamp(24px,4.4vw,54px);line-height:1.15;color:#fff;
          -webkit-text-stroke:clamp(4px,.7vw,8px) var(--c);paint-order:stroke;text-shadow:0 5px 0 rgba(0,0,0,.18);pointer-events:none}
        .sb-text{flex:0 0 auto;background:#fff;border-radius:20px;padding:clamp(8px,1.4vw,14px) clamp(12px,2vw,22px);box-shadow:0 5px 0 rgba(47,58,102,.1);
          font-size:clamp(19px,2.7vw,30px);line-height:1.45;color:#5b6475;min-height:2.9em}
        .sb.wide .sb-text{flex:0 0 34%;font-size:clamp(16px,2.2vw,24px)}
        .sb-text span{display:block;width:fit-content;transition:color .2s}
        .sb-text span.on{color:#2f3a66;background:linear-gradient(transparent 62%,#ffe58a 62%)}
        .sb-nav{position:absolute;top:50%;width:clamp(56px,8vw,84px);height:clamp(56px,8vw,84px);margin-top:calc(clamp(56px,8vw,84px)/-2);border-radius:50%;
          background:rgba(255,255,255,.92);border:3px solid #fff;box-shadow:0 5px 0 rgba(47,58,102,.18);display:flex;align-items:center;justify-content:center;padding:0;z-index:2}
        .sb-nav .e{width:64%;height:64%}
        .sb-nav.prev{left:2px}
        .sb-nav.prev .e{transform:scaleX(-1)}
        .sb-nav.next{right:2px}
        .sb-nav[hidden]{display:none}
        .sb-nav.go{animation:rl-beat 1.2s ease-in-out infinite}
        .sb-nav.wait{opacity:.35}
        .sb-nav.no{animation:sb-no .35s}
        @keyframes sb-no{25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
        @keyframes rl-beat{50%{transform:scale(1.1)}}
        .sb-nav:active{transform:translateY(3px)}
        /* 세로로 긴 화면(폰 세로): 그림 아래가 많이 비므로 넘김 단추를 그림 위(56px)에서 글 아래 빈자리로 내려 크게(76px) — 그림도 안 가림 */
        .sb.tall .sb-read{position:relative;padding-bottom:92px}
        .sb.tall .sb-pic{position:static}
        .sb.tall .sb-nav{top:auto;bottom:8px;margin-top:0;width:76px;height:76px}
        .sb.tall .sb-nav.prev{left:14%}
        .sb.tall .sb-nav.next{right:14%}
        .sb-top{position:absolute;left:14px;top:8px;z-index:5;display:flex;gap:8px}
        .sb-sbtn{width:64px;height:64px;border-radius:30%;background:linear-gradient(#fff,#f3ece2);border:2.5px solid #fff;
          box-shadow:0 4px 0 #c9b49a;padding:0;display:flex;align-items:center;justify-content:center}
        .sb-sbtn .e{width:72%;height:72%}
        .sb-dots{display:flex;gap:5px;justify-content:center;flex-wrap:wrap}
        .sb-dots i{width:9px;height:9px;border-radius:50%;background:#d9dde8}
        .sb-dots i.on{background:var(--c);transform:scale(1.3)}
        .sb-end{position:absolute;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;gap:16px;z-index:4;
          background:rgba(255,250,235,.86);border-radius:22px}
        .sb-end.show{display:flex;animation:popIn .4s}
        .sb-end .sb-big{font-size:clamp(54px,10vw,110px);color:#fff;-webkit-text-stroke:10px var(--c);paint-order:stroke;text-shadow:0 6px 0 rgba(0,0,0,.15)}
        .sb-end .row{display:flex;flex-wrap:wrap;justify-content:center;gap:clamp(8px,1.4vw,18px)}
        .sb-end .sb-sbtn{width:clamp(66px,9.6vw,110px);height:clamp(66px,9.6vw,110px)}
        .sb-end .sb-sbtn.go{animation:rl-beat 1.2s ease-in-out infinite}
        .sb.low .sb-end{gap:8px}
        /* 점토 방(2026-12-25): 책 그림·글·읽기 규칙은 그대로. 방 배경, 나무 책장, 도톰한 표지·액자·글 판, 옆에서 같이 듣는 곰만 */
        .stage.sbOn{background:linear-gradient(rgba(255,246,238,.3),rgba(255,246,238,.3)),#e7cdb5 url(assets/spatial/bedroom.webp) 50% 50%/cover no-repeat;overflow:hidden}
        .sbOn .sb{z-index:1}
        .sbOn .sb-shelf{border-radius:24px;padding:14px 14px 18px;background:linear-gradient(rgba(255,240,214,.5),rgba(255,240,214,.5)),#e3b680 url(assets/play-clay/table/wood-count.webp) 50% 50%/cover;
          box-shadow:inset 0 0 0 5px #d9a468,inset 5px 10px 10px rgba(110,70,30,.3),0 6px 0 #b9824a}
        .sbOn .sb-cv{border-color:#fff8ea;background:#fff8ea;box-shadow:0 7px 0 #b9824a,7px 15px 10px rgba(60,35,15,.32)}
        .sbOn .sb-cv:active{box-shadow:0 3px 0 #b9824a,3px 6px 6px rgba(60,35,15,.3)}
        .sbOn .sb-cv.last{border-color:var(--sun)}
        .sbOn .sb-sec{color:#5b3a1c}
        .sbOn .sb-sec.line{border-top-color:rgba(120,75,30,.3)}
        .sbOn .sb-tab{background:#fffaf0;color:#5b4a3a;box-shadow:inset 2px 3px 2px rgba(255,255,255,.95),inset -2px -4px 4px rgba(150,110,70,.2),0 5px 0 #d9c7a6,4px 9px 8px rgba(60,35,15,.25)}
        .sbOn .sb-tab.sel{background:var(--sun);color:#2f3a66;box-shadow:inset 2px 3px 2px rgba(255,255,255,.6),0 5px 0 #d9a000,4px 9px 8px rgba(60,35,15,.25)}
        .sbOn .sb-frame{border-color:#fff8ea;background:#fff8ea;box-shadow:0 0 0 3px #e6cfa6,0 8px 0 #d2b78a,9px 20px 16px rgba(60,35,15,.34)}
        .sbOn .sb-text{background:#fff7e3;box-shadow:inset 2px 3px 2px rgba(255,255,255,.9),inset -2px -4px 4px rgba(150,110,70,.16),0 5px 0 #d9c7a6,5px 11px 10px rgba(60,35,15,.25)}
        .sbOn .sb-dots i{background:#fff8ea;box-shadow:0 1px 0 rgba(90,50,20,.35)}
        .sbOn .sb-dots i.on{background:var(--c)}
        .sbOn .sb-qc{border-color:#fff8ea;background:#fff8ea;box-shadow:0 7px 0 #d2b78a,7px 15px 12px rgba(60,35,15,.32)}
        .sbOn .sb-qc.ok{border-color:#2fb466}
        .sbOn .sb-qc.help{border-color:var(--sun)}
        .sb-pal{position:absolute;z-index:0;left:2px;bottom:var(--pb,4px);width:var(--pw,0);height:var(--pw,0);pointer-events:none;display:none}
        .sb.reading.pal:not(.quiz) .sb-pal{display:block}
        .sb-pal::before{content:"";position:absolute;left:22%;right:16%;bottom:3.5%;height:11%;background:radial-gradient(closest-side,rgba(60,30,15,.42),rgba(60,30,15,0))}
        .sb-pal div{position:absolute;inset:0;transform-origin:50% 92%;animation:sb-br 4s ease-in-out infinite}
        .sb-pal img{position:absolute;inset:0;width:100%;height:100%}
        .sb-pal img+img,.sb-pal.yay img{visibility:hidden}
        .sb-pal.yay img+img{visibility:visible}
        .sb-pal.yay{z-index:5} /* '끝!' 판(반투명, z 4)이 곰까지 덮어 만세가 뿌옇게 가려졌음 → 만세 때만 판 위로 (단추는 가운데라 안 겹침) */
        .sb-pal.yay div{animation:sb-yay .5s ease-in-out 3}
        @keyframes sb-br{50%{transform:scale(1.008,1.02)}}
        @keyframes sb-yay{50%{transform:translateY(-9%) scale(.97,1.05)}}
        @media (prefers-reduced-motion:reduce){.sb-pal div{animation:none}}
      `);
      const root = U.el("div", "sb");
      const lib = U.el("div", "sb-lib");
      const tabs = U.el("div", "sb-tabs");
      const shelf = U.el("div", "sb-shelf");
      lib.append(tabs, shelf);
      const read = U.el("div", "sb-read");
      const pic = U.el("div", "sb-pic");
      const frame = U.el("div", "sb-frame", '<img alt="" draggable="false"><div class="sb-title"></div>');
      const prev = U.el("button", "sb-nav prev", KP.ui("next", "▶️"));
      const next = U.el("button", "sb-nav next", KP.ui("next", "▶️"));
      const heart = U.el("button", "sb-heart", KP.E("❤️"));
      frame.appendChild(heart);
      pic.append(frame, prev, next);
      const side = U.el("div", "sb-side");
      side.style.cssText = "display:flex;flex-direction:column;gap:6px;min-height:0";
      const text = U.el("div", "sb-text");
      const dots = U.el("div", "sb-dots");
      side.append(text, dots);
      read.append(pic, side);
      const top = U.el("div", "sb-top");
      const toShelf = U.el("button", "sb-sbtn", KP.E("📚"));
      top.append(toShelf);
      const end = U.el("div", "sb-end", '<div class="sb-big">끝!</div><div class="row"></div>');
      const again = U.el("button", "sb-sbtn", KP.ui("redo", "🔁"));
      const back = U.el("button", "sb-sbtn", KP.E("📚"));
      const quiz = U.el("button", "sb-sbtn", KP.ui("quiz", "❓"));
      const puz = U.el("button", "sb-sbtn", KP.ui("puzzle", "🧩"));
      U.$(".row", end).append(quiz, puz, again, back);
      pic.appendChild(end);
      // 듣고 그림 찾기
      const q = U.el("div", "sb-q", '<div class="sb-qtop"><div class="sb-qst"></div></div><div class="sb-qrow"></div>');
      const ear = U.el("button", "sb-sbtn", KP.ui("listen", "👂"));
      U.$(".sb-qtop", q).prepend(ear);
      // 책 읽을 때 옆에 앉아 같이 듣는 곰(숨쉬기만 — 글·그림 옆 빈자리가 넉넉할 때만 보임, 누를 수 없음). 다 읽으면 만세
      const pal = U.el("div", "sb-pal", '<div><img alt="" draggable="false" src="assets/clay/pose/bear-stand.webp"><img alt="" draggable="false" src="assets/clay/pose/bear-happy.webp"></div>');
      root.append(pal, lib, read, q, top);
      ctx.body.append(root);
      ctx.stage.classList.add("sbOn");
      ctx.sbPal = pal;
      Object.assign(ctx, { sbRoot: root, sbShelf: shelf, sbFrame: frame, sbImg: U.$("img", frame), sbTitle: U.$(".sb-title", frame),
        sbPrev: prev, sbNext: next, sbText: text, sbDots: dots, sbTop: top, sbEnd: end,
        sbTabs: tabs, sbHeart: heart, sbQuizBtn: quiz, sbPuz: puz, sbQ: q, sbQRow: U.$(".sb-qrow", q), sbQSt: U.$(".sb-qst", q), sbEar: ear, sbTab: "all" });

      ctx.sbSize = () => {
        const W = root.clientWidth, H = root.clientHeight;
        root.classList.toggle("wide", W > H * 1.75);
        root.classList.toggle("low", W > H && H < 430); // 폰 가로: 책장 칸 단추를 왼쪽으로
        if (root.classList.contains("quiz")) {
          const c = W > H ? 3 : 1;
          const th = U.$(".sb-qtop", q).offsetHeight + 24;
          root.style.setProperty("--qc", c);
          root.style.setProperty("--qw", Math.floor(Math.min((W - 28 - 14 * (c - 1)) / c, ((H - th - (c === 1 ? 42 : 14)) / (c === 1 ? 3 : 1)) * (4 / 3))) + "px");
          return;
        }
        // 그림 틀은 4:3 을 지키며 남은 칸에 꽉 (CSS 만으로는 폰 세로에서 세로로 길어져 그림이 잘렸음)
        // 남는 칸 = 읽기 칸 − 글 칸 (폰 세로에서 그림과 글이 위아래로 멀리 떨어지지 않게 가운데로 모음)
        const wide = root.classList.contains("wide");
        const pw = wide ? read.clientWidth * 0.66 - 8 : read.clientWidth;
        const ph = wide ? read.clientHeight : read.clientHeight - side.offsetHeight - 8;
        if (pw <= 0 || ph <= 0) return;
        const fw = Math.min(pw, (ph * 4) / 3);
        const free = wide ? 0 : (read.clientWidth - fw) / 2 - 8; // 그림 왼쪽 빈자리
        root.classList.toggle("tall", !wide && ph - (fw * 3) / 4 >= 110); // 그림 아래 빈자리가 넉넉하면 넘김 단추를 아래로
        root.classList.toggle("pal", free >= 130);
        root.style.setProperty("--pw", Math.floor(Math.min(free, 250)) + "px");
        root.style.setProperty("--pb", side.offsetHeight + 14 + "px"); // 글 판 위에 서 있게(글을 가리지 않음)
        root.style.setProperty("--fw", Math.floor(fw) + "px");
        root.style.setProperty("--fh", Math.floor((fw * 3) / 4) + "px");
      };
      addEventListener("resize", () => ctx._active && ctx.sbSize());

      ctx.tap(prev, () => this.go(ctx, ctx.sbPage - 1));
      // 다음 장은 이 장을 다 읽어 준 뒤에만 (아이가 다음 버튼을 마구 눌러 책을 건너뛰지 않게). 한 번 다 읽은 장은 자유롭게
      ctx.tap(next, () => {
        if (!this.canNext(ctx)) return KP.u.replay(next, "no");
        this.go(ctx, ctx.sbPage + 1);
      });
      ctx.tap(toShelf, () => this.shelf(ctx));
      ctx.tap(back, () => this.shelf(ctx));
      ctx.tap(again, () => this.open(ctx, ctx.sbBook));
      ctx.tap(quiz, () => this.quiz(ctx));
      ctx.tap(puz, () => {
        KP.pendingPuzzle = "book:" + ctx.sbBook.id;
        KP.open("jigsaw");
      });
      ctx.tap(ear, () => this.quizRead(ctx));
      // ❤️: 읽는 중에는 말을 하지 않음(읽어 주던 문장이 잘리면 안 됨) — 소리와 반짝임만
      ctx.tap(heart, (e) => {
        const b = ctx.sbBook;
        if (!b) return;
        const fav = KP.store.get("storybook:fav", {}) || {};
        if (fav[b.id]) delete fav[b.id];
        else fav[b.id] = 1;
        KP.store.set("storybook:fav", fav);
        heart.classList.toggle("on", !!fav[b.id]);
        U.replay(heart, "pop");
        KP.audio.sfx(fav[b.id] ? "sparkle" : "tap2");
        if (fav[b.id]) {
          const r = heart.getBoundingClientRect();
          KP.confetti(24, r.left + r.width / 2, r.top);
        }
      });
      ["pointerdown", "pointerup"].forEach((t) => heart.addEventListener(t, (e) => e.stopPropagation())); // 그림 누르기(다시 읽기)로 안 넘어가게
      // 그림: 옆으로 밀면 넘기기, 콕 누르면 다시 읽기
      let sx = null, sy = 0, pid = null; // 첫 손가락만 (두 손가락이 섞이면 엉뚱하게 넘어감)
      frame.addEventListener("pointerdown", (e) => {
        if (sx !== null) return;
        pid = e.pointerId;
        sx = e.clientX;
        sy = e.clientY;
        KP.audio.unlock();
      });
      frame.addEventListener("pointerup", (e) => {
        if (sx === null || e.pointerId !== pid || !ctx._active || !ctx.sbBook) return;
        const dx = e.clientX - sx, dy = e.clientY - sy;
        sx = null;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
          if (dx < 0 && !this.canNext(ctx)) return;
          this.go(ctx, ctx.sbPage + (dx < 0 ? 1 : -1));
        }
        else if (Math.abs(dx) < 12 && Math.abs(dy) < 12) {
          U.replay(ctx.sbFrame, "pop");
          this.readPage(ctx);
        }
      });
      frame.addEventListener("pointercancel", (e) => e.pointerId === pid && (sx = null));
    },

    start(ctx) {
      requestAnimationFrame(() => ctx._active && ctx.sbSize());
      this.shelf(ctx, true);
    },

    stop(ctx) {
      ctx.sbTok = (ctx.sbTok || 0) + 1;
    },

    shelf(ctx, first) {
      ctx.sbTok = (ctx.sbTok || 0) + 1;
      const last = first ? null : ctx.sbBook; // 방금 덮은 책 자리로 돌아오기
      if (first) ctx.sbTab = "all";
      ctx.sbBook = null;
      ctx.sbRoot.classList.remove("reading", "quiz");
      ctx.sbTop.style.display = "none";
      ctx.sbEnd.classList.remove("show");
      ctx.sbPal.classList.remove("yay");
      this.drawTabs(ctx);
      this.drawShelf(ctx, last);
      if (!first) KP.audio.sfx("back");
      KP.voice.say("어떤 책을 읽을까?");
      ctx.hint(() => U0(".sb-cv", ctx.sbShelf), "어떤 책을 읽을까?");
    },

    /* 위쪽 그림 단추: 📚 모두 · ❤️ 좋아하는 책(있을 때만) · 주제 5칸 */
    drawTabs(ctx) {
      const U = KP.u;
      const fav = KP.store.get("storybook:fav", {}) || {};
      const list = [{ id: "all", em: "📚", name: "모두!" }];
      if (BOOKS.some((b) => fav[b.id])) list.push({ id: "fav", em: "❤️", name: "좋아하는 책!" });
      list.push(...SHELVES);
      if (!list.some((t) => t.id === ctx.sbTab)) ctx.sbTab = "all"; // ❤️ 를 다 뺐으면 모두로
      ctx.sbTabs.innerHTML = "";
      list.forEach((t) => {
        const el = U.el("button", "sb-tab" + (t.id === ctx.sbTab ? " sel" : ""), "<i>" + KP.E(t.em) + "</i><span>" + t.name.replace(/ ?척척!| ?이야기!| ?책!|!/g, "") + "</span>");
        el.dataset.t = t.id;
        ctx.tap(el, () => {
          ctx.sbTab = t.id;
          KP.audio.sfx("select");
          U.$$(".sb-tab", ctx.sbTabs).forEach((x) => x.classList.toggle("sel", x === el));
          U.replay(el, "pop");
          this.drawShelf(ctx);
          KP.voice.say(t.name);
        });
        ctx.sbTabs.appendChild(el);
      });
    },

    drawShelf(ctx, last) {
      const U = KP.u,
        box = ctx.sbShelf;
      const done = KP.store.get("storybook:done", {}),
        fav = KP.store.get("storybook:fav", {}) || {};
      const byId = (id) => BOOKS.find((b) => b.id === id);
      box.innerHTML = "";
      let k = 0;
      const add = (b) => {
        const c = U.el("button", "sb-cv", '<img alt="" loading="lazy" decoding="async" draggable="false"><b>' + b.title + "</b>" +
          (done[b.id] ? '<span class="sb-done">' + KP.E("⭐") + "</span>" : "") + (fav[b.id] ? '<span class="sb-fav">' + KP.E("❤️") + "</span>" : ""));
        const im = c.firstChild;
        im.addEventListener("error", () => im.dataset.big || ((im.dataset.big = 1), (im.src = IMG(b, 0)))); // 작은 표지가 없는 새 책은 큰 표지로
        im.src = THUMB(b);
        c.style.setProperty("--i", Math.min(k++, 8)); // 뒤쪽 책이 한참 뒤에 나타나지 않게
        c.style.setProperty("--c", b.col);
        c.dataset.b = b.id;
        ctx.tap(c, () => {
          KP.audio.sfx("open");
          this.open(ctx, b);
        });
        box.appendChild(c);
        return c;
      };
      let list = BOOKS;
      if (ctx.sbTab === "all") {
        // 요즘 읽은 책: 한 줄에 들어가는 만큼만 (최대 4권)
        const cols = Math.max(2, getComputedStyle(box).gridTemplateColumns.split(" ").length);
        const rec = (KP.store.get("storybook:recent", []) || []).map(byId).filter(Boolean).slice(0, Math.min(4, cols));
        if (rec.length) {
          box.appendChild(U.el("div", "sb-sec", KP.E("⏰") + " 요즘 읽은 책"));
          rec.forEach(add);
          box.appendChild(U.el("div", "sb-sec line", KP.E("📚") + " 모두"));
        }
      } else if (ctx.sbTab === "fav") list = BOOKS.filter((b) => fav[b.id]);
      else list = SHELVES.find((t) => t.id === ctx.sbTab).ids.map(byId).filter(Boolean);
      const cards = list.map(add);
      box.scrollTop = 0;
      const back = last && cards[list.indexOf(last)];
      if (back) {
        back.classList.add("last");
        box.scrollTop = back.offsetTop - box.offsetTop - (box.clientHeight - back.offsetHeight) / 2;
      }
    },

    open(ctx, b) {
      ctx.sbBook = b;
      ctx.sbRoot.classList.remove("quiz");
      ctx.sbRoot.classList.add("reading");
      ctx.sbHeart.classList.toggle("on", !!(KP.store.get("storybook:fav", {}) || {})[b.id]);
      // 글 칸은 이 책에서 가장 긴 장(줄 수)에 맞춰 미리 확보 — 3줄 장에서 셋째 줄이 잘리지 않게, 장마다 그림 크기가 출렁이지 않게
      ctx.sbText.style.minHeight = (Math.max(2, ...b.pages.map((p) => p.length)) * 1.45).toFixed(2) + "em";
      requestAnimationFrame(() => ctx._active && ctx.sbSize());
      ctx.sbRoot.style.setProperty("--c", b.col);
      ctx.sbTop.style.display = "";
      ctx.sbEnd.classList.remove("show");
      ctx.sbPal.classList.remove("yay");
      ctx.hint(null);
      ctx.sbDots.innerHTML = "<i></i>".repeat(b.pages.length + 1);
      ctx.sbHeard = {}; // 이번에 끝까지 읽어 준 장
      this.show(ctx, 0, 1);
    },

    canNext(ctx) {
      return !!(ctx.sbBook && ctx.sbHeard && ctx.sbHeard[ctx.sbPage]);
    },

    go(ctx, n) {
      const b = ctx.sbBook;
      if (!b || !ctx._active) return;
      if (n < 0) return;
      if (n > b.pages.length) return this.end(ctx);
      KP.audio.sfx("slide");
      this.show(ctx, n, n > ctx.sbPage ? 1 : -1);
    },

    show(ctx, n, dir) {
      const U = KP.u,
        b = ctx.sbBook;
      ctx.sbPage = n;
      ctx.sbEnd.classList.remove("show");
      ctx.sbPal.classList.remove("yay");
      ctx.sbImg.src = IMG(b, n);
      if (n < b.pages.length) new Image().src = IMG(b, n + 1); // 다음 장 미리
      U.replay(ctx.sbFrame, dir > 0 ? "in-r" : "in-l");
      ctx.sbTitle.textContent = n === 0 ? b.title : "";
      requestAnimationFrame(() => ctx._active && ctx.sbBook === b && ctx.sbSize()); // 긴 문장이 폰에서 여러 줄로 접혀도 글이 잘리지 않게
      if (n === 1) {
        // 첫 장까지 넘긴 책만 '요즘 읽은 책'에 (잘못 눌러 바로 나간 책은 빼기)
        const rec = (KP.store.get("storybook:recent", []) || []).filter((x) => x !== b.id);
        KP.store.set("storybook:recent", [b.id, ...rec].slice(0, 8));
      }
      const lines = n === 0 ? [b.title] : b.pages[n - 1];
      ctx.sbText.innerHTML = "";
      ctx.sbLines = lines.map((s) => {
        const sp = U.el("span", "", fill(s) + " ");
        ctx.sbText.appendChild(sp);
        return sp;
      });
      [...ctx.sbDots.children].forEach((d, i) => d.classList.toggle("on", i === n));
      ctx.sbPrev.hidden = n === 0;
      ctx.sbNext.classList.remove("go");
      ctx.sbNext.classList.toggle("wait", !this.canNext(ctx));
      this.readPage(ctx);
    },

    /* 한 장 읽기: 문장마다 표시하며 차례로. 다른 장으로 가거나 나가면 멈춤(sbTok) */
    async readPage(ctx) {
      const b = ctx.sbBook;
      if (!b) return;
      const tok = (ctx.sbTok = (ctx.sbTok || 0) + 1);
      const n = ctx.sbPage;
      const lines = n === 0 ? [b.title] : b.pages[n - 1];
      ctx.sbNext.classList.remove("go");
      await ctx.wait(n === 0 ? 300 : 450);
      for (let i = 0; i < lines.length; i++) {
        if (tok !== ctx.sbTok || !ctx._active) return;
        ctx.sbLines.forEach((s, k) => s.classList.toggle("on", k === i));
        await Promise.all([sayLine(lines[i], {}, () => tok === ctx.sbTok && ctx._active), ctx.wait(700)]);
        if (tok !== ctx.sbTok || !ctx._active) return;
        await ctx.wait(350);
      }
      if (tok !== ctx.sbTok || !ctx._active) return;
      ctx.sbLines.forEach((s) => s.classList.remove("on"));
      ctx.sbHeard[n] = true;
      ctx.sbNext.classList.remove("wait");
      ctx.sbNext.classList.add("go");
      // 가만있으면 다음 장으로 (그림 볼 시간 4초)
      await ctx.wait(4000);
      if (tok !== ctx.sbTok || !ctx._active || Date.now() - ctx._idleAt < 3500) return;
      this.go(ctx, n + 1);
    },

    async end(ctx) {
      const b = ctx.sbBook;
      const tok = (ctx.sbTok = (ctx.sbTok || 0) + 1);
      const done = KP.store.get("storybook:done", {});
      done[b.id] = (done[b.id] || 0) + 1;
      KP.store.set("storybook:done", done);
      const hasQ = !!QUIZ[b.id];
      ctx.sbQuizBtn.style.display = hasQ ? "" : "none";
      ctx.sbQuizBtn.classList.remove("go");
      ctx.sbPuz.style.display = KP.gate.locked("bigkid") ? "none" : ""; // 퍼즐이 있는 탭이 잠겨 있으면 안 보이게
      // 시간이 끝나 '마지막 판'을 기다리는 중이면 책 한 권 끝 = 바로 마무리 (다시 읽기로 미루지 못하게)
      if (KP.lastRoundWaiting && KP.lastRoundWaiting()) {
        ctx.sbEnd.classList.add("show");
        ctx.sbPal.classList.add("yay");
        KP.voice.say("끝! 재미있었지?");
        return KP.lastRoundNow();
      }
      ctx.sbEnd.classList.add("show");
      ctx.sbPal.classList.add("yay");
      ctx.sbNext.classList.remove("go");
      KP.audio.sfx("levelup");
      const r = ctx.sbFrame.getBoundingClientRect();
      KP.confetti(80, r.left + r.width / 2, r.top + r.height * 0.4);
      await Promise.all([KP.voice.say("끝! 재미있었지?"), ctx.wait(1500)]);
      if (tok !== ctx.sbTok || !ctx._active) return;
      if (KP.lastRoundWaiting && KP.lastRoundWaiting()) return KP.lastRoundNow();
      KP.voice.say(hasQ ? "퀴즈도 해 볼까요?" : "또 읽어 볼까?", { queue: true });
      if (hasQ) {
        ctx.sbQuizBtn.classList.add("go");
        ctx.hint(() => ctx.sbQuizBtn, "퀴즈도 해 볼까요?");
      }
    },

    /* ---------- 듣고 그림 찾기: 책 문장을 들려주면 맞는 그림을 콕 (3문제) ---------- */
    quiz(ctx) {
      const U = KP.u,
        b = ctx.sbBook,
        set = b && QUIZ[b.id];
      if (!set) return;
      ctx.sbTok = (ctx.sbTok || 0) + 1;
      ctx.sbEnd.classList.remove("show");
      ctx.sbPal.classList.remove("yay");
      ctx.sbRoot.classList.add("quiz");
      KP.audio.sfx("open");
      const asks = U.sample(set, 3).sort((x, y) => x[0] - y[0]); // 이야기 차례대로
      ctx.sbQz = { asks, k: 0 };
      ctx.sbQSt.innerHTML = asks.map(() => "<span>" + KP.E("⭐") + "</span>").join("");
      this.quizAsk(ctx);
    },

    quizAsk(ctx) {
      const U = KP.u,
        b = ctx.sbBook,
        z = ctx.sbQz,
        ans = z.asks[z.k];
      const picks = U.shuffle([ans, ...U.sample(QUIZ[b.id].filter((x) => x !== ans), 2)]);
      z.wrong = 0;
      z.solved = false;
      ctx.sbQ.classList.remove("solved");
      ctx.sbQRow.innerHTML = "";
      picks.forEach((x, i) => {
        const c = U.el("button", "sb-qc", '<img alt="" draggable="false" src="' + IMG(b, x[0]) + '">');
        c.style.setProperty("--i", i);
        if (x === ans) c.dataset.right = "1";
        ctx.tap(c, () => this.quizPick(ctx, c, x === ans));
        ctx.sbQRow.appendChild(c);
      });
      ctx.sbSize();
      this.quizRead(ctx, z.k === 0);
      ctx.hint(() => ctx.sbEar, "다시 들어 봐요!");
    },

    /* 문제 문장 읽기 (다시 듣기 단추도 이것). 다른 말·다음 문제로 바뀌면 멈춤(sbTok) */
    async quizRead(ctx, first, queue) {
      const z = ctx.sbQz;
      if (!z || z.solved) return;
      const tok = (ctx.sbTok = (ctx.sbTok || 0) + 1);
      const ok = () => tok === ctx.sbTok && ctx._active && !z.solved;
      const [p, l] = z.asks[z.k];
      if (first) await KP.voice.say("잘 들어 보세요!");
      if (!ok()) return;
      KP.u.replay(ctx.sbEar, "pop");
      await sayLine(ctx.sbBook.pages[p - 1][l], { queue: !!queue }, ok);
      if (!ok()) return;
      await ctx.wait(250);
      if (ok()) KP.voice.say("어떤 그림일까?");
    },

    async quizPick(ctx, c, right) {
      const U = KP.u,
        z = ctx.sbQz;
      if (z.solved) return;
      if (!right) {
        z.wrong++;
        ctx.sbTok++; // 읽던 문장 멈춤
        ctx.miss(c, "다른 그림을 찾아볼까?", { soft: true });
        // 두 번 틀리면 맞는 그림이 두근두근
        if (z.wrong >= 2) U.$$(".sb-qc", ctx.sbQRow).forEach((x) => x.dataset.right && x.classList.add("help"));
        this.quizRead(ctx, false, true); // 앞말이 끝나면 문장을 다시
        return;
      }
      z.solved = true;
      const tok = ++ctx.sbTok;
      ctx.hint(null);
      c.classList.remove("help");
      c.classList.add("ok");
      ctx.sbQ.classList.add("solved");
      ctx.sbQSt.children[z.k].classList.add("on");
      U.replay(ctx.sbQSt.children[z.k], "pop");
      KP.audio.sfx("good");
      await Promise.all([KP.voice.say(z.k % 2 ? "맞았어요!" : "딩동댕!"), ctx.wait(1300)]);
      if (tok !== ctx.sbTok || !ctx._active) return;
      if (++z.k < z.asks.length) return this.quizAsk(ctx);
      const ok = await ctx.win({ noLevel: true, big: true, msg: "{부름} 이야기 박사!" });
      if (ok && tok === ctx.sbTok) this.shelf(ctx);
    },
  });
})();
