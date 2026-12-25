import * as THREE from 'three';
import { MultiscaleFlowField } from './multiscale-flow';
import { readWeatherEnvironment } from './weather';

type Bird = {
  root: THREE.Group;
  leftWing: THREE.Group;
  rightWing: THREE.Group;
  leftSurface: WingSurface;
  rightSurface: WingSurface;
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  heading: number;
  previousHeading: number;
  scale: number;
  wingRateHz: number;
  wingPhase: number;
  wingAmplitude: number;
  lastWaveletAt: number;
};

type WingSurface = {
  mesh: THREE.Group;
  surface: THREE.Mesh;
  positions: Float32Array;
  attribute: THREE.BufferAttribute;
  flex: Float32Array;
  previousFlex: Float32Array;
  flexVelocity: Float32Array;
  spanSegments: number;
  chordSegments: number;
  side: 1 | -1;
};

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const WING_SPAN_SEGMENTS = 32;
const WING_CHORD_SEGMENTS = 12;
const WING_SPAN_U = Float32Array.from({ length: WING_SPAN_SEGMENTS + 1 }, (_, i) => i / WING_SPAN_SEGMENTS);
const WING_SPAN_SIN = Float32Array.from(WING_SPAN_U, (u) => Math.sin(Math.PI * u));
const WING_CHORD_V = Float32Array.from({ length: WING_CHORD_SEGMENTS + 1 }, (_, i) => i / WING_CHORD_SEGMENTS);
const WING_CHORD_SIN = Float32Array.from(WING_CHORD_V, (v) => Math.sin(Math.PI * v));

const wrapAngle = (angle: number) => {
  while (angle > Math.PI) angle -= Math.PI * 2;
  while (angle < -Math.PI) angle += Math.PI * 2;
  return angle;
};

// Invert the cubic Bezier x component, then evaluate y: this is a
// time-to-angle mapping, not merely an arbitrary interpolation.
function bezierEase(progress: number, x1: number, y1: number, x2: number, y2: number) {
  const p = clamp(progress, 0, 1);
  const component = (t: number, a: number, b: number) => {
    const omt = 1 - t;
    return 3 * omt * omt * t * a + 3 * omt * t * t * b + t * t * t;
  };
  let low = 0;
  let high = 1;
  let t = p;
  for (let i = 0; i < 12; i++) {
    if (component(t, x1, x2) < p) low = t;
    else high = t;
    t = (low + high) * 0.5;
  }
  return component(t, y1, y2);
}

function makeFeather(length: number, width: number, material: THREE.Material) {
  const shape = new THREE.Shape();
  shape.moveTo(-width * 0.5, 0);
  shape.bezierCurveTo(-width * 0.62, length * 0.28, -width * 0.28, length * 0.82, 0, length);
  shape.bezierCurveTo(width * 0.28, length * 0.82, width * 0.62, length * 0.28, width * 0.5, 0);
  shape.closePath();
  return new THREE.Mesh(new THREE.ShapeGeometry(shape, 8), material);
}

