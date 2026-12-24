import * as THREE from 'three';

const root = document.querySelector('[data-project-gallery]');
if (root) {
  const canvas = root.querySelector('canvas');
  const dataNode = root.querySelector('[data-gallery-projects]');
  const titleNode = root.querySelector('[data-gallery-title]');
  const categoryNode = root.querySelector('[data-gallery-category]');
  const descriptionNode = root.querySelector('[data-gallery-description]');
  const linkNode = root.querySelector('[data-gallery-link]');
  const countNode = root.querySelector('[data-gallery-count]');
  const previous = root.querySelector('[data-gallery-previous]');
  const next = root.querySelector('[data-gallery-next]');
  const fallback = root.querySelector('.project-gallery-fallback');
  let projects = [];

  try { projects = JSON.parse(dataNode?.textContent || '[]'); } catch { projects = []; }
  if (canvas && projects.length) {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(0, 0, 12.8);
    const carousel = new THREE.Group();
    scene.add(carousel);
    scene.add(new THREE.AmbientLight(0xa9c9ed, 1.9));
    const keyLight = new THREE.PointLight(0x70b9ff, 65, 24);
    keyLight.position.set(-4, 5, 7);
    scene.add(keyLight);
    const rimLight = new THREE.PointLight(0x4c6dff, 45, 20);
    rimLight.position.set(5, -2, -3);
    scene.add(rimLight);

    const palettes = [
      ['#153b5c', '#74c4ff'], ['#123e4a', '#70d4df'], ['#28345f', '#a5b5ff'],
      ['#24415a', '#8dc4ff'], ['#1b3154', '#9eb8ff'], ['#25334c', '#a6b5ff'],
      ['#3b285e', '#c19cff'], ['#30264e', '#d0a8ff'], ['#4b3b25', '#dfc18a'],
      ['#17483f', '#82dfb6'], ['#4a2d35', '#e5aaa5'], ['#3c3541', '#e6b6a2'],
      ['#16443f', '#83dfb6'], ['#30365a', '#b0bdff'],
    ];
    const cardWidth = 2.65;
    const cardHeight = 3.55;
    const step = (Math.PI * 2) / projects.length;
    const cards = [];
    const roundedShape = (w, h, r) => {
      const s = new THREE.Shape();
      s.moveTo(-w / 2 + r, -h / 2);
      s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
      s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
      s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
      s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
      return s;
    };
    const wrap = (ctx, text, x, y, maxWidth, lineHeight, maxLines = 3) => {
      const words = text.split(/\s+/);
      let line = ''; let lines = 0;
      for (const word of words) {
        const candidate = line ? line + ' ' + word : word;
        if (ctx.measureText(candidate).width > maxWidth && line) {
          ctx.fillText(line, x, y + lines * lineHeight); lines++; line = word;
          if (lines >= maxLines - 1) break;
        } else line = candidate;
      }
      if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineHeight);
    };
    const makeTexture = (project, index) => {
      const c = document.createElement('canvas'); c.width = 768; c.height = 1024;
      const ctx = c.getContext('2d');
      const [base, accent] = palettes[index % palettes.length];
      const grad = ctx.createLinearGradient(0, 0, 768, 1024);
      grad.addColorStop(0, '#0b1a2a'); grad.addColorStop(.58, base); grad.addColorStop(1, '#07111c');
      ctx.fillStyle = grad; ctx.fillRect(0, 0, 768, 1024);
      const glow = ctx.createRadialGradient(570, 210, 10, 570, 210, 460);
      glow.addColorStop(0, accent + '55'); glow.addColorStop(1, accent + '00');
      ctx.fillStyle = glow; ctx.fillRect(0, 0, 768, 1024);
      ctx.strokeStyle = 'rgba(170,210,245,.10)'; ctx.lineWidth = 1;
      for (let x = 0; x < 768; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 1024); ctx.stroke(); }
      for (let y = 0; y < 1024; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(768, y); ctx.stroke(); }
      ctx.strokeStyle = accent + 'aa'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(560, 245, 125, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(560, 245, 158, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(560, 245, 78, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(560, 245, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(223,238,252,.72)'; ctx.font = '500 22px monospace';
      ctx.fillText(String(index + 1).padStart(2, '0') + ' / ' + project.code.toUpperCase(), 58, 76);
      ctx.fillStyle = accent; ctx.fillRect(58, 118, 64, 4);
      ctx.fillStyle = '#f0f6fc'; ctx.font = '700 62px Manrope, sans-serif';
      wrap(ctx, project.name, 58, 555, 650, 76, 3);
      ctx.fillStyle = accent; ctx.font = '500 20px monospace';
      wrap(ctx, project.category.toUpperCase(), 58, 805, 650, 30, 2);
      ctx.fillStyle = 'rgba(211,226,240,.76)'; ctx.font = '400 23px Manrope, sans-serif';
      wrap(ctx, project.description, 58, 885, 640, 34, 3);
      ctx.fillStyle = 'rgba(210,230,248,.42)'; ctx.font = '500 16px monospace';
      ctx.fillText('ZHARIA / PROJECT ARCHIVE', 58, 980);
      const texture = new THREE.CanvasTexture(c);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
      return texture;
    };

    projects.forEach((project, index) => {
      const angle = index * step;
      const material = new THREE.MeshStandardMaterial({
        map: makeTexture(project, index), roughness: .42, metalness: .18,
        transparent: true, side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(new THREE.ShapeGeometry(roundedShape(cardWidth, cardHeight, .12), 8), material);
      mesh.position.set(Math.sin(angle) * 4.65, Math.sin(angle * 2) * .12, Math.cos(angle) * 2.3);
      mesh.rotation.y = angle;
      mesh.userData.index = index;
      carousel.add(mesh);
      const edge = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.ShapeGeometry(roundedShape(cardWidth, cardHeight, .12), 8)),
        new THREE.LineBasicMaterial({ color: new THREE.Color(palettes[index % palettes.length][1]), transparent: true, opacity: .32 })
      );
      edge.position.copy(mesh.position); edge.rotation.copy(mesh.rotation); edge.position.z += .012;
      carousel.add(edge);
      cards.push(mesh);
    });

    let selected = 0;
    let targetRotation = 0;
    let dragging = false;
    let dragStart = 0;
    let dragRotation = 0;
    let hovered = null;
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const setSelected = (value) => {
      selected = (value + projects.length) % projects.length;
      targetRotation = -selected * step;
      const p = projects[selected];
      titleNode.textContent = p.name;
      categoryNode.textContent = p.category.toUpperCase();
      descriptionNode.textContent = p.description;
      linkNode.href = p.href;
      countNode.textContent = String(selected + 1).padStart(2, '0') + ' / ' + String(projects.length).padStart(2, '0');
      root.querySelectorAll('[data-gallery-index]').forEach((el) => {
        el.classList.toggle('is-active', Number(el.dataset.galleryIndex) === selected);
      });
    };
    previous?.addEventListener('click', () => setSelected(selected - 1));
    next?.addEventListener('click', () => setSelected(selected + 1));
    root.querySelectorAll('[data-gallery-index]').forEach((el) => {
      el.addEventListener('click', () => setSelected(Number(el.dataset.galleryIndex)));
    });
    root.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft') { event.preventDefault(); setSelected(selected - 1); }
      if (event.key === 'ArrowRight') { event.preventDefault(); setSelected(selected + 1); }
    });
    const onPointerMove = (event) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      if (dragging) {
        targetRotation = dragRotation + (event.clientX - dragStart) * .006;
        return;
      }
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(cards, false)[0];
      hovered = hit ? hit.object : null;
      canvas.style.cursor = hovered ? 'pointer' : 'grab';
    };
    canvas.addEventListener('pointerdown', (event) => {
      dragging = true; dragStart = event.clientX; dragRotation = targetRotation;
      canvas.setPointerCapture?.(event.pointerId);
    });
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', (event) => {
      if (!dragging) return;
      dragging = false;
      const moved = Math.abs(event.clientX - dragStart);
      if (moved < 7) {
        raycaster.setFromCamera(pointer, camera);
        const hit = raycaster.intersectObjects(cards, false)[0];
        if (hit) setSelected(hit.object.userData.index);
      } else {
        const nearest = Math.round(-targetRotation / step);
        setSelected(nearest);
      }
    });
    canvas.addEventListener('pointercancel', () => { dragging = false; });
    canvas.addEventListener('wheel', (event) => {
      if (Math.abs(event.deltaY) > 5) { event.preventDefault(); setSelected(selected + (event.deltaY > 0 ? 1 : -1)); }
    }, { passive: false });

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(1, rect.width); const height = Math.max(1, rect.height);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.position.z = width < 600 ? 15.5 : 12.8;
      camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    setSelected(0);
    if (fallback) fallback.hidden = false;
    root.classList.add('gallery-ready');
    let frame = 0;
    const animate = () => {
      frame = requestAnimationFrame(animate);
      if (!dragging) carousel.rotation.y += (targetRotation - carousel.rotation.y) * (reducedMotion ? .18 : .075);
      carousel.children.forEach((mesh) => {
        if (mesh.isMesh) {
          const active = mesh.userData.index === selected;
          const targetScale = active ? 1.08 : .9;
          const scale = mesh.scale.x + (targetScale - mesh.scale.x) * .08;
          mesh.scale.setScalar(scale);
          if (mesh.material?.emissive) mesh.material.emissive.set(active ? 0x142d4a : 0x000000);
        }
      });
      if (!reducedMotion) {
        const t = performance.now() * .00035;
        camera.position.y = Math.sin(t) * .13;
        camera.lookAt(0, 0, 0);
      } else camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    };
    animate();
    window.addEventListener('beforeunload', () => {
      cancelAnimationFrame(frame); observer.disconnect(); renderer.dispose();
      cards.forEach((card) => card.material.map?.dispose());
    }, { once: true });
  }
}
