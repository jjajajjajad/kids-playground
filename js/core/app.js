/* =====================================================================
   시작 (모든 게임 파일이 등록된 뒤 마지막에 실행)
===================================================================== */
"use strict";
(function (KP) {
  const U = KP.u;

  // 길게 누르기 메뉴·글자 선택·확대 제스처 차단
  document.addEventListener("contextmenu", (e) => e.preventDefault());
  document.addEventListener("selectstart", (e) => {
    const t = e.target && e.target.nodeType === 1 ? e.target : e.target && e.target.parentElement;
    if (t && t.closest && t.closest("input,textarea")) return; // 입력칸(부모 비밀번호)은 허용
    e.preventDefault();
  });
  document.addEventListener("gesturestart", (e) => e.preventDefault());
  document.addEventListener("dblclick", (e) => e.preventDefault());

  // 첫 터치에서 소리 잠금 해제 + 배경음악 재개
  let first = true;
  document.addEventListener(
    "pointerdown",
    () => {
      KP.audio.unlock();
      KP.voice.unlockEl && KP.voice.unlockEl();
      if (first) {
        first = false;
        if (KP.settings.get().bgm) KP.audio.bgm.start();
        // 자연 음성 파일을 한가할 때 미리 받아 두기 (셀룰러·데이터 절약 모드면 voice.js 가 건너뜀)
        setTimeout(() => KP.voice.prefetch && KP.voice.prefetch(), 2500);
      }
    },
    true
  );
  // 사파리(iOS)는 손가락을 '뗄 때'만 소리 허용으로 침 → 뗄 때도 같은 풀림을 한 번 더.
  // 이미 풀려 있으면(running) 아무것도 안 함. 화면이 가려졌다 돌아오면 다시 한 번.
  let upOk = false;
  const unlockUp = () => {
    KP.voice.unlockEl && KP.voice.unlockEl(); // 이미 풀렸으면 스스로 건너뜀
    const c = KP.audio.ctx();
    if (upOk && (!c || c.state === "running")) return;
    upOk = true;
    KP.audio.unlock();
  };
  ["pointerup", "touchend", "click"].forEach((t) => document.addEventListener(t, unlockUp, true));
  // 화면이 가려지면 음악 멈춤, 돌아오면 다시
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      upOk = false;
      KP.audio.bgm.stop();
      KP.voice.stop();
    } else if (!first && KP.settings.get().bgm) {
      const c = KP.current();
      if (!(c && c.def.cat === "music")) KP.audio.bgm.start();
    }
  });

  KP.persist();
  // 작품 색인을 한가할 때 미리 (업데이트 뒤 처음 한 번만 일이 있고, 그다음부터는 금방 끝남)
  setTimeout(() => KP.works.metas().catch(() => {}), 12000);
  KP.sortGames();
  U.$("#app").appendChild(KP.homeEl);
  KP.buildHome();
  KP.renderHome();

  // 오프라인 실행용 서비스워커 (https 주소에서만)
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }
  /* 업데이트 알림 (처음 설치 때는 안 띄움 — 이미 서비스 워커가 화면을 맡고 있을 때만)
     받는 동안: 홈에 있을 때만 아래 작은 알림(진행 막대). 놀이 중에는 안 보임(아이 방해 금지)
     멈춤(인터넷 끊김·앱 닫음·저장 공간 부족): 받은 것은 남고 다음에 이어 받음 — 홈에 있을 때만 한 줄로 알림
     다 받으면: '새 놀이가 도착했어요' 창 — 놀이 도중에 다시 시작하면 하던 놀이가 끊기므로 홈에 있을 때만. '나중에'면 다음에 켤 때 적용
     적용된 뒤: 처음 켤 때 '새 버전이 됐어요' 한 번 */
  /** 업데이트 소식 창 (tools/whatsnew.txt → KP.NEWS_LOG). 바깥이나 단추를 누르면 닫힘 */
  KP.newsHtml = (max) =>
    (KP.NEWS_LOG || [])
      .slice(0, max || 8)
      .map((g, i) => '<div class="newsDay' + (i ? "" : " now") + '"><b>' + String(g.d).replace(/[<>&]/g, "") + (i ? "" : " · 이번 버전") + "</b><ul>" + g.items.map((x) => "<li>" + String(x).replace(/[<>&]/g, "") + "</li>").join("") + "</ul></div>")
      .join("");
  KP.showNews = () => {
    if (U.$(".updOv")) return;
    const ov = U.el("div", "updOv", '<div class="updBox newsBox" role="dialog" aria-label="업데이트 소식"><div class="updTxt">' + KP.Ef("📰") + ' 업데이트 소식</div><div class="newsList">' + (KP.newsHtml() || "<p>아직 소식이 없어요</p>") + "</div></div>");
    const b = U.btn("확인", "btn big primary");
    b.addEventListener("click", () => ov.remove());
    ov.addEventListener("click", (e) => e.target === ov && ov.remove());
    ov.firstChild.appendChild(b);
    document.body.appendChild(ov);
  };
  const verNow = String(KP.VERSION || "").split(" ")[0];
  const verSeen = KP.store.get("ver:seen", "");
  if (verNow && verSeen !== verNow) {
    KP.store.set("ver:seen", verNow);
    KP.store.set("upd:full", false);
    // 적용 뒤 처음 켰을 때: 아래 알림 한 줄(8초) — 누르면 업데이트 소식
    if (verSeen)
      setTimeout(() => {
        if (KP.current()) return;
        const n = U.el("button", "updPill updDone", KP.Ef("✨") + "<span>새 버전이 됐어요! 뭐가 바뀌었나 보기</span>");
        n.type = "button";
        n.addEventListener("click", () => {
          n.remove();
          KP.showNews();
        });
        document.body.appendChild(n);
        setTimeout(() => n.remove(), 8000);
      }, 1800);
  }
  if ("serviceWorker" in navigator) {
    // 앱을 열 때 이미 서비스 워커가 화면을 맡고 있었을 때만 '업데이트' (처음 설치 때는 알림 없음)
    let wasUpdate = !!navigator.serviceWorker.controller;
    let pill = null,
      pillT = 0,
      ready = false,
      later = false,
      news = [],
      pct = 0;
    const atHome = () => !KP.current() && !document.hidden;
    const dropPill = () => {
      clearTimeout(pillT);
      if (pill) pill.remove();
      pill = null;
    };
    const showPill = (cls, html, ms) => {
      if (!pill) {
        pill = U.el("div", "updPill");
        document.body.appendChild(pill);
      }
      pill.className = "updPill " + cls;
      pill.innerHTML = html;
      clearTimeout(pillT);
      if (ms) pillT = setTimeout(dropPill, ms);
    };
    const offer = () => {
      if (!ready || later || !atHome() || U.$(".updOv")) return; // 놀이 중이면 홈으로 돌아올 때
      const list = news.length ? '<ul class="updNews">' + news.map((n) => "<li>" + String(n).replace(/[<>&]/g, "") + "</li>").join("") + "</ul>" : "";
      const ov = U.el("div", "updOv", '<div class="updBox" role="dialog" aria-label="새 버전"><div class="updEm">' + KP.Ef("🎁") + '</div><div class="updTxt">새 놀이가 도착했어요!</div>' + list + '<div class="updSub">바꾸는 데 몇 초 걸려요. 그림과 별은 그대로예요.</div></div>');
      const row = U.el("div", "updBtns");
      const bNow = U.btn(KP.Ef("✨") + " 지금 바꾸기", "btn big primary");
      const bLater = U.btn("나중에", "btn");
      let going = false;
      bNow.addEventListener("click", () => {
        if (going) return; // 연타해도 한 번만
        going = true;
        ov.classList.add("go");
        ov.querySelector(".updTxt").textContent = "새 옷으로 갈아입는 중…";
        row.remove();
        setTimeout(() => location.reload(), 700);
      });
      bLater.addEventListener("click", () => {
        later = true; // 이번에는 다시 묻지 않음 — 다음에 켤 때 저절로 바뀜
        ov.remove();
        KP.toast("다음에 켤 때 바뀌어요");
      });
      row.append(bNow, bLater);
      ov.firstChild.appendChild(row);
      document.body.appendChild(ov);
    };
    // 서비스 워커가 방송 채널로 알려 줌 (clients.postMessage 는 다음 업데이트를 막는 문제가 있어 쓰지 않음)
    const ch = typeof BroadcastChannel === "function" ? new BroadcastChannel("kp-update") : null;
    if (ch) ch.addEventListener("message", (e) => {
      const m = e.data || {};
      if (m.kp !== "update") return;
      if (m.phase === "fail" && m.why === "full") KP.store.set("upd:full", true); // 설정 화면에 안내(처음 설치 때도)
      if (!wasUpdate) {
        if (m.phase === "ready") { wasUpdate = true; KP.store.set("upd:full", false); } // 처음 설치가 끝남 — 이 화면을 계속 열어 두면 다음 업데이트부터 알림
        return;
      }
      if (m.phase === "progress" && m.changed > 0 && m.total) {
        pct = Math.max(pct, Math.min(99, Math.round((m.done / m.total) * 100))); // 뒤로 가지 않게
        if (!atHome()) return dropPill();
        showPill("", KP.Ef("📦") + '<span>새 놀이 받는 중</span><i class="updBar"><b style="width:' + pct + '%"></b></i><span class="updPct">' + pct + "%</span>", 120000); // 2분 동안 소식이 없으면 치움(브라우저가 설치를 말없이 끝낸 경우)
      } else if (m.phase === "ready") {
        dropPill();
        pct = 0;
        KP.store.set("upd:full", false);
        if (m.changed > 0) {
          later = false; // 새로 받은 버전은 다시 물어봄
          news = Array.isArray(m.news) ? m.news.slice(0, 3) : [];
          ready = true;
          offer();
        }
      } else if (m.phase === "fail") {
        const had = !!pill;
        pct = 0;
        if (!had || !atHome()) return dropPill(); // 받는 중 알림을 보고 있던 사람에게만
        if (m.why === "full") showPill("stop", KP.Ef("🧺") + "<span>저장 공간이 모자라 멈췄어요</span>", 7000);
        else showPill("stop", KP.Ef("💤") + "<span>잠깐 멈췄어요 · 받은 건 그대로, 다음에 이어 받아요</span>", 6000);
      }
    });
    // 놀이에서 홈으로 돌아오면 그때 '준비됐어요' 창
    const goHome = KP.home;
    KP.home = function () {
      const r = goHome.apply(this, arguments);
      setTimeout(offer, 600);
      return r;
    };
    document.addEventListener("visibilitychange", () => !document.hidden && setTimeout(offer, 400)); // 화면을 껐다 켰을 때도
    // 놀이를 열면 받는 중 알림을 치움
    const open0 = KP.open;
    if (typeof open0 === "function") KP.open = function () {
      dropPill();
      return open0.apply(this, arguments);
    };
    // 인터넷이 다시 되면: 멈췄던 업데이트·목소리 받기를 앱을 다시 켜지 않아도 이어서 (5분에 한 번까지)
    let backT = 0;
    addEventListener("online", () => {
      if (Date.now() - backT < 300000) return;
      backT = Date.now();
      const again = (n) =>
        navigator.serviceWorker.getRegistration().then((reg) => {
          if (!reg) return;
          if (reg.installing) return n > 0 && setTimeout(() => again(n - 1), 30000); // 앞 설치가 아직 정리 중 — 조금 뒤 다시
          return reg.update();
        }).catch(() => {});
      setTimeout(() => {
        again(4);
        if (KP.voice && KP.voice.prefetch) KP.voice.prefetch().catch(() => {});
      }, 4000); // 연결이 자리 잡을 때까지 잠깐
    });
    // 설정 화면의 '인터넷 없이 쓰기' 준비 상태
    KP.offlineReport = async () => {
      const r = { app: 0, appAll: KP.FILES_N || 0, voice: 0, voiceAll: 0 };
      try {
        const c = await caches.open("kp-app");
        const m = await c.match("__kp_manifest__");
        r.app = m ? Object.keys(await m.json()).length : 0;
      } catch (e) {}
      try {
        const v = await KP.voice.natReport();
        r.voice = v.stored || 0;
        r.voiceAll = v.total || 0;
      } catch (e) {}
      return r;
    };
    // 설정 화면의 '새 버전 확인' — 결과를 글로 돌려줌
    KP.checkUpdate = async () => {
      try {
        const reg = await navigator.serviceWorker.getRegistration();
        if (!reg) return "이 기기에서는 자동 업데이트를 쓸 수 없어요";
        const got = () => (later ? "새 버전을 다 받았어요 — 앱을 껐다 켜면 바뀌어요" : "새 버전을 다 받았어요 — 홈에서 '지금 바꾸기'를 누르거나 다음에 켜면 바뀌어요");
        if (ready) return got();
        if (!navigator.onLine) return "인터넷이 없어요. 연결된 뒤 다시 눌러 주세요";
        await reg.update();
        await new Promise((r) => setTimeout(r, 1200)); // 아주 작은 업데이트는 그새 끝남
        if (ready || reg.waiting) return got();
        if (reg.installing) return "새 버전을 받고 있어요. 앱을 써도 괜찮아요";
        return "지금이 가장 새 버전이에요";
      } catch (e) {
        return "확인하지 못했어요. 인터넷을 확인해 주세요";
      }
    };
  }
  // iPad/iPhone 의 Safari 탭으로 쓰는 중이면 '홈 화면에 추가' 한 번 안내 (기록 보존을 위해)
  const iOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (iOS && !U.isApp() && !KP.store.get("a2hsTold", false)) {
    KP.store.set("a2hsTold", true);
    setTimeout(() => KP.toast("공유 버튼 → '홈 화면에 추가'로 설치하면 기록이 안전해요"), 2500);
  }
  // 자동 점검 도구용
  KP.voice.loadStored && KP.voice.loadStored(); // 기기에 받아 둔 자연 음성 목록
  KP.ready = true;
})(window.KP);
