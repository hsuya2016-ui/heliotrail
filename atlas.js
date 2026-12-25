const worlds = [
  { name: 'Mercury', type: 'Rocky planet', diameter: '4,879 km', distance: '57.9 million km', year: '88 days', color: '#aaa396', size: 22, fact: 'Mercury is the smallest planet and the closest to the Sun. Its cratered surface looks a lot like our Moon.' },
  { name: 'Venus', type: 'Rocky planet', diameter: '12,104 km', distance: '108.2 million km', year: '225 days', color: '#cca567', size: 28, fact: 'Venus is the hottest planet. Its thick atmosphere traps heat, making its surface hotter than Mercury’s.' },
  { name: 'Earth', type: 'Rocky planet', diameter: '12,756 km', distance: '149.6 million km', year: '365 days', color: '#719ee8', size: 30, fact: 'Our home planet is covered mostly by ocean. Earth is the only world where we know life exists.' },
  { name: 'Mars', type: 'Rocky planet', diameter: '6,792 km', distance: '228 million km', year: '687 days', color: '#d88664', size: 25, fact: 'Iron-rich dust gives Mars its rusty color. It is home to Olympus Mons, the largest volcano in the solar system.' },
  { name: 'Jupiter', type: 'Gas giant', diameter: '142,984 km', distance: '778.5 million km', year: '11.9 Earth years', color: '#d4a888', size: 39, fact: 'Jupiter is the largest planet in our solar system. Its colorful cloud bands swirl around the Great Red Spot, a storm wider than Earth.' },
  { name: 'Saturn', type: 'Gas giant', diameter: '120,536 km', distance: '1.43 billion km', year: '29.4 Earth years', color: '#ecd0a2', size: 59, fact: 'Saturn’s bright rings are made mostly of ice, with pieces ranging from tiny grains to chunks as large as mountains.' },
  { name: 'Uranus', type: 'Ice giant', diameter: '51,118 km', distance: '2.87 billion km', year: '83.7 Earth years', color: '#96cdd1', size: 33, fact: 'Uranus spins almost on its side. Methane in its atmosphere absorbs red light, giving the planet its blue-green color.' },
  { name: 'Neptune', type: 'Ice giant', diameter: '49,528 km', distance: '4.52 billion km', year: '164 Earth years', color: '#779ee6', size: 32, fact: 'Neptune is the farthest planet from the Sun. Winds in its cold atmosphere can reach more than 1,900 kilometers per hour.' },
  { name: 'Pluto', type: 'Dwarf planet', diameter: '2,376 km', distance: '5.91 billion km', year: '248 Earth years', color: '#ceb0a0', size: 20, fact: 'Pluto is a dwarf planet in the Kuiper Belt. The New Horizons spacecraft revealed a bright, heart-shaped region on its icy surface.' },
];
const byId = (id) => document.getElementById(id);
const portrait = byId('portrait');
const list = document.querySelector('.worlds');
const previous = byId('previous');
const next = byId('next');
let selected = 4;

let yaw = 0;
let pitch = 0;
let pointer = null;
let frame = 0;

function drawPortrait() {
  frame = 0;
  const scale = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.max(1, Math.round(portrait.clientWidth * scale));
  const height = Math.max(1, Math.round(portrait.clientHeight * scale));
  if (portrait.width !== width) portrait.width = width;
  if (portrait.height !== height) portrait.height = height;
  window.worldModel.draw(portrait, worlds[selected].name, yaw, pitch);
}

function schedulePortrait() {
  if (!frame) frame = requestAnimationFrame(drawPortrait);
}

function rotate(horizontal, vertical = 0) {
  yaw = (yaw + horizontal) % (Math.PI * 2);
  pitch = Math.max(-1.3, Math.min(1.3, pitch + vertical));
  schedulePortrait();
}

portrait.addEventListener('pointerdown', (event) => {
  if (!event.isPrimary || event.button !== 0) return;
  pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
  portrait.setPointerCapture(event.pointerId);
});
portrait.addEventListener('pointermove', (event) => {
  if (pointer?.id !== event.pointerId) return;
  rotate((event.clientX - pointer.x) * .012, (pointer.y - event.clientY) * .012);
  pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
});
portrait.addEventListener('lostpointercapture', () => { pointer = null; });
byId('rotate-left').addEventListener('click', () => rotate(-.35));
byId('rotate-right').addEventListener('click', () => rotate(.35));
new ResizeObserver(schedulePortrait).observe(portrait);

const buttons = worlds.map((world, index) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.setAttribute('aria-controls', 'world');
  button.style.setProperty('--thumb', world.size + 'px');
  const thumb = document.createElement('span');
  thumb.className = 'thumb';
  thumb.setAttribute('aria-hidden', 'true');
  const model = document.createElement('canvas');
  model.width = Math.max(2 * world.size, 42);
  model.height = world.name === 'Saturn' ? 60 : 2 * Math.min(37, world.size);
  window.worldModel.draw(model, world.name, .19, .43);
  thumb.append(model);
  button.append(thumb, world.name);
  button.addEventListener('click', () => show(index, true));
  list.append(button);
  return button;
});

function show(index, announce = false) {
  selected = (index + worlds.length) % worlds.length;
  const world = worlds[selected];
  document.documentElement.style.setProperty('--accent', world.color);
  buttons.forEach((button, position) => button.setAttribute('aria-pressed', String(position === selected)));
  byId('category').textContent = world.type;
  byId('name').textContent = world.name;
  byId('description').textContent = world.fact;
  byId('diameter').textContent = world.diameter;
  byId('distance').textContent = world.distance;
  byId('year').textContent = world.year;
  yaw = world.name === 'Earth' ? .13 : -.13;
  pitch = world.name === 'Saturn' ? .48 : .19;
  portrait.setAttribute('aria-label', 'Simplified 3D model of ' + world.name);
  schedulePortrait();
  if (announce) byId('announcement').textContent = world.name + '. ' + world.type + '. ' + world.fact;
}

previous.addEventListener('click', () => show(selected - 1, true));
next.addEventListener('click', () => show(selected + 1, true));
list.addEventListener('keydown', (event) => {
  const position = buttons.indexOf(event.target);
  if (position < 0 || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  const target = (position + (event.key === 'ArrowRight' ? 1 : -1) + worlds.length) % worlds.length;
  buttons[target].focus();
  show(target, true);
});
show(selected);
