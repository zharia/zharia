type WeatherVector = { x: number; y: number };
type WeatherKind = 'clear' | 'partly-cloudy' | 'overcast' | 'haze' | 'mist' | 'rain' | 'shower' | 'storm' | 'clearing';
type RainDrop = { x: number; y: number; speed: number; length: number };
type Cloud = { x: number; y: number; scale: number; speed: number; alpha: number };

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const randomBetween = (lo: number, hi: number) => lo + Math.random() * (hi - lo);

let windDirection = 0;
let windPhase = 0;
let weatherWind = 0.42;

export function sampleWeatherWind(x: number, y: number, seconds: number): WeatherVector {
  const direction = windDirection + 0.19 * Math.sin(seconds * 0.018 + windPhase);
  const gust = 0.78 + 0.22 * Math.sin(seconds * 0.041 + x * 0.0008 + y * 0.0004 + windPhase);
  const local = 0.11 * Math.sin(seconds * 0.11 + x * 0.003 - y * 0.002);
  const strength = weatherWind * (gust + local);
  return { x: Math.cos(direction) * strength, y: Math.sin(direction) * strength };
}

function solarConditions(now: Date) {
  const hour = now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600;
  const daylight = clamp((hour - 5.1) / 1.25, 0, 1) * clamp((19.25 - hour) / 1.35, 0, 1);
  const dawn = Math.exp(-Math.pow((hour - 6.15) / 1.35, 2));
  const dusk = Math.exp(-Math.pow((hour - 18.1) / 1.45, 2));
  const progress = clamp((hour - 6) / 12, 0, 1);
  return {
    daylight, dawn, dusk, night: 1 - daylight,
    sunX: 0.06 + 0.88 * progress,
    sunY: 0.68 - 0.46 * Math.sin(Math.PI * progress),
  };
}

