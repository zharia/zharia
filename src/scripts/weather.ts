type WeatherVector = { x: number; y: number };

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

// A slowly changing prevailing wind with broad, localised gusts. It is
// deterministic in space and time, so the flock and rain share one weather.
export function sampleWeatherWind(x: number, y: number, seconds: number): WeatherVector {
  const direction = 0.16 + Math.sin(seconds * 0.021) * 0.19;
  const broadGust = 0.34 + 0.22 * Math.sin(seconds * 0.047 + x * 0.0011 + y * 0.0005);
  const localGust = 0.12 * Math.sin(seconds * 0.13 + x * 0.004 - y * 0.0022);
  const strength = broadGust + localGust;
  return {
    x: Math.cos(direction) * strength,
    y: Math.sin(direction) * strength + 0.035 * Math.sin(seconds * 0.08 + x * 0.002),
  };
}

type RainDrop = { x: number; y: number; speed: number; length: number; alpha: number };

export function initWeather() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};

  const canvas = document.createElement('canvas');
  canvas.className = 'weather-field';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);

  const context = canvas.getContext('2d', { alpha: true });
  if (!context) {
    canvas.remove();
    return () => {};
  }

  let width = window.innerWidth;
  let height = window.innerHeight;
  let pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
  let drops: RainDrop[] = [];
  let frame = 0;
  let previousTime = 0;
  let visible = !document.hidden;
  let disposed = false;

  const makeDrop = (randomY = false): RainDrop => ({
    x: Math.random() * width,
    y: randomY ? Math.random() * height : -24 - Math.random() * 80,
    speed: 270 + Math.random() * 250,
    length: 8 + Math.random() * 13,
    alpha: 0.075 + Math.random() * 0.09,
  });

  const resize = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    const count = clamp(Math.round(width * height / 15000), 48, 150);
    drops = Array.from({ length: count }, () => makeDrop(true));
  };

  const drawMist = (seconds: number) => {
    context.save();
    context.globalCompositeOperation = 'screen';
    const banks = [
      { x: width * (0.18 + Math.sin(seconds * 0.012) * 0.12), y: height * 0.72, radius: Math.max(width, height) * 0.46, alpha: 0.045 },
      { x: width * (0.78 - Math.sin(seconds * 0.009 + 1.4) * 0.1), y: height * 0.38, radius: Math.max(width, height) * 0.34, alpha: 0.032 },
    ];
    for (const bank of banks) {
      const gradient = context.createRadialGradient(bank.x, bank.y, 0, bank.x, bank.y, bank.radius);
      gradient.addColorStop(0, `rgba(160,190,218,${bank.alpha})`);
      gradient.addColorStop(0.55, `rgba(112,151,185,${bank.alpha * 0.55})`);
      gradient.addColorStop(1, 'rgba(90,130,165,0)');
      context.fillStyle = gradient;
      context.fillRect(0, 0, width, height);
    }
    context.restore();
  };

  const draw = (now: number) => {
    frame = 0;
    if (disposed || !visible) return;
    const dt = Math.min((now - (previousTime || now)) / 1000, 0.04);
    previousTime = now;
    const seconds = now / 1000;
    const wind = sampleWeatherWind(width * 0.5, height * 0.5, seconds);
    const rainPulse = 0.72 + 0.28 * Math.sin(seconds * 0.018 + 0.8);

    context.clearRect(0, 0, width, height);
    drawMist(seconds);

    context.save();
    context.globalCompositeOperation = 'screen';
    context.lineWidth = 0.8;
    for (const drop of drops) {
      const localWind = sampleWeatherWind(drop.x - width * 0.5, drop.y - height * 0.5, seconds);
      const driftX = (58 + localWind.x * 92) * dt;
      const fall = drop.speed * dt;
      const alpha = drop.alpha * rainPulse;
      context.strokeStyle = `rgba(174,205,232,${alpha})`;
      context.beginPath();
      context.moveTo(drop.x, drop.y);
      context.lineTo(drop.x + driftX - 2, drop.y + drop.length);
      context.stroke();
      drop.x += driftX + wind.x * 12 * dt;
      drop.y += fall;
      if (drop.y > height + 30 || drop.x < -40 || drop.x > width + 40) {
        Object.assign(drop, makeDrop());
      }
    }
    context.restore();

    frame = requestAnimationFrame(draw);
  };

  const onVisibility = () => {
    visible = !document.hidden;
    if (visible && !frame && !disposed) {
      previousTime = 0;
      frame = requestAnimationFrame(draw);
    }
  };

  resize();
  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);
  if (visible) frame = requestAnimationFrame(draw);

  return () => {
    disposed = true;
    cancelAnimationFrame(frame);
    window.removeEventListener('resize', resize);
    document.removeEventListener('visibilitychange', onVisibility);
    canvas.remove();
  };
}
