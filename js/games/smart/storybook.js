/* 동화책 — 책장에서 책을 골라 그림을 보며 이야기를 들어요 (2026-12-06)
   - 그림: 힉스필드(gpt_image_2_6) 장면 그림 → assets/books/<책>/NN.webp (00 = 표지). 원본·주문서·굽기: tools/out/book/
   - 글: 문장마다 차례로 읽어 주고, 읽는 문장을 색으로 표시. {이름} → 아이 이름(동훈이/근호), 없으면 "우리 친구"
     (음성은 [이름 음성] + [문장 음성] 이어 붙임 — 이름은 문장 맨 앞에만 둘 것)
   - 넘기기: ▶·◀ 단추, 그림을 옆으로 밀기. 그림을 콕 → 그 장 다시 읽기. 다 읽고 4초 가만있으면 다음 장으로
   - 놀이(이기기) 아님: 열쇠 별·단계 없음. 마지막 장 뒤 '끝!' — 시간이 끝나 기다리는 중이면 여기서 마무리 */
"use strict";
(function () {
  // pages[0] 은 표지(제목만 읽음)
  const BOOKS = [
    {
      id: "brush",
      title: "치카치카 설탕 벌레",
      col: "#5bb8f5",
      pages: [
        ["{이름} 맛있는 사탕을 냠냠 먹었어요.", "달콤해서 기분이 좋아요."],
        ["그런데 이와 이 사이에서 작은 소리가 들려요.", "히히, 달콤한 집이다!"],
        ["설탕 벌레들이에요!", "설탕 벌레들이 이 사이에 숨어서 놀아요."],
        ["여기서 살 거야!", "설탕 벌레들이 이를 콕콕 찔러요."],
        ["아야, 이가 콕콕 아파!", "{이름} 깜짝 놀랐어요."],
        ["그때 칫솔 친구가 나타났어요.", "걱정 마! 내가 도와줄게!"],
        ["치약을 콩 짜고,", "위에도 치카치카, 아래도 치카치카."],
        ["거품이 뽀글뽀글!", "설탕 벌레들이 으악, 미끄러워! 하고 외쳐요."],
        ["안쪽 이도 구석구석 치카치카.", "설탕 벌레들이 숨을 곳이 없어요."],
        ["물로 우르르 퉤!", "설탕 벌레들이 안녕 하고 멀리 떠나갔어요."],
        ["거울을 보니 이가 반짝반짝!", "{이름} 활짝 웃었어요."],
        ["먹고 나면 치카치카!", "내일도 같이 닦자!"],
      ],
    },
    {
      id: "baby",
      title: "우리 집에 아기가 와요",
      col: "#f59bb8",
      pages: [
        ["엄마 배가 동그랗게 커졌어요.", "여기에 아기가 있대요!"],
        ["모두 아기 이야기만 해요.", "{이름} 마음이 쪼그매졌어요."],
        ["그때 질투 구름이 속삭였어요.", "엄마는 이제 아기만 좋아할 거야!"],
        ["{이름} 마음이 콕콕 아팠어요.", "엄마가 꼭 안아 주었어요.", "속상했구나. 그런 마음이 들어도 괜찮아."],
        ["엄마 사랑은 줄어들지 않아.", "너도 아기도 똑같이 사랑해."],
        ["드디어 아기가 태어났어요!", "아주 작고 꼬물꼬물해요."],
        ["아기가 응애응애 울어요.", "엄마가 바빠서 조금 기다려야 해요."],
        ["질투 구름이 또 왔어요.", "흥, 아기만 좋아하고!"],
        ["{이름} 숨을 후 크게 쉬었어요.", "그리고 말했어요. 나도 안아 줘!"],
        ["아빠가 번쩍 안아 주었어요.", "지금은 우리 둘만의 시간이야!"],
        ["{이름} 기저귀를 가져다줬어요.", "노래도 불러 줬어요."],
        ["아기가 방긋방긋 웃어요.", "엄마가 웃으며 말했어요.", "아기는 네가 제일 좋은가 봐!"],
        ["질투 구름이 스르르 사라졌어요.", "{이름} 이제 아기의 첫 번째 친구예요."],
      ],
    },
    {
      id: "pee",
      title: "쉬야 마려워요",
      col: "#7cc6a4",
      pages: [
        ["{이름} 블록 놀이를 하고 있어요.", "높이 높이 쌓아요!"],
        ["그런데 아랫배가 간질간질.", "쉬가 마려워요."],
        ["그때 참기 요정이 나타났어요.", "더 놀자! 참아 참아!"],
        ["{이름} 다리를 꼬고 꾹 참았어요.", "아이고, 배가 빵빵해요."],
        ["안 되겠어! 화장실로 가자!", "{이름} 화장실로 뛰어갔어요."],
        ["화장실 문을 열자 변기 친구가 웃어요.", "괜찮아, 이리 와!"],
        ["변기 뚜껑을 열고", "발판을 딛고 올라가요."],
        ["쉬이이.", "아, 시원하다!"],
        ["휴지로 닦고, 물을 내려요.", "쏴아아!"],
        ["손도 비누로 뽀득뽀득 씻어요.", "거품이 몽글몽글!"],
        ["참기 요정이 깜짝 놀라 도망가요.", "으앙, 내가 졌다!"],
        ["쉬가 마려우면 바로 화장실!", "{이름} 혼자서도 잘해요!"],
      ],
    },
    {
      id: "eat",
      title: "골고루 냠냠",
      col: "#f2a65a",
      pages: [
        ["{이름} 밥을 먹어요.", "냠냠, 맛있는 밥!"],
        ["그런데 접시에 당근과 브로콜리가 있어요.", "으, 먹기 싫어!"],
        ["그때 편식 도깨비가 나타났어요.", "안 먹어도 돼! 밀어 버려!"],
        ["{이름} 당근을 접시 밖으로 밀었어요.", "당근 친구가 시무룩해요."],
        ["당근 친구가 말해요.", "나를 먹으면 눈이 반짝반짝!"],
        ["브로콜리 친구도 말해요.", "나를 먹으면 몸이 튼튼!"],
        ["{이름} 용기를 내어 한 입!", "아삭아삭!"],
        ["어, 생각보다 맛있어요!", "달콤하고 고소해요."],
        ["편식 도깨비가 깜짝 놀라요.", "안 돼! 먹지 마!"],
        ["{이름} 골고루 냠냠 다 먹었어요.", "편식 도깨비는 점점 작아져요."],
        ["힝, 나 갈래!", "편식 도깨비가 펑! 사라졌어요."],
        ["몸이 쑥쑥, 힘이 불끈!", "골고루 먹으면 튼튼해요!"],
      ],
    },
    {
      id: "dino",
      title: "아기 공룡의 알 찾기",
      col: "#8cc63f",
      pages: [
        ["{이름} 숲으로 소풍을 갔어요.", "새들이 짹짹 노래해요."],
        ["어디선가 훌쩍훌쩍 우는 소리.", "누구지?"],
        ["아기 공룡이 울고 있어요.", "동생 알이 없어졌어!"],
        ["걱정 마, 내가 같이 찾아 줄게!", "{이름} 아기 공룡의 손을 잡았어요."],
        ["커다란 나뭇잎 밑에는?", "어, 개구리만 폴짝!"],
        ["반짝반짝 시냇물 옆에는?", "동글동글 돌멩이만 있어요."],
        ["어둑어둑한 동굴 안에는?", "조금 무섭지만 용기를 내요."],
        ["저기 봐! 파란 점박이 알이야!", "알이 데굴데굴 여기까지 굴러왔구나!"],
        ["둘이 함께 조심조심 알을 안았어요.", "영차, 영차!"],
        ["그때 알이 흔들흔들.", "톡, 톡, 쩍!"],
        ["아기 공룡 동생이 태어났어요!", "안녕, 반가워!"],
        ["엄마 공룡이 달려와 꼭 안아 줘요.", "우리 아기를 도와줘서 고마워!"],
        ["친구를 도우면", "마음이 따뜻해져요."],
      ],
    },
    {
      id: "rain",
      title: "변신 로봇과 비 오는 날",
      col: "#5aa9e6",
      pages: [
        ["비가 주룩주룩 내려요.", "{이름} 창밖을 봐요."],
        ["밖에서 놀고 싶은데", "비가 와서 심심해요."],
        ["그때 로봇 친구 두두가 왔어요!", "같이 놀자!"],
        ["하늘에서 비구름 꼬마가 웃어요.", "주룩주룩! 비를 더 뿌릴 거야!"],
        ["{이름} 비옷을 입고 장화를 신었어요.", "두두야, 나가 보자!"],
        ["첨벙첨벙! 웅덩이 놀이!", "비 오는 날도 재미있어요."],
        ["그런데 아기 새가 비에 젖어 떨고 있어요.", "어떡하지?"],
        ["두두가 변신해요!", "위잉, 헬리콥터 변신!"],
        ["{이름} 우산으로 아기 새를 씌워 줬어요.", "두두는 아기 새를 둥지에 데려다줘요."],
        ["비구름 꼬마가 깜짝 놀라요.", "비가 와도 신나게 노네?"],
        ["같이 놀래?", "비구름 꼬마도 방긋 웃었어요."],
        ["비가 그치고 무지개가 떴어요!", "와, 예쁘다!"],
        ["비 오는 날도 괜찮아.", "친구와 함께면 즐거워요!"],
      ],
    },
    {
      id: "errand",
      title: "아기 토끼의 첫 심부름",
      col: "#f4a3b8",
      pages: [
        ["오늘은 아기 토끼 토토의 첫 심부름 날이에요.", "엄마가 토토를 불렀어요."],
        ["엄마가 바구니를 주었어요.", "당근 세 개, 빵 하나 사 오렴."],
        ["엄마, 다녀오겠습니다!", "토토는 조금 떨려요.", "혼자 갈 수 있을까?"],
        ["{이름} 토토를 만났어요.", "내가 같이 가 줄게!"],
        ["흔들흔들 나무 다리를 건너요.", "천천히, 하나 둘, 하나 둘."],
        ["어? 뭘 사기로 했더라?", "토토가 깜빡 잊었어요."],
        ["{이름} 같이 생각해 봐요.", "주황색 길쭉한 거... 당근!"],
        ["가게에 도착했어요.", "토토가 작은 목소리로 말해요."],
        ["당근 세 개, 빵 하나 주세요!", "목소리가 점점 커졌어요."],
        ["곰 아저씨가 웃어요.", "씩씩하구나! 딸기 하나는 선물이야."],
        ["바구니가 무거워요.", "{이름} 한쪽을 같이 들어요."],
        ["엄마, 다녀왔습니다!", "우리 토토, 해냈구나!"],
        ["처음은 떨리지만", "해 보면 할 수 있어요!"],
      ],
    },
    {
      id: "share",
      title: "다람쥐야, 같이 하자",
      col: "#d9935a",
      pages: [
        ["{이름} 숲속 놀이터에 갔어요.", "다람쥐가 도토리를 모으고 있어요."],
        ["다람쥐야, 같이 놀자!", "그때 욕심 바람이 휘잉 불어왔어요."],
        ["다 네 거야! 아무도 주지 마!", "욕심 바람이 속삭여요."],
        ["아기 고슴도치가 다가왔어요.", "나도 하나만 줄래?"],
        ["싫어! 다 내 거야!", "다람쥐는 도토리를 꼭 끌어안았어요."],
        ["고슴도치는 시무룩해졌어요.", "다람쥐도 혼자 있으니 심심해요."],
        ["{이름} 도토리를 데굴데굴 굴려요.", "고슴도치야, 같이 하자!"],
        ["와, 같이 하니까 재미있다!", "다람쥐가 살짝 쳐다봐요."],
        ["다람쥐야, 너도 같이 하자!", "다람쥐가 용기를 냈어요."],
        ["자, 너도 하나 가져!", "다람쥐가 도토리를 나눠 줬어요."],
        ["욕심 바람이 깜짝 놀라요.", "어? 나눠 주니까 웃네?"],
        ["욕심 바람은 살랑살랑", "산들바람이 되었어요."],
        ["셋이 함께 도토리 탑을 쌓아요.", "나누면 더 즐거워요!"],
      ],
    },
    {
      id: "sled",
      title: "꼬마 펭귄 뽀글이의 썰매",
      col: "#7fb8e0",
      pages: [
        ["{이름} 눈 나라에 놀러 왔어요.", "하얀 눈이 펑펑!"],
        ["꼬마 펭귄 뽀글이를 만났어요.", "안녕! 나랑 썰매 탈래?"],
        ["뽀글이가 높은 언덕을 올라가요.", "영차, 영차!"],
        ["슈웅! 썰매가 내려가요.", "어, 어, 어?"],
        ["꽈당! 뽀글이가 눈에 굴렀어요.", "엉엉, 다시는 안 탈래."],
        ["{이름} 뽀글이를 일으켜 줬어요.", "괜찮아, 처음엔 다 넘어져."],
        ["작은 언덕부터 해 볼까?", "뽀글이가 고개를 끄덕여요."],
        ["스르르, 작은 언덕은 성공!", "와, 해냈다!"],
        ["이번엔 조금 더 높은 언덕.", "꽈당! 또 넘어졌어요."],
        ["그래도 뽀글이는 다시 일어나요.", "한 번 더!"],
        ["슈우웅! 큰 언덕도 쌩쌩!", "뽀글이가 활짝 웃어요."],
        ["아기 물범도 썰매를 타고 싶대요.", "뽀글이가 말해요.", "내가 알려 줄게!"],
        ["넘어져도 괜찮아.", "다시 하면 할 수 있어!"],
      ],
    },
    {
      id: "angry",
      title: "화가 날 땐 후~",
      col: "#f08a5d",
      pages: [
        ["{이름} 블록으로 높은 탑을 쌓아요.", "영차, 영차!"],
        ["아기 곰이 뛰어오다가", "쿵! 탑이 와르르 무너졌어요."],
        ["그때 화르륵 불꽃이 나타났어요.", "소리 질러! 발을 쾅쾅!"],
        ["{이름} 얼굴이 빨개졌어요.", "화르륵 불꽃이 점점 커져요."],
        ["거북이 할아버지가 천천히 다가왔어요.", "화가 날 땐 후~ 해 보렴."],
        ["꽃 냄새를 맡듯이 코로 흡!", "촛불을 끄듯이 입으로 후~"],
        ["흡, 후~ 흡, 후~", "화르륵 불꽃이 작아져요."],
        ["불꽃이 깜짝 놀라요.", "내가 작아지잖아!"],
        ["마음이 조금 편해졌어요.", "{이름} 아기 곰에게 말했어요."],
        ["탑이 무너져서 속상했어.", "아기 곰이 말했어요.", "미안해, 내가 도와줄게."],
        ["둘이 함께 더 높은 탑을 쌓아요.", "화르륵 불꽃은 따뜻한 빛이 되었어요."],
        ["화가 날 땐 후~", "우리 같이 해 볼까? 흡, 후~"],
      ],
    },
    {
      id: "sleep",
      title: "잠이 안 와요",
      col: "#7b7fd4",
      pages: [
        ["밤이 되었어요.", "{이름} 이불 속에 누웠어요."],
        ["그런데 눈이 말똥말똥.", "잠이 안 와요."],
        ["창밖에서 꼬마 별 반짝이가 내려왔어요.", "안녕! 잠이 안 오니?"],
        ["우리 같이 잘 자, 인사하자!", "반짝이가 손을 잡아요."],
        ["곰 인형아, 잘 자.", "자동차야, 잘 자."],
        ["강아지 몽이도 잘 자.", "몽이가 쿨쿨 자고 있어요."],
        ["달님, 잘 자요.", "달님이 빙그레 웃어요."],
        ["이제 천천히 숨을 쉬어요.", "흡, 후~ 흡, 후~"],
        ["발가락도 쉬고, 손가락도 쉬고.", "눈꺼풀이 스르르 무거워져요."],
        ["반짝이가 자장자장 노래해요.", "반짝반짝, 잘 자라."],
        ["{이름} 꿈나라로 갔어요.", "쿨쿨, 새근새근."],
        ["잘 자, 내일 또 놀자!", "안녕히 주무세요."],
      ],
    },
    {
      id: "kinder",
      title: "안녕, 유치원!",
      col: "#4fb59a",
      pages: [
        ["어린이집 선생님이 꼭 안아 줬어요.", "이제 유치원 다섯 살 반이구나!"],
        ["유치원은 어떤 곳일까?", "가슴이 콩닥콩닥."],
        ["드디어 유치원 첫날!", "커다란 문 앞에서 발이 멈췄어요."],
        ["엄마랑 하이파이브 세 번, 짝짝짝!", "점심 먹고 놀고 나면, 데리러 올게."],
        ["선생님이 웃으며 인사해요.", "안녕! 유치원 구경 같이 할까?"],
        ["여기는 내 신발장, 여기는 화장실.", "화장실 가고 싶으면 언제든 말해 줘."],
        ["우리 교실에는 블록, 그림, 책이 가득!", "와, 놀 게 정말 많다!"],
        ["옆자리 친구가 혼자 쭈뼛쭈뼛.", "지우도 오늘 처음 왔대요."],
        ["{이름} 먼저 말했어요.", "안녕! 나도 처음이야. 같이 놀래?"],
        ["점심 먹고 나면 낮잠 시간?", "유치원은 낮잠이 없대요.", "지우랑 또 신나게 놀아요!"],
        ["엄마가 데리러 왔어요!", "재밌었어! 친구도 생겼어!"],
        ["밤이 되었어요.", "{이름} 일찍 쿨쿨 잠들었어요.", "내일 또 만나, 지우야!"],
      ],
    },
    {
      id: "doctor",
      title: "따끔, 금방 끝!",
      col: "#6fa8dc",
      pages: [
        ["{이름} 엄마랑 병원에 왔어요.", "오늘은 주사 맞는 날이에요."],
        ["어디선가 엉엉 우는 소리.", "주사 싫어! 집에 갈래!"],
        ["아기 하마 포동이가 울고 있어요.", "{이름} 마음도 콩닥콩닥."],
        ["{이름} 포동이 옆에 앉았어요.", "나도 조금 무서워. 우리 같이 해 볼까?"],
        ["곰 의사 선생님이 청진기를 대 봐요.", "쿵쿵, 쿵쿵! 씩씩한 소리네!"],
        ["주사 많이 아파요?", "곰 선생님이 말했어요.", "조금 따끔해. 무서우면 울어도 괜찮아."],
        ["선생님이 비밀 주문을 알려 줬어요.", "팔은 말랑말랑 젤리 팔!", "눈은 친구 얼굴 보기!"],
        ["{이름} 먼저 용기를 냈어요.", "포동이가 손을 꼭 잡아 줘요."],
        ["팔에 차가운 솜이 쓱쓱.", "말랑말랑 젤리 팔, 하나, 둘, 셋!"],
        ["따끔! 하고 금방 끝났어요.", "솜으로 꾹꾹 눌러요."],
        ["이번엔 포동이 차례예요.", "{이름} 포동이 손을 꼭 잡아 줬어요.", "따끔! 포동이도 해냈다!"],
        ["반짝반짝 칭찬 스티커를 받았어요.", "무서워도 괜찮아. 따끔, 금방 끝!"],
      ],
    },
    {
      id: "tears",
      title: "눈물아, 잠깐만",
      col: "#6fb7e0",
      pages: [
        ["{이름} 혼자 양말을 신어요.", "낑낑, 낑낑. 잘 안 들어가요."],
        ["으앙! 눈물이 뚝뚝 떨어져요.", "엄마가 달려왔어요. 왜 그럴까?"],
        ["그때 눈물방울이 퐁! 튀어나왔어요.", "안녕, 나는 방울이야."],
        ["마음이 꽉 차면 내가 나와.", "우는 건 나쁜 게 아니야."],
        ["그런데 나는 말을 못 해.", "네 마음은 네가 말해 줘야 알아."],
        ["{이름} 눈을 쓱 닦았어요.", "눈물아, 잠깐만!", "방울이가 끄덕끄덕 기다려 줘요."],
        ["엄마, 양말이 안 들어가요. 도와주세요!", "아하! 엄마가 금방 알았어요."],
        ["앗, 풍선이 훨훨 날아갔어요.", "눈물이 그렁그렁. 눈물아, 잠깐만!"],
        ["아빠, 풍선이 가서 속상해.", "아빠가 꼭 안아 줬어요. 속상했구나."],
        ["지우랑 공놀이. 공이 자꾸 빠져요.", "눈물아, 잠깐만. 다시 해 볼래!", "지우가 천천히 굴려 줬어요."],
        ["쿵! 넘어져서 무릎이 아파요.", "아플 땐 엉엉 울어도 괜찮아.", "다 울고 나서 말하면 돼."],
        ["방울이가 반짝 웃었어요.", "눈물아, 잠깐만. 내가 말해 볼게!"],
      ],
    },
    {
      id: "stop",
      title: "싫어, 하지 마!",
      col: "#e8734a",
      pages: [
        ["{이름} 빨간 트럭으로 놀아요.", "부릉부릉, 빵빵!"],
        ["아기 너구리 동동이가 왔어요.", "휙! 트럭을 잡아당겨요."],
        ["어, 내 트럭! 서로 잡아당겨요.", "{이름} 마음이 부글부글."],
        ["주먹이 불끈! 하지만 때리면 아파요.", "{이름} 주먹을 쫙 폈어요."],
        ["손바닥을 앞으로, 배에 힘을 꽉!", "싫어, 하지 마!"],
        ["동동이가 깜짝 놀랐어요.", "슬그머니 트럭을 놓았어요."],
        ["이번엔 미끄럼틀 줄을 섰어요.", "동동이가 쓱 밀고 들어와요."],
        ["싫어, 밀지 마!", "그래도 동동이는 자꾸 밀어요."],
        ["말해도 안 되면 어른에게 가요.", "선생님, 도와주세요!"],
        ["선생님이 얼른 와 줬어요.", "잘 말했어! 같이 얘기해 보자."],
        ["동동이가 고개를 숙였어요.", "나도 얼른 타고 싶었어.", "이제 밀지 않고 기다릴게."],
        ["차례차례 슝! 같이 타니 신나요.", "싫을 땐 말로! 싫어, 하지 마!"],
      ],
    },
    {
      id: "together",
      title: "나도 같이 놀래!",
      col: "#f2b544",
      pages: [
        ["유치원 모래 놀이터예요.", "지우랑 도담이가 성을 쌓아요."],
        ["토닥토닥, 쓱쓱!", "와, 재미있겠다!"],
        ["{이름} 나무 뒤에서 보기만 해요.", "나도 하고 싶은데…"],
        ["말이 목에 걸려 안 나와요.", "가슴이 두근두근."],
        ["작은 소리로 말해 봤어요.", "나도…", "친구들은 못 들었나 봐요."],
        ["{이름} 숨을 크게 쉬었어요.", "이번엔 큰 소리로!"],
        ["나도 같이 놀래!", "지우가 활짝 웃었어요.", "좋아! 이리 와!"],
        ["셋이서 성을 쌓아요.", "토닥토닥, 쓱쓱! 성이 쑥쑥!"],
        ["어? 저기 한 친구가", "혼자 서서 보고 있어요."],
        ["{이름} 그 마음을 알아요.", "아까 나도 그랬거든요."],
        ["{이름} 손을 흔들었어요.", "하늘아, 너도 같이 놀래?", "응! 하늘이가 뛰어와요."],
        ["넷이 쌓으니 성이 더 커졌어요!", "같이 놀래? 좋아, 같이 놀자!"],
      ],
    },
    {
      id: "makeup",
      title: "우리 다시 놀자",
      col: "#e98fa8",
      pages: [
        ["{이름} 지우랑 그림을 그려요.", "커다란 종이에 쓱쓱 싹싹."],
        ["하늘은 파란색이야!", "아니야, 분홍색이야!"],
        ["내가 칠할 거야! 내가 할 거야!", "찌익! 종이가 찢어졌어요."],
        ["흥! 너랑 안 놀아!", "둘은 등을 돌리고 앉았어요."],
        ["{이름} 혼자 그려 봐요.", "그런데 하나도 재미없어요."],
        ["지우도 혼자 그려 봐요.", "지우도 하나도 재미없어요."],
        ["구름이 천천히 지나가요.", "뾰족뾰족 마음이 말랑해졌어요."],
        ["슬쩍 보다가 눈이 딱 마주쳤어요.", "{이름} 먼저 다가갔어요."],
        ["나 아까 속상했어.", "파란 하늘을 그리고 싶었어."],
        ["지우도 말했어요.", "나도 속상했어.", "분홍 하늘이 좋았거든."],
        ["그랬구나! 그럼 이건 어때?", "반은 파랑, 반은 분홍!", "찢어진 종이는 테이프로 꼭꼭."],
        ["와, 예쁜 노을 하늘이 됐어요!", "속상했어. 그랬구나. 우리 다시 놀자!"],
      ],
    },
    {
      id: "oops",
      title: "앗, 실수! 괜찮아",
      col: "#8fc9e8",
      pages: [
        ["아침 먹을 시간이에요.", "{이름} 혼자 우유를 따라요."],
        ["졸졸졸, 조금만 더...", "앗! 우유가 주르륵 넘쳤어요."],
        ["식탁이 하얀 바다가 됐어요.", "{이름} 눈물이 글썽글썽."],
        ["아빠가 와서 말했어요.", "깜짝 놀랐구나. 괜찮아."],
        ["아빠랑 같이 행주를 들었어요.", "쓱쓱, 싹싹! 닦으면 돼."],
        ["이번엔 컵을 두 손으로 꼭!", "졸졸졸, 천천히. 성공!"],
        ["{이름} 고양이 보리를 그려요.", "동글동글 얼굴, 뾰족뾰족 귀."],
        ["그때 보리가 팔에 폴짝!", "크레파스가 쭈욱, 삐뚤빼뚤!"],
        ["아앙, 그림이 망가졌어!", "아빠가 그림을 같이 봤어요.", "속상하지? 음... 이건 뭐 같아?"],
        ["{이름} 쓱쓱 줄을 더 그렸어요.", "짠! 갈기가 멋진 사자가 됐어요!", "실수가 새 그림이 됐네!"],
        ["그때 보리가 물그릇을 툭!", "{이름} 보리에게 말했어요.", "괜찮아, 닦으면 돼!"],
        ["앗, 실수! 괜찮아.", "쓱쓱 닦고, 짠! 다시 하면 돼."],
      ],
    },
    {
      id: "moon",
      title: "종이 상자 로켓, 달나라로 슝!",
      col: "#5b6cc2",
      pages: [
        ["{이름} 커다란 종이 상자를 찾았어요.", "이걸로 뭘 만들까?"],
        ["쓱쓱 색칠하고 창문도 그려요.", "짠! 종이 상자 로켓 완성!"],
        ["종이 헬멧을 쓰고 로켓에 쏙!", "셋, 둘, 하나, 발사!"],
        ["부우웅! 로켓이 하늘로 날아올라요.", "구름을 지나 높이높이!"],
        ["깜깜한 하늘에 별이 가득해요.", "안녕! 나는 별똥별 슝슝이야.", "같이 달나라에 가자!"],
        ["쿵! 달에 도착했어요.", "회색 땅에 움푹움푹 구덩이가 많아요."],
        ["달에서는 몸이 아주 가벼워요.", "통! 한 번 뛰었더니 높이 붕!"],
        ["슝슝이랑 통통 뛰기 놀이!", "바람이 없어서 발자국이 그대로예요."],
        ["저기 파랗고 동그란 건 뭐야?", "우리가 사는 지구야!"],
        ["지구를 보니 엄마가 보고 싶어요.", "슝슝이가 반짝반짝 별빛 길을 만들어요."],
        ["슝! 집으로 돌아왔어요.", "엄마가 말해요.", "우주 비행사님, 이제 잘 시간이에요."],
        ["{이름} 이불 속에서 달을 봐요.", "달님, 또 놀러 갈게!"],
      ],
    },
    {
      id: "music",
      title: "쿵쿵 짝! 숲속 음악회",
      col: "#6dbb7b",
      pages: [
        ["{이름} 숲속을 걷고 있었어요.", "어디선가 소리가 들려요."],
        ["개굴개굴, 개굴개굴!", "개구리가 연못에서 노래해요."],
        ["짹짹짹, 짹짹짹!", "작은 새가 나뭇가지에서 노래해요."],
        ["딱딱딱, 딱딱딱!", "딱따구리가 나무를 두드려요."],
        ["우리는 숲속 음악대야.", "너도 같이 할래?"],
        ["{이름} 입을 크게 벌려 봤어요.", "개굴? 짹? 에이, 안 되네."],
        ["{이름} 발을 한 번 굴렀어요.", "쿵! 어? 소리가 나네?"],
        ["이번엔 손바닥을 마주쳤어요.", "짝! 우아, 이게 내 소리야!"],
        ["쿵쿵 짝! 쿵쿵 짝!", "친구들 눈이 동그래졌어요."],
        ["자, 숲속 음악회를 시작해요.", "하나, 둘, 셋!"],
        ["개굴개굴, 짹짹짹, 딱딱딱,", "쿵쿵 짝! 쿵쿵 짝!"],
        ["너도 같이 해 볼래?", "쿵쿵 짝!"],
      ],
    },
    {
      id: "lost",
      title: "나무처럼 서서 기다려요",
      col: "#c9a26b",
      pages: [
        ["{이름} 엄마랑 마트에 왔어요.", "마트는 넓고 사람이 많아요."],
        ["엄마가 새끼손가락을 걸고 물었어요.", "엄마를 놓치면 어떻게 할까?", "나무처럼 그 자리에 서 있기!"],
        ["그리고 마트 옷 입은 직원에게", "도와주세요! 말하기!"],
        ["카트에 사과, 우유, 빵을 쏙쏙.", "어? 저기 반짝반짝 장난감이다!"],
        ["{이름} 장난감 쪽으로 쪼르르.", "구경하다 돌아보니 엄마가 없어요!"],
        ["엄마? 엄마!", "가슴이 쿵, 눈물이 핑 돌아요."],
        ["{이름} 약속이 생각났어요.", "나무처럼 그 자리에 딱!", "뛰어다니지 않고 기다려요."],
        ["저기 초록 앞치마를 입은 직원이 보여요.", "{이름} 손을 들고 말했어요.", "엄마를 잃어버렸어요. 도와주세요!"],
        ["직원 아주머니가 무릎을 굽혔어요.", "엄마 이름이 뭐니?", "{이름} 또박또박 말했어요."],
        ["집에서 노래로 연습한", "엄마 이름이랑 전화번호!", "딩동댕! 엄마를 찾는 방송이 나와요."],
        ["저기서 엄마가 달려왔어요!", "엄마가 꼭 안아 줬어요.", "약속 잘 지켰구나!"],
        ["엄마를 놓치면 나무처럼 딱!", "직원에게 도와주세요!"],
      ],
    },
    {
      id: "tidy",
      title: "장난감들아, 집에 가자!",
      col: "#f2c14e",
      pages: [
        ["{이름} 신나게 놀았어요.", "자동차, 공, 블록이 여기저기!"],
        ["간식 먹을 시간이에요.", "{이름} 후다닥 뛰어나갔어요."],
        ["그때 방에서 훌쩍훌쩍 소리.", "{이름} 살짝 들여다봤어요."],
        ["장난감들이 울고 있어요.", "집에 가고 싶어. 길을 잃었어!"],
        ["{이름} 자동차 빵빵이를 들었어요.", "부릉부릉, 차고로 들어가자!"],
        ["공 통통이는 데굴데굴,", "바구니 속으로 쏙!"],
        ["블록 친구들은 상자로 착착.", "하나, 둘, 차곡차곡!"],
        ["그런데 파랑이가 울먹여요.", "내 짝꿍 빨강이가 없어!"],
        ["{이름} 소파 밑을 들여다봤어요.", "찾았다! 여기 숨어 있었네."],
        ["빨강이도 상자로 쏙!", "블록 친구들이 꼭 껴안아요."],
        ["방이 반짝반짝 깨끗해졌어요.", "장난감들이 말해요.", "고마워, 우리 집에 데려다줘서!"],
        ["놀고 나면 제자리에 쏙!", "그럼 다음에도 금방 만날 수 있어요."],
      ],
    },
    {
      id: "bath",
      title: "거품 모자 뽀득뽀득",
      col: "#5bc0de",
      pages: [
        ["{이름} 놀이터에서 신나게 놀았어요.", "얼굴도 손도 흙투성이!"],
        ["목욕할 시간이에요.", "{이름} 고개를 도리도리."],
        ["그때 욕실에서 꽥꽥 소리!", "고무 오리 뽀득이가 불러요."],
        ["거품 바다로 모험 가자!", "{이름} 거품 속으로 쏙 들어갔어요."],
        ["몽글몽글 거품을 머리에 얹고", "짠! 거품 모자 완성!"],
        ["뽀득이도 거품 모자를 썼어요.", "하하, 우리 똑같다!"],
        ["이제 머리 감을 차례예요.", "눈에 물 들어가면 어떡해?"],
        ["뽀득이가 비밀을 알려 줘요.", "눈 꼭 감고, 하늘 보기!"],
        ["{이름} 눈 꼭 감고 하늘 보기!", "아빠가 물을 살살 부어요.", "쏴아아~"],
        ["어? 눈이 하나도 안 따가워요!", "{이름} 머리 감기 성공!"],
        ["뽀송뽀송 수건 망토를 둘러요.", "망토 휘날리며 슝슝!"],
        ["깨끗해지니 기분 최고!", "목욕은 즐거워, 뽀득뽀득!"],
      ],
    },
    {
      id: "dentist",
      title: "입 크게, 어흥 아!",
      col: "#7fd1c7",
      pages: [
        ["오늘은 치과에 가는 날이에요.", "{이름} 입을 꾹 다물었어요.", "안 갈래! 무서워!"],
        ["엄마가 살짝 알려 줬어요.", "오늘은 이를 세어 보기만 한대요."],
        ["사자 선생님이 웃으며 인사해요.", "안녕! 이 친구들 구경해도 될까?"],
        ["커다란 의자에 앉았더니", "위잉, 의자가 올라가요!", "꼭 우주선 같아요."],
        ["이건 이를 보는 꼬마 거울이야.", "{이름} 손으로 만져 봤어요.", "동글동글, 하나도 안 무섭네!"],
        ["이건 바람이 나오는 도구야.", "손바닥에 먼저 슉!", "히히, 간지러워!"],
        ["아프거나 무서우면 손을 번쩍 들어.", "그럼 선생님이 바로 멈출게."],
        ["이제 사자처럼 입을 크게!", "어흥, 아!"],
        ["꼬마 거울로 쏙, 바람이 슉!", "선생님이 이를 세어요.", "하나, 둘, 셋..."],
        ["위에 열 개, 아래 열 개.", "반짝반짝 이가 모두 스무 개!"],
        ["어? 벌써 끝났어요!", "{이름} 의자에서 폴짝 내려왔어요."],
        ["치과는 이를 지켜 주는 곳!", "입 크게, 어흥 아!"],
      ],
    },
    {
      id: "dress",
      title: "내가 혼자 입을래!",
      col: "#b08fd9",
      pages: [
        ["아기 판다 보들이가 놀러 왔어요.", "놀이터 가자! 빨리빨리!"],
        ["엄마가 옷을 입혀 주려고 해요.", "{이름} 손을 번쩍 들었어요.", "내가 혼자 입을래!"],
        ["먼저 곰돌이 윗옷을 입어요.", "머리 쏙! 팔도 쏙, 쏙!"],
        ["어? 곰돌이 그림이 안 보여요.", "곰돌이가 등에 붙어 있어요!"],
        ["엄마가 웃으며 말했어요.", "괜찮아! 거꾸로 입어도 따뜻해.", "{이름} 히히 웃었어요."],
        ["다음은 양말! 발가락부터 쏙,", "뒤꿈치까지 쭈욱!"],
        ["보들이도 따라 해요. 쏙, 쏙, 쏙, 쏙!", "네 발 모두 알록달록 양말!"],
        ["이번엔 빨간 외투 단추 차례.", "단추야, 구멍 집으로 쏙 들어가!"],
        ["단추가 자꾸 미끄러져요.", "천천히, 하나씩... 쏙! 쏙!"],
        ["마지막은 신발! 영차, 신었는데", "어? 신발이 서로 등을 돌렸어요."],
        ["신발을 바꿔 신으니", "신발 둘이 마주 보고 웃어요!"],
        ["거울 앞에서 짠!", "내가 혼자 입었어요!"],
      ],
    },
    {
      id: "road",
      title: "멈춰요, 살펴요, 건너요",
      col: "#e8736c",
      pages: [
        ["{이름} 아빠랑 공원에 가요.", "공을 통통통 튀기면서!"],
        ["앗! 공이 데굴데굴 굴러가요.", "찻길 쪽으로 데굴데굴!"],
        ["{이름} 공을 따라 뛰었어요.", "아빠가 크게 외쳤어요.", "멈춰!"],
        ["{이름} 그 자리에 딱 멈췄어요.", "빵빵! 자동차가 쌩 지나가요."],
        ["아빠가 꼭 안아 주었어요.", "공이 찻길로 가면 아빠를 불러 줘."],
        ["공은 아빠가 조심조심 주워 왔어요.", "이제 길을 건너 공원에 가요."],
        ["횡단보도 앞에 신호등 친구가 있어요.", "빨간불이야. 멈춰요!"],
        ["{이름} 아빠 손을 잡고 기다려요.", "부릉부릉, 자동차가 지나가요."],
        ["반짝! 초록불이 켜졌어요.", "신호등 친구가 말해요.", "먼저 왼쪽, 오른쪽 살펴요!"],
        ["{이름} 왼쪽 보고, 오른쪽 보고.", "자동차가 모두 멈췄어요."],
        ["손을 번쩍 들고", "아빠 손 꼭 잡고 뚜벅뚜벅!"],
        ["공원에 도착! 통통통!", "멈춰요, 살펴요, 건너요!"],
      ],
    },
    {
      id: "shy",
      title: "부끄러워도 안녕",
      col: "#f29e8e",
      pages: [
        ["{이름} 엄마랑 바닷가에 왔어요.", "철썩철썩, 파도 소리!"],
        ["아이스크림 가게 아저씨가 인사해요.", "안녕! 반가워요!"],
        ["{이름} 엄마 뒤로 쏙 숨었어요.", "얼굴이 화끈화끈."],
        ["모래 위에 작은 소라게가 있어요.", "쏙! 소라게도 껍데기에 숨었어요."],
        ["{이름} 살며시 물었어요.", "너도 부끄러워?", "소라게가 눈만 빼꼼 내밀어요."],
        ["나는 쏙이야. 부끄러우면 쏙 숨어.", "{이름} 웃었어요. 나도 그래!"],
        ["엄마가 옆에 앉아 말했어요.", "부끄러웠구나. 그럴 수 있어.", "작은 안녕부터 해 볼까?"],
        ["작은 안녕은 이렇게!", "손가락만 살랑살랑."],
        ["{이름} 아저씨에게 손가락 살랑살랑.", "아저씨가 찡긋, 손을 흔들어요."],
        ["쏙이도 집게를 살짝 흔들어요.", "어? 하나도 안 무섭네!"],
        ["모래성 옆 친구에게도 해 볼까?", "{이름} 손을 크게 흔들었어요.", "안녕! 친구도 안녕!"],
        ["부끄러워도 괜찮아.", "작게 흔들어도, 안녕!"],
      ],
    },
    {
      id: "lose",
      title: "져도 괜찮아",
      col: "#f6b94c",
      pages: [
        ["{이름} 친구들과 들판에 왔어요.", "오늘은 달리기 시합 날!"],
        ["아기 캥거루 콩콩이는 깡충깡충.", "달팽이 느릿이는 느릿느릿."],
        ["준비, 시작! 다다다다!", "{이름} 힘껏 달려요."],
        ["그런데 콩콩이가 깡충, 깡충, 휙!", "콩콩이가 먼저 도착했어요."],
        ["{이름} 털썩 주저앉았어요.", "나도 이기고 싶었는데! 으앙!"],
        ["한참 뒤에 느릿이가 도착했어요.", "속상했구나. 나도 늘 꼴찌야."],
        ["그래도 나는 달리기가 좋아.", "꽃도 보고, 바람도 느끼고!"],
        ["{이름} 눈물을 쓱 닦았어요.", "맞아, 달릴 때 정말 신났어!"],
        ["{이름} 콩콩이에게 다가갔어요.", "콩콩아, 축하해! 정말 빠르다!"],
        ["콩콩이가 활짝 웃어요.", "고마워! 우리 또 같이 놀자!"],
        ["이번엔 셋이 손잡고 달리기!", "느릿이는 어깨에 쏙 올라탔어요.", "하나, 둘! 하하 호호!"],
        ["이겨도 좋고, 져도 괜찮아.", "같이 놀면 즐거워!"],
      ],
    },
    {
      id: "words",
      title: "마음 풍선 몽실이",
      col: "#e57fa8",
      pages: [
        ["{이름} 마당에서 작은 풍선을 만났어요.", "안녕! 나는 마음 풍선 몽실이야."],
        ["예쁜 말을 들으면 나는 쑥쑥 커져!", "{이름} 고개를 갸웃했어요.", "예쁜 말이 뭐지?"],
        ["어? 연이 나무에 걸렸어요.", "아기 코끼리가 코로 쭉 꺼내 줬어요."],
        ["코끼리야, 고마워!", "뿅! 몽실이가 쑥 커졌어요."],
        ["{이름} 신나서 물웅덩이를 첨벙!", "앗, 아기 양 털이 젖었어요."],
        ["{이름} 얼른 다가가 말했어요.", "미안해. 괜찮아?"],
        ["아기 양이 방긋 웃었어요.", "괜찮아!", "뿅! 몽실이가 또 커졌어요."],
        ["몽실이가 아주아주 커졌어요.", "{이름} 끈을 꼭 잡았어요.", "둥실! 몸이 떠올라요."],
        ["둥실둥실 하늘을 날아요.", "저기 우리 집이 보여요!"],
        ["엄마 아빠가 손을 흔들어요.", "몽실이가 살포시 내려 줬어요."],
        ["{이름} 엄마 아빠를 꼭 안았어요.", "사랑해요!", "작은 하트 풍선이 퐁퐁퐁!"],
        ["고마워, 미안해, 사랑해.", "예쁜 말을 하면 마음이 둥실둥실!"],
      ],
    },
    {
      id: "wait",
      title: "할머니랑 기다림 기차",
      col: "#b48ed8",
      pages: [
        ["아침이에요. 엄마 아빠가 일하러 가요.", "{이름} 오늘은 할머니랑 있어요."],
        ["가지 마! 가지 마!", "{이름} 엄마 다리를 꼭 안았어요."],
        ["엄마가 꼭 안아 줬어요.", "보고 싶을 거야. 저녁에 꼭 올게.", "쪽! 다녀올게!"],
        ["문이 닫히자 눈물이 뚝뚝.", "할머니가 등을 토닥토닥.", "엄마 아빠 보고 싶구나."],
        ["할머니가 종이에 기차를 그렸어요.", "칙칙폭폭, 기다림 기차!"],
        ["간식 칸, 놀이터 칸, 낮잠 칸, 저녁 칸.", "칸마다 스티커를 붙이자.", "다 붙이면 엄마 아빠가 와!"],
        ["간식 칸 출발! 사과가 아삭아삭.", "{이름} 첫 칸에 스티커를 콕!"],
        ["놀이터 칸! 그네가 휘익휘익.", "할머니가 밀어 줘요. 하늘까지 슝!"],
        ["집에 와서 낮잠 칸이에요.", "할머니가 자장자장, 토닥토닥.", "{이름} 스르르 꿈나라로."],
        ["잘 잤다! 이제 저녁 칸이에요.", "할머니랑 주먹밥을 조물조물.", "엄마 아빠 것도 만들어요."],
        ["마지막 칸에도 스티커를 콕!", "그때 띵동! 누구일까요?"],
        ["{이름} 엄마 아빠 품에 폭!", "기다림 기차, 다 탔어요!", "엄마 아빠는 꼭 돌아와요."],
      ],
    },
    {
      id: "haircut",
      title: "사각사각, 얼음!",
      col: "#4fa3c7",
      pages: [
        ["{이름} 앞머리가 길게 자랐어요.", "어? 앞이 잘 안 보여!"],
        ["아빠가 말했어요. 미용실에 가자!", "{이름} 두 손으로 머리를 감쌌어요.", "가위는 무서워!"],
        ["미용실 문을 열자 딸랑딸랑!", "푸들 선생님이 반갑게 웃어요."],
        ["부릉부릉 자동차 의자에 앉아요.", "망토를 휘리릭 둘렀어요."],
        ["선생님이 가위를 꺼냈어요.", "사각사각!", "{이름} 눈을 질끈 감았어요."],
        ["선생님이 웃으며 말했어요.", "머리카락은 잘라도 안 아파.", "손톱 자를 때처럼!"],
        ["대신 약속! 사각사각 소리가 나면", "얼음! 하고 가만히 있기."],
        ["사각사각... 얼음!", "{이름} 꼼짝 않고 가만히 있어요."],
        ["머리카락이 망토 위로 사르르.", "간질간질, 히히 웃음이 나요."],
        ["이번엔 위잉위잉 소리.", "꿀벌이 노래하는 소리 같아요.", "위잉위잉... 얼음!"],
        ["솔로 탈탈, 망토를 벗었어요.", "짜잔! 거울 속에 누가 있지?"],
        ["앞이 잘 보이는 멋진 내가 있어요!", "아빠가 엄지를 척 들었어요.", "사각사각, 얼음! 멋지다!"],
      ],
    },
    {
      id: "seed",
      title: "쑥쑥 자라라, 방울토마토",
      col: "#e2604e",
      pages: [
        ["할머니가 작은 씨앗을 주셨어요.", "방울토마토 씨앗이란다."],
        ["{이름} 화분에 흙을 담아요.", "손가락으로 콕, 씨앗을 쏙!"],
        ["흙을 살살 덮어 주고", "물뿌리개 졸졸이가 물을 줘요. 졸졸졸!"],
        ["해님이 잘 드는 창가에 놓아요.", "씨앗아, 잘 자라라!"],
        ["날마다 들여다봐도 아직 그대로예요.", "언제 나와? 조금 더 기다려요."],
        ["며칠 뒤, 흙이 볼록!", "작은 싹이 쏙 올라왔어요!"],
        ["흙이 마르면 물을 졸졸.", "해님 보며 잎이 쑥쑥 자라요."],
        ["줄기가 길쭉길쭉 키가 커요.", "막대를 꽂고 살살 묶어 줘요."],
        ["노란 꽃이 피었어요!", "작은 별처럼 반짝반짝."],
        ["꽃이 지고 초록 구슬이 달렸어요.", "아직 초록색이야. 조금 더 기다려요."],
        ["초록 구슬이 빨갛게 익었어요!", "방울토마토가 주렁주렁."],
        ["똑 따서 깨끗이 씻어요.", "할머니랑 같이 냠냠!", "새콤달콤, 내가 키웠어요!"],
      ],
    },
  ];
  const IMG = (b, n) => "assets/books/" + b.id + "/" + String(n).padStart(2, "0") + ".webp";
  const who = () => (KP.kid && KP.kid.nick()) || "우리 친구";
  const fill = (s) => s.replace(/\{이름\}/g, who());

  KP.game({
    id: "storybook",
    icon: "📚",
    name: "동화책",
    cat: "smart",
    bubble: false,
    setup(ctx) {
      const U = KP.u;
      KP.css("storybook", `
        .sb{flex:1;min-height:0;display:flex;flex-direction:column;position:relative;padding:4px 12px 10px}
        .sb-shelf{flex:1;min-height:0;overflow-y:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(clamp(140px,26vw,250px),1fr));gap:clamp(12px,2vw,22px);
          align-content:start;padding:8px 4px 16px}
        .sb-cv{position:relative;border-radius:18px;overflow:hidden;background:#fff;padding:0;border:4px solid #fff;
          box-shadow:0 7px 0 rgba(47,58,102,.16);animation:itemIn .4s backwards cubic-bezier(.2,1.4,.4,1);animation-delay:calc(var(--i)*70ms)}
        .sb-cv img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover}
        .sb-cv b{display:block;padding:6px 8px 8px;font-size:clamp(15px,2.1vw,21px);line-height:1.2;color:#fff;background:var(--c)}
        .sb-cv:active{transform:translateY(4px);box-shadow:0 3px 0 rgba(47,58,102,.16)}
        .sb-cv .sb-done{position:absolute;top:6px;right:6px;width:28%;max-width:52px}
        .sb-cv .sb-done .e{width:100%;height:auto;display:block}
        .sb-read{flex:1;min-height:0;display:none;flex-direction:column;justify-content:center;gap:8px}
        .sb.reading .sb-shelf{display:none}
        .sb.reading .sb-read{display:flex}
        .sb.wide .sb-read{flex-direction:row;align-items:center;justify-content:center}
        .sb-pic{flex:0 0 auto;min-height:0;min-width:0;position:relative;display:flex;align-items:center;justify-content:center;touch-action:pan-y}
        .sb-frame{position:relative;width:var(--fw,320px);height:var(--fh,240px);flex:0 0 auto;border-radius:22px;overflow:hidden;background:#fff;
          box-shadow:0 6px 0 rgba(47,58,102,.14);border:4px solid #fff}
        .sb-frame img{width:100%;height:100%;object-fit:cover;display:block;user-select:none;-webkit-user-drag:none}
        .sb-frame.in-r{animation:sb-inr .38s cubic-bezier(.2,.9,.3,1)}
        .sb-frame.in-l{animation:sb-inl .38s cubic-bezier(.2,.9,.3,1)}
        @keyframes sb-inr{from{transform:translateX(18%) rotate(2deg);opacity:0}}
        @keyframes sb-inl{from{transform:translateX(-18%) rotate(-2deg);opacity:0}}
        .sb-title{position:absolute;left:4%;right:4%;top:5%;text-align:center;font-size:clamp(24px,4.4vw,54px);line-height:1.15;color:#fff;
          -webkit-text-stroke:clamp(4px,.7vw,8px) var(--c);paint-order:stroke;text-shadow:0 5px 0 rgba(0,0,0,.18);pointer-events:none}
        .sb-text{flex:0 0 auto;background:#fff;border-radius:20px;padding:clamp(8px,1.4vw,14px) clamp(12px,2vw,22px);box-shadow:0 5px 0 rgba(47,58,102,.1);
          font-size:clamp(19px,2.7vw,30px);line-height:1.45;color:#5b6475;min-height:2.9em}
        .sb.wide .sb-text{flex:0 0 34%;font-size:clamp(16px,2.2vw,24px)}
        .sb-text span{display:block;width:fit-content;transition:color .2s}
        .sb-text span.on{color:#2f3a66;background:linear-gradient(transparent 62%,#ffe58a 62%)}
        .sb-nav{position:absolute;top:50%;width:clamp(56px,8vw,84px);height:clamp(56px,8vw,84px);margin-top:calc(clamp(56px,8vw,84px)/-2);border-radius:50%;
          background:rgba(255,255,255,.92);border:3px solid #fff;box-shadow:0 5px 0 rgba(47,58,102,.18);display:flex;align-items:center;justify-content:center;padding:0;z-index:2}
        .sb-nav .e{width:64%;height:64%}
        .sb-nav.prev{left:2px}
        .sb-nav.prev .e{transform:scaleX(-1)}
        .sb-nav.next{right:2px}
        .sb-nav[hidden]{display:none}
        .sb-nav.go{animation:rl-beat 1.2s ease-in-out infinite}
        @keyframes rl-beat{50%{transform:scale(1.1)}}
        .sb-nav:active{transform:translateY(3px)}
        .sb-top{position:absolute;left:14px;top:8px;z-index:3;display:flex;gap:8px}
        .sb-sbtn{width:clamp(48px,6.4vw,64px);height:clamp(48px,6.4vw,64px);border-radius:30%;background:linear-gradient(#fff,#f3ece2);border:2.5px solid #fff;
          box-shadow:0 4px 0 #c9b49a;padding:0;display:flex;align-items:center;justify-content:center}
        .sb-sbtn .e{width:72%;height:72%}
        .sb-dots{display:flex;gap:5px;justify-content:center;flex-wrap:wrap}
        .sb-dots i{width:9px;height:9px;border-radius:50%;background:#d9dde8}
        .sb-dots i.on{background:var(--c);transform:scale(1.3)}
        .sb-end{position:absolute;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;gap:16px;z-index:4;
          background:rgba(255,250,235,.86);border-radius:22px}
        .sb-end.show{display:flex;animation:popIn .4s}
        .sb-end .sb-big{font-size:clamp(54px,10vw,110px);color:#fff;-webkit-text-stroke:10px var(--c);paint-order:stroke;text-shadow:0 6px 0 rgba(0,0,0,.15)}
        .sb-end .row{display:flex;gap:18px}
        .sb-end .sb-sbtn{width:clamp(76px,11vw,110px);height:clamp(76px,11vw,110px)}
      `);
      const root = U.el("div", "sb");
      const shelf = U.el("div", "sb-shelf");
      const read = U.el("div", "sb-read");
      const pic = U.el("div", "sb-pic");
      const frame = U.el("div", "sb-frame", '<img alt="" draggable="false"><div class="sb-title"></div>');
      const prev = U.el("button", "sb-nav prev", KP.ui("next", "▶️"));
      const next = U.el("button", "sb-nav next", KP.ui("next", "▶️"));
      pic.append(frame, prev, next);
      const side = U.el("div", "sb-side");
      side.style.cssText = "display:flex;flex-direction:column;gap:6px;min-height:0";
      const text = U.el("div", "sb-text");
      const dots = U.el("div", "sb-dots");
      side.append(text, dots);
      read.append(pic, side);
      const top = U.el("div", "sb-top");
      const toShelf = U.el("button", "sb-sbtn", KP.E("📚"));
      top.append(toShelf);
      const end = U.el("div", "sb-end", '<div class="sb-big">끝!</div><div class="row"></div>');
      const again = U.el("button", "sb-sbtn", KP.ui("redo", "🔁"));
      const back = U.el("button", "sb-sbtn", KP.E("📚"));
      U.$(".row", end).append(again, back);
      pic.appendChild(end);
      root.append(shelf, read, top);
      ctx.body.append(root);
      Object.assign(ctx, { sbRoot: root, sbShelf: shelf, sbFrame: frame, sbImg: U.$("img", frame), sbTitle: U.$(".sb-title", frame),
        sbPrev: prev, sbNext: next, sbText: text, sbDots: dots, sbTop: top, sbEnd: end });

      ctx.sbSize = () => {
        const W = root.clientWidth, H = root.clientHeight;
        root.classList.toggle("wide", W > H * 1.75);
        // 그림 틀은 4:3 을 지키며 남은 칸에 꽉 (CSS 만으로는 폰 세로에서 세로로 길어져 그림이 잘렸음)
        // 남는 칸 = 읽기 칸 − 글 칸 (폰 세로에서 그림과 글이 위아래로 멀리 떨어지지 않게 가운데로 모음)
        const wide = root.classList.contains("wide");
        const pw = wide ? read.clientWidth * 0.66 - 8 : read.clientWidth;
        const ph = wide ? read.clientHeight : read.clientHeight - side.offsetHeight - 8;
        if (pw <= 0 || ph <= 0) return;
        const fw = Math.min(pw, (ph * 4) / 3);
        root.style.setProperty("--fw", Math.floor(fw) + "px");
        root.style.setProperty("--fh", Math.floor((fw * 3) / 4) + "px");
      };
      addEventListener("resize", () => ctx._active && ctx.sbSize());

      ctx.tap(prev, () => this.go(ctx, ctx.sbPage - 1));
      ctx.tap(next, () => this.go(ctx, ctx.sbPage + 1));
      ctx.tap(toShelf, () => this.shelf(ctx));
      ctx.tap(back, () => this.shelf(ctx));
      ctx.tap(again, () => this.open(ctx, ctx.sbBook));
      // 그림: 옆으로 밀면 넘기기, 콕 누르면 다시 읽기
      let sx = null, sy = 0, pid = null; // 첫 손가락만 (두 손가락이 섞이면 엉뚱하게 넘어감)
      frame.addEventListener("pointerdown", (e) => {
        if (sx !== null) return;
        pid = e.pointerId;
        sx = e.clientX;
        sy = e.clientY;
        KP.audio.unlock();
      });
      frame.addEventListener("pointerup", (e) => {
        if (sx === null || e.pointerId !== pid || !ctx._active || !ctx.sbBook) return;
        const dx = e.clientX - sx, dy = e.clientY - sy;
        sx = null;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) this.go(ctx, ctx.sbPage + (dx < 0 ? 1 : -1));
        else if (Math.abs(dx) < 12 && Math.abs(dy) < 12) {
          U.replay(ctx.sbFrame, "pop");
          this.readPage(ctx);
        }
      });
      frame.addEventListener("pointercancel", (e) => e.pointerId === pid && (sx = null));
    },

    start(ctx) {
      requestAnimationFrame(() => ctx._active && ctx.sbSize());
      this.shelf(ctx, true);
    },

    stop(ctx) {
      ctx.sbTok = (ctx.sbTok || 0) + 1;
    },

    shelf(ctx, first) {
      const U = KP.u;
      ctx.sbTok = (ctx.sbTok || 0) + 1;
      ctx.sbBook = null;
      ctx.sbRoot.classList.remove("reading");
      ctx.sbTop.style.display = "none";
      ctx.sbEnd.classList.remove("show");
      const done = KP.store.get("storybook:done", {});
      ctx.sbShelf.innerHTML = "";
      BOOKS.forEach((b, i) => {
        const c = U.el("button", "sb-cv", '<img alt="" src="' + IMG(b, 0) + '"><b>' + b.title + "</b>" + (done[b.id] ? '<span class="sb-done">' + KP.E("⭐") + "</span>" : ""));
        c.style.setProperty("--i", i);
        c.style.setProperty("--c", b.col);
        ctx.tap(c, () => {
          KP.audio.sfx("open");
          this.open(ctx, b);
        });
        ctx.sbShelf.appendChild(c);
      });
      if (!first) KP.audio.sfx("back");
      KP.voice.say("어떤 책을 읽을까?");
      ctx.hint(() => ctx.sbShelf.firstChild, "어떤 책을 읽을까?");
    },

    open(ctx, b) {
      ctx.sbBook = b;
      ctx.sbRoot.classList.add("reading");
      // 글 칸은 이 책에서 가장 긴 장(줄 수)에 맞춰 미리 확보 — 3줄 장에서 셋째 줄이 잘리지 않게, 장마다 그림 크기가 출렁이지 않게
      ctx.sbText.style.minHeight = (Math.max(2, ...b.pages.map((p) => p.length)) * 1.45).toFixed(2) + "em";
      requestAnimationFrame(() => ctx._active && ctx.sbSize());
      ctx.sbRoot.style.setProperty("--c", b.col);
      ctx.sbTop.style.display = "";
      ctx.sbEnd.classList.remove("show");
      ctx.hint(null);
      ctx.sbDots.innerHTML = "<i></i>".repeat(b.pages.length + 1);
      this.show(ctx, 0, 1);
    },

    go(ctx, n) {
      const b = ctx.sbBook;
      if (!b || !ctx._active) return;
      if (n < 0) return;
      if (n > b.pages.length) return this.end(ctx);
      KP.audio.sfx("slide");
      this.show(ctx, n, n > ctx.sbPage ? 1 : -1);
    },

    show(ctx, n, dir) {
      const U = KP.u,
        b = ctx.sbBook;
      ctx.sbPage = n;
      ctx.sbEnd.classList.remove("show");
      ctx.sbImg.src = IMG(b, n);
      if (n < b.pages.length) new Image().src = IMG(b, n + 1); // 다음 장 미리
      U.replay(ctx.sbFrame, dir > 0 ? "in-r" : "in-l");
      ctx.sbTitle.textContent = n === 0 ? b.title : "";
      requestAnimationFrame(() => ctx._active && ctx.sbBook === b && ctx.sbSize()); // 긴 문장이 폰에서 여러 줄로 접혀도 글이 잘리지 않게
      const lines = n === 0 ? [b.title] : b.pages[n - 1];
      ctx.sbText.innerHTML = "";
      ctx.sbLines = lines.map((s) => {
        const sp = U.el("span", "", fill(s) + " ");
        ctx.sbText.appendChild(sp);
        return sp;
      });
      [...ctx.sbDots.children].forEach((d, i) => d.classList.toggle("on", i === n));
      ctx.sbPrev.hidden = n === 0;
      ctx.sbNext.classList.remove("go");
      this.readPage(ctx);
    },

    /* 한 장 읽기: 문장마다 표시하며 차례로. 다른 장으로 가거나 나가면 멈춤(sbTok) */
    async readPage(ctx) {
      const b = ctx.sbBook;
      if (!b) return;
      const tok = (ctx.sbTok = (ctx.sbTok || 0) + 1);
      const n = ctx.sbPage;
      const lines = n === 0 ? [b.title] : b.pages[n - 1];
      ctx.sbNext.classList.remove("go");
      await ctx.wait(n === 0 ? 300 : 450);
      for (let i = 0; i < lines.length; i++) {
        if (tok !== ctx.sbTok || !ctx._active) return;
        ctx.sbLines.forEach((s, k) => s.classList.toggle("on", k === i));
        await Promise.all([KP.voice.say(fill(lines[i])), ctx.wait(700)]);
        if (tok !== ctx.sbTok || !ctx._active) return;
        await ctx.wait(350);
      }
      if (tok !== ctx.sbTok || !ctx._active) return;
      ctx.sbLines.forEach((s) => s.classList.remove("on"));
      ctx.sbNext.classList.add("go");
      // 가만있으면 다음 장으로 (그림 볼 시간 4초)
      await ctx.wait(4000);
      if (tok !== ctx.sbTok || !ctx._active || Date.now() - ctx._idleAt < 3500) return;
      this.go(ctx, n + 1);
    },

    async end(ctx) {
      const b = ctx.sbBook;
      const tok = (ctx.sbTok = (ctx.sbTok || 0) + 1);
      const done = KP.store.get("storybook:done", {});
      done[b.id] = (done[b.id] || 0) + 1;
      KP.store.set("storybook:done", done);
      // 시간이 끝나 '마지막 판'을 기다리는 중이면 책 한 권 끝 = 바로 마무리 (다시 읽기로 미루지 못하게)
      if (KP.lastRoundWaiting && KP.lastRoundWaiting()) {
        ctx.sbEnd.classList.add("show");
        KP.voice.say("끝! 재미있었지?");
        return KP.lastRoundNow();
      }
      ctx.sbEnd.classList.add("show");
      ctx.sbNext.classList.remove("go");
      KP.audio.sfx("levelup");
      const r = ctx.sbFrame.getBoundingClientRect();
      KP.confetti(80, r.left + r.width / 2, r.top + r.height * 0.4);
      await Promise.all([KP.voice.say("끝! 재미있었지?"), ctx.wait(1500)]);
      if (tok !== ctx.sbTok || !ctx._active) return;
      if (KP.lastRoundWaiting && KP.lastRoundWaiting()) return KP.lastRoundNow();
      KP.voice.say("또 읽어 볼까?", { queue: true });
    },
  });
})();
