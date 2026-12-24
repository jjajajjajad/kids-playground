/* =====================================================================
   사용 통계 (익명) — 놀이 보완용. 부모 설정 → 사용 통계 에서 끌 수 있음
   - 무엇을: 앱 켬 / 놀이 열기·나감(머문 초) / 이김·틀림 / 단계 오르내림 / 문 열기(방법·분) / 오류 / 주요 설정 변경
   - 무엇을 안 보내나: 아이 이름(있는지만), 사진·작품, 음성, 위치, IP(서버도 저장 안 함)
   - 어떻게: 기기에 모아 두었다가(최대 500개) 인터넷 될 때 묶어 보냄. 실패해도 놀이에 영향 없음. 서버 주소(KP.STATS_URL)가 없으면 아무것도 안 함
   - 기기번호: 처음 켤 때 무작위로 만든 글자 (설정에서 '기록 지우기' 하면 새로 만듦)
   KP.stats.on() · dev() · pending() · flush() · reset()
===================================================================== */
"use strict";
(function (KP) {
  const S = KP.store;
  const url = () => (typeof KP.STATS_URL === "string" && /^https:\/\//.test(KP.STATS_URL) ? KP.STATS_URL.replace(/\/$/, "") : "");
  // 로컬 서버(localhost·사설 IP)나 자동 점검 브라우저(Playwright: navigator.webdriver)에서는 보내지 않음 — 2026-11-09 점검 기록 186대가 실제 서버에 섞여 들어간 사고
  const local = () => /^(localhost|127\.|0\.0\.0\.0|\[::1\]|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname) || !!navigator.webdriver;
  const on = () => !!url() && !local() && KP.settings.get().stats !== false;
  const rnd = () => {
    const a = new Uint8Array(12);
    (self.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach((_, i) => (a[i] = (Math.random() * 256) | 0));
    return [...a].map((x) => x.toString(16).padStart(2, "0")).join("");
  };
  let dev = S.get("stats:dev", "");
  if (typeof dev !== "string" || !/^[0-9a-f]{24}$/.test(dev)) S.set("stats:dev", (dev = rnd()));
  let q = S.get("stats:q", []);
  if (!Array.isArray(q)) q = [];
  let saveT = 0,
    sending = false,
    errN = 0,
    cur = "", // 지금 열린 놀이
    secs = 0, // 이번에 머문 시간(ms) — 화면이 켜져 있고 손댄 뒤 IDLE 안쪽만
    markAt = 0, // 마지막으로 시간을 더한 시각
    touched = false; // 연 뒤(또는 화면을 다시 켠 뒤) 손댄 적 있나
  const IDLE = 120000; // 2분 넘게 손대지 않으면 자리를 비운 것으로 봄 (하루 사용 시간과 같은 기준)
  const save = () => {
    if (saveT) return;
    saveT = setTimeout(() => {
      saveT = 0;
      S.set("stats:q", q);
    }, 800);
  };
  const push = (kind, game, a, b, c) => {
    if (!on()) return;
    // 7번째 칸: 이벤트 고유 번호 — 아이폰에서 화면이 꺼질 때 보낸 묶음의 응답을 못 받아 같은 묶음을 다시 보내면 서버가 이 번호로 중복을 걸러냄 (2026-11-09 아이폰 기록 3배 중복)
    q.push([Date.now(), kind, game || "", a == null ? null : a, b == null ? null : b, c == null ? null : String(c).slice(0, 40), rnd().slice(0, 12)]);
    if (q.length > 500) q.splice(0, q.length - 500);
    save();
  };
  const info = () => {
    const ua = navigator.userAgent || "";
    const os = /android/i.test(ua) ? "android" : /iP(hone|ad|od)/.test(ua) || (/Mac/.test(ua) && navigator.maxTouchPoints > 1) ? "ios" : /Windows/.test(ua) ? "windows" : "other";
    const st = matchMedia && matchMedia("(display-mode: standalone)").matches ? "app" : "browser";
    return { os: os + "-" + st, scr: screen.width + "x" + screen.height, dpr: Math.round((devicePixelRatio || 1) * 10) / 10, lang: navigator.language || "", named: !!KP.settings.get().kidName };
  };
  function flush(keepalive) {
    if (!on() || !q.length || sending || navigator.onLine === false) return Promise.resolve(false);
    const batch = q.slice(0, 200);
    sending = true;
    const body = JSON.stringify({ d: dev, v: (KP.VERSION || "").split(" ")[0], p: info(), e: batch });
    return fetch(url() + "/e", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: !!keepalive })
      .then((r) => {
        if (r.ok) {
          q.splice(0, batch.length);
          S.set("stats:q", q);
        }
        return r.ok;
      })
      .catch(() => false)
      .finally(() => (sending = false));
  }
  KP.stats = {
    on,
    dev: () => dev,
    pending: () => q.length,
    flush: () => flush(false),
    /** 기록과 기기번호를 지우고 새로 시작 (끌 때·지우기 버튼) */
    reset() {
      q = [];
      S.set("stats:q", q);
      S.set("stats:dev", (dev = rnd()));
    },
  };

  /* ---- 걸어 두기: 놀이 열기·나감 ----
     머문 시간: 예전엔 '연 시각~나간 시각'이라 화면을 끄고 하룻밤 둔 시간까지 들어갔음(스티커북 평균 44273초, 2026-12-24 확인).
     이제 손댈 때마다 지난 시간을 더하되, 화면이 꺼진 동안과 마지막으로 손댄 뒤 2분이 넘은 시간은 뺌.
     타이머로 세지 않아 저가 태블릿에서도 부담이 없고, 기기가 앱을 재워도 틀리지 않음 */
  const mark = () => {
    const now = Date.now();
    if (cur && !document.hidden) secs += Math.max(0, Math.min(now - markAt, IDLE));
    markAt = now;
  };
  const start = (id, t) => {
    cur = id;
    secs = 0;
    markAt = Date.now();
    touched = t;
  };
  const leaveNow = () => {
    if (!cur) return;
    mark();
    // 화면을 다시 켰지만 손대지 않고 나간 조각은 '30초 안에 나감'으로 잘못 세지 않게 뺌
    if (touched) push("leave", cur, Math.round(secs / 1000));
    cur = "";
  };
  // 문이 잠겨 어른 확인만 보고 닫은 것은 '연 것'이 아님 → ui.js 가 진짜로 열고 나갈 때 불러 줌
  KP._onEnter = (id) => {
    leaveNow();
    push("open", id, null, KP.level.get(id).lvl);
    start(id, true);
  };
  KP._onLeave = leaveNow;
  ["pointerdown", "keydown"].forEach((ev) =>
    document.addEventListener(
      ev,
      () => {
        if (!cur) return;
        mark();
        touched = true;
      },
      true
    )
  );
  // 끌기·그리기처럼 손을 오래 대고 있는 동안도 노는 시간
  document.addEventListener("pointerup", () => cur && mark(), true);
  /* ---- 이김·틀림·단계: 난이도 저장을 보고 알아냄 (놀이 코드는 손대지 않음) ---- */
  const save0 = KP.level.save;
  KP.level.save = function (id, v) {
    try {
      const p = KP.level.get(id);
      if (v && typeof v === "object") {
        if ((v.wins || 0) > (p.wins || 0)) push("win", id, null, p.lvl);
        // 다섯 번째 틀림은 단계를 내리며 miss 를 0 으로 되돌리므로 그것도 셈
        if ((v.miss || 0) > (p.miss || 0) || ((v.wins || 0) === (p.wins || 0) && p.miss >= 4 && v.lvl < p.lvl)) push("miss", id, null, p.lvl);
        if (Number.isFinite(v.lvl) && v.lvl !== p.lvl) push("lvl", id, v.lvl > p.lvl ? 1 : -1, v.lvl);
      }
    } catch (e) {}
    return save0.apply(this, arguments);
  };
  /* ---- 쓰기 공책 완성 ----
     공책 놀이(hwrite·nwrite·awrite·myname)는 단계가 없어 위에서 안 잡힘 → 하나를 다 쓸 때마다 부르는 열쇠 별 함수에 걸어 '이김' 하나로 남김.
     놀이 이름만 담음 — 무엇을 썼는지, 아이 이름, 별 수는 안 보냄 */
  if (KP.earn && typeof KP.earn.onNotebook === "function") {
    const n0 = KP.earn.onNotebook;
    KP.earn.onNotebook = function (ctx) {
      try {
        if (ctx && ctx.id) push("win", ctx.id);
      } catch (e) {}
      return n0.apply(this, arguments);
    };
  }
  /* ---- 문 열기 ---- */
  if (KP.gate && typeof KP.gate.unlockFor === "function") {
    const u0 = KP.gate.unlockFor;
    KP.gate.unlockFor = function (min, src) {
      push("unlock", "", min, null, src || "quiz");
      return u0.apply(this, arguments);
    };
  }
  /* ---- 주요 설정 변경 (값이 숫자/참거짓인 것만) ---- */
  const WATCH = ["timer", "lock", "earnOn", "earnStars", "earnMin", "kidGate", "natural", "hints", "oneMore", "stats"];
  const set0 = KP.settings.set;
  KP.settings.set = function (patch) {
    const r = set0.apply(this, arguments);
    try {
      if (patch && typeof patch === "object") for (const k of WATCH) if (k in patch) push("set", "", +patch[k] || 0, null, k);
      if (patch && patch.stats === false) KP.stats.reset(); // 끄면 모아 둔 것도 지움
    } catch (e) {}
    return r;
  };
  /* ---- 오류 ---- */
  // ui.js 가 짧게 줄인 말과 위치("undef.x make:123")로 불러 줌 — 놀이 여는 중 잡힌 오류도 들어옴
  KP.stats.err = (game, msg) => {
    if (errN++ < 20) push("err", game, null, null, msg);
  };

  /* ---- 보내기 시점: 켠 뒤 8초, 그 뒤 5분마다, 화면이 가려질 때(앱 닫힘), 인터넷이 돌아올 때 ---- */
  push("app", "", null, null, info().os);
  setTimeout(() => flush(false), 8000);
  setInterval(() => flush(false), 300000);
  addEventListener("online", () => setTimeout(() => flush(false), 3000));
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      // 앱을 닫는 중일 수 있으니 여기까지를 남김 (화면이 꺼지는 순간이라 mark 의 '꺼짐' 검사 전에 더함)
      if (cur) secs += Math.max(0, Math.min(Date.now() - markAt, IDLE));
      markAt = Date.now();
      const id = cur;
      leaveNow();
      if (id) start(id, false); // 돌아와 손대면 이어서 잼
      flush(true);
    } else markAt = Date.now(); // 꺼져 있던 시간은 세지 않음
  });
})(window.KP);
