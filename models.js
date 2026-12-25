(() => {
  const TAU = Math.PI * 2;
  const palettes = {
    Sun: ['#ff9a36', '#ffd375', '#ee6829', '#ffe5a0'],
    Mercury: ['#827e78', '#aba49a', '#56565d'],
    Venus: ['#dbad67', '#f5db9c', '#b98046'],
    Earth: ['#286fba', '#449b75', '#d0e8ed'],
    Mars: ['#ce764d', '#ea9f64', '#944536'],
    Jupiter: ['#e8c9a3', '#be8466', '#f1ddbc', '#ae5746'],
    Saturn: ['#e0c28a', '#bda16d', '#f0d7a4', '#937e68'],
    Uranus: ['#85ccd2', '#abe0df', '#72b7c0'],
    Neptune: ['#527cd0', '#7b9de6', '#4364b6'],
    Pluto: ['#ad8779', '#f1d8bc', '#76534e'],
  };

  const earthLand = [
    [[-2.75,.9],[-1.75,1.12],[-.95,.85],[-1.18,.46],[-1.55,.25],[-2.09,.5]],
    [[-1.55,.25],[-.96,.18],[-.66,-.16],[-1.15,-.98],[-1.43,-.5]],
    [[-.2,.65],[.3,.97],[1.48,1.06],[2.62,.75],[2.62,.44],[1.64,.28],[1.15,.53],[.71,.37],[.52,.61]],
    [[-.3,.58],[.52,.6],[.77,.18],[.43,-.57],[.02,-.43],[-.35,.2]],
    [[1.95,-.24],[2.64,-.43],[2.48,-.72],[1.93,-.66]],
  ];

  function inside(x, y, outline) {
    let found = false;
    for (let index = 0, last = outline.length - 1; index < outline.length; last = index++) {
      const [ax, ay] = outline[index];
      const [bx, by] = outline[last];
      if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) found = !found;
    }
    return found;
  }

  function between(low, high, seed) {
    const value = Math.sin(seed * 127.1) * 43758.5453;
    return low + (high - low) * (value - Math.floor(value));
  }

  function surfaceColor(name, lon, lat, seed) {
    const pattern = Math.sin(lon * 5 + lat * 2) * .7 + Math.sin(lon * 3 - lat * 5) * .3;
    const streak = Math.sin(lat * 18 + .32 * Math.sin(4 * lon));
    switch (name) {
      case 'Sun': {
        const granules = pattern + .45 * Math.sin(lon * 15 - lat * 11) + between(-.3, .3, seed);
        return granules > .75 ? 3 : granules > .15 ? 1 : granules < -.53 ? 2 : 0;
      }
      case 'Mercury': return between(0, 1, seed) > .85 ? 2 : Number(pattern > .18);
      case 'Venus': return streak > .36 ? 1 : streak < -.65 ? 2 : 0;
      case 'Earth':
        if (Math.abs(lat) > 1.25 || Math.sin(lon * 6 + lat * 13) + Math.cos(lon * 5 - lat * 10) > 1.72) return 2;
        return Number(earthLand.some((outline) => inside(lon + .05 * pattern, lat, outline)));
      case 'Mars': return Math.abs(lat) > 1.27 ? 1 : pattern < -.52 ? 2 : Number(pattern > .31);
      case 'Jupiter':
        if (((lon - .48) / .32) ** 2 + ((lat + .3) / .14) ** 2 < 1) return 3;
        return streak < -.38 ? 1 : streak > .52 ? 2 : 0;
      case 'Saturn': return streak > .55 ? 1 : Number(streak < -.37) * 2;
      case 'Uranus': return streak > .64 ? 1 : Number(streak < -.7) * 2;
      case 'Neptune': return streak > .55 ? 1 : Number(pattern < -.56) * 2;
      case 'Pluto': {
        const heart = ((lon + .22) / .31) ** 2 + ((lat - .09) / .25) ** 2 < 1
          || ((lon - .16) / .31) ** 2 + ((lat - .08) / .23) ** 2 < 1
          || (lat > -.46 && lat < .02 && Math.abs(lon) < .94 * (lat + .49));
        return heart ? 1 : Number(pattern < -.16) * 2;
      }
    }
  }

  function point(lon, lat) {
    const radius = Math.cos(lat);
    return [Math.sin(lon) * radius, Math.sin(lat), Math.cos(lon) * radius];
  }

  function rgb(hex) {
    return [1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16));
  }

  function createMesh(name) {
    const faces = [];
    const columns = 30;
    const rows = 18;
    const colors = palettes[name].map(rgb);
    for (let row = 0; row < rows; row++) {
      const bottom = Math.PI * (row / rows - .5);
      const top = bottom + Math.PI / rows;
      for (let column = 0; column < columns; column++) {
        const left = TAU * (column / columns - .5);
        const right = left + TAU / columns;
        const corners = [point(left, bottom), point(right, bottom), point(right, top), point(left, top)];
        const triangles = [[0, 1, 2], [0, 2, 3]];
        triangles.forEach((triangle, index) => {
          if ((row === 0 && index === 0) || (row === rows - 1 && index === 1)) return;
          const weight = index === 0 ? 1 / 3 : 2 / 3;
          const lon = left + (right - left) * (1 - weight);
          const lat = bottom + (top - bottom) * weight;
          const seed = row * columns * 2 + column * 2 + index + 1;
          faces.push({
            points: triangle.map((corner) => corners[corner]),
            normal: point(lon, lat),
            color: colors[surfaceColor(name, lon, lat, seed)],
            tint: between(.89, 1.09, seed),
          });
        });
      }
    }
    if (name === 'Saturn') {
      const bands = [[1.16, 1.37, 3], [1.37, 1.62, 2], [1.68, 1.93, 1]];
      bands.forEach(([inner, outer, color]) => {
        const ringPoint = (radius, angle) => [radius * Math.sin(angle), 0, radius * Math.cos(angle)];
        for (let section = 0; section < 64; section++) {
          const a = TAU * section / 64;
          const b = a + TAU / 64;
          faces.push({
            points: [ringPoint(inner, a), ringPoint(outer, a), ringPoint(outer, b), ringPoint(inner, b)],
            normal: [0, 1, 0],
            color: colors[color],
            tint: .95,
            ring: true,
          });
        }
      });
    }
    return faces;
  }

  const meshes = new Map();

  function draw(canvas, name, yaw, pitch) {
    const width = canvas.width;
    const height = canvas.height;
    const context = canvas.getContext('2d');
    if (!context) return;
    context.clearRect(0, 0, width, height);
    const radius = name === 'Saturn' ? Math.min(width * .237, height * .38) : Math.min(width, height) * .46;
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);

    function rotate([x, y, z]) {
      const depth = z * cy - x * sy;
      return [x * cy + z * sy, y * cp - depth * sp, y * sp + depth * cp];
    }

    if (!meshes.has(name)) meshes.set(name, createMesh(name));
    const visible = [];
    for (const face of meshes.get(name)) {
      const [x, y, z] = rotate(face.normal);
      if (z <= -.035 && !face.ring) continue;
      const points = face.points.map(rotate);
      const depth = points.reduce((sum, vertex) => sum + vertex[2], 0) / points.length;
      const light = name === 'Sun' ? .79 + .23 * Math.max(0, z)
        : face.ring ? .68 + .21 * Math.abs(y)
        : .36 + .72 * Math.max(0, -.44 * x + .52 * y + .73 * z);
      visible.push({ points, depth, color: face.color.map((value) => Math.min(255, Math.round(value * light * face.tint))) });
    }
    visible.sort((first, second) => first.depth - second.depth);
    context.lineWidth = Math.max(.8, height / 500);
    for (const { points, color } of visible) {
      context.beginPath();
      points.forEach(([x, y], index) => {
        const screenX = width / 2 + x * radius;
        const screenY = height / 2 - y * radius;
        if (index === 0) context.moveTo(screenX, screenY);
        else context.lineTo(screenX, screenY);
      });
      context.closePath();
      context.fillStyle = context.strokeStyle = 'rgb(' + color.join(',') + ')';
      context.fill();
      context.stroke();
    }
  }

  window.worldModel = { draw };
})();
