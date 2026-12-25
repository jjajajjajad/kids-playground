/* 홈(점토 마을) 그림 굽기:  node tools/home-art.js
   지금 있는 점토 그림만으로 집 6채(낮·밤)와 친구 6명(깨어 있음·잠듦)을 작은 그림으로 구워 assets/home/ 에 둔다.
   - v-<탭id>.webp   : 낮 집 한 장 = 기차역 집(assets/train/station.webp, 지붕 색·좌우·장식을 달리함) + 간판(탭 그림)
   - v-<탭id>-n.webp : 밤 집 한 장 = 밤 집 + 흐린 간판 + 달 + 자물쇠 + 잠든 친구  (잠긴 집은 그림 한 장이면 됨 → 켤 때 받는 그림 수가 줄어 빠름)
   - friend-<탭id>.webp : 깨어 있는 친구(화면 크기에 맞게 줄이고 빈 둘레를 잘라 냄 — 발이 바닥에 닿게)
   - train.webp : 기관차 + 화물칸 3량 한 장
   나중에 진짜 집 그림이 생기면 assets/home/house-<탭id>.webp(+ 밤은 -n)로 넣으면 그것을 먼저 씀(village.js, 빌드가 목록을 KP.HOME_ART 로 넣음).
   캔버스: 400x408 = 집 그림 칸(340x320)이 (0,88)에, 간판은 위 가운데, 친구는 오른쪽으로 조금 삐져나옴 — css 의 .house.baked 와 맞물림
   그림 생성 도구·코인은 쓰지 않음(브라우저 캔버스로 합성만).
   집마다 다른 점토 집 원본(tools/home-src/house-<탭id>.png, 투명 배경·정면)이 있으면 기차역 집 대신 그것을 씀(OWN 의 폭·창 자리). 밤 집은 낮 집을 어둡게 하고 창만 밝힘. */
"use strict";
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "assets", "home");
const PORT = 21000 + (process.pid % 9000);

// 집: 지붕 색(색상 각도, 채도·밝기 배율), 좌우 뒤집기, 장식 [그림, x, y, 너비, 뒤(집 뒤에 그림)?]  — 캔버스 340x320, 집은 (20,68)에 300x252
const HOUSES = {
  play: { hue: 208, sat: 0.95, lum: 1.04, flip: false, deco: [["clay/balloon.webp", 258, 0, 80, true], ["clay/tulip.webp", 0, 250, 50]] },
  make: { hue: 322, sat: 0.85, lum: 1.1, flip: true, deco: [["clay/kite.webp", 0, 0, 92, true], ["clay/blossom.webp", 292, 262, 46]] },
  music: { hue: 266, sat: 0.8, lum: 1.06, flip: false, deco: [["blocks/d-flower.webp", 2, 238, 44]] },
  smart: { hue: 138, sat: 0.8, lum: 0.96, flip: true, deco: [["clay/sunflower.webp", 292, 246, 48]] },
  study: { hue: 4, sat: 1, lum: 1, flip: false, deco: [["clay/tulip.webp", 294, 252, 46]] },
  bigkid: { hue: 30, sat: 1.05, lum: 1.08, flip: true, deco: [["clay/rainbow.webp", 0, 4, 190, true], ["blocks/d-flower.webp", 296, 240, 42]] },
};
// 집마다 다른 원본(tools/home-src/house-<id>.png): w = 그릴 폭(칸 340 기준), dx = 가운데에서 옆으로, win = 밤에 불 켤 창 [x0,y0,x1,y1(,연한 유리면 1)](원본 그림의 비율)
const OWN = {
  play: { w: 330, dx: -4, win: [[0.55, 0.46, 0.9, 0.85]] },
  make: { w: 292, dx: -6, win: [[0.3, 0.05, 0.68, 0.33, 1], [0.66, 0.52, 0.88, 0.78]] },
  music: { w: 318, dx: 0, win: [[0.08, 0.55, 0.29, 0.84], [0.68, 0.55, 0.92, 0.84]] },
  smart: { w: 296, dx: -4, win: [[0.62, 0.55, 0.9, 0.84]] },
  study: { w: 300, dx: -4, win: [[0.07, 0.53, 0.3, 0.82], [0.7, 0.53, 0.93, 0.82]] },
  bigkid: { w: 338, dx: 0, win: [[0.21, 0.47, 0.4, 0.76], [0.6, 0.47, 0.79, 0.76]] },
};
// 친구: [깨어 있음, 잠듦, 잠든 그림을 밤빛으로 물들일지]
const FRIENDS = {
  play: ["clay/pose/dog-wave.webp", "train/dog-happy-n.webp", false],
  make: ["blocks/dino-wave.webp", "blocks/dino-sit.webp", true],
  music: ["clay/pose/rabbit-wave.webp", "train/rabbit-happy-n.webp", false],
  smart: ["clay/pose/cat-wave.webp", "train/cat-happy-n.webp", false],
  study: ["blocks/f-bear-cheer.webp", "train/bear-happy-n.webp", false],
  bigkid: ["clay/pose/lion-wave.webp", "clay/pose/lion-happy.webp", true],
};

