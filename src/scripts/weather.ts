type WeatherVector = { x: number; y: number };
type WeatherKind = 'clear' | 'partly-cloudy' | 'overcast' | 'haze' | 'mist' | 'rain' | 'shower' | 'storm';
type RainDrop = { x: number; y: number; speed: number; length: number };

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const randomBetween = (min: number, max: number) => min + Math.random() * (max - min);

let windDirection = randomBetween(-0.25, 0.25);
let windStrength = 0.42;
let windPhase = Math.random() * Math.PI * 2;
let weatherWind = 0.42;

// The flock samples the same evolving, page-local wind field as the weather.
export function sampleWeatherWind(x: number, y: number, seconds: number): WeatherVector {
  const direction = windDirection + 0.16 * Math.sin(seconds * 0.021 + windPhase);
  const broadGust = 0.82 + 0.18 * Math.sin(seconds * 0.047 + x * 0.0011 + y * 0.0005 + windPhase);
  const localGust = 0.12 * Math.sin(seconds * 0.13 + x * 0.004 - y * 0.0022);
  const strength = weatherWind * (broadGust + localGust);
  return {
    x: Math.cos(direction) * strength,
    y: Math.sin(direction) * strength + 0.035 * Math.sin(seconds * 0.08 + x * 0.002),
  };
}

function solarConditions(now: Date) {
  const hour = now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600;
  // A deliberately gentle local-clock cycle: sunrise around 06:00, sunset around 18:00.
  const daylight = clamp((hour - 5.25) / 1.35, 0, 1) * clamp((19.15 - hour) / 1.35, 0, 1);
  const dawn = Math.exp(-Math.pow((hour - 6.1) / 1.25, 2));
  const dusk = Math.exp(-Math.pow((hour - 18.0) / 1.35, 2));
  const night = 1 - daylight;
  const sunProgress = clamp((hour - 6) / 12, 0, 1);
  return { hour, daylight, dawn, dusk, night, sunX: 0.08 + 0.84 * sunProgress, sunY: 0.70 - 0.47 * Math.sin(Math.PI * sunProgress) };
}

