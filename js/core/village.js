/* =====================================================================
   홈 = 점토 마을(앱을 켰을 때) + 집 안(놀이 고르기)   — 2026-12-25 시안 A '점토 마을'
   - 마을: 집 6채 = 탭 6개(KP.CATS 의 id·순서 그대로). 열린 집은 낮(친구가 손 흔듦), 잠긴 집은 밤(친구가 쿨쿨 + 자물쇠)
           기차 3칸 = 또 하자(방금 한 놀이) · 오늘의 놀이(오늘의 도전) · 새 놀이(NEW 중 하나) — 누르면 바로 그 놀이
   - 집 안: 나무 선반 위 놀이 타일. 왼쪽(폰 세로는 위) 단추 줄 = 마을로 + 다른 집으로 한 번에
   - 돌아오는 곳: 놀이에서 나오면 그 놀이가 속한 집 안. 앱을 새로 켤 때만 마을
   지켜야 할 이름(다른 파일이 찾음): #home .keyBtn(earn.js) · .stickerBtn(celebrate.js) · .setBtn(store.js) · .brand(남은 시간 알약, home.js)
   움직임은 모두 CSS(옮기기·투명도)뿐이라 홈이 안 보이면(display:none) 저절로 멈춤. 그리기는 '바뀐 것이 있을 때만'(지문 비교)
===================================================================== */
"use strict";
(function (KP) {
  const U = KP.u;
  const gate = KP.gate;
  const home = KP.homeEl;
  const A = "assets/";
  // 구운 그림(assets/home/<이름>.webp, tools/home-art.js)이 있으면 그것, 없으면 예전부터 있던 그림
  const hart = (name, fallback) => (KP.HOME_ART && KP.HOME_ART.includes(name) ? A + "home/" + name + ".webp" : A + fallback);
  const FRIEND = {
    play: ["clay/pose/dog-wave.webp", "train/dog-happy-n.webp"],
    make: ["blocks/dino-wave.webp", "blocks/dino-sit.webp"],
    music: ["clay/pose/rabbit-wave.webp", "train/rabbit-happy-n.webp"],
    smart: ["clay/pose/cat-wave.webp", "train/cat-happy-n.webp"],
    study: ["blocks/f-bear-cheer.webp", "train/bear-happy-n.webp"],
    bigkid: ["clay/pose/lion-wave.webp", "clay/pose/lion-stand.webp"],
  };
  const has = (name) => !!KP.HOME_ART && KP.HOME_ART.includes(name);
  // 집 그림: ① 진짜 집 그림 assets/home/house-<탭id>.webp(나중에 생기면) → ② 구운 한 장 v-<탭id>.webp(간판·잠든 친구·자물쇠까지 들어 있음) → ③ 기차역 집
  const baked = (id) => !has("house-" + id) && has("v-" + id) && has("v-" + id + "-n");
  const houseSrc = (id, night) => (baked(id) ? A + "home/v-" + id + (night ? "-n" : "") + ".webp" : hart("house-" + id + (night ? "-n" : ""), has("house-" + id) ? "home/house-" + id + ".webp" : "train/station" + (night ? "-n" : "") + ".webp"));
  const friendSrc = (id, night) => (night ? A + (FRIEND[id] || FRIEND.study)[1] : hart("friend-" + id, (FRIEND[id] || FRIEND.study)[0]));
  const img = (src, cls) => '<img class="' + cls + '" src="' + src + '" alt="" draggable="false">';
  const HELLO = ["안녕! 오늘은 뭐 하고 놀까?", "같이 놀자!", "{부름} 반가워!", "무슨 놀이를 할까?"]; // 예전 곰 단추가 하던 말 그대로
  const isCat = (id) => KP.CATS.some((c) => c.id === id);
  const today = () => {
    const t = gate.today();
    return t.slice(0, 4) + "-" + t.slice(4, 6) + "-" + t.slice(6);
  };
  const hash = (key) => {
    let h = 0;
    for (let k = 0; k < key.length; k++) h = (h * 31 + key.charCodeAt(k)) >>> 0;
    return h;
  };

  let view = "village"; // "village" 마을 | "room" 집 안
  let viewAt = -1e4; // 화면이 바뀐 시각 — 바뀐 직후의 누름은 무시(집을 누른 손가락이 같은 자리의 놀이까지 여는 일 방지)
  let els = null;
  let sigV = "",
    sigR = "",
    sigL = "";
  let wasOpen = null; // 지난번 그릴 때 문이 열려 있었나
  let helloAt = 0;
  let preT = 0;
  let extras = false; // 구름·나비·연기(꾸밈)는 첫 화면이 뜬 뒤에 얹음 — 켤 때 받는 그림을 줄임
  const fresh = () => performance.now() - viewAt < 380;
  const enter = (el, frames, ms, easing) => {
    try {
      el.animate(frames, { duration: ms, easing });
    } catch (e) {}
  };

  /** 오늘의 도전: 날짜와 카테고리로 정해지는 하루 한 놀이 */
  KP.heroOf = function (cat) {
    const s = KP.settings.get();
    const ids = KP.ORDER.filter((id) => KP.GAMES[id].cat === cat && !s.hidden[id]);
    if (ids.length < 2) return null;
    return ids[hash(today() + cat) % ids.length];
  };
  /** 열려 있는 집 하나(공부 놀이 우선) — 없으면 null */
  const openCat = () => (KP.CATS.find((c) => c.id === "study" && !gate.locked(c.id)) || KP.CATS.find((c) => !gate.locked(c.id)) || {}).id || null;

  function setView(v) {
    if (view !== v) viewAt = performance.now();
    view = v;
  }
  /** 그 집 안으로 (잠금 안내의 '별 모으러 가기' 등에서도 씀) */
  KP.goCat = function (id) {
    setView("room");
    if (isCat(id) && KP.settings.get().lastCat !== id) KP.settings.set({ lastCat: id });
    KP.renderHome();
    if (els && els.grid) els.grid.scrollTop = 0;
  };
  KP.goVillage = function () {
    setView("village");
    KP.renderHome();
  };
  KP.homeView = () => view;
  KP.relayoutHome = () => layout();

  /* ---------------- 틀 만들기 (한 번) ---------------- */
  KP.buildHome = function () {
    home.innerHTML = "";
    home.dataset.view = view;
    const bg = U.el("div", "hBg", img(A + "zoo-bg/bg-C-zoo.jpg", "vBg")); // index.html 이 이 그림을 미리 받기 시작함(preload)
    // 위쪽 띠: 남은 시간 · 열쇠 별 · 스티커북 · 내 작품 · 음악 · 어른 단추
    const top = U.el("header", "homeTop");
    const brand = U.el("div", "brand", '<h1 class="srOnly">아이 놀이터</h1>');
    const bKey = U.btn("", "act keyBtn");
    const bSt = U.btn(KP.art("stickers", "📒") + "<b>0</b>", "act stickerBtn");
    const bGal = U.btn(KP.art("gallery", "🖼️"), "act galBtn");
    const bMusic = U.btn(KP.art("TOP-music", "🎵"), "act musicBtn");
    const bSet = U.btn(KP.Ef("⚙️", "", true), "act setBtn");
    bSt.setAttribute("aria-label", "스티커북");
    bGal.setAttribute("aria-label", "내 작품");
    bMusic.setAttribute("aria-label", "배경 음악");
    bSet.setAttribute("aria-label", "어른 설정 (꾹 누르기)");
    top.append(brand, bKey, U.el("span", "hSp"), bSt, bGal, bMusic, bSet, U.el("i", "hBr")); // 전체 화면(📺)은 아이가 잘못 눌러 풀지 않게 설정 화면에 있음

    bKey.addEventListener("click", () => {
      KP.audio.unlock();
      const E = KP.earn;
      if (gate.unlocked()) return KP.voice.say("문이 열려 있어요! 신나게 놀아요!");
      if (E.capDone()) return KP.voice.say("오늘은 문을 다 열었어요. 내일 또 열어요!");
      if (E.full()) return E.open();
      KP.audio.sfx("tap");
      const st = KP.settings.get();
      KP.voice.say("공부 놀이에서 별을 모으면 문이 열려요!");
      KP.goCat((KP.CATS.find((c) => !st.lockCats.includes(c.id)) || {}).id || st.lastCat);
    });
    bSt.addEventListener("click", () => {
      KP.audio.sfx("open");
      KP.open("stickers");
    });
    bGal.addEventListener("click", () => {
      KP.audio.sfx("open");
      KP.open("gallery");
    });
    bMusic.addEventListener("click", () => {
      KP.audio.unlock();
      const on = !KP.settings.get().bgm;
      KP.settings.set({ bgm: on });
      on ? KP.audio.bgm.start() : KP.audio.bgm.stop();
      KP.renderHome();
    });
    KP.hold(
      bSet,
      2000,
      () => KP.gate.adult(() => KP.openSettings()), // 늘 어른 확인을 한 번 더 (아이가 잠금을 끄지 못하게)
      () => KP.toast("어른용 버튼이에요")
    );

    /* ---- 마을 ---- */
    const vil = U.el("div", "village");
    const houses = {};
    KP.CATS.forEach((c, i) => {
      const h = U.btn("", "house");
      h.dataset.cat = c.id;
      h.style.setProperty("--i", i);
      if (baked(c.id)) h.classList.add("baked");
      h.innerHTML =
        '<span class="hIn"><span class="hSign">' + (baked(c.id) ? "" : KP.art("TAB-" + c.id, c.icon)) + '</span><span class="hPic"></span><span class="hNm"></span></span>';
      h.addEventListener("click", () => {
        if (fresh() || h.dataset.busy) return;
        KP.audio.unlock();
        if (gate.locked(c.id)) {
          // 잠긴 집 = 예전의 잠긴 탭과 똑같이: 어른 확인판(별 모으기 안내·문지기 퀴즈 포함) → 열리면 그 집 안으로
          KP.audio.sfx("tap");
          U.replay(h, "nudge");
          return gate.ask(() => KP.goCat(c.id));
        }
        h.dataset.busy = "1";
        setTimeout(() => delete h.dataset.busy, 600);
        KP.audio.sfx("select");
        KP.voice.say(c.name);
        U.replay(h, "pop");
        setTimeout(() => !KP.current() && KP.goCat(c.id), 100); // 통통 뒤 집 안으로
      });
      houses[c.id] = h;
      vil.appendChild(h);
    });
    const rail = U.el("div", "vRail");
    const train = U.el("div", "vTrain");
    const bubble = U.el("div", "vHello");
    vil.append(rail, train, bubble);
    vil.insertAdjacentHTML("beforeend", img(A + "blocks/fg-l.webp", "vFg vFgL") + img(A + "blocks/fg-r.webp", "vFg vFgR"));
    // 빈 곳을 누르면 친구들이 폴짝 + 인사 (예전 곰 단추가 하던 일)
    vil.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button")) return;
      hello(false);
    });

    const room = U.el("div", "room"); // 안쪽은 처음 쓸 때 만듦(buildRoom) — 켤 때 할 일을 줄임
    home.append(bg, vil, room, top);
    els = { top, brand, vil, houses, train, rail, bubble, room };
    sigV = sigR = sigL = "";
    // 자리 잡기(layout)는 바로 뒤따르는 renderHome 이 함 — 열쇠 별 단추가 그려진 뒤 한 번만 재도록
  };

  function buildRoom() {
    /* ---- 집 안 ---- */
    const room = els.room;
    const tabs = U.el("nav", "tabs");
    const back = U.btn(KP.Ef("🏡", "", true), "backBtn");
    back.setAttribute("aria-label", "마을로");
    back.addEventListener("click", () => {
      if (fresh()) return;
      KP.audio.sfx("back");
      KP.voice.stop();
      KP.goVillage();
      hello(true);
    });
    tabs.appendChild(back);
    KP.CATS.forEach((c) => {
      const t = U.btn(KP.art("TAB-" + c.id, c.icon), "tab");
      t.dataset.cat = c.id;
      t.setAttribute("aria-label", c.name);
      t.addEventListener("click", () => {
        if (gate.locked(c.id)) {
          KP.audio.sfx("tap");
          return gate.ask(() => KP.goCat(c.id));
        }
        KP.audio.sfx("select");
        KP.voice.say(c.name);
        KP.goCat(c.id);
      });
      tabs.appendChild(t);
    });
    const head = U.el("div", "rHead");
    const friend = U.btn("", "rFriend");
    friend.setAttribute("aria-label", "친구");
    const board = U.el("span", "rBoard");
    head.append(friend, board);
    friend.addEventListener("click", () => {
      U.replay(friend, "jump");
      KP.audio.sfx("boing");
      KP.voice.say(U.pick(HELLO));
    });
    const grid = U.el("div", "grid");
    const shelf = U.el("div", "shelf");
    grid.appendChild(shelf);
    room.append(tabs, head, grid);

    Object.assign(els, { tabs, head, friend, board, grid, shelf });
  }

  /* ---------------- 자리 잡기 (화면 크기·방향이 바뀔 때만) ---------------- */
  function layout() {
    if (!els) return;
    // 켤 때 배치를 두 번 계산하지 않게: 먼저 창 크기만으로 모양(data-lay)·단위(--u)를 정한 뒤, 위쪽 띠 높이를 한 번만 잼
    let W = window.innerWidth,
      H = window.innerHeight;
    if (!W || !H) return;
    const cs = getComputedStyle(home);
    if (cs.display === "none") return;
    const pad = { t: parseFloat(cs.paddingTop) || 0, r: parseFloat(cs.paddingRight) || 0, b: parseFloat(cs.paddingBottom) || 0, l: parseFloat(cs.paddingLeft) || 0 };
    const key = [W, H, pad.t, pad.r, pad.b, pad.l, KP.earn && KP.earn.active() ? 1 : 0, els.brand.querySelector(".timePill.show") ? 1 : 0].join(",");
    if (key === sigL) return;
    sigL = key;
    let land, big, u;
    const shape = () => {
      land = W > H;
      big = Math.min(W, H) >= 600;
      home.dataset.lay = land ? (big ? "tl" : "pl") : big ? "tp" : "pp";
      home.classList.toggle("narrow", !land && W < 350); // 아주 좁은 폰: 남은 시간 막대를 줄임
      u = big ? (land ? U.clamp(Math.min(W / 1180, H / 800), 0.82, 1.3) : U.clamp(W / 860, 0.8, 1.2)) : land ? 0.72 : U.clamp((W / 390) * 0.72, 0.69, 0.82); // 단추 높이 58u 가 40px 아래로 내려가지 않게
      home.style.setProperty("--u", u.toFixed(3) + "px");
    };
    shape();
    let hudH = els.top.offsetHeight; // 안전 영역 포함 (여기서 배치 계산이 한 번 일어남)
    const rw = home.clientWidth,
      rh = home.clientHeight; // 창 크기와 실제 홈 크기가 다른 기기(주소창 등)면 실제 크기로 다시
    if (rw && rh && (rw !== W || rh !== H)) {
      W = rw;
      H = rh;
      shape();
      hudH = els.top.offsetHeight;
    }
    const iw = W - pad.l - pad.r,
      ih = H - pad.t - pad.b;
    // 마을: 집 가운데 x, 바닥 y (안쪽 상자 기준 px), 집 너비
    let hw, pts, th, tx;
    if (land) {
      th = Math.min(ih * 0.175, iw * 0.11);
      const top0 = hudH - pad.t,
        floor = ih - th * 1.62; // 기차 위 타일 꼭대기
      const room = floor - top0;
      hw = Math.min(iw * (big ? 0.16 : 0.15), room / 1.7);
      const y2 = floor - hw * 0.05,
        y1 = y2 - hw * 0.3;
      pts = [0.09, 0.255, 0.42, 0.585, 0.75, 0.9].map((x, i) => [x * iw, i % 2 ? y2 : y1]);
      tx = iw * 0.5 - th * 1.75;
    } else {
      th = Math.min(ih * 0.105, iw * 0.215);
      const top0 = hudH - pad.t + 4 * u,
        floor = ih - th * 1.66;
      const rowH = (floor - top0) / 3;
      hw = Math.min(iw * 0.37, rowH / 1.36);
      pts = [0, 1, 2, 3, 4, 5].map((i) => [iw * (i % 2 ? 0.71 : 0.26), top0 + rowH * (Math.floor(i / 2) + 1) - (rowH - hw * 1.33) * 0.5 + (i % 2 ? rowH * 0.045 : -rowH * 0.02)]);
      tx = Math.max(4, (iw - th * 3.55) / 2);
    }
    const S = [1, 0.94, 1.04, 0.96, 1.06, 0.98]; // 집마다 크기를 조금씩 달리
    KP.CATS.forEach((c, i) => {
      const h = els.houses[c.id],
        w = hw * S[i % S.length];
      h.style.cssText = "--i:" + i + ";--hw:" + w.toFixed(1) + "px;left:" + (pad.l + pts[i][0]).toFixed(1) + "px;top:" + (pad.t + pts[i][1]).toFixed(1) + "px;z-index:" + (10 + Math.round(pts[i][1] / 10));
    });
    els.vil.style.setProperty("--th", th.toFixed(1) + "px");
    els.vil.style.setProperty("--tx", (pad.l + tx).toFixed(1) + "px");
    els.vil.style.setProperty("--hud", hudH + "px");
    // 집 안: 타일 너비 — 선반 한 줄에 몇 개
    const side = land ? (big ? 132 * u : 84) : 0;
    const gw = iw - side;
    const target = big ? (land ? 138 : 152) * u : land ? 88 : 104,
      gap = big ? 18 * u : land ? 12 : 9;
    const cols = Math.max(3, Math.floor((gw - gap) / (target + gap)));
    const tw = Math.min(target * 1.18, (gw - gap * (cols + 1)) / cols);
    els.room.style.setProperty("--side", side.toFixed(1) + "px");
    els.room.style.setProperty("--tw", tw.toFixed(1) + "px");
    els.room.style.setProperty("--tg", gap.toFixed(1) + "px");
    els.room.style.setProperty("--cols", cols);
    els.room.style.setProperty("--hud", hudH + "px");
  }
  /* 집 안(가로): 위쪽 띠가 친구·집 이름을 가리지 않게 크기를 맞춤. 그래도 좁으면 집 이름 판을 숨김(친구와 노란 테 단추가 어느 집인지 알려 줌) */
  let sigH = "";
  function fitHud() {
    const lay = home.dataset.lay;
    if (lay !== "tl" && lay !== "pl") {
      if (sigH) {
        els.top.style.removeProperty("--hu");
        home.classList.remove("noBoard");
        sigH = "";
      }
      return;
    }
    const sig = [sigL, els.board.textContent, [...els.top.children].filter((k) => k.offsetWidth).length].join("|");
    if (sig === sigH) return;
    sigH = sig;
    home.classList.remove("noBoard");
    els.top.style.setProperty("--hu", "1px");
    const natural = els.top.offsetWidth; // 1단위일 때의 띠 너비(오른쪽에 붙어 내용만큼만 차지)
    const avail = els.head.clientWidth;
    const max = lay === "tl" ? parseFloat(home.style.getPropertyValue("--u")) * 0.95 : 0.8,
      min = 40 / 58;
    let sc = Math.min(max, (avail - (els.board.offsetLeft + els.board.offsetWidth + 8)) / natural);
    if (sc < min) {
      home.classList.add("noBoard");
      sc = U.clamp((avail - (els.friend.offsetLeft + els.friend.offsetWidth + 4)) / natural, min, max);
    }
    els.top.style.setProperty("--hu", sc.toFixed(3) + "px");
  }
  let layT = 0;
  const relayout = () => {
    clearTimeout(layT);
    layT = setTimeout(() => home.classList.contains("on") && KP.renderHome(), 60);
  };
  addEventListener("resize", relayout);
  addEventListener("orientationchange", relayout);

  /* ---------------- 그림 바꾸기: 새 그림이 뜬 뒤 스르르 (낮↔밤) ---------------- */
  function swap(box, cls, src, anim) {
    const old = box.querySelector("img." + cls + ":not(.bye)");
    if (old && old.dataset.src === src) return;
    const n = document.createElement("img");
    n.className = cls;
    n.alt = "";
    n.draggable = false;
    n.dataset.src = src;
    if (!old || !anim) {
      if (old) old.remove();
      box.querySelectorAll("img." + cls + ".bye").forEach((x) => x.remove());
      n.src = src;
      box.appendChild(n);
      return;
    }
    n.classList.add("in");
    const go = () => {
      void n.offsetWidth;
      n.classList.remove("in");
      old.classList.add("bye");
      setTimeout(() => old.remove(), 1300);
    };
    n.onload = go;
    n.onerror = go;
    n.src = src;
    box.appendChild(n);
  }

  function drop(box, cls, anim) {
    box.querySelectorAll("img." + cls).forEach((x) => {
      if (!anim) return x.remove();
      x.classList.add("bye");
      setTimeout(() => x.remove(), 1300);
    });
  }

  /* ---------------- 기차에 실을 놀이 3개 ---------------- */
  function trainSlots() {
    const s = KP.settings.get();
    const ok = (id) => !!id && !!KP.GAMES[id] && !s.hidden[id] && isCat(KP.GAMES[id].cat);
    const used = [];
    const out = [];
    const put = (id, kind, tag) => {
      used.push(id);
      out.push({ id, kind, tag });
    };
    const base = openCat() || (isCat(s.lastCat) ? s.lastCat : KP.CATS[0].id);
    // 빈 칸을 채울 다른 추천: 열린 집의 놀이를 쉬운 것부터, 그다음 아무 놀이
    const other = () => KP.ORDER.find((id) => ok(id) && !used.includes(id) && KP.GAMES[id].cat === base) || KP.ORDER.find((id) => ok(id) && !used.includes(id));
    const fill = (id, kind, tag) => {
      if (ok(id) && !used.includes(id)) return put(id, kind, tag);
      const o = other();
      if (o) put(o, "pick", "해 볼까요?");
    };
    fill(KP.store.get("lastGame", ""), "again", "또 하자!");
    // 오늘의 놀이 = 지금의 '오늘의 도전'(열린 집 것). 방금 한 놀이와 겹치면 다른 집의 것
    let hero = KP.heroOf(base);
    if (!hero || used.includes(hero)) hero = KP.CATS.map((c) => KP.heroOf(c.id)).find((id) => id && !used.includes(id) && !gate.locked(KP.GAMES[id].cat)) || KP.CATS.map((c) => KP.heroOf(c.id)).find((id) => id && !used.includes(id));
    fill(hero, "hero", "오늘의 놀이");
    // 새 놀이: NEW 딱지가 붙은 놀이 중 하루에 하나
    const news = KP.ORDER.filter((id) => ok(id) && KP.GAMES[id].badge && !used.includes(id));
    fill(news.length ? news[hash(today() + "new") % news.length] : "", "new", "새 놀이");
    return out;
  }
  const CARS = ["car2", "car4", "car6"];
  function drawTrain(slots) {
    const t = els.train;
    const one = has("train"); // 구운 한 장(기관차 + 화물칸 3량)
    t.classList.toggle("baked", one);
    t.innerHTML = (extras ? img(A + "train/smoke.webp", "vSmoke") : "") + (one ? img(A + "home/train.webp", "vAll") + '<span class="vLocoSp"></span>' : img(A + "train/loco-red.webp", "vLoco"));
    slots.forEach((sl, i) => {
      const g = KP.GAMES[sl.id];
      const lk = gate.locked(g.cat);
      const w = U.btn(
        (one ? "" : img(A + "train/" + CARS[i % CARS.length] + ".webp", "wCar")) +
          '<span class="wTile"><span class="cIco">' + KP.art(sl.id, g.icon) + "</span></span>" +
          '<span class="wTag ' + sl.kind + '">' + sl.tag + "</span>" +
          (lk ? '<span class="wLk">' + KP.Ef("🔒", "", true) + "</span>" : ""),
        "wagon" + (lk ? " locked" : "")
      );
      w.dataset.id = sl.id;
      w.dataset.slot = sl.kind;
      w.setAttribute("aria-label", sl.tag + " " + g.name);
      w.addEventListener("click", () => {
        if (fresh() || w.dataset.busy) return; // 연타 시 두 번 열리지 않게
        w.dataset.busy = "1";
        setTimeout(() => delete w.dataset.busy, 1000);
        KP.audio.unlock();
        U.replay(w, "press");
        if (gate.locked(g.cat)) {
          // 잠긴 놀이: 지금의 잠금 동작 그대로(KP.open 이 어른 확인판을 띄움)
          KP.audio.sfx("tap");
          return KP.open(sl.id);
        }
        KP.audio.sfx("open");
        KP.voice.hold(sl.kind === "hero" ? "오늘의 도전! " + g.name : g.name); // 이름을 끝까지 읽고 놀이 안내가 이어짐
        setTimeout(() => KP.open(sl.id), 140);
      });
      t.appendChild(w);
    });
  }

  /* ---------------- 마을 그리기 ---------------- */
  /** quiet: 마을이 안 보이는 동안(집 안에 있을 때) 잠금이 바뀌면 움직임 없이 그림만 맞춰 둠 */
  function renderVillage(quiet) {
    const s = KP.settings.get();
    const locked = KP.CATS.map((c) => (gate.locked(c.id) ? 1 : 0));
    // 문 열리는 장면(earn.js doorScene)이 화면을 덮고 있으면 끝난 뒤에 — 해 뜨는 장면이 가려지지 않게
    if (!quiet && sigV && U.$(".doorScene")) return void setTimeout(() => !KP.current() && KP.renderHome(), 300);
    const slots = trainSlots();
    const tsig = slots.map((x) => x.id + x.kind + (gate.locked(KP.GAMES[x.id].cat) ? "L" : "")).join("|");
    const sig = locked.join("") + "/" + KP.CATS.map((c) => c.name).join(",") + "/" + tsig;
    if (sig === sigV) return;
    const first = !sigV;
    const old = sigV.split("/");
    sigV = sig;
    const short = home.dataset.lay === "pp" || home.dataset.lay === "pl";
    KP.CATS.forEach((c, i) => {
      const h = els.houses[c.id];
      const lk = !!locked[i];
      const was = h.classList.contains("locked");
      const anim = !first && !quiet && was !== lk;
      h.classList.toggle("locked", lk);
      h.classList.toggle("open", !lk);
      h.setAttribute("aria-label", c.name + (lk ? " (잠김)" : ""));
      const pic = h.querySelector(".hPic");
      const bk = h.classList.contains("baked");
      h.classList.toggle("dim", lk && !bk && has("house-" + c.id) && !has("house-" + c.id + "-n")); // 밤 그림이 없는 진짜 집 그림은 어둡게만
      swap(pic, "hs", houseSrc(c.id, lk), anim);
      if (bk && lk) drop(pic, "hFr", anim); // 잠든 친구는 밤 집 그림 안에 있음
      else swap(pic, "hFr", friendSrc(c.id, lk), anim);
      let extra = pic.querySelector(".hX");
      if (!extra) pic.appendChild((extra = U.el("span", "hX")));
      const want = lk ? (bk ? "Z" : "L") : "";
      if (extra.dataset.k !== want) {
        extra.dataset.k = want;
        extra.innerHTML = !lk ? "" : (bk ? "" : '<span class="hLk">' + KP.Ef("🔒", "", true) + "</span>" + img(A + "clay/crescent-moon.webp", "hMoon")) + '<span class="hZz">z<i>z</i></span>';
      }
      const nm = h.querySelector(".hNm");
      const label = short ? c.short || c.name : c.name;
      if (nm.textContent !== label) nm.textContent = label;
      if (anim && !lk) {
        // 해가 뜨고 친구가 깨어남
        const sun = U.el("span", "hSun", img(A + "clay/sun.webp", ""));
        sun.style.animationDelay = i * 0.12 + "s";
        h.firstChild.appendChild(sun);
        setTimeout(() => sun.remove(), 2600 + i * 120);
        h.style.setProperty("--wd", i * 0.12 + "s");
        U.replay(h, "wake");
        setTimeout(() => h.classList.remove("wake"), 2400 + i * 120);
      }
    });
    if (first || old[2] !== tsig) {
      drawTrain(slots);
      if (first) els.train.classList.add("arrive");
    }
    if (!first && !quiet && old[0] !== locked.join("") && locked.some((l, i) => !l && old[0][i] === "1")) KP.audio.sfx("sparkle");
  }

  /* ---------------- 맞이 인사 ---------------- */
  /** auto: 마을에 들어올 때(가끔만) / 아니면 빈 곳을 눌렀을 때 */
  function hello(auto) {
    if (view !== "village" || KP.current() || !els) return;
    const now = Date.now();
    if (now - helloAt < (auto ? 180000 : 2500)) return; // 너무 자주 말하지 않게: 스스로는 3분에 한 번
    if (U.$(".gatePad, .doorOv, .bedtime, .updOv, .doorScene, .panel")) return;
    helloAt = now;
    const opens = KP.CATS.filter((c) => !gate.locked(c.id)).map((c) => els.houses[c.id]);
    opens.forEach((h, i) => {
      h.style.setProperty("--wd", i * 0.08 + "s");
      U.replay(h, "hop");
    });
    if (!auto) KP.audio.sfx("boing");
    const line = U.pick(HELLO);
    KP.voice.say(line);
    // 말풍선(어른이 읽을 수 있게) — 열린 집이 있으면 그 친구 옆에
    // 간판 위에 띄움(예전엔 간판 그림과 겹쳐 글자 앞머리가 가려졌음). 위가 좁은 집이면 자리가 있는 다른 열린 집
    if (opens.length) {
      const b = els.bubble;
      b.textContent = KP.who(line);
      const bw = b.offsetWidth,
        bh = b.offsetHeight,
        W = home.clientWidth;
      const hud = parseFloat(els.vil.style.getPropertyValue("--hud")) || 60;
      const topOf = (x) => parseFloat(x.style.top) - parseFloat(x.style.getPropertyValue("--hw")) * 1.36; // 집 바닥 → 간판 꼭대기
      const h = opens.find((x) => topOf(x) - bh >= hud) || opens[0];
      b.style.left = U.clamp(parseFloat(h.style.left), bw / 2 + 8, W - bw / 2 - 8).toFixed(1) + "px";
      // 위에 자리가 없으면(폰 가로처럼 집이 위쪽 띠에 붙은 화면) 집 이름표 아래 풀밭에
      b.style.top = (topOf(h) - bh >= hud ? topOf(h) : parseFloat(h.style.top) + bh + 6).toFixed(1) + "px";
      U.replay(b, "show");
    }
  }
  // 앱을 켠 뒤 첫 손길(소리가 풀리는 순간)에 빈 곳을 눌렀다면 인사 — 집·기차를 눌렀다면 그 이름을 읽으므로 인사는 건너뜀
  // (위 마을의 pointerdown 이 그 일을 함)

  /* ---------------- 집 안 그리기 ---------------- */
  function cardHTML(id, g, tag, tagCls) {
    return (
      (tag ? '<span class="cTag ' + tagCls + '">' + tag + "</span>" : "") +
      '<span class="cIco">' + KP.art(id, g.icon) + '</span><span class="cName">' + g.name + "</span>"
    );
  }
  function renderRoom(cat) {
    if (!els.tabs) buildRoom();
    const s = KP.settings.get();
    const c = KP.CATS.find((x) => x.id === cat);
    U.$$(".tab", els.tabs).forEach((t) => {
      t.classList.toggle("sel", t.dataset.cat === cat);
      t.classList.toggle("locked", gate.locked(t.dataset.cat));
      const cc = KP.CATS.find((x) => x.id === t.dataset.cat);
      if (cc && t.getAttribute("aria-label") !== cc.name) t.setAttribute("aria-label", cc.name);
    });
    const ids = KP.ORDER.filter((id) => KP.GAMES[id].cat === cat && !s.hidden[id]);
    const hero = KP.heroOf(cat);
    const lastId = KP.store.get("lastGame", "");
    const lv = (id) => {
      const g = KP.GAMES[id],
        l = KP.level.get(id);
      return g.levels > 1 && l.lvl > 1 ? Math.min(l.lvl, g.levels) : 0;
    };
    const sig = [cat, c.name, hero, lastId, ids.map((id) => id + lv(id) + (KP.GAMES[id].badge || "")).join(",")].join("/");
    if (sig === sigR) return;
    const catChanged = sigR.split("/")[0] !== cat;
    sigR = sig;
    els.room.style.setProperty("--cat", c.color);
    els.room.style.setProperty("--soft", c.soft);
    els.board.textContent = c.name;
    swap(els.friend, "rFr", friendSrc(cat, false), false);
    const shelf = els.shelf;
    shelf.innerHTML = "";
    const card1 = (id, sec) => {
      const g = KP.GAMES[id];
      const isHero = id === hero,
        isLast = id === lastId;
      // 방금 한 놀이: 노란 테두리 + '또 하자!' (자리는 그대로 — 아이가 다시 찾기 쉽게), 오늘의 도전: '오늘의 놀이' 딱지
      const card = U.btn(cardHTML(id, g, isLast ? "또 하자!" : isHero ? "오늘의 놀이" : "", isLast ? "again" : "hero"), "card" + (isHero ? " hero" : "") + (isLast ? " last" : ""));
      card.dataset.id = id;
      if (sec) card.dataset.sec = sec;
      if (g.badge) card.appendChild(U.el("span", "cBadge", "<i>" + g.badge + "</i>"));
      const l = lv(id);
      if (l) card.appendChild(U.el("span", "cLv", KP.Ef("🏅", "", true) + l));
      card.addEventListener("click", () => {
        if (fresh() || card.dataset.busy) return; // 연타 시 두 번 열리지 않게
        card.dataset.busy = "1";
        setTimeout(() => delete card.dataset.busy, 1000); // 잠금판을 닫고 돌아와도 다시 누를 수 있게
        KP.audio.sfx("open");
        KP.voice.hold(isHero ? "오늘의 도전! " + g.name : g.name); // 이름을 끝까지 읽고 놀이 안내가 이어짐
        U.replay(card, "press");
        setTimeout(() => KP.open(id), 140);
      });
      shelf.appendChild(card);
    };
    // 칸 나누기(공부 탭: 숫자·한글·영어): 칸마다 제목 딱지 + 놀이
    const subs = KP.SUBS && KP.SUBS[cat];
    shelf.classList.toggle("secs", !!subs);
    if (subs) {
      subs
        .map((sb) => [sb, sb.games.filter((g) => ids.includes(g))])
        .concat([[{ id: "etc", name: "그 밖에", icon: "✏️", color: "#d9e6f5" }, ids.filter((g) => !subs.some((sb) => sb.games.includes(g)))]])
        .forEach(([sb, list]) => {
          if (!list.length) return;
          const h = U.btn('<span class="sIco">' + (sb.txt ? "<b>" + sb.txt + "</b>" : KP.Ef(sb.icon, "", true)) + '</span><span class="sName">' + sb.name + "</span>", "secHead");
          h.style.setProperty("--sec", sb.color);
          h.dataset.sub = sb.id;
          h.addEventListener("click", () => KP.voice.say(sb.name)); // 제목을 누르면 읽어 줌
          shelf.appendChild(h);
          list.forEach((id) => card1(id, sb.id));
        });
    } else ids.forEach((id) => card1(id));
    if (catChanged) {
      els.grid.scrollTop = 0;
    }
  }

  /* ---------------- 홈 그리기 (여러 곳에서 자주 부름 — 바뀐 것만 다시 그림) ---------------- */
  KP.renderHome = function () {
    if (!els) return;
    const s = KP.settings.get();
    // 별을 다 모아 문을 연 순간(문 열리는 장면이 떠 있음): 마을로 가서 해 뜨는 장면을 보여 줌
    const isOpen = gate.unlocked();
    if (wasOpen === false && isOpen && U.$(".doorScene") && !KP.current()) setView("village");
    wasOpen = isOpen;
    let cat = null;
    if (view === "room") {
      cat = isCat(s.lastCat) ? s.lastCat : KP.CATS[0].id;
      // 잠긴 집이면 열린 집(공부 놀이 우선)으로, 열린 집이 하나도 없으면 마을로
      if (gate.locked(cat)) cat = openCat();
      if (!cat) setView("village");
    }
    if (home.dataset.view !== view) {
      home.dataset.view = view;
      // 들어오는 움직임(배치를 억지로 다시 계산하지 않게 Web Animations 로)
      if (view === "village" && sigV) enter(els.train, [{ transform: "translateX(105vw)" }, { transform: "none" }], 1300, "cubic-bezier(.15,.75,.3,1)");
      if (view === "room") enter(els.room, [{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], 220, "ease-out");
    }
    U.$(".stickerBtn b", home).textContent = KP.stickers.count();
    KP.earn && KP.earn.render();
    KP.storage._mark(); // 저장 공간 문제가 있으면 톱니바퀴에 점
    U.$(".musicBtn", home).classList.toggle("off", !s.bgm);
    layout();
    if (view === "village") {
      renderVillage();
      // 들어갈 만한 집 안을 한가할 때 미리 만들어 둠(안 보이는 동안이라 그리기 비용 없음) → 집을 눌렀을 때 바로 뜸
      clearTimeout(preT);
      preT = setTimeout(() => {
        const go = () => {
          const pc = isCat(s.lastCat) && !gate.locked(s.lastCat) ? s.lastCat : openCat();
          if (view === "village" && pc && !KP.current()) renderRoom(pc);
        };
        window.requestIdleCallback ? requestIdleCallback(go, { timeout: 1200 }) : go();
      }, 350);
    } else {
      renderRoom(cat);
      fitHud();
      if (sigV && sigV.split("/")[0] !== KP.CATS.map((c) => (gate.locked(c.id) ? 1 : 0)).join("")) renderVillage(true);
    }
  };

  // 놀이에서 나오면 그 놀이가 속한 집 안으로 (스티커북·내 작품처럼 집이 없는 화면은 보던 곳 그대로)
  const rawHome = KP.home;
  KP.home = function () {
    const c = KP.current();
    if (c && isCat(c.def.cat)) {
      if (KP.settings.get().lastCat !== c.def.cat) KP.settings.set({ lastCat: c.def.cat });
      setView("room");
    }
    return rawHome.apply(this, arguments);
  };
  // 아이 이름을 바꾸면 집 이름도 ("하늘이 도전"), 놀이를 숨기면 선반도
  KP.settings.on(() => els && !KP.current() && home.classList.contains("on") && KP.renderHome());
  setTimeout(() => {
    extras = true;
    if (!els) return;
    els.vil.insertAdjacentHTML("afterbegin", img(A + "clay/cloud.webp", "vCloud") + img(A + "clay/butterfly.webp", "vFly"));
    els.train.insertAdjacentHTML("afterbegin", img(A + "train/smoke.webp", "vSmoke"));
  }, 1200);
  // 집 안에서 쓰는 큰 그림은 한가할 때 미리 받아 둠(처음 집에 들어갈 때 나무 바탕이 늦게 뜨지 않게)
  setTimeout(() => ["play-clay/table/wood-add.webp", "play-clay/table/wall-count.webp", "play-clay/table/wood-count.webp", "play-clay/table/card.webp"].forEach((f) => (new Image().src = A + f)), 1500);
})(window.KP);
