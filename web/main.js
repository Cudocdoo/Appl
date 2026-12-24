// 가상 촬영장: 흰 무대, 물체 하나, 조명, 카메라.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { studioRoom } from '/web/studio-light.js';
import { createCaptions } from '/web/caption.js';

const video = new URLSearchParams(location.search).get('video');
const tl = await (await fetch(`/out/${video}/timeline.json`)).json();
const { width: W, height: H } = tl;

// 연출 고르기: 영상 폴더의 scene.js, 없으면 기본 연출(물체 하나가 튄다)
const play = await import(tl.scene === 'custom' ? `/videos/${video}/scene.js` : '/web/scenes/bounce.js');
const look = { targetY: 1.75, captionTop: 1420, shadowOpacity: 0.42, environment: 'room', samples: 48, ...play.look };
document.documentElement.style.setProperty('--caption-top', `${look.captionTop}px`);

const SAMPLES = look.samples;       // 한 장을 몇 번 겹쳐 그릴지 (많을수록 곱고 느리다)
const SHUTTER = 0.6;      // 셔터가 열린 시간 (1 = 한 프레임 내내)
const LIGHT_SIZE = 0.32;  // 조명의 크기 (클수록 그림자가 부드럽다)

const renderer = new THREE.WebGLRenderer({ preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H);
renderer.shadowMap.enabled = true;
document.body.append(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#ffffff');
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(look.environment === 'studio' ? studioRoom() : new RoomEnvironment(), look.environment === 'studio' ? 0.015 : 0.04).texture;
scene.environmentIntensity = 0.75;

// 물체의 폭이 약 1. 화면 폭이 6이 되게 카메라를 놓아 물체가 폭의 1/6이 된다.
const VIEW_WIDTH = 6;
const viewHeight = VIEW_WIDTH * H / W;
const FOV = 20;
const distance = viewHeight / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
const pitch = THREE.MathUtils.degToRad(13); // 살짝 내려다보는 각도
const camera = new THREE.PerspectiveCamera(FOV, W / H, 1, 100);
const target = new THREE.Vector3(0, look.targetY, 0);
camera.position.set(0, target.y + distance * Math.sin(pitch), distance * Math.cos(pitch));
camera.lookAt(target);

const { update, overlay } = await play.createScene({ scene, camera, renderer, tl });

// 바닥은 그림자만 보이는 투명판이라 배경이 완전한 흰색으로 남는다.
const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: look.shadowOpacity }));
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
floor.visible = look.floor !== false; // 영상이 자기 바닥을 직접 만들 때는 끈다
scene.add(floor);

const sun = new THREE.DirectionalLight('#ffffff', 1.9);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.radius = 6;
sun.shadow.normalBias = 0.01;
Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 30 });
scene.add(sun, sun.target);

// 여러 번 그린 그림을 투명 필름처럼 겹쳐 평균 내는 장치.
const targetOptions = { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter };
const shot = new THREE.WebGLRenderTarget(W, H, { ...targetOptions, type: THREE.HalfFloatType });
const sum = new THREE.WebGLRenderTarget(W, H, { ...targetOptions, depthBuffer: false });
const vertexShader = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const addPass = new FullScreenQuad(new THREE.ShaderMaterial({
  uniforms: { map: { value: shot.texture } }, vertexShader,
  fragmentShader: `uniform sampler2D map; varying vec2 vUv;
    void main(){ gl_FragColor = vec4(min(texture2D(map, vUv).rgb, 1.) / ${SAMPLES.toFixed(1)}, 1.); }`,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  depthTest: false, depthWrite: false, transparent: true,
}));
const showPass = new FullScreenQuad(new THREE.ShaderMaterial({
  uniforms: { map: { value: sum.texture } }, vertexShader,
  fragmentShader: `uniform sampler2D map; varying vec2 vUv;
    void main(){ gl_FragColor = linearToOutputTexel(vec4(texture2D(map, vUv).rgb, 1.)); }`,
  depthTest: false, depthWrite: false,
}));

// 골고루 흩어진 0~1 숫자. 진짜 무작위가 아니라서 매번 같은 그림이 나온다.
const spread = (i, step) => (0.5 + i * step) % 1;

const showCaptions = await createCaptions(tl);

// 촬영 로봇(Playwright)이 부르는 셔터 버튼.
window.renderFrame = (frame) => {
  showCaptions(frame);
  overlay?.(frame);
  renderer.setRenderTarget(sum);
  renderer.setClearColor(0x000000, 1);
  renderer.clear();
  renderer.autoClear = false;

  for (let i = 0; i < SAMPLES; i++) {
    // 시간을 조금씩 옮긴다 → 모션 블러
    update(frame + ((i + 0.5) / SAMPLES - 0.5) * SHUTTER);

    // 조명 위치를 조금씩 옮긴다 → 부드러운 그림자
    const r = LIGHT_SIZE * spread(i, 0.7548777) ** 0.8;
    const a = 2 * Math.PI * spread(i, 0.5698403);
    sun.position.set(-0.08 + r * Math.cos(a), 1, 0.1 + r * Math.sin(a)).multiplyScalar(14);

    // 카메라를 1픽셀 안에서 옮긴다 → 매끈한 가장자리
    camera.setViewOffset(W, H, spread(i, 0.618034) - 0.5, spread(i, 0.4142136) - 0.5, W, H);

    renderer.setRenderTarget(shot);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(sum);
    addPass.render(renderer);
  }
  renderer.setRenderTarget(null);
  showPass.render(renderer);
  renderer.getContext().finish();
};
window.ready = true;