const PAGE = () => {
  const loadAt = (url) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("그림 없음: " + url)); i.src = url; });
  const load = (src) => loadAt("/assets/" + src);
  const cv = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });
  const hsl = (r, g, b) => {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    if (!d) return [0, 0, l];
    const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    const h = mx === r ? ((g - b) / d + (g < b ? 6 : 0)) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h * 60, s, l];
  };
  const rgb = (h, s, l) => {
    const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
    const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
    return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
  };
  // 지붕(붉은 계열·진한 색·위쪽 절반)만 다른 색으로
  const roof = (img, o) => {
    const c = cv(img.width, img.height), x = c.getContext("2d");
    x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height), p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      if (p[i + 3] < 8) continue;
      const y = ((i / 4) / c.width) | 0;
      if (y > c.height * 0.56) continue;
      const [h, s, l] = hsl(p[i], p[i + 1], p[i + 2]);
      if (!((h >= 325 || h <= 18) && s > 0.3)) continue;
      const [r, g, b] = rgb(o.hue, Math.min(1, s * o.sat), Math.min(0.92, l * o.lum));
      p[i] = r; p[i + 1] = g; p[i + 2] = b;
    }
    x.putImageData(d, 0, 0);
    return c;
  };
  // 밤빛: 어둡게 + 보랏빛
  const night = (img, w, h, br = 0.68) => {
    const c = cv(w, h), x = c.getContext("2d");
    x.filter = "brightness(" + br + ") saturate(.6)";
    x.drawImage(img, 0, 0, w, h);
    x.filter = "none";
    x.globalCompositeOperation = "source-atop";
    x.fillStyle = "rgba(96,84,170,.28)";
    x.fillRect(0, 0, w, h);
    return c;
  };
  const trim = (c) => {
    const x = c.getContext("2d"), d = x.getImageData(0, 0, c.width, c.height).data;
    let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
    for (let y = 0; y < c.height; y++) for (let X = 0; X < c.width; X++) if (d[(y * c.width + X) * 4 + 3] > 16) { if (X < x0) x0 = X; if (X > x1) x1 = X; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const o = cv(x1 - x0 + 1, y1 - y0 + 1);
    o.getContext("2d").drawImage(c, -x0, -y0);
    return o;
  };
  const out = (c, q = 0.86) => c.toDataURL("image/webp", q);
  // 밤 집(집마다 다른 원본용): 어둡게 + 창(win 칸 안의 노란 곳)만 밝게 남기고 불빛 번짐
  const nightOwn = (img, w, h, wins) => {
    const c = cv(w, h), x = c.getContext("2d"); // 지붕 색이 밤에도 남게 night() 보다 색을 덜 뺌
    x.filter = "brightness(.66) saturate(.9)";
    x.drawImage(img, 0, 0, w, h);
    x.filter = "none";
    x.globalCompositeOperation = "source-atop";
    x.fillStyle = "rgba(96,84,170,.24)";
    x.fillRect(0, 0, w, h);
    x.globalCompositeOperation = "source-over";
    const m = cv(w, h), mx = m.getContext("2d");
    mx.drawImage(img, 0, 0, w, h);
    const d = mx.getImageData(0, 0, w, h), p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      const X = ((i / 4) % w) / w, Y = (((i / 4) / w) | 0) / h;
      const r = wins.find((r) => X >= r[0] && X <= r[2] && Y >= r[1] && Y <= r[3]);
      // 창 유리 = 진한 노랑. 다섯째 값이 있으면(연한 노랑 유리) 느슨하게 — 둘레가 벽이 아닐 때만 쓸 것
      const yellow = p[i + 3] > 200 && p[i] > 205 && (r && r[4] ? p[i + 1] > 170 && p[i + 2] < p[i] * 0.78 : p[i + 1] > 150 && p[i + 2] < p[i] * 0.48);
      if (!(r && yellow)) p[i + 3] = 0;
    }
    mx.putImageData(d, 0, 0);
    x.drawImage(m, 0, 0);
    x.save(); x.globalCompositeOperation = "lighter"; x.filter = "blur(" + Math.round(w * 0.045) + "px)"; x.globalAlpha = 0.5; x.drawImage(m, 0, 0); x.restore();
    return c;
  };
  window.bake = async (HOUSES, FRIENDS, OWN) => {
    const res = {};
    const day = await load("train/station.webp"), ngt = await load("train/station-n.webp");
    for (const id in HOUSES) {
      const o = HOUSES[id];
      const sign = await load("icons/TAB-" + id + ".webp");
      const [fa, fb, tint] = FRIENDS[id];
      for (const n of [0, 1]) {
        const c = cv(400, 408), x = c.getContext("2d");
        const OY = 88; // 집 그림 칸의 위쪽
        const decos = [];
        for (const d of o.deco) decos.push([await load(d[0]), d]);
        const put = ([im, d]) => {
          const w = d[3], h = (im.height / im.width) * w;
          x.drawImage(n ? night(im, Math.round(w * 2), Math.round(h * 2), 0.86) : im, d[1], OY + d[2], w, h);
        };
        // 바닥 그림자
        const sh = x.createRadialGradient(0, 0, 0, 0, 0, 1);
        sh.addColorStop(0, "rgba(40,30,10,.34)"); sh.addColorStop(1, "rgba(40,30,10,0)");
        x.save(); x.translate(190, OY + 300); x.scale(190, 26); x.fillStyle = sh; x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fill(); x.restore();
        decos.filter((d) => d[1][4]).forEach(put);
        const own = OWN[id] && (await loadAt("/tools/home-src/house-" + id + ".png").catch(() => null));
        if (own) {
          // 집마다 다른 원본: 바닥선은 기차역 집과 같은 곳(칸의 맨 아래), 가운데 맞춤
          const w = OWN[id].w, h = Math.round((own.height / own.width) * w);
          x.imageSmoothingQuality = "high";
          x.drawImage(n ? nightOwn(own, w * 2, h * 2, OWN[id].win) : own, Math.round(170 - w / 2 + OWN[id].dx), OY + 320 - h, w, h);
        } else {
          const hs = roof(n ? ngt : day, n ? Object.assign({}, o, { sat: o.sat * 0.9 }) : o);
          x.save();
          if (o.flip) { x.translate(340, 0); x.scale(-1, 1); }
          x.drawImage(hs, 20, OY + 68);
          x.restore();
        }
        if (n && !own) {
          // 포근한 창 불빛
          x.globalCompositeOperation = "lighter";
          [[92, 226], [248, 226]].forEach(([gx, gy]) => {
            const X = o.flip ? 340 - gx : gx, Y = OY + gy, g = x.createRadialGradient(X, Y, 4, X, Y, 58);
            g.addColorStop(0, "rgba(255,214,120,.34)"); g.addColorStop(1, "rgba(255,214,120,0)");
            x.fillStyle = g; x.fillRect(X - 60, Y - 60, 120, 120);
          });
          x.globalCompositeOperation = "source-over";
        }
        decos.filter((d) => !d[1][4]).forEach(put);
        // 간판: 점토 동그라미 + 탭 그림 (지름 156, 집 그림 칸과 68 겹침)
        const SX = 170, SY = 78, SR = 78;
        const disc = (dy, r, col) => { x.fillStyle = col; x.beginPath(); x.arc(SX, SY + dy, r, 0, 7); x.fill(); };
        disc(8, SR, n ? "#8f88ad" : "#d7b07a");
        disc(0, SR, n ? "#dedaf0" : "#f6e3b8");
        disc(0, SR - 7, n ? "#cfcae3" : "#fff7e3");
        x.globalAlpha = n ? 0.6 : 1;
        x.imageSmoothingQuality = "high";
        x.drawImage(sign, SX - 64, SY - 64, 128, 128);
        x.globalAlpha = 1;
        if (n) {
          // 달 · 잠든 친구 · 자물쇠
          const moon = await load("clay/crescent-moon.webp");
          x.drawImage(moon, 22, 44, 60, 60);
          const fi = await load(fb);
          let fc = cv(fi.width, fi.height);
          fc.getContext("2d").drawImage(fi, 0, 0);
          if (tint) fc = night(fi, fi.width, fi.height);
          fc = trim(fc);
          const fh = 205, fw = (fc.width / fc.height) * fh;
          x.drawImage(fc, Math.min(400 - fw, 391 - fw), OY + 320 - fh, fw, fh);
          const lock = await load("e/locked.svg");
          x.drawImage(lock, 0, OY + 92, 92, 92);
        }
        res["v-" + id + (n ? "-n" : "")] = out(c);
      }
    }
    // 기차 한 장: 기관차(굴뚝이 왼쪽 = 왼쪽으로 감) + 화물칸 3량 — 높이 240, css 의 .vTrain.baked 와 맞물림
    {
      const loco = await load("train/loco-red.webp"), cars = [await load("train/car2.webp"), await load("train/car4.webp"), await load("train/car6.webp")];
      const TH = 240, lw = Math.round((loco.width / loco.height) * TH), ch = TH * 0.8, cw = Math.round((cars[0].width / cars[0].height) * ch), step = cw - TH * 0.04;
      const c = cv(Math.round(lw + step * 3 + TH * 0.04), TH), x = c.getContext("2d");
      x.imageSmoothingQuality = "high";
      x.drawImage(loco, 0, 0, lw, TH); // 왼쪽으로 가는 기차: 굴뚝(앞)이 왼쪽, 화물칸이 뒤(오른쪽)
      cars.forEach((im, i) => x.drawImage(im, lw - TH * 0.04 + step * i, TH - ch, cw, ch));
      res.train = out(c, 0.9);
      res._train = { w: c.width, h: TH, loco: lw, car: cw, step };
    }
    for (const id in FRIENDS) {
      const im = await load(FRIENDS[id][0]);
      let c = cv(im.width, im.height);
      c.getContext("2d").drawImage(im, 0, 0);
      c = trim(c);
      const H = 230, W = Math.round((c.width / c.height) * H), o = cv(W, H), x = o.getContext("2d");
      x.imageSmoothingQuality = "high";
      x.drawImage(c, 0, 0, W, H);
      res["friend-" + id] = out(o, 0.88);
    }
    return res;
  };
};

