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

  advance(dt: number) {
    this.elapsed += dt;
    for (const event of this.disturbances) {
      event.age += dt;
      event.x += event.vx * dt;
      event.y += event.vy * dt;
    }
    this.disturbances = this.disturbances.filter((event) => event.age < event.lifetime);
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
    });
  }

  sample(x: number, y: number): FlowVector {
    let fx = 0;
    let fy = 0;
    const t = this.elapsed;

    for (const wavelet of this.anchors) {
      const angle = wavelet.orientation + Math.sin(t * wavelet.orbitRate + wavelet.phase) * 0.38;
      const centreX = Math.sin(t * wavelet.orbitRate + wavelet.phase) * 560 * wavelet.orbitX;
      const centreY = Math.cos(t * wavelet.orbitRate * 0.83 + wavelet.phase * 1.31) * 390 * wavelet.orbitY;
      const dx = x - centreX;
      const dy = y - centreY;
      const invScale = 1 / wavelet.scale;
      const radius2 = (dx * dx + dy * dy) * invScale * invScale;
      if (radius2 > 13) continue;
      const envelope = Math.exp(-0.5 * radius2);
      const kx = Math.cos(angle) * wavelet.waveNumber * invScale;
      const ky = Math.sin(angle) * wavelet.waveNumber * invScale;
      const phase = (dx * kx + dy * ky) - t * wavelet.angularSpeed + wavelet.phase;
      const oscillation = Math.cos(phase);
      const sine = Math.sin(phase);
      const gradientX = envelope * (-dx * invScale * invScale * oscillation - kx * sine);
      const gradientY = envelope * (-dy * invScale * invScale * oscillation - ky * sine);
      // Rotate the scalar-potential gradient by 90 degrees (the 2D curl).
      fx += wavelet.amplitude * gradientY * wavelet.scale;
      fy -= wavelet.amplitude * gradientX * wavelet.scale;
    }

    for (const event of this.disturbances) {
      const ageRatio = event.age / event.lifetime;
      const scale = event.scale * (1 + ageRatio * 0.8);
      const dx = x - event.x;
      const dy = y - event.y;
      const radius2 = (dx * dx + dy * dy) / (scale * scale);
      if (radius2 > 12) continue;
      const envelope = Math.exp(-0.5 * radius2) * (1 - ageRatio) ** 2;
      const wavePhase = (dx * Math.cos(event.orientation) + dy * Math.sin(event.orientation)) / scale * 2.1 - event.age * 3.2;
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