export function initWeather() {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Pseudo-elements cannot be selected; randomise their CSS animation phase and density.
  const cloudLoad = randomBetween(0.82, 1.18);
  document.documentElement.style.setProperty('--cloud-load', cloudLoad.toFixed(3));
  document.documentElement.style.setProperty('--cloud-phase-high', `${-Math.round(Math.random() * 100000)}ms`);
  document.documentElement.style.setProperty('--cloud-phase-low', `${-Math.round(Math.random() * 100000)}ms`);
  document.documentElement.style.setProperty('--cloud-speed-high', `${Math.round(randomBetween(68, 118))}s`);
  document.documentElement.style.setProperty('--cloud-speed-low', `${Math.round(randomBetween(92, 154))}s`);
  windDirection = randomBetween(-Math.PI, Math.PI);
  windPhase = Math.random() * Math.PI * 2;
  weatherWind = randomBetween(0.28, 0.62);

  const canvas = document.createElement('canvas');
  canvas.className = 'weather-field';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  const context = canvas.getContext('2d', { alpha: true });
  if (!context || reducedMotion) {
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
  let state: WeatherKind;
  let stateRemaining = randomBetween(110, 240);
  let rainIntensity = 0;
  let rainTarget = 0;
  let windTarget = weatherWind;
  let rainbowRemaining = 0;
  let rainbowEligible = false;
  let lightningRemaining = 0;
  let lightningFlash = 0;
  let hazeStrength = randomBetween(0.025, 0.075);
  let hazeTarget = hazeStrength;
  let cloudAmount = 0.45;
  let cloudTarget = 0.45;
  let lastAtmosphereUpdate = 0;
  let lastSolarPhase = '';
  const choices: Array<[WeatherKind, number]> = [
    ['clear', 25], ['partly-cloudy', 29], ['overcast', 15],
    ['haze', 11], ['mist', 6], ['rain', 8], ['shower', 5], ['storm', 1],
  ];
  const chooseWeather = (exclude?: WeatherKind): WeatherKind => {
    const pool = choices.filter(([kind]) => kind !== exclude);
    const total = pool.reduce((sum, [, weight]) => sum + weight, 0);
    let roll = Math.random() * total;
    for (const [kind, weight] of pool) {
      roll -= weight;
      if (roll <= 0) return kind;
    }
    return 'partly-cloudy';
  };
  state = chooseWeather();
  const setWeatherTargets = () => {
    const settings: Record<WeatherKind, { rain: number; wind: number; clouds: number; haze: number }> = {
      clear: { rain: 0, wind: 0.34, clouds: 0.12, haze: 0.025 },
      'partly-cloudy': { rain: 0, wind: 0.43, clouds: 0.43, haze: 0.04 },
      overcast: { rain: 0, wind: 0.52, clouds: 0.88, haze: 0.07 },
      haze: { rain: 0, wind: 0.24, clouds: 0.2, haze: 0.24 },
      mist: { rain: 0, wind: 0.16, clouds: 0.34, haze: 0.31 },
      rain: { rain: 0.52, wind: 0.67, clouds: 0.82, haze: 0.11 },
      shower: { rain: 0.82, wind: 0.78, clouds: 0.76, haze: 0.08 },
      storm: { rain: 1, wind: 1.0, clouds: 0.98, haze: 0.16 },
    };
    const target = settings[state];
    rainTarget = target.rain;
    windTarget = target.wind * randomBetween(0.84, 1.18);
    cloudTarget = target.clouds;
    hazeTarget = target.haze;
  };
  setWeatherTargets();

  const makeDrop = (randomY = false): RainDrop => ({
    x: Math.random() * width,
    y: randomY ? Math.random() * height : -24 - Math.random() * 100,
    speed: randomBetween(270, 520),
    length: randomBetween(8, 21),
  });
  const resize = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    pixelRatio = Math.min(1, 1920 / Math.max(width, height));
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    drops = Array.from({ length: 84 }, () => makeDrop(true));
  };

  const drawSun = (solar: ReturnType<typeof solarConditions>) => {
    const daylight = solar.daylight;
    if (daylight < 0.02) return;
    const x = width * solar.sunX;
    const y = height * solar.sunY;
    const glow = context.createRadialGradient(x, y, 2, x, y, Math.max(width, height) * 0.31);
    glow.addColorStop(0, `rgba(255,220,163,${0.10 * daylight * (1 - cloudAmount * 0.58)})`);
    glow.addColorStop(0.28, `rgba(255,194,132,${0.045 * daylight})`);
    glow.addColorStop(1, 'rgba(255,194,132,0)');
    context.fillStyle = glow;
    context.fillRect(0, 0, width, height);
    context.beginPath();
    context.arc(x, y, 8 + 10 * daylight, 0, Math.PI * 2);
    context.fillStyle = `rgba(255,231,190,${0.12 * daylight * (1 - cloudAmount * 0.7)})`;
    context.fill();
  };

  const drawRainbow = () => {
    if (rainbowRemaining <= 0) return;
    const cx = width * 0.5;
    const cy = height * 0.91;
    const radius = Math.min(width * 0.46, height * 0.62);
    const fade = clamp(Math.min(rainbowRemaining / 9, (48 - rainbowRemaining) / 8, 1), 0, 1);
    const colours = ['rgba(255,90,90,.16)','rgba(255,174,76,.15)','rgba(255,231,113,.14)','rgba(100,220,150,.13)','rgba(91,174,255,.14)','rgba(151,119,255,.13)'];
    for (let i = 0; i < colours.length; i++) {
      context.beginPath();
      context.arc(cx, cy, radius - i * 7, Math.PI, Math.PI * 2);
      context.strokeStyle = colours[i].replace(/,([0-9.]+)\)/, (_, alpha) => `,${Number(alpha) * fade})`);
      context.lineWidth = 5;
      context.stroke();
    }
  };

  const onResize = () => resize();
  const draw = (now: number) => {
    frame = 0;
    if (disposed || !visible) return;
    if (now - lastRender < 1000 / 30 - 1) {
      frame = requestAnimationFrame(draw);
      return;
    }
    const dt = Math.min((now - (previousTime || now)) / 1000, 0.05);
    previousTime = now;
    lastRender = now;
    const seconds = now / 1000;
    stateRemaining -= dt;
    if (stateRemaining <= 0) {
      const wasWet = rainIntensity > 0.2;
      state = chooseWeather(state);
      stateRemaining = randomBetween(150, 360);
      setWeatherTargets();
      if (wasWet && rainTarget < 0.1 && Math.random() < 0.58) rainbowEligible = true;
      if (state === 'storm') lightningRemaining = randomBetween(5, 13);
    }
    rainIntensity = lerp(rainIntensity, rainTarget, 1 - Math.exp(-dt * 0.24));
    weatherWind = lerp(weatherWind, windTarget, 1 - Math.exp(-dt * 0.12));
    cloudAmount = lerp(cloudAmount, cloudTarget, 1 - Math.exp(-dt * 0.08));
    hazeStrength = lerp(hazeStrength, hazeTarget, 1 - Math.exp(-dt * 0.08));
    if (now - lastAtmosphereUpdate > 1800) {
      document.documentElement.style.setProperty('--cloud-opacity-high', ((0.10 + cloudAmount * 0.27) * cloudLoad).toFixed(3));
      document.documentElement.style.setProperty('--cloud-opacity-low', ((0.08 + cloudAmount * 0.20) * cloudLoad).toFixed(3));
      lastAtmosphereUpdate = now;
    }
    const solar = solarConditions(new Date());
    const phase = solar.night > 0.8 ? 'night' : solar.dawn > 0.35 ? 'dawn' : solar.dusk > 0.35 ? 'dusk' : 'day';
    if (phase !== lastSolarPhase) {
      document.documentElement.dataset.solarPhase = phase;
      lastSolarPhase = phase;
    }
    context.clearRect(0, 0, width, height);
    // The weather layer adds a single low-cost atmospheric tint, not a full-screen simulation.
    if (solar.night > 0.55) {
      context.fillStyle = `rgba(10,24,48,${0.018 * solar.night})`;
      context.fillRect(0, 0, width, height);
    } else if (solar.dawn > 0.08 || solar.dusk > 0.08) {
      context.fillStyle = `rgba(255,158,105,${0.018 * Math.max(solar.dawn, solar.dusk)})`;
      context.fillRect(0, 0, width, height);
    }
    drawSun(solar);
    if (solar.night > 0.35) {
      const nightAlpha = solar.night * 0.34;
      const moonX = width * 0.78;
      const moonY = height * 0.19;
      const moonGlow = context.createRadialGradient(moonX, moonY, 2, moonX, moonY, 82);
      moonGlow.addColorStop(0, `rgba(183,211,245,${0.09 * nightAlpha})`);
      moonGlow.addColorStop(1, 'rgba(183,211,245,0)');
      context.fillStyle = moonGlow;
      context.fillRect(moonX - 82, moonY - 82, 164, 164);
      context.beginPath();
      context.arc(moonX, moonY, 7, 0, Math.PI * 2);
      context.fillStyle = `rgba(218,232,255,${0.42 * nightAlpha})`;
      context.fill();
      for (let i = 0; i < 22; i++) {
        const sx = ((i * 137.5 + 41) % 997) / 997 * width;
        const sy = ((i * 83.7 + 17) % 503) / 503 * height * 0.62;
        context.fillStyle = `rgba(220,235,255,${(0.12 + (i % 4) * 0.035) * nightAlpha})`;
        context.fillRect(sx, sy, 1.2, 1.2);
      }
    }

    if (hazeStrength > 0.02) {
      context.fillStyle = `rgba(157,184,207,${hazeStrength * (0.6 + 0.4 * Math.sin(seconds * 0.018))})`;
      context.fillRect(0, height * 0.58, width, height * 0.42);
    }

    const wind = sampleWeatherWind(0, 0, seconds);
    if (rainIntensity > 0.025) {
      context.globalCompositeOperation = 'screen';
      context.lineWidth = 0.8 / pixelRatio;
      context.strokeStyle = `rgba(174,205,232,${0.095 * rainIntensity})`;
      context.beginPath();
      const count = Math.round(84 * rainIntensity);
      for (let i = 0; i < count; i++) {
        const drop = drops[i];
        const driftX = (58 + wind.x * 92) * dt;
        context.moveTo(drop.x, drop.y);
        context.lineTo(drop.x + driftX - 2, drop.y + drop.length);
        drop.x += driftX + wind.x * 12 * dt;
        drop.y += drop.speed * dt;
        if (drop.y > height + 30 || drop.x < -40 || drop.x > width + 40) {
          drop.x = Math.random() * width;
          drop.y = -24 - Math.random() * 100;
        }
      }
      context.stroke();
      context.globalCompositeOperation = 'source-over';
    }

    if (rainbowEligible && solar.daylight > 0.2 && rainIntensity < 0.08 && cloudAmount < 0.75 && Math.random() < 0.012) {
      rainbowRemaining = 48;
      rainbowEligible = false;
    }
    if (rainbowRemaining > 0) {
      rainbowRemaining -= dt;
      drawRainbow();
    }
    if (state === 'storm') {
      lightningRemaining -= dt;
      if (lightningRemaining <= 0) {
        lightningFlash = randomBetween(0.08, 0.2);
        lightningRemaining = randomBetween(7, 18);
      }
    }
    if (lightningFlash > 0) {
      context.fillStyle = `rgba(207,225,255,${lightningFlash})`;
      context.fillRect(0, 0, width, height);
      lightningFlash = Math.max(0, lightningFlash - dt * 1.8);
    }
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
  window.addEventListener('resize', onResize, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);
  if (visible) frame = requestAnimationFrame(draw);
  return () => {
    disposed = true;
    cancelAnimationFrame(frame);
    window.removeEventListener('resize', onResize);
    document.removeEventListener('visibilitychange', onVisibility);
    canvas.remove();
  };
}
