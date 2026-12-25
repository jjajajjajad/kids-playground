/* =====================================================================
   끌기 보탬 — 집는 순간 그 물건의 등장 움직임을 끝냄 (한 곳에서, 끌기를 쓰는 놀이 전부)

   물건이 통 하고 나타나는 움직임(.item 의 itemIn 등 CSS 움직임)이 도는 동안에는 그 움직임이 transform 을 쥐고 있어서
   끌기(js/core/drag.js)가 넣는 transform 이 안 먹음 → 나타나자마자 집으면 물건이 손가락을 안 따라옴(2026-12-25 측정: 20~149px 어긋남).
   → 집는 순간(끌기 엔진보다 먼저) 그 물건의 자리·크기 움직임(CSS·코드)을 끝까지 보내고, 빈 곳 톡 반응의 폴짝(KP.poke)도 멈춤.
   - 끝없이 도는 움직임(finish 가 안 되는 것)과 잠긴 물건(.locked)은 그대로 둠. 끌기·놓기·되돌아가기는 코어 그대로.
   - 코어 묶음에서 core/drag.js 뒤에 붙음(build.js: 코어 → _shared 순). 코어 담당이 core/drag.js 의 pointerdown 맨 앞으로 옮겨도 됨.
===================================================================== */
"use strict";
(function (KP) {
  const base = KP.drag;
  if (!base || base._settle) return;
  function settle(el) {
    if (el.classList.contains("locked")) return;
    KP.poke && KP.poke.stop(el);
    if (!el.getAnimations) return; // 옛 기기: 예전과 같음
    for (const a of el.getAnimations()) {
      if (a.transitionProperty || a.playState === "finished" || a.playState === "idle") continue; // 전환(transition)은 코어가 다룸
      try {
        // 자리·크기(transform)를 움직이는 것만 끝냄 — CSS 등장 움직임(itemIn·popIn)과 코드로 넣은 등장 움직임(el.animate). 색·투명도만 바꾸는 것은 그대로
        const kf = a.effect && a.effect.getKeyframes ? a.effect.getKeyframes() : null;
        if (kf && !kf.some((k) => k.transform != null || k.translate != null || k.scale != null || k.rotate != null)) continue;
        a.finish(); // 끝없이 도는 움직임은 여기서 오류 → 그대로 둠
      } catch (e) {}
    }
  }
  KP.drag = function (el, o) {
    el.addEventListener("pointerdown", () => settle(el), true); // 코어 끌기 리스너보다 먼저 달아 먼저 돎
    return base.call(this, el, o);
  };
  KP.drag._settle = settle;
})(window.KP);
