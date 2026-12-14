// 3D version of the Fees intro, built with three.js from simple shapes.
// The Xhylo cat photographs the client cat, the instant photo prints and
// floats over, hearts rise, the client pays on a card terminal, and both
// cats hop. This file is only downloaded when someone clicks Fees.
import {
  AmbientLight,
  BoxGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  OctahedronGeometry,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  Shape,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  WebGLRenderer
} from "three";

export const DURATION = 5000;

interface Hooks {
  flash: () => void;
  caption: () => void;
}

const BLUE = "#3d7bea";
const ORANGE = "#f6a85c";
const NAVY = "#0a2470";
const INK = "#0b1a3a";
const PINK = "#ffc4d6";

const mat = (color: string, roughness = 0.65) => new MeshStandardMaterial({ color, roughness, metalness: 0 });

// ---- easing helpers ----
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const progress = (t: number, start: number, end: number) => clamp01((t - start) / (end - start));
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const backOut = (x: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
const lerp = (a: number, b: number, x: number) => a + (b - a) * x;

function textTexture(text: string, color: string, background: string | null, width = 512, height = 128, font = "800 84px system-ui, sans-serif") {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  if (background) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);
  }
  ctx.fillStyle = color;
  ctx.font = font;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, width / 2, height / 2 + 4);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

interface Cat {
  root: Group; // position / facing
  hop: Group; // animated bounce
  eyesOpen: Object3D;
  eyesHappy: Object3D;
  paw: Mesh;
  tail: Mesh;
}