/** Build the complete feather fan as one geometry, not 34 draw calls per bird. */
function mergeStaticMeshes(parts: THREE.Mesh[]) {
  const positions: number[] = [];
  const indices: number[] = [];
  for (const part of parts) {
    part.updateMatrix();
    const geometry = part.geometry;
    geometry.applyMatrix4(part.matrix);
    const attribute = geometry.getAttribute('position') as THREE.BufferAttribute;
    const offset = positions.length / 3;
    for (let i = 0; i < attribute.count * 3; i++) positions.push(attribute.array[i] as number);
    const index = geometry.getIndex();
    if (index) {
      for (let i = 0; i < index.count; i++) indices.push(offset + index.array[i]);
    } else {
      for (let i = 0; i < attribute.count; i++) indices.push(offset + i);
    }
    geometry.dispose();
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setIndex(indices);
  return merged;
}

function makeFeatherFan(side: 1 | -1, material: THREE.Material) {
  const positions: number[] = [];
  const indices: number[] = [];

  const append = (length: number, width: number, x: number, y: number, angle: number) => {
    const feather = makeFeather(length, width, material);
    feather.position.set(x, y, 0);
    feather.rotation.z = side === 1 ? angle : Math.PI - angle;
    feather.updateMatrix();
    const geometry = feather.geometry;
    geometry.applyMatrix4(feather.matrix);
    const attribute = geometry.getAttribute('position') as THREE.BufferAttribute;
    const offset = positions.length / 3;
    for (let i = 0; i < attribute.count * 3; i++) positions.push(attribute.array[i] as number);
    const index = geometry.getIndex();
    if (index) {
      for (let i = 0; i < index.count; i++) indices.push(offset + index.array[i]);
    } else {
      for (let i = 0; i < attribute.count; i++) indices.push(offset + i);
    }
    geometry.dispose();
  };

  // Secondaries overlap along the trailing edge of the ulna.
  for (let i = 0; i < 8; i++) {
    const u = 0.12 + i * 0.062;
    append(8.5 - i * 0.22, 3.0, (4 - 8 * u - 5 * u * u) - 9.5, side * 36 * u, 0.92 + i * 0.025);
  }
  // Primaries fan from the hand, with staggered tips.
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const u = 0.57 + t * 0.31;
    append(13.5 - t * 2.1, 3.25 - t * 0.55, (4 - 8 * u - 5 * u * u) - 3.2, side * 36 * u, 0.12 + t * 0.62);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  return new THREE.Mesh(geometry, material);
}

function makeWing(side: 1 | -1, material: THREE.Material): WingSurface {
  // Oehme–Kitzler avian chord distribution: near-constant inner wing,
  // tapering smoothly through the hand to the primary-feather tips.
  const spanSegments = WING_SPAN_SEGMENTS;
  const chordSegments = WING_CHORD_SEGMENTS;
  const positions = new Float32Array((spanSegments + 1) * (chordSegments + 1) * 3);
  const indices: number[] = [];
  const flex = new Float32Array(spanSegments + 1);
  const previousFlex = new Float32Array(spanSegments + 1);
  const flexVelocity = new Float32Array(spanSegments + 1);

  const profile = (u: number) => u <= 0.5 ? 1 : 4 * u * (1 - u);
  const leadingEdge = (u: number) => 4 - 8 * u - 5 * u * u;

  for (let span = 0; span <= spanSegments; span++) {
    const u = WING_SPAN_U[span];
    const chordLength = 20 * profile(u);
    const leading = leadingEdge(u);
    const trailing = leading - chordLength;
    for (let chord = 0; chord <= chordSegments; chord++) {
      const v = WING_CHORD_V[chord];
      const index = (span * (chordSegments + 1) + chord) * 3;
      positions[index] = leading + (trailing - leading) * v;
      positions[index + 1] = side * 36 * u;
      positions[index + 2] = WING_CHORD_SIN[chord] * WING_SPAN_SIN[span] * 0.8;
    }
  }

  for (let span = 0; span < spanSegments; span++) {
    for (let chord = 0; chord < chordSegments; chord++) {
      const a = span * (chordSegments + 1) + chord;
      const b = a + chordSegments + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }

  const geometry = new THREE.BufferGeometry();
  const featherFan = makeFeatherFan(side, material);
  const fanPositions = featherFan.geometry.getAttribute('position') as THREE.BufferAttribute;
  const fanIndices = featherFan.geometry.getIndex();
  const combinedPositions = new Float32Array(positions.length + fanPositions.array.length);
  combinedPositions.set(positions);
  combinedPositions.set(fanPositions.array as Float32Array, positions.length);
  const combinedIndices = indices.slice();
  const vertexOffset = positions.length / 3;
  if (fanIndices) {
    for (let i = 0; i < fanIndices.count; i++) combinedIndices.push(vertexOffset + fanIndices.array[i]);
  }
  geometry.setAttribute('position', new THREE.BufferAttribute(combinedPositions, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setIndex(combinedIndices);
  featherFan.geometry.dispose();

  const surface = new THREE.Mesh(geometry, material);
  surface.castShadow = false;
  surface.frustumCulled = false;

  // The deforming membrane and static feathers share one GPU draw call.
  const mesh = new THREE.Group();
  mesh.add(surface);

  const attribute = geometry.getAttribute('position') as THREE.BufferAttribute;
  return { mesh, surface, positions: combinedPositions, attribute, flex, previousFlex, flexVelocity, spanSegments, chordSegments, side };
}

function deformWing(
  wing: WingSurface,
  phase: number,
  speedFactor: number,
  dt: number,
  bank: number,
  upstrokeFold: number,
) {
  const { positions, attribute, flex, previousFlex, flexVelocity, spanSegments, chordSegments, side } = wing;
  previousFlex.set(flex);
  const stiffness = 48;
  const damping = 12.5;
  const phaseSin = Math.sin(phase);

  // Each span station is a damped spring. The tip follows the shoulder stroke
  // with increasing phase lag and elastic deflection under load.
  for (let span = 0; span <= spanSegments; span++) {
    const u = WING_SPAN_U[span];
    const target = u * u * (
      Math.sin(phase - u * 0.72) * (0.16 + speedFactor * 0.035)
      + phaseSin * -0.08
      + bank * 0.08
    );
    const left = previousFlex[Math.max(0, span - 1)];
    const right = previousFlex[Math.min(spanSegments, span + 1)];
    const spanTension = (left + right - 2 * previousFlex[span]) * 72;
    const acceleration = (target - flex[span]) * stiffness - flexVelocity[span] * damping + spanTension;
    flexVelocity[span] += acceleration * dt;
    flex[span] += flexVelocity[span] * dt;
  }

  for (let span = 0; span <= spanSegments; span++) {
    const u = WING_SPAN_U[span];
    const leading = 4 - 8 * u - 5 * u * u;
    const trailing = leading - 20 * (u <= 0.5 ? 1 : 4 * u * (1 - u));
    for (let chord = 0; chord <= chordSegments; chord++) {
      const v = WING_CHORD_V[chord];
      const index = (span * (chordSegments + 1) + chord) * 3;
      const camber = WING_CHORD_SIN[chord] * WING_SPAN_SIN[span] * (0.8 + speedFactor * 0.12);
      positions[index] = leading + (trailing - leading) * v + flex[span] * u * 0.35 * (v - 0.35);
      // The hand wing tucks and sweeps back on recovery; the primaries lag
      // the arm rather than behaving as a rigid paddle.
      positions[index] -= upstrokeFold * 4.2 * u * u;
      positions[index + 1] = side * 36 * u * (1 - upstrokeFold * 0.19 * u * u);
      positions[index + 2] = camber + flex[span] * 1.2 + upstrokeFold * WING_SPAN_SIN[span] * 1.35;
    }
  }

  attribute.clearUpdateRanges();
  attribute.addUpdateRange(0, (spanSegments + 1) * (chordSegments + 1) * 3);
  attribute.needsUpdate = true;
}

type BirdAssets = {
  featherMaterial: THREE.MeshBasicMaterial;
  bodyMaterial: THREE.MeshBasicMaterial;
  darkMaterial: THREE.MeshBasicMaterial;
  bodyGeometry: THREE.BufferGeometry;
  tailGeometry: THREE.BufferGeometry;
};

function createBirdAssets(): BirdAssets {
  const featherMaterial = new THREE.MeshBasicMaterial({
    color: 0x9fcaf0, transparent: true, opacity: 0.34,
    side: THREE.DoubleSide, depthWrite: false,
  });
  const bodyMaterial = new THREE.MeshBasicMaterial({
    color: 0xd9ecfb, transparent: true, opacity: 0.52,
    side: THREE.DoubleSide, depthWrite: false,
  });
  const darkMaterial = new THREE.MeshBasicMaterial({
    color: 0x8bb9e2, transparent: true, opacity: 0.28,
    side: THREE.DoubleSide, depthWrite: false,
  });

  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), bodyMaterial);
  body.scale.set(10.5, 2.15, 1.5);
  body.position.x = 1;
  const breast = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 7), bodyMaterial);
  breast.scale.set(5.2, 2.2, 1.25);
  breast.position.set(5.2, 0, 0.25);
  const head = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 7), bodyMaterial);
  head.scale.set(2.5, 2.35, 1.3);
  head.position.set(10.3, 0.25, 0.2);
  const bill = new THREE.Mesh(new THREE.ConeGeometry(1.05, 5.2, 5), bodyMaterial);
  bill.rotation.z = -Math.PI / 2;
  bill.scale.set(0.55, 1, 0.55);
  bill.position.set(14, 0.1, 0.1);

  const bodyGeometry = mergeStaticMeshes([body, breast, head, bill]);
  const tailShape = new THREE.Shape();
  tailShape.moveTo(-7, -1);
  tailShape.lineTo(-21, -9);
  tailShape.lineTo(-15, -1);
  tailShape.lineTo(-22, 8);
  tailShape.lineTo(-7, 1);
  tailShape.closePath();
  const tailGeometry = new THREE.ShapeGeometry(tailShape);
  return { featherMaterial, bodyMaterial, darkMaterial, bodyGeometry, tailGeometry };
}

