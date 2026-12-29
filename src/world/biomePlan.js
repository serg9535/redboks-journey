import { TILE_SIZE as T } from '../data/maps.js';
import { sample } from './woodlandPlan.js';

// The colour stops cross a raised bank, a thin lip, the foot of the wall,
// then the trail. The same relief has different materials in each location.
export const BIOME_ART = {
  feelings:  { edge: 0x663060, colors: [0x90366b, 0xc35b90, 0xffc7ac, 0x984470, 0x692d60, 0xc994b3, 0xffdbc4, 0xfff0cd] },
  body:      { edge: 0x28556e, colors: [0x30728f, 0x41a1be, 0x98f0dd, 0x33879f, 0x27516f, 0x78b9cd, 0xcef4ed, 0xedffed] },
  numbers:   { edge: 0x34447d, colors: [0x425da5, 0x5984c0, 0x97e7ff, 0x456caa, 0x2c436f, 0x98b6cc, 0xf3e0bb, 0xfff3cf] },
  weather:   { edge: 0x405b98, colors: [0x4e74b4, 0x63a0df, 0xccf2ff, 0x518ace, 0x315794, 0x95c8f6, 0xd6f3ff, 0xfffdec] },
  bugs:      { edge: 0x274e3e, colors: [0x35703f, 0x629936, 0xb7df55, 0x567034, 0x394e2b, 0xb7af56, 0xe6e88a, 0xfbf7bf] },
  time:      { edge: 0x322968, colors: [0x41326b, 0x684c98, 0xe3b186, 0x784e8d, 0x432f70, 0xb988ba, 0xf4d6c1, 0xffebc4] },
  shapes:    { edge: 0x853b35, colors: [0xb55135, 0xdf7a4f, 0xffc862, 0xa9422a, 0x842f29, 0xf69c69, 0xffd9a7, 0xfff0c6] },
  food:      { edge: 0x884330, colors: [0xb84d36, 0xe68047, 0xffda78, 0xb9563c, 0x8f462e, 0xf79c54, 0xffdd8e, 0xffe9ac] },
  home:      { edge: 0x694054, colors: [0x8b4551, 0xc57154, 0xffd487, 0x904932, 0x743d30, 0xd78b58, 0xfdd99e, 0xfff1c7] },
  transport: { edge: 0x234565, colors: [0x324e66, 0x507998, 0x9ed7df, 0x315175, 0x253c58, 0x82a2b5, 0xbed8d9, 0xe4efe8] },
  toys:      { edge: 0x5d468d, colors: [0x584eab, 0x8876d9, 0xe9bbff, 0x8156aa, 0x613c94, 0xc891d6, 0xffe0ec, 0xfff4de] },
  clothes:   { edge: 0x84355d, colors: [0x973866, 0xdb6391, 0xffd1cf, 0x98486c, 0x763357, 0xd597ad, 0xffd3d2, 0xffe9dc] },
  actions:   { edge: 0x246257, colors: [0x1f8868, 0x4cb36a, 0xcde979, 0x488548, 0x305d46, 0xd7954c, 0xffd481, 0xffe49b] },
  family:    { edge: 0x79404c, colors: [0x84434a, 0xb65f65, 0xffc184, 0x9d494b, 0x753442, 0xd99165, 0xffdca6, 0xffeabd] },
  desert: { edge: 0x743c32, colors: [0xd87545, 0xf39b50, 0xffc270, 0xb35935, 0x98472e, 0xe7a55c, 0xffda8b, 0xffdf9a] },
  cave:   { edge: 0x19152f, colors: [0x262241, 0x403465, 0x7262a1, 0x29234a, 0x18152c, 0x403c69, 0x635e90, 0x706b9c] },
  winter: { edge: 0x345785, colors: [0x538abb, 0x81badc, 0xedfcff, 0x62a0d4, 0x315e99, 0x85bce5, 0xceeaff, 0xeffaff] },
  ocean:  { edge: 0x154564, colors: [0x176687, 0x219ca6, 0x97ffdf, 0x167791, 0x165577, 0x51bfc9, 0x96ebe1, 0xcdf9db] },
  farm:   { edge: 0x44583b, colors: [0x688743, 0x99b941, 0xd7e973, 0x8c6339, 0x67452e, 0xd39651, 0xf8d486, 0xffe6a3] },
  robots: { edge: 0x203550, colors: [0x344263, 0x50688a, 0x8df5f4, 0x2d4565, 0x172b44, 0x6894b1, 0xb9d7e5, 0xd7e7ec] },
  colors: { edge: 0x563879, colors: [0x8462bd, 0xb482db, 0xffcdf3, 0x9356ad, 0x633f95, 0xcb92d0, 0xffdae5, 0xfff0e2] },
};

