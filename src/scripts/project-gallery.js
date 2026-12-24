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
  if (!projects.length) {
    if (canvas) canvas.hidden = true;
  } else {
    let selected = 0;
    const wrapIndex = (value) => (value + projects.length) % projects.length;
    const updateDetails = () => {
      const project = projects[selected];
      if (titleNode) titleNode.textContent = project.name;
      if (categoryNode) categoryNode.textContent = project.category.toUpperCase();
      if (descriptionNode) descriptionNode.textContent = project.description;
      if (linkNode) linkNode.href = project.href;
      if (countNode) countNode.textContent = String(selected + 1).padStart(2, '0') + ' / ' + String(projects.length).padStart(2, '0');
      root.querySelectorAll('[data-gallery-index]').forEach((el) => {
        const active = Number(el.dataset.galleryIndex) === selected;
        el.classList.toggle('is-active', active);
        if (active) el.setAttribute('aria-current', 'true');
        else el.removeAttribute('aria-current');
      });
    };

    let cards = [];
    let renderer;
    let scene;
    let camera;
    let raycaster;
    let pointer;
    let observer;
    let frame = 0;
    let dragging = false;
    let dragStart = 0;
    let dragX = 0;
    let lastPointerDown = 0;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const selectProject = (value) => {
      selected = wrapIndex(value);
      updateDetails();
      if (cards.length) {
        const now = performance.now();
        cards.forEach((card) => {
          card.userData.transitionStart = now;
          card.userData.fromX = card.position.x;
          card.userData.fromY = card.position.y;
          card.userData.fromZ = card.position.z;
          card.userData.fromScale = card.scale.x;
        });
      }
    };

    previous?.addEventListener('click', (event) => { event.preventDefault(); selectProject(selected - 1); });
    next?.addEventListener('click', (event) => { event.preventDefault(); selectProject(selected + 1); });
    root.querySelectorAll('[data-gallery-index]').forEach((el) => {
      el.addEventListener('click', () => selectProject(Number(el.dataset.galleryIndex)));
    });
    root.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft') { event.preventDefault(); selectProject(selected - 1); }
      if (event.key === 'ArrowRight') { event.preventDefault(); selectProject(selected + 1); }
    });

    updateDetails();

    if (canvas) {
      try {
        renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
        renderer.setClearColor(0x000000, 0);
        renderer.outputColorSpace = THREE.SRGBColorSpace;

        scene = new THREE.Scene();
        camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
        camera.position.set(0, 0.15, 10.8);
        camera.lookAt(0, 0, 0);

        scene.add(new THREE.HemisphereLight(0xb8d9ff, 0x081321, 2.0));
        const keyLight = new THREE.PointLight(0x8acaff, 95, 28);
        keyLight.position.set(-3.8, 4.5, 7);
        scene.add(keyLight);
        const rimLight = new THREE.PointLight(0x536fff, 75, 25);
        rimLight.position.set(5, -2.5, -4);
        scene.add(rimLight);
        const underLight = new THREE.PointLight(0x1a9fc8, 28, 18);
        underLight.position.set(0, -4, 2);
        scene.add(underLight);

        const gallery = new THREE.Group();
        scene.add(gallery);
        const palettes = [
          ['#153b5c', '#74c4ff'], ['#123e4a', '#70d4df'], ['#28345f', '#a5b5ff'],
          ['#24415a', '#8dc4ff'], ['#1b3154', '#9eb8ff'], ['#25334c', '#a6b5ff'],
          ['#3b285e', '#c19cff'], ['#30264e', '#d0a8ff'], ['#4b3b25', '#dfc18a'],
          ['#17483f', '#82dfb6'], ['#4a2d35', '#e5aaa5'], ['#3c3541', '#e6b6a2'],
          ['#16443f', '#83dfb6'], ['#30365a', '#b0bdff'],
        ];

        const roundedShape = (w, h, r) => {
          const shape = new THREE.Shape();
          shape.moveTo(-w / 2 + r, -h / 2);
          shape.lineTo(w / 2 - r, -h / 2);
          shape.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
          shape.lineTo(w / 2, h / 2 - r);
          shape.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
          shape.lineTo(-w / 2 + r, h / 2);
          shape.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
          shape.lineTo(-w / 2, -h / 2 + r);
          shape.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
          return shape;
        };

        const makeArtwork = (project, index) => {
          const artwork = document.createElement('canvas');
          artwork.width = 840;
          artwork.height = 1120;
          const ctx = artwork.getContext('2d');
          const [base, accent] = palettes[index % palettes.length];
          const background = ctx.createLinearGradient(0, 0, 840, 1120);
          background.addColorStop(0, '#0d2033');
          background.addColorStop(.52, base);
          background.addColorStop(1, '#050d17');
          ctx.fillStyle = background;
          ctx.fillRect(0, 0, 840, 1120);

          const glow = ctx.createRadialGradient(640, 265, 10, 640, 265, 480);
          glow.addColorStop(0, accent + '88');
          glow.addColorStop(1, accent + '00');
          ctx.fillStyle = glow;
          ctx.fillRect(0, 0, 840, 1120);

          ctx.strokeStyle = 'rgba(180,215,245,.09)';
          ctx.lineWidth = 1;
          for (let x = 0; x < 840; x += 52) {
            ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 1120); ctx.stroke();
          }
          for (let y = 0; y < 1120; y += 52) {
            ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(840, y); ctx.stroke();
          }

          ctx.save();
          ctx.translate(630, 275);
          ctx.strokeStyle = accent + 'bb';
          ctx.lineWidth = 2;
          for (let ring = 0; ring < 5; ring++) {
            ctx.beginPath();
            ctx.ellipse(0, 0, 90 + ring * 35, 90 + ring * 35, ring * .16, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.rotate(.5);
          ctx.strokeStyle = accent + '88';
          ctx.lineWidth = 1;
          for (let ray = 0; ray < 12; ray++) {
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 260); ctx.stroke();
            ctx.rotate(Math.PI / 6);
          }
          ctx.fillStyle = accent;
          ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
          ctx.restore();

          ctx.fillStyle = 'rgba(231,243,255,.72)';
          ctx.font = '500 21px monospace';
          ctx.fillText(String(index + 1).padStart(2, '0') + ' / ' + String(project.code || 'PROJECT').toUpperCase(), 62, 82);
          ctx.fillStyle = accent;
          ctx.fillRect(62, 126, 72, 4);

          const words = project.name.split(/\s+/);
          ctx.fillStyle = '#f2f7fc';
          ctx.font = '700 68px Manrope, sans-serif';
          let line = '';
          let y = 620;
          for (const word of words) {
            const candidate = line ? line + ' ' + word : word;
            if (ctx.measureText(candidate).width > 700 && line) {
              ctx.fillText(line, 62, y);
              y += 82;
              line = word;
            } else line = candidate;
          }
          if (line) ctx.fillText(line, 62, y);

          ctx.fillStyle = accent;
          ctx.font = '500 21px monospace';
          ctx.fillText(project.category.toUpperCase(), 62, 890);
          ctx.fillStyle = 'rgba(220,234,247,.76)';
          ctx.font = '400 24px Manrope, sans-serif';
          const descriptionWords = project.description.split(/\s+/);
          let descLine = '';
          let descY = 948;
          for (const word of descriptionWords) {
            const candidate = descLine ? descLine + ' ' + word : word;
            if (ctx.measureText(candidate).width > 700 && descLine && descY < 1060) {
              ctx.fillText(descLine, 62, descY);
              descY += 34;
              descLine = word;
            } else descLine = candidate;
          }
          if (descLine && descY < 1080) ctx.fillText(descLine, 62, descY);
          ctx.fillStyle = 'rgba(220,235,250,.4)';
          ctx.font = '500 16px monospace';
          ctx.fillText('ZHARIA  /  PROJECT ARCHIVE', 62, 1090);

          const texture = new THREE.CanvasTexture(artwork);
          texture.colorSpace = THREE.SRGBColorSpace;
          texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
          return texture;
        };

        const cardShape = roundedShape(2.75, 3.72, .16);
        const frameGeometry = new THREE.ExtrudeGeometry(cardShape, {
          depth: .12, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: .035, bevelThickness: .035,
        });
        frameGeometry.center();
        const frontGeometry = new THREE.ShapeGeometry(roundedShape(2.68, 3.65, .13), 8);
        const hitTargets = [];

        projects.forEach((project, index) => {
          const card = new THREE.Group();
          const [base, accent] = palettes[index % palettes.length];
          const frame = new THREE.Mesh(frameGeometry, new THREE.MeshStandardMaterial({
            color: new THREE.Color(base), metalness: .72, roughness: .26,
            emissive: new THREE.Color(accent), emissiveIntensity: .12,
          }));
          card.add(frame);

          const front = new THREE.Mesh(frontGeometry, new THREE.MeshStandardMaterial({
            map: makeArtwork(project, index), roughness: .48, metalness: .08,
          }));
          front.position.z = .095;
          front.userData.projectIndex = index;
          card.add(front);
          hitTargets.push(front);

          const back = new THREE.Mesh(new THREE.PlaneGeometry(2.68, 3.65), new THREE.MeshStandardMaterial({
            color: new THREE.Color(base), metalness: .7, roughness: .3, side: THREE.DoubleSide,
          }));
          back.position.z = -.095;
          card.add(back);

          const edgeGlow = new THREE.LineSegments(
            new THREE.EdgesGeometry(frontGeometry),
            new THREE.LineBasicMaterial({ color: new THREE.Color(accent), transparent: true, opacity: .65 })
          );
          edgeGlow.position.z = .105;
          card.add(edgeGlow);
          card.userData.index = index;
          card.userData.transitionStart = performance.now();
          card.userData.fromX = 0;
          card.userData.fromY = 0;
          card.userData.fromZ = -8;
          card.userData.fromScale = .2;
          card.position.set(0, 0, -8);
          card.scale.setScalar(.2);
          gallery.add(card);
          cards.push(card);
        });

        // A quiet orbital instrument behind the cards gives the gallery depth without competing with the work.
        const orbitMaterial = new THREE.MeshBasicMaterial({ color: 0x4b91c8, transparent: true, opacity: .24 });
        const orbitA = new THREE.Mesh(new THREE.TorusGeometry(4.55, .008, 6, 180), orbitMaterial);
        orbitA.rotation.x = Math.PI * .5;
        orbitA.rotation.z = -.18;
        orbitA.position.z = -2.8;
        gallery.add(orbitA);
        const orbitB = new THREE.Mesh(new THREE.TorusGeometry(5.2, .006, 6, 180), new THREE.MeshBasicMaterial({ color: 0x4275b8, transparent: true, opacity: .18 }));
        orbitB.rotation.x = Math.PI * .5;
        orbitB.rotation.z = .24;
        orbitB.position.z = -3.4;
        gallery.add(orbitB);

        const starPositions = [];
        for (let i = 0; i < 260; i++) {
          starPositions.push((Math.random() - .5) * 15, (Math.random() - .5) * 8, -5 - Math.random() * 7);
        }
        const starGeometry = new THREE.BufferGeometry();
        starGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
        const stars = new THREE.Points(starGeometry, new THREE.PointsMaterial({
          color: 0x8fcaff, size: .022, transparent: true, opacity: .65, sizeAttenuation: true,
        }));
        gallery.add(stars);

        raycaster = new THREE.Raycaster();
        pointer = new THREE.Vector2();
        const getRelative = (index) => {
          let offset = index - selected;
          if (offset > projects.length / 2) offset -= projects.length;
          if (offset < -projects.length / 2) offset += projects.length;
          return offset;
        };

        const resize = () => {
          const rect = canvas.getBoundingClientRect();
          const width = Math.max(1, rect.width);
          const height = Math.max(1, rect.height);
          renderer.setSize(width, height, false);
          camera.aspect = width / height;
          camera.position.z = width < 560 ? 12.3 : 10.8;
          camera.updateProjectionMatrix();
        };
        observer = new ResizeObserver(resize);
        observer.observe(canvas);
        resize();

        const animate = (time) => {
          frame = requestAnimationFrame(animate);
          const duration = reducedMotion ? 1 : 620;
          cards.forEach((card) => {
            const offset = getRelative(card.userData.index);
            const distance = Math.abs(offset);
            const visible = distance <= 3;
            const targetX = offset === 0 ? 0 : Math.sign(offset) * (distance === 1 ? 2.35 : distance === 2 ? 4.05 : 5.25);
            const targetY = distance === 0 ? 0 : (offset % 2 ? .08 : -.08);
            const targetZ = distance === 0 ? 1.0 : distance === 1 ? -.95 : distance === 2 ? -2.6 : -4.6;
            const targetScale = distance === 0 ? 1.04 : distance === 1 ? .78 : distance === 2 ? .59 : .42;
            const targetYaw = distance === 0 ? 0 : -Math.sign(offset) * (distance === 1 ? .34 : .52);
            const elapsed = Math.min(1, (time - card.userData.transitionStart) / duration);
            const eased = 1 - Math.pow(1 - elapsed, 3);
            const smooth = (from, to) => from + (to - from) * eased;

            card.position.x = smooth(card.userData.fromX, targetX);
            card.position.y = smooth(card.userData.fromY, targetY);
            card.position.z = smooth(card.userData.fromZ, targetZ);
            const scale = smooth(card.userData.fromScale, targetScale);
            card.scale.setScalar(scale);
            card.rotation.y = targetYaw + (distance === 0 && elapsed < 1 ? Math.sin((1 - elapsed) * Math.PI) * .62 : 0);
            card.rotation.x = distance === 0 ? Math.sin(time * .0007) * .012 : 0;
            card.visible = visible;
            card.traverse((part) => {
              if (part.isMesh && part.material?.emissive) {
                part.material.emissiveIntensity = distance === 0 ? .24 + Math.sin(time * .002) * .035 : .08;
              }
            });
          });
          orbitA.rotation.z += reducedMotion ? 0 : .00018;
          orbitB.rotation.z -= reducedMotion ? 0 : .00012;
          stars.rotation.z += reducedMotion ? 0 : .000025;
          renderer.render(scene, camera);
        };
        cards.forEach((card) => { card.userData.transitionStart = performance.now() - 620; });
        frame = requestAnimationFrame(animate);

        const onPointerMove = (event) => {
          const rect = canvas.getBoundingClientRect();
          pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
          pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
          if (dragging) {
            const delta = event.clientX - dragStart;
            if (Math.abs(delta) > 24) canvas.style.cursor = 'grabbing';
            return;
          }
          raycaster.setFromCamera(pointer, camera);
          const hit = raycaster.intersectObjects(hitTargets, false)[0];
          canvas.style.cursor = hit ? 'pointer' : 'grab';
        };
        canvas.addEventListener('pointerdown', (event) => {
          dragging = true;
          dragStart = event.clientX;
          dragX = event.clientX;
          lastPointerDown = performance.now();
          canvas.setPointerCapture?.(event.pointerId);
        });
        canvas.addEventListener('pointermove', onPointerMove);
        canvas.addEventListener('pointerup', (event) => {
          if (!dragging) return;
          dragging = false;
          const delta = event.clientX - dragStart;
          if (Math.abs(delta) > 34) {
            selectProject(selected + (delta < 0 ? 1 : -1));
          } else {
            const rect = canvas.getBoundingClientRect();
            pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
            pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
            raycaster.setFromCamera(pointer, camera);
            const hit = raycaster.intersectObjects(hitTargets, false)[0];
            if (hit) selectProject(hit.object.userData.projectIndex);
          }
          canvas.style.cursor = 'grab';
        });
        canvas.addEventListener('pointercancel', () => { dragging = false; canvas.style.cursor = 'grab'; });
        canvas.addEventListener('wheel', (event) => {
          if (Math.abs(event.deltaY) > 5) {
            event.preventDefault();
            selectProject(selected + (event.deltaY > 0 ? 1 : -1));
          }
        }, { passive: false });

        root.classList.add('gallery-ready');
      } catch (error) {
        console.error('Project gallery could not initialise:', error);
        canvas.hidden = true;
        root.classList.add('gallery-fallback-mode');
      }
    }

    if (fallback) fallback.hidden = false;
    window.addEventListener('beforeunload', () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      renderer?.dispose();
      cards.forEach((card) => {
        card.traverse((part) => {
          if (part.isMesh) {
            part.geometry?.dispose();
            if (Array.isArray(part.material)) part.material.forEach((material) => material.dispose());
            else part.material?.dispose();
            part.material?.map?.dispose();
          }
        });
      });
    }, { once: true });
  }
}