function createBird(index: number, x: number, y: number, assets: BirdAssets): Bird {
  const root = new THREE.Group();
  root.add(new THREE.Mesh(assets.bodyGeometry, assets.bodyMaterial));
  root.add(new THREE.Mesh(assets.tailGeometry, assets.darkMaterial));

  const leftWing = new THREE.Group();
  const rightWing = new THREE.Group();
  leftWing.position.set(-1, 1.1, 0);
  rightWing.position.set(-1, -1.1, 0);
  const leftSurface = makeWing(1, assets.featherMaterial);
  const rightSurface = makeWing(-1, assets.featherMaterial);
  leftWing.add(leftSurface.mesh);
  rightWing.add(rightSurface.mesh);
  root.add(leftWing, rightWing);

  root.scale.setScalar(0.78 + (index % 4) * 0.075);
  const initialHeading = index * 2.399 + (Math.random() - 0.5) * 1.8;
  const initialSpeed = 0.55 + Math.random() * 0.45;
  return {
    root, leftWing, rightWing, leftSurface, rightSurface, x, y,
    vx: Math.cos(initialHeading) * initialSpeed,
    vy: Math.sin(initialHeading) * initialSpeed,
    phase: index * 2.399,
    heading: 0,
    previousHeading: 0,
    scale: 0.78 + (index % 4) * 0.075,
    // Narrow, species-like cruising range avoids conspicuous fast outliers.
    wingRateHz: 0.88 + Math.random() * 0.14,
    wingPhase: 0,
    wingAmplitude: 0.72 + Math.random() * 0.16,
    lastWaveletAt: -Infinity,
  };
}

