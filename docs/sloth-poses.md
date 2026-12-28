# 까딱늘보 동작 모음

이야기 속 역할(요리사, 손님, 직원)을 맡는 까딱늘보의 그림 모음이다. 사용자가 제미나이로 만들어 준다. 진행자(산호색 헤드폰)는 `videos/sloth/nod.js`를 그대로 쓴다.

- 기준 그림: `videos/sloth/img/reference.png`(헤드폰 없는 모습). 제미나이에 이 그림과 아래 프롬프트를 함께 넣는다.
- 받은 그림은 `videos/sloth/pose/이름.png`에 둔다. 받으면 아래 표의 "있음" 칸에 표시한다.
- 왼쪽과 오른쪽은 코드로 뒤집으므로 한 방향만 만든다. 모자와 물건은 코드에서 입체로 붙인다.
- 확인할 것: 무표정(짧은 일자 입), 졸린 눈, 발톱 셋, 잘린 곳 없음, 기준 그림과 같은 몸 크기와 털색.

## 공통 프롬프트

```
Use the attached image as the exact character reference. Same plush sloth: same face, half-closed sleepy eyes, small straight neutral mouth (not smiling), same fur colors and texture, same body proportions and size in the frame, three claws on each hand and foot.
COLORS (must match the attached image): soft sage green ONLY on the hood of the head, the shoulders and the upper back. The forearms, hands, belly, lower back, legs and feet are all warm cream beige. Never make the arms or legs green.
MOUTH: one short straight horizontal line only. No vertical line under the nose, no downturned corners. Exactly three claws per hand, no extra thumb.
Change only the pose. Full body, nothing cropped, centered, with wide empty margins on all sides.
Pure white background (#FFFFFF), no floor, no cast shadow, no text.
Soft even studio lighting, same as the reference. Eye-level camera, no perspective distortion.
No headphones, no hat, no clothes, no props, no furniture, empty hands. Only one character.
Keep clear white gaps between the arms and the body where possible. Square 1:1, highest resolution.
POSE:
```

## 동작

받은 그림은 `videos/sloth/pose/`에 원본(흰 배경)으로 둔다. 팔을 몸에서 떼어 크게 움직여야 하면 그 영상에서 따로 오린다(본보기: `videos/hands/cut.py`).

