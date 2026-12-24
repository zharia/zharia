const root = document.querySelector('[data-project-gallery]');

if (root) {
  const stage = root.querySelector('[data-gallery-stage]');
  const dataNode = root.querySelector('[data-gallery-projects]');
  const titleNode = root.querySelector('[data-gallery-title]');
  const categoryNode = root.querySelector('[data-gallery-category]');
  const descriptionNode = root.querySelector('[data-gallery-description]');
  const linkNode = root.querySelector('[data-gallery-link]');
  const countNode = root.querySelector('[data-gallery-count]');
  const previous = root.querySelector('[data-gallery-previous]');
  const next = root.querySelector('[data-gallery-next]');
  let projects = [];
  try { projects = JSON.parse(dataNode?.textContent || '[]'); } catch (error) { console.error('Project gallery data could not be read.', error); }

  const cards = stage ? [...stage.querySelectorAll('[data-project-index]')] : [];
  if (stage && projects.length && cards.length === projects.length &&
      titleNode && categoryNode && descriptionNode && linkNode && countNode) {
    let selected = 0;
    let pointerStart = null;

    const relative = (index) => {
      let offset = index - selected;
      if (offset > projects.length / 2) offset -= projects.length;
      if (offset < -projects.length / 2) offset += projects.length;
      return offset;
    };

    function render() {
      const project = projects[selected];
      titleNode.textContent = project.name;
      categoryNode.textContent = (project.category || '').toUpperCase();
      descriptionNode.textContent = project.description || '';
      linkNode.href = project.href;
      countNode.textContent = String(selected + 1).padStart(2, '0') + ' / ' + String(projects.length).padStart(2, '0');
      cards.forEach((card) => {
        const index = Number(card.dataset.projectIndex);
        const offset = relative(index);
        const distance = Math.abs(offset);
        const spacing = window.innerWidth < 680 ? 112 : 178;
        const scale = offset === 0 ? 1 : distance === 1 ? .82 : distance === 2 ? .66 : .52;
        const yaw = offset === 0 ? 0 : -Math.sign(offset) * (distance === 1 ? 17 : 25);
        card.classList.toggle('is-current', offset === 0);
        card.classList.toggle('is-visible', distance <= 2);
        card.style.transform = `translate(calc(-50% + ${offset * spacing}px), -50%) scale(${scale}) rotateY(${yaw}deg)`;
        card.style.zIndex = String(20 - distance);
        card.setAttribute('aria-pressed', String(offset === 0));
      });
      root.querySelectorAll('[data-gallery-index]').forEach((el) => {
        const active = Number(el.dataset.galleryIndex) === selected;
        el.classList.toggle('is-active', active);
        if (active) el.setAttribute('aria-current', 'true');
        else el.removeAttribute('aria-current');
      });
    }

    const select = (index) => { selected = (index + projects.length) % projects.length; render(); };
    previous?.addEventListener('click', (event) => { event.preventDefault(); select(selected - 1); });
    next?.addEventListener('click', (event) => { event.preventDefault(); select(selected + 1); });
    root.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft') { event.preventDefault(); select(selected - 1); }
      if (event.key === 'ArrowRight') { event.preventDefault(); select(selected + 1); }
    });
    cards.forEach((card) => card.addEventListener('click', () => select(Number(card.dataset.projectIndex))));
    root.querySelectorAll('[data-gallery-index]').forEach((el) => el.addEventListener('click', (event) => {
      event.preventDefault();
      select(Number(el.dataset.galleryIndex));
    }));
    stage.addEventListener('pointerdown', (event) => { pointerStart = event.clientX; });
    stage.addEventListener('pointerup', (event) => {
      if (pointerStart === null) return;
      const delta = event.clientX - pointerStart;
      pointerStart = null;
      if (Math.abs(delta) > 35) select(selected + (delta < 0 ? 1 : -1));
    });
    stage.addEventListener('pointercancel', () => { pointerStart = null; });
    stage.addEventListener('wheel', (event) => {
      if (Math.abs(event.deltaY) > 5 || Math.abs(event.deltaX) > 5) {
        event.preventDefault();
        select(selected + ((event.deltaY || event.deltaX) > 0 ? 1 : -1));
      }
    }, { passive: false });
    render();
    root.classList.add('gallery-ready');
  } else {
    console.error('Project gallery enhancement skipped: required server-rendered cards or data are missing.');
  }
}