(async () => {
  const T = { ".webp": "image/webp", ".png": "image/png", ".svg": "image/svg+xml", ".jpg": "image/jpeg" };
  const srv = http.createServer((q, s) => {
    const p = decodeURIComponent(q.url.split("?")[0]);
    if (p === "/") { s.writeHead(200, { "Content-Type": "text/html" }); return s.end("<!doctype html><title>bake</title>"); }
    const f = path.join(ROOT, p);
    if (!(f.startsWith(path.join(ROOT, "assets")) || f.startsWith(path.join(ROOT, "tools", "home-src"))) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
    s.writeHead(200, { "Content-Type": T[path.extname(f)] || "application/octet-stream" });
    fs.createReadStream(f).pipe(s);
  });
  await new Promise((r) => srv.listen(PORT, r));
  const b = await chromium.launch();
  try {
    const p = await b.newPage();
    await p.goto("http://localhost:" + PORT + "/");
    await p.evaluate(PAGE);
    const res = await p.evaluate(([h, f, o]) => window.bake(h, f, o), [HOUSES, FRIENDS, OWN]);
    fs.mkdirSync(OUT, { recursive: true });
    console.log("기차 치수", JSON.stringify(res._train));
    delete res._train;
    for (const f of fs.readdirSync(OUT)) if (f.endsWith(".webp") && !(f.slice(0, -5) in res) && /^(v-|friend-|train)/.test(f)) fs.unlinkSync(path.join(OUT, f)); // 예전에 구운 것 정리
    let total = 0;
    for (const [name, url] of Object.entries(res)) {
      const buf = Buffer.from(url.split(",")[1], "base64");
      fs.writeFileSync(path.join(OUT, name + ".webp"), buf);
      total += buf.length;
    }
    console.log("assets/home 에 " + Object.keys(res).length + "장 (" + Math.round(total / 1024) + "KB)");
  } finally {
    await b.close();
    srv.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
