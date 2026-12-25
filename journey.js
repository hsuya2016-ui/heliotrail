(() => {
  const sun = {
    name: 'Sun',
    title: 'The Sun',
    type: 'Our star',
    distance: 'Center of the solar system',
    color: '#ffc181',
    fact: 'Our journey begins at the star that gives the solar system its light and holds it together with gravity.',
  };
  const stops = [sun, ...worlds];
  const journey = document.querySelector('.journey');
  const stage = journey.querySelector('.journey-stage');
  const visual = stage.querySelector('.journey-visual');
  const modelLayer = stage.querySelector('.journey-models');
  const starfield = stage.querySelector('.starfield');
  const category = stage.querySelector('.journey-category');
  const title = stage.querySelector('.journey-name');
  const fact = stage.querySelector('.journey-fact');
  const distance = stage.querySelector('.journey-distance');
  const stopList = stage.querySelector('.journey-stops');
  const previous = stage.querySelector('.journey-prev');
  const next = stage.querySelector('.journey-next');
  const hint = stage.querySelector('.journey-hint');
  const announcement = stage.querySelector('.journey-announcement');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let selected = -1;
  let frame = 0;
  let stepHeight = 0;
  let visualWidth = 0;
  let visualHeight = 0;
  let measured = false;

  function createStars() {
    const stars = document.createDocumentFragment();
    let seed = 117;
    function random() {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    for (let index = 0; index < 110; index++) {
      const star = document.createElement('i');
      star.style.left = random() * 100 + '%';
      star.style.top = random() * 100 + '%';
      star.style.opacity = .18 + random() * .57;
      star.style.setProperty('--star-size', 1 + random() * 1.25 + 'px');
      stars.append(star);
    }
    starfield.replaceChildren(stars);
  }

  stage.querySelectorAll('.orbit-lines i').forEach((orbit, index) => {
    orbit.style.setProperty('--orbit', index);
  });
  createStars();

  const models = stops.map((world, index) => {
    const figure = document.createElement('figure');
    figure.className = index === 0 ? 'journey-model sun' : 'journey-model planet';
    if (index > 0) {
      const size = Math.min(1, .4 + world.size / 72);
      figure.style.setProperty('--diameter', Math.round(505 * size) + 'px');
      figure.style.setProperty('--height-limit', Math.round(58 * size) + 'svh');
      figure.hidden = true;
    }
    const canvas = document.createElement('canvas');
    figure.append(canvas);
    modelLayer.append(figure);
    return { figure, canvas, world };
  });

  function jump(index) {
    const name = stops[index].title ?? stops[index].name;
    announcement.textContent = name;
    window.scrollTo({
      top: window.scrollY + journey.getBoundingClientRect().top + stepHeight * index,
      behavior: reducedMotion.matches ? 'instant' : 'smooth',
    });
  }

  const buttons = stops.map((world, index) => {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.title = world.title ?? world.name;
    button.setAttribute('aria-label', button.title);
    button.addEventListener('click', () => jump(index));
    item.append(button);
    stopList.append(item);
    return button;
  });

  function showDetails(index) {
    if (selected === index) return;
    selected = index;
    const world = stops[index];
    const name = world.title ?? world.name;
    const following = stops[index + 1];
    const nextName = next.querySelector('span');

    stage.style.setProperty('--journey-accent', world.color);
    category.textContent = world.type;
    title.textContent = name;
    fact.textContent = world.fact;
    distance.querySelector('span').textContent = index === 0 ? 'Starting point' : 'Average distance from the Sun';
    distance.querySelector('strong').textContent = world.distance;
    visual.setAttribute('aria-label', 'Simplified 3D model of ' + name);
    buttons.forEach((button, position) => {
      if (index === position) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
      button.toggleAttribute('data-visited', position < index);
    });
    previous.disabled = index === 0;
    next.firstChild.textContent = following ? 'Next ' : 'Explore models';
    nextName.textContent = following?.name ?? '';
    nextName.hidden = !following;
    hint.textContent = following ? 'Swipe up or scroll to travel outward' : 'End of tour';
  }

  const clamp = (value) => Math.max(0, Math.min(1, value));
  const ease = (value) => value * value * (3 - 2 * value);

  function drawModel(model, opacity, scale, travel, drift = 0) {
    const { figure, canvas, world } = model;
    figure.hidden = opacity <= 0;
    if (figure.hidden) return;

    figure.style.opacity = opacity;
    figure.style.setProperty('--scale', scale);
    figure.style.setProperty('--travel', travel + 'px');
    figure.style.setProperty('--drift', drift + 'px');
    const pixels = Math.min(840, Math.max(1, Math.round(figure.offsetWidth * Math.min(devicePixelRatio, 2))));
    if (canvas.width === pixels && canvas.height === pixels) return;
    canvas.width = canvas.height = pixels;
    const yaw = world.name === 'Earth' ? .13 : -.13;
    const pitch = world.name === 'Saturn' ? .48 : .19;
    window.worldModel.draw(canvas, world.name, yaw, pitch);
  }

  function render() {
    frame = 0;
    if (!measured) {
      stepHeight = stage.offsetHeight;
      visualWidth = visual.clientWidth;
      visualHeight = visual.clientHeight;
      measured = true;
    }
    if (!stepHeight) return;

    const progress = Math.min(stops.length - 1, Math.max(0, -journey.getBoundingClientRect().top / stepHeight));
    const index = Math.round(progress);
    const position = reducedMotion.matches ? index : progress;
    const pullback = ease(clamp(position / .85));
    showDetails(index);

    drawModel(models[0], 1 - .17 * pullback, 1 - .86 * pullback, -visualHeight * .34 * pullback, -visualWidth * .2 * pullback);

    for (let stop = 1; stop < stops.length; stop++) {
      const offset = stop - position;
      const opacity = ease(clamp(1 - Math.abs(offset) / (stop === 1 && offset > 0 ? .64 : .82)));
      drawModel(models[stop], opacity, 1 - .24 * Math.abs(offset), offset * visualHeight * .18);
    }
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(render);
  }

  previous.addEventListener('click', () => jump(Math.max(0, selected - 1)));
  next.addEventListener('click', () => {
    if (selected < stops.length - 1) {
      jump(selected + 1);
      return;
    }
    document.querySelector('#explorer').scrollIntoView({ behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  });
  window.addEventListener('scroll', schedule, { passive: true });
  reducedMotion.addEventListener('change', schedule);
  new ResizeObserver(() => {
    measured = false;
    schedule();
  }).observe(stage);

  journey.style.minHeight = 'calc(var(--stop-height) * ' + stops.length + ')';
  journey.dataset.ready = '';
  render();
})();
