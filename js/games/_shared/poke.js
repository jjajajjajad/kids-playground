/* =====================================================================
   빈 곳 톡 반응 (끌기·잇기 놀이 공용) — KP.poke(ctx, host, opt)

   놀이판의 빈 곳을 콕 누르면 '톡' 소리와 함께 끌 물건들이 차례로 폴짝 뛰어, 무엇을 만지면 되는지 알려 준다.
   bigkid 7개(sort pattern sequence sorter spatial dress connect)와 music/band 에 복사돼 있던 것을 모음(2026-12-25).
   play 폴더는 KP.toy.poke(js/games/play/_toy.js)를 따로 씀 — 이 파일과 무관.

   opt:
     skip:  "선택자"              // 이 안을 누르면 반응 안 함(물건·단추처럼 제 반응이 따로 있는 것)
     off:   (e) => bool           // true 면 반응 안 함(선택자로 못 가리는 것 — 예: 곰 그림 자리)
     grab:  "선택자"              // 끌 물건. 집는 순간 폴짝을 멈춤(안 멈추면 폴짝 도중 물건이 손가락을 안 따라옴)
     hop:   (e) => [요소...]      // 폴짝할 물건들(빈 자리는 null — 차례 간격은 자리 번호대로)
     ok:    (el, i) => bool       // 폴짝 직전에 다시 확인(그사이 옮겨졌으면 안 뜀). 끌리는 중(.dragging)이면 늘 안 뜀
     bump:  (e) => {}             // 빈칸·구멍 통통 같은 놀이별 반응
     step:  60                    // 물건 사이 간격(ms)
     lift:  22                    // 폴짝 높이(px)
     gap:   350                   // 이 시간 안에 다시 누르면 무시(ms)
     unlock: true                 // 소리 잠금 풀기(KP.audio.unlock)
     listen: true                 // false 면 리스너를 달지 않음 → 돌려받은 함수를 놀이가 제 누름 처리 안에서 부름(connect)
   반환: (e) => bool              // 반응했으면 true
   - 틀림·이김·힌트를 부르지 않음. 축하 중(KP.celebrating)에는 쉼. 효과음은 말소리를 끊지 않음.
===================================================================== */
"use strict";
(function (KP) {
  // 폴짝: 클래스(.jump)는 .item 의 등장 움직임에 가려 안 보여서 코드 움직임으로
  function hop(el, lift) {
    try {
      el._hop && el._hop.cancel();
      el._hop = el.animate(
        [{ transform: "none" }, { transform: "translateY(-" + (lift || 22) + "px) scale(1.08)", offset: 0.3 }, { transform: "translateY(0) scale(0.96,1.04)", offset: 0.6 }, { transform: "none" }],
        { duration: 500 }
      );
    } catch (e) {}
  }
  function stop(el) {
    if (el && el._hop) {
      try {
        el._hop.cancel();
      } catch (e) {}
      el._hop = null;
    }
  }
  KP.poke = function (ctx, host, o) {
    o = o || {};
    const gap = o.gap == null ? 350 : o.gap,
      step = o.step == null ? 60 : o.step;
    let last = 0;
    if (o.grab)
      host.addEventListener(
        "pointerdown",
        (e) => stop(e.target.closest && e.target.closest(o.grab)),
        true
      );
    const fire = (e) => {
      if ((o.skip && e.target.closest && e.target.closest(o.skip)) || KP.celebrating) return false;
      if (o.off && o.off(e)) return false;
      const now = performance.now();
      if (now - last < gap) return false;
      last = now;
      if (o.unlock !== false) KP.audio.unlock();
      KP.audio.sfx("tap");
      o.bump && o.bump(e);
      (o.hop ? o.hop(e) || [] : []).forEach((p, i) => {
        if (!p) return;
        const go = () => p.isConnected && !p.classList.contains("dragging") && (!o.ok || o.ok(p, i)) && hop(p, o.lift);
        i * step > 0 ? ctx.after(i * step, go) : go();
      });
      return true;
    };
    if (o.listen !== false) host.addEventListener("pointerdown", fire);
    return fire;
  };
  KP.poke.hop = hop;
  KP.poke.stop = stop;
})(window.KP);
