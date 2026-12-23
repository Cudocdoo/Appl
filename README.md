# beat-shorts

박자에 맞춰 움직이는 미니멀 세로 쇼츠(1080x1920, 30fps)를 코드로 만드는 프로젝트입니다.

> 진행 상황: 2단계(공 튀기기) 중 **스틸 촬영**까지 됩니다. 소리와 MP4 만들기는 아직 없습니다.

## 준비

```bash
npm install
npx playwright install chromium   # 촬영용 브라우저 (컴퓨터마다 처음 한 번)
```

## 주요 장면 미리 보기

```bash
npm run stills           # 떨어지는 중, 닿는 순간, 튀어 오른 순간
npm run stills -- 0 72   # 원하는 프레임 번호만
```

결과는 `out/stills/`에 저장됩니다.

## 박자 고치기

`scenes.json`의 숫자는 **박자**입니다. 112.5BPM에서 1박자는 16프레임입니다.

| 항목 | 뜻 |
|---|---|
| `beats` | 영상 전체 길이 |
| `motion.landings` | 공이 바닥에 닿는 박자 |
| `motion.jump` | 크게 튀어 올라 다음 바퀴로 이어지는 박자 |
| `motion.topHeight` | 가장 높이 뜨는 높이 (공 지름의 몇 배인지) |
| `object.color` | 공 색깔 |