export function initMurmuration(canvas: HTMLCanvasElement) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  if (reducedMotion || !finePointer) return () => {};

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas, alpha: true, antialias: false, powerPreference: 'low-power',
      premultipliedAlpha: true,
    });
  } catch {
    return () => {};
  }

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 2000);
  // A modest oblique view lets the wing stroke travel through visible depth;
  // a dead-flat camera made shoulder rotation look like a rapid flick.
  camera.position.set(0, -650, 775);
  camera.lookAt(0, 0, 0);
  const birdAssets = createBirdAssets();
  const flock = Array.from({ length: 22 }, (_, i) =>
    createBird(i, window.innerWidth * 0.68 + (Math.random() - 0.5) * 250,
      window.innerHeight * 0.34 + (Math.random() - 0.5) * 190, birdAssets));
  flock.forEach((bird) => scene.add(bird.root));

  const pointer = { x: window.innerWidth * 0.72, y: window.innerHeight * 0.34, active: false, lastMove: 0 };
  const shepherd = { x: pointer.x, y: pointer.y, vx: 0, vy: 0 };
  const flowField = new MultiscaleFlowField();
  // Reused nearest-neighbour scratch space avoids per-bird arrays, sorting and slicing.
  const nearestBirds = Array.from({ length: flock.length }, () => new Array<Bird | undefined>(7));
  const nearestDistances = Array.from({ length: flock.length }, () => new Float32Array(7));
  let width = window.innerWidth;
  let height = window.innerHeight;
  let previousTime = 0;
  let lastRenderTime = 0;
  let animationFrame = 0;
  let visible = !document.hidden;
  let disposed = false;

  const resize = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    const renderScale = Math.min(window.devicePixelRatio || 1, 1.25, 2560 / Math.max(width, height));
    renderer.setPixelRatio(renderScale);
    renderer.setSize(width, height, false);
    camera.left = -width / 2;
    camera.right = width / 2;
    camera.top = height / 2;
    camera.bottom = -height / 2;
    camera.updateProjectionMatrix();
    flock.forEach((bird) => {
      if (bird.x < -width / 2 || bird.x > width / 2) bird.x = (Math.random() - 0.5) * width * 0.55;
      if (bird.y < -height / 2 || bird.y > height / 2) bird.y = (Math.random() - 0.5) * height * 0.45;
    });
  };
  const onPointerMove = (event: PointerEvent) => {
    pointer.x = event.clientX - width / 2;
    pointer.y = height / 2 - event.clientY;
    pointer.active = true;
    pointer.lastMove = performance.now();
  };
  const onPointerLeave = () => { pointer.active = false; };
  const onVisibility = () => {
    visible = !document.hidden;
    if (visible && !animationFrame && !disposed) {
      previousTime = 0;
      lastRenderTime = 0;
      animationFrame = requestAnimationFrame(draw);
    }
  };

  const draw = (now: number) => {
    animationFrame = 0;
    if (disposed || !visible) return;
    // Cap the scene at 60 rendered frames per second even on 120/144 Hz panels.
    if (now - lastRenderTime < 1000 / 60 - 0.5) {
      animationFrame = requestAnimationFrame(draw);
      return;
    }
    const dt = Math.min((now - (previousTime || now)) / 1000, 0.032);
    previousTime = now;
    lastRenderTime = now;
    const step = dt * 60;
    flowField.advance(dt);
    // One read per simulation frame; all birds share the same atmospheric state.
    const atmosphere = readWeatherEnvironment();
    const windX = atmosphere.windX;
    const windY = atmosphere.windY;
    const turbulence = atmosphere.turbulence;
    const idle = now - pointer.lastMove > 1800;
    const influence = pointer.active && !idle ? 0.78 : 0.18;
    const goalX = pointer.x * influence + Math.sin(now * 0.00021) * 35 * (1 - influence);
    const goalY = pointer.y * influence + Math.cos(now * 0.00017) * 28 * (1 - influence);
    shepherd.vx += (goalX - shepherd.x) * 0.00034 * step;
    shepherd.vy += (goalY - shepherd.y) * 0.00034 * step;
    shepherd.vx *= Math.pow(0.94, step);
    shepherd.vy *= Math.pow(0.94, step);
    shepherd.x += shepherd.vx * step;
    shepherd.y += shepherd.vy * step;

    // Reynolds-style local flocking: each bird responds only to nearby
    // neighbours. There is deliberately no shared heading or rigid group target.
    flock.forEach((bird, index) => {
      let sx = 0, sy = 0, ax = 0, ay = 0, nx = 0, ny = 0;
      let neighbours = 0, alignmentCount = 0;
      const nearest = nearestBirds[index];
      const nearestD = nearestDistances[index];
      nearestD.fill(Infinity);
      nearest.fill(undefined);
      for (let j = 0; j < flock.length; j++) {
        if (j === index) continue;
        const other = flock[j];
        const ox = other.x - bird.x;
        const oy = other.y - bird.y;
        const distanceSquared = ox * ox + oy * oy;
        if (distanceSquared <= 0 || distanceSquared >= 36100 || distanceSquared >= nearestD[6]) continue;
        let slot = 6;
        while (slot > 0 && distanceSquared < nearestD[slot - 1]) {
          nearestD[slot] = nearestD[slot - 1];
          nearest[slot] = nearest[slot - 1];
          slot--;
        }
        nearestD[slot] = distanceSquared;
        nearest[slot] = other;
      }
      // The seven nearest neighbours are selected in-place; no temporary
      // candidate objects, comparator, sort or slice are created per frame.
      for (let slot = 0; slot < 7; slot++) {
        const other = nearest[slot];
        const distanceSquared = nearestD[slot];
        if (!other || !Number.isFinite(distanceSquared)) continue;
        const d = Math.sqrt(distanceSquared);
        const ox = other.x - bird.x;
        const oy = other.y - bird.y;
        if (d < 48) {
          const pressure = (48 - d) / 48;
          sx -= ox / d * pressure * pressure;
          sy -= oy / d * pressure * pressure;
        }
        if (d < 150) {
          const w = 1 - d / 150;
          nx += other.x * w;
          ny += other.y * w;
          neighbours += w;
          ax += other.vx * w;
          ay += other.vy * w;
          alignmentCount += w;
        }
      }

      let cohesionX = 0, cohesionY = 0, alignmentX = 0, alignmentY = 0;
      if (neighbours > 0.001) {
        const cohesionScale = 0.000075 * (1 - turbulence * 0.20);
        cohesionX = (nx / neighbours - bird.x) * cohesionScale;
        cohesionY = (ny / neighbours - bird.y) * cohesionScale;
      }
      if (alignmentCount > 0.001) {
        alignmentX = (ax / alignmentCount - bird.vx) * 0.018;
        alignmentY = (ay / alignmentCount - bird.vy) * 0.018;
      }

      // The pointer biases the flock's broad drift, but its influence is weak,
      // spatially attenuated and individually varied; it never yanks every bird
      // into a single trajectory.
      const px = shepherd.x - bird.x;
      const py = shepherd.y - bird.y;
      const pointerDistance = Math.hypot(px, py);
      const pointerWeight = pointer.active && !idle
        ? Math.max(0, 1 - pointerDistance / 520) * 0.000012
        : 0.000002;
      const wander = Math.sin(now * 0.00031 + bird.phase * 1.7) * 0.0045;
      const crosswind = Math.cos(now * 0.00023 + bird.phase * 0.83) * 0.0035;
      const ambientFlow = flowField.sample(bird.x, bird.y);
      const windDrag = 0.0011 + atmosphere.windStrength * 0.00065;
      const windForceX = (windX - bird.vx * 0.12) * windDrag;
      const windForceY = (windY - bird.vy * 0.12) * windDrag;
      const separationScale = 0.035 * (1 + turbulence * 0.16);
      const fx = sx * separationScale + cohesionX + alignmentX
        + px * pointerWeight + wander + ambientFlow.x * 0.0042 + windForceX;
      const fy = sy * separationScale + cohesionY + alignmentY
        + py * pointerWeight + crosswind + ambientFlow.y * 0.0042 + windForceY;
      const force = Math.hypot(fx, fy);
      const maxForce = 0.035;
      const limitedFx = force > maxForce ? fx * maxForce / force : fx;
      const limitedFy = force > maxForce ? fy * maxForce / force : fy;
      bird.vx += limitedFx * step;
      bird.vy += limitedFy * step;
      const speed = Math.hypot(bird.vx, bird.vy);
      if (speed > 1.65) {
        const factor = 1.65 / speed;
        bird.vx *= factor;
        bird.vy *= factor;
      } else if (speed < 0.42) {
        const factor = 0.42 / Math.max(speed, 0.001);
        bird.vx *= factor;
        bird.vy *= factor;
      }
      bird.x += bird.vx * step;
      bird.y += bird.vy * step;

      const margin = 80;
      if (bird.x > width / 2 + margin) bird.x = -width / 2 - margin;
      if (bird.x < -width / 2 - margin) bird.x = width / 2 + margin;
      if (bird.y > height / 2 + margin) bird.y = -height / 2 - margin;
      if (bird.y < -height / 2 - margin) bird.y = height / 2 + margin;

      const heading = Math.atan2(bird.vy, bird.vx);
      const turn = wrapAngle(heading - bird.previousHeading);
      if (Math.abs(turn) > 0.035 && now - bird.lastWaveletAt > 1350) {
        flowField.emit(bird.x, bird.y, bird.vx, bird.vy, clamp(Math.abs(turn) * 5.5, 0.18, 0.72));
        bird.lastWaveletAt = now;
      }
      bird.previousHeading = heading;
      bird.heading = heading;
      bird.root.position.set(bird.x, bird.y, index * 0.12);
      bird.root.rotation.set(0, 0, heading + clamp(turn * 4.8, -0.32, 0.32));
      const speedFactor = clamp(speed / 1.1, 0.65, 1.35);
      const headwind = clamp(-(bird.vx * windX + bird.vy * windY) / Math.max(speed * .8, .34), -1, 1);
      const cadence = bird.wingRateHz * (1 + Math.max(0, headwind) * .085 + turbulence * .035);
      // Integrating cadence preserves phase continuity as wind and effort change.
      bird.wingPhase += dt * Math.PI * 2 * cadence;
      const wingPhase = bird.wingPhase + bird.phase;
      const cycle = ((wingPhase / (Math.PI * 2)) % 1 + 1) % 1;
      const downstrokeShare = 0.42;
      const downstroke = cycle < downstrokeShare;
      const strokeProgress = downstroke
        ? cycle / downstrokeShare
        : (cycle - downstrokeShare) / (1 - downstrokeShare);
      // Cubic Bezier timing profiles shape the powered downstroke and the
      // softer, longer recovery independently.
      const strokeCurve = downstroke
        ? bezierEase(strokeProgress, 0.24, 0.02, 0.34, 0.98)
        : bezierEase(strokeProgress, 0.32, 0.04, 0.62, 0.96);
      const stroke = downstroke ? 1 - 2 * strokeCurve : -1 + 2 * strokeCurve;
      const recovery = downstroke ? 0 : Math.sin(Math.PI * strokeProgress);
      const effort = 0.94 + speedFactor * 0.055 + Math.max(0, headwind) * 0.055 + turbulence * 0.025;
      const flap = stroke * bird.wingAmplitude * effort;
      const crosswindLoad = (-bird.vy * windX + bird.vx * windY) / Math.max(speed, .42);
      const bank = clamp(turn * 2.5 + crosswindLoad * 0.045, -0.3, 0.3);
      const flutter = Math.sin(wingPhase * 2 + bird.phase * 0.37) * 0.025;
      bird.leftWing.rotation.x = flap + bank + flutter;
      bird.rightWing.rotation.x = -flap + bank - flutter;
      // Shoulder sweep and wrist recovery are deliberately out of phase.
      bird.leftWing.rotation.z = -0.06 + recovery * 0.12 + Math.sin(wingPhase - 0.7) * 0.025;
      bird.rightWing.rotation.z = 0.06 - recovery * 0.12 - Math.sin(wingPhase - 0.7) * 0.025;
      deformWing(bird.leftSurface, wingPhase, speedFactor, Math.max(dt, 1 / 240), bank, recovery);
      deformWing(bird.rightSurface, wingPhase + Math.PI * 0.035, speedFactor, Math.max(dt, 1 / 240), -bank, recovery);
      bird.root.position.z = index * 0.12 + Math.sin(wingPhase - 0.55) * 1.1;
      bird.root.scale.setScalar(bird.scale * (0.96 + Math.sin(now * 0.001 + bird.phase) * 0.025));
    });

    renderer.render(scene, camera);
    animationFrame = requestAnimationFrame(draw);
  };

  renderer.setClearColor(0x000000, 0);
  resize();
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('blur', onPointerLeave);
  document.addEventListener('visibilitychange', onVisibility);
  animationFrame = requestAnimationFrame(draw);

  return () => {
    disposed = true;
    cancelAnimationFrame(animationFrame);
    window.removeEventListener('resize', resize);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('blur', onPointerLeave);
    document.removeEventListener('visibilitychange', onVisibility);
    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();
    scene.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        geometries.add(object.geometry);
        const attached = Array.isArray(object.material) ? object.material : [object.material];
        attached.forEach((material) => materials.add(material));
      }
    });
    geometries.forEach((geometry) => geometry.dispose());
    materials.forEach((material) => material.dispose());
    renderer.dispose();
  };
}