// A chubby cat made of spheres, facing +z. `outfit` dresses the body.
function makeCat(fur: string, outfit: "xhylo" | "formal"): Cat {
  const root = new Group();
  const hop = new Group();
  root.add(hop);
  const furMat = mat(fur);

  const body = new Mesh(new SphereGeometry(0.75, 48, 32), furMat);
  body.scale.set(1, 0.95, 0.88);
  body.position.y = 0.75;
  hop.add(body);

  // clothes: a slightly larger band of sphere around the upper body
  const clothColor = outfit === "xhylo" ? NAVY : "#2b3245";
  const cloth = new Mesh(new SphereGeometry(0.77, 48, 32, 0, Math.PI * 2, Math.PI * 0.24, Math.PI * 0.46), mat(clothColor, 0.8));
  cloth.scale.copy(body.scale);
  cloth.position.copy(body.position);
  hop.add(cloth);

  if (outfit === "xhylo") {
    const label = new Mesh(
      new PlaneGeometry(0.72, 0.18),
      new MeshBasicMaterial({ map: textTexture("XHYLO", "#ffffff", null), transparent: true })
    );
    label.position.set(0, 0.86, 0.69);
    label.rotation.x = -0.12;
    hop.add(label);
  } else {
    // white shirt V, red tie, buttons
    const v = new Shape();
    v.moveTo(-0.16, 0);
    v.lineTo(0.16, 0);
    v.lineTo(0, -0.38);
    v.closePath();
    const shirt = new Mesh(new ExtrudeGeometry(v, { depth: 0.01, bevelEnabled: false }), mat("#ffffff", 0.9));
    shirt.position.set(0, 1.27, 0.5);
    shirt.rotation.x = -0.45;
    hop.add(shirt);
    const tieShape = new Shape();
    tieShape.moveTo(-0.035, 0);
    tieShape.lineTo(0.035, 0);
    tieShape.lineTo(0.05, -0.24);
    tieShape.lineTo(0, -0.3);
    tieShape.lineTo(-0.05, -0.24);
    tieShape.closePath();
    const tie = new Mesh(new ExtrudeGeometry(tieShape, { depth: 0.015, bevelEnabled: false }), mat("#d6334a", 0.5));
    tie.position.set(0, 1.25, 0.52);
    tie.rotation.x = -0.42;
    hop.add(tie);
    for (const y of [0.78, 0.6]) {
      const button = new Mesh(new SphereGeometry(0.035, 12, 8), mat("#11151f"));
      button.position.set(0, y, 0.67);
      hop.add(button);
    }
  }

  // lighter tummy that peeks out under the clothes
  const belly = new Mesh(new SphereGeometry(0.42, 32, 24), mat(fur === BLUE ? "#a9c6ff" : "#ffd9b0", 0.8));
  belly.scale.set(1, 0.62, 0.45);
  belly.position.set(0, 0.3, 0.46);
  hop.add(belly);

  const head = new Mesh(new SphereGeometry(0.62, 48, 32), furMat);
  head.position.y = 1.78;
  head.scale.set(1, 0.92, 0.92);
  hop.add(head);

  for (const side of [-1, 1]) {
    const ear = new Mesh(new ConeGeometry(0.21, 0.42, 24), furMat);
    ear.position.set(side * 0.36, 2.3, 0);
    ear.rotation.z = -side * 0.35;
    hop.add(ear);
    const inner = new Mesh(new ConeGeometry(0.12, 0.26, 24), mat(PINK));
    inner.position.set(side * 0.35, 2.27, 0.09);
    inner.rotation.z = -side * 0.35;
    hop.add(inner);

    const blush = new Mesh(new SphereGeometry(0.07, 16, 12), mat("#ff9bb5"));
    blush.scale.set(1.3, 0.7, 0.3);
    blush.position.set(side * 0.33, 1.62, 0.5);
    hop.add(blush);
  }

  const eyesOpen = new Group();
  const eyesHappy = new Group();
  const inkMat = mat(INK, 0.3);
  for (const side of [-1, 1]) {
    const eye = new Mesh(new SphereGeometry(0.075, 20, 16), inkMat);
    eye.position.set(side * 0.21, 1.84, 0.53);
    eyesOpen.add(eye);
    const glint = new Mesh(new SphereGeometry(0.024, 10, 8), mat("#ffffff", 0.2));
    glint.position.set(side * 0.21 + 0.025, 1.87, 0.6);
    eyesOpen.add(glint);
    const happy = new Mesh(new TorusGeometry(0.075, 0.018, 8, 24, Math.PI), inkMat);
    happy.position.set(side * 0.21, 1.82, 0.55);
    eyesHappy.add(happy);
  }
  eyesHappy.visible = false;
  hop.add(eyesOpen, eyesHappy);

  const nose = new Mesh(new SphereGeometry(0.05, 16, 12), mat("#ff8fab"));
  nose.scale.set(1.2, 0.8, 0.8);
  nose.position.set(0, 1.72, 0.58);
  hop.add(nose);

  // always smiling
  const smile = new Mesh(new TorusGeometry(0.11, 0.02, 8, 24, Math.PI), inkMat);
  smile.rotation.z = Math.PI;
  smile.position.set(0, 1.66, 0.55);
  hop.add(smile);

  const whiskerMat = mat("#6b7593");
  for (const side of [-1, 1]) {
    for (const tilt of [0.08, -0.08]) {
      const whisker = new Mesh(new CylinderGeometry(0.006, 0.006, 0.36, 6), whiskerMat);
      whisker.rotation.z = Math.PI / 2 + tilt * side;
      whisker.position.set(side * 0.5, 1.68 + tilt * 0.6, 0.45);
      hop.add(whisker);
    }
  }

  const tailCurve = new CatmullRomCurve3([
    new Vector3(0, 0.25, -0.6),
    new Vector3(0.35, 0.3, -0.85),
    new Vector3(0.55, 0.75, -0.8),
    new Vector3(0.45, 1.15, -0.65)
  ]);
  const tail = new Mesh(new TubeGeometry(tailCurve, 32, 0.09, 12), furMat);
  hop.add(tail);

  const paw = new Mesh(new SphereGeometry(0.13, 20, 16), mat("#ffffff", 0.9));
  hop.add(paw);

  return { root, hop, eyesOpen, eyesHappy, paw, tail };
}

function heartShape() {
  const s = new Shape();
  s.moveTo(0, -0.1);
  s.bezierCurveTo(-0.02, -0.05, -0.12, -0.02, -0.12, 0.05);
  s.bezierCurveTo(-0.12, 0.12, -0.03, 0.14, 0, 0.07);
  s.bezierCurveTo(0.03, 0.14, 0.12, 0.12, 0.12, 0.05);
  s.bezierCurveTo(0.12, -0.02, 0.02, -0.05, 0, -0.1);
  return s;
}

