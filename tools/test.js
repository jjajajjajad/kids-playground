/* =====================================================================
   자동 점검:  npm test  [-- 게임id ...]  [--shots]
   - 로컬 서버를 띄우고 실제 Chromium 으로 앱을 연다 (태블릿 가로 / 폰 세로)
   - 모든 놀이를 열고, 화면 안의 버튼·요소를 무작위로 눌러 본 뒤 오류를 수집
   - --shots : 각 놀이 화면을 tools/out/<기기>/<id>.png 로 저장
===================================================================== */
"use strict";
const { chromium } = require("playwright");
const path = require("path");
const fs = require("fs");
const { spawn } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const args = process.argv.slice(2);
const SHOTS = args.includes("--shots");
const ONLY = args.filter((a) => !a.startsWith("--"));
const PORT = 20000 + (process.pid % 20000); // 여러 점검을 동시에 돌려도 겹치지 않게
const VPS = [
  { name: "tablet", viewport: { width: 1180, height: 820 } },
  { name: "phone", viewport: { width: 390, height: 844 } },
];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const srv = spawn(process.execPath, [path.join(__dirname, "serve.js"), String(PORT)], { stdio: "ignore" });
  await sleep(500);
  const browser = await chromium.launch();
  let fails = 0;
  try {
    for (const vp of VPS) {
      const ctx = await browser.newContext({ viewport: vp.viewport, hasTouch: true, deviceScaleFactor: 1 });
      // 자연 음성 파일 서버(외부)는 점검 중에는 짧은 무음 파일로 대신 (외부 접속 없이 같은 흐름 확인)
      // 0.2초짜리 정상 WAV — 길이 0 짜리는 디코딩이 안 돼 늘 기기 목소리로 넘어가서 자연 음성 재생 흐름이 점검되지 않았음
      const SILENT = Buffer.alloc(44 + 2205);
      SILENT.write("RIFF", 0); SILENT.writeUInt32LE(36 + 2205, 4); SILENT.write("WAVEfmt ", 8); SILENT.writeUInt32LE(16, 16);
      SILENT.writeUInt16LE(1, 20); SILENT.writeUInt16LE(1, 22); SILENT.writeUInt32LE(11025, 24); SILENT.writeUInt32LE(11025, 28);
      SILENT.writeUInt16LE(1, 32); SILENT.writeUInt16LE(8, 34); SILENT.write("data", 36); SILENT.writeUInt32LE(2205, 40);
      for (let i = 0; i < 2205; i++) SILENT[44 + i] = 128 + Math.round(40 * Math.sin(i / 5));
      await ctx.route("https://*.cloudfront.net/**", (r) => r.fulfill({ status: 200, body: SILENT, headers: { "Content-Type": "audio/wav", "Access-Control-Allow-Origin": "*" } }));
      const page = await ctx.newPage();
      const errs = [];
      page.on("pageerror", (e) => errs.push("pageerror: " + e.message));
      page.on("console", (m) => {
        if (m.type() === "error") errs.push("console: " + m.text());
      });
      await page.goto(`http://localhost:${PORT}/index.html`);
      await page.waitForFunction(() => window.KP && KP.ready && (KP.gate.unlock(), true), null, { timeout: 15000 });
      await sleep(600);
      const outDir = path.join(__dirname, "out", vp.name);
      if (SHOTS) {
        fs.mkdirSync(outDir, { recursive: true });
        await page.screenshot({ path: path.join(outDir, "_home.png") });
      }
      const ids = await page.evaluate(() => KP.ORDER.slice());
      const list = ONLY.length ? ids.filter((i) => ONLY.includes(i)) : ids;
      // 문제 만들기 반복 점검: 단계별로 여러 판을 만들어 멈춤(무한 반복)·오류가 없는지 (예: 숫자 세기 3단계 정답 10)
      if (vp === VPS[0] && list.includes("count")) {
        const r = await Promise.race([
          page.evaluate(() => {
            const def = KP.GAMES.count;
            for (let lvl = 1; lvl <= def.levels; lvl++) {
              KP.level.save("count", Object.assign(KP.level.get("count"), { lvl }));
              KP.open("count");
              for (let i = 0; i < 300; i++) def.next(KP.current());
              const n = document.querySelectorAll(".screen.on .qAns .choice").length;
              if (n < 3) return "count " + lvl + "단계 보기 " + n + "개";
            }
            KP.level.save("count", Object.assign(KP.level.get("count"), { lvl: 1 }));
            KP.home();
            return "";
          }),
          sleep(10000).then(() => "count 문제 만들기가 10초 안에 끝나지 않음 (무한 반복 의심)"),
        ]);
        if (r) {
          console.log("✗ " + r);
          fails++;
          if (/무한/.test(r)) throw new Error(r);
        }
      }
      for (const id of list) {
        const before = errs.length;
        await page.evaluate((id) => {
          KP.errors.length = 0;
          KP.open(id);
        }, id);
        await sleep(900);
        // 화면 안의 눌러볼 만한 것들을 무작위로 터치
        const pts = await page.evaluate(() => {
          const root = document.querySelector(".screen.on .stage");
          if (!root) return [];
          const els = [...root.querySelectorAll("button, .choice, .card, canvas, svg, [data-tap], .draggable, .item")]
            .filter((e) => {
              const r = e.getBoundingClientRect();
              return r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < innerHeight;
            });
          return els.slice(0, 40).map((e) => {
            const r = e.getBoundingClientRect();
            return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
          });
        });
        for (let k = 0; k < Math.min(12, pts.length); k++) {
          const p = pts[Math.floor(Math.random() * pts.length)];
          await page.touchscreen.tap(p.x, p.y).catch(() => {});
          await sleep(120);
        }
        // 끌기 한 번
        if (pts.length) {
          const p = pts[0];
          await page.mouse.move(p.x, p.y);
          await page.mouse.down();
          await page.mouse.move(p.x + 80, p.y - 60, { steps: 6 });
          await page.mouse.up();
        }
        await sleep(500);
        if (SHOTS) await page.screenshot({ path: path.join(outDir, id + ".png") });
        const kpErr = await page.evaluate(() => KP.errors.slice());
        const mine = errs.slice(before).concat(kpErr);
        // 이미지/폰트 404 외의 문제만
        const real = mine.filter((m) => !/favicon/.test(m));
        if (real.length) {
          fails++;
          console.log(`✗ [${vp.name}] ${id}:\n   ` + [...new Set(real)].slice(0, 5).join("\n   "));
        }
        await page.evaluate(() => KP.home());
        await sleep(150);
      }
      console.log(`[${vp.name}] ${list.length}개 놀이 점검 완료`);
      await ctx.close();
    }
  } finally {
    await browser.close();
    srv.kill();
  }
  console.log(fails ? `문제 ${fails}건` : "모든 놀이 오류 없음 ✓");
  process.exit(fails ? 1 : 0);
})();
