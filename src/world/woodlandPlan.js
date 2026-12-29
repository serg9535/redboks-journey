import { TILE_SIZE as T } from '../data/maps.js';

// The renderer consumes the final layout (including OPEN). It never advances
// the dungeon RNG. Moving actors and fog have no bearing on the planting plan.
export function sample(col, row, variant, channel) {
  let n = Math.imul(col + 1, 374761393) ^ Math.imul(row + 1, 668265263)
    ^ Math.imul(variant, 7919) ^ Math.imul(channel + 1, 1000003);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

export const frameSize = { width: 192, height: 240 };
export const contact = 104;
export const groundScale = 2;
export const footDepth = (foot, height) => 2.1 + 1.5 * foot / height;

export function woodlandPlan(layout, variant, doors = []) {
  const width = layout[0].length*T, height = layout.length*T;
  const wall = (c, r) => layout[r]?.[c] === '#' && !doors.some(d => d.col === c && d.row === r);
  const props = [], flecks = [], light = [];
  layout.forEach((line, r) => {
    for (let c = 0; c < line.length; c++) {
      const pick = k => sample(c, r, variant, k);
      const cx = (c+.5)*T, cy = (r+.5)*T;
      if (!wall(c,r)) {
        if (pick(6)<.36) light.push({x:cx+pick(7)*32-16, y:cy+pick(8)*30-15, size:.5+pick(9)});
        // Keep the entire central strip of corridors clear. Scatter only on
        // the verge facing the blocked neighbour, never over a junction.
        const edges = [[-1,0],[1,0],[0,1],[0,-1]].filter(([x,y]) => wall(c+x,r+y));
        if (edges.length && pick(1) < .76) {
          const [dx,dy] = edges[Math.floor(pick(2)*edges.length)];
          const shift = (pick(3)-.5)*23;
          flecks.push({x:cx+dx*20+dy*shift, y:cy+dy*20+dx*shift,
            frame:16+Math.floor(pick(4)*8), scale:.75+pick(5)*.45});
        } else if (!edges.length && pick(2)<.29) {
          flecks.push({x:cx+18,y:cy+16,frame:pick(5)<.5 ? 21 : 23,scale:.7});
        }
        continue;
      }
      const openAbove = r > 0 && !wall(c,r-1);
      const corner = r > 0 && ((!wall(c-1,r-1) && c>0) || (!wall(c+1,r-1) && c+1<line.length));
      const side = !wall(c-1,r) || !wall(c+1,r);
      const nearPath = side || corner || openAbove || !wall(c,r+1);
      const tree = pick(1) < (openAbove ? .29 : nearPath ? .51 : .86);
      const frame = tree ? Math.floor(pick(2)*8) : 8+Math.floor(pick(2)*8);
      // The tallest canopy may project over other walls. Along the south bank
      // use saplings, leaving at least 30 of the 48 path units unobstructed.
      const scale = tree
        ? (openAbove ? .48 : corner || side ? .68 : .86) + pick(3)*.14
        : .78+pick(3)*.22;
      const x = cx + (pick(4)-.5)*(side ? 4 : 12);
      const y = cy + (openAbove ? 14 : 4+pick(5)*12);
      props.push({x,y,frame,scale,depth:footDepth(y,height),col:c,row:r,
        fringe:openAbove || corner || side});
    }
  });
  return { width, height, props, flecks, light, wall };
}

// The upper edge of a sapling can brush the feet of someone just behind it.
// Use the interpolated position, including on a diagonal approach to a bend.
export function foliageAlpha(prop, actors) {
  let alpha = 1;
  for (const {x,y,halfWidth} of actors) {
    if (y >= prop.y) continue;
    const dx = Math.abs(x-prop.x) - halfWidth - (prop.frame < 8 ? 39 : 28)*prop.scale;
    const dy = prop.y-y-(prop.frame < 8 ? 90 : prop.frame < 12 ? 40 : 26)*prop.scale;
    alpha = Math.min(alpha, .28+.72*Math.min(1, Math.max(0, dx+8, dy+6)/13));
  }
  return alpha;
}

const mix = (a,b,t) => a+(b-a)*t;
const ramp = t => Math.max(0, Math.min(1,t));
const ease = t => t*t*(3-2*t);

// Low-frequency light and a continuous bank across tile boundaries. The field
// is sampled once on entry, at half resolution, never on a frame tick.
export function paintGround(plan, pixels) {
  const {width,height,wall,props} = plan;
  const size = T/groundScale, stride = width/groundScale;
  const wave = Array.from({length:stride}, (_,x) => Math.sin(x*.109)+1.6*Math.sin(x*.038));
  // A soft square kernel rounds both convex and concave corners. Reuse each
  // neighbourhood stencil instead of blurring the full map or generating tiles.
  const stencils = new Map();
  function stencil(c,r) {
    let mask = 0;
    for (let dy=-1; dy<=1; dy++) for (let dx=-1; dx<=1; dx++) {
      mask = mask*2 + Number(wall(c+dx,r+dy));
    }
    if (stencils.has(mask)) return stencils.get(mask);
    const field = new Float32Array(size*size);
    for (let j=0; j<size; j++) for (let i=0; i<size; i++) {
      const dx = i<size/2 ? -1 : 1, dy = j<size/2 ? -1 : 1;
      const u = Math.abs(i+.5-size/2)/size;
      const v = Math.abs(j+.5-size/2)/size;
      const a = mix(+wall(c,r),+wall(c+dx,r),u);
      const b = mix(+wall(c,r+dy),+wall(c+dx,r+dy),u);
      field[j*size+i] = (0.5-mix(a,b,v))*size;
    }
    stencils.set(mask,field);
    return field;
  }
  for (let r=0; r<height/T; r++) {
    for (let c=0; c<width/T; c++) {
      const field = stencil(c,r);
      for (let j=0; j<size; j++) {
        const y = r*size+j;
        for (let i=0; i<size; i++) {
          const x = c*size+i;
          const drift = wave[x]+Math.cos(y*.14)+Math.sin(y*.31+x*.27)*.58;
          const d = field[j*size+i]+drift*.94;
          const moss = ease(ramp((d+12)/12));
          const sand = ease(ramp((d+1)/10));
          const sun = 6*Math.sin(.033*x+.052*y)+2*drift+4*Math.sin(y*.083-x*.046);
          const k = (y*stride+x)*4;
          pixels[k] = mix(71+93*moss,237,sand)+sun;
          pixels[k+1] = mix(110+77*moss,206,sand)+sun;
          pixels[k+2] = mix(54+23*moss,154,sand)+sun*.72;
          pixels[k+3] = 255;
        }
      }
    }
  }
  function shade(x,y,rx,ry,strength) {
    for (let j=Math.max(0,Math.floor((y-ry)/groundScale)); j<Math.min(height,y+ry)/groundScale; j++) {
      for (let i=Math.max(0,Math.floor((x-rx)/groundScale)); i<Math.min(width,x+rx)/groundScale; i++) {
        const v = 1-((i*groundScale-x)/rx)**2-((j*groundScale-y)/ry)**2;
        if (v<=0) continue;
        const k = (j*stride+i)*4;
        const mul = 1-strength*v*v;
        pixels[k]*=mul;
        pixels[k+1]*=mul;
        pixels[k+2]*=mul;
      }
    }
  }
  for (const {x,y,size} of plan.light) {
    shade(x,y,30*size,16*size,-.075);
    shade(x+14,y-11,13*size,7*size,-.12);
    shade(x-20,y+3,8*size,5*size,-.17);
    shade(x-13,y+8,5*size,3*size,-.2);
  }
  for (const {x,y,frame,scale:s} of props) {
    if (frame<8) shade(x+15*s,y+3,45*s,22*s,.27);
    shade(x,y,34*s,11*s,.51);
  }
  return pixels;
}