export const density = .75;
const size = T * density;

export function biomePlan(key, layout, variant, doors = []) {
  // Reserve OPEN in both states. The door itself stays a WorldScene graphic.
  const walls = layout.map(line => [...line].map(cell => cell === '#'));
  for (const { col, row } of doors) walls[row][col] = false;
  const wall = (c, r) => walls[r]?.[c] ?? true;
  const props = [], strokes = [];
  walls.forEach((line, r) => line.forEach((blocked, c) => {
    const pick = channel => sample(c, r, variant, 32 + channel);
    const x = (c + .5) * T, y = (r + .5) * T;
    if (!blocked) {
      const edges = [[1,0],[-1,0],[0,1],[0,-1]].filter(([dc, dr]) => wall(c + dc, r + dr));
      if (pick(7) < .59) {
        const shift = edges.length ? 6 : 25;
        strokes.push({ x: x + (pick(8)-.5)*shift, y: y + (pick(9)-.5)*shift,
          frame: 16 + Math.floor(pick(10)*4), scale: .49 + (edges.length ? .22 : .54)*pick(11) });
      }
      // Only a few tiny flecks along the verge. No tokens on routes or goals.
      if (!edges.length || pick(1) > .53) return;
      const [dx, dy] = edges[Math.floor(pick(2) * edges.length)];
      const offset = (pick(3) - .5) * 23;
      props.push({ x: x + dx*20 + dy*offset, y: y + dy*20 + dx*offset + 2,
        frame: 12 + Math.floor(pick(4)*4), scale: .58 + .25*pick(5) });
      return;
    }
    const above = !wall(c,r-1) || !wall(c-1,r-1) || !wall(c+1,r-1);
    const side = !wall(c-1,r) || !wall(c+1,r);
    const below = !wall(c,r+1);
    if (pick(0) > (above || side || below ? .68 : .83)) return;
    // The top silhouette of a tall tree can overlap another bank, never
    // a path. Leave the south-facing cliff visible below the contact point.
    const tall = !above && r > 0 && pick(1) < .57;
    const group = tall ? 0 : pick(2) < .54 ? 4 : 8;
    const scale = (side || above ? .73 : .91) + .17*pick(3);
    props.push({
      x: x + (pick(4)-.5) * (side ? 4 : 15),
      y: y + (above ? 13 : below ? 5 : 6 + pick(5)*9),
      frame: group + Math.floor(pick(6)*4), scale,
    });
  }));
  props.sort((a,b) => a.y - b.y);
  return { key, walls, props: strokes.concat(props), width: walls[0].length*T, height: walls.length*T };
}

// Quarter-unit lookup keeps a bright rim smooth at low resolution.
const precision = 4;
const midpoint = T/2 * precision;
function gradient(colors) {
  const stops = [-24, -10, -5, -3, 0, 3, 12, 24];
  const lut = new Uint8ClampedArray((2*midpoint+1)*3);
  for (let i=1; i<stops.length; i++) {
    for (let d=stops[i-1]; d<=stops[i]; d+=1/precision) {
      const t = (d-stops[i-1]) / (stops[i]-stops[i-1]);
      for (let channel=0; channel<3; channel++) {
        const shift = (2-channel)*8;
        const a = (colors[i-1] >> shift) & 255, b = (colors[i] >> shift) & 255;
        lut[(d*precision+midpoint)*3+channel] = a + t*(b-a);
      }
    }
  }
  return lut;
}

