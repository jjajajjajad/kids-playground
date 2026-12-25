/* 그림자 찾기 — 위 그림과 똑같은 그림자를 골라요. 맞히면 그림자에 색이 아래부터 차올라요.
   1단계: 3개, 모양이 확 다른 것 / 2단계: 3개, 같은 무리(바다·새·탈것·과일)
   3단계: 4개, 윤곽이 비슷한 무리(동물 얼굴 등) */
"use strict";
KP.game({
  id: "shadow",
  icon: "🌓",
  name: "그림자 찾기",
  cat: "smart",
  art: "clay", // 문제의 그림·그림자는 모두 "flat"(또렷한 SVG) — 맞힌 뒤 나타나는 주인공 그림만 점토
  levels: 3,
  score: "⭐",
  setup(ctx) {
    const U = KP.u;
    KP.css("shadow", `
      .shdWrap{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;padding:calc(var(--hz) + 6px) 12px 16px}
      /* 점토 탁자 위: 그림 카드와 그림자 판에 두께·닿은 그림자만. 그림자 그림은 또렷한 SVG 그대로 */
      .shdPic{position:relative;font-size:var(--psz);line-height:1;background:#fff;border-radius:36px;padding:clamp(12px,2vw,22px);box-shadow:0 8px 0 #e0c98f,5px 13px 12px rgba(60,35,15,.3);border:5px solid #ffe7a3}
      .shdPic .e{display:block}
      .shdPic .shdClay{position:absolute;left:8%;top:8%;width:84%;height:84%;animation:shdIn .45s cubic-bezier(.2,1.6,.4,1) backwards}
      .shdPic.clay>.e:first-child{visibility:hidden}
      @keyframes shdIn{from{transform:scale(.3) rotate(-14deg);opacity:0}}
      .shdOn .shdBtn{box-shadow:0 7px 0 #b9c3d8,5px 13px 12px rgba(60,35,15,.3)}
      .shdOn .shdBtn:active{transform:translateY(5px) scale(.94);box-shadow:0 2px 0 #b9c3d8,2px 5px 6px rgba(60,35,15,.3)}
      .shdOn .shdBtn.right{box-shadow:0 7px 0 #8fd3a3,5px 13px 12px rgba(60,35,15,.3)}
      .shdOn .tbFr{left:15%}
      @media (max-aspect-ratio:1/1){.shdOn .tbFr{left:20%}}
      /* 가로 화면: 그림은 왼쪽, 그림자는 오른쪽 (탁자 뒤 벽만큼 높이가 줄어도 그림 크기는 그대로) */
      @media (min-aspect-ratio:1/1){.shdWrap{flex-direction:row;justify-content:center;gap:clamp(16px,3.4vw,44px)}}
      .shdPic.fly{animation:shdFly .9s}
      @keyframes shdFly{30%{transform:translateY(-18px) rotate(-6deg) scale(1.08)}60%{transform:translateY(0) rotate(4deg)}}
      .shdGrid{--sz:var(--szl);display:grid;grid-template-columns:repeat(var(--cl),auto);gap:clamp(12px,2.4vw,28px);justify-content:center}
      @media (max-aspect-ratio:1/1){.shdGrid{--sz:var(--szp);grid-template-columns:repeat(var(--cp),auto)}.shdWrap{--psz:var(--pszp)!important}
        /* 세로 폰 보기 3개: 2+1 (셋째는 가운데) → 그림자를 크게 */
        .shdGrid.three>.shdBtn:nth-child(3){grid-column:1/-1;justify-self:center}}
      .shdBtn{background:#e9eef8;border-radius:28px;padding:clamp(8px,1.2vw,14px)}
      .shdBox{position:relative;display:block;width:var(--sz);height:var(--sz);font-size:var(--sz);line-height:1}
      .shdBox .e{position:absolute;inset:0;width:100%;height:100%}
      .shdSil .e{filter:brightness(0) opacity(.75)}
      .shdCol{position:absolute;inset:0;clip-path:inset(100% 0 0 0);transition:clip-path 1s ease-in-out}
      .shdSeen .shdCol,.shdFill .shdCol{clip-path:inset(0 0 0 0)}
      .shdBtn.right{background:#d9ffe4}
      .shdFill{animation:shdHop .5s 1.1s 2}
      @keyframes shdHop{40%{transform:translateY(-16px) scale(1.06)}}
    `);
    ctx.wrap = U.el("div", "shdWrap");
    ctx.pic = U.el("div", "shdPic");
    ctx.grid = U.el("div", "shdGrid");
    ctx.wrap.append(ctx.pic, ctx.grid);
    ctx.body.appendChild(ctx.wrap);
    // 점토 탁자(공용): 벽·탁자·구경하는 곰
    ctx.tb = KP.clayTable(ctx, { skin: "more", who: "bear" });
    ctx.stage.classList.add("shdOn");
    ctx.EASY = [
      ["🐘", "코끼리"], ["🦒", "기린"], ["🐌", "달팽이"], ["⭐", "별"], ["🎈", "풍선"], ["🌙", "달"], ["☂️", "우산"], ["🍌", "바나나"],
      ["✈️", "비행기"], ["🚲", "자전거"], ["🦖", "공룡"], ["🐟", "물고기"], ["🍎", "사과"], ["🐢", "거북이"], ["🦀", "꽃게"],
    ];
    ctx.GROUPS = {
      sea: [["🐟", "물고기"], ["🐠", "열대어"], ["🐡", "복어"], ["🐬", "돌고래"], ["🐳", "고래"], ["🦈", "상어"], ["🐙", "문어"], ["🦀", "꽃게"]],
      bird: [["🦆", "오리"], ["🐔", "닭"], ["🐤", "병아리"], ["🦉", "부엉이"], ["🦜", "앵무새"], ["🐧", "펭귄"], ["🦅", "독수리"], ["🕊️", "비둘기"]],
      car: [["🚗", "자동차"], ["🚌", "버스"], ["🚒", "소방차"], ["🚜", "트랙터"], ["🚑", "구급차"], ["🚓", "경찰차"], ["🚂", "기차"], ["🚁", "헬리콥터"]],
      fruit: [["🍎", "사과"], ["🍌", "바나나"], ["🍇", "포도"], ["🍓", "딸기"], ["🍉", "수박"], ["🍐", "배"], ["🍒", "체리"], ["🍍", "파인애플"]],
      // 얼굴: 판다·코알라·호랑이·개구리는 다른 그림자와 거의 같고, 사자는 그냥 동그라미라 뺌
      face: [["🐻", "곰"], ["🐷", "돼지"], ["🐵", "원숭이"], ["🐭", "쥐"], ["🐰", "토끼"], ["🐱", "고양이"], ["🦊", "여우"], ["🐮", "소"], ["🐶", "강아지"]],
    };
    // 지금 그림에서 그림자가 거의 똑같은 짝 (겹침을 재고 눈으로 확인) → 한 판에 같이 안 나옴
    ctx.ALIKE = ["곰/돼지", "원숭이/강아지", "원숭이/소", "소/강아지", "여우/고양이", "펭귄/독수리", "자동차/경찰차", "소방차/구급차", "구급차/경찰차", "자동차/구급차"];
    ctx.round = 0;
  },
  start(ctx) {
    ctx.tb.pose("wait"); // 정답 직후 바로 나갔다 오면 친구가 깜짝 놀란 그림으로 남던 것(되돌리는 타이머가 나갈 때 지워짐)
    ctx.round = 0;
    this.next(ctx);
  },
  next(ctx) {
    const U = KP.u;
    const lv = ctx.level;
    const self = this;
    const alike = (a, b) => ctx.ALIKE.includes(a[1] + "/" + b[1]) || ctx.ALIKE.includes(b[1] + "/" + a[1]);
    const take = (pool, n) => {
      const out = [];
      for (const x of U.shuffle(pool.slice())) if (out.length < n && !out.some((y) => alike(x, y))) out.push(x);
      return out;
    };
    let list;
    if (lv === 1) list = U.sample(ctx.EASY, 3);
    else if (lv === 2) list = take(ctx.GROUPS[U.pick(["sea", "bird", "car", "fruit"])], 3);
    else list = take(ctx.GROUPS[U.pick(["face", "face", "sea", "bird", "car"])], 4);
    let target = U.pick(list);
    if (ctx.last && target[0] === ctx.last) target = list.find((x) => x !== target);
    ctx.last = target[0];
    ctx.pic.classList.remove("clay");
    ctx.pic.innerHTML = KP.E(target[0], "flat");
    U.replay(ctx.pic, "pop");
    ctx.wrap.style.setProperty("--psz", "clamp(90px,min(16vw,22vh),170px)");
    ctx.wrap.style.setProperty("--pszp", "clamp(90px,34vw,150px)");
    ctx.grid.style.setProperty("--cl", list.length);
    ctx.grid.style.setProperty("--cp", 2);
    ctx.grid.classList.toggle("three", list.length === 3);
    ctx.grid.style.setProperty("--szl", list.length === 3 ? "clamp(80px,min(15vw,24vh),170px)" : "clamp(76px,min(12vw,22vh),150px)");
    ctx.grid.style.setProperty("--szp", list.length === 3 ? "clamp(80px,min(36vw,16vh),150px)" : "clamp(76px,min(34vw,15vh),130px)");
    const ask = U.josa(target[1], "이/가") + " 숨었어요! " + target[1] + " 그림자를 찾아요!";
    // "트랙터가"처럼 녹음 없는 조각이면 "트랙터! 숨었어요! …"(이미 있는 조각)로
    const askV = KP.voice._natUrls && !KP.voice._natUrls(ask) ? target[1] + "! 숨었어요! " + target[1] + " 그림자를 찾아요!" : ask;
    ctx.say("🌓 " + ask, askV);
    const btns = ctx.choices(ctx.grid, U.shuffle(list), {
      cls: "shdBtn",
      render: (v) => '<span class="shdBox"><span class="shdSil">' + KP.E(v[0], "flat") + '</span><span class="shdCol">' + KP.E(v[0], "flat") + "</span></span>",
      right: (v) => v === target,
      wrongMsg: (v) => "이건 " + v[1] + " 그림자예요. " + target[1] + " 그림자를 찾아봐요!",
      onRight: async (v, b) => {
        b.classList.add("shdFill");
        U.replay(ctx.pic, "fly");
        // 구경하던 곰이 놀라며 폴짝, 색이 다 차오르면(1초) 주인공이 점토 친구로 짠 — 점토 그림이 있는 것만
        ctx.tb.pose("wow");
        ctx.tb.hop();
        ctx.cancel(ctx.cheerT);
        ctx.cheerT = ctx.after(1500, () => ctx.tb.pose("wait"));
        if (KP.clayAll([target[0]]))
          ctx.after(1050, () => {
            ctx.pic.insertAdjacentHTML("beforeend", KP.E(target[0], "shdClay"));
            ctx.pic.classList.add("clay");
            KP.audio.sfx("pop");
          });
        [0, 0.12, 0.24, 0.36, 0.48].forEach((w, i) => KP.audio.note(KP.audio.SCALE[i * 2], { inst: "bell", dur: 0.4, vol: 0.18, when: w }));
        KP.voice.say(["딩동댕!", "맞았어요!", "참 잘했어요!", "멋져요!", "최고예요!"][ctx.round % 5] + " " + target[1] + " 그림자!"); // 칭찬 돌려 쓰기(모두 녹음된 말)
        ctx.score.add();
        ctx.round++;
        await ctx.wait(1700);
        const big = ctx.round % 5 === 0;
        const ok = await ctx.win({ big, msg: big ? "{부름} 그림자 탐정!" : "똑같아요!", quiet: !big });
        if (ok) self.next(ctx);
      },
    });
    // 틀린 그림자는 색이 차올라 정체를 보여 줌 (왜 아닌지 눈으로)
    btns.forEach((b) => b.dataset.right || b.addEventListener("click", () => b.classList.add("shdSeen")));
    ctx.hint(() => btns.find((b) => b.dataset.right), target[1] + " 그림자를 찾아요!");
  },
});
