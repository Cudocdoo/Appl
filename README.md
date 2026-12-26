# beat-shorts

박자에 맞춰 움직이는 세로 쇼츠(1080x1920, 30fps, 소리 포함)를 코드로 만드는 프로젝트입니다.
영상마다 악보(`scenes.json`)를 하나씩 두고, 그림과 소리를 만드는 코드는 모든 영상이 함께 씁니다.

## 영상 목록

| 이름 | 주제 | 물체 | 길이 |
|---|---|---|---|
| `coffee` | 커피 한 잔의 휴식 | 커피콩 | 16박자, 8.5초 |
| `coffee-ad` | 원두 70알 | 커피콩 70알 | 36박자, 19.2초 |
| `five-beats` | 다섯 박자면, 끝 | 투명 페트병 71개 | 36박자, 19.2초 |
| `monday` | 월요일도, 튀어 오른다 | 알람시계 | 32박자, 17.1초 |
| `stonecutter` | 백한 번째 망치질 (제이컵 리스의 명언) | 바위와 망치 | 36박자, 19.2초 |
| `sandwich` | 빵은 몇 장? (샌드위치 종류) | 식빵과 재료 | 40박자, 21.3초 |
| `one-call` | 전화 한 통 (모두의 AI 소개, 개인 제작) | 책상 전화기 | 36박자, 19.2초 |
| `slimit-patch` | 이번엔 나에게 (패칫 슬림잇 광고) | 인형, 다짐 쪽지, 패치 | 36박자, 19.2초 |
| `slimit-story` | 백 번 넘게, 한 장 (패칫 슬림잇 개발 이야기) | 개발자 인형, 시험용 패치 | 44박자, 23.5초 |
| `slimit-hook` | 테스트만 100번 넘게 한 이유 (패칫 슬림잇, 후킹형) | 개발자와 손님 인형, 패치 | 28박자, 14.9초 |
| `sloth-call` | 전화가 오면 생기는 일 (느린 DJ 나무늘보 1편) | 그림을 오려 만든 나무늘보, 턴테이블, 휴대폰 | 28박자, 14.9초 |
| `early-sleep` | 오늘은 진짜 일찍 잔다 (느린 DJ 나무늘보 2편) | 침대, 휴대폰, 시계, 하루의 시간 조각, 아파트 | 96박자, 51.2초 |
| `still-awake` | 새벽 1시 58분, 왜 아직 안 잘까? (나무늘보 2편, 후킹형) | 시계, 침대, 휴대폰, 하루의 시간 조각, 아파트 | 80박자, 42.7초 |
| `noise-cancel` | 노이즈 캔슬링, 소리를 막는 걸까? (과학 채널용) | 헤드폰, 구슬 물결 두 줄 | 72박자, 38.4초 |
| `popcorn` | 영화관 팝콘은 왜 비쌀까? (경제경영 채널 1편) | 팝콘 통, 영화표, 시소, 동전 | 72박자, 38.4초 |
| `gym` | 헬스장, 등록하고 안 갔죠? (경제경영 채널용으로 만들었다가 접음) | 동전 탑 두 개, 러닝머신, 운동화 | 76박자, 40.5초 |
| `late-fee` | 벌금을 매겼더니, 더 늦게 왔습니다 (경제경영 채널 2편) | 아이 가방, 퇴근 가방, 벌금표, 운동화, 시계, 동전 | 88박자, 46.9초 |
| `no-signs` | 우유 하나 사러 갔다가, 8만 원 썼어요 (경제경영 채널 3편) | 쇼핑카트, 빈 안내판, 선반, 물건들, 우유, 걸어온 길, 영수증 | 84박자, 44.8초 |
| `chocolate` | 똑같은 초콜릿인데, 한국말로 하면 세 배 비싸대요 (경제경영 채널 4편) | 초콜릿 바, 동전 탑, 자판, 물통, 도마와 칼, 읽는 기계 | 84박자, 44.8초 |
| `lotto` | 로또, 이 번호는 하지 마세요 (경제경영 채널 5편) | 추첨 공, 지폐 탑, 용지 더미, 시상대 | 84박자, 44.8초 |
| `lotto-long` | 로또 번호 여섯 개, 골라보세요 (첫 롱폼, 가로, 내레이션, 보류) | 물음표 공, 용지, 돈 탑, 순위 단 | 341박자, 3분 2초 |

## 준비

Node.js, Python 3, ffmpeg가 먼저 설치되어 있어야 합니다.

