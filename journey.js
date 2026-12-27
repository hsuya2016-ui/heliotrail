(() => {
  const select = selector => document.querySelector(selector);
  const bodies = [{
    name: 'Sun', type: 'Our star', color: '#ffb568',
    fact: 'The sunlight on your face left the Sun about eight minutes ago. Deep inside our star, hydrogen atoms fuse to form helium, releasing the energy that lights our world.'
  }, ...worlds];
  const overview = {
    name: 'The Solar System', type: 'Orbital map', color: '#ffbd82',
    fact: 'Eight planets and the dwarf planet Pluto circle the Sun. Tap a world to visit it again. Sizes and distances are simplified.'
  };
  const stops = [...bodies, overview];
  const missions = [
    ['Parker Solar Probe','parker-solar-probe'], ['MESSENGER','messenger'],
    ['Magellan','magellan'], ['Landsat','landsat'], ['Perseverance','mars-2020-perseverance'],
    ['Juno','juno'], ['Cassini','cassini'], ['Voyager','voyager'],
    ['Voyager','voyager'], ['New Horizons','new-horizons']
  ];
  const stage = select('.stage');
  const main = select('main');
  const models = select('#models');
  const map = select('#map');
  const dialog = select('dialog');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const yaw = bodies.map(body => body.name === 'Earth' ? .13 : -.13);
  const activeCanvas = document.createElement('canvas');
  models.append(activeCanvas);
  let selected = -1;
  let frame;
  let drag;
  let dirty = true;

  function draw(canvas, index, pixels) {
    if (canvas.width !== pixels || canvas.height !== pixels) canvas.width = canvas.height = pixels;
    const name = bodies[index].name;
    window.worldModel.draw(canvas, name, yaw[index], name === 'Saturn' ? Math.PI / 2 : 0);
  }

  function jump(index) {
    const target = Math.max(0, Math.min(stops.length - 1, index));
    window.scrollTo({top: stage.getBoundingClientRect().height * target,
      behavior: reduce.matches || Math.abs(selected - target) > 1 ? 'instant' : 'smooth'});
  }

  main.style.height = stops.length * 100 + 'dvh';
  const buttons = stops.map((body, index) => {
    const stop = document.createElement('div');
    stop.className = 'stop';
    stop.style.setProperty('--index',index);
    stop.id = body.name.toLowerCase().replaceAll(' ','-');
    main.append(stop);
    select('.progress').append(document.createElement('i'));
    const button = document.createElement('button');
    button.textContent = body.name === 'Sun' ? 'The Sun' : body.name;
    button.onclick = () => { dialog.close(); jump(index); };
    select('nav').append(button);
    if (body === overview) return button;
    const canvas = document.createElement('canvas');
    draw(canvas,index,96);
    button.append(canvas);
    const radius = index ? 8 + 5 * index : 0;
    const angle = [0,-1.1,2.2,.27,-2.55,1.25,-.64,2.96,-1.85,.67][index];
    if (index) {
      const orbit = document.createElement('i');
      orbit.style.width = radius * 2 + '%';
      map.prepend(orbit);
    }
    const point = document.createElement('button');
    point.setAttribute('aria-label',body.name);
    point.title = body.name;
    point.style.left = 50 + radius * Math.cos(angle) + '%';
    point.style.top = 50 + radius * Math.sin(angle) + '%';
    point.style.setProperty('--light',body.color);
    point.style.setProperty('--size', [100,36,50,55,42,88,100,62,58,33][index] + '%');
    const icon = document.createElement('canvas');
    draw(icon,index,96);
    point.append(icon);
    point.onclick = () => jump(index);
    map.append(point);
    return button;
  });

  const back = select('#back');
  const next = select('#next');
  const article = select('article');
  const [guide, mission] = document.querySelectorAll('.links a');
  function show(index) {
    selected = index;
    dirty = true;
    drag = null;
    const body = stops[index];
    const end = body === overview;
    stage.classList.toggle('sun',index === 0);
    stage.classList.toggle('overview',end);
    document.documentElement.style.setProperty('--accent', body.color);
    models.hidden = end;
    map.hidden = !end;
    select('.arc').hidden = end;
    models.setAttribute('aria-label',body.name + ' · drag horizontally to rotate');
    select('.type').textContent = body.type;
    select('h1').textContent = index === 0 ? 'The Sun' : body.name;
    select('p').textContent = body.fact;
    const slug = end ? 'solar-system' : index === 9 ? 'dwarf-planets/pluto' : body.name.toLowerCase();
    guide.href = 'https://science.nasa.gov/' + slug + '/';
    guide.textContent = end ? 'NASA Solar System' : 'NASA Science';
    mission.href = end ? 'https://eyes.nasa.gov/apps/solar-system/' : 'https://science.nasa.gov/mission/' + missions[index][1] + '/';
    mission.textContent = end ? 'NASA’s Eyes' : missions[index][0];
    back.textContent = index ? stops[index-1].name : 'Orbit map';
    back.setAttribute('aria-label',back.textContent);
    next.textContent = end ? 'Start over' : index === 9 ? 'Orbit map' : stops[index+1].name;
    buttons.forEach((button, i) => {
      if (i === index) button.setAttribute('aria-current','step');
      else button.removeAttribute('aria-current');
      select('.progress').children[i].classList.toggle('on',i === index);
    });
  }

  function render() {
    frame = 0;
    const progress = Math.max(0,Math.min(bodies.length,scrollY / stage.getBoundingClientRect().height));
    const index = Math.round(progress);
    if (selected !== index) show(index);
    const delta = reduce.matches ? 0 : progress - index;
    const fraction = Math.abs(delta) * 2;
    const ease = fraction * fraction * (3 - 2 * fraction);
    const end = index === bodies.length;
    const zoom = end ? 1 + ease * 2.8 : delta > 0 ? 1 + ease * 1.2 : 1 - ease * .74;
    const image = end ? map : models;
    image.style.setProperty('--zoom',zoom);
    image.style.opacity = Math.min(1,(1-fraction)*3);
    article.style.opacity = Math.min(1,(1-fraction)*2.2);
    article.style.transform = 'translateY(' + (-delta * 56) + 'px)';
    if (!end && dirty) {
      draw(activeCanvas,index,Math.min(1400,Math.ceil(activeCanvas.offsetWidth * Math.min(2,devicePixelRatio))));
      dirty = false;
    }
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(render);
  }
  function resize() {
    const stars = select('#stars');
    const width = stars.width = stage.clientWidth * 2;
    const height = stars.height = stage.clientHeight * 2;
    const ctx = stars.getContext('2d');
    let seed = 41;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let i=0;i<width*height/5600;i++) {
      const x = random()*width, y = random()*height;
      ctx.fillStyle = 'rgba(255,240,218,' + (.14 + random()*.59) + ')';
      ctx.beginPath();
      ctx.arc(x,y,.55 + random()*1.35,0,Math.PI*2);
      ctx.fill();
      if (i % 45 === 0) {
        ctx.fillRect(x-6,y-.55,12,1.1);
        ctx.fillRect(x-.55,y-6,1.1,12);
      }
    }
    dirty = true;
    schedule();
  }

  models.onpointerdown = event => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = {id:event.pointerId,x:event.clientX};
    models.setPointerCapture(event.pointerId);
  };
  models.onpointermove = event => {
    if (drag?.id !== event.pointerId) return;
    yaw[selected] += (event.clientX - drag.x) * .003;
    drag.x = event.clientX;
    dirty = true;
    schedule();
  };
  models.onlostpointercapture = () => { drag = null; };
  models.onkeydown = event => {
    if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    yaw[selected] += event.key === 'ArrowLeft' ? -.08 : .08;
    dirty = true;
    schedule();
  };
  select('#menu').onclick = () => dialog.showModal();
  back.onclick = () => jump(selected ? selected - 1 : bodies.length);
  next.onclick = () => jump(selected === bodies.length ? 0 : selected + 1);
  addEventListener('scroll',schedule,{passive:true});
  reduce.addEventListener('change',schedule);
  new ResizeObserver(resize).observe(stage);
  render();
})();
