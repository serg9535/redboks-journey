import { TILE_SIZE as T } from '../data/maps.js';
import { sample } from './woodlandPlan.js';

// The colour stops cross a raised bank, a thin lip, the foot of the wall,
// then the trail. The same relief has different materials in each location.
export const BIOME_ART = {
  desert: { edge: 0x743c32, colors: [0xd87545, 0xf39b50, 0xffc270, 0xb35935, 0x98472e, 0xe7a55c, 0xffda8b, 0xffdf9a] },
  cave:   { edge: 0x19152f, colors: [0x262241, 0x403465, 0x7262a1, 0x29234a, 0x18152c, 0x403c69, 0x635e90, 0x706b9c] },
  winter: { edge: 0x345785, colors: [0x538abb, 0x81badc, 0xedfcff, 0x62a0d4, 0x315e99, 0x85bce5, 0xceeaff, 0xeffaff] },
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
  const wave = Array.from({length:w}, (_, x) => Math.sin(x*.117) + 1.4*Math.sin(x*.039));
  const light = Array.from({length:w+h*2}, (_, i) => 6*Math.sin(i*.027) + 3*Math.sin(i*.063));
  const ripple = Array.from({length:h+64}, (_, i) => Math.sin(i*.49));
  walls.forEach((line, r) => line.forEach((blocked, c) => {
    for (const dx of [-1,1]) for (const dy of [-1,1]) {
      const bits = +blocked + 2*wall(c+dx,r) + 4*wall(c,r+dy) + 8*wall(c+dx,r+dy);
      const field = corners[bits + (dy === 1 ? 16 : 0)];
      for (let j=0; j<half; j++) {
        const y = r*size + (dy < 0 ? j : size-1-j);
        const drift = Math.cos(y*.14) + .55*Math.sin(y*.32);
        for (let i=0; i<half; i++) {
          const x = c*size + (dx < 0 ? i : size-1-i);
          const wind = wave[x] + drift;
          const d = field[j*half+i] + wind*.63;
          const index = 3*Math.max(0, Math.min(2*midpoint, Math.round(d*precision)+midpoint));
          const grain = ripple[y+32+Math.round(wave[x]*2)];
          const sun = light[x+2*y] + wind*1.6 + grain*(key === 'desert' ? 3 : 1);
          const k = (y*w+x)*4;
          pixels[k] = colors[index]+sun;
          pixels[k+1] = colors[index+1]+sun;
          pixels[k+2] = colors[index+2]+sun*.8;
          pixels[k+3] = 255;
        }
      }
    }
  }));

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
