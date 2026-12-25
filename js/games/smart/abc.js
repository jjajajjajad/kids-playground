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
