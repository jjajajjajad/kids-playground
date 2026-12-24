/* =====================================================================
   점토 인형 자세 굽기:  node tools/doll-poses.js [--sheet 미리보기.png]   (먼저 빌드)
   - 앱을 실제 Chromium 으로 열어 3D 인형(assets/doll, js/games/_shared/doll-actor.js 의 기본 색)을 자세마다 찍음
     → assets/clay/pose/<종>-<자세>.webp (384×384, 투명, 바닥 그림자 없음). 놀이는 3D 를 켜지 않고 <img> 로 씀
   - 같은 종은 모든 자세가 같은 크기·같은 발 자리(가로 가운데, 위에서 92%) → 그림만 바꿔 끼우면 자세가 바뀜
   - 빛은 왼쪽 위 앞 (docs/CLAY_STYLE.md 2장). 오른쪽을 봐야 하면 CSS 로 뒤집지 말 것(빛 방향이 바뀜) — run 자세가 오른쪽을 봄
   - 자세를 더하려면 아래 POSES 에 한 줄. 놀이가 실제로 쓸 것만 (한 장 약 10KB, 모두 오프라인 저장에 들어감)
===================================================================== */
"use strict";
const { chromium } = require("playwright");
const path = require("path");
const fs = require("fs");
const { spawn } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "assets", "clay", "pose");
const PORT = 21000 + (process.pid % 20000);
const ALL = ["bear", "dog", "cat", "rabbit", "pig", "lion", "elephant", "dino"];
/* mood 표정 · up [오른팔, 왼팔] 들기 · fwd [오른팔, 왼팔] 앞으로 · yaw 몸 돌리기 · tilt 고개 갸웃 · nod 고개 숙이기 · roll 몸 기울기 · lean 앞으로 기울기
   air 발이 뜬 높이(키 비율) · sq 눌림(+)/늘어남(-) · step 걸음 벌리기(각도) · ear 귀 */
