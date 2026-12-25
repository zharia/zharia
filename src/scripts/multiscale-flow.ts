export type FlowVector = { x: number; y: number };

type WaveletAnchor = {
  scale: number;
  amplitude: number;
  waveNumber: number;
  angularSpeed: number;
  phase: number;
  orbitX: number;
  orbitY: number;
  orbitRate: number;
  orientation: number;
  directionX: number;
  directionY: number;
};

type Disturbance = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  lifetime: number;
  scale: number;
  strength: number;
  orientation: number;
};

type PreparedWavelet = {
  centreX: number;
  centreY: number;
  invScale: number;
  scale: number;
  amplitude: number;
  kx: number;
  ky: number;
  phaseOffset: number;
};

// A compact, deterministic multiscale field. Each travelling packet is the
// curl of a localised scalar potential, so its contribution is divergence-free.
export class MultiscaleFlowField {
  private elapsed = 0;
  private disturbances: Disturbance[] = [];
  private readonly anchors: WaveletAnchor[] = [
    { scale: 310, amplitude: 0.19, waveNumber: 1.25, angularSpeed: 0.31, phase: 0.2, orbitX: 0.25, orbitY: 0.18, orbitRate: 0.075, orientation: 0.2 },
    { scale: 275, amplitude: 0.16, waveNumber: 1.5, angularSpeed: -0.27, phase: 2.1, orbitX: 0.29, orbitY: 0.22, orbitRate: -0.061, orientation: 1.4 },
    { scale: 165, amplitude: 0.105, waveNumber: 1.8, angularSpeed: 0.48, phase: 3.7, orbitX: 0.34, orbitY: 0.27, orbitRate: 0.11, orientation: 2.5 },
    { scale: 145, amplitude: 0.09, waveNumber: 2.1, angularSpeed: -0.42, phase: 4.8, orbitX: 0.21, orbitY: 0.31, orbitRate: -0.095, orientation: 0.9 },
    { scale: 82, amplitude: 0.052, waveNumber: 2.5, angularSpeed: 0.72, phase: 1.3, orbitX: 0.39, orbitY: 0.35, orbitRate: 0.16, orientation: 1.9 },
    { scale: 68, amplitude: 0.044, waveNumber: 2.8, angularSpeed: -0.63, phase: 5.6, orbitX: 0.31, orbitY: 0.4, orbitRate: -0.14, orientation: 2.8 },
  ];
  private readonly preparedAnchors: PreparedWavelet[] = this.anchors.map(() => ({
    centreX: 0, centreY: 0, invScale: 0, scale: 0, amplitude: 0,
    kx: 0, ky: 0, phaseOffset: 0,
  }));

  constructor() {
    this.prepareAnchors();
  }

  private prepareAnchors() {
    const t = this.elapsed;
    for (let i = 0; i < this.anchors.length; i++) {
      const wavelet = this.anchors[i];
      const state = this.preparedAnchors[i];
      const orbitPhase = t * wavelet.orbitRate + wavelet.phase;
      const angle = wavelet.orientation + Math.sin(orbitPhase) * 0.38;
      state.centreX = Math.sin(orbitPhase) * 560 * wavelet.orbitX;
      state.centreY = Math.cos(t * wavelet.orbitRate * 0.83 + wavelet.phase * 1.31) * 390 * wavelet.orbitY;
      state.invScale = 1 / wavelet.scale;
      state.scale = wavelet.scale;
      state.amplitude = wavelet.amplitude;
      state.kx = Math.cos(angle) * wavelet.waveNumber * state.invScale;
      state.ky = Math.sin(angle) * wavelet.waveNumber * state.invScale;
      state.phaseOffset = -t * wavelet.angularSpeed + wavelet.phase;
    }
  }

  advance(dt: number) {
    this.elapsed += dt;
    // Compact expired disturbances in place; avoid allocating a new array each frame.
    let write = 0;
    for (let read = 0; read < this.disturbances.length; read++) {
      const event = this.disturbances[read];
      event.age += dt;
      event.x += event.vx * dt;
      event.y += event.vy * dt;
      if (event.age < event.lifetime) this.disturbances[write++] = event;
    }
    this.disturbances.length = write;
    this.prepareAnchors();
  }

  // A deliberate local turn seeds a short-lived disturbance. The pulse travels
  // with the initiating bird, expands slightly, and loses energy smoothly.
  emit(x: number, y: number, vx: number, vy: number, intensity: number) {
    if (this.disturbances.length >= 18) {
      let weakest = 0;
      for (let i = 1; i < this.disturbances.length; i++) {
        if (this.disturbances[i].strength < this.disturbances[weakest].strength) weakest = i;
      }
      this.disturbances.splice(weakest, 1);
    }
    const speed = Math.hypot(vx, vy) || 1;
    this.disturbances.push({
      x, y, vx: (vx / speed) * 24, vy: (vy / speed) * 24,
      age: 0, lifetime: 2.8, scale: 54 + intensity * 28,
      strength: Math.max(0.12, Math.min(intensity, 0.8)) * 0.42,
      orientation: Math.atan2(vy, vx),
      directionX: vx / speed,
      directionY: vy / speed,
    });
  }

  sample(x: number, y: number): FlowVector {
    let fx = 0;
    let fy = 0;
    for (let i = 0; i < this.preparedAnchors.length; i++) {
      const state = this.preparedAnchors[i];
      const dx = x - state.centreX;
      const dy = y - state.centreY;
      const radius2 = (dx * dx + dy * dy) * state.invScale * state.invScale;
      if (radius2 > 13) continue;
      const envelope = Math.exp(-0.5 * radius2);
      const phase = (dx * state.kx + dy * state.ky) + state.phaseOffset;
      const oscillation = Math.cos(phase);
      const sine = Math.sin(phase);
      const gradientX = envelope * (-dx * state.invScale * state.invScale * oscillation - state.kx * sine);
      const gradientY = envelope * (-dy * state.invScale * state.invScale * oscillation - state.ky * sine);
      // Rotate the scalar-potential gradient by 90 degrees (the 2D curl).
      fx += state.amplitude * gradientY * state.scale;
      fy -= state.amplitude * gradientX * state.scale;
    }

    for (const event of this.disturbances) {
      const ageRatio = event.age / event.lifetime;
      const scale = event.scale * (1 + ageRatio * 0.8);
      const dx = x - event.x;
      const dy = y - event.y;
      const radius2 = (dx * dx + dy * dy) / (scale * scale);
      if (radius2 > 12) continue;
      const envelope = Math.exp(-0.5 * radius2) * (1 - ageRatio) ** 2;
      const wavePhase = (dx * event.directionX + dy * event.directionY) / scale * 2.1 - event.age * 3.2;
      const pulse = Math.cos(wavePhase);
      const swirl = event.strength * envelope * pulse;
      fx += -dy / scale * swirl;
      fy += dx / scale * swirl;
    }

    const magnitude = Math.hypot(fx, fy);
    if (magnitude > 1.15) {
      const factor = 1.15 / magnitude;
      fx *= factor;
      fy *= factor;
    }
    return { x: fx, y: fy };
  }
}