```bash
npm install
npx playwright install chromium   # 촬영용 브라우저 (컴퓨터마다 처음 한 번)
python3 -m venv .venv            # 이 프로젝트 전용 Python 공간
.venv/bin/pip install -r requirements.txt   # Windows: .venv\Scripts\pip
```

## 명령어

`coffee` 자리에 영상 이름을 적습니다.

```bash
npm run stills -- coffee         # 주요 장면만 미리 보기 → out/coffee/stills/
npm run stills -- coffee 0 72    # 원하는 프레임 번호만
npm run render -- coffee         # 전체 만들기 → out/coffee/coffee.mp4
npm run render -- coffee --sound # 찍어둔 그림은 그대로, 소리만 새로 만들어 합치기
npm run thumb -- popcorn         # 썸네일 → out/popcorn/thumb-a.png … (장면과 문구는 videos/이름/thumb.json)
```

소리만 다시 만들어 들어보기:

```bash
npm run timeline -- coffee
.venv/bin/python audio/make_audio.py coffee   # → out/coffee/audio.wav
```

## 새 영상 만들기

Claude에게 주제나 목적만 말해도 됩니다. 예: "분리수거 잘하자는 영상", "우리 동네 빵집 오픈 광고", "엄마 생신 축하".
그러면 이야기 시안 세 개 → 기획서(`plan.md`) → 스틸 → MP4 순서로 하나씩 확인받으며 만듭니다. 이야기를 짜고 끝까지 보게 만드는 방법(쇼츠 법칙과 점검표)은 `docs/story-guide.md`에, 비트에 맞추는 방법은 `docs/beat-guide.md`에 있습니다.

직접 만들 때는:

1. `videos/coffee` 폴더를 복사해 새 이름을 붙입니다. 이름은 영어 소문자, 숫자, `-`만 씁니다.
2. 새 폴더의 `scenes.json`에서 문구, 박자, 물체를 고칩니다.
3. 새 물체가 필요하면 `web/object.js`에 함수를 만들고 `SHAPES`에 이름을 추가합니다.
4. `npm run stills`로 확인한 뒤 `npm run render`를 실행합니다.

물체 하나가 튀는 것보다 복잡한 연출은 영상 폴더에 `scene.js`(그림)와 `score.js`(안무 시간표)를 만들어 자유롭게 짭니다. `videos/coffee-ad`를 참고하세요.

## scenes.json 읽는 법

숫자는 대부분 **박자**이고 0부터 셉니다. 112.5BPM에서 1박자는 16프레임이라, 1/16박자 단위까지 쓸 수 있습니다.

| 항목 | 뜻 |
|---|---|
| `beats` | 영상 전체 길이 |
| `object.type` | 물체 종류: `bean`(커피콩), `ball`(공) |
| `object.color` | 물체 색깔 |
| `motion.landings` | 바닥에 닿는 박자 |
| `motion.jumps` | 바닥에서 쉬다가 뛰는 박자(`beat`)와 도는 바퀴 수(`spin`, 정수) |
| `motion.topHeight` | 가장 높이 뜨는 높이 (공 지름의 몇 배인지) |
| `scene` | `custom`이면 영상 폴더의 `scene.js`로 연출합니다 |
| `font` | `pretendard`를 적으면 광고용 글자 모양을 씁니다 |
| `stills` | 미리 볼 주요 장면의 박자 |
| `story` | `score.js`가 읽는 이 영상만의 안무 |
| `drive` | 소리를 얼마나 꽉 차게 누를지 (기본 2, 클수록 크게 들림) |
| `captions` | 자막 줄 목록. 줄마다 아래 세 가지를 적습니다 |
| `in` | 연하게 나타나기 시작하는 박자와 끝나는 박자 |
| `words` | 단어(`text`)와 진해지는 박자(`beat`) |
| `out` | 사라지기 시작하는 박자와 끝나는 박자 |
| `music` | `snap`(스냅), `wood`(나무), `bass`(베이스). `every`박자짜리 무늬를 되풀이합니다 |
| `music.volume` | 물체 소리에 견준 음악 크기 |
| `music.silence` | 음악이 완전히 멈추는 구간 |

## 폴더 구조

```
videos/이름/scenes.json   영상마다 하나씩 있는 악보 (필요하면 scene.js, score.js 추가)
scripts/                  박자 계산, 스틸 촬영, 전체 렌더링
web/                      3D 무대, 물체, 움직임, 자막
audio/                    소리 합성 (studio.py는 악기마다 자리와 울림을 따로 주는 믹싱)
out/이름/                 결과물 (Git에 올리지 않음)
```