| 번호 | 이름 | 쓰임 | POSE 뒤에 붙일 말 | 있음 |
| --- | --- | --- | --- | --- |
| 1 | work | 요리, 포장, 계산 | Facing the viewer, both arms reaching forward at belly height, elbows bent outward, palms down, as if working on a table that is not there. | 있음 |
| 2 | hold | 상자, 쟁반 들기 | Facing the viewer, both arms held forward at belly height, palms facing each other with a wide empty gap between them, as if carrying an invisible box. | 있음 |
| 3 | give | 돈이나 물건 건네기 | Three-quarter view facing right, one arm stretched forward at chest height with the palm up, as if handing something over. The other arm hangs relaxed. | 있음 |
| 4 | point | 가리키기, 고르기 | Facing the viewer, one arm raised out to the side at shoulder height, pointing at something. The other arm hangs relaxed. | 있음 |
| 5 | walk-a | 걷기 첫 장 | Full side view facing right, walking, left leg forward and right leg back, arms slightly swinging. | 있음 |
| 6 | walk-b | 걷기 둘째 장 | Full side view facing right, walking, right leg forward and left leg back, arms slightly swinging the opposite way. | 있음 |
| 7 | side | 줄 서기, 구경 | Full side view facing right, standing still, arms relaxed at the sides. | 있음 |
| 8 | back | 진열대, 화면 보기 | Seen directly from behind, standing still, arms relaxed at the sides. | 있음 |
| 9 | reach | 선반에서 꺼내기 | Seen from behind at a slight angle, one arm stretched up high to reach a shelf that is not there. | 있음 |
| 10 | look | 가격표, 영수증 보기 | Facing the viewer, one hand held up in front of the chest as if holding a small card, head tilted down and eyes looking at that hand. | 있음 |
| 11 | sit | 의자에 앉기 | Three-quarter view facing right, sitting upright as if on an invisible chair, both hands resting on the knees. | 있음 |
| 12 | desk | 사무실, 컴퓨터 | Full side view facing right, sitting as if on an invisible chair, both arms stretched forward at desk height as if typing. | 있음 |
| 13 | drive | 운전, 배달 | Full side view facing right, sitting, both hands held forward at chest height as if gripping an invisible steering wheel. | 있음 |
| 14 | think | 고민 | Facing the viewer, one hand on the chin, the other arm folded across the belly, eyes looking up to one side. | 있음 |
| 15 | fold | 안 속는다, 버티기 | Facing the viewer, both arms folded across the chest, standing firm. | 있음 |
| 16 | shrug | 모르겠다, 반전 | Facing the viewer, both arms slightly out to the sides with palms up, shoulders raised, a deadpan shrug. | 있음 |
| 17 | flop | 지침, 돈이 없음 | Full side view, lying face down flat on the belly, arms and legs stretched out limp, face turned toward the viewer. | 있음 |
| 18 | thumb | 좋아요, 결정 | Facing the viewer, one arm raised in front of the chest giving a thumbs up with a claw, completely expressionless. (엄지도 발톱 셋 중 하나로) | 있음 |
| 19 | phone | 가격 비교, 주문, 알림 | Facing the viewer, both hands held together in front of the chest as if holding a phone, head tilted slightly down, eyes looking at the hands. | 있음 |
| 20 | push | 쇼핑 카트, 무거운 것 밀기 | Three-quarter view facing right, leaning slightly forward, both arms stretched forward at belly height as if pushing a shopping cart that is not there. | 있음 |
| 21 | carry | 장바구니, 짐 | Facing the viewer, both arms hanging straight down and slightly away from the body, claws curled as if holding a shopping bag in each hand. | 있음 |
| 22 | eat | 음식, 카페 | Facing the viewer, both hands raised close to the mouth as if holding a sandwich, mouth still closed. | 있음 |
| 23 | hand-up | 질문, 투표, 경매 | Facing the viewer, one arm raised straight up above the head. The other arm hangs relaxed. | 있음 |
| 24 | crouch | 주머니 뒤지기, 줍기 | Three-quarter view facing right, crouching low, one hand reaching down to the ground as if picking up a coin. | 있음 |
| 25 | sleep | 기다림, 밤샘 줄 | Three-quarter view facing right, sitting on the ground with legs stretched forward, eyes fully closed, head tilted to one side, arms resting on the lap. | 있음 |

목록에 없지만 함께 받은 동작: `stand`(정면으로 가만히 서기), `wide`(두 팔을 옆으로 활짝, 막아서기나 "이만큼"), `work-turn`과 `hold-turn`(`work`, `hold`를 살짝 왼쪽으로 돌린 모습). 표의 동작은 모두 있다. 걷기는 `walk-a`와 `side`를 반 박마다 갈아 끼운다. `walk-b`도 `walk-a`와 같은 발을 들고 있어 둘을 번갈아 쓰지 않는다(몸이 앞쪽을 더 보는 걸음으로 따로 쓴다). `flop`은 왼쪽을 보고 엎드렸다. `thumb`는 엄지까지 발톱이 넷이지만 작게 보여 그대로 쓴다. `think`는 입꼬리가 조금 내려가 있고 눈이 크다.

## 쓰는 법

- `videos/sloth/cut.py`가 `pose/`의 그림을 투명 배경으로 오려 `cut/이름.webp`로 만든다. 새 그림을 받으면 한 번 돌린다.
- `videos/sloth/actor.js`의 `createCast()`로 배우를 부른다. 정한 박자에 동작을 갈아 끼우고, `bends`로 손과 팔을, `head`로 머리를 조금씩 움직인다. 손에 든 물건은 `actor.body`나 `actor.group`에 넣고 `at(px, py)`로 그림 속 손의 자리를 찾는다. 여러 명도 부를 수 있다.
- 동작은 프레임과 프레임 사이에서 바꾼다(`Math.round(frame)`으로 고른다). 한 프레임 안에서 바꾸면 두 장이 겹쳐 찍힌다.
- 본보기: `videos/poses-sample`(걷기, 줄 서기, 선반, 가격표, 고민, 컴퓨터, 운전, 상자 들기, 어깨 으쓱, 팔짱을 한 이야기로 이었다).

