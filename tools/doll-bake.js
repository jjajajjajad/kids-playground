/* =====================================================================
   3D 인형 도안 미리 굽기:  node tools/doll-bake.js   (먼저 node tools/build.js)
   - 앱을 실제 Chromium 으로 열어 js/games/make/doll-bake.js 의 bake() 를 종마다 실행 →
     assets/doll/<종>.bin (정점 UV·영역 정보) · <종>-map.png (부위·칠하기 영역) · <종>-lines.png (도안 선)
     assets/doll/<종>-bleed.bin (번짐 지도: 실루엣 밖 칸 → 가장 가까운 안쪽 칸. 앱이 열 때마다 0.3초쯤 멈춰 계산하던 것)
   - node tools/doll-bake.js --bleed  : 도안 파일은 그대로 두고 번짐 지도만 다시 구움 (--port=번호 로 서버 포트 지정)
   - 앱은 이 파일을 읽기만 함 → 저가 태블릿에서 도안 고르기·[완성] 대기 없음
   - 모델(assets/doll/<종>.glb)이나 종 설정(species)을 바꾸면 다시 실행할 것
===================================================================== */
"use strict";
const { chromium } = require("playwright");
const path = require("path");
const fs = require("fs");
const { spawn } = require("child_process");
const zlib = require("zlib");

const ROOT = path.resolve(__dirname, "..");
const ARG = process.argv.slice(2);
const ONLY_BLEED = ARG.includes("--bleed");
const PORT = +((ARG.find((a) => a.startsWith("--port=")) || "").slice(7)) || 8700 + (process.pid % 90);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const srv = spawn(process.execPath, [path.join(__dirname, "serve.js"), String(PORT)], { stdio: "ignore" });
  await sleep(500);
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    page.on("pageerror", (e) => console.log("pageerror:", e.message));
    await page.goto(`http://localhost:${PORT}/index.html`);
    await page.waitForFunction(() => window.KP && KP.ready && KP.DOLL && KP.DOLL.encode, null, { timeout: 20000 });
    const ids = await page.evaluate(() => KP.DOLL.ORDER.slice());
    const dir = path.join(ROOT, "assets", "doll");
    /** 번짐 지도 파일 쓰기 — 앱이 읽는 것과 똑같이 '미리 구운 도안 파일'을 읽어 거기서 계산 */
    const writeBleed = async (pg, sp) => {
      const r = await pg.evaluate(
        async (sp) => {
          const D = KP.DOLL;
          const B = (await D.load(sp)).B;
          if (!B.pre) throw new Error(sp + ": 미리 구운 도안을 못 읽었어요 — 먼저 전체 굽기를 하세요");
          const e = D.encodeBleed(B);
          const to64 = (u8) => {
            let s = "";
            for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
            return btoa(s);
          };
          return { head: to64(new Uint8Array(e.head)), diff: to64(new Uint8Array(e.diff.buffer)) };
        },
        sp
      );
      const out = Buffer.concat([Buffer.from(r.head, "base64"), zlib.deflateSync(Buffer.from(r.diff, "base64"), { level: 9 })]);
      fs.writeFileSync(path.join(dir, sp + "-bleed.bin"), out);
      return out.length;
    };
    for (const sp of ids) {
      if (ONLY_BLEED) break;
      const r = await page.evaluate(async (sp) => {
        const D = KP.DOLL;
        const model = await D.loadGLB("assets/doll/" + sp + ".glb");
        const t0 = performance.now();
        const B = D.bake(model, D.SPECIES[sp], { W: 1024 });
        const ms = Math.round(performance.now() - t0);
        const e = D.encode(B, model);
        const u8 = new Uint8Array(e.bin);
        let s = "";
        for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
        return { ms, bin: btoa(s), map: e.mapC.toDataURL("image/png"), lines: e.linesC.toDataURL("image/png"), nReg: B.nReg, stats: B.stats };
      }, sp);
      fs.writeFileSync(path.join(dir, sp + ".bin"), Buffer.from(r.bin, "base64"));
      fs.writeFileSync(path.join(dir, sp + "-map.png"), Buffer.from(r.map.split(",")[1], "base64"));
      fs.writeFileSync(path.join(dir, sp + "-lines.png"), Buffer.from(r.lines.split(",")[1], "base64"));
      console.log(sp + ": 굽기 " + r.ms + "ms · 영역 " + r.nReg + " " + JSON.stringify(r.stats));
    }
    // 번짐 지도: 새 페이지에서 방금 구운(또는 이미 있는) 도안 파일을 읽어 만듦
    const p1 = await browser.newPage();
    await p1.goto(`http://localhost:${PORT}/index.html?nosw`);
    await p1.waitForFunction(() => window.KP && KP.ready && KP.DOLL && KP.DOLL.encodeBleed, null, { timeout: 20000 });
    for (const sp of ids) console.log(sp + ": 번짐 지도 " + (await writeBleed(p1, sp)) + "바이트");
    await p1.close();
    // 확인: 새 페이지에서 미리 구운 파일로 읽히는지 (검사값 일치 → B.pre)
    const p2 = await browser.newPage();
    await p2.goto(`http://localhost:${PORT}/index.html?nosw`);
    await p2.waitForFunction(() => window.KP && KP.ready && KP.DOLL, null, { timeout: 20000 });
    const chk = await p2.evaluate(async (ids) => {
      const out = {};
      for (const sp of ids) {
        const t0 = performance.now();
        const { B } = await KP.DOLL.load(sp);
        const bl = await KP.DOLL.loadBleed(sp, B, Infinity); // 번짐 지도도 파일에서 읽히고, 직접 계산한 것과 칸마다 같은지
        let same = bl;
        if (bl) {
          const ref = KP.DOLL.nearestSeed(B.inner, B.S, B.S, null);
          for (let i = 0; i < ref.length && same; i++) if (ref[i] !== B.bleed[i]) same = false;
        }
        out[sp] = (B.pre && same ? "미리 구운 파일" : !B.pre ? "직접 굽기(실패)" : "번짐 지도 실패") + " " + Math.round(performance.now() - t0) + "ms";
      }
      return out;
    }, ids);
    console.log("읽기 확인:", JSON.stringify(chk));
    if (Object.values(chk).some((v) => !v.startsWith("미리"))) process.exitCode = 1;
  } finally {
    await browser.close();
    srv.kill();
  }
})();
