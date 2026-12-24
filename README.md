# beat-shorts

박자에 맞춰 움직이는 미니멀 세로 쇼츠(1080x1920, 30fps)를 코드로 만드는 프로젝트입니다.

> 진행 상황: 16박자로 확장하고 스틸을 확인하는 중. 소리가 있는 8.5초 MP4가 나옵니다. 커피콩이 튀며 자막이 박자에 맞춰 진해집니다. 배경 음악은 다음 단계입니다.

## 준비

Node.js, Python 3, ffmpeg가 먼저 설치되어 있어야 합니다.

```bash
npm install
npx playwright install chromium   # 촬영용 브라우저 (컴퓨터마다 처음 한 번)
python3 -m venv .venv            # 이 프로젝트 전용 Python 공간
.venv/bin/pip install -r requirements.txt   # Windows: .venv\Scripts\pip
```

## 주요 장면 미리 보기

```bash
npm run stills           # 첫 장면, 자막이 진해지는 순간, 점프 직전
npm run stills -- 0 72   # 원하는 프레임 번호만
```

결과는 `out/stills/`에 저장됩니다.

## 영상 만들기

```bash
npm run render
```

소리, 그림 256장, MP4를 차례로 만들어 `out/beat-shorts.mp4`에 저장합니다.

## 박자 고치기

`scenes.json`의 숫자는 **박자**입니다. 112.5BPM에서 1박자는 16프레임입니다.

| 항목 | 뜻 |
|---|---|
| `beats` | 영상 전체 길이 |
| `motion.landings` | 공이 바닥에 닿는 박자 |
| `motion.jumps` | 바닥에서 쉬다가 뛰는 박자(`beat`)와 도는 바퀴 수(`spin`, 정수) |
| `motion.topHeight` | 가장 높이 뜨는 높이 (공 지름의 몇 배인지) |
| `object.type` | 물체 종류: `bean`(커피콩), `ball`(공) |
| `object.color` | 물체 색깔 |
| `captions` | 자막 줄 목록. 줄마다 아래 세 가지를 적습니다 |
| `in` | 연하게 나타나기 시작하는 박자와 끝나는 박자 |
| `words` | 단어(`text`)와 진해지는 박자(`beat`) |
| `out` | 사라지기 시작하는 박자와 끝나는 박자 |
