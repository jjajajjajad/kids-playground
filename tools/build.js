/* =====================================================================
   빌드 도구:  npm run build
   1) js/**, css/** 에서 쓰인 이모지를 모아 Fluent 일러스트 SVG로 추출 → assets/e/
      + 문자→파일 지도 js/gen/emoji-map.js
   2) 주아체 폰트 복사 → fonts/, css/fonts.css
   3) index.html 생성 (스크립트 순서: 코어 → 게임 → app.js)
   4) 오프라인용 sw.js 생성 (모든 파일 목록 + 내용 해시 버전)
===================================================================== */
"use strict";
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = path.resolve(__dirname, "..");
const P = (...a) => path.join(ROOT, ...a);
const walk = (dir, ext) =>
  fs.existsSync(dir)
    ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
        d.isDirectory() ? walk(path.join(dir, d.name), ext) : ext.some((e) => d.name.endsWith(e)) ? [path.join(dir, d.name)] : []
      )
    : [];

/* ---------- 1) 이모지 → 일러스트 ---------- */
const icons = require("@iconify-json/fluent-emoji/icons.json");
const byEmoji = require("unicode-emoji-json/data-by-emoji.json");
// 이름이 다른 것 수동 지정
const OVERRIDE = {
  "👒": "womans-hat",
  "🔺": "red-triangle",
  "🔻": "red-triangle-pointed-down",
  "🅰️": "a-button-blood-type",
  "✖️": "multiply",
  "↩️": "right-arrow-curving-left",
  "🦸": "person-superhero",
  "👢": "womans-boot",
};
// 자연 음성 저장소 이름 — sw.js(옛 저장소 정리)와 voice.js(KP.VOICE_CACHE)가 함께 씀. 바꾸면 옛 저장소는 지워짐
const VOICE_CACHE = "kp-voice-1";
const CORE = ["kp", "GEN:emoji-map", "GEN:version", "art", "store", "settings", "audio", "voice", "GEN:clips", "ui", "drag", "paint", "notebook", "celebrate", "home", "village", "earn", "perfmon", "stats", "pages", "catalog"];

