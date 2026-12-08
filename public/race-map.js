import { frame, trackLength } from '../shared/track.mjs';

export function mapVisible(phase, seconds) {
  return phase === 'race' && seconds % 30 >= 20;
}

// Keep the outline and every marble in the same top-down world coordinate system.
export function mapLayout(theme) {
  const length = trackLength(theme);
  const path = Array.from({length:193}, (_, i) => frame((i / 192) * length, theme));
  const xs = path.map(p => p.x), zs = path.map(p => p.z);
  const xmin = Math.min(...xs), xmax = Math.max(...xs);
  const zmin = Math.min(...zs), zmax = Math.max(...zs);
  const scale = Math.min(124 / (xmax - xmin), 164 / (zmax - zmin));
  function point(x,z) {
    return [76 + (x - (xmin+xmax)/2)*scale, 94 + (z - (zmin+zmax)/2)*scale];
  }
  const outline = path.map(({x,z},i) => (i ? 'L' : 'M') + point(x,z).map(n=>n.toFixed(2)).join(' ')).join(' ');
  const end = path.at(-1);
  return {length, point, outline, finish:point(end.x,end.z)};
}

export function createRaceMap(svg) {
  const road = svg.querySelector('.map-line'), finish = svg.querySelector('.map-finish');
  const dots = svg.querySelector('.map-dots'), markers = new Map();
  let theme, layout, lastDraw = -Infinity;
  return function draw(snap,now,rank) {
    const show = mapVisible(snap.phase,snap.time);
    svg.style.display = show ? 'block' : 'none';
    if (!show) { lastDraw = -Infinity; return; }
    if (now - lastDraw < 40 && theme === snap.theme) return;
    lastDraw = now;
    if (theme !== snap.theme) {
      theme = snap.theme;
      layout = mapLayout(theme);
      road.setAttribute('d',layout.outline);
      finish.setAttribute('transform','translate('+layout.finish.join(' ')+')');
    }
    const visible = new Set();
    let first = true;
    for (const p of rank(snap.active)) {
      if (p.dnf || p.cleared) continue;
      visible.add(p.id);
      let dot = markers.get(p.id);
      if (!dot) {
        dot = document.createElementNS('http://www.w3.org/2000/svg','circle');
        dots.prepend(dot);
        markers.set(p.id,dot);
      }
      const center = frame(Math.max(0, Math.min(layout.length,p.s)),theme);
      const pos = p.pos && p.s >= 0 && p.s <= layout.length ? p.pos
        : {x:center.x+center.nx*p.l,z:center.z+center.nz*p.l};
      const [x,y] = layout.point(pos.x,pos.z);
      dot.setAttribute('cx',x.toFixed(2)); dot.setAttribute('cy',y.toFixed(2));
      dot.setAttribute('fill','hsl('+p.color+' 84% 55%)');
      dot.setAttribute('r',first?'3.9':'2.8');
      dot.setAttribute('stroke',first?'white':'#18232b');
      if (first && dots.lastElementChild !== dot) dots.append(dot);
      first = false;
    }
    for (const [id,dot] of markers) if (!visible.has(id)) { dot.remove(); markers.delete(id); }
  };
}