export function playFees3D(container: HTMLElement, hooks: Hooks) {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = SRGBColorSpace;
  const canvas = renderer.domElement;
  canvas.className = "fees-cats-canvas";
  container.append(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(34, 16 / 9, 0.1, 50);

  scene.add(new HemisphereLight(new Color("#ffffff"), new Color("#9fc7ff"), 1.4));
  scene.add(new AmbientLight("#ffffff", 0.35));
  const sun = new DirectionalLight("#ffffff", 1.6);
  sun.position.set(2.5, 5, 4);
  scene.add(sun);

  // soft round shadows on an invisible floor
  const shadowMat = new MeshBasicMaterial({ color: NAVY, transparent: true, opacity: 0.12, depthWrite: false });
  for (const x of [-1.6, 1.6]) {
    const disc = new Mesh(new CylinderGeometry(0.85, 0.85, 0.001, 40), shadowMat);
    disc.position.set(x, 0.001, 0);
    disc.scale.z = 0.6;
    scene.add(disc);
  }

  // ---- cats ----
  const xhylo = makeCat(BLUE, "xhylo");
  xhylo.root.position.set(-1.6, 0, 0);
  xhylo.root.rotation.y = 0.55;
  scene.add(xhylo.root);

  const client = makeCat(ORANGE, "formal");
  client.root.position.set(1.6, 0, 0);
  client.root.rotation.y = -0.55;
  client.tail.scale.x = -1;
  scene.add(client.root);
  client.paw.position.set(-0.45, 1.05, 0.55);

  // stripes on the client's head
  for (const x of [-0.1, 0, 0.1]) {
    const stripe = new Mesh(new BoxGeometry(0.035, 0.18, 0.04), mat("#d9843a"));
    stripe.position.set(x, 2.28, 0.32);
    stripe.rotation.x = -0.75;
    client.hop.add(stripe);
  }

  // ---- photo camera held by the Xhylo cat ----
  const photoCam = new Group();
  const camBody = new Mesh(new BoxGeometry(0.62, 0.42, 0.3), mat("#1b2547", 0.45));
  photoCam.add(camBody);
  const camTop = new Mesh(new BoxGeometry(0.2, 0.1, 0.2), mat("#2c3a6b", 0.45));
  camTop.position.set(-0.14, 0.25, 0);
  photoCam.add(camTop);
  const lens = new Mesh(new CylinderGeometry(0.15, 0.17, 0.16, 32), mat("#2c3a6b", 0.3));
  lens.rotation.x = Math.PI / 2;
  lens.position.z = 0.22;
  photoCam.add(lens);
  const glass = new Mesh(new CylinderGeometry(0.11, 0.11, 0.02, 32), new MeshStandardMaterial({ color: "#4d8bff", roughness: 0.1, metalness: 0.3 }));
  glass.rotation.x = Math.PI / 2;
  glass.position.z = 0.305;
  photoCam.add(glass);
  for (const x of [-0.3, 0.3]) {
    const paw = new Mesh(new SphereGeometry(0.11, 16, 12), mat("#ffffff", 0.9));
    paw.position.set(x, -0.15, 0.08);
    photoCam.add(paw);
  }
  xhylo.hop.add(photoCam);
  xhylo.paw.visible = false;

  // ---- instant photo ----
  const photo = new Group();
  const paper = new Mesh(new BoxGeometry(0.34, 0.4, 0.01), mat("#ffffff", 0.9));
  photo.add(paper);
  const pic = new Mesh(new PlaneGeometry(0.28, 0.27), mat("#bfe0ff", 0.9));
  pic.position.set(0, 0.035, 0.006);
  photo.add(pic);
  const tinyHead = new Mesh(new SphereGeometry(0.07, 16, 12), mat(ORANGE));
  tinyHead.scale.z = 0.2;
  tinyHead.position.set(0, 0.03, 0.012);
  photo.add(tinyHead);
  photo.visible = false;
  scene.add(photo);

  // ---- card terminal and card ----
  const terminal = new Group();
  const termBody = new Mesh(new BoxGeometry(0.46, 0.78, 0.26), mat("#24304f", 0.4));
  termBody.position.y = 0.39;
  terminal.add(termBody);
  const payTex = textTexture("PAY", NAVY, "#cfe4ff", 256, 160, "800 80px system-ui, sans-serif");
  const okTex = textTexture("✓", "#ffffff", "#2ecc71", 256, 160, "900 120px system-ui, sans-serif");
  const screenMat = new MeshBasicMaterial({ map: payTex });
  const screen = new Mesh(new PlaneGeometry(0.34, 0.21), screenMat);
  screen.position.set(0, 0.6, 0.131);
  terminal.add(screen);
  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 3; c += 1) {
      const key = new Mesh(new CylinderGeometry(0.032, 0.032, 0.02, 16), mat("#5a6a95"));
      key.rotation.x = Math.PI / 2;
      key.position.set((c - 1) * 0.1, 0.38 - r * 0.1, 0.135);
      terminal.add(key);
    }
  }
  terminal.position.set(0, 0, 0.7);
  terminal.scale.setScalar(0.001);
  scene.add(terminal);

  const card = new Mesh(new BoxGeometry(0.3, 0.44, 0.02), new MeshStandardMaterial({ color: "#2f6fe0", roughness: 0.3, metalness: 0.2 }));
  const chip = new Mesh(new PlaneGeometry(0.08, 0.06), mat("#ffd76a", 0.3));
  chip.position.set(-0.07, 0.1, 0.011);
  card.add(chip);
  card.visible = false;
  scene.add(card);

  // ---- hearts and sparkles ----
  const heartGeo = new ExtrudeGeometry(heartShape(), { depth: 0.05, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.015, bevelSegments: 3 });
  const hearts = [0, 1, 2].map((i) => {
    const heart = new Mesh(heartGeo, mat("#ff5c8a", 0.4));
    heart.visible = false;
    heart.userData.base = new Vector3(1.6 + (i - 1) * 0.32, 2.62 + (i === 1 ? 0.12 : 0), 0.2);
    scene.add(heart);
    return heart;
  });

  const sparkles = [new Vector3(0, 1.45, 0.8), new Vector3(-2.6, 2.6, 0), new Vector3(2.7, 2.4, 0)].map((pos) => {
    const sparkle = new Mesh(new OctahedronGeometry(0.1), new MeshStandardMaterial({ color: "#ffc93c", emissive: "#ffb000", emissiveIntensity: 0.4 }));
    sparkle.position.copy(pos);
    sparkle.visible = false;
    scene.add(sparkle);
    return sparkle;
  });

  // ---- sizing ----
  const resize = () => {
    const width = container.clientWidth;
    const height = container.clientHeight;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // keep both cats in shot on tall phone screens
    // widen the view until both cats (about 22° either side) fit across
    const fitWidth = (2 * Math.atan(Math.tan((22 * Math.PI) / 180) / camera.aspect) * 180) / Math.PI;
    camera.fov = Math.max(34, fitWidth);
    camera.updateProjectionMatrix();
  };
  resize();
  window.addEventListener("resize", resize);

  // world positions used by the timeline
  const tmp = new Vector3();
  const clientPaw = () => client.paw.getWorldPosition(new Vector3());
  const slotTop = new Vector3(0, 0.95, 0.7);

  let flashed = false;
  let captioned = false;
  let frame = 0;
  let stopped = false;
  const start = performance.now();

  const render = (now: number) => {
    if (stopped) return;
    const t = Math.min(now - start, DURATION);

    // gentle orbit so it reads as 3D
    const orbit = lerp(-0.35, 0.3, easeInOut(t / DURATION));
    camera.position.set(Math.sin(orbit) * 7.6, 2.5 + Math.sin(t / 900) * 0.08, Math.cos(orbit) * 7.6);
    camera.lookAt(0, 1.35, 0);

    // 0-0.6s: cats slide in
    const enter = easeOut(progress(t, 0, 600));
    xhylo.root.position.x = lerp(-4.2, -1.6, enter);
    client.root.position.x = lerp(4.2, 1.6, enter);

    // tails wag all the time
    xhylo.tail.rotation.y = Math.sin(t / 260) * 0.25;
    client.tail.rotation.y = Math.sin(t / 260 + 1.5) * 0.25;

    // 0.4-0.9s: camera up to the eye; 1.1s shutter kick
    const raise = easeOut(progress(t, 400, 900));
    const kick = t > 1100 && t < 1300 ? Math.sin(((t - 1100) / 200) * Math.PI) * 0.12 : 0;
    photoCam.position.set(lerp(0.35, 0.28, raise), lerp(1.1, 1.8, raise), 0.62);
    photoCam.rotation.set(-kick, 0, lerp(0.35, 0, raise));
    if (!flashed && t >= 1100) {
      flashed = true;
      hooks.flash();
    }

    // 1.3-1.8s: print slides out; 1.8-2.6s: floats to the client's paw
    if (t >= 1300) {
      photo.visible = true;
      photoCam.getWorldPosition(tmp);
      const out = easeOut(progress(t, 1300, 1800));
      const startPos = tmp.clone().add(new Vector3(0, -0.2 - out * 0.32, 0.2));
      const fly = easeInOut(progress(t, 1800, 2600));
      const target = clientPaw().add(new Vector3(-0.05, 0.25, 0.12));
      photo.position.lerpVectors(startPos, target, fly);
      photo.position.y += Math.sin(fly * Math.PI) * 0.6;
      photo.scale.set(1, lerp(0.2, 1, out), 1);
      photo.rotation.set(0, lerp(0.5, -0.4, fly), lerp(0, -0.15, fly));
    }

    // 2.7-4.6s: hearts rise and fade
    hearts.forEach((heart, i) => {
      const p = progress(t, 2700 + i * 160, 4600 + i * 160);
      heart.visible = p > 0 && p < 1;
      const pop = backOut(clamp01(p * 5));
      heart.scale.setScalar(Math.max(0.001, pop * (1 - Math.max(0, p - 0.8) * 3)));
      heart.position.copy(heart.userData.base).add(new Vector3(Math.sin(p * 6 + i) * 0.08, p * 0.5, 0));
      heart.rotation.y = Math.sin(t / 300 + i) * 0.5;
    });

    // 2.8-3.1s: terminal pops up
    terminal.scale.setScalar(Math.max(0.001, backOut(progress(t, 2800, 3150))));

    // 3.2-3.9s: card from the paw to the slot, then in
    if (t >= 3150) {
      card.visible = true;
      const toSlot = easeInOut(progress(t, 3200, 3600));
      const insert = easeInOut(progress(t, 3600, 3900));
      const from = clientPaw().add(new Vector3(0, 0.25, 0.1));
      card.position.lerpVectors(from, slotTop.clone().add(new Vector3(0, 0.22, 0)), toSlot);
      card.position.y -= insert * 0.42;
      card.rotation.set(lerp(-0.4, 0, toSlot), lerp(-0.8, 0, toSlot), lerp(0.5, 0, toSlot));
      card.visible = insert < 1;
    }

    // 4.0s: paid, both cats delighted and hop
    const paid = t >= 4000;
    screenMat.map = paid ? okTex : payTex;
    const beep = paid && t < 4200 ? 1 + Math.sin(((t - 4000) / 200) * Math.PI) * 0.08 : 1;
    terminal.scale.multiplyScalar(beep);
    for (const [cat, delay] of [
      [xhylo, 0],
      [client, 90]
    ] as const) {
      cat.eyesOpen.visible = !paid;
      cat.eyesHappy.visible = paid;
      const h = progress(t, 4000 + delay, 4800 + delay);
      cat.hop.position.y = h > 0 && h < 1 ? Math.abs(Math.sin(h * Math.PI * 2)) * (h < 0.5 ? 0.38 : 0.18) : 0;
    }
    sparkles.forEach((sparkle, i) => {
      const s = progress(t, 4000 + i * 80, 4300 + i * 80);
      sparkle.visible = s > 0;
      sparkle.scale.setScalar(Math.max(0.001, backOut(s)));
      sparkle.rotation.y = t / 200;
    });
    if (!captioned && t >= 4100) {
      captioned = true;
      hooks.caption();
    }

    renderer.render(scene, camera);
    if (t < DURATION) frame = requestAnimationFrame(render);
  };
  frame = requestAnimationFrame(render);

  return () => {
    stopped = true;
    cancelAnimationFrame(frame);
    window.removeEventListener("resize", resize);
    renderer.dispose();
    canvas.remove();
  };
}

// False when the device can't do WebGL, so the 2D version plays instead.
export function webglAvailable() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}
