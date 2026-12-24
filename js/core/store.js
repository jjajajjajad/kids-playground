/* =====================================================================
   저장소
   - KP.store : 작은 값(설정·스티커·단계·기록) → localStorage
   - KP.db    : 큰 값(사진·그림 작품)        → IndexedDB
   - KP.backup: 모든 데이터를 파일로 내보내기/불러오기
   모든 접근은 실패해도 앱이 멈추지 않도록 try/catch 로 감싼다.
===================================================================== */
"use strict";
(function (KP) {
  const PFX = "kp:";
  const mem = {}; // localStorage 를 못 쓰는 환경에서의 임시 보관
  const stale = new Set(); // 저장에 실패한 키 → 예전 값 대신 mem 을 먼저 읽음

  const store = (KP.store = {
    ok: true,
    get(k, def) {
      if (stale.has(k)) return mem[k] == null ? def : mem[k];
      try {
        const v = localStorage.getItem(PFX + k);
        if (v == null) return k in mem ? mem[k] : def;
        const p = JSON.parse(v);
        return p == null ? def : p; // 저장된 "null" 방어
      } catch (e) {
        return k in mem ? mem[k] : def;
      }
    },
    set(k, v) {
      mem[k] = v;
      try {
        localStorage.setItem(PFX + k, JSON.stringify(v));
        stale.delete(k);
        return true;
      } catch (e) {
        stale.add(k);
        store.ok = false;
        if (k !== "storage:fail" && KP.storage) KP.storage.failed();
        return false;
      }
    },
    update(k, def, fn) {
      const v = fn(store.get(k, def));
      store.set(k, v);
      return v;
    },
    del(k) {
      delete mem[k];
      stale.delete(k);
      try {
        localStorage.removeItem(PFX + k);
      } catch (e) {}
    },
    keys() {
      const out = [];
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.startsWith(PFX)) out.push(k.slice(PFX.length));
        }
      } catch (e) {}
      return out;
    },
  });

  /* ---------------- IndexedDB ---------------- */
  const DBN = "kids-playground",
    STORES = ["photos", "art"];
  let dbp = null;
  function open() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      try {
        const r = indexedDB.open(DBN, 1);
        r.onupgradeneeded = () => {
          STORES.forEach((s) => {
            if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s, { keyPath: "id" });
          });
        };
        r.onsuccess = () => {
          const db = r.result;
          // iPad 가 오래 쉬었다 깨어나며 연결을 끊으면 다음 사용 때 새로 연결
          db.onclose = () => (dbp = null);
          db.onversionchange = () => {
            db.close();
            dbp = null;
          };
          res(db);
        };
        r.onerror = () => {
          dbp = null;
          rej(r.error);
        };
      } catch (e) {
        rej(e);
      }
    });
    return dbp;
  }
  function tx1(s, mode, fn) {
    return open().then(
      (db) =>
        new Promise((res, rej) => {
          const t = db.transaction(s, mode);
          const os = t.objectStore(s);
          const r = fn(os);
          t.oncomplete = () => res(r && r.result);
          t.onerror = () => rej(t.error);
          t.onabort = () => rej(t.error || new Error("abort"));
        })
    );
  }
  // 연결이 끊겨 실패하면 한 번 새로 연결해서 다시 시도
  function tx(s, mode, fn) {
    return tx1(s, mode, fn).catch(() => {
      dbp = null;
      return tx1(s, mode, fn);
    });
  }
  KP.db = {
    /** 항목 저장: {id, ...} */
    put: (s, obj) =>
      tx(s, "readwrite", (os) => os.put(obj)).then(
        (r) => {
          if (s === "art") KP.works._put(obj);
          return r;
        },
        () => {
          KP.storage.failed();
          return false;
        }
      ),
    get: (s, id) => tx(s, "readonly", (os) => os.get(id)).catch(() => null),
    del: (s, id) =>
      tx(s, "readwrite", (os) => os.delete(id)).then(
        (r) => {
          if (s === "art") KP.works._del(id);
          return r;
        },
        () => false
      ),
    /** 전체 목록 (등록 순) */
    all: (s, strict) =>
      tx(s, "readonly", (os) => os.getAll())
        .then((a) => (a || []).sort((x, y) => (x.t || 0) - (y.t || 0)))
        .catch((e) => {
          if (strict) throw e; // 백업처럼 '못 읽음'과 '비어 있음'을 구분해야 할 때
          return [];
        }),
    clear: (s) => tx(s, "readwrite", (os) => os.clear()).catch(() => false),
  };

  /* ---------------- 작품 목록(가벼운 색인) ----------------
     작품이 쌓이면 KP.db.all("art") 가 큰 그림을 한꺼번에 다 읽어 화면이 몇 초씩 멈춤(300장이면 저가 태블릿 기준 약 10초).
     → 종류·날짜·작은 그림만 따로 적어 둔 색인(다른 저장소 "kids-playground-idx")을 먼저 읽고, 큰 그림은 필요한 것만.
     색인은 없어져도 되는 사본: 원래 작품 저장소의 형식·내용은 그대로이고, 색인이 비면 저절로 다시 만듦.
     KP.works.metas() → [{id, kind, t, date, th}] 오래된 순 · KP.works.ofKind("zoo") → 그 종류만 온전한 기록으로
     KP.works.thumb(meta) → 작은 그림 dataURL */
  const works = (KP.works = {});
  {
    let idxP = null,
      map = null, // id → 색인 한 줄
      syncP = null;
    const gone = new Set(); // 지운 작품 — 색인을 만드는 중에 지운 것이 되살아나 보이지 않게
    const openIdx = () =>
      idxP ||
      (idxP = new Promise((res) => {
        try {
          const r = indexedDB.open("kids-playground-idx", 1);
          r.onupgradeneeded = () => r.result.createObjectStore("m", { keyPath: "id" });
          r.onsuccess = () => {
            r.result.onclose = () => (idxP = null);
            res(r.result);
          };
          r.onerror = () => res(null);
        } catch (e) {
          res(null);
        }
      }));
    /** 색인 저장소 쓰기·읽기 — 안 되면 조용히 null (메모리의 색인만으로도 동작) */
    const idx = (mode, fn) =>
      openIdx().then(
        (db) =>
          db &&
          new Promise((res) => {
            try {
              const t = db.transaction("m", mode);
              const r = fn(t.objectStore("m"));
              t.oncomplete = () => res(r && r.result);
              t.onerror = t.onabort = () => res(null);
            } catch (e) {
              idxP = null;
              res(null);
            }
          })
      );
    const lineOf = (o) => ({ id: o.id, kind: String(o.kind || ""), t: +o.t || 0, date: String(o.date || ""), th: "" });
    const keep = (m) => {
      if (map) map.set(m.id, m);
      return idx("readwrite", (os) => os.put(m));
    };
    works._put = (o) => {
      if (!o || o.id == null) return;
      gone.delete(o.id);
      keep(lineOf(o));
    };
    works._del = (id) => {
      gone.add(id);
      if (map) map.delete(id);
      idx("readwrite", (os) => os.delete(id));
    };
    async function sync() {
      if (!map) {
        const saved = (await idx("readonly", (os) => os.getAll())) || [];
        map = new Map(saved.map((m) => [m.id, m]));
      }
      const keys = await tx("art", "readonly", (os) => os.getAllKeys());
      const have = new Set(keys);
      for (const id of [...map.keys()]) if (!have.has(id)) works._del(id);
      // 색인에 없는 작품(예전에 만든 것)은 한 장씩 읽어 적어 둠 — 처음 한 번만
      for (const id of keys) {
        if (map.has(id)) continue;
        const o = await KP.db.get("art", id);
        if (o && !map.has(id) && !gone.has(id)) await keep(lineOf(o));
      }
      // 지운 것은 map 에서 이미 빠졌고, 색인하는 사이에 새로 저장한 작품은 들어 있음(have 로 거르면 방금 그린 그림이 안 보임)
      return [...map.values()].sort((a, b) => a.t - b.t);
    }
    works.metas = () => syncP || (syncP = sync().finally(() => (syncP = null)));
    works.ofKind = async (kind) => {
      try {
        const out = [];
        for (const m of await works.metas()) {
          if (m.kind !== kind) continue;
          const o = await KP.db.get("art", m.id);
          if (o) out.push(o);
        }
        return out;
      } catch (e) {
        return (await KP.db.all("art")).filter((x) => x && x.kind === kind);
      }
    };
    /** 작은 그림(가로세로 최대 360) — 한 번 만들면 색인에 남김. 한 장씩 차례로 만들어 화면이 멈추지 않게 */
    let line = Promise.resolve();
    works.thumb = (m) => {
      if (m.th) return Promise.resolve(m.th);
      return (line = line.then(async () => {
        if (m.th) return m.th;
        const o = await KP.db.get("art", m.id);
        const src = o && KP.safeImg(o.img);
        if (!src) return "";
        const im = new Image();
        const ok = await new Promise((r) => {
          im.onload = () => r(true);
          im.onerror = () => r(false);
          im.src = src;
        });
        if (!ok) return "";
        const k = Math.min(1, 360 / Math.max(im.width, im.height));
        const c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(im.width * k));
        c.height = Math.max(1, Math.round(im.height * k));
        const x = c.getContext("2d");
        x.fillStyle = "#fff"; // 투명한 그림이 까맣게 되지 않게
        x.fillRect(0, 0, c.width, c.height);
        x.drawImage(im, 0, 0, c.width, c.height);
        m.th = c.toDataURL("image/jpeg", 0.82);
        c.width = c.height = 0;
        if (map && map.get(m.id) === m) keep(m); // 그 사이 작품이 바뀌었거나 지워졌으면 옛 작은 그림을 남기지 않음
        return m.th;
      }).catch(() => ""));
    };
  }

  /* ---------------- 저장 공간 ----------------
     저장에 실패하면 적어 두고, 홈의 톱니바퀴에 점 + 부모 설정 맨 위에 안내 (아이에게는 놀이가 따로 말함) */
  KP.storage = {
    failed() {
      if (!store.get("storage:fail", 0)) store.set("storage:fail", Date.now());
      KP.storage._mark();
    },
    clear() {
      store.del("storage:fail");
      KP.storage._mark();
    },
    /** {failAt, usage, quota, low} — 바이트. 알 수 없는 기기는 usage·quota 가 0 */
    async state() {
      let e = {};
      try {
        e = (await navigator.storage.estimate()) || {};
      } catch (x) {}
      const usage = e.usage || 0,
        quota = e.quota || 0;
      return { failAt: +store.get("storage:fail", 0) || 0, usage, quota, low: !!quota && quota - usage < 60 * 1048576 };
    },
    async _mark() {
      const s = await KP.storage.state();
      const b = document.querySelector("#home .setBtn");
      if (b) b.classList.toggle("warn", !!(s.failAt || s.low));
    },
  };

  /** 그림 주소가 안전한 이미지 dataURL 인지 (아니면 빈 문자열) */
  KP.safeImg = (u) => (typeof u === "string" && /^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(u) ? u : "");
  /** 새 id */
  KP.newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  /** 기기가 저장공간 정리 시 지우지 않도록 영구 보관 요청 */
  KP.persist = () => {
    try {
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    } catch (e) {}
  };

  /** 이미지 파일 → 정사각형으로 잘라 줄인 dataURL */
  KP.fileToSquare = (file, size = 600, q = 0.86) =>
    new Promise((res) => {
      const rd = new FileReader();
      rd.onload = () => {
        const im = new Image();
        im.onload = () => {
          const c = document.createElement("canvas");
          c.width = c.height = size;
          const x = c.getContext("2d");
          const s = Math.min(im.width, im.height);
          x.drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, size, size);
          res(c.toDataURL("image/jpeg", q));
        };
        im.onerror = () => res(null);
        im.src = rd.result;
      };
      rd.onerror = () => res(null);
      rd.readAsDataURL(file);
    });

  /** 사진 고르기 창 열기 → dataURL 배열 */
  KP.pickPhotos = (multiple = true, size = 600) =>
    new Promise((res) => {
      const inp = document.createElement("input");
      inp.type = "file";
      inp.accept = "image/*";
      inp.multiple = multiple;
      inp.style.display = "none";
      document.body.appendChild(inp);
      let done = false;
      const cancel = () => {
        if (done) return;
        done = true;
        inp.remove();
        res([]);
      };
      inp.addEventListener("cancel", cancel);
      // cancel 이벤트가 없는 기기: 창으로 돌아온 뒤에도 파일이 없으면 취소로 봄
      setTimeout(() => window.addEventListener("focus", () => setTimeout(() => {
        if (!inp.files || !inp.files.length) cancel();
      }, 3500), { once: true }), 300); // iCloud 사진 내려받기 등으로 늦게 오는 경우 대비
      inp.addEventListener("change", async () => {
        if (done) return;
        done = true;
        const files = [...(inp.files || [])];
        const out = [];
        for (const f of files) {
          const d = await KP.fileToSquare(f, size);
          if (d) out.push(d);
        }
        inp.remove();
        res(out);
      });
      inp.click();
    });

  /* ---------------- 백업 ---------------- */
  KP.backup = {
    async export() {
      const local = {};
      store.keys().forEach((k) => (local[k] = store.get(k)));
      // 한 장씩 읽어 조각으로 이어 붙임 (작품 수백 장을 한 덩어리 글자로 만들면 메모리가 모자라 실패할 수 있음). 파일 내용은 예전과 같은 모양
      const parts = ['{"app":"kids-playground","v":1,"at":' + JSON.stringify(new Date().toISOString()) + ',"local":' + JSON.stringify(local) + ',"db":{'];
      // 작품·사진을 못 읽으면 빈 백업을 만들지 않고 실패로 알림 (빈 목록과 구분)
      try {
        for (let i = 0; i < STORES.length; i++) {
          const s = STORES[i];
          parts.push((i ? "," : "") + JSON.stringify(s) + ":[");
          let first = true;
          for (const id of await tx(s, "readonly", (os) => os.getAllKeys())) {
            const o = await tx(s, "readonly", (os) => os.get(id));
            if (!o) continue;
            parts.push(new Blob([(first ? "" : ",") + JSON.stringify(o)]));
            first = false;
          }
          parts.push("]");
        }
      } catch (e) {
        return false;
      }
      parts.push("}}");
      const blob = new Blob(parts, { type: "application/json" });
      const a = document.createElement("a");
      const stamp = KP.gate ? KP.gate.today() : new Date().toISOString().slice(0, 10).replace(/-/g, ""); // 한국 날짜
      const name = "아이놀이터_백업_" + stamp + ".json";
      // iPad·iPhone 홈 화면 앱에서는 다운로드가 잘 안 되므로 '공유' 창(파일에 저장, 카톡 등)을 우선 사용
      try {
        const file = new File([blob], name, { type: "application/json" });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: "아이 놀이터 백업" });
          return true;
        }
      } catch (e) {
        if (e && e.name === "AbortError") return null; // 사용자가 취소
      }
      a.href = URL.createObjectURL(blob);
      a.download = name;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        URL.revokeObjectURL(a.href);
        a.remove();
      }, 60000);
      return true;
    },
    /** 백업 불러오기 → false(못 불러옴) / null(취소) / {fail: 저장 못 한 개수} */
    import() {
      return new Promise((res) => {
        const inp = document.createElement("input");
        inp.type = "file";
        inp.accept = "application/json,.json";
        inp.style.display = "none";
        document.body.appendChild(inp);
        // 파일 고르기를 취소하면 끝냄 (안 그러면 기다림이 영영 안 끝남)
        let fin = false;
        const cancel = () => {
          if (fin) return;
          fin = true;
          inp.remove();
          res(null);
        };
        inp.addEventListener("cancel", cancel);
        setTimeout(() => window.addEventListener("focus", () => setTimeout(() => {
          if (!fin && !(inp.files && inp.files.length)) cancel();
        }, 1500), { once: true }), 300);
        inp.addEventListener("change", () => {
          if (fin) return;
          fin = true;
          const f = inp.files && inp.files[0];
          inp.remove();
          if (!f) return res(null);
          const rd = new FileReader();
          rd.onload = async () => {
            try {
              const data = JSON.parse(rd.result);
              if (!data || data.app !== "kids-playground") return res(false);
              // 받아들일 값만 골라서 넣기 (조작된 파일 방어)
              // earn(열쇠 별)·mypaints(만든 물감)·colordex(색 도감)도 (예전엔 빠졌음)
              const okKey = (k) => /^(settings|stickers|lastSticker|winCount|usage|lastGame|earn|mypaints|colordex)$/.test(k) || /^lv:[a-z0-9]+$/.test(k) || /^[a-z0-9]+:[\w:-]{1,40}$/.test(k);
              let fail = 0;
              Object.entries(data.local && typeof data.local === "object" ? data.local : {}).forEach(([k, v]) => {
                if (k === "storage:fail") return; // 옛 기기의 '저장 실패' 표시는 옮기지 않음
                if (okKey(k) && v !== null && JSON.stringify(v).length < 200000 && store.set(k, v) === false) fail++;
              });
              for (const s of STORES) {
                const list = data.db && Array.isArray(data.db[s]) ? data.db[s] : [];
                for (const it of list) {
                  if (!it || typeof it !== "object" || (typeof it.id !== "string" && typeof it.id !== "number")) continue;
                  if (typeof it.kind !== "string" || it.kind.length > 20) continue;
                  const clean = Object.assign({}, it);
                  for (const f of ["img", "thumb", "ink"]) if (f in clean) clean[f] = KP.safeImg(clean[f]);
                  if ("img" in it && !clean.img) continue;
                  if ("svg" in clean) {
                    clean.svg = KP.sanitizeSvg ? KP.sanitizeSvg(clean.svg) : "";
                    if (!clean.svg) continue;
                  }
                  if ("paint" in clean) clean.paint = KP.zooCleanPaint ? KP.zooCleanPaint(clean.paint) : {}; // 동물원 크레파스 그림도 검사
                  if ((await KP.db.put(s, clean)) === false) fail++;
                }
              }
              res({ fail });
            } catch (e) {
              res(false);
            }
          };
          rd.readAsText(f);
        });
        inp.click();
      });
    },
  };
})(window.KP);
