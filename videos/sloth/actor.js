// 이야기 속 역할을 맡는 까딱늘보. 동작 그림(cut/이름.webp)을 박자에 맞춰 갈아 끼우는 종이 인형이다.
// 진행자(산호색 헤드폰)는 nod.js를 쓴다. 동작의 이름과 쓰임은 docs/sloth-poses.md에 있다.
//   const cast = await createCast({ scene, camera, names: ['stand', 'hold'] }); const hero = cast.actor();
//   hero.place({ pose: 'hold', x: 0 });  손에 든 물건은 hero.group에 넣고 hero.at(px, py)로 그림 속 자리를 찾는다
import * as THREE from 'three';

export const PX = 0.0019;                              // 그림 1픽셀의 크기. 키는 약 1.44
const SIZE = 1024, MID = 512, FOOT = 900;
const LOW = { side: 911, 'walk-a': 906, desk: 911, drive: 922, sit: 935, 'hold-turn': 904, 'work-turn': 904, look: 904, reach: 904, shrug: 904, wide: 904, think: 903, flop: 734, thumb: 904, give: 902, 'walk-b': 903, push: 906, eat: 902, crouch: 905, sleep: 907 };   // 발끝(가장 낮은 곳)이 900이 아닌 동작. 바닥에 딱 닿게 올리거나 내린다
const FLAT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
const ease = (t) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };

export async function createCast({ scene, camera, names }) {
  const maps = Object.fromEntries(await Promise.all(names.map(async (name) => {
    const map = await new THREE.TextureLoader().loadAsync(`/videos/sloth/cut/${name}.webp`);
    map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; return [name, map];
  })));
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const pen = c.getContext('2d'); pen.scale(1, 0.25);
  const glow = pen.createRadialGradient(128, 128, 0, 128, 128, 128); [[0, 0.34], [0.45, 0.16], [1, 0]].forEach(([t, a]) => glow.addColorStop(t, `rgba(60,50,40,${a})`)); pen.fillStyle = glow; pen.fillRect(0, 0, 256, 256);
  const shade = new THREE.CanvasTexture(c), at = (px, py) => [(px - MID) * PX, (FOOT - py) * PX];

  function actor(order = 5) {
    const g = new THREE.PlaneGeometry(SIZE * PX, SIZE * PX, 48, 48).translate(0, (FOOT - SIZE / 2) * PX, 0), p = g.attributes.position;
    const rest = Array.from({ length: p.count }, (_, i) => [MID + p.getX(i) / PX, FOOT - p.getY(i) / PX]);
    const card = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: maps[names[0]], transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(560 * PX, 440 * PX), new THREE.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false }));
    const group = new THREE.Group(), body = new THREE.Group(); card.frustumCulled = false; card.renderOrder = order; shadow.renderOrder = order - 1; group.add(shadow, body); body.add(card); scene.add(group);
    // turn: 0이면 앞, 1이면 종이가 옆으로 서서 안 보인다. head: 머리를 옆으로 미는 픽셀
    // bends: [{ x, y, r, dx, dy }] 그림의 (x, y) 둘레 r픽셀을 dx, dy만큼 민다. 손가락, 팔, 발을 따로 움직일 때 쓴다
    function place({ pose, x = 0, y = 0, z = 0, scale = 1, flip = false, squash = 0, turn = 0, lean = 0, head = 0, bends = [], shadowK = 1 }) {
      group.visible = scale > 0.01; if (!group.visible) return;
      if (!maps[pose]) throw new Error(`없는 동작이에요: ${pose}`);
      card.material.map = maps[pose]; card.position.y = ((LOW[pose] ?? FOOT) + 3 - FOOT) * PX;
      rest.forEach(([px, py], i) => {
        let dx = head * (1 - ease((py - 430) / 70)), dy = 0;
        for (const b of bends) { const w = Math.exp(-(((px - b.x) ** 2 + (py - b.y) ** 2) / (b.r * b.r))); dx += (b.dx ?? 0) * w; dy += (b.dy ?? 0) * w; }
        p.setXY(i, (px + dx - MID) * PX, (FOOT - py - dy) * PX);
      });
      p.needsUpdate = true;
      group.quaternion.copy(camera.quaternion); group.position.set(x, 0, z); group.scale.setScalar(scale);
      body.position.y = y; body.rotation.z = lean; body.scale.set((flip ? -1 : 1) * Math.max(0.02, Math.cos(turn * Math.PI / 2)) * (1 + squash * 0.5), 1 - squash, 1);
      shadow.material.opacity = shadowK * Math.max(0, 1 - y * 1.4); shadow.position.y = 0.008; shadow.quaternion.copy(group.quaternion).invert().multiply(FLAT);   // 바닥에 눕힌다
    }
    return { place, at, group, body, card };
  }
  return { actor, at };
}
