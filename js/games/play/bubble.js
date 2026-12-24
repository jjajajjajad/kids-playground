/* 비눗방울 팡팡 — 무지갯빛 비눗방울이 둥실둥실. 콕 누르거나 손가락으로 쓸면 팡!
   - 어떤 방울 안에는 작은 동물이 갇혀 있다 → 터뜨리면 기뻐하며 떨어져 나와 이름을 말함
   - 빈 곳을 꾹 누르면 손끝에서 비눗방울이 후~ 점점 커짐 → 떼면(또는 다 커지면) 둥실 올라감. 크게 불면 동물이 들어 있음
   - 가끔 특별한 방울: 왕방울(세 번 톡톡톡 → 작은 방울 여러 개로) / 무지개 방울(터뜨리면 화면의 방울이 차례로 다 팡팡)
   - 구한 동물은 풀밭에 줄지어 섬(누르면 이름을 말함) → 6마리 모이면 다 같이 폴짝폴짝 춤추고 집으로
   - 축하는 1단계 10개, 2단계 15개, 3단계 20개마다 / 단계: 방울 수·속도
     (예전엔 모든 단계가 10개마다라, 쓸어서 터뜨리는 3단계는 몇 초마다 축하 화면이 놀이를 끊었음) */
"use strict";
KP.game({
  id: "bubble",
  icon: "🫧",
  name: "비눗방울 팡팡",
  cat: "play",
  levels: 3,
  score: "🫧",
  setup(ctx) {
    const U = KP.u,
      A = KP.audio;
    KP.css("bubble", `
      .bb-field{flex:1;min-height:0;position:relative;margin:0 12px 12px;border-radius:24px;overflow:hidden;touch-action:none;
        background:radial-gradient(120% 80% at 50% 0%,#e9fbff 0%,rgba(233,251,255,0) 60%),linear-gradient(180deg,#9fe3ff 0%,#c9f0ff 55%,#fff3d6 100%);box-shadow:var(--shadow)}
      .bb-ray{position:absolute;top:-10%;width:18%;height:120%;background:linear-gradient(180deg,rgba(255,255,255,.55),rgba(255,255,255,0));transform:rotate(18deg);transform-origin:top;pointer-events:none;animation:bb-ray 7s ease-in-out infinite alternate}
      @keyframes bb-ray{to{opacity:.35;transform:rotate(12deg)}}
      .bb-grass{position:absolute;left:-5%;right:-5%;bottom:-24px;height:70px;border-radius:50% 50% 0 0;background:linear-gradient(#8ddc7a,#55b955);pointer-events:none}
      .bb-flower{position:absolute;bottom:14px;font-size:clamp(26px,4vw,40px);pointer-events:none}
      .bb{position:absolute;left:0;top:0;width:var(--d);height:var(--d);border-radius:50%;pointer-events:none;z-index:2}
      .bb.hintGlow{position:absolute}
      .bb-in{position:absolute;inset:0;border-radius:50%;animation:bb-wob 2.4s ease-in-out infinite;
        background:radial-gradient(circle at 50% 50%,rgba(255,255,255,0) 55%,rgba(255,255,255,.22) 66%,rgba(255,255,255,.7) 71%,rgba(255,255,255,0) 72%)}
      .bb-in::before{content:"";position:absolute;inset:0;border-radius:50%;
        background:conic-gradient(from var(--h,0deg),#ff9ad5,#ffe38a,#9dffb0,#8fd8ff,#c39bff,#ff9ad5);opacity:.55;
        -webkit-mask:radial-gradient(circle,transparent 60%,#000 68%,#000 70%,transparent 71%);mask:radial-gradient(circle,transparent 60%,#000 68%,#000 70%,transparent 71%);
        animation:bb-spin 5s linear infinite}
      .bb-in::after{content:"";position:absolute;left:18%;top:14%;width:26%;height:16%;border-radius:50%;background:rgba(255,255,255,.9);transform:rotate(-35deg);
        box-shadow:calc(var(--d)*.42) calc(var(--d)*.46) 0 -2px rgba(255,255,255,.45)}
      @keyframes bb-wob{25%{transform:scale(1.04,.96)}50%{transform:scale(.97,1.03)}75%{transform:scale(1.02,.98)}}
      @keyframes bb-spin{to{transform:rotate(360deg)}}
      .bb-pet{position:absolute;inset:22%;font-size:calc(var(--d)*.5);line-height:1;display:flex;align-items:center;justify-content:center;animation:bb-pet 3s ease-in-out infinite;opacity:.95}
      @keyframes bb-pet{50%{transform:rotate(12deg) scale(.95)}}
      .bb-pop{position:absolute;width:var(--d);height:var(--d);margin:calc(var(--d)/-2) 0 0 calc(var(--d)/-2);border-radius:50%;pointer-events:none;z-index:3;
        border:3px dashed rgba(255,255,255,.95);animation:bb-pop .32s ease-out forwards}
      @keyframes bb-pop{to{transform:scale(1.35);opacity:0}}
      .bb-drop{position:absolute;width:var(--s);height:var(--s);border-radius:50%;background:radial-gradient(circle at 35% 35%,#fff,rgba(160,220,255,.7));pointer-events:none;z-index:3;
        animation:bb-drop .55s ease-out forwards}
      @keyframes bb-drop{to{transform:translate(var(--dx),var(--dy)) scale(.3);opacity:0}}
      .bb-free{position:absolute;font-size:clamp(70px,11vw,110px);line-height:1;z-index:5;pointer-events:none;margin:-.5em 0 0 -.5em}
      .bb-free b{position:absolute;left:50%;bottom:105%;transform:translateX(-50%);font-size:.28em;font-weight:400;white-space:nowrap;background:#fff;color:var(--ink);
        padding:2px 12px;border-radius:999px;box-shadow:0 3px 0 rgba(0,0,0,.1);animation:popBig .4s cubic-bezier(.2,1.6,.4,1)}
      .bb.wand{z-index:4}
      .bb-in.rain::before{opacity:1}
      .bb-in.rain{box-shadow:0 0 22px 6px rgba(255,255,255,.75)}
      .bb.king .bb-in{background:radial-gradient(circle at 50% 50%,rgba(255,240,170,.28) 55%,rgba(255,236,150,.5) 66%,rgba(255,255,255,.85) 71%,rgba(255,255,255,0) 72%)}
      .bb.sq{animation:bb-sq .4s ease-out}
      @keyframes bb-sq{35%{transform:scale(1.14,.84)}70%{transform:scale(.94,1.08)}}
      .bb-pals{position:absolute;left:0;right:0;bottom:6px;display:flex;justify-content:center;gap:clamp(4px,1.4vw,18px);z-index:3;pointer-events:none}
      .bb-pal{width:clamp(44px,6.4vw,72px);height:clamp(44px,6.4vw,72px);animation:popBig .4s cubic-bezier(.2,1.6,.4,1)}
      .bb-pal .e{width:100%;height:100%;display:block}
      .bb-pal.hop{animation:bb-hop .5s ease-out}
      .bb-pals.party .bb-pal{animation:bb-hop .5s ease-out 4;animation-delay:calc(var(--i)*.08s)}
      @keyframes bb-hop{40%{transform:translateY(-55%) rotate(-10deg)}70%{transform:translateY(0) scale(1.1,.9)}}
      .bb-heart{position:absolute;font-size:clamp(22px,3vw,30px);pointer-events:none;z-index:5;animation:bb-heart 1.1s ease-out forwards}
      @keyframes bb-heart{to{transform:translate(var(--dx),-90px) scale(1.3);opacity:0}}
    `);
    const field = U.el("div", "bb-field");
    field.innerHTML =
      '<div class="bb-ray" style="left:12%"></div><div class="bb-ray" style="left:46%;animation-delay:-3s"></div><div class="bb-ray" style="left:78%;animation-delay:-5s"></div>' +
      '<div class="bb-grass"></div>' +
      '<div class="bb-flower" style="left:6%">' + KP.E("🌷") + '</div><div class="bb-flower" style="left:30%">' + KP.E("🌼") + "</div>" +
      '<div class="bb-flower" style="right:24%">' + KP.E("🌸") + '</div><div class="bb-flower" style="right:5%">' + KP.E("🌷") + "</div>";
    field.dataset.tap = "1";
    const pals = U.el("div", "bb-pals");
    field.appendChild(pals);
    ctx.pals = pals;
    ctx.body.appendChild(field);
    ctx.field = field;
    ctx.PETS = [
      ["🐥", "병아리"], ["🐰", "토끼"], ["🐱", "고양이"], ["🐶", "강아지"], ["🐸", "개구리"], ["🐠", "물고기"], ["🐞", "무당벌레"],
      ["🦋", "나비"], ["🐹", "햄스터"], ["🐧", "펭귄"], ["🐢", "거북이"], ["🐝", "꿀벌"], ["🐙", "문어"], ["🐼", "판다"],
    ];

    const GOAL = () => [10, 15, 20][ctx.level - 1];
    /* o.kind: "king"(왕방울) | "rain"(무지개 방울), o.d·o.x: 크기·자리 정하기, o.pet: 넣을 동물(null 이면 없음) */
    ctx.make = (y, o = {}) => {
      const W = field.clientWidth,
        H = field.clientHeight;
      const lv = ctx.level;
      const pet = o.pet !== undefined ? o.pet : !o.kind && Math.random() < 0.28 ? U.pick(ctx.PETS) : null;
      const base = U.clamp(Math.min(W, H) * 0.2, 80, 150);
      // 폰 가로 3단계도 72px 이상. 왕방울은 두 배 가까이
      const d = Math.round(o.d || Math.max(72, base * (o.kind === "king" ? 1.8 : pet ? U.randf(1.05, 1.25) : U.randf(0.8, 1.15))));
      const el = U.el("div", "bb" + (o.kind ? " " + o.kind : ""));
      el.style.setProperty("--d", d + "px");
      el.innerHTML = '<div class="bb-in' + (o.kind === "rain" ? " rain" : "") + '" style="--h:' + U.rand(360) + 'deg;animation-delay:-' + Math.random() * 2 + 's"></div>' + (pet ? '<div class="bb-pet">' + KP.E(pet[0]) + "</div>" : "") + (o.kind === "king" ? '<div class="bb-pet">' + KP.E("👑") + "</div>" : "");
      field.appendChild(el);
      const sp = [32, 46, 62][lv - 1] * U.randf(0.8, 1.25) * (H / 650 + 0.4) * (o.kind === "king" ? 0.6 : 1);
      const b = { el, d, pet, kind: o.kind, hp: o.kind === "king" ? 3 : 1, hitAt: 0, born: o.d ? performance.now() : 0, x0: o.x != null ? o.x : U.randf(d / 2, W - d / 2), y: y == null ? H + d * 0.2 : y, sp, ph: Math.random() * 6.28, amp: U.randf(14, 40), fq: U.randf(0.4, 0.9), x: 0, dead: false };
      ctx.bubbles.push(b);
      return b;
    };

    const NOTES = ["C5", "D5", "E5", "G5", "A5", "C6", "D6", "E6"];
    ctx.popB = (b) => {
      if (b.dead) return;
      // 왕방울: 세 번 눌러야 터짐 (한 번 쓸고 지나갈 때는 한 번으로 침)
      if (b.hp > 1) {
        const now = performance.now();
        if (now - b.hitAt < 220) return;
        b.hitAt = now;
        b.hp--;
        U.replay(b.el, "sq");
        A.note(b.hp === 2 ? "C5" : "E5", { inst: "marimba", dur: 0.3, vol: 0.25 });
        A.sfx("boing");
        return;
      }
      if (b.hp === 1 && b.kind === "king" && performance.now() - b.hitAt < 220) return;
      b.dead = true;
      b.el.remove();
      const cx = b.x,
        cy = b.y + b.d / 2;
      // 소리: 뽁 + 맑은 음 (연속으로 터뜨리면 음계가 올라감)
      A.tone(U.randf(500, 800), { to: U.randf(1300, 1800), dur: 0.09, vol: 0.22 });
      A.note(NOTES[ctx.combo % NOTES.length], { inst: "bell", dur: 0.4, vol: 0.12, when: 0.02 });
      ctx.combo++;
      ctx.comboT = 0.9;
      const ring = U.el("div", "bb-pop");
      ring.style.cssText = "left:" + cx + "px;top:" + cy + "px;--d:" + b.d + "px";
      field.appendChild(ring);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * 6.28,
          r = b.d * U.randf(0.45, 0.75);
        const dr = U.el("div", "bb-drop");
        dr.style.cssText = "left:" + cx + "px;top:" + cy + "px;--s:" + U.randf(6, 13) + "px;--dx:" + Math.cos(a) * r + "px;--dy:" + Math.sin(a) * r + "px";
        field.appendChild(dr);
        ctx.after(600, () => dr.remove());
      }
      ctx.after(350, () => ring.remove());
      if (b.pet) ctx.free(b.pet, cx, cy);
      if (b.kind === "king") {
        // 작은 방울 5개로 나뉨 (가운데 하나는 동물)
        A.sfx("sparkle");
        const s = Math.max(72, b.d * 0.42),
          W = field.clientWidth;
        for (let i = 0; i < 5; i++) ctx.make(U.clamp(b.y + b.d / 2 + (i % 2 ? -0.35 : 0.2) * b.d, 0, field.clientHeight), { d: s, x: U.clamp(cx + (i - 2) * s * 0.8, s / 2, W - s / 2), pet: i === 2 ? U.pick(ctx.PETS) : null });
      } else if (b.kind === "rain") {
        // 무지개 방울: 화면에 보이는 방울이 차례로 팡팡 (왕방울은 남김)
        A.sfx("levelup");
        const H = field.clientHeight;
        ctx.bubbles
          .filter((o) => !o.dead && !o.kind && o.y > -o.d * 0.5 && o.y < H - o.d * 0.3)
          .sort((p, q) => Math.abs(p.x - cx) - Math.abs(q.x - cx))
          .forEach((o, i) => ctx.after(120 + i * 110, () => ctx.popB(o)));
      }
      ctx.count++;
      ctx.score.add();
      if (ctx.count >= ctx.goal && !ctx.winning) {
        ctx.winning = true;
        ctx.ms++;
        const big = ctx.ms % 3 === 0;
        const said = ctx.count; // 축하를 기다리는 사이 더 터뜨려도 처음 다 모은 수로
        ctx.after(b.pet ? 1200 : 300, () => (ctx.noStar(), ctx.win({ big, msg: big ? "{부름} 비눗방울 대장!" : said + "개 팡팡!", say: big ? "" : said <= 100 ? KP.u.numSino(said) + "! 비눗방울 팡팡!" : "비눗방울 팡팡!" })).then(() => {
          ctx.winning = false;
          ctx.goal = ctx.count + GOAL();
        }));
      }
    };

    // 갇혀 있던 동물이 기뻐하며 떨어져 나옴 → 땅에 통통 → 사라짐
    ctx.free = ([em, name], x, y) => {
      const H = field.clientHeight;
      const f = U.el("div", "bb-free", KP.E(em) + "<b>" + name + "!</b>");
      f.style.left = x + "px";
      f.style.top = y + "px";
      field.appendChild(f);
      for (let i = 0; i < 3; i++) {
        const h = U.el("div", "bb-heart", KP.E("💖"));
        h.style.cssText = "left:" + (x - 10) + "px;top:" + (y - 30) + "px;--dx:" + (i - 1) * 40 + "px;animation-delay:" + i * 0.12 + "s";
        field.appendChild(h);
        ctx.after(1500, () => h.remove());
      }
      // 무지개 방울로 여러 마리가 잇달아 나오면 0.1초마다 말이 잘렸음 → 첫 친구만 말함(이름표는 모두 보임). 축하 말도 자르지 않게
      const now = performance.now();
      if (!KP.celebrating && !(now - ctx.freeAt < 300)) KP.voice.say(U.pick(["와, 고마워! ", "나왔다! ", "야호! "]) + "나는 " + name + "!");
      ctx.freeAt = now;
      A.sfx("levelup");
      ctx.freed.push({ pet: [em, name], el: f, x, y, y0: y, vy: -320, floor: H - 50, t: 0, bounces: 0 });
    };

    // 구한 동물이 풀밭에 줄 섬 → 6마리면 다 같이 춤추고 집으로
    ctx.join = (pet) => {
      if (ctx.party) return;
      const el = U.el("div", "bb-pal", KP.E(pet[0]));
      el.style.setProperty("--i", pals.children.length);
      el._pet = pet;
      pals.appendChild(el);
      if (pals.children.length < 6) return;
      ctx.party = true;
      const go = () => {
        if (KP.celebrating) return ctx.after(500, go); // 축하 화면에 가려지지 않게
        pals.classList.add("party");
        A.melody([["C5", 1], ["E5", 1], ["G5", 1], ["E5", 1], ["G5", 1], ["C6", 2]], { beat: 0.16, inst: "marimba", vol: 0.25 });
        const r = pals.getBoundingClientRect();
        KP.confetti(70, r.left + r.width / 2, r.top);
        if (!KP.voice.busy()) KP.voice.say("동물 친구 다 모았어요!");
        ctx.after(2800, () => {
          pals.innerHTML = "";
          pals.classList.remove("party");
          ctx.party = false;
        });
      };
      ctx.after(500, go);
    };

    // 손가락으로 쓸어도 터지게 — 판 전체에서 위치로 판정
    const hitAt = (e) => {
      const r = field.getBoundingClientRect();
      const x = e.clientX - r.left,
        y = e.clientY - r.top;
      let hit = false;
      for (const b of [...ctx.bubbles]) {
        // 방금 나뉜 작은 방울(0.35초)·불던 손가락 밑의 방울은 바로 터지지 않게
        if (b.dead || b === ctx.heldB || performance.now() - b.born < 350) continue;
        if (U.dist(x, y, b.x, b.y + b.d / 2) < b.d / 2 + 14) {
          ctx.popB(b);
          hit = true;
        }
      }
      return hit;
    };
    let down = false;
    /* 비눗방울 불기: 빈 곳을 0.25초 넘게 누르고 있으면 손끝에서 커짐 */
    let blow = null;
    const spot = (e) => {
      const r = field.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    ctx.blowStop = (drop) => {
      if (!blow) return;
      const w = blow;
      blow = null;
      if (!w.el) return;
      w.el.remove();
      if (drop || w.d < 60) return;
      // 놓은 자리에서 그 크기로 둥실. 크게 불면(최대의 70% 이상) 동물이 들어 있음
      ctx.heldB = ctx.make(w.y - w.d / 2, { d: Math.max(72, w.d), x: U.clamp(w.x, w.d / 2, field.clientWidth - w.d / 2), pet: w.d >= w.max * 0.7 ? U.pick(ctx.PETS) : null });
      A.sfx("bubble");
      ctx.blew = true;
    };
    ctx.blowFrame = (dt) => {
      const w = blow;
      if (!w) return;
      w.t += dt;
      if (w.t < 0.25) return;
      if (!w.el) {
        w.el = U.el("div", "bb wand", '<div class="bb-in"></div>');
        field.appendChild(w.el);
      }
      w.d = Math.min(w.max, 30 + (w.t - 0.25) * w.max * 0.5);
      w.el.style.setProperty("--d", w.d + "px");
      w.el.style.translate = w.x - w.d / 2 + "px " + (w.y - w.d / 2) + "px";
      w.snd -= dt;
      if (w.snd <= 0) {
        w.snd = 0.16;
        A.tone(260 + (w.d / w.max) * 420, { to: 300 + (w.d / w.max) * 460, dur: 0.16, vol: 0.09 });
      }
      if (w.d >= w.max) ctx.blowStop();
    };
    ctx.fast(field, (e) => {
      if (down) return void hitAt(e); // 두 번째 손가락은 터뜨리기만
      down = true;
      try {
        field.setPointerCapture(e.pointerId);
      } catch (_) {}
      if (hitAt(e)) return;
      const [x, y] = spot(e);
      // 풀밭의 동물을 누르면 폴짝 + 이름
      const pr = [...pals.children].find((p) => {
        const q = p.getBoundingClientRect();
        return e.clientX > q.left - 6 && e.clientX < q.right + 6 && e.clientY > q.top - 12;
      });
      if (pr && !ctx.party) {
        U.replay(pr, "hop");
        A.sfx("pop");
        KP.voice.say("나는 " + pr._pet[1] + "!");
        return;
      }
      A.sfx("rub");
      blow = { x, y, t: 0, d: 0, id: e.pointerId, snd: 0, max: U.clamp(Math.min(field.clientWidth, field.clientHeight) * 0.42, 110, 230) };
    });
    field.addEventListener("pointermove", (e) => {
      if (!down && !(e.pointerType === "mouse" && e.buttons)) return;
      if (blow && e.pointerId === blow.id) {
        const [x, y] = spot(e);
        // 아직 안 불었는데 손가락이 움직이면 쓸기로, 부는 중이면 방울이 손끝을 따라감
        if (blow.el) {
          blow.x = x;
          blow.y = y;
          return;
        }
        if (U.dist(x, y, blow.x, blow.y) > 24) blow = null;
      }
      hitAt(e);
    });
    const up = (e) => {
      if (blow && e.pointerId !== blow.id) return; // 다른 손가락을 뗀 것
      down = false;
      ctx.blowStop();
      ctx.heldB = null;
    };
    field.addEventListener("pointerup", up);
    field.addEventListener("pointercancel", up);

    ctx.frame = (dt, now) => {
      const t = now / 1000;
      const W = field.clientWidth;
      const lv = ctx.level;
      const maxN = [6, 8, 11][lv - 1];
      ctx.blowFrame(dt);
      // 한동안 안 불어 봤으면 한 번 알려 줌 (다른 말·축하 중이 아닐 때)
      ctx.tipT -= dt;
      if (ctx.tipT < 0 && !ctx.blew && !KP.celebrating && !KP.voice.busy()) {
        ctx.blew = true;
        ctx.say("빈 곳을 꾹! 누르고 있으면 비눗방울이 커져요 🫧");
      }
      ctx.comboT -= dt;
      if (ctx.comboT < 0) ctx.combo = 0;
      const alive = ctx.bubbles.filter((b) => !b.dead);
      ctx.spawnT -= dt;
      if (ctx.spawnT <= 0 && alive.length < maxN) {
        ctx.spawnT = [0.9, 0.7, 0.5][lv - 1] * U.randf(0.6, 1.4);
        ctx.spN++;
        // 특별한 방울은 차례로 섞어서: 7번째마다 왕방울 ↔ 무지개 방울
        ctx.make(null, ctx.spN % 7 === 0 ? { kind: ctx.spN % 14 === 0 ? "rain" : "king" } : {});
      }
      for (const b of alive) {
        b.y -= b.sp * dt;
        b.x = U.clamp(b.x0 + Math.sin(t * b.fq + b.ph) * b.amp, b.d / 2, W - b.d / 2);
        b.el.style.translate = b.x - b.d / 2 + "px " + b.y + "px"; // left/top 대신 (다시 칠하지 않고 옮기기만)
        if (b.y < -b.d - 10) {
          b.dead = true;
          b.el.remove();
        }
      }
      ctx.bubbles = ctx.bubbles.filter((b) => !b.dead);
      // 풀려난 동물: 통통 튀다가 사라짐
      ctx.freed = ctx.freed.filter((f) => {
        f.t += dt;
        f.vy += 1100 * dt;
        f.y += f.vy * dt;
        if (f.y > f.floor) {
          f.y = f.floor;
          f.bounces++;
          f.vy = f.bounces < 3 ? -380 / f.bounces : 0;
          if (f.bounces <= 2) A.note(f.bounces === 1 ? "G4" : "C5", { inst: "marimba", dur: 0.2, vol: 0.12 });
        }
        f.el.style.translate = "0 " + (f.y - f.y0) + "px";
        f.el.style.rotate = Math.sin(f.t * 10) * 8 + "deg";
        if (f.t > 2.2) f.el.style.opacity = Math.max(0, 1 - (f.t - 2.2) * 2);
        if (f.t > 2.8) {
          f.el.remove();
          ctx.join(f.pet);
          return false;
        }
        return true;
      });
    };
  },
  start(ctx) {
    ctx.field.querySelectorAll(".bb,.bb-free,.bb-pop,.bb-drop,.bb-heart").forEach((e) => e.remove());
    ctx.bubbles = [];
    ctx.freed = [];
    ctx.count = 0;
    ctx.ms = 0;
    ctx.combo = 0;
    ctx.comboT = 0;
    ctx.spawnT = 0.3;
    ctx.spN = 0;
    ctx.goal = [10, 15, 20][ctx.level - 1];
    ctx.winning = false;
    ctx.party = false;
    ctx.blew = false;
    ctx.tipT = 14;
    ctx.blowStop(true);
    ctx.heldB = null;
    ctx.pals.innerHTML = "";
    ctx.pals.classList.remove("party");
    ctx.say("비눗방울을 콕! 손가락으로 쓱쓱 쓸어도 터져요 🫧");
    requestAnimationFrame(() => {
      const H = ctx.field.clientHeight;
      [0.25, 0.5, 0.75].forEach((p) => ctx.make(H * p));
      ctx.bubbles[1].pet = ctx.bubbles[1].pet || ["🐥", "병아리"];
      if (!ctx.bubbles[1].el.querySelector(".bb-pet")) ctx.bubbles[1].el.insertAdjacentHTML("beforeend", '<div class="bb-pet">' + KP.E("🐥") + "</div>");
      ctx.loop((dt, now) => ctx.frame(dt, now));
    });
    ctx.hint(() => {
      const H = ctx.field.clientHeight;
      const a = ctx.bubbles.filter((b) => !b.dead && b.y > 20 && b.y < H - b.d).sort((p, q) => (q.pet ? 1 : 0) - (p.pet ? 1 : 0) || q.y - p.y);
      return a[0] && a[0].el;
    }, "비눗방울을 콕 눌러 봐요!");
  },
});
