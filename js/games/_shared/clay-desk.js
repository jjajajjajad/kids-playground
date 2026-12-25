"use strict";
/* =====================================================================
   점토 공부 책상 (공용) — 글자·숫자·쓰기 놀이가 함께 쓰는 '책상 위' 바깥 꾸밈 (2026-12-25)
   const D = KP.clayDesk(ctx, { who: "bear", strip: true(판 하나가 꽉 차는 놀이 — 옆 띠를 비워 친구 자리로), pal: 붙일 곳(없으면 놀이판 전체) })
   - 놀이판(ctx.stage)에 책상 배경(assets/clay/bg/desk-wide·desk-tall.webp)을 깔고 .dkOn 을 붙임.
     글자·공책 칸·숫자판 같은 내용물은 건드리지 않음 — 바깥(배경, 판·카드의 두께와 그림자, 단추)만.
   - 오른쪽 아래 구석에 지켜보는 점토 친구 하나(숨쉬기, 콕 누르면 폴짝). 내용물보다 늘 뒤(가려지면 가려진 채) — 쓰는 자리를 덮지 않음.
     ctx.win 때 만세·폴짝, ctx.miss 때 갸웃 (놀이가 따로 부를 필요 없음). 좁은 화면(폰 가로)에서는 숨김.
   - D.show(false) 친구 숨기기(카드가 빽빽한 화면), D.cheer() / D.clap() / D.no() 직접 부르기
   - 함께 주는 CSS 클래스: .dkPlate(글자를 올릴 크림색 판), .dkCard(두께·그림자 있는 점토 카드)
   - 배경만 쓰려면: .내stage{background:#d9a066 url(assets/clay/bg/desk-wide.webp) 50% 0/cover} + 세로 @media 에 desk-tall
===================================================================== */
(function () {
  const U = KP.u;
  const BG = "assets/clay/bg/desk-";
  KP.css("clayDesk", `
    .screen .stage.dkOn.dkOn{background:#d9a066 url(${BG}wide.webp) 50% 0/cover no-repeat}
    @media (max-aspect-ratio:1/1){.screen .stage.dkOn.dkOn{background-image:url(${BG}tall.webp)}}
    .dkOn>*{position:relative;z-index:1}
    .dkOn>.dkPal,.dkPalIn{position:absolute;inset:0;z-index:0;pointer-events:none;overflow:hidden;--cw:clamp(84px,min(13vw,19vh),150px)}
    .dkPal .cwd{right:6px;left:auto;bottom:-1%;margin:0}
    .dkPal.off{display:none}
    @media (max-height:500px){.dkPal{display:none}}
    @media (max-aspect-ratio:1/1){.dkOn>.dkPal,.dkPalIn{--cw:clamp(72px,24vw,130px)}}
    /* 판 하나가 놀이판을 꽉 채우는 놀이(선 따라 그리기·점 잇기): 종이를 책상에 올려놓고, 옆(세로 화면은 아래) 띠에 친구가 앉음 */
    .stage.dkStrip{--dks:clamp(92px,13vw,168px)}
    .stage.dkStrip>.board{margin:10px var(--dks) 14px 12px;border-radius:16px;box-shadow:0 0 0 3px #f3e3c5,0 6px 0 #e2cfae,7px 15px 16px rgba(60,35,15,.32)}
    .dkStrip>.dkPal{display:block;--cw:calc(var(--dks) - 8px)}
    .dkStrip>.dkPal .cwd{right:4px;bottom:3%}
    @media (max-aspect-ratio:1/1){
      .stage.dkStrip{--dks:clamp(76px,11vh,120px)}
      .stage.dkStrip>.board{margin:8px 8px var(--dks) 8px}
      .dkStrip>.dkPal .cwd{right:5%;bottom:0}
    }
    /* 글자를 올릴 크림색 판 */
    .dkPlate{background:#fff7e3;border-radius:16px;padding:2px 12px;box-shadow:0 3px 0 #e2c9a0,3px 7px 9px rgba(60,35,15,.22)}
    /* 두께와 그림자가 있는 점토 카드(흰 바탕은 그대로 — 글자 대비 유지) */
    .dkCard{box-shadow:0 6px 0 #e2cfae,5px 12px 14px rgba(60,35,15,.3)}
    /* 공용 단추·보기: 책상 위에 놓인 두께 */
    .dkOn .btn{box-shadow:0 5px 0 #dcc7a2,4px 9px 10px rgba(60,35,15,.26)}
    .dkOn .btn.primary{box-shadow:0 5px 0 rgba(120,40,60,.35),4px 9px 10px rgba(60,35,15,.26)}
    .dkOn .btn:active{transform:translateY(4px) scale(.95);box-shadow:0 1px 0 #dcc7a2,2px 3px 5px rgba(60,35,15,.26)}
    .dkOn .choice{background-color:#fffdf6;box-shadow:0 8px 0 #e2cfae,6px 14px 16px rgba(60,35,15,.3);transition:transform .08s}
    .dkOn .choice:active{transform:translateY(5px) scale(.94);box-shadow:0 3px 0 #e2cfae,3px 5px 7px rgba(60,35,15,.3)}
    .dkOn .choice.right{background-color:#d9ffe4;box-shadow:0 8px 0 #7fd99b,6px 14px 16px rgba(60,35,15,.3)}
    /* ---- 쓰기 공책(notebook.js 를 쓰는 놀이): 엔진은 그대로, 바깥만 ---- */
    /* 목차 = 책상 위에 펼친 공책 종이. 종이 폭을 줄이면 한 줄 칸 수가 줄어 더 많이 내려야 함(폰 4→3칸) → 양옆 5px 만 띄우고 안쪽 여백을 그만큼 줄여 칸 자리는 예전과 같게 */
    .nb .dkOn .hwBook{align-self:center;width:calc(100% - 10px);padding-left:calc(clamp(10px,2vw,24px) - 5px);padding-right:calc(clamp(10px,2vw,24px) - 5px);margin:10px 0 12px;background:#fffdf6;border-radius:22px;box-shadow:0 0 0 3px #f3e3c5,0 7px 0 #e2cfae,7px 16px 18px rgba(60,35,15,.3)}
    /* 쓰기 화면: 종이·본보기·칸이 책상에 놓인 그림자 */
    .nb .dkOn .hwBoard canvas.guide{box-shadow:0 0 0 3px #f2b8a8,0 6px 0 #e2cfae,7px 15px 16px rgba(60,35,15,.32)}
    .nb .dkOn .hwModel .big{box-shadow:0 6px 0 #e2cfae,5px 12px 14px rgba(60,35,15,.3)}
    .nb .dkOn .hwModel .pic{background:#fff7e3;border-radius:18px;padding:4px 12px 5px;box-shadow:0 3px 0 #e2c9a0,3px 7px 9px rgba(60,35,15,.22)}
    .nb .dkOn .hwStepName{box-shadow:0 3px 0 #d9a514,3px 6px 8px rgba(60,35,15,.22)}
    .nb .dkOn .hwCell{box-shadow:0 0 0 2px #f2b8a8,3px 6px 8px rgba(60,35,15,.3)}
    .nb .dkOn .hwCell.cur{box-shadow:0 0 0 4px var(--star),3px 6px 8px rgba(60,35,15,.3)}
    @media (max-height:500px){.nb .dkOn .hwBook{margin:5px 0 8px}}
    /* 도장·축하 화면 구석에서 만세하는 친구 (글자·단추 뒤) */
    .dkYay{position:absolute;z-index:-1;right:4%;bottom:3%;width:clamp(84px,min(17vw,24vh),190px);aspect-ratio:1;pointer-events:none;transform-origin:50% 92%;animation:dkYay .9s cubic-bezier(.3,1.5,.5,1) 2}
    .dkYay::before{content:"";position:absolute;left:24%;right:18%;bottom:3.5%;height:11%;background:radial-gradient(closest-side,rgba(60,30,15,.4),rgba(60,30,15,0))}
    .dkYay img{position:absolute;inset:0;width:100%;height:100%}
    @keyframes dkYay{0%{transform:scale(1.08,.9)}40%{transform:translateY(-22%) scale(.97,1.05)}75%{transform:scale(1.07,.92)}100%{transform:none}}
    @media (prefers-reduced-motion:reduce){.dkPal .cwd>div,.dkYay{animation:none}}
  `);
  KP.clayDesk = function (ctx, o) {
    o = o || {};
    const st = ctx.stage || ctx.body;
    st.classList.add("dkOn");
    if (o.strip) st.classList.add("dkStrip");
    const host = o.pal || st;
    const lay = U.el("div", o.pal ? "dkPal dkPalIn" : "dkPal");
    host.prepend(lay);
    const who = o.who || "bear";
    const C = KP.clayCrowd(ctx, lay, [[who, ""]]);
    // 쓰기 공책의 쓰는 화면에서는 친구를 눌러도 가만히 — 글씨 쓰는 손바닥이 구석의 친구에 닿아 '뽀잉' 소리가 나면 쓰기에 방해 (목차·도장 화면에서는 콕 누르면 폴짝)
    lay.addEventListener("pointerdown", (ev) => ctx.vPage && ctx.vPage.classList.contains("on") && !(ctx.stamp && ctx.stamp.classList.contains("on")) && ev.stopPropagation(), true);
    const D = {
      el: lay,
      crowd: C,
      show: (on) => lay.classList.toggle("off", on === false),
      cheer: () => C.cheer(),
      clap: () => C.sing(0, true),
      no: () => C.no(),
      /** 축하 화면(el) 구석에 만세하는 친구를 세움 — 놀이가 el 을 새로 채운 뒤에 붙도록 조금 늦게 */
      yayIn(el) {
        ctx.after(80, () => {
          const old = el.querySelector(".dkYay");
          if (old) el.removeChild(old);
          el.prepend(U.el("div", "dkYay", '<img alt="" draggable="false" src="assets/clay/pose/' + who + '-happy.webp">'));
        });
      },
    };
    // 맞히면 만세, 틀리면 갸웃 — 판정·세기는 그대로 두고 앞에 몸짓만 얹음
    const win = ctx.win,
      miss = ctx.miss;
    ctx.win = function () {
      try {
        C.cheer();
      } catch (e) {}
      return win.apply(this, arguments);
    };
    ctx.miss = function () {
      try {
        C.no();
      } catch (e) {}
      return miss.apply(this, arguments);
    };
    return D;
  };
})();
