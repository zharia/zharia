type WeatherVector = { x: number; y: number };

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
let cachedWindSecond = Number.NaN;
let cachedDirectionX = 1;
let cachedDirectionY = 0;

// Deterministic, low-frequency wind shared by the flock and ambient rain.
export function sampleWeatherWind(x: number, y: number, seconds: number): WeatherVector {
  if (seconds !== cachedWindSecond) {
    const direction = 0.16 + Math.sin(seconds * 0.021) * 0.19;
    cachedDirectionX = Math.cos(direction);
    cachedDirectionY = Math.sin(direction);
    cachedWindSecond = seconds;
  }
  const broadGust = 0.34 + 0.22 * Math.sin(seconds * 0.047 + x * 0.0011 + y * 0.0005);
  const localGust = 0.12 * Math.sin(seconds * 0.13 + x * 0.004 - y * 0.0022);
  const strength = broadGust + localGust;
  return {
    x: cachedDirectionX * strength,
    y: cachedDirectionY * strength + 0.035 * Math.sin(seconds * 0.08 + x * 0.002),
  };
}

type RainDrop = { x: number; y: number; speed: number; length: number };

export function initWeather() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};

  const canvas = document.createElement('canvas');
  canvas.className = 'weather-field';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);

  const context = canvas.getContext('2d', { alpha: true, desynchronized: true });
  if (!context) {
    canvas.remove();
    return () => {};
  }

  let width = window.innerWidth;
  let height = window.innerHeight;
  let pixelRatio = 1;
  let drops: RainDrop[] = [];
  let frame = 0;
  let previousTime = 0;
  let visible = !document.hidden;
  let disposed = false;
  let lastRender = 0;

  const makeDrop = (randomY = false): RainDrop => ({
    x: Math.random() * width,
    y: randomY ? Math.random() * height : -24 - Math.random() * 80,
    speed: 270 + Math.random() * 250,
    length: 8 + Math.random() * 13,
  });

  const resize = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    // Bound the backing store to 1920 px on its longest edge. At 4K this
    // quarters the cleared pixel count while retaining CSS-space coordinates.
    pixelRatio = Math.min(1, 1920 / Math.max(width, height));
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    // Rain is deliberately sparse; density is tied to area, not device pixels.
    const count = clamp(Math.round(width * height / 32000), 24, 84);
    drops = Array.from({ length: count }, () => makeDrop(true));
  };

  const draw = (now: number) => {
    frame = 0;
    if (disposed || !visible) return;
    // Weather is atmospheric detail, not a 60/120 Hz simulation. 30 fps is
    // visually ample and halves its CPU/GPU surface work.
    if (now - lastRender < 1000 / 30 - 1) {
      frame = requestAnimationFrame(draw);
      return;
    }
    const dt = Math.min((now - (previousTime || now)) / 1000, 0.05);
    previousTime = now;
    lastRender = now;
    const seconds = now / 1000;
    const wind = sampleWeatherWind(0, 0, seconds);
    const rainPulse = 0.82 + 0.18 * Math.sin(seconds * 0.018 + 0.8);

    context.clearRect(0, 0, width, height);
    context.globalCompositeOperation = 'screen';
    context.lineWidth = 0.8 / pixelRatio;
    context.strokeStyle = `rgba(174,205,232,${0.095 * rainPulse})`;
    context.beginPath();
    for (const drop of drops) {
      const driftX = (58 + wind.x * 92) * dt;
      context.moveTo(drop.x, drop.y);
      context.lineTo(drop.x + driftX - 2, drop.y + drop.length);
      drop.x += driftX + wind.x * 12 * dt;
      drop.y += drop.speed * dt;
      if (drop.y > height + 30 || drop.x < -40 || drop.x > width + 40) {
        drop.x = Math.random() * width;
        drop.y = -24 - Math.random() * 80;
      }
    }
    context.stroke();
    context.globalCompositeOperation = 'source-over';

    frame = requestAnimationFrame(draw);
  };

  const onVisibility = () => {
    visible = !document.hidden;
    if (visible && !frame && !disposed) {
      previousTime = 0;
      lastRender = 0;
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
