/* =====================================================================
   그림(일러스트) — 이모지 문자를 통일된 Fluent 일러스트 SVG로 그린다.
   KP.EMAP 은 빌드 도구(tools/build.js)가 js/gen/emoji-map.js 로 생성.
   지도에 없는 문자는 기기 이모지 글자로 대체 표시된다.
===================================================================== */
"use strict";
(function (KP) {
  const MAP = () => KP.EMAP || {};
  // 미리 구운 그림(webp)을 읽을 수 있는 기기인지 — 못 읽는 옛 iPad(iOS 14 미만) 등은 SVG 그대로
  // 크롬 계열은 바로 판별(캔버스가 webp 를 만들 수 있으면 읽기도 됨), 사파리는 아래 그림 읽기가 끝나면 그때부터 씀
  let webp = false;
  try {
    webp = document.createElement("canvas").toDataURL("image/webp").indexOf("data:image/webp") === 0;
  } catch (e) {}
  // 사파리(iPad·iPhone)는 위 방법으로 판별이 안 돼 늘 잠깐 늦게 알게 됨 → 홈이 먼저 이모지로 그려지고
  // 다른 화면에 갔다 와야 새 그림이 보였음. 지난번 결과를 KP.store 에 기억해 두고(아래 hasWebp), 늦게 알게 되면 홈을 다시 그림
  // (store.js 는 이 파일 뒤에 읽히므로 기억한 값은 그릴 때 확인)
  const hasWebp = () => webp || !!(KP.store && KP.store.get("webp", false));
  try {
    const im = new Image();
    im.onload = () => {
      if (im.width !== 1) return;
      const before = hasWebp(); // 기억해 두기 전에 확인 (먼저 저장하면 늘 '이미 앎'이 되어 다시 그리지 않음)
      if (KP.store) KP.store.set("webp", true);
      if (webp) return;
      webp = true;
      const h = document.getElementById("home");
      if (!before && h && h.classList.contains("on") && KP.renderHome) KP.renderHome();
    };
    im.src = "data:image/webp;base64,UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==";
  } catch (e) {}
  const seg =
    typeof Intl !== "undefined" && Intl.Segmenter
      ? new Intl.Segmenter("ko", { granularity: "grapheme" })
      : null;

  /** 문자열을 글자(그래핌) 단위로 나누기 */
  function graphemes(str) {
    if (seg) return [...seg.segment(str)].map((s) => s.segment);
    return Array.from(str);
  }
  function lookup(g) {
    const m = MAP();
    return m[g] || m[g.replace(/️/g, "")] || null;
  }
  /** 그림 파일 경로 (없으면 null) */
  KP.esrc = (ch) => {
    const f = lookup(ch);
    return f ? "assets/e/" + f + ".svg" : null;
  };
  /** 이모지가 섞인 문자열 → HTML (이모지는 <img>, 나머지는 글자 그대로)
   *  pre: 홈 화면용 — 미리 구운 그림(assets/ep/*.webp, 192px)이 있으면 그걸 씀. SVG 는 흐림 효과가 많아 켤 때마다 그리는 비용이 큼.
   *  크게 보이는 곳(큰 카드 hero 등)에는 쓰지 말 것(192px 라 흐려짐) */
  KP.E = (str, cls = "", pre = false) => {
    if (str == null) return "";
    let out = "";
    const P = pre && webp && KP.EPRE;
    for (const g of graphemes(String(str))) {
      const f = lookup(g);
      if (f) out += '<img class="e ' + cls + '" src="' + (P && P[f] ? "assets/ep/" + f + ".webp" : "assets/e/" + f + ".svg") + '" alt="" draggable="false">';
      else if (/\p{Extended_Pictographic}/u.test(g)) out += '<span class="e et ' + cls + '">' + g + "</span>";
      else out += g.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
    }
    return out;
  };
  /** 홈 버튼 그림(2026-11-28, 힉스필드 스티커 그림 assets/icons/<key>.webp) — 없으면 이모지(KP.E pre)로.
   *  key: 놀이 id · "TAB-<탭 id>" · "stickers" · "gallery" · "TOP-music". 목록은 빌드가 KP.ICON_ART 로 넣음 */
  KP.art = (key, emoji, cls = "") =>
    KP.ICON_ART && KP.ICON_ART.includes(key) && hasWebp()
      ? '<img class="e eart ' + cls + '" src="assets/icons/' + key + '.webp" alt="" draggable="false">'
      : KP.E(emoji, cls, true);
  /** 놀이 화면 안 작은 단추 그림(2026-11-28, Gemini 시안 '미니 스티커 팝' SVG — assets/ui/<key>.svg).
   *  목록은 빌드가 KP.UI_ICONS 로 넣음. 없는 키는 이모지(KP.E)로. 놀이 내용 그림(문제·보상)에는 쓰지 말 것 — 단추·탭·표시용 */
  KP.ui = (key, emoji, cls = "") =>
    KP.UI_ICONS && KP.UI_ICONS.includes(key)
      ? '<img class="e eui ' + cls + '" src="assets/ui/' + key + '.svg" alt="" draggable="false">'
      : KP.E(emoji, cls);
  /** 이모지 하나를 담은 요소 */
  KP.Eel = (ch, cls = "") => {
    const span = document.createElement("span");
    span.className = "eb " + cls;
    span.innerHTML = KP.E(ch);
    return span;
  };

  /* ---- 저장된 SVG 정화: 그림 요소·속성만 남기고 스크립트 여지는 모두 제거 ---- */
  const OK_TAG = new Set(["svg", "g", "path", "circle", "ellipse", "rect", "line", "polyline", "polygon", "defs", "lineargradient", "radialgradient", "pattern", "stop"]);
  const OK_ATTR = new Set(["class", "id", "viewbox", "xmlns", "fill", "stroke", "stroke-width", "stroke-linejoin", "stroke-linecap", "opacity", "fill-opacity",
    "cx", "cy", "r", "rx", "ry", "x", "y", "x1", "y1", "x2", "y2", "width", "height", "d", "points", "transform", "offset", "stop-color", "stop-opacity",
    "patternunits", "patterntransform", "gradientunits", "data-p", "data-uid"]);
  KP.sanitizeSvg = (str) => {
    if (typeof str !== "string" || str.length > 300000) return "";
    try {
      const doc = new DOMParser().parseFromString(str, "image/svg+xml");
      const root = doc.documentElement;
      if (!root || root.nodeName.toLowerCase() !== "svg" || doc.querySelector("parsererror")) return "";
      const walk = (el) => {
        for (const c of [...el.children]) {
          if (!OK_TAG.has(c.nodeName.toLowerCase())) c.remove();
          else walk(c);
        }
        for (const a of [...el.attributes]) {
          const n = a.name.toLowerCase(),
            v = a.value;
          const bad = !OK_ATTR.has(n) || /javascript:|data:|expression|<|>/i.test(v) || (/url\(/i.test(v) && !/^url\(#[\w-]+\)$/.test(v.trim()));
          if (bad) el.removeAttribute(a.name);
        }
      };
      walk(root);
      return new XMLSerializer().serializeToString(root);
    } catch (e) {
      return "";
    }
  };

  /* ---- 캔버스용 이미지 캐시 ---- */
  const cache = new Map();
  KP.eImage = (ch) => {
    const src = KP.esrc(ch);
    if (!src) return null;
    if (cache.has(src)) return cache.get(src);
    const im = new Image();
    im.decoding = "async";
    im.src = src;
    cache.set(src, im);
    return im;
  };
  /** 여러 그림을 미리 불러오기 → Promise */
  KP.loadE = (chars) =>
    Promise.all(
      chars.map(
        (ch) =>
          new Promise((res) => {
            const im = KP.eImage(ch);
            if (!im) return res();
            if (im.complete && im.naturalWidth) return res();
            im.addEventListener("load", res, { once: true });
            im.addEventListener("error", res, { once: true });
          })
      )
    );
  /* ---- 캔버스용 비트맵 캐시 ----
     SVG 그림을 캔버스에 그릴 때마다 기기가 다시 그려내면(특히 iPad Safari) 매우 느리다.
     크기별로 한 번만 비트맵으로 만들어 두고 그걸 찍는다. 크기는 8px 단위로 묶어 개수를 제한. */
  const bmp = new Map();
  function bitmapOf(im, src, px) {
    const q = Math.min(512, Math.max(16, Math.ceil(px / 8) * 8));
    const key = src + "|" + q;
    let c = bmp.get(key);
    if (c) {
      bmp.delete(key); // 최근 사용 순서 갱신
      bmp.set(key, c);
      return c;
    }
    try {
      c = document.createElement("canvas");
      c.width = c.height = q;
      c.getContext("2d").drawImage(im, 0, 0, q, q);
    } catch (e) {
      return null;
    }
    bmp.set(key, c);
    if (bmp.size > 240) bmp.delete(bmp.keys().next().value);
    return c;
  }
  /** 캔버스에 그림 그리기 (가운데 기준) */
  KP.drawE = (ctx, ch, x, y, size, rot = 0) => {
    const im = KP.eImage(ch);
    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    if (im && im.complete && im.naturalWidth) {
      let scale = 1;
      try {
        const m = ctx.getTransform();
        scale = Math.hypot(m.a, m.b) || 1;
      } catch (e) {}
      const b = size * scale >= 4 ? bitmapOf(im, im.src, size * scale) : null;
      ctx.drawImage(b || im, -size / 2, -size / 2, size, size);
    } else {
      ctx.font = size * 0.85 + "px serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(ch, 0, size * 0.04);
    }
    ctx.restore();
  };
})(window.KP);
