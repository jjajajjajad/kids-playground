/* =====================================================================
   특별 화면: 스티커북 · 내 작품 갤러리 · 부모 설정 패널
===================================================================== */
"use strict";
(function (KP) {
  const U = KP.u;

  /* ---------------- 스티커북 ---------------- */
  KP.game({
    id: "stickers",
    icon: "📒",
    name: "내 스티커북",
    cat: "sys",
    bubble: true,
    setup(ctx) {
      ctx.head = U.el("div", "stkHead");
      ctx.grid = U.el("div", "stkGrid");
      ctx.body.append(ctx.head, ctx.grid);
    },
    start(ctx) {
      const have = KP.stickers.have();
      const n = Object.keys(have).length,
        all = KP.stickers.LIST.length;
      ctx.say(n ? "스티커를 " + n + "개 모았어요! 눌러 보세요." : "놀이를 하면 스티커를 받을 수 있어요!", n ? "스티커를 많이 모았어요! 눌러 보세요." : true);
      ctx.head.innerHTML = '<div class="stkBar"><i style="width:' + (n / all) * 100 + '%"></i></div><b>' + n + " / " + all + "</b>";
      ctx.grid.innerHTML = "";
      const last = KP.store.get("lastSticker", "");
      KP.stickers.LIST.forEach(([e, name], i) => {
        const got = have[e];
        const c = U.el("button", "stk" + (got ? " got" : "") + (e === last ? " new" : ""), KP.Ef(e));
        c.style.setProperty("--i", i);
        if (got > 1) c.appendChild(U.el("span", "stkN", "×" + got));
        c.addEventListener("click", () => {
          if (got) {
            U.replay(c, "jump");
            KP.audio.sfx("tap2");
            KP.voice.say(name + "!");
          } else {
            U.replay(c, "wrong");
            KP.voice.say("아직 없어요. 놀이를 하면 받을 수 있어요!");
          }
        });
        ctx.grid.appendChild(c);
      });
    },
  });

  /* ---------------- 내 작품 갤러리 ---------------- */
  KP.game({
    id: "gallery",
    icon: "🖼️",
    name: "내 작품",
    cat: "sys",
    setup(ctx) {
      ctx.kinds = U.el("div", "galKinds");
      ctx.grid = U.el("div", "galGrid");
      ctx.body.append(ctx.kinds, ctx.grid);
      ctx.viewer = U.el("div", "viewer");
      ctx.root.appendChild(ctx.viewer);
    },
    async start(ctx) {
      ctx.viewer.classList.remove("show");
      ctx.kinds.innerHTML = "";
      ctx.grid.innerHTML = "";
      ctx.grid.onscroll = null;
      const sess = ctx._session;
      let items = [];
      const wait = ctx.after(400, () => (ctx.grid.innerHTML = '<div class="galWait">' + KP.Ef("🖼️") + "</div>")); // 처음 색인할 때만 잠깐 보임
      try {
        items = (await KP.works.metas()).filter((x) => x.kind !== "zoo").reverse();
      } catch (e) {
        items = (await KP.db.all("art")).filter((x) => x.kind !== "zoo").reverse();
      }
      ctx.cancel(wait);
      if (ctx._session !== sess || !ctx._active) return; // 읽는 사이에 나감
      ctx.items = items;
      ctx.say(items.length ? "내가 만든 작품이 " + items.length + "개 있어요!" : "그림 그리기에서 저장하면 여기에 모여요!", items.length ? "내가 만든 작품이 있어요!" : true);
      ctx.grid.innerHTML = "";
      if (!items.length) {
        // 빈 벽: 빈 액자 + 손 흔드는 친구 + 큰 단추 (예전엔 넓은 빈 벽에 작은 단추 하나뿐이라 뭘 할지 몰랐음)
        const box = U.el("div", "galEmpty", '<span class="galEmptyPic"><i></i><img src="assets/clay/pose/dino-wave.webp" alt="" draggable="false"></span>');
        const go = U.btn(KP.Ef("🎨") + " 그림 그리러 가기", "btn big primary");
        go.addEventListener("click", () => {
          KP.audio.sfx("open");
          KP.open("draw");
        });
        box.firstChild.addEventListener("click", () => {
          U.replay(box.firstChild, "jump");
          KP.audio.sfx("boing");
        });
        box.appendChild(go);
        ctx.grid.appendChild(box);
      }
      // 종류별로 보기 (작품이 많고 두 종류 이상일 때만)
      const kinds = Object.keys(GAL_KIND).filter((k) => items.some((x) => x.kind === k));
      if (items.length > 12 && kinds.length > 1) {
        [""].concat(kinds).forEach((k) => {
          const g = k ? KP.GAMES[GAL_KIND[k]] : KP.GAMES.gallery;
          if (!g) return;
          const b = U.btn(KP.art(g.id, g.icon), "galKind" + (k ? "" : " sel"));
          b.setAttribute("aria-label", k ? g.name : "모두");
          b.addEventListener("click", () => {
            U.$$(".galKind", ctx.kinds).forEach((x) => x.classList.toggle("sel", x === b));
            KP.audio.sfx("select");
            KP.voice.say(g.name);
            show(ctx, k ? items.filter((x) => x.kind === k) : items);
          });
          ctx.kinds.appendChild(b);
        });
      }
      if (items.length) show(ctx, items);
    },
  });
  // 작품 종류 → 만든 놀이 (단추 그림·이름)
  const GAL_KIND = { draw: "draw", paint: "paintbook", decal: "decal", face: "face", icecream: "icecream", pizza: "pizza", burger: "burger", blocks: "blocks", domino: "domino", marbles: "marbles", caketower: "caketower", sand: "sand", snow: "snow", myname: "myname" };
  /** 작은 그림 칸: 화면 가까이 왔을 때만 그림을 채움 */
  let galIO = null;
  function thumbCell(m) {
    const box = U.el("span", "galTh");
    const im = U.el("img");
    im.alt = "";
    im.decoding = "async";
    box.appendChild(im);
    box._fill = async () => {
      const th = await KP.works.thumb(m);
      if (th && box.isConnected) im.src = KP.safeImg(th);
    };
    if (!window.IntersectionObserver) box._fill();
    else {
      if (!galIO)
        galIO = new IntersectionObserver(
          (es) =>
            es.forEach((e) => {
              if (!e.isIntersecting) return;
              galIO.unobserve(e.target);
              e.target._fill();
            }),
          { rootMargin: "300px" }
        );
      galIO.observe(box);
    }
    return box;
  }
  /** 작품 카드 늘어놓기 — 한 번에 24장씩, 아래로 내리면 이어서 */
  function show(ctx, list) {
    const g = ctx.grid;
    if (galIO) galIO.disconnect(); // 바뀌기 전 목록의 칸은 그만 지켜봄
    g.innerHTML = "";
    g.scrollTop = 0;
    ctx.shown = list;
    // 몇 장 늘어놓았는지는 화면의 카드 수로 셈 — 따로 세면 한 장 지울 때마다 다음 한 장이 건너뛰어 안 보였음
    const more = () => {
      const n = g.childElementCount;
      list.slice(n, n + 24).forEach((it, i) => {
        const c = U.el("button", "galItem");
        c.style.setProperty("--i", i);
        c.dataset.id = it.id;
        const dt = U.el("span", "galDate");
        dt.textContent = String(it.date || "");
        c.append(thumbCell(it), dt);
        c.addEventListener("click", (e) => {
          if (KP._ghostTap && KP._ghostTap(e, c)) return; // '지우기(꾹)'을 누르던 손가락을 뗀 것 — 그 자리의 다른 작품이 저절로 열리지 않게
          open(ctx, it);
        });
        g.appendChild(c);
      });
    };
    more();
    g.onscroll = () => {
      while (g.childElementCount < list.length && g.scrollTop + g.clientHeight > g.scrollHeight - 900) more();
    };
    g.onscroll();
  }
  /** 그림 한 장 출력
      - iPad/iPhone: 홈 화면 앱에서는 인쇄 창이 안 뜰 수 있어 공유 창을 띄움 → 거기서 '프린트' (또는 '이미지 저장')
      - 그 밖(안드로이드·PC): 브라우저 인쇄 창 (A4 가로, 그림만 한 장) */
  KP.printImg = async function (dataUrl, title) {
    const src = KP.safeImg(dataUrl);
    if (!src) return;
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    if (ios && navigator.share && navigator.canShare) {
      try {
        // data: 주소를 직접 바이트로 (fetch 는 보안 설정상 data: 를 못 씀)
        const [head, b64] = src.split(",");
        const bin = atob(b64);
        const u8 = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
        const blob = new Blob([u8], { type: head.slice(5, head.indexOf(";")) });
        const file = new File([blob], (title || "그림").replace(/[\\/:*?"<>|]/g, "") + ".jpg", { type: blob.type || "image/jpeg" });
        if (navigator.canShare({ files: [file] })) {
          KP.toast("🖨️ 아래 목록에서 '프린트'를 눌러 주세요");
          await navigator.share({ files: [file] });
          return;
        }
      } catch (e) {
        if (e && e.name === "AbortError") return; // 공유 창을 닫음
      }
    }
    KP.css("printImg", `
      #printArea{display:none}
      @media print{
        @page{size:A4 landscape;margin:10mm}
        html,body{background:#fff!important;height:auto!important;overflow:visible!important}
        body>*:not(#printArea){display:none!important}
        #printArea{display:flex!important;position:static;width:100%;height:180mm;align-items:center;justify-content:center}
        #printArea img{max-width:100%;max-height:100%;object-fit:contain}
      }`);
    let pa = document.getElementById("printArea");
    if (!pa) {
      pa = document.createElement("div");
      pa.id = "printArea";
      document.body.appendChild(pa);
    }
    pa.innerHTML = "";
    const im = new Image();
    im.alt = "";
    pa.appendChild(im);
    await new Promise((r) => {
      im.onload = im.onerror = r;
      im.src = src;
    });
    const t0 = document.title;
    if (title) document.title = title;
    const fin = () => {
      document.title = t0;
      pa.innerHTML = "";
      removeEventListener("afterprint", fin);
    };
    addEventListener("afterprint", fin);
    try {
      window.print();
    } catch (e) {
      fin();
      KP.toast("이 기기에서는 출력할 수 없어요");
    }
  };
  async function open(ctx, m) {
    KP.audio.sfx("open");
    const v = ctx.viewer;
    const tok = (ctx.viewTok = (ctx.viewTok || 0) + 1);
    const sess = ctx._session;
    const it = await KP.db.get("art", m.id); // 큰 그림은 여기서만 읽음
    if (!ctx._active || ctx._session !== sess || ctx.viewTok !== tok) return; // 읽는 사이에 나갔거나 다른 작품을 엶
    if (!it) return KP.toast("그림을 읽지 못했어요. 다시 눌러 주세요");
    v.innerHTML = "";
    const img = U.el("img", "viewImg");
    img.alt = "";
    img.src = KP.safeImg(it.img);
    // 옆 작품으로 넘기기
    const list = ctx.shown || [],
      at = list.indexOf(m);
    [[-1, "prev", "‹"], [1, "next", "›"]].forEach(([d, cls, ch]) => {
      const to = list[at + d];
      if (at < 0 || !to) return;
      const b = U.btn(ch, "viewNav " + cls);
      b.setAttribute("aria-label", d < 0 ? "앞 작품" : "다음 작품");
      b.addEventListener("click", () => open(ctx, to));
      v.appendChild(b);
    });
    const row = U.el("div", "viewRow");
    const bClose = U.btn(KP.Ef("↩️") + " 돌아가기", "btn");
    const bEdit = U.btn(KP.Ef("✏️") + " 이어 그리기", "btn primary");
    const bDel = U.btn(KP.Ef("🗑️") + " 지우기(꾹)", "btn danger");
    const bPrint = U.btn(KP.Ef("🖨️") + " 출력", "btn");
    const bPuz = U.btn(KP.Ef("🧩") + " 퍼즐로", "btn");
    bPuz.addEventListener("click", () => {
      KP.pendingPuzzle = it.id;
      KP.open("jigsaw");
    });
    bPrint.addEventListener("click", () => KP.printImg(it.img, "내 작품 " + String(it.date || "")));
    row.append(bClose, bEdit, bPuz, bPrint, bDel);
    v.append(img, row);
    v.classList.add("show");
    bClose.addEventListener("click", () => v.classList.remove("show"));
    bEdit.addEventListener("click", () => {
      KP.pendingDraw = it;
      KP.open("draw");
    });
    KP.hold(bDel, 1500, async () => {
      if ((await KP.db.del("art", it.id)) === false) return KP.toast("지우지 못했어요. 다시 해 주세요");
      KP.toast("지웠어요");
      if (!ctx._active || ctx._session !== sess) return; // 지우는 사이에 나감 — 새 화면은 건드리지 않음
      if (ctx.viewTok === tok) v.classList.remove("show"); // 그 사이 다른 작품을 열었으면 그대로 둠
      // 보던 자리 그대로, 그 카드만 뺌
      const i = ctx.items.indexOf(m);
      if (i >= 0) ctx.items.splice(i, 1);
      const j = list === ctx.items ? -1 : list.indexOf(m);
      if (j >= 0) list.splice(j, 1);
      if (list !== ctx.shown) return; // 그 사이 종류를 바꿔 봄
      const card = [...ctx.grid.children].find((c) => c.dataset.id === String(it.id));
      if (card) card.remove();
      if (list.length && ctx.grid.onscroll) ctx.grid.onscroll(); // 빈 자리만큼 이어서 채움
      if (!list.length) KP.GAMES.gallery.start(ctx);
    });
  }

  /* ---------------- 부모 설정 ---------------- */
  let panel = null;
  KP.openSettings = function () {
    if (panel) panel.remove();
    KP.voice.stop();
    const s = KP.settings.get();
    panel = U.el("div", "panel");
    const box = U.el("div", "panelBox");
    panel.appendChild(box);
    box.innerHTML = '<h2>' + KP.Ef("⚙️") + ' 부모 설정</h2>';
    const close = U.btn("✕", "panelClose");
    close.addEventListener("click", () => {
      panel.remove();
      panel = null;
      KP.renderHome();
    });
    box.appendChild(close);

    const sec = (title) => {
      const d = U.el("section", "pSec", "<h3>" + title + "</h3>");
      box.appendChild(d);
      return d;
    };

    // 저장 공간 문제가 있으면 맨 위에 알림
    const sFull = U.el("section", "pWarn");
    sFull.hidden = true;
    box.appendChild(sFull);
    KP.storage.state().then((st) => {
      if (!st.failAt && !st.low) return;
      const p = U.el("p", "");
      const d = st.failAt ? new Date(st.failAt + 9 * 3600e3) : null; // 한국 시간
      p.innerHTML =
        "<b>" + KP.Ef("⚠️") + (st.failAt ? " 저장하지 못한 것이 있어요" : " 저장 공간이 거의 찼어요") + "</b><br>" +
        (d ? d.getUTCMonth() + 1 + "월 " + d.getUTCDate() + "일에 그림이나 기록을 저장하지 못했어요. 기기 저장 공간이 모자랄 때 생겨요.<br>" : "") +
        "① 아래 '저장된 데이터'에서 백업을 내보낸 뒤 ② '작품 정리'로 오래된 그림을 지우거나, 기기에서 안 쓰는 앱·동영상을 지워 주세요.";
      sFull.appendChild(p);
      if (st.failAt) {
        const bOk = U.btn("확인했어요", "chip");
        bOk.addEventListener("click", () => {
          KP.storage.clear();
          sFull.hidden = true;
        });
        sFull.appendChild(bOk);
      }
      sFull.hidden = false;
    });

    // 소리
    const sSnd = sec("소리");
    [["sfx", "효과음"], ["music", "배경음악"], ["voice", "목소리 안내"]].forEach(([k, label]) => {
      const row = U.el("label", "pRow", "<span>" + label + "</span>");
      const r = U.el("input");
      r.type = "range";
      r.min = 0;
      r.max = 1;
      r.step = 0.05;
      r.value = s[k];
      r.addEventListener("input", () => KP.settings.set({ [k]: +r.value }));
      r.addEventListener("change", () => {
        if (k === "voice") KP.voice.say("목소리 크기예요");
        else if (k === "sfx") KP.audio.sfx("good");
      });
      row.appendChild(r);
      sSnd.appendChild(row);
    });
    const nRow = U.el("label", "pRow", "<span>자연스러운 목소리 쓰기 (미리 만든 음성)</span>");
    const nc = U.el("input");
    nc.type = "checkbox";
    nc.checked = s.natural;
    nc.addEventListener("change", () => KP.settings.set({ natural: nc.checked }));
    nRow.appendChild(nc);
    sSnd.appendChild(nRow);
    const nInfo = U.el("p", "pNote natInfo", "");
    const showN = async (extra) => {
      const r = await KP.voice.natReport();
      let t;
      if (r.stored >= r.total && r.total) t = "✅ 자연 음성 " + r.total + "개 모두 이 기기에 저장됨 — 인터넷 없어도 나와요.";
      else if (r.nocors && !r.stored) t = "🌐 자연 음성은 인터넷이 될 때만 나와요 (파일 서버가 기기 저장을 막음). 오프라인일 땐 기기 목소리.";
      else if (r.stored) t = "⏳ " + r.total + "개 중 " + r.stored + "개 저장됨" + (r.failed ? " · 못 받은 것 " + r.failed + "개" : "") + " — 아래 버튼을 다시 눌러 주세요.";
      else if (!r.online) t = "📴 인터넷이 꺼져 있어요. 연결한 뒤 아래 버튼을 눌러 주세요.";
      else t = "아직 받지 않았어요 (" + r.total + "개). 아래 버튼을 눌러 주세요.";
      nInfo.textContent = t + (extra ? " " + extra : "") + " 준비 안 된 문장은 기기 목소리로 읽어요.";
    };
    showN();
    sSnd.appendChild(nInfo);
    const bNat = U.btn(KP.Ef("⬇️") + " 지금 받아 두기 / 들어 보기", "chip");
    bNat.addEventListener("click", async () => {
      if (bNat.disabled) return;
      bNat.disabled = true;
      KP.audio.unlock();
      KP.voice.unlockEl && KP.voice.unlockEl();
      await KP.voice.prefetch((i, n) => (bNat.textContent = "받는 중… " + i + " / " + n));
      bNat.innerHTML = KP.Ef("⬇️") + " 지금 받아 두기 / 들어 보기";
      bNat.disabled = false;
      await showN();
      KP.voice.lastVia = "";
      await KP.voice.say("기역! 기차의 기!");
      const v = KP.voice.lastVia;
      showN(v === "natural" ? "▶ 방금 소리: 자연 음성 ✓" : v === "el" ? "▶ 방금 소리: 자연 음성 ✓ (인터넷으로 재생)" : v === "tts" ? "▶ 방금 소리: 기기 목소리 (자연 음성 아님)" : "▶ 소리 크기가 0이거나 소리가 꺼져 있어요.");
    });
    sSnd.appendChild(bNat);
    // 최근에 기기 목소리로 나온 말과 까닭 (어른용 — 원인을 가리는 데 씀)
    const wl = KP.voice.whyLog ? KP.voice.whyLog().slice(-8).reverse() : [];
    if (wl.length) {
      const WHYS = { none: "녹음이 없는 말", net: "아직 받는 중", disk: "저장돼 있지만 여는 데 오래 걸림", fail: "파일을 못 받음", off: "자연 음성 꺼 둠" };
      const d = U.el("details", "pNote whyBox", "<summary>최근 기기 목소리로 나온 말 " + wl.length + "개 보기</summary>");
      wl.forEach((w) => {
        const li = U.el("p", "whyRow", "");
        li.textContent = "“" + w.t + "” — " + (WHYS[w.r] || w.r);
        d.appendChild(li);
      });
      sSnd.appendChild(d);
    }
    const vName = KP.voice.koName();
    sSnd.appendChild(U.el("p", "pNote", vName ? "사용 중인 목소리: " + vName : "이 기기에서 한국어 음성을 찾지 못했어요. 기기 설정 > 손쉬운 사용 > 음성 콘텐츠에서 한국어 음성을 내려받으면 안내 목소리가 나와요."));

    // 시간
    const sTime = sec("하루 사용 시간");
    const tRow = U.el("div", "pChips");
    [0, 10, 20, 30, 45, 60].forEach((m) => {
      const c = U.btn(m ? m + "분" : "제한 없음", "chip" + (s.timer === m ? " sel" : ""));
      c.addEventListener("click", () => {
        KP.settings.set({ timer: m });
        U.$$(".chip", tRow).forEach((x) => x.classList.remove("sel"));
        c.classList.add("sel");
      });
      tRow.appendChild(c);
    });
    sTime.appendChild(tRow);
    const u = KP.usage();
    sTime.appendChild(U.el("p", "pNote", "오늘 사용: " + Math.floor(u.s / 60) + "분. 5분 전·1분 전에 미리 알려 주고, 시간이 되면 하던 판을 마치고 '오늘은 여기까지' 화면으로 잠겨요. 더 놀게 하려면 그 화면에서 어른 확인(비밀번호 또는 오늘 날짜 8자리)을 해요."));
    // 이번만 타이머
    const sSess = sec("이번만 타이머 (지금부터)");
    const sRow = U.el("div", "pChips");
    const sNote = U.el("p", "pNote");
    const drawSess = () => {
      const su = KP.session.until();
      const left = su ? Math.max(0, Math.ceil((su - Date.now()) / 60000)) : 0;
      sNote.textContent = su ? "켜짐: 약 " + left + "분 뒤 잠겨요. (앱을 껐다 켜도 유지)" : "꺼짐. 아이에게 건네기 전에 눌러 두면 그 시간이 지나 잠겨요.";
    };
    [10, 15, 20, 30, 45].forEach((m) => {
      const c = U.btn(m + "분", "chip");
      c.addEventListener("click", () => {
        KP.session.start(m);
        KP.toast("지금부터 " + m + "분 타이머를 켰어요");
        drawSess();
      });
      sRow.appendChild(c);
    });
    const cOff = U.btn("끄기", "chip");
    cOff.addEventListener("click", () => {
      KP.session.stop();
      KP.toast("이번만 타이머를 껐어요");
      drawSess();
    });
    sRow.appendChild(cOff);
    sSess.append(sRow, sNote);
    drawSess();

    // 힌트
    const sHint = sec("도움말");
    const hRow = U.el("label", "pRow", "<span>멈춰 있으면 손가락 힌트 보여주기</span>");
    const hc = U.el("input");
    hc.type = "checkbox";
    hc.checked = s.hints;
    hc.addEventListener("change", () => KP.settings.set({ hints: hc.checked }));
    hRow.appendChild(hc);
    sHint.appendChild(hRow);

    // 게임 잠금
    const sLock = sec("게임 잠금");
    const lRow = U.el("label", "pRow", "<span>아래에서 고른 카테고리 잠그기 (어른 확인·열쇠 별·문지기 퀴즈로 열어요)</span>");
    const lc = U.el("input");
    lc.type = "checkbox";
    lc.checked = s.lock;
    lc.addEventListener("change", () => KP.settings.set({ lock: lc.checked }));
    lRow.appendChild(lc);
    sLock.appendChild(lRow);
    const lChips = U.el("div", "pChips");
    KP.CATS.forEach((c) => {
      const on = () => KP.settings.get().lockCats.includes(c.id);
      const b = U.btn((on() ? "🔒 " : "🔓 ") + c.name, "chip" + (on() ? " sel" : ""));
      b.addEventListener("click", () => {
        const cur = KP.settings.get().lockCats.slice();
        const i = cur.indexOf(c.id);
        if (i >= 0) cur.splice(i, 1);
        else cur.push(c.id);
        KP.settings.set({ lockCats: cur });
        b.classList.toggle("sel", on());
        b.textContent = (on() ? "🔒 " : "🔓 ") + c.name;
      });
      lChips.appendChild(b);
    });
    sLock.appendChild(lChips);
    // 열쇠 별 모으기
    const sEarn = sec(KP.Ef("🔑") + " 열쇠 별 모으기");
    const eRow = U.el("label", "pRow", "<span>잠그지 않은 놀이(공부 놀이)에서 한 번에 맞히면 별 — 별을 다 모으면 아이가 문을 열어요</span>");
    const ec = U.el("input");
    ec.type = "checkbox";
    ec.checked = s.earnOn;
    ec.addEventListener("change", () => {
      KP.settings.set({ earnOn: ec.checked });
      KP.earn.render();
    });
    eRow.appendChild(ec);
    sEarn.appendChild(eRow);
    const eChips = (label, key, vals, fmt) => {
      const row = U.el("div", "pChips");
      row.appendChild(U.el("span", "pNote", label));
      vals.forEach((v) => {
        const c = U.btn(fmt(v), "chip" + (KP.settings.get()[key] === v ? " sel" : ""));
        c.addEventListener("click", () => {
          KP.settings.set({ [key]: v });
          U.$$(".chip", row).forEach((x) => x.classList.remove("sel"));
          c.classList.add("sel");
          KP.earn.render();
          drawEarn();
        });
        row.appendChild(c);
      });
      sEarn.appendChild(row);
    };
    eChips("필요한 별", "earnStars", [3, 5, 7], (v) => v + "개");
    eChips("열리는 시간", "earnMin", [10, 15, 20], (v) => v + "분");
    eChips("하루 최대", "earnCapMin", [30, 45, 60, 0], (v) => (v ? v + "분" : "제한 없음"));
    eChips("같은 놀이 별", "earnPerGame", [2, 3, 5], (v) => "하루 " + v + "개");
    const oRow = U.el("label", "pRow", "<span>끝날 때 '한 번만 더' 버튼 (하루 1번, 2분)</span>");
    const oc = U.el("input");
    oc.type = "checkbox";
    oc.checked = s.oneMore;
    oc.addEventListener("change", () => KP.settings.set({ oneMore: oc.checked }));
    oRow.appendChild(oc);
    sEarn.appendChild(oRow);
    const eNote = U.el("p", "pNote");
    const drawEarn = () => {
      const es = KP.earn.state(),
        c = KP.settings.get();
      const per = Object.entries(es.per)
        .map(([id, n]) => (KP.GAMES[id] ? KP.GAMES[id].name : id) + " " + n)
        .join(", ");
      eNote.textContent =
        "오늘: 별 " + es.stars + "/" + c.earnStars + " · 별로 연 시간 " + es.used + "분" + (c.earnCapMin ? "/" + c.earnCapMin + "분" : "") + (per ? " · 놀이별 " + per : "") +
        ". 틀렸다가 맞힌 문제, 6초 안에 연달아 맞힌 문제, 같은 놀이 상한을 넘긴 판은 별을 주지 않아요. 오늘의 도전 놀이는 별 2개.";
    };
    drawEarn();
    sEarn.appendChild(eNote);
    const eAct = U.el("div", "pChips");
    const bGift = U.btn(KP.Ef("⭐") + " 별 하나 선물", "chip");
    bGift.addEventListener("click", () => {
      KP.earn.gift(1);
      KP.toast("별 하나를 선물했어요");
      drawEarn();
    });
    const b30 = U.btn(KP.Ef("⏰") + " 지금 30분 열기", "chip");
    b30.addEventListener("click", () => {
      KP.gate.unlockFor(30, "adult");
      KP.toast("30분 동안 열었어요");
      KP.earn.render();
    });
    eAct.append(bGift, b30);
    sEarn.appendChild(eAct);
    // 아이용 문지기 퀴즈
    const kRow = U.el("label", "pRow", "<span>아이가 문제를 맞히면 잠시 열기 (문지기 퀴즈)</span>");
    const kc = U.el("input");
    kc.type = "checkbox";
    kc.checked = s.kidGate;
    kc.addEventListener("change", () => KP.settings.set({ kidGate: kc.checked }));
    kRow.appendChild(kc);
    sLock.appendChild(kRow);
    const chipRow = (label, key, vals, fmt) => {
      const row = U.el("div", "pChips");
      row.appendChild(U.el("span", "pNote", label));
      vals.forEach((v) => {
        const c = U.btn(fmt(v), "chip" + (KP.settings.get()[key] === v ? " sel" : ""));
        c.addEventListener("click", () => {
          KP.settings.set({ [key]: v });
          U.$$(".chip", row).forEach((x) => x.classList.remove("sel"));
          c.classList.add("sel");
        });
        row.appendChild(c);
      });
      sLock.appendChild(row);
    };
    chipRow("맞힐 문제", "kidQ", [2, 3, 5], (v) => v + "개");
    chipRow("열리는 시간", "kidMin", [10, 20, 30], (v) => v + "분");
    chipRow("하루 횟수", "kidQuizMax", [1, 2, 3], (v) => v + "번");
    sLock.appendChild(U.el("p", "pNote", "문지기 퀴즈는 한글 자음·모음, 숫자(1~20), 알파벳을 소리로 묻고, 한 번에 맞힌 문제만 세요. 보기가 3개라 아무거나 눌러도 통과될 수 있어서 기본으로 꺼 두었어요(열쇠 별 모으기 권장). 시간이 끝나면 이번 판을 마치고 홈으로 나와요."));
    const bRelock = U.btn("지금 다시 잠그기", "chip");
    bRelock.addEventListener("click", () => {
      KP.gate.relock();
      KP.toast("다시 잠갔어요");
    });
    sLock.appendChild(U.el("p", "pNote", "어른이 열 때(비밀번호 또는 오늘 날짜 8자리, 한국 시간) '30분만' 또는 '오늘 계속'을 고를 수 있어요. 공부 놀이처럼 잠그지 않은 카테고리는 바로 들어갈 수 있어요."));
    sLock.appendChild(bRelock);

    // 부모 비밀번호
    const sPin = sec(KP.Ef("🔐") + " 부모 비밀번호");
    const pinNote = U.el("p", "pNote");
    const drawPin = () =>
      (pinNote.textContent = KP.settings.get().pin
        ? "켜짐: 잠금·설정을 열 때 비밀번호 4자리를 물어요. 잊으면 입력판의 '잊었어요'를 5초 꾹 → 오늘 날짜로 열 수 있어요."
        : "꺼짐: 지금은 오늘 날짜 8자리로 열어요. 아이가 숫자·날짜를 읽기 시작하면 비밀번호를 정해 주세요.");
    const pinRow = U.el("div", "pChips");
    const pinIn = U.el("input", "pinIn");
    pinIn.type = "password";
    pinIn.inputMode = "numeric";
    pinIn.maxLength = 4;
    pinIn.placeholder = "숫자 4자리";
    pinIn.autocomplete = "off";
    const bPin = U.btn("저장", "chip");
    bPin.addEventListener("click", () => {
      const v = pinIn.value.trim();
      if (!/^\d{4}$/.test(v)) return KP.toast("숫자 4자리를 넣어 주세요");
      if (/^(\d)\1{3}$/.test(v) || "0123456789".includes(v) || "9876543210".includes(v)) return KP.toast("너무 쉬운 번호예요 (1111, 1234 같은 번호)");
      KP.settings.set({ pin: v });
      pinIn.value = "";
      KP.toast("비밀번호를 정했어요");
      drawPin();
    });
    const bPinOff = U.btn("지우기(날짜로)", "chip");
    bPinOff.addEventListener("click", () => {
      KP.settings.set({ pin: "" });
      KP.toast("오늘 날짜로 여는 방식으로 돌아갔어요");
      drawPin();
    });
    pinRow.append(pinIn, bPin, bPinOff);
    sPin.append(pinRow, pinNote);
    drawPin();

    // 아이 이름 (칭찬할 때 "동훈아, 최고!") — 기기에만 저장
    const sName = sec(KP.Ef("🧒") + " 아이 이름");
    const nameNote = U.el("p", "pNote");
    const drawName = () => {
      nameNote.textContent = KP.kid.name()
        ? "칭찬할 때 '" + KP.kid.call() + ", 최고!'처럼 불러요." + (KP.kid.voice() ? "" : " 이름은 기기 목소리로 불러요.")
        : "비어 있으면 이름 없이 칭찬해요. 이름은 이 기기에만 저장돼요.";
    };
    const nameRow = U.el("div", "pChips");
    const nameIn = U.el("input", "pinIn textIn");
    nameIn.maxLength = 8;
    nameIn.placeholder = "예: 동훈";
    nameIn.dataset.k = "kidName"; // 내 이름 쓰기 놀이가 이 칸으로 바로 데려옴
    nameIn.autocomplete = "off";
    nameIn.value = KP.kid.name();
    const bName = U.btn("저장", "chip");
    bName.addEventListener("click", () => {
      const v = nameIn.value.replace(/[^\p{L}\p{N}]/gu, "").slice(0, 8);
      // 이름을 바꾸면 코드로 넣었던 예전 이름 음성은 맞지 않으므로 지움
      KP.settings.set({ kidName: v, kidVoice: v === KP.kid.name() ? KP.settings.get().kidVoice : null });
      nameIn.value = v;
      KP.toast(v ? "이름을 넣었어요" : "이름을 지웠어요");
      if (v) KP.voice.say("{부름} 반가워!");
      drawName();
    });
    nameRow.append(nameIn, bName);
    sName.append(nameRow, nameNote);
    drawName();

    // 앱 밖으로 못 나가게 하기 (기기 기능)
    const sPinApp = sec(KP.Ef("📌") + " 앱 밖으로 못 나가게 하기");
    sPinApp.appendChild(
      U.el(
        "p",
        "pNote",
        "놀이터 안의 잠금·시간 제한은 이 앱 안에서만 지켜져요. 아이가 다른 앱으로 나가지 못하게 하려면 기기 기능을 함께 쓰세요.<br>" +
          "<b>아이패드·아이폰 – 사용법 유도</b>: 설정 → 손쉬운 사용 → 사용법 유도 켜기(암호 설정) → 놀이터를 연 뒤 측면(또는 홈) 버튼을 세 번 누르고 '시작'. 끝낼 때도 세 번 누르고 암호.<br>" +
          "<b>안드로이드 – 앱 고정</b>: 설정 → 보안(또는 생체 인식 및 보안) → 기타 보안 설정 → 앱 고정 켜기 → 최근 앱 화면에서 놀이터 아이콘을 눌러 '이 앱 고정'.<br>" +
          "<small>기기와 버전에 따라 메뉴 이름이 조금 다를 수 있어요.</small>"
      )
    );
    // 전체 화면 (브라우저로 열었을 때만 — 설치한 앱은 이미 전체 화면)
    const de = document.documentElement;
    if (!U.isApp() && (de.requestFullscreen || de.webkitRequestFullscreen)) {
      const bFs = U.btn(KP.Ef("📺") + " 전체 화면 켜기/끄기", "chip");
      bFs.addEventListener("click", () => {
        try {
          if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
          else (de.requestFullscreen || de.webkitRequestFullscreen).call(de);
        } catch (e) {}
      });
      sPinApp.appendChild(bFs);
    }

    // 게임 보이기
    const sGames = sec("보여줄 놀이 고르기");
    KP.CATS.forEach((c) => {
      sGames.appendChild(U.el("h4", "", KP.Ef(c.icon) + " " + c.name));
      const wrap = U.el("div", "pGames");
      KP.ORDER.filter((id) => KP.GAMES[id].cat === c.id).forEach((id) => {
        const g = KP.GAMES[id];
        const b = U.btn(KP.Ef(g.icon) + "<span>" + g.name + "</span>", "pGame" + (s.hidden[id] ? " off" : ""));
        b.addEventListener("click", () => {
          const h = Object.assign({}, KP.settings.get().hidden);
          if (h[id]) delete h[id];
          else h[id] = true;
          KP.settings.set({ hidden: h });
          b.classList.toggle("off", !!h[id]);
        });
        wrap.appendChild(b);
      });
      sGames.appendChild(wrap);
    });

    // 데이터
    const sData = sec("저장된 데이터");
    const info = U.el("p", "pNote", "계산 중…");
    sData.appendChild(info);
    const PHOTO = ["jigsaw", "me", "wipe"]; // 어른이 등록한 사진 (그리다 만 그림 등은 빼고 셈)
    Promise.all([KP.works.metas().catch(() => []), KP.db.all("photos"), KP.storage.state()]).then(([a, p, st]) => {
      const zoo = a.filter((x) => x.kind === "zoo").length;
      const mb = (n) => (n >= 1073741824 ? (n / 1073741824).toFixed(1) + "GB" : Math.round(n / 1048576) + "MB");
      info.innerHTML =
        "스티커 " + KP.stickers.count() + "개 · 그림 작품 " + (a.length - zoo) + "개 · 동물원 친구 " + zoo + "마리 · 등록 사진 " + p.filter((x) => PHOTO.includes(x.kind)).length + "장" +
        (st.quota ? "<br>앱이 쓰는 공간 약 " + mb(st.usage) + " (이 기기에서 쓸 수 있는 공간 약 " + mb(st.quota) + ")" : "") +
        "<br>모든 기록은 이 기기 안에만 저장돼요. 기기를 바꾸거나 앱을 지우기 전에는 백업 파일을 내보내 두세요." +
        "<br>백업 파일에는 등록한 사진과 그림이 들어 있으니, 믿을 수 있는 곳에만 보관하세요." +
        (KP.u.isApp() ? "" : "<br><b>홈 화면에 추가한 앱으로 쓰면 기록이 더 안전하게 남아요.</b> (Safari 탭으로만 쓰다가 오래 안 열면 기기가 기록을 지울 수 있어요)");
    });
    const dRow = U.el("div", "pChips");
    const bExp = U.btn(KP.Ef("💾") + " 백업 내보내기", "chip");
    const bImp = U.btn(KP.Ef("📂") + " 백업 불러오기", "chip");
    const bReset = U.btn(KP.Ef("🔄") + " 단계·스티커 초기화(꾹)", "chip danger");
    bExp.addEventListener("click", async () => {
      if ((await KP.backup.export()) === false) KP.toast("작품을 읽지 못해 백업을 만들지 못했어요. 다시 해 주세요");
    });
    bImp.addEventListener("click", async () => {
      const r = await KP.backup.import();
      if (r === null) return; // 취소
      if (!r) return KP.toast("불러오지 못했어요 (아이 놀이터 백업 파일이 맞는지 확인해 주세요)");
      // 일부를 저장하지 못했으면 그대로 알림 (예전엔 실패해도 '불러왔어요')
      KP.toast(r.fail ? "불러왔지만 " + r.fail + "개는 저장하지 못했어요. 기기 저장공간을 확인해 주세요" : "백업을 불러왔어요");
      setTimeout(() => location.reload(), r.fail ? 2500 : 900);
    });
    KP.hold(bReset, 2000, () => {
      KP.store.keys().filter((k) => k.startsWith("lv:") || k.startsWith("rp:lvl:") || k === "rp:lvMode" || k === "stickers" || k === "winCount").forEach((k) => KP.store.del(k));
      KP.toast("초기화했어요");
    });
    const bZoo = U.btn(KP.Ef("🦁") + " 동물원 정리", "chip");
    const bArt = U.btn(KP.Ef("🖼️") + " 작품 정리", "chip");
    dRow.append(bExp, bImp, bReset, bArt, bZoo);
    sData.appendChild(dRow);

    // 작품 정리: 그림·이름표가 많이 쌓였을 때 여러 장 골라 한꺼번에 지우기 (아이 화면은 한 장씩만)
    const aBox = U.el("div", "zClean");
    sData.appendChild(aBox);
    let aBusy = false;
    bArt.addEventListener("click", async () => {
      if (aBusy) return;
      if (aBox.childElementCount) return (aBox.innerHTML = ""); // 다시 누르면 닫기
      aBusy = true;
      const list = (await KP.works.metas().catch(() => [])).filter((x) => x.kind !== "zoo");
      aBusy = false;
      const sel = new Set();
      aBox.appendChild(U.el("p", "pNote", "작품 " + list.length + "개. 오래된 작품이 앞에 있어요. 지운 작품은 되돌릴 수 없으니 먼저 백업을 내보내 두세요."));
      const row = U.el("div", "pChips");
      const bOld = U.btn("오래된 20개 고르기", "chip");
      const bNone = U.btn("고르기 취소", "chip");
      const bDel = U.btn("", "chip danger");
      const grid = U.el("div", "zcGrid");
      const cards = new Map();
      const draw = () => {
        cards.forEach((c, id) => c.classList.toggle("sel", sel.has(id)));
        bDel.innerHTML = KP.Ef("🗑️") + " 고른 " + sel.size + "개 영구 지우기(꾹)";
      };
      list.forEach((m) => {
        const c = U.btn("", "zcCard");
        const cap = document.createElement("span");
        cap.textContent = m.date.slice(0, 12);
        c.append(thumbCell(m), cap);
        c.addEventListener("click", () => {
          sel.has(m.id) ? sel.delete(m.id) : sel.add(m.id);
          draw();
        });
        cards.set(m.id, c);
        grid.appendChild(c);
      });
      bOld.addEventListener("click", () => {
        [...cards.keys()].filter((id) => !sel.has(id)).slice(0, 20).forEach((id) => sel.add(id));
        draw();
      });
      bNone.addEventListener("click", () => {
        sel.clear();
        draw();
      });
      KP.hold(bDel, 2000, async () => {
        if (!sel.size) return KP.toast("지울 작품을 먼저 골라 주세요");
        let ok = 0,
          fail = 0;
        for (const id of [...sel]) {
          if ((await KP.db.del("art", id)) === false) fail++;
          else {
            ok++;
            sel.delete(id);
            cards.get(id).remove();
            cards.delete(id);
          }
        }
        KP.toast(ok + "개를 지웠어요" + (fail ? " · " + fail + "개는 못 지웠어요" : ""));
        draw();
      });
      row.append(bOld, bNone, bDel);
      aBox.append(row, grid);
      draw();
    });

    // 동물원 정리 (부모만 — 아이 화면에는 영구 지우기가 없음): 여러 마리 골라 이 기기에서 영구 삭제
    const zBox = U.el("div", "zClean");
    sData.appendChild(zBox);
    KP.css("zooClean", `
      .zClean{margin-top:10px}
      .zcGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px;max-height:46vh;overflow-y:auto;padding:4px}
      .zcCard{position:relative;border-radius:14px;border:3px solid #e3e7f5;background:#fff;padding:4px 2px 2px;font-size:12px;color:#5a6488;display:flex;flex-direction:column;align-items:center}
      .zcCard svg{width:100%;height:auto;aspect-ratio:200/170;display:block;overflow:visible}
      .zcCard .zDollTh{width:100%;height:auto;aspect-ratio:200/170;object-fit:contain;display:block}
      .zcCard.sel{border-color:#e5484d;background:#ffecec}
      .zcCard.sel::after{content:"✔";position:absolute;right:4px;top:2px;color:#e5484d;font-size:20px}
    `);
    let zLoading = false;
    bZoo.addEventListener("click", async () => {
      if (zLoading) return; // 불러오는 중 다시 누르면 무시
      if (zBox.childElementCount) return (zBox.innerHTML = ""); // 다시 누르면 닫기
      const sizeOf = (x) => {
        try {
          return JSON.stringify(x).length;
        } catch (e) {
          return 0;
        }
      };
      const sel = new Set();
      const draw = async () => {
        zLoading = true;
        const list = (await KP.works.ofKind("zoo")).sort((a, b) => (a.t || 0) - (b.t || 0));
        zLoading = false;
        const total = list.reduce((n, x) => n + sizeOf(x), 0);
        const rest = list.filter((x) => x.rest).length;
        zBox.innerHTML = "";
        zBox.appendChild(
          U.el("p", "pNote", "동물원 친구 " + list.length + "마리 (노는 중 " + (list.length - rest) + " · 쉬는 중 " + rest + ") · 약 " + (total / 1048576).toFixed(1) + "MB<br>오래된 친구가 앞에 있어요. 지운 친구는 되돌릴 수 없어요(백업 파일에는 남아 있어요).")
        );
        const grid = U.el("div", "zcGrid");
        list.forEach((x) => {
          const c = U.btn(KP.zooThumb ? KP.zooThumb(x) : "", "zcCard" + (sel.has(x.id) ? " sel" : ""));
          // 날짜는 글자로만 (백업 파일로 들어온 값이 화면 코드로 해석되지 않게)
          const cap = document.createElement("span");
          cap.textContent = String(x.date || "").slice(0, 12) + (x.rest ? " 💤" : "") + (x.fav ? " 👑" : "");
          c.appendChild(cap);
          c.addEventListener("click", () => {
            sel.has(x.id) ? sel.delete(x.id) : sel.add(x.id);
            c.classList.toggle("sel", sel.has(x.id));
            bDel.innerHTML = KP.Ef("🗑️") + " 고른 " + sel.size + "마리 영구 지우기(꾹)";
          });
          grid.appendChild(c);
        });
        const row = U.el("div", "pChips");
        const bRest = U.btn("쉬는 친구 모두 고르기", "chip");
        bRest.addEventListener("click", () => {
          list.filter((x) => x.rest && !x.fav).forEach((x) => sel.add(x.id));
          draw();
        });
        const bNone = U.btn("고르기 취소", "chip");
        bNone.addEventListener("click", () => {
          sel.clear();
          draw();
        });
        const bDel = U.btn(KP.Ef("🗑️") + " 고른 " + sel.size + "마리 영구 지우기(꾹)", "chip danger");
        KP.hold(bDel, 2000, async () => {
          if (!sel.size) return KP.toast("지울 친구를 먼저 골라 주세요");
          let ok = 0,
            fail = 0;
          for (const id of [...sel]) {
            // 성공하면 undefined, 실패하면 false — 실패를 성공으로 보면 지운 친구가 다시 나타남
            if ((await KP.db.del("art", id)) === false) fail++;
            else {
              ok++;
              sel.delete(id);
            }
          }
          KP.toast(ok + "마리를 지웠어요" + (fail ? " · " + fail + "마리는 못 지웠어요" : ""));
          draw();
        });
        row.append(bRest, bNone, bDel);
        zBox.append(row, grid);
      };
      draw();
    });

    // 오류 기록: 최근에 난 문제 (어떤 놀이에서 언제) — 고칠 사람에게 보내기 쉽게
    const errs = KP.errLog.all().slice().reverse();
    if (errs.length) {
      const sErr = sec(KP.Ef("🩹") + " 오류 기록");
      sErr.appendChild(U.el("p", "pNote", "놀이 중에 난 문제예요. 아이가 노는 데 지장이 없었다면 그냥 두셔도 돼요. 같은 놀이가 자꾸 멈추면 '복사'해서 보내 주세요."));
      const day = (t) => new Date((+t || 0) + 9 * 3600e3).toISOString().slice(5, 16).replace("T", " "); // 한국 시간
      const lines = errs.map((x) => day(x.t) + " · " + ((KP.GAMES[x.game] || {}).name || "앱") + " · " + String(x.msg).slice(0, 60) + (x.n > 1 ? " (" + x.n + "번)" : "") + (x.v ? " · v" + String(x.v).slice(0, 10) : ""));
      const ul = U.el("div", "pErr");
      lines.forEach((l) => {
        const d = U.el("div", "");
        d.textContent = l;
        ul.appendChild(d);
      });
      const row = U.el("div", "pChips");
      const bC = U.btn(KP.Ef("📋") + " 복사", "chip");
      bC.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(lines.join("\n"));
          KP.toast("복사했어요. 메신저 등에 붙여 넣어 보내 주세요");
        } catch (e) {
          KP.toast("글자를 길게 눌러 복사해 주세요");
        }
      });
      const bX = U.btn(KP.Ef("🧹") + " 기록 지우기", "chip");
      bX.addEventListener("click", () => {
        KP.errLog.clear();
        sErr.remove();
      });
      row.append(bC, bX);
      sErr.append(ul, row);
    }

    // 사용 통계 (익명) — 놀이 보완용
    if (KP.stats) {
      const sSt = sec(KP.Ef("📊") + " 사용 통계");
      const stRow = U.el("label", "pRow", "<span>어떤 놀이를 얼마나 하는지 익명으로 보내기 (놀이를 고치는 데 써요)</span>");
      const sc = U.el("input");
      sc.type = "checkbox";
      sc.checked = s.stats !== false;
      stRow.appendChild(sc);
      const stNote = U.el("p", "pNote", "");
      const drawSt = () => {
        stNote.textContent = (KP.STATS_URL ? "" : "(아직 받는 서버가 없어 보내지 않아요) ") + (sc.checked
          ? "보내는 것: 앱 켬·놀이 열기·머문 시간·이김·틀림·단계·문 열기(방법·분)·오류·설정을 바꾼 것(시간 제한·잠금 등 10가지의 값)·기기 종류·화면 크기·언어·앱 버전·이름을 넣었는지(넣었다/안 넣었다만)·기기번호(무작위). 안 보내는 것: 이름 글자·사진·작품·소리·위치. 기기번호 " + KP.stats.dev().slice(0, 6) + "… · 보낼 기록 " + KP.stats.pending() + "개"
          : "꺼져 있어요. 모아 둔 기록도 지웠어요.");
      };
      sc.addEventListener("change", () => (KP.settings.set({ stats: sc.checked }), drawSt()));
      drawSt();
      sSt.append(stRow, stNote);
    }

    // 렉 측정 (실제 기기에서 어느 놀이가 버벅이는지 기록)
    if (KP.perf) {
      const sPerf = sec(KP.Ef("📈") + " 렉 측정");
      const pRow = U.el("label", "pRow", "<span>측정 켜기 (아이가 노는 동안 화면마다 기록)</span>");
      const pc = U.el("input");
      pc.type = "checkbox";
      pc.checked = KP.perf.on();
      const bRow = U.el("label", "pRow", "<span>왼쪽 아래에 초당 장수 보이기</span>");
      const bc = U.el("input");
      bc.type = "checkbox";
      bc.checked = KP.perf.badge();
      pc.addEventListener("change", () => (KP.perf.set(pc.checked), drawPerf()));
      bc.addEventListener("change", () => KP.perf.setBadge(bc.checked));
      pRow.appendChild(pc);
      bRow.appendChild(bc);
      const pNote = U.el("p", "pNote", "");
      const pTbl = U.el("div", "perfTbl");
      KP.css("perfTbl", `.perfTbl{max-height:40vh;overflow:auto;margin-top:6px}.perfTbl table{border-collapse:collapse;font-size:13px;width:100%}.perfTbl th,.perfTbl td{padding:4px 6px;border-bottom:1px solid #eef0f7;text-align:right;white-space:nowrap}.perfTbl th:first-child,.perfTbl td:first-child{text-align:left;white-space:normal}.perfTbl .bad{color:#e5484d;font-weight:700}.perfTbl .mid{color:#d58a00;font-weight:700}`);
      const drawPerf = () => {
        const rows = KP.perf.rows(), gs = KP.perf.groups();
        pNote.textContent = KP.perf.on()
          ? "켜져 있어요. 평소처럼 놀게 한 뒤 여기서 확인하세요. 초당 장수는 60이 가장 부드럽고, 30 아래면 버벅여 보여요. 5초 넘게 본 화면만 나와요."
          : "꺼져 있어요. 켜 두면 기록만 하고 놀이에는 영향이 거의 없어요.";
        const cls = (f) => (f < 30 ? "bad" : f < 50 ? "mid" : "");
        const esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
        pTbl.innerHTML = rows.length
          ? "<table><tr><th>화면</th><th>초당 장수</th><th>끊김%</th><th>멈춤</th><th>본 시간</th></tr>" +
            rows.map((r) => `<tr><td>${esc(r.name)}</td><td class="${cls(r.fps)}">${r.fps}</td><td>${r.jank}</td><td>${r.freeze}</td><td>${r.sec}초</td></tr>`).join("") +
            "</table>" +
            (gs.length ? "<table style='margin-top:8px'><tr><th>앱을 연 뒤 놀이 수</th><th>초당 장수</th><th>끊김%</th></tr>" + gs.map((g) => `<tr><td>${g.k}</td><td class="${cls(g.fps)}">${g.fps}</td><td>${g.jank}</td></tr>`).join("") + "</table>" : "")
          : "";
      };
      const pBtns = U.el("div", "pChips");
      const bCopy = U.btn(KP.Ef("📋") + " 결과 복사", "chip");
      const bClr = U.btn(KP.Ef("🧹") + " 기록 지우기(꾹)", "chip danger");
      const pOut = U.el("textarea", "");
      pOut.readOnly = true;
      pOut.style.cssText = "display:none;width:100%;height:120px;font-size:11px;margin-top:6px";
      bCopy.addEventListener("click", async () => {
        const t = KP.perf.report();
        try {
          await navigator.clipboard.writeText(t);
          KP.toast("복사했어요. 메신저 등에 붙여 넣어 보내 주세요");
        } catch (e) {
          // 복사가 막힌 기기: 글자를 보여 주고 직접 길게 눌러 복사
          pOut.style.display = "block";
          pOut.value = t;
          pOut.select();
          KP.toast("아래 글자를 길게 눌러 복사해 주세요");
        }
      });
      KP.hold(bClr, 1500, () => {
        KP.perf.clear();
        drawPerf();
        KP.toast("기록을 지웠어요");
      });
      pBtns.append(bCopy, bClr);
      sPerf.append(pRow, bRow, pNote, pTbl, pBtns, pOut);
      drawPerf();
    }

    // 버전 · 새 버전 확인 (저장 공간이 모자라 업데이트가 멈췄으면 알림)
    const vBox = U.el("div", "pVerBox");
    vBox.appendChild(U.el("p", "pVer", "아이 놀이터 · 버전 " + (KP.VERSION || "dev")));
    if (KP.store.get("upd:full", false)) vBox.appendChild(U.el("p", "pVerWarn", "저장 공간이 모자라 새 버전을 받지 못했어요. 기기의 사진·앱을 조금 정리하면 저절로 이어 받아요."));
    if (KP.offlineReport) {
      const oMsg = U.el("p", "pVerMsg", "");
      vBox.appendChild(oMsg);
      KP.offlineReport().then((r) => {
        if (!r.app) return (oMsg.textContent = "📶 인터넷 없이 쓰기: 아직 준비 중이에요 (와이파이에서 잠시 켜 두세요)");
        const vAll = r.voiceAll && r.voice >= r.voiceAll;
        const appOk = !r.appAll || r.app >= r.appAll - 5; // 그림 몇 개 빠진 것은 쓸 때 받음
        oMsg.textContent = (vAll && appOk ? "✅" : "📴") + " 인터넷 없이 쓰기: " + (appOk ? "놀이·그림 준비됨" : "놀이·그림 " + r.app + " / " + r.appAll + " (와이파이에서 다시 켜면 채워져요)") + " · 목소리 " + r.voice + " / " + r.voiceAll + (vAll ? "" : " (모자란 말은 기기 목소리 — 소리 설정에서 받아 둘 수 있어요)");
      });
    }
    if (KP.checkUpdate) {
      const vMsg = U.el("p", "pVerMsg", "");
      const bUp = U.btn("새 버전 확인", "btn small");
      let busy = false;
      bUp.addEventListener("click", async () => {
        if (busy) return;
        busy = true;
        vMsg.textContent = "확인하는 중…";
        vMsg.textContent = await KP.checkUpdate();
        busy = false;
      });
      vBox.append(bUp, vMsg);
    }
    if (KP.showNews && (KP.NEWS_LOG || []).length) {
      const bNews = U.btn(KP.Ef("📰") + " 업데이트 소식", "btn");
      bNews.addEventListener("click", () => KP.showNews());
      vBox.appendChild(bNews);
    }
    box.appendChild(vBox);
    document.body.appendChild(panel);
  };
})(window.KP);