const POSES = {
  stand: { of: ALL }, // 기다림
  happy: { of: ALL, mood: "happy", up: [1.1, 1.1], fwd: [0.25, 0.25], tilt: 0.06, sq: -0.04, air: 0.03 }, // 만세
  wave: { of: ALL, up: [1.2, 0], fwd: [0.25, 0], tilt: 0.12 }, // 인사
  run: { of: ["rabbit"], yaw: 0.5, up: [0.5, 0.2], fwd: [0.7, 0.3], lean: 0.12, air: 0.12, sq: -0.08, step: 1.2, ear: -0.25 }, // 깡충 (초록불)
  stop: { of: ["rabbit"], up: [0.75, 0.75], fwd: [0.8, 0.8], lean: -0.1, sq: 0.05, ear: 0.2 }, // 멈칫 (빨간불)
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const srv = spawn(process.execPath, [path.join(__dirname, "serve.js"), String(PORT)], { stdio: "ignore" });
  await sleep(500);
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    page.on("pageerror", (e) => console.log("pageerror:", e.message));
    await page.goto(`http://localhost:${PORT}/index.html?nosw`);
    await page.waitForFunction(() => window.KP && KP.ready && KP.clayStage && KP.dollActor && KP.DOLL, null, { timeout: 20000 });
    fs.mkdirSync(OUT, { recursive: true });
    const made = [];
    for (const sp of ALL) {
      const jobs = Object.entries(POSES).filter(([, p]) => p.of.includes(sp));
      const res = await page.evaluate(
        async ([sp, jobs]) => {
          const CS = KP.clayStage, R = 1152, SIZE = 384;
          const THREE = await CS.load();
          const host = document.createElement("div");
          host.style.cssText = "position:fixed;left:0;top:0;width:" + R + "px;height:" + R + "px;z-index:-1";
          document.body.appendChild(host);
          // 하늘빛·바닥 반사빛은 따뜻한 크림색 (배경 그림 평균색 대신)
          const bc = document.createElement("canvas");
          bc.width = bc.height = 8;
          const bg = bc.getContext("2d");
          bg.fillStyle = "#fff3df";
          bg.fillRect(0, 0, 8, 8);
          const st = CS.create(host, { file: bc.toDataURL(), img: [1600, 1600], vh: 0.4, near: 2, fov: 30, sun: [-0.55, 1, 0.75], spots: {} }, { qKey: "dollPoses:q" });
          st.renderer.setPixelRatio(1);
          st.renderer.setSize(R, R, false);
          await new Promise((r) => setTimeout(r, 200));
          const act = await KP.dollActor.create(st, { species: sp, hi: true });
          act.sh.remove();
          act.place(0, 0, 1);
          act.a.seed = 0;
          // 살짝 내려다본 정면. 발(y=0)이 그림의 92%, 위로 1.5배 높이까지
          const cam = (st.camera = new THREE.PerspectiveCamera(16, 1, 0.1, 50));
          const span = Math.max(1.42, act.k.w * 1.75), mid = span * 0.42, d = span / 2 / Math.tan((8 * Math.PI) / 180);
          const pitch = 0.1;
          cam.position.set(0, mid + Math.sin(pitch) * d, Math.cos(pitch) * d);
          cam.lookAt(0, mid, 0);
          const out = {};
          for (const [name, p] of jobs) {
            const U = act.U, a = act.a;
            act.mood(p.mood || "normal");
            const sq = p.sq || 0;
            a.root.position.set(0, p.air || 0, 0);
            a.root.rotation.set(p.lean || 0, p.yaw || 0, p.roll || 0, "YXZ");
            a.root.scale.set(1 + sq * 0.6, 1 - sq, 1 + sq * 0.6);
            U.uPh.value = p.step || 0;
            U.uAmp.value = p.step ? 1 : 0;
            U.uArmSw.value = p.step ? 0 : a.M.armSwing;
            U.uEar.value = a.M.earBase + (a.M.ear > 0 ? p.ear || 0 : 0);
            U.uTail.value = 0.1;
            U.uHead.value.set(p.tilt || 0, 0);
            U.uHeadDn.value = p.nod || 0;
            U.uArmUp.value = 0;
            U.uArmFwd.value = 0;
            U.uArmR.value = (p.up || [0])[0];
            U.uArmL.value = (p.up || [0, 0])[1];
            U.uArmB.value.set(...(p.fwd || [0, 0]));
            st.renderer.render(st.scene, cam);
            const c = document.createElement("canvas");
            c.width = c.height = SIZE;
            const g = c.getContext("2d", { willReadFrequently: true });
            g.imageSmoothingQuality = "high";
            g.drawImage(st.renderer.domElement, 0, 0, SIZE, SIZE); // 같은 장면 안에서 바로 옮겨야 비지 않음
            const px = g.getImageData(0, 0, SIZE, SIZE).data;
            let x0 = SIZE, x1 = -1, y0 = SIZE, y1 = -1;
            for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) if (px[(y * SIZE + x) * 4 + 3] > 8) (x0 = Math.min(x0, x)), (x1 = Math.max(x1, x)), (y0 = Math.min(y0, y)), (y1 = Math.max(y1, y));
            out[name] = { url: c.toDataURL("image/webp", 0.86), box: [x0, y0, x1, y1] };
          }
          act.dispose();
          st.dispose();
          host.remove();
          return out;
        },
        [sp, jobs]
      );
      for (const [name, r] of Object.entries(res)) {
        const f = path.join(OUT, sp + "-" + name + ".webp");
        fs.writeFileSync(f, Buffer.from(r.url.split(",")[1], "base64"));
        const [x0, y0, x1, y1] = r.box;
        const cut = x1 < 0 || x0 <= 1 || y0 <= 1 || x1 >= 382 || y1 >= 382;
        if (cut) process.exitCode = 1;
        made.push({ f: sp + "-" + name, kb: fs.statSync(f).size / 1024, url: r.url });
        console.log((cut ? "✗ 비었거나 잘림 " : "  ") + sp + "-" + name + " " + (fs.statSync(f).size / 1024).toFixed(1) + "KB 그림 자리 " + r.box.join(","));
      }
    }
    console.log(`자세 ${made.length}장, 합계 ${made.reduce((s, m) => s + m.kb, 0).toFixed(0)}KB → assets/clay/pose/`);
    const si = process.argv.indexOf("--sheet");
    if (si > 0) {
      const p2 = await browser.newPage({ viewport: { width: 1280, height: 860 } });
      await p2.setContent('<body style="margin:0;background:#bcd9a0;font:13px sans-serif;display:flex;flex-wrap:wrap">' + made.map((m) => `<div style="width:158px;text-align:center"><img src="${m.url}" style="width:156px;outline:1px dashed #0003"><br>${m.f}</div>`).join(""));
      await p2.screenshot({ path: process.argv[si + 1], fullPage: true });
    }
  } finally {
    await browser.close();
    srv.kill();
  }
})();
