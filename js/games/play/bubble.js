/* 비눗방울 팡팡 — 무지갯빛 비눗방울이 둥실둥실. 콕 누르거나 손가락으로 쓸면 팡!
   - 어떤 방울 안에는 작은 동물이 갇혀 있다 → 터뜨리면 기뻐하며 떨어져 나와 이름을 말함
   - 빈 곳을 꾹 누르면 손끝에서 비눗방울이 후~ 점점 커짐 → 떼면(또는 다 커지면) 둥실 올라감. 크게 불면 동물이 들어 있음
   - 가끔 특별한 방울: 왕방울(세 번 톡톡톡 → 작은 방울 여러 개로) / 무지개 방울(터뜨리면 화면의 방울이 차례로 다 팡팡)
   - 구한 동물은 풀밭에 줄지어 섬(누르면 이름을 말함) → 6마리 모이면 다 같이 폴짝폴짝 춤추고 집으로
   - 축하는 1단계 10개, 2단계 15개, 3단계 20개마다 / 단계: 방울 수·속도
   - 화면(2026-12-25 점토 디오라마): 풍차 마을 풀밭에서 아기 공룡이 방울채로 비눗방울을 붊(누르면 하나 더 붊), 비눗물 통을 누르면 뽀글뽀글.
     방울은 투명하게 그대로, 속 친구는 점토(assets/clay, 무당벌레만 assets/bubble). 배경·방울채·통은 assets/bubble/ (만드는 법 tools/out/newgames4/b1w-bake.py)
   - 다 모으면 축하 앞에 웃긴 장면 하나(번갈아): 공룡이 제 방울에 갇혀 둥실 떠올랐다 꽈당 / 방울이 코에서 터져 에취! (gag, 누르면 바로 터짐)
     (예전엔 모든 단계가 10개마다라, 쓸어서 터뜨리는 3단계는 몇 초마다 축하 화면이 놀이를 끊었음) */
