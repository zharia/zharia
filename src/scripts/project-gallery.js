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
  const fallback = root.querySelector('.project-gallery-fallback');

  let projects = [];
  try { projects = JSON.parse(dataNode?.textContent || '[]'); } catch { projects = []; }

  if (stage && projects.length) {
    let selected = 0;
    let pointerStart = null;
    const cards = [];
    const palettes = [
      ['#153b5c','#74c4ff'],['#123e4a','#70d4df'],['#28345f','#a5b5ff'],
      ['#24415a','#8dc4ff'],['#1b3154','#9eb8ff'],['#25334c','#a6b5ff'],
      ['#3b285e','#c19cff'],['#30264e','#d0a8ff'],['#4b3b25','#dfc18a'],
      ['#17483f','#82dfb6'],['#4a2d35','#e5aaa5'],['#3c3541','#e6b6a2'],
      ['#16443f','#83dfb6'],['#30365a','#b0bdff'],
    ];
    const make = (tag, className, parent) => {
      const el = document.createElement(tag);
      el.className = className;
      parent.append(el);
      return el;
    };

    projects.forEach((project, index) => {
      const card = make('button','gallery-project-card',stage);
      card.type = 'button';
      card.setAttribute('aria-label', 'Select project ' + (index + 1) + ': ' + project.name);
      card.dataset.projectIndex = String(index);
      const [base, accent] = palettes[index % palettes.length];
      card.style.setProperty('--card-base',base);
      card.style.setProperty('--card-accent',accent);
      const art = make('span','gallery-card-art',card);
      const orbit = make('span','gallery-card-orbit',art);
      orbit.setAttribute('aria-hidden','true');
      const grid = make('span','gallery-card-grid',art);
      grid.setAttribute('aria-hidden','true');
      const indexLabel = make('span','gallery-card-index',card);
      indexLabel.textContent = String(index + 1).padStart(2,'0') + ' / ' + String(projects.length).padStart(2,'0');
      const name = make('span','gallery-card-name',card);
      name.textContent = project.name;
      const category = make('span','gallery-card-category',card);
      category.textContent = project.category.toUpperCase();
      const mark = make('span','gallery-card-mark',card);
      mark.textContent = 'ZHARIA  /  PROJECT ARCHIVE';
      card.addEventListener('click', () => select(index));
      cards.push(card);
    });

    const relative = (index) => {
      let offset = index - selected;
      if (offset > projects.length / 2) offset -= projects.length;
      if (offset < -projects.length / 2) offset += projects.length;
      return offset;
    };

    function render() {
      const project = projects[selected];
      titleNode.textContent = project.name;
      categoryNode.textContent = project.category.toUpperCase();
      descriptionNode.textContent = project.description;
      linkNode.href = project.href;
      countNode.textContent = String(selected + 1).padStart(2,'0') + ' / ' + String(projects.length).padStart(2,'0');
      cards.forEach((card,index) => {
        const offset = relative(index);
        const distance = Math.abs(offset);
        card.classList.toggle('is-current',offset === 0);
        card.classList.toggle('is-visible',distance <= 3);
        card.style.setProperty('--offset',String(offset));
        card.style.setProperty('--distance',String(distance));
        const spacing = window.innerWidth < 680 ? 112 : 178;
        const scale = offset === 0 ? 1 : distance === 1 ? .82 : distance === 2 ? .66 : .52;
        const yaw = offset === 0 ? 0 : -Math.sign(offset) * (distance === 1 ? 17 : 25);
        card.style.transform = `translate(calc(-50% + ${offset * spacing}px), -50%) scale(${scale}) rotateY(${yaw}deg)`;
        card.style.zIndex = String(20 - distance);
        card.setAttribute('aria-pressed',String(offset === 0));
      });
      root.querySelectorAll('[data-gallery-index]').forEach((el) => {
        const active = Number(el.dataset.galleryIndex) === selected;
        el.classList.toggle('is-active',active);
        if (active) el.setAttribute('aria-current','true');
        else el.removeAttribute('aria-current');
      });
    }

    function select(index) {
      selected = (index + projects.length) % projects.length;
      render();
    }

    previous?.addEventListener('click',(event) => { event.preventDefault(); select(selected - 1); });
    next?.addEventListener('click',(event) => { event.preventDefault(); select(selected + 1); });
    root.addEventListener('keydown',(event) => {
      if (event.key === 'ArrowLeft') { event.preventDefault(); select(selected - 1); }
      if (event.key === 'ArrowRight') { event.preventDefault(); select(selected + 1); }
    });
    root.querySelectorAll('[data-gallery-index]').forEach((el) => {
      el.addEventListener('click',(event) => {
        event.preventDefault();
        select(Number(el.dataset.galleryIndex));
      });
    });
    stage.addEventListener('pointerdown',(event) => {
      pointerStart = event.clientX;
      stage.setPointerCapture?.(event.pointerId);
    });
    stage.addEventListener('pointerup',(event) => {
      if (pointerStart === null) return;
      const delta = event.clientX - pointerStart;
      pointerStart = null;
      if (Math.abs(delta) > 35) select(selected + (delta < 0 ? 1 : -1));
    });
    stage.addEventListener('pointercancel',() => { pointerStart = null; });
    stage.addEventListener('wheel',(event) => {
      if (Math.abs(event.deltaY) > 5 || Math.abs(event.deltaX) > 5) {
        event.preventDefault();
        select(selected + ((event.deltaY || event.deltaX) > 0 ? 1 : -1));
      }
    },{passive:false});

    render();
    root.classList.add('gallery-ready');
    if (fallback) fallback.hidden = false;
  }
}