export function initWeather() {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;
  const cloudLoad = randomBetween(0.88, 1.14);
  root.style.setProperty('--cloud-phase-high', `${-Math.round(Math.random() * 120000)}ms`);
  root.style.setProperty('--cloud-phase-low', `${-Math.round(Math.random() * 160000)}ms`);
  root.style.setProperty('--cloud-speed-high', `${Math.round(randomBetween(52, 96))}s`);
  root.style.setProperty('--cloud-speed-low', `${Math.round(randomBetween(78, 132))}s`);
  windDirection = randomBetween(-Math.PI, Math.PI);
  windPhase = Math.random() * Math.PI * 2;
  weatherWind = randomBetween(0.28, 0.62);

  const canvas = document.createElement('canvas');
  canvas.className = 'weather-field';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) { canvas.remove(); return () => {}; }

  const status = document.createElement('div');
  status.className = 'weather-status';
  status.setAttribute('aria-live', 'off');
  status.setAttribute('aria-label', 'Current decorative site atmosphere');
  document.body.appendChild(status);

  let width = window.innerWidth;
  let height = window.innerHeight;
  let ratio = 1;
  let drops: RainDrop[] = [];
  let clouds: Cloud[] = [];
  let frame = 0;
  let previous = 0;
  let lastFrame = 0;
  let lastStatus = 0;
  let visible = !document.hidden;
  let disposed = false;
  let elapsed = 0;
  let stateTime = randomBetween(72, 105);
  let transitionCount = 0;
  let stateIndex = Math.floor(Math.random() * 12);
  const cycle: WeatherKind[] = ['clear','partly-cloudy','overcast','rain','clearing','haze','partly-cloudy','shower','clearing','mist','clear','overcast'];
  let state = cycle[stateIndex];
  let rain = 0;
  let rainTarget = 0;
  let cloud = 0.35;
  let cloudTarget = 0.35;
  let haze = 0.035;
  let hazeTarget = 0.035;
  let windTarget = weatherWind;
  let rainbow = 0;
  let rainbowEligible = false;
  let lightning = 0;
  let lightningWait = randomBetween(6, 12);
  let lastPhase = '';

  const settings: Record<WeatherKind, { rain: number; cloud: number; haze: number; wind: number; label: string }> = {
    clear: { rain: 0, cloud: 0.10, haze: 0.015, wind: 0.28, label: 'CLEAR SKIES' },
    'partly-cloudy': { rain: 0, cloud: 0.38, haze: 0.035, wind: 0.40, label: 'PARTLY CLOUDY' },
    overcast: { rain: 0, cloud: 0.88, haze: 0.075, wind: 0.54, label: 'OVERCAST' },
    haze: { rain: 0, cloud: 0.22, haze: 0.23, wind: 0.22, label: 'HAZY' },
    mist: { rain: 0, cloud: 0.32, haze: 0.31, wind: 0.15, label: 'MIST' },
    rain: { rain: 0.76, cloud: 0.86, haze: 0.13, wind: 0.68, label: 'RAIN' },
    shower: { rain: 1, cloud: 0.78, haze: 0.10, wind: 0.82, label: 'PASSING SHOWER' },
    storm: { rain: 1, cloud: 1, haze: 0.19, wind: 1, label: 'THUNDERSTORM' },
    clearing: { rain: 0.08, cloud: 0.28, haze: 0.045, wind: 0.36, label: 'CLEARING' },
  };

  const applyState = (next: WeatherKind) => {
    const wasWet = rain > 0.24 || rainTarget > 0.24;
    state = next;
    const cfg = settings[state];
    rainTarget = cfg.rain;
    cloudTarget = cfg.cloud;
    hazeTarget = cfg.haze;
    windTarget = cfg.wind * randomBetween(0.86, 1.18);
    if (wasWet && rainTarget < 0.12 && Math.random() < 0.82) rainbowEligible = true;
    if (state === 'storm') lightningWait = randomBetween(4, 9);
    root.dataset.weather = state;
  };
  applyState(state);

  // A compact, pre-rendered cloud sprite keeps the per-frame cost to a few drawImage calls.
  const cloudSprite = document.createElement('canvas');
  cloudSprite.width = 520;
  cloudSprite.height = 190;
  const cloudCtx = cloudSprite.getContext('2d');
  if (cloudCtx) {
    const puffs = [
      [75,118,72,42],[130,91,80,58],[205,112,90,55],[276,83,88,62],
      [355,112,96,54],[425,124,70,42],[235,143,170,34],
    ];
    for (const [x,y,rx,ry] of puffs) {
      const g = cloudCtx.createRadialGradient(x,y,ry*0.08,x,y,Math.max(rx,ry));
      g.addColorStop(0,'rgba(213,229,243,.60)');
      g.addColorStop(.48,'rgba(174,199,221,.34)');
      g.addColorStop(1,'rgba(142,174,203,0)');
      cloudCtx.fillStyle = g;
      cloudCtx.beginPath();
      cloudCtx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
      cloudCtx.fill();
    }
  }

  const makeDrop = (anywhere = false): RainDrop => ({
    x: Math.random() * width,
    y: anywhere ? Math.random() * height : -randomBetween(20, 180),
    speed: randomBetween(340, 610),
    length: randomBetween(12, 25),
  });
  const resize = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    ratio = Math.min(1, 1920 / Math.max(width, height));
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(ratio,0,0,ratio,0,0);
    drops = Array.from({length:120}, () => makeDrop(true));
    clouds = Array.from({length:7}, (_,i) => ({
      x: randomBetween(-width * 0.5,width * 1.1),
      y: height * (0.05 + (i % 4) * 0.105) + randomBetween(-24,24),
      scale: randomBetween(0.62,1.5),
      speed: randomBetween(5,19) * (Math.random() < 0.5 ? -1 : 1),
      alpha: randomBetween(0.45,0.9),
    }));
  };

  const drawSky = (solar: ReturnType<typeof solarConditions>) => {
    const cfg = settings[state];
    const sky = ctx.createLinearGradient(0,0,0,height);
    const warmth = Math.max(solar.dawn,solar.dusk);
    const dark = state === 'storm' ? 0.23 : state === 'overcast' ? 0.12 : 0;
    sky.addColorStop(0, `rgba(${solar.night > .6 ? '13,28,52' : warmth > .16 ? '255,167,111' : '115,164,207'},${0.10 + cloud * 0.12 + dark})`);
    sky.addColorStop(.55, `rgba(105,145,183,${0.025 + haze * .24 + dark * .5})`);
    sky.addColorStop(1, `rgba(40,72,101,${0.018 + haze * .18})`);
    ctx.fillStyle = sky;
    ctx.fillRect(0,0,width,height);

    if (solar.daylight > .015) {
      const sx = width * solar.sunX, sy = height * solar.sunY;
      const glow = ctx.createRadialGradient(sx,sy,2,sx,sy,Math.max(width,height)*.42);
      const sunAlpha = solar.daylight * (1 - cloud * .66);
      glow.addColorStop(0,`rgba(255,226,178,${.20 * sunAlpha})`);
      glow.addColorStop(.22,`rgba(255,195,139,${.09 * solar.daylight})`);
      glow.addColorStop(1,'rgba(255,195,139,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0,0,width,height);
      ctx.beginPath();
      ctx.arc(sx,sy,9 + 8 * solar.daylight,0,Math.PI*2);
      ctx.fillStyle = `rgba(255,238,205,${.42 * sunAlpha})`;
      ctx.fill();
    } else {
      const mx = width*.78, my = height*.18;
      const moon = ctx.createRadialGradient(mx,my,2,mx,my,100);
      moon.addColorStop(0,'rgba(191,216,249,.13)');
      moon.addColorStop(1,'rgba(191,216,249,0)');
      ctx.fillStyle = moon;
      ctx.fillRect(mx-100,my-100,200,200);
      ctx.beginPath(); ctx.arc(mx,my,8,0,Math.PI*2);
      ctx.fillStyle='rgba(221,235,255,.42)'; ctx.fill();
    }

    if (cloudCtx && cloud > .025) {
      for (const c of clouds) {
        const alpha = clamp(cloud * c.alpha * (state === 'storm' ? 1.15 : 0.82),0,.78);
        ctx.globalAlpha = alpha;
        ctx.drawImage(cloudSprite,c.x,c.y,520*c.scale,190*c.scale);
      }
      ctx.globalAlpha = 1;
    }
  };

  const drawRain = (dt: number) => {
    if (rain < .025) return;
    const wind = sampleWeatherWind(0,0,elapsed);
    const count = Math.round(120 * rain);
    ctx.beginPath();
    ctx.lineWidth = 1.05;
    ctx.strokeStyle = `rgba(193,220,244,${.24 * rain})`;
    for (let i=0;i<count;i++) {
      const d=drops[i];
      const dx=(42 + wind.x*115)*dt;
      ctx.moveTo(d.x,d.y);
      ctx.lineTo(d.x+dx-3,d.y+d.length);
      if (!reducedMotion) { d.x += dx; d.y += d.speed*dt; }
      if (d.y>height+35 || d.x < -45 || d.x > width+45) {
        d.x=Math.random()*width; d.y=-randomBetween(20,160);
      }
    }
    ctx.stroke();
  };

  const drawRainbow = () => {
    if (rainbow <= 0) return;
    const cx=width*.5, cy=height*.92, radius=Math.min(width*.47,height*.66);
    const fade=clamp(Math.min(rainbow/10,(48-rainbow)/9,1),0,1);
    const bands=['rgba(255,83,83,.24)','rgba(255,171,70,.22)','rgba(255,229,92,.20)','rgba(91,207,135,.19)','rgba(76,157,255,.20)','rgba(151,108,255,.19)'];
    bands.forEach((colour,i)=>{
      ctx.beginPath(); ctx.arc(cx,cy,radius-i*7,Math.PI,Math.PI*2);
      ctx.strokeStyle=colour.replace(/,([0-9.]+)\)/,(_,a)=>`,${Number(a)*fade})`);
      ctx.lineWidth=6; ctx.stroke();
    });
  };

  const updateStatus = (solar: ReturnType<typeof solarConditions>) => {
    const phase = solar.night > .72 ? 'NIGHT' : solar.dawn > .34 ? 'DAWN' : solar.dusk > .34 ? 'DUSK' : solar.daylight < .12 ? 'TWILIGHT' : 'DAYLIGHT';
    const cfg = settings[state];
    const text = `${cfg.label}  ·  ${phase}`;
    if (status.textContent !== text) status.textContent = text;
    if (solar.night > .72) status.dataset.phase='night';
    else if (solar.dawn > .34 || solar.dusk > .34) status.dataset.phase='golden';
    else status.dataset.phase='day';
  };

  const draw = (now: number) => {
    frame=0;
    if (disposed || !visible) return;
    const fpsLimit = reducedMotion ? 2 : 30;
    if (now-lastFrame < 1000/fpsLimit-1) { frame=requestAnimationFrame(draw); return; }
    const rawDt=(now-(previous||now))/1000;
    const dt=reducedMotion ? Math.min(rawDt,1) : Math.min(rawDt,.05);
    previous=now; lastFrame=now; elapsed+=dt;
    stateTime-=dt;
    if (stateTime<=0) {
      const wasStorm=state==='storm';
      stateIndex=(stateIndex+1)%cycle.length;
      transitionCount++;
      let next=cycle[stateIndex];
      // Rare storms may interrupt a wet spell; the following phase always clears.
      if (transitionCount%6===0 && (next==='rain'||next==='shower') && Math.random()<.18) next='storm';
      applyState(next);
      stateTime=randomBetween(78,118);
      if (wasStorm && state!=='clearing') applyState('clearing');
    }

    rain=lerp(rain,rainTarget,1-Math.exp(-dt*.34));
    cloud=lerp(cloud,cloudTarget,1-Math.exp(-dt*.105));
    haze=lerp(haze,hazeTarget,1-Math.exp(-dt*.085));
    weatherWind=lerp(weatherWind,windTarget,1-Math.exp(-dt*.12));
    const solar=solarConditions(new Date());
    const phase=solar.night>.72?'night':solar.dawn>.34?'dawn':solar.dusk>.34?'dusk':'day';
    if (phase!==lastPhase) { root.dataset.solarPhase=phase; lastPhase=phase; }
    root.style.setProperty('--cloud-opacity-high',String((.08+cloud*.48)*cloudLoad));
    root.style.setProperty('--cloud-opacity-low',String((.06+cloud*.36)*cloudLoad));

    ctx.clearRect(0,0,width,height);
    if (!reducedMotion) {
      for (const c of clouds) {
        c.x += c.speed * dt;
        const span = 520 * c.scale;
        if (c.speed > 0 && c.x > width + 20) c.x = -span - 20;
        else if (c.speed < 0 && c.x < -span - 20) c.x = width + 20;
      }
    }
    drawSky(solar);
    if (haze>.04) {
      const mist=ctx.createLinearGradient(0,height*.42,0,height);
      mist.addColorStop(0,'rgba(173,199,220,0)');
      mist.addColorStop(1,`rgba(173,199,220,${haze*.34})`);
      ctx.fillStyle=mist; ctx.fillRect(0,height*.42,width,height*.58);
    }
    drawRain(dt);

    if (state==='storm') {
      lightningWait-=dt;
      if (lightningWait<=0) { lightning=Math.random()*.28+.13; lightningWait=randomBetween(7,14); }
    }
    if (lightning>0) {
      ctx.fillStyle=`rgba(218,234,255,${lightning})`;
      ctx.fillRect(0,0,width,height);
      lightning=Math.max(0,lightning-dt*1.7);
    }

    if (rainbowEligible && solar.daylight>.18 && rain<.10 && cloud<.66 && Math.random()<.018) {
      rainbow=48; rainbowEligible=false;
    }
    if (rainbow>0) { rainbow-=dt; drawRainbow(); }

    if (now-lastStatus>800) { updateStatus(solar); lastStatus=now; }
    frame=requestAnimationFrame(draw);
  };

  const onResize=()=>resize();
  const onVisibility=()=>{
    visible=!document.hidden;
    if (visible && !frame && !disposed) { previous=0; lastFrame=0; frame=requestAnimationFrame(draw); }
  };
  resize();
  window.addEventListener('resize',onResize,{passive:true});
  document.addEventListener('visibilitychange',onVisibility);
  if (visible) frame=requestAnimationFrame(draw);
  return ()=>{
    disposed=true; cancelAnimationFrame(frame);
    window.removeEventListener('resize',onResize);
    document.removeEventListener('visibilitychange',onVisibility);
    canvas.remove(); status.remove();
    delete root.dataset.weather;
  };
}