"use strict";
KP.game({
  id: "bubble",
  icon: "🫧",
  name: "비눗방울 팡팡",
  cat: "play",
  levels: 3,
  score: "🫧",
  art: "clay", // 속 친구 14마리가 모두 점토(무당벌레는 따로 구운 그림)
  setup(ctx) {
    const U = KP.u,
      A = KP.audio;
    KP.css("bubble", `
      .bb-field{flex:1;min-height:0;position:relative;overflow:hidden;touch-action:none;background:#a9c36a url(assets/bubble/bg-l.webp) 50% 30%/cover no-repeat;--dn:clamp(120px,min(34vh,30vw),250px)}
      @media (orientation:portrait){.bb-field{background-image:url(assets/bubble/bg-p.webp);background-position:50% 0;--dn:clamp(120px,36vw,230px)}}
      /* 방울 부는 공룡 (그림 여러 장을 겹쳐 두고 보이는 것만 바꿈) */
      .bb-dino{position:absolute;right:2%;bottom:5%;width:var(--dn);height:calc(var(--dn)*.968);z-index:1;pointer-events:none}
      .bb-sh{position:absolute;right:2%;bottom:5%;width:var(--dn);height:calc(var(--dn)*.17);margin-bottom:calc(var(--dn)*-.05);border-radius:50%;background:radial-gradient(closest-side,rgba(45,40,10,.42),transparent);pointer-events:none}
      .bb-db{position:absolute;inset:0;transform-origin:50% 100%;animation:bb-breath 3.4s ease-in-out infinite}
      @keyframes bb-breath{50%{transform:scale(1.015,.98)}}
      .bb-db img{position:absolute;inset:0;width:100%;height:100%;visibility:hidden}
      .bb-dino[data-m="wave"] .m-wave,.bb-dino[data-m="push"] .m-push,.bb-dino[data-m="laugh"] .m-laugh,.bb-dino[data-m="sit"] .m-sit{visibility:visible}
      .bb-wand{position:absolute;left:13%;top:-2%;width:30%;transform-origin:50% 75%;rotate:-16deg}
      .bb-dino[data-m="push"] .bb-wand{left:-8%;top:16%}
      .bb-dino[data-m="sit"] .bb-wand,.bb-dino[data-m="laugh"] .bb-wand,.bb-dino.in .bb-wand{visibility:hidden}
      .bb-foam{position:absolute;display:none;inset:0}
      .bb-dino.foam .bb-foam{display:block}
      .bb-dino[data-m="laugh"] .bb-foam{transform:translate(3%,-21%)}
      .bb-foam i{position:absolute;width:15%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff 30%,#dcebf5 85%)}
      .bb-soap{position:absolute;right:calc(3% + var(--dn)*1.13);bottom:5%;width:calc(var(--dn)*.34);z-index:1;pointer-events:none}
      .bb-soap img{width:100%;display:block;position:relative}
      .bb-soap::before{content:"";position:absolute;left:0;right:-14%;bottom:-6%;height:20%;border-radius:50%;background:radial-gradient(closest-side,rgba(45,40,10,.45),transparent)}
      .bb-hold{position:absolute;left:0;top:0;width:74px;z-index:3;pointer-events:none}
      .bb-hold img{width:100%;display:block;transform-origin:50% 25%;transform:rotate(-24deg)}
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
      .bb-pet{position:absolute;inset:20%;display:flex;align-items:center;justify-content:center;animation:bb-pet 3s ease-in-out infinite}
      .bb-pet img{width:100%;height:100%;object-fit:contain;display:block}
      @keyframes bb-pet{50%{transform:rotate(12deg) scale(.95)}}
      .bb-pop{position:absolute;width:var(--d);height:var(--d);margin:calc(var(--d)/-2) 0 0 calc(var(--d)/-2);border-radius:50%;pointer-events:none;z-index:3;
        border:5px solid;border-color:#ffc1e3 #fff #a9e4ff #fff3b0;animation:bb-pop .32s ease-out forwards}
      @keyframes bb-pop{to{transform:scale(1.35);opacity:0}}
      .bb-drop{position:absolute;width:var(--s);height:var(--s);border-radius:50%;background:radial-gradient(circle at 35% 35%,#fff,rgba(160,220,255,.7));pointer-events:none;z-index:3;
        animation:bb-drop .55s ease-out forwards}
      @keyframes bb-drop{to{transform:translate(var(--dx),var(--dy)) scale(.3);opacity:0}}
      .bb-free{position:absolute;font-size:clamp(76px,11vw,124px);width:1em;height:1em;line-height:1;z-index:5;pointer-events:none;margin:-.5em 0 0 -.5em}
      .bb-free>img{width:100%;height:100%;display:block;transform-origin:50% 100%}
      @supports not (translate:0px){.bb-free b{transform:translateX(-50%)}.bb-wand{transform:rotate(-16deg)}} /* 옛 아이패드(iOS 14.5 미만) 대비 */
      .bb-free b{position:absolute;left:50%;bottom:105%;translate:-50% 0;font-size:.28em;font-weight:400;white-space:nowrap;background:#fff3da;color:#5b3517;
        padding:3px 14px 4px;border-radius:16px;box-shadow:inset 2px 2px 1px #fff,0 4px 0 #d3a874,2px 7px 6px rgba(80,40,10,.3);transition:opacity .12s;animation:popBig .4s cubic-bezier(.2,1.6,.4,1)}
      .bb-free.nolb b{opacity:0}
      .bb.wand{z-index:4}
      .bb-in.rain::before{opacity:1}
      .bb-in.rain{box-shadow:0 0 22px 6px rgba(255,255,255,.75)}
      .bb.king .bb-in{background:radial-gradient(circle at 50% 50%,rgba(255,240,170,.28) 55%,rgba(255,236,150,.5) 66%,rgba(255,255,255,.85) 71%,rgba(255,255,255,0) 72%)}
      .bb.sq{animation:bb-sq .4s ease-out}
      @keyframes bb-sq{35%{transform:scale(1.14,.84)}70%{transform:scale(.94,1.08)}}
      .bb-pals{position:absolute;left:10px;right:calc(4% + var(--dn)*1.5);bottom:4%;height:clamp(48px,7.4vw,96px);display:flex;justify-content:center;gap:clamp(4px,1.4vw,18px);z-index:3;pointer-events:none}
      @media (orientation:portrait){.bb-pals{right:10px;bottom:8px}.bb-dino,.bb-sh,.bb-soap{bottom:calc(18px + clamp(48px,7.4vw,96px))}}
      .bb-pal{position:relative;width:clamp(48px,7.4vw,96px);height:clamp(48px,7.4vw,96px);animation:popBig .4s cubic-bezier(.2,1.6,.4,1)}
      .bb-pal::before{content:"";position:absolute;left:4%;right:-6%;bottom:-6%;height:20%;border-radius:50%;background:radial-gradient(closest-side,rgba(45,40,10,.45),transparent)}
      .bb-pal .e{position:relative;width:100%;height:100%;display:block}
      .bb-pal.hop{animation:bb-hop .5s ease-out}
      .bb-pals.party .bb-pal{animation:bb-hop .5s ease-out 4;animation-delay:calc(var(--i)*.08s)}
      @keyframes bb-hop{40%{transform:translateY(-55%) rotate(-10deg)}70%{transform:translateY(0) scale(1.1,.9)}}
      .bb-heart{position:absolute;width:clamp(24px,3.2vw,38px);pointer-events:none;z-index:5;animation:bb-heart 1.1s ease-out forwards}
      @keyframes bb-heart{to{transform:translate(var(--dx),-90px) scale(1.3);opacity:0}}
    `);
    const field = U.el("div", "bb-field");
    const D = "assets/bubble/",
      img = (src, cls = "") => '<img class="' + cls + '" src="' + src + '" alt="" decoding="sync" draggable="false">';
    const petPic = (em) => (em === "🐞" ? img(D + "ladybug.webp", "e") : KP.E(em));
    field.innerHTML =
      '<div class="bb-soap">' + img(D + "soap.webp") + '</div><div class="bb-sh"></div>' +
      '<div class="bb-dino" data-m="wave">' + img(D + "wand.webp", "bb-wand") + '<div class="bb-db">' + ["wave", "push", "laugh", "sit"].map((k) => img("assets/blocks/dino-" + k + ".webp", "m-" + k)).join("") +
      '<div class="bb-foam"><i style="left:42%;top:50%"></i><i style="left:48%;top:55%;width:18%"></i><i style="left:59%;top:51%"></i><i style="left:52%;top:12%;width:19%"></i><i style="left:64%;top:9%"></i></div></div></div>';
    const dino = field.querySelector(".bb-dino"),
      wand = field.querySelector(".bb-wand"),
      soap = field.querySelector(".bb-soap");
    const mood = (m, ms) => {
      dino.dataset.m = m;
      const k = (ctx.moodK = (ctx.moodK || 0) + 1);
      if (ms) ctx.after(ms, () => ctx.moodK === k && !ctx.gagOn && (dino.dataset.m = "wave"));
    };
    ctx.dinoReset = () => {
      ctx.gagOn = false;
      dino.getAnimations && dino.getAnimations().forEach((a) => a.cancel());
      dino.classList.remove("foam", "in");
      mood("wave");
    };
    /* 방울채 고리 가운데 (field 기준) */
    const wandAt = () => {
      const r = field.getBoundingClientRect(),
        q = wand.getBoundingClientRect();
      return [q.left + q.width * 0.44 - r.left, q.top + q.height * 0.27 - r.top];
    };
    const squash = (el, up = 0) => el.animate([{ transform: "none" }, { transform: "scale(1.09,.88)", offset: 0.25 }, { transform: "translateY(" + -up + "%) scale(.96,1.05)", offset: 0.6 }, { transform: "none" }], { duration: up ? 420 : 300, easing: "ease-in-out" });
    field.dataset.tap = "1";
    const pals = U.el("div", "bb-pals");
    field.appendChild(pals);
    ctx.pals = pals;
    ctx.body.appendChild(field);
    ctx.field = field;
    ctx.PETS = [
      ["🐥", "병아리"], ["🐰", "토끼"], ["🐱", "고양이"], ["🐶", "강아지"], ["🐸", "개구리"], ["🐠", "물고기"], ["🐞", "무당벌레"],
      ["🦋", "나비"], ["🐻", "곰"], ["🐧", "펭귄"], ["🐢", "거북이"], ["🐝", "꿀벌"], ["🐙", "문어"], ["🐼", "판다"],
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
      el.innerHTML = '<div class="bb-in' + (o.kind === "rain" ? " rain" : "") + '" style="--h:' + U.rand(360) + 'deg;animation-delay:-' + Math.random() * 2 + 's"></div>' + (pet ? '<div class="bb-pet">' + petPic(pet[0]) + "</div>" : "") + (o.kind === "king" ? '<div class="bb-pet">' + img(D + "crown.webp") + "</div>" : "");
      field.appendChild(el);
      const sp = [32, 46, 62][lv - 1] * U.randf(0.8, 1.25) * (H / 650 + 0.4) * (o.kind === "king" ? 0.6 : 1);
      const b = { el, d, pet, kind: o.kind, hp: o.kind === "king" ? 3 : 1, hitAt: 0, born: o.d ? performance.now() : 0, x0: o.x != null ? o.x : U.randf(d / 2, W - d / 2), y: y == null ? H + d * 0.2 : y, sp, ph: Math.random() * 6.28, amp: U.randf(14, 40), fq: U.randf(0.4, 0.9), x: 0, dead: false, from: o.from || null, t: 0 };
      if (o.from) {
        b.born = performance.now(); // 막 나온 방울이 바로 터지지 않게
        el.style.scale = 0.15;
      }
      ctx.bubbles.push(b);
      return b;
    };
    /* 공룡이 후~ 불어서 방울채에서 하나 나옴 */
    ctx.puff = (o = {}) => {
      const w = wandAt(),
        W = field.clientWidth;
      mood("push", 620);
      squash(dino.lastChild);
      wand.animate([{ transform: "none" }, { transform: "translateX(-7%) rotate(-9deg)", offset: 0.4 }, { transform: "none" }], { duration: 480, easing: "ease-in-out" });
      A.tone(300, { to: 520, dur: 0.2, vol: 0.05 });
      const b = ctx.make(0, Object.assign({ from: w }, o));
      b.x0 = U.clamp(b.x0, b.d / 2, Math.max(b.d / 2, W - b.d / 2));
      b.y = w[1] - b.d / 2;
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
      // 이어서 셋 넘게 터뜨리면 공룡이 깔깔
      if (ctx.combo >= 3 && !ctx.gagOn && dino.dataset.m === "wave") {
        mood("laugh", 700);
        squash(dino.lastChild, 12);
      }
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
        ctx.after(b.pet ? 900 : 150, async () => {
          await ctx.gag(ctx.ms);
          await quiet(1500);
          if (!ctx._active) return;
          ctx.noStar();
          await ctx.win({ big, msg: big ? "{부름} 비눗방울 대장!" : said + "개 팡팡!", say: big ? "" : said <= 100 ? KP.u.numSino(said) + "! 비눗방울 팡팡!" : "비눗방울 팡팡!" });
          if (!ctx._active) return;
          ctx.dinoReset();
          ctx.winning = false;
          ctx.goal = ctx.count + GOAL();
        });
      }
    };

    // 갇혀 있던 동물이 기뻐하며 떨어져 나옴 → 땅에 통통 → 사라짐
    ctx.free = ([em, name], x, y) => {
      const H = field.clientHeight;
      const f = U.el("div", "bb-free", petPic(em) + "<b>" + name + "!</b>");
      f.style.left = x + "px";
      f.style.top = y + "px";
      field.appendChild(f);
      for (let i = 0; i < 3; i++) {
        const h = U.el("img", "bb-heart");
        h.src = D + "heart.webp";
        h.style.cssText = "left:" + (x - 10) + "px;top:" + (y - 30) + "px;--dx:" + (i - 1) * 40 + "px;animation-delay:" + i * 0.12 + "s";
        field.appendChild(h);
        ctx.after(1500, () => h.remove());
      }
      // 무지개 방울로 여러 마리가 잇달아 나오면 0.1초마다 말이 잘렸음 → 첫 친구만 말함. 웃긴 장면·축하 말도 자르지 않게
      const now = performance.now();
      if (!KP.celebrating && !ctx.winning && !(now - ctx.freeAt < 300)) KP.voice.say(U.pick(["와, 고마워! ", "나왔다! ", "야호! "]) + "나는 " + name + "!");
      ctx.freeAt = now;
      A.sfx("levelup");
      // 한꺼번에 여럿을 구하면 얼굴·이름표가 한곳에 겹쳤음 → 내려오면서 가까운 빈자리로 비켜 섬 (자리가 없으면 겹치는 이름표만 숨김)
      const lb = f.querySelector("b"),
        W = field.clientWidth,
        size = f.offsetWidth,
        lw = lb.offsetWidth,
        half = Math.max(size, lw) / 2 + 4,
        near = ctx.freed.filter((o) => !o.go);
      if (!near.length) f.style.zIndex = 6; // 말로 부른 첫 친구는 맨 앞
      let tx = U.clamp(x, half, W - half);
      // 1) 이름표까지 안 겹치는 자리 → 2) 얼굴만이라도 → 3) 조금 겹쳐도 가장 가까운 자리
      const gaps = [(o) => Math.max(size + o.size, lw + o.lw) / 2 + 6, (o) => (size + o.size) * 0.46, (o) => (size + o.size) * 0.28];
      for (const g of gaps) {
        const free = (v) => v >= half && v <= W - half && near.every((o) => Math.abs(v - o.tx) >= g(o));
        let to;
        for (let k = 0; k * 6 < W && to === undefined; k++) to = [tx + k * 6, tx - k * 6].find(free);
        if (to !== undefined) {
          tx = to;
          break;
        }
      }
      // 화면 맨 위에서 구하면 덜 튀어 오르게 (이름표가 위로 잘리지 않게)
      const top = size * 0.55 + lb.offsetHeight + 6;
      ctx.freed.push({ pet: [em, name], el: f, x, tx, size, lw, lh: lb.offsetHeight, y, y0: y, vy: -Math.min(320, Math.sqrt(2200 * Math.max(0, y - top))), floor: H - 50, t: 0, bounces: 0 });
    };
    /* 먼저 나온(말로 부른) 친구의 이름표를 남기고, 그 이름표나 다른 얼굴과 겹치는 이름표는 숨김 */
    const labels = () => {
      const L = ctx.freed.filter((f) => !f.go),
        at = (f) => {
          const x = f.x + slide(f),
            b = f.y - f.size * 0.55;
          return { f, x, l: x - f.lw / 2, r: x + f.lw / 2, t: b - f.lh, b };
        },
        keep = [];
      const all = L.map(at);
      all.forEach((p, i) => {
        const hit = i > 0 && (keep.some((q) => p.l < q.r + 5 && p.r > q.l - 5 && p.t < q.b + 8 && p.b > q.t - 8) || all.some((q) => q !== p && Math.abs(p.x - q.x) < (p.f.lw + q.f.size * 0.8) / 2 && p.b > q.f.y - q.f.size * 0.42 && p.t < q.f.y + q.f.size * 0.42));
        if (!hit) keep.push(p);
        if (hit !== p.f.hid) p.f.el.classList.toggle("nolb", (p.f.hid = hit));
      });
    };
    /* 비켜 서는 옆걸음 (0.7초 동안) */
    const slide = (f) => {
      const k = Math.min(1, f.t / 0.7);
      return (f.tx - f.x) * (1 - (1 - k) * (1 - k));
    };

    /* 하던 말이 끝날 때까지 잠깐 기다림 (최대 ms) */
    const quiet = async (ms) => {
      for (let t = 0; t < ms && KP.voice.busy(); t += 100) await ctx.wait(100);
    };

    /* 다 모았을 때의 웃긴 장면 (약 2.5초, 누르면 바로 터짐). 홀수 번: 제 방울에 갇혀 둥실 → 꽈당 / 짝수 번: 코에서 방울이 터져 에취! */
    ctx.gag = async (n) => {
      if (!field.animate) return;
      ctx.gagOn = true;
      const w = dino.clientWidth,
        H = field.clientHeight,
        dr = dino.getBoundingClientRect(),
        fr = field.getBoundingClientRect();
      const cx = dr.left + w * 0.47 - fr.left,
        cy = dr.top + dr.height * 0.5 - fr.top;
      const bub = (x, y, d) => {
        const e = U.el("div", "bb wand", '<div class="bb-in"></div>');
        e.style.cssText = "--d:" + d + "px;left:" + (x - d / 2) + "px;top:" + (y - d / 2) + "px";
        field.appendChild(e);
        return e;
      };
      const burst = (x, y, d) => {
        A.tone(520, { to: 1500, dur: 0.1, vol: 0.24 });
        const ring = U.el("div", "bb-pop");
        ring.style.cssText = "left:" + x + "px;top:" + y + "px;--d:" + d + "px";
        field.appendChild(ring);
        ctx.after(350, () => ring.remove());
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * 6.28,
            q = U.el("div", "bb-drop");
          q.style.cssText = "left:" + x + "px;top:" + y + "px;--s:" + U.randf(9, 18) + "px;--dx:" + Math.cos(a) * d * 0.7 + "px;--dy:" + Math.sin(a) * d * 0.7 + "px";
          field.appendChild(q);
          ctx.after(600, () => q.remove());
        }
      };
      // 기다리는 동안 누르면 바로 다음으로
      const hold = (ms) =>
        new Promise((res) => {
          const end = () => ((ctx.gagTap = null), res());
          ctx.gagTap = end;
          ctx.after(ms, end);
        });
      if (n % 2) {
        const d = w * 1.3,
          rise = Math.max(20, Math.min(H * 0.34, cy - d / 2 - 6)); // 화면 위로 나가지 않게
        mood("push");
        const e = bub(cx, cy, d);
        e.animate([{ transform: "translateX(" + -w * 0.5 + "px) scale(.12)" }, { transform: "scale(1.06)", offset: 0.8 }, { transform: "none" }], { duration: 620, easing: "ease-out" });
        A.sfx("bubble");
        await ctx.wait(560);
        mood("laugh");
        dino.classList.add("in");
        if (!KP.voice.busy()) KP.voice.say("우와아!");
        const up = [{ transform: "none" }, { transform: "translate(" + -w * 0.2 + "px," + -rise * 0.55 + "px) rotate(-10deg)", offset: 0.45 }, { transform: "translate(" + -w * 0.4 + "px," + -rise + "px) rotate(8deg)" }],
          t = { duration: 1300, easing: "ease-in-out", fill: "forwards" };
        const fl = [dino.animate(up, t), e.animate(up, t)];
        await hold(1500);
        const m0 = new DOMMatrixReadOnly(getComputedStyle(dino).transform),
          x0 = m0.e,
          y0 = m0.f;
        fl.forEach((a) => a.cancel());
        e.remove();
        burst(cx + x0, cy + y0, d);
        mood("sit");
        dino.classList.add("foam");
        dino.animate([{ transform: "translate(" + x0 + "px," + y0 + "px)", easing: "cubic-bezier(.5,0,.9,.5)" }, { transform: "none", offset: 0.5 }, { transform: "scale(1.16,.74)", offset: 0.6 }, { transform: "translateY(-9%) scale(.96,1.05)", offset: 0.78 }, { transform: "none" }], { duration: 780 });
        ctx.after(390, () => (A.sfx("boing"), A.kick({ vol: 0.35 })));
        await ctx.wait(1250);
      } else {
        const d = w * 0.62,
          nx = cx - w * 0.2,
          ny = cy - w * 0.12;
        mood("push");
        const e = bub(nx, ny, d);
        e.animate([{ transform: "translateX(" + -w * 0.3 + "px) scale(.12)" }, { transform: "scale(1.08)", offset: 0.75 }, { transform: "none" }], { duration: 800, easing: "ease-out" });
        A.sfx("bubble");
        await hold(950);
        e.remove();
        burst(nx, ny, d);
        mood("laugh");
        dino.classList.add("foam", "in");
        squash(dino.lastChild);
        await ctx.wait(420);
        await quiet(1800);
        KP.voice.say("에취!");
        await ctx.wait(160);
        A.sfx("whoosh");
        mood("sit");
        dino.animate([{ transform: "none" }, { transform: "translateX(6%) rotate(7deg) scale(1.1,.85)", offset: 0.3 }, { transform: "translateY(-12%) rotate(-3deg)", offset: 0.6 }, { transform: "none" }], { duration: 560, easing: "ease-out" });
        // 재채기에 작은 방울이 우르르
        const [wx, wy] = [cx - w * 0.45, cy];
        for (let i = 0; i < 4; i++) ctx.make(0, { d: 72, x: Math.max(40, wx - 40 - i * field.clientWidth * 0.13), pet: null, from: [wx, wy] }).y = wy - 36 - (i % 2) * 40;
        await ctx.wait(950);
      }
      ctx.gagTap = null;
    };

    // 구한 동물이 풀밭에 줄 섬 → 6마리면 다 같이 춤추고 집으로
    ctx.join = (pet) => {
      if (ctx.party) return null;
      const el = U.el("div", "bb-pal", petPic(pet[0]));
      el.style.setProperty("--i", pals.children.length);
      el._pet = pet;
      pals.appendChild(el);
      if (pals.children.length < 6) return el;
      ctx.party = true;
      const go = () => {
        if (KP.celebrating || ctx.winning) return ctx.after(500, go); // 축하 화면에 가려지거나 말이 잘리지 않게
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
      ctx.after(900, go);
      return el;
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
      if (drop) down = false; // 누른 채 나갔다 와도 첫 손가락이 먹히게
      if (!blow) return;
      const w = blow;
      blow = null;
      if (!w.el) return;
      w.el.remove();
      w.hand.remove();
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
        w.hand = U.el("div", "bb-hold", img(D + "wand.webp"));
        field.append(w.hand, w.el);
      }
      w.hand.style.translate = w.x - 37 + "px " + (w.y - 37) + "px";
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
      if (ctx.gagTap) return void ctx.gagTap();
      if (hitAt(e)) return;
      const [x, y] = spot(e);
      const on = (el, m) => {
        const q = el.getBoundingClientRect();
        return e.clientX > q.left - m && e.clientX < q.right + m && e.clientY > q.top - m && e.clientY < q.bottom + m;
      };
      // 풀밭의 동물을 누르면 폴짝 + 이름
      const pr = [...pals.children].find((p) => {
        const q = p.getBoundingClientRect();
        return e.clientX > q.left - 6 && e.clientX < q.right + 6 && e.clientY > q.top - 12;
      });
      if (pr && !ctx.party) {
        U.replay(pr, "hop");
        A.sfx("pop");
        if (!ctx.winning) KP.voice.say("나는 " + pr._pet[1] + "!");
        return;
      }
      // 공룡·비눗물 통을 누르면 방울이 더 나옴 (너무 많아지지 않게 화면에 14개까지)
      if (!ctx.gagOn && (on(dino, -8) || on(soap, 8))) {
        const more = ctx.bubbles.length < 14;
        if (on(soap, 8)) {
          squash(soap, 8);
          A.sfx("bubble");
          const q = soap.getBoundingClientRect(),
            r = field.getBoundingClientRect(),
            sx = q.left + q.width / 2 - r.left,
            sy = q.top - r.top;
          if (more) for (let i = -1; i < 2; i++) ctx.make(0, { d: 72, x: U.clamp(sx + i * 92, 40, field.clientWidth - 40), pet: null, from: [sx, sy] }).y = sy - 36 - (i ? 0 : 46);
        } else {
          A.sfx("boing");
          if (more) ctx.puff();
          else (mood("laugh", 700), squash(dino.lastChild, 14));
        }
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
        const o = ctx.spN % 7 === 0 ? { kind: ctx.spN % 14 === 0 ? "rain" : "king" } : {};
        // 둘에 하나는 공룡이 불고, 하나는 예전처럼 풀밭 아래에서 올라옴
        if (ctx.spN % 2 && !ctx.gagOn) ctx.puff(o);
        else ctx.make(null, o);
      }
      for (const b of alive) {
        b.y -= b.sp * dt;
        b.x = U.clamp(b.x0 + Math.sin(t * b.fq + b.ph) * b.amp, b.d / 2, W - b.d / 2);
        if (b.from) {
          // 방울채에서 나와 커지며 제자리로 흘러감
          b.t += dt;
          const k = Math.min(1, b.t / 1.7),
            g = Math.min(1, b.t / 0.55);
          b.x = U.lerp(b.from[0], b.x, 1 - (1 - k) * (1 - k));
          b.el.style.scale = 0.15 + 0.85 * (1 - (1 - g) * (1 - g));
          if (k === 1) b.from = null;
        }
        b.el.style.translate = b.x - b.d / 2 + "px " + b.y + "px"; // left/top 대신 (다시 칠하지 않고 옮기기만)
        if (b.y < -b.d - 10) {
          b.dead = true;
          b.el.remove();
        }
      }
      ctx.bubbles = ctx.bubbles.filter((b) => !b.dead);
      // 풀려난 동물: 통통 튀다가 사라짐
      const freed = ctx.freed;
      ctx.freed = freed.filter((f) => {
        f.t += dt;
        f.vy += 1100 * dt;
        f.y += f.vy * dt;
        if (f.go) return f.t < f.go; // 줄로 뛰어가는 중 (animate 가 움직임)
        if (f.y > f.floor) {
          f.y = f.floor;
          f.bounces++;
          if (f.bounces < 3) f.el.firstChild.animate([{ transform: "scale(1.2,.74)" }, { transform: "scale(.94,1.07)", offset: 0.55 }, { transform: "none" }], { duration: 260, easing: "ease-out" });
          f.vy = f.bounces < 3 ? -380 / f.bounces : 0;
          if (f.bounces <= 2) A.note(f.bounces === 1 ? "G4" : "C5", { inst: "marimba", dur: 0.2, vol: 0.12 });
        }
        f.el.style.translate = slide(f) + "px " + (f.y - f.y0) + "px";
        f.el.style.rotate = Math.sin(f.t * 10) * 8 + "deg";
        // 다 튀었으면 구한 친구들 줄로 폴짝 뛰어감 (자리가 없으면 스르르 사라짐)
        if (f.t > 1.9) {
          const p = ctx.join(f.pet);
          f.el.style.rotate = "0deg";
          const a = f.el.firstChild.getBoundingClientRect();
          ctx.after(480, () => f.el.remove());
          f.el.querySelector("b").remove();
          f.go = f.t + 0.46;
          if (!p) {
            f.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 460, fill: "forwards" });
          } else {
            const q = p.getBoundingClientRect(),
              k = p.offsetWidth / Math.max(1, a.width),
              dx = q.left + q.width / 2 - (a.left + a.width / 2),
              dy = q.top + q.height / 2 - (a.top + a.height / 2);
            p.style.visibility = "hidden";
            f.el.animate([{ transform: "none" }, { transform: "translate(" + dx / 2 + "px," + (dy / 2 - 70) + "px) scale(" + (1 + k) / 2 + ")", offset: 0.5 }, { transform: "translate(" + dx + "px," + dy + "px) scale(" + k + ")" }], { duration: 450, easing: "ease-in-out", fill: "forwards" });
            ctx.after(450, () => {
              f.el.remove();
              p.style.visibility = "";
              U.replay(p, "hop");
              A.sfx("pop");
            });
          }
        }
        return true;
      });
      if (ctx.freed.length) labels();
    };
  },
  start(ctx) {
    ctx.field.querySelectorAll(".bb,.bb-free,.bb-hold,.bb-pop,.bb-drop,.bb-heart").forEach((e) => e.remove());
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
    ctx.gagTap = null;
    ctx.dinoReset();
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