const srcFiles = [...walk(P("js"), [".js"]).filter((f) => !f.includes(path.join("js", "gen"))), ...walk(P("css"), [".css"])];
// 문법 검사: 깨진 파일이 하나라도 있으면 아무것도 바꾸지 않고 멈춤 (예전엔 그대로 묶여서 그 묶음의 놀이가 통째로 안 열렸음)
{
  const vm = require("vm");
  const broken = [];
  for (const f of srcFiles.filter((x) => x.endsWith(".js"))) {
    const code = fs.readFileSync(f, "utf8");
    if (/^\s*(import|export)\s/m.test(code)) continue; // 모듈 파일은 이 방법으로 검사할 수 없음
    try {
      new vm.Script(code, { filename: f });
    } catch (e) {
      broken.push(path.relative(ROOT, f) + " — " + e.message + " (" + ((/:(\d+)\n/.exec(e.stack || "") || [])[1] || "?") + "번째 줄)");
    }
  }
  if (broken.length) {
    console.error("✗ 문법 오류로 빌드를 멈췄습니다 (바뀐 것 없음):\n  " + broken.join("\n  "));
    process.exit(1);
  }
}
const RE = /(?:\p{Extended_Pictographic}|\p{Regional_Indicator})(?:️|⃣|[\u{1F3FB}-\u{1F3FF}]|‍(?:\p{Extended_Pictographic}|[♀♂])️?)*|[#*0-9]️⃣/gu;
const used = new Set();
for (const f of srcFiles) for (const m of fs.readFileSync(f, "utf8").match(RE) || []) used.add(m);

function slugOf(e) {
  if (OVERRIDE[e]) return OVERRIDE[e];
  const d = byEmoji[e] || byEmoji[e.replace(/️/g, "")] || byEmoji[e + "️"];
  if (!d) return null;
  return d.slug.replace(/_/g, "-");
}
function svgOf(slug) {
  // 2026-11-28 Gemini '미니 스티커 팝' 그림(검수 통과분만 tools/emoji-gem/<slug>.svg) — 있으면 Fluent 대신 씀
  const gem = P("tools", "emoji-gem", slug + ".svg");
  if (fs.existsSync(gem)) return fs.readFileSync(gem, "utf8").trim();
  let ic = icons.icons[slug];
  if (!ic && icons.aliases && icons.aliases[slug]) ic = icons.icons[icons.aliases[slug].parent];
  if (!ic) return null;
  const w = ic.width || icons.width || 32,
    h = ic.height || icons.height || 32;
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + " " + h + '">' + ic.body + "</svg>";
}
// 통째로 지우고 다시 쓰면 그 사이 열려 있는 앱에서 그림이 깨짐(404) → 바뀐 것만 쓰고, 안 쓰는 것만 지움
const eKeep = new Set(["LICENSE.txt"]);
fs.mkdirSync(P("assets", "e"), { recursive: true });
const map = {},
  missing = [];
for (const e of [...used].sort()) {
  const slug = slugOf(e);
  const svg = slug && svgOf(slug);
  if (!svg) {
    missing.push(e + (slug ? "(" + slug + ")" : ""));
    continue;
  }
  map[e] = slug;
  const noVs = e.replace(/️/g, "");
  if (noVs !== e) map[noVs] = slug;
  const ef = P("assets", "e", slug + ".svg");
  eKeep.add(slug + ".svg");
  if (!fs.existsSync(ef) || fs.readFileSync(ef, "utf8") !== svg) fs.writeFileSync(ef, svg);
}
for (const f of fs.readdirSync(P("assets", "e"))) if (!eKeep.has(f)) fs.rmSync(P("assets", "e", f));
// 일러스트 라이선스(MIT) 동봉 — 패키지에 LICENSE 파일이 없어 info.json(저작자·라이선스) + MIT 원문으로 작성
{
  const info = require("@iconify-json/fluent-emoji/info.json");
  fs.writeFileSync(
    P("assets", "e", "LICENSE.txt"),
    `Fluent Emoji — ${info.author.url} (${info.license.spdx}, ${info.license.url})\n\nMIT License\n\nCopyright (c) ${info.author.name}.\n\n` +
      'Permission is hereby granted, free of charge, to any person obtaining a copy\nof this software and associated documentation files (the "Software"), to deal\nin the Software without restriction, including without limitation the rights\nto use, copy, modify, merge, publish, distribute, sublicense, and/or sell\ncopies of the Software, and to permit persons to whom the Software is\nfurnished to do so, subject to the following conditions:\n\n' +
      "The above copyright notice and this permission notice shall be included in all\ncopies or substantial portions of the Software.\n\n" +
      'THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR\nIMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,\nFITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE\nAUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER\nLIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,\nOUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE\nSOFTWARE.\n'
  );
}
fs.mkdirSync(P("js", "gen"), { recursive: true });
// 자연 음성(미리 만든 음성 파일) 목록: tools/voice-clips.tsv → js/gen/clips.js  (문장 → 주소)
{
  const tsv = fs.existsSync(P("tools", "voice-clips.tsv")) ? fs.readFileSync(P("tools", "voice-clips.tsv"), "utf8") : "";
  // 음성 주소는 index.html 의 CSP(media-src·connect-src)가 허용한 서버여야 재생됨 → 템플릿에서 허용 목록을 읽어 대조
  const csp = (/Content-Security-Policy" content="([^"]+)"/.exec(fs.readFileSync(P("tools", "index.template.html"), "utf8")) || [])[1] || "";
  const hostsOf = (dir) =>
    new Set(
      ((new RegExp("(?:^|;)\\s*" + dir + "\\s([^;]*)").exec(csp) || [])[1] || "")
        .split(/\s+/)
        .filter((x) => /^https:\/\//.test(x))
        .map((x) => new URL(x).host)
    );
  const media = hostsOf("media-src"),
    conn = hostsOf("connect-src");
  const clips = {},
    bad = new Set();
  tsv.split("\n").forEach((l) => {
    const [t, , url] = l.split("\t");
    // 앱 안에 둔 음성(assets/voice/ — 잘라 만든 조각 등, 2026-11-28 '셋'): 서버 검사 없이 그대로
    if (t && url && /^assets\/voice\/[\w.-]+\.(wav|mp3)$/.test(url.trim())) {
      if (!fs.existsSync(P(...url.trim().split("/")))) throw new Error("voice-clips.tsv 의 앱 안 음성 파일이 없습니다: " + url.trim());
      return void (clips[t.trim()] = url.trim());
    }
    if (!t || !url || !/^https:\/\//.test(url.trim())) return;
    const host = new URL(url.trim()).host;
    if (!media.has(host) || !conn.has(host)) return void bad.add(host);
    clips[t.trim()] = url.trim();
  });
  if (bad.size)
    throw new Error("음성 주소의 서버(" + [...bad].join(", ") + ")가 tools/index.template.html 의 CSP(media-src, connect-src)에 없습니다. 템플릿 CSP에 추가하거나 voice-clips.tsv 주소를 고치세요.");
  fs.writeFileSync(
    P("js", "gen", "clips.js"),
    "/* 자동 생성 — tools/voice-clips.tsv (ElevenLabs 음성, Higgsfield 생성) */\nKP.VOICE_CLIPS=" + JSON.stringify(clips) + ";\nKP.VOICE_CACHE=" + JSON.stringify(VOICE_CACHE) + ";\n" +
      // 앱 안 음성은 전체 주소로 바꿔 둠 — 저장소(Cache) 열쇠가 전체 주소라, 상대 주소면 '받아 둔 것'으로 못 알아보고 정리 때 지워 버림
      "(function(M){for(var k in M)if(!/^https?:/.test(M[k]))M[k]=new URL(M[k],location.href).href;})(KP.VOICE_CLIPS);\n"
  );
  console.log(" 자연 음성 " + Object.keys(clips).length + "개");
}
// 홈 화면 아이콘(놀이 카드·탭·마스코트·버튼)은 미리 구운 webp 를 씀 — tools/render-icons.js (SVG 를 켤 때마다 그리는 비용 절약)
const homeEmoji = new Set(["📒", "🖼️", "🎵", "⚙️", "🏅"]); // home.js 의 버튼·배지
for (const g of walk(P("js", "games"), [".js"])) for (const m of fs.readFileSync(g, "utf8").matchAll(/icon:\s*"([^"]+)"/g)) homeEmoji.add(m[1]);
for (const m of fs.readFileSync(P("js", "core", "ui.js"), "utf8").matchAll(/(?:icon|MASCOT)\s*[:=]\s*"([^"]+)"/g)) homeEmoji.add(m[1]);
const homeSlugs = [...new Set([...homeEmoji].map((e) => map[e]).filter(Boolean))].sort();
let pre = {};
{
  const listFile = P("js", "gen", ".home-icons.json");
  fs.writeFileSync(listFile, JSON.stringify(homeSlugs));
  let r;
  try {
    r = JSON.parse(require("child_process").execFileSync(process.execPath, [P("tools", "render-icons.js"), listFile], { encoding: "utf8" }) || "{}");
  } catch (e) {
    r = { skipped: true, reason: String(e.message || e).split("\n")[0] }; // 굽기 실패해도 빌드는 계속 (이미 구운 것은 그대로 씀)
  } finally {
    fs.rmSync(listFile, { force: true });
  }
  if (r.skipped) console.warn(" ⚠ 홈 아이콘 미리 굽기 건너뜀: " + r.reason + " (SVG 로 동작)");
  else console.log(" 홈 아이콘 " + r.total + "개 (새로 구움 " + r.rendered + "개)");
  for (const sl of homeSlugs) if (fs.existsSync(P("assets", "ep", sl + ".webp"))) pre[sl] = 1;
}
// 점토 그림(assets/clay/<슬러그>.webp) 목록 — 놀이 등록에 art:"clay" 라고 적은 놀이에서만 씀 (js/core/art.js). 하위 폴더(pose 등)는 목록에 넣지 않음
const clayFiles = fs.existsSync(P("assets", "clay")) ? fs.readdirSync(P("assets", "clay")).filter((f) => f.endsWith(".webp")).map((f) => f.slice(0, -5)).sort() : [];
{
  const known = new Set(Object.values(map));
  const lost = clayFiles.filter((f) => !known.has(f));
  if (lost.length) console.warn(" ⚠ 이름이 맞는 이모지가 없는 점토 그림(쓰이지 않음): " + lost.join(", "));
}
fs.writeFileSync(P("js", "gen", "emoji-map.js"), "/* 자동 생성 — tools/build.js */\nKP.EMAP=" + JSON.stringify(map) + ";\nKP.EPRE=" + JSON.stringify(pre) + ";\nKP.ECLAY=" + JSON.stringify(clayFiles) + ";\n");

/* ---------- 2) 폰트 ---------- */
const fontDir = P("node_modules", "@fontsource", "jua");
fs.rmSync(P("fonts"), { recursive: true, force: true });
fs.mkdirSync(P("fonts"), { recursive: true });
let fcss = fs.readFileSync(path.join(fontDir, "index.css"), "utf8");
fcss = fcss
  .replace(/url\(\.\/files\/([^)]+?\.woff2)\) format\('woff2'\), url\(\.\/files\/[^)]+?\.woff\) format\('woff'\)/g, (m, f) => {
    fs.copyFileSync(path.join(fontDir, "files", f), P("fonts", f));
    return "url(../fonts/" + f + ") format('woff2')";
  })
  .replace(/font-display: swap/g, "font-display: block");
fs.writeFileSync(P("css", "fonts.css"), "/* 자동 생성 — 주아체 (OFL-1.1) */\n" + fcss);
fs.copyFileSync(path.join(fontDir, "LICENSE"), P("fonts", "LICENSE-OFL.txt")); // 폰트 라이선스 동봉

/* ---------- 3) index.html ---------- */
const gameFiles = walk(P("js", "games"), [".js"]).map((f) => path.relative(ROOT, f).split(path.sep).join("/")).sort();
const gameCss = walk(P("css", "games"), [".css"]).map((f) => path.relative(ROOT, f).split(path.sep).join("/")).sort();
const coreFiles = CORE.map((c) => (c.startsWith("GEN:") ? "js/gen/" + c.slice(4) + ".js" : "js/core/" + c + ".js"));
const allScripts = [...coreFiles, ...gameFiles, "js/core/app.js"];
// 묶음(번들): 켤 때 파일 107개를 하나씩 꺼내 읽는 대기가 시작 시간의 대부분이라(2026-11-06 측정, 묶으면 홈 표시 약 -40%)
// 코어·공용은 한 묶음, 놀이는 탭(폴더)별 묶음으로 이어 붙여 js/gen/ 에 생성. 원본 파일은 그대로 두고(편집·시험판·도구용) index.html 은 묶음만 부름.
// version.js(매 빌드 바뀜)·clips.js(음성 추가 때만 바뀜)는 따로 두어 업데이트 때 받는 양을 줄임. 파일 사이는 ";" 로 끊어 자동 세미콜론 문제 방지.
const bundle = (name, files) => {
  const body = files.map((p) => "\n/* ==== " + p + " ==== */\n" + fs.readFileSync(P(p), "utf8").replace(/\r\n/g, "\n")).join("\n;\n");
  fs.writeFileSync(P("js", "gen", name), "/* 자동 생성 — tools/build.js 묶음. 고치려면 원본(" + files.length + "개)을 고치고 다시 빌드 */\n" + body);
  return "js/gen/" + name;
};
const sharedFiles = gameFiles.filter((g) => g.startsWith("js/games/_shared/"));
const gameDirs = [...new Set(gameFiles.filter((g) => !sharedFiles.includes(g)).map((g) => g.split("/")[2]))].sort();
const loadScripts = [
  bundle("core.bundle.js", [...coreFiles.filter((c) => !/\/(version|clips)\.js$/.test(c)), ...sharedFiles]),
  "js/gen/version.js",
  "js/gen/clips.js",
  ...gameDirs.map((d) => bundle("games-" + d + ".bundle.js", gameFiles.filter((g) => g.startsWith("js/games/" + d + "/")))),
  "js/core/app.js",
];

/* ---------- 4) 버전 + sw.js ---------- */
const optional = (f) => /^(assets|fonts|icons)\//.test(f); // sw.js 설치 때 몇 개 실패해도 되는 파일(그림·폰트)
const versioned = ["css/app.css", "css/fonts.css", ...gameCss, ...loadScripts]; // index.html 에서 ?v=버전 을 붙여 부르는 파일
const precache = [
  "./",
  "index.html",
  "manifest.webmanifest",
  ...versioned,
  ...walk(P("fonts"), [".woff2"]).map((f) => "fonts/" + path.basename(f)),
  ...walk(P("assets"), [".svg", ".png", ".jpg", ".webp", ".mp3", ".m4a", ".wav", ".glb", ".bin"]).map((f) => path.relative(ROOT, f).split(path.sep).join("/")),
  ...walk(P("vendor"), [".js"]).map((f) => "vendor/" + path.basename(f)), // 3D 동물원(Three.js) — 필요할 때만 불러오지만 오프라인용으로 미리 저장
  ...walk(P("icons"), [".png"]).map((f) => "icons/" + path.basename(f)),
];
// 지문 계산용 읽기: 글자 파일은 줄바꿈을 LF 로 맞춤 (Windows 에서 CRLF 로 받아도 GitHub 은 LF 로 줌 → 지문이 어긋나면 업데이트 실패)
const readForHash = (f) => {
  const b = fs.readFileSync(P(f));
  return /\.(js|css|html|svg|json|webmanifest|txt)$/i.test(f) ? Buffer.from(b.toString("utf8").replace(/\r\n/g, "\n"), "utf8") : b;
};
const h = crypto.createHash("sha1");
for (const f of precache) if (f !== "./" && f !== "index.html" && f !== "js/gen/version.js" && fs.existsSync(P(f))) h.update(f).update(readForHash(f));
const VERSION = h.digest("hex").slice(0, 8);
const d = new Date(Date.now() + 9 * 3600e3); // KST
const stamp = d.toISOString().slice(0, 16).replace("T", " ");
// 사용 통계 서버 주소(비밀 아님): .env 의 KP_STATS_URL — 없으면 아래 기본값, 둘 다 없으면 빈 값(앱은 아무것도 보내지 않음)
const STATS_URL_DEFAULT = "";
const envStats = (() => {
  try {
    return (/^\s*KP_STATS_URL\s*=\s*(\S+)/m.exec(fs.readFileSync(P(".env"), "utf8")) || [])[1] || "";
  } catch (e) {
    return "";
  }
})();
const STATS_URL = (envStats || STATS_URL_DEFAULT).replace(/^["']|["']$/g, "");
// 홈 버튼 그림(assets/icons/*.webp, 힉스필드 스티커 그림, 2026-11-28) 목록 — KP.art 가 있으면 그림, 없으면 이모지
// 놀이 화면 안 작은 단추 그림(assets/ui/*.svg, Gemini 시안 '미니 스티커 팝', 2026-11-28) — KP.ui 가 있으면 그림, 없으면 이모지
const UI_ICONS = fs.existsSync(P("assets", "ui")) ? fs.readdirSync(P("assets", "ui")).filter((f) => f.endsWith(".svg")).map((f) => f.slice(0, -4)).sort() : [];
const ICON_ART = fs.existsSync(P("assets", "icons")) ? fs.readdirSync(P("assets", "icons")).filter((f) => f.endsWith(".webp")).map((f) => f.slice(0, -5)).sort() : [];
// 홈(점토 마을) 그림(assets/home/*.webp, tools/home-art.js 로 구움) 목록 — 있는 것만 쓰고, 없으면 예전 그림으로 (village.js)
// 업데이트 소식(tools/whatsnew.txt): "## 날짜" 묶음들. 맨 위 묶음 위 3줄 = 업데이트 창(sw.js 가 알려 줌)·적용 뒤 알림, 최근 8묶음 = 설정의 '업데이트 소식'
const NEWS_LOG = [];
if (fs.existsSync(P("tools", "whatsnew.txt")))
  for (const l of fs.readFileSync(P("tools", "whatsnew.txt"), "utf8").split(/\r?\n/).map((x) => x.trim())) {
    if (l.startsWith("## ")) NEWS_LOG.push({ d: l.slice(3).trim(), items: [] });
    else if (l && !l.startsWith("#") && NEWS_LOG.length && NEWS_LOG[NEWS_LOG.length - 1].items.length < 8) NEWS_LOG[NEWS_LOG.length - 1].items.push(l);
  }
NEWS_LOG.splice(8);
const NEWS = NEWS_LOG.length ? NEWS_LOG[0].items.slice(0, 3) : [];
const HOME_ART = fs.existsSync(P("assets", "home")) ? fs.readdirSync(P("assets", "home")).filter((f) => f.endsWith(".webp")).map((f) => f.slice(0, -5)).sort() : [];
fs.writeFileSync(P("js", "gen", "version.js"), "/* 자동 생성 */\nKP.VERSION=" + JSON.stringify(VERSION + " (" + stamp + " KST)") + ";\nKP.STATS_URL=" + JSON.stringify(STATS_URL) + ";\nKP.FILES_N=" + (precache.length - 2) + ";\nKP.NEWS=" + JSON.stringify(NEWS) + ";\nKP.NEWS_LOG=" + JSON.stringify(NEWS_LOG) + ";\nKP.HOME_ART=" + JSON.stringify(HOME_ART) + ";\nKP.ICON_ART=" + JSON.stringify(ICON_ART) + ";\nKP.UI_ICONS=" + JSON.stringify(UI_ICONS) + ";\n");

// 파일마다 내용 지문(8자리) — 내용이 바뀐 파일만 주소(?v=)가 바뀌어, 업데이트 때 바뀐 파일만 새로 받음
const FH = {};
for (const f of precache) if (f !== "./" && f !== "index.html" && fs.existsSync(P(f))) FH[f] = crypto.createHash("sha1").update(readForHash(f)).digest("hex").slice(0, 8);
const vurl = (f) => f + "?v=" + (FH[f] || VERSION);

const tpl = fs.readFileSync(P("tools", "index.template.html"), "utf8");
const html = tpl
  .replace(/(href|src)="([^"?]+)\?v=__VERSION__"/g, (m, a, f) => a + '="' + vurl(f) + '"')
  .replace(/__VERSION__/g, VERSION)
  .replace("__GAME_CSS__", gameCss.map((c) => '<link rel="stylesheet" href="' + vurl(c) + '">').join("\n"))
  .replace("__SCRIPTS__", loadScripts.map((s) => '<script src="' + vurl(s) + '"></script>').join("\n"))
  .replace("</html>", "<!-- kp:" + VERSION + " -->\n</html>"); // 서비스 워커가 '이 버전' 화면인지 알아보는 표시
fs.writeFileSync(P("index.html"), html);
// 서비스 워커가 저장할 주소 → 지문 (코드·스타일은 주소에 지문이 들어 있고, 그림·폰트는 주소 그대로 + 지문으로 바뀜 여부 확인)
const urlOf = (f) => (versioned.includes(f) ? vurl(f) : f);
const MAN_CORE = {},
  MAN_EXTRA = {};
for (const f of precache) {
  if (f === "./" || f === "index.html") continue;
  (optional(f) ? MAN_EXTRA : MAN_CORE)[urlOf(f)] = FH[f] || VERSION;
}

const sw = `/* 자동 생성 — tools/build.js. 아이 놀이터 오프라인 실행용 */
const VERSION = ${JSON.stringify(VERSION)};
// 저장소는 하나로 고정 — 새 버전은 지난번 목록과 지문을 비교해 바뀐/새 파일만 받고, 빠진 파일은 지움
const CACHE = "kp-app";
const MANIFEST = "__kp_manifest__"; // 지난번에 받은 파일 목록과 지문 (저장소 안에 보관)
const VOICE_CACHE = ${JSON.stringify(VOICE_CACHE)};
// 꼭 필요한 파일(화면·코드·스타일) — 하나라도 못 받으면 설치 실패(옛 버전 그대로 유지)
const CORE = ${JSON.stringify(MAN_CORE)};
// 그림·폰트 — 몇 개 못 받아도(404·429) 설치는 진행, 빠진 건 쓸 때 받음
const EXTRA = ${JSON.stringify(MAN_EXTRA)};
const ALWAYS = ["./", "index.html"]; // 화면은 늘 새로
const req = (f) => new Request(f, { cache: "reload" });
const abs = (f) => new URL(f, self.registration.scope).href;
// 저장소는 한 번 열어 두고 같이 씀 (요청 100여 개가 저마다 열던 비용 절약). 열기 실패 때는 다음 요청이 다시 시도
let cacheP = null;
const openCache = () => cacheP || (cacheP = caches.open(CACHE).catch((e) => { cacheP = null; throw e; }));
const KNOWN = new Set([...ALWAYS, ...Object.keys(CORE), ...Object.keys(EXTRA)].map(abs));
const SHELL = new Set(ALWAYS.map(abs)); // 앱 화면 주소(루트·index.html) — 이 주소로 열 때만 저장본 화면을 줌 (lab/ 등 다른 페이지는 제외)
async function getMan(c, key) {
  try {
    const r = await c.match(key);
    return r ? await r.json() : {};
  } catch (e) {
    return {};
  }
}
const PREV = "__kp_manifest_prev__";
const UPD = "__kp_update_stats__"; // 이번 설치에서 받은 양 (넘겨받은 뒤 화면에 알리고 지움) // 직전 버전 목록 — 열려 있는 옛 화면이 쓰던 파일을 한 버전 동안 남겨 둠
const jres = (o) => new Response(JSON.stringify(o), { headers: { "Content-Type": "application/json" } });
// 받은 내용의 지문(build.js 와 같은 sha1 앞 8자리)
// 글자 파일은 줄바꿈을 LF 로 맞춰 계산 (build.js 의 readForHash 와 같은 규칙)
const TEXT = /\\.(js|css|html|svg|json|webmanifest|txt)(\\?|$)/i;
async function hashOf(r, url) {
  let buf = await r.clone().arrayBuffer();
  if (TEXT.test(url || "")) buf = new TextEncoder().encode(new TextDecoder().decode(buf).replace(/\\r\\n/g, "\\n"));
  const d = await crypto.subtle.digest("SHA-1", buf);
  return [...new Uint8Array(d)].map((x) => x.toString(16).padStart(2, "0")).join("").slice(0, 8);
}
// ---- 이어 받는 설치 (2026-12-25) ----
// 예전: 2,600여 개(약 88MB)를 전부 받아 메모리에 쥐고 있다가 끝에 한꺼번에 저장 → 중간에 끊기면 저장된 것이 0 (처음부터 다시)
// 지금: 받은 파일은 지문을 확인한 즉시 저장(메모리에 쌓지 않음). 다시 설치할 때 지문이 맞는 저장본은 다시 받지 않음
//  - 옛 버전이 안 쓰는 주소(새 파일, 주소에 지문이 든 코드)는 본 저장소에 바로 저장 — 옛 버전은 그 주소를 부르지 않음
//  - 옛 버전이 쓰는 주소(내용만 바뀐 그림 등)는 임시 저장소(STAGE)에 두었다가, 전부 확인된 뒤에 본 저장소로 옮김
//  - 새 버전으로 넘어가는 규칙은 그대로: 모든 파일의 지문이 확인된 뒤에만 화면(index.html)·목록을 바꿈. 틀리면 옛 버전 유지
const STAGE = "kp-app-next";
const HK = "x-kp-h"; // 저장한 응답에 붙이는 지문 표시 — 끊겼다 다시 설치할 때 '이미 받아 확인한 파일'을 알아봄
const POOL = 6; // 동시에 받는 개수
const WAITS = [600, 2000, 5000]; // 받기 실패 때 다시 시도 전 기다림(ms) — 3번 다시
const SOFT_MAX = 20; // 그림·폰트 중 '잠깐 안 됨'(끊김·서버 바쁨)이 이 개수를 넘으면 설치를 멈춤 → 다음에 이어 받음 (저장 실패는 하나라도 바로 멈춤)
const TIMEOUT = 60000; // 파일 하나를 기다리는 한도(ms) — 멈춘 와이파이에서 설치가 끝없이 매달리지 않게
const TRY = "__kp_try__"; // 이 버전 설치가 '그림·폰트가 많이 안 됨'으로 멈춘 횟수 { v, n }
const TRY_MAX = 3; // 이만큼 멈췄으면 다음부터는 빠진 그림은 건너뛰고 설치를 끝냄(빠진 건 쓸 때 받음) — 늘 오류를 내는 파일 때문에 업데이트가 영영 안 되는 일 방지
const BUSY = "__kp_installing__"; // 지금 설치 중인 버전 { v } — 앞 버전의 정리(activate)가 이 표시를 보면 지우기를 건너뜀(설치 중인 파일을 지우지 않게)
const openStage = () => caches.open(STAGE);
// 인터넷이 살아 있는지 작은 파일 하나로 확인(3초 동안은 지난 답을 씀) — '인터넷이 끊김'과 '이 파일들만 안 됨'을 가름
let liveAt = 0,
  liveOk = false;
async function online() {
  if (Date.now() - liveAt < 3000) return liveOk;
  const ac = typeof AbortController === "function" ? new AbortController() : null;
  const t = ac ? setTimeout(() => ac.abort(), 10000) : 0;
  try {
    liveOk = (await fetch(req("manifest.webmanifest"), ac ? { signal: ac.signal } : undefined)).ok;
  } catch (e) {
    liveOk = false;
  } finally {
    clearTimeout(t);
  }
  liveAt = Date.now();
  return liveOk;
}
const nap = (ms) => new Promise((r) => setTimeout(r, ms));
async function hashBuf(buf, url) {
  if (TEXT.test(url || "")) buf = new TextEncoder().encode(new TextDecoder().decode(buf).replace(/\\r\\n/g, "\\n"));
  const d = await crypto.subtle.digest("SHA-1", buf);
  return [...new Uint8Array(d)].map((x) => x.toString(16).padStart(2, "0")).join("").slice(0, 8);
}
// 인터넷에서 파일 하나 받기 (끊김·서버 바쁨은 몇 번 다시, '없는 파일'(404 등)은 바로 포기)
async function grab(url) {
  for (let n = 0; ; n++) {
    const ac = typeof AbortController === "function" ? new AbortController() : null;
    const t = ac ? setTimeout(() => ac.abort(), TIMEOUT) : 0;
    try {
      const r = await fetch(req(url), ac ? { signal: ac.signal } : undefined);
      if (!r.ok) throw Object.assign(new Error(url + " " + r.status), { kpGone: r.status >= 400 && r.status < 500 && r.status !== 408 && r.status !== 429 });
      return { buf: await r.arrayBuffer(), type: r.headers.get("content-type") || "" };
    } catch (err) {
      if ((err && err.kpGone) || n >= WAITS.length) throw err;
    } finally {
      clearTimeout(t);
    }
    await nap(WAITS[n]);
  }
}
// 이 파일이 이미 있으면 그대로, 없으면 받아 지문을 확인하고 곧바로 저장. 돌려주는 값: { stage: 임시 저장소에 있음(끝에 옮김), net: 이번에 인터넷에서 받은 크기 }
async function need(c, old, url, hash, migrate) {
  const hit = await c.match(url);
  const hk = hit ? hit.headers.get(HK) : null;
  if (hit && (url.endsWith("?v=" + hash) || (hk ? hk === hash : old[url] === hash))) return {}; // 주소에 지문이 있거나, 지난번 지문과 같거나, 지난 설치 시도에서 받아 둔 것
  const stage = await openStage();
  const st = await stage.match(url);
  if (st && st.headers.get(HK) === hash) return { stage: true }; // 지난 설치 시도에서 임시 저장소에 받아 둔 것
  let got = null,
    net;
  if (migrate) {
    // 처음 이 방식으로 바뀔 때: 옛 저장소의 그림·폰트를 내용이 같을 때만 옮겨 씀
    const prev = await caches.match(url);
    if (prev && (await hashOf(prev, url)) === hash) got = { buf: await prev.arrayBuffer(), type: prev.headers.get("content-type") || "" };
  }
  if (!got) {
    got = await grab(url);
    // 받은 내용이 이 버전의 지문과 같은지 확인 (받는 도중 다음 배포가 올라오면 다른 버전 내용이 섞일 수 있음 → 설치 중단, 다음에 다시)
    if ((await hashBuf(got.buf, url)) !== hash) throw Object.assign(new Error(url + " 내용이 이 버전과 다름"), { kpMismatch: true });
    net = got.buf.byteLength; // 인터넷에서 받은 크기(바이트) — 알림용
  }
  const hd = { "Content-Length": String(got.buf.byteLength) };
  hd[HK] = hash;
  if (got.type) hd["Content-Type"] = got.type;
  // 옛 버전이 이 주소를 쓰고 있으면(저장본이 있으면) 임시 저장소로, 아니면 본 저장소로 바로
  try {
    await (hit ? stage : c).put(url, new Response(got.buf, { headers: hd }));
  } catch (err) {
    throw Object.assign(new Error(url + " 저장 실패: " + (err && err.name)), { kpStore: true }); // 저장 공간 부족 등
  }
  return { stage: !!hit, net };
}
// 여러 개를 동시에 n 개씩 처리. 하나라도 던지면 새로 시작하지 않고(하던 것만 마치고) 그 오류를 던짐
async function pool(items, n, fn) {
  let i = 0,
    stop = null;
  const run = async () => {
    while (i < items.length && !stop) {
      const it = items[i++];
      try {
        await fn(it);
      } catch (err) {
        stop = stop || err;
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, run));
  if (stop) throw stop;
}
// 화면에 진행 상황 알리기 (화면 쪽 app.js 가 '받는 중' 알림·'새 버전 준비' 창을 띄움)
// (clients.postMessage 로 보내면 다음 업데이트 때 새 서비스 워커가 '대기'에서 안 넘어가 앱이 안 열리는 문제가 있어 방송 채널로 보냄 — 2026-10-20 시험으로 확인)
const updCh = typeof BroadcastChannel === "function" ? new BroadcastChannel("kp-update") : null;
async function tell(m) {
  if (updCh) updCh.postMessage(Object.assign({ kp: "update" }, m));
}
self.addEventListener("install", (e) => {
  e.waitUntil(
    (async () => {
     try {
      const c = await openCache();
      const old = await getMan(c, MANIFEST);
      const migrate = !Object.keys(old).length;
      const tries = await getMan(c, TRY);
      const lenient = tries.v === VERSION && tries.n >= TRY_MAX;
      // 1) 화면: 이 버전 화면인지 확인만 하고 쥐고 있다가 맨 끝에 저장 (중간에 실패하면 화면·목록은 안 바뀜 → 옛 버전 그대로)
      const page = await Promise.all(ALWAYS.map(async (f) => {
        const r = await fetch(req(f));
        const t = r.ok ? await r.clone().text() : "";
        if (!t.includes("kp:" + VERSION)) throw new Error(f + " 이 버전 화면이 아님"); // 와이파이 로그인 화면·옛 화면 방지
        return [f, new Response(t, { headers: { "Content-Type": "text/html; charset=utf-8" } })]; // 리다이렉트 표시 등이 붙지 않은 깨끗한 응답으로 저장 (fetch 쪽과 같은 형태)
      }));
      // 설치 중 표시 — 파일을 쓰기 전에 먼저 적음(앞 버전의 정리가 겹쳐도 이 설치의 파일을 지우지 않게). 다 끝나면 지움
      await c.put(BUSY, jres({ v: VERSION, at: Date.now() }));
      // 설치에 실패한 '다른 버전'이 남긴 코드 파일(주소에 지문이 든 것) 치우기 — 안 치우면 실패한 버전마다 쌓여 공간을 먹음(2026-12-25 시험 t4)
      // 지금 화면(저장된 index.html)이 부르는 파일이 모두 지난 목록에 있을 때만(=화면과 목록이 같은 버전일 때만) 치움. 지난 목록·직전 목록·이 버전의 파일은 남김
      if (!migrate) {
        try {
          const cur = await c.match("index.html");
          const refs = cur ? [...(await cur.text()).matchAll(/(?:src|href)="([^"]+\\?v=[^"]+)"/g)].map((m) => m[1]) : [];
          if (refs.length && refs.every((u) => old[u] !== undefined)) {
            const mine = new Set([...KNOWN, ...Object.keys(old).map(abs), ...Object.keys(await getMan(c, PREV)).map(abs)]);
            for (const r of await c.keys()) if (r.url.includes("?v=") && !mine.has(r.url)) await c.delete(r);
          }
        } catch (e) {}
      }
      const core = Object.entries(CORE);
      const extra = Object.entries(EXTRA);
      const total = core.length + extra.length;
      let done = 0,
        changed = 0, // 지난 버전과 달라진 파일 수 (이번 시도에서 받았든, 지난 시도에서 받아 뒀든)
        fetched = 0,
        bytes = 0,
        soft = 0,
        told = 0;
      const man = {};
      const moves = []; // 임시 저장소 → 본 저장소로 옮길 것 [주소, 지문, 그림·폰트인지]
      const exDrop = [];
      const note = async (u, h, r) => {
        if (r) {
          man[u] = h;
          if (r.stage) moves.push([u, h]);
          if (old[u] !== h) changed++;
          if (r.net !== undefined) {
            fetched++;
            bytes += r.net;
          }
        }
        done++;
        if (done === total || Date.now() - told > 250) {
          told = Date.now();
          await tell({ phase: "progress", done, total, changed, fetched, bytes });
        }
      };
      // 2) 꼭 필요한 파일: 하나라도 못 받으면 설치 실패 (받아 둔 것은 남아서 다음 시도 때 다시 받지 않음)
      await pool(core, POOL, async ([u, h]) => note(u, h, await need(c, old, u, h, false)));
      // 3) 그림·폰트: 없는 파일(404)은 건너뜀(쓸 때 받음). 끊김·저장 실패가 많으면 설치를 멈추고 다음에 이어 받음. 내용이 다르면(받는 도중 다른 배포) 바로 멈춤
      const opt = new Set();
      await pool(extra, POOL, async ([u, h]) => {
        let r = null;
        try {
          r = await need(c, old, u, h, migrate);
          if (r.stage) opt.add(u);
        } catch (err) {
          if (err && err.kpMismatch) throw err;
          // 저장 공간 부족은 하나라도 건너뛰지 않고 멈춤(옛 버전 그대로, 화면에 '공간 부족' 알림) — 예전엔 20개까지는 건너뛰어, 바뀐 그림 몇 개뿐인 업데이트가
          // 꽉 찬 기기에서 '옛 그림은 지우고 새 그림은 못 넣은 채' 알림 없이 끝났음(2026-12-25 시험 t3). 공간이 생기면 이어 받음
          if (err && err.kpStore) throw err;
          if (!(err && err.kpGone) && ++soft > SOFT_MAX) {
            // 인터넷이 끊긴 것이면 그냥 멈춤(횟수에 안 셈, 다음에 이어 받음). 인터넷은 되는데 이 파일들만 안 되면 횟수를 세고, TRY_MAX 번 뒤부터는 건너뜀
            const alive = await online();
            if (!alive || !lenient) throw Object.assign(err || new Error("soft"), { kpSoft: alive });
          }
          if (old[u] && old[u] !== h) exDrop.push(u); // 바뀐 걸 못 받음 → 옛 것을 지워 쓸 때 새로 받게
        }
        await note(u, h, r);
      });
      // 4) 여기까지 모두 확인됐을 때만 바꾸기 시작 (코드 → 그림 → 화면 순, 화면이 마지막이라 중간에 멈춰도 옛 화면으로 열림)
      //    임시 저장소는 다 끝난 뒤에 지움 — 옮기다 멈춰도 다음 시도 때 다시 받지 않고 이어서 옮김
      const stage = await openStage();
      for (const [u] of moves) {
        if (opt.has(u)) continue;
        const r = await stage.match(u);
        if (!r) throw new Error(u + " 임시 저장본이 없음");
        await c.put(u, r);
        await stage.delete(u); // 옮긴 것은 임시 저장소에서 바로 지움(같은 내용이 두 군데 자리를 차지하지 않게). 여기서 멈춰도 다음 설치가 본 저장소의 지문 표시를 보고 이어 감
      }
      for (const [u] of moves) {
        if (!opt.has(u)) continue;
        try {
          const r = await stage.match(u);
          if (!r) throw new Error(u);
          try {
            await c.put(u, r.clone());
          } catch (e1) {
            await c.delete(u); // 자리가 모자라 못 넣음 → 어차피 바뀔 옛 것을 먼저 지워 자리를 만들고 다시 (예전엔 새 것·옛 것 둘 다 잃었음 — 시험 t4 move)
            await c.put(u, r);
          }
          await stage.delete(u);
        } catch (err) {
          delete man[u]; // 저장 공간 부족 등 — 이 파일만 빠짐(쓸 때 받음)
          exDrop.push(u);
        }
      }
      for (const u of exDrop) await c.delete(u);
      // 목록에 적을 파일이 정말 저장돼 있는지 마지막으로 확인 — 앞 버전의 정리(activate)가 이 설치와 겹쳐 방금 받은 파일을 지운 드문 경우, 다시 받아 채움
      const have = new Set((await c.keys()).map((r) => r.url));
      for (const u of Object.keys(man)) {
        if (have.has(abs(u))) continue;
        try {
          const r = await need(c, old, u, man[u], false);
          if (r.stage) {
            const s = await stage.match(u);
            if (!s) throw new Error(u + " 임시 저장본이 없음");
            await c.put(u, s);
          }
        } catch (err) {
          if (CORE[u]) throw err; // 꼭 필요한 파일이면 설치 실패 → 다음에 다시
          delete man[u]; // 그림·폰트는 목록에서 빼 둠(쓸 때 받고 다음 설치 때 채움)
        }
      }
      for (const [f, r] of page) await c.put(f, r);
      await c.put(PREV, jres(old));
      await c.put(MANIFEST, jres(man));
      await caches.delete(STAGE);
      // 옛 방식 저장소(kids-playground-버전)는 새 방식으로 한 번 바뀐 다음 업데이트 때 지움 (열려 있던 옛 화면 보호)
      if (!migrate) for (const k of await caches.keys()) if (k.startsWith("kids-playground-")) await caches.delete(k);
      // '준비됐어요'는 새 서비스 워커가 완전히 넘겨받은 뒤(activate)에 알림 — 넘겨받는 순간 화면이 그림을 불러오면 넘겨받기가 멈춰 앱이 안 열리는 문제가 있었음(2026-10-20 시험으로 확인)
      await c.delete(TRY);
      await c.put(UPD, jres({ v: VERSION, changed, fetched, bytes, miss: total - Object.keys(man).length }));
      await c.delete(BUSY); // 목록(MANIFEST)을 저장한 뒤에 지움 — 앞 버전의 정리는 '표시가 없으면 목록을 믿고', '표시가 있으면 건너뜀'
      await self.skipWaiting();
     } catch (err) {
      if (err && err.kpSoft) {
        try {
          const c = await openCache();
          const t = await getMan(c, TRY);
          await c.put(TRY, jres({ v: VERSION, n: (t.v === VERSION ? t.n || 0 : 0) + 1 }));
        } catch (e) {}
      }
      // 왜 멈췄는지 화면에 알림: full=저장 공간 부족, net=인터넷 끊김·파일 못 받음(다음에 이어 받음), mix=받는 도중 새 배포(곧 다시)
      let why = err && err.kpStore ? "full" : err && err.kpMismatch ? "mix" : "net";
      if (why === "net" && err && /Quota/i.test((err.name || "") + (err.message || ""))) why = "full";
      await tell({ phase: "fail", why });
      throw err; // 설치 실패 → 옛 버전 그대로 (받아 둔 파일은 남겨 둠 — 다음 설치 때 이어 받음)
     }
    })()
  );
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    (async () => {
      // 옛 음성 저장소 지우기
      for (const k of await caches.keys()) if (k !== CACHE && k !== VOICE_CACHE && k !== STAGE && !k.startsWith("kids-playground-")) await caches.delete(k); // 임시 저장소는 설치가 스스로 지움(다음 버전 설치가 벌써 쓰고 있을 수 있어 여기서는 안 지움)
      // 이번 목록과 직전 버전 목록, 지금 저장된 목록(다음 버전이 벌써 설치를 끝냈을 때) 어디에도 없는 파일만 지움
      // 다음 버전 설치와 겹쳐도 그 설치가 방금 받은 파일을 지우지 않게(2026-12-25 시험 t1): ① 지울 후보(저장된 주소)를 '먼저' 찍어 두고 ② 그 뒤에 설치 중 표시·목록을 읽음
      //  → 찍은 뒤에 생긴 파일은 후보에 없고, 찍기 전에 생긴 파일은 '설치 중 표시'(건너뜀)나 '새 목록'(남김) 중 하나에 반드시 걸림
      const c = await openCache();
      const keys = await c.keys();
      const busy = await getMan(c, BUSY);
      const man = await getMan(c, MANIFEST);
      const keep = new Set([...KNOWN, ...Object.keys(await getMan(c, PREV)).map(abs), ...Object.keys(man).map(abs), abs(MANIFEST), abs(PREV), abs(UPD), abs(TRY), abs(BUSY)]);
      if (!busy.v || busy.v === VERSION) for (const r of keys) if (!keep.has(r.url)) await c.delete(r);
      // 꼭 필요한 파일, 그리고 목록에 '받았다'고 적힌 그림·폰트가 저장소에 없으면 다시 받아 채움 — 이미 배포된 옛 서비스 워커의 정리가 이 버전 설치와 겹쳐 지운 드문 경우(인터넷이 될 때만, 15초 한도, 안 돼도 넘겨받기는 계속)
      const have = new Set(keys.map((r) => r.url));
      const want = Object.assign({}, CORE);
      for (const u of Object.keys(man)) if (EXTRA[u] !== undefined && EXTRA[u] === man[u]) want[u] = man[u];
      const lost = Object.keys(want).filter((u) => !have.has(abs(u)));
      if (lost.length) {
        const heal = (async () => {
          if (!(await online())) return;
          await pool(lost, POOL, async (u) => {
            const got = await grab(u);
            if ((await hashBuf(got.buf, u)) !== want[u]) return;
            const hd = { "Content-Length": String(got.buf.byteLength) };
            hd[HK] = want[u];
            if (got.type) hd["Content-Type"] = got.type;
            await c.put(u, new Response(got.buf, { headers: hd }));
          });
        })().catch(() => {});
        await Promise.race([heal, nap(15000)]);
      }
      await self.clients.claim();
      const st = await getMan(c, UPD);
      if (st.v === VERSION) {
        // 이 버전 설치가 적어 둔 것만 알리고 지움(다음 버전 설치가 벌써 적어 둔 것이면 그 버전이 알림)
        await c.delete(UPD);
        if (st.changed) await tell({ phase: "ready", changed: st.changed, fetched: st.fetched || 0, bytes: st.bytes || 0, miss: st.miss || 0, version: VERSION, news: ${JSON.stringify(NEWS)} });
      }
    })()
  );
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  // 화면(html)은 저장본으로 바로 엶 — 인터넷을 기다리지 않아 약한 와이파이에서도 늘 바로 켜짐(예전엔 인터넷을 3초까지 기다려 가끔 느리게 켜졌음)
  // 새 버전은 브라우저가 sw.js 를 확인해 설치(install 이 새 화면을 저장)하고, '지금 적용' 또는 다음에 켤 때 반영. 저장본이 없을 때(처음)만 인터넷
  if (e.request.mode === "navigate" && SHELL.has(url.origin + url.pathname)) {
    e.respondWith((async () => {
      const c = await openCache();
      const hit = await c.match("index.html");
      if (hit) return hit;
      let r;
      try {
        r = await fetch(e.request);
      } catch (err) {
        return Response.error(); // 저장본도 없고 인터넷도 안 됨
      }
      // 정상 응답이고 '이 버전'의 화면일 때만 저장 (와이파이 로그인 화면·오류 페이지·다른 버전 저장 방지)
      if (r.ok && (r.headers.get("content-type") || "").includes("text/html")) {
        const t = await r.clone().text();
        if (t.includes("kp:" + VERSION)) await c.put("index.html", new Response(t, { headers: { "Content-Type": "text/html; charset=utf-8" } })).catch(() => {});
      }
      return r;
    })());
    return;
  }
  // 정확히 같은 버전(?v=)이 있으면 저장본, 없으면 인터넷(새 버전), 인터넷도 안 되면 아무 버전 저장본
  e.respondWith(
    openCache().then((c) => c.match(e.request)).then((h) => h || caches.match(e.request)).then((hit) => hit || fetch(e.request).then((r) => {
      if (r.ok && KNOWN.has(url.href)) { const cp = r.clone(); openCache().then((c) => c.put(e.request, cp)); }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true })))
  );
});
`;
fs.writeFileSync(P("sw.js"), sw);

const kb = (n) => (n / 1024).toFixed(0) + "KB";
const size = precache.filter((f) => f !== "./").reduce((s, f) => s + (fs.existsSync(P(f)) ? fs.statSync(P(f)).size : 0), 0);
console.log(`빌드 완료 v${VERSION}`);
console.log(` 게임 파일 ${gameFiles.length}개, 일러스트 ${Object.values(map).filter((v, i, a) => a.indexOf(v) === i).length}개, 오프라인 총용량 ${kb(size)}`);
if (missing.length) console.log(" ⚠ 일러스트 없음(기기 이모지로 표시):", missing.join(" "));