## 한 번에 넣는 프롬프트

새 동작이 필요하면 `pose/stand.png`와 `pose/back.png` 두 장을 새 대화에 넣고, 아래 글에서 POSES 목록만 바꿔 쓴다. 털색을 적은 줄을 빼면 팔다리가 초록으로 나온다.

기준 그림과 함께 한 번만 넣고, 그다음부터는 `next`(다음), `again`(다시), 번호로 이어 간다.

```
You are making a pose library of ONE character. Below is a numbered list of poses. Make them one at a time.

HOW TO WORK
- Generate exactly ONE image per reply, containing ONE character in ONE pose. Never make a grid, collage, sheet or several figures in one image.
- Start now with pose 3. After each image, write only its number and name, then stop and wait.
- When I write "next", generate the next pose on the list. When I write "again", redo the same pose. When I write a number, make that pose.
- For every image, go back to the attached image as the reference, not to the images you made before.

RULES FOR EVERY IMAGE
Use the attached image as the exact character reference. Same plush sloth: same face, half-closed sleepy eyes, small straight neutral mouth (not smiling), same fur colors and texture, same body proportions and size in the frame, three claws on each hand and foot.
COLORS (must match the attached image): soft sage green ONLY on the hood of the head, the shoulders and the upper back. The forearms, hands, belly, lower back, legs and feet are all warm cream beige. Never make the arms or legs green.
MOUTH: one short straight horizontal line only. No vertical line under the nose, no downturned corners. Exactly three claws per hand, no extra thumb.
Change only the pose. Full body, nothing cropped, centered, with wide empty margins on all sides.
Pure white background (#FFFFFF), no floor, no cast shadow, no text.
Soft even studio lighting, same as the reference. Eye-level camera, no perspective distortion.
No headphones, no hat, no clothes, no props, no furniture, empty hands. Only one character.
Keep clear white gaps between the arms and the body where possible. Square 1:1, highest resolution.

POSES
2. hold: Facing the viewer, both arms held forward at belly height, palms facing each other with a wide empty gap between them, as if carrying an invisible box.
3. give: Three-quarter view facing right, one arm stretched forward at chest height with the palm up, as if handing something over. The other arm hangs relaxed.
4. point: Facing the viewer, one arm raised out to the side at shoulder height, pointing at something. The other arm hangs relaxed.
5. walk-a: Full side view facing right, walking, left leg forward and right leg back, arms slightly swinging.
6. walk-b: Full side view facing right, walking, right leg forward and left leg back, arms slightly swinging the opposite way.
7. side: Full side view facing right, standing still, arms relaxed at the sides.
8. back: Seen directly from behind, standing still, arms relaxed at the sides.
9. reach: Seen from behind at a slight angle, one arm stretched up high to reach a shelf that is not there.
10. look: Facing the viewer, one hand held up in front of the chest as if holding a small card, head tilted down and eyes looking at that hand.
11. sit: Three-quarter view facing right, sitting upright as if on an invisible chair, both hands resting on the knees.
12. desk: Full side view facing right, sitting as if on an invisible chair, both arms stretched forward at desk height as if typing.
13. drive: Full side view facing right, sitting, both hands held forward at chest height as if gripping an invisible steering wheel.
14. think: Facing the viewer, one hand on the chin, the other arm folded across the belly, eyes looking up to one side.
15. fold: Facing the viewer, both arms folded across the chest, standing firm.
16. shrug: Facing the viewer, both arms slightly out to the sides with palms up, shoulders raised, a deadpan shrug.
17. flop: Full side view, lying face down flat on the belly, arms and legs stretched out limp, face turned toward the viewer.
18. thumb: Facing the viewer, one arm raised in front of the chest giving a thumbs up with a claw, completely expressionless.
```