// Signed distance near a rounded edge. Only sixteen distinct neighbourhoods
// per quadrant. Interpolate the four nearest cells, with a shorter rounding
// radius than half a tile so even a one-cell bend has a broad, bright centre.
function makeCorners() {
  const half = size/2;
  return Array.from({ length: 32 }, (_, bits) => {
    const field = new Float32Array(half*half);
    const a = bits & 1, b = (bits >> 1) & 1, c = (bits >> 2) & 1, d = (bits >> 3) & 1;
    for (let y=0; y<half; y++) for (let x=0; x<half; x++) {
      const u = Math.max(0, .5-(x+.5)/26), v = Math.max(0, .5-(y+.5)/26);
      const blend = (a+(b-a)*u)*(1-v) + (c+(d-c)*u)*v;
      const distance = (.5-blend)*T;
      // Foreshorten the south-facing edge in proportion to its slope,
      // including across the join between two different corner masks.
      const slope = bits & 16 ? Math.max(0, (a-c)*(1-u)+(b-d)*u) : 0;
      field[y*half+x] = distance + slope*Math.max(0, Math.min(-distance*.65, (18+distance)*.85));
    }
    return field;
  });
}

export function paintBiome(plan, pixels) {
  const { walls, key, props } = plan;
  const w = plan.width*density, h = plan.height*density;
  const colors = gradient(BIOME_ART[key].colors);
  const corners = makeCorners();
  const wall = (c,r) => walls[r]?.[c] ?? true;
  const half = size/2;
  // Keep the original double precision. Compute grain shifts per column
  // and wind drift per row instead of repeating them across the texture.
  const wave = Float64Array.from({length:w}, (_, x) => Math.sin(x*.117) + 1.4*Math.sin(x*.039));
  const light = Float64Array.from({length:w+h*2}, (_, i) => 6*Math.sin(i*.027) + 3*Math.sin(i*.063));
  const ripple = Float64Array.from({length:h+64}, (_, i) => Math.sin(i*.49)*(key === 'desert' ? 3 : 1));
  const shift = Int8Array.from(wave, value => Math.round(value*2));
  const breeze = Float64Array.from({length:h}, (_, y) => Math.cos(y*.14) + .55*Math.sin(y*.32));
  for (let r=0; r<walls.length; r++) for (let c=0; c<walls[r].length; c++) {
    const blocked = walls[r][c];
    for (const dx of [-1,1]) for (const dy of [-1,1]) {
      const bits = +blocked + 2*wall(c+dx,r) + 4*wall(c,r+dy) + 8*wall(c+dx,r+dy);
      const field = corners[bits + (dy === 1 ? 16 : 0)];
      const start = c*size + (dx < 0 ? 0 : size-1);
      for (let j=0; j<half; j++) {
        const y = r*size + (dy < 0 ? j : size-1-j);
        const drift = breeze[y];
        for (let i=0; i<half; i++) {
          const x = start-dx*i;
          const wind = wave[x] + drift;
          const d = field[j*half+i] + wind*.63;
          const index = 3*Math.max(0, Math.min(2*midpoint, Math.round(d*precision)+midpoint));
          const sun = light[x+2*y] + wind*1.6 + ripple[y+32+shift[x]];
          const k = (y*w+x)*4;
          pixels[k] = colors[index]+sun;
          pixels[k+1] = colors[index+1]+sun;
          pixels[k+2] = colors[index+2]+sun*.8;
          pixels[k+3] = 255;
        }
      }
    }
  }

  function tint(cx,cy,rx,ry,red,green,blue) {
    for (let j=Math.max(0,Math.floor((cy-ry)*density)); j<Math.min(h,(cy+ry)*density); j++) {
      const dy = (j/density-cy)/ry;
      for (let i=Math.max(0,Math.floor((cx-rx)*density)); i<Math.min(w,(cx+rx)*density); i++) {
        const dx = (i/density-cx)/rx;
        const falloff = 1-dx*dx-dy*dy;
        if (falloff <= 0) continue;
        const k = (j*w+i)*4, strength = falloff*falloff;
        pixels[k] += red*strength;
        pixels[k+1] += green*strength;
        pixels[k+2] += blue*strength;
      }
    }
  }
  for (const {x,y,scale:s,frame} of props) {
    if (frame >= 12) continue;
    if (key === 'cave' && frame%4 < 3 && frame < 10) {
      tint(x,y-8*s,42*s,31*s,6,36,55);
    }
    if (frame < 8) tint(x+13*s,y+3*s,32*s,14*s,-46,-34,-22);
    tint(x,y,24*s,9*s,-72,-58,-40);
  }
  return pixels;
}
