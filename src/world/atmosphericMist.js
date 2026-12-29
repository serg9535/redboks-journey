import { TILE_SIZE } from '../data/maps.js';
import { sample } from './woodlandPlan.js';

export const TEXELS = 12;
const MIST = 'world-mist';
// FogOfWar uses 0 / .5 / .9. Scale the last stop to full opacity.
const UNSEEN = .9;
const MEMORY = .5 / UNSEEN;
// Shadow, scattered light, and the reach of the wisps in tile units.
const skies = {
  feelings:  [[102, 48, 96], [255, 213, 182], 1],
  body:      [[40, 85, 110], [198, 255, 234], 1],
  numbers:   [[52, 68, 125], [252, 235, 179], 1],
  weather:   [[64, 91, 152], [233, 246, 255], 1],
  bugs:      [[39, 78, 62], [226, 247, 143], 1],
  time:      [[50, 41, 104], [255, 206, 153], 1],
  shapes:    [[133, 59, 53], [255, 223, 172], 1],
  food:      [[136, 67, 48], [255, 241, 185], 1],
  home:      [[105, 64, 84], [255, 233, 192], 1],
  transport: [[35, 69, 101], [206, 243, 255], 1],
  toys:      [[93, 70, 141], [239, 226, 255], 1],
  clothes:   [[132, 53, 93], [255, 222, 224], 1],
  actions:   [[36, 98, 87], [214, 255, 181], 1],
  family:    [[121, 64, 76], [255, 231, 204], 1],
  forest: [[39, 72, 83], [226, 243, 211], 1],
  desert: [[134, 78, 70], [255, 232, 175], .96],
  winter: [[65, 103, 151], [243, 253, 255], 1],
  cave:   [[9, 8, 24], [61, 58, 103], .68],
  ocean:  [[14, 69, 108], [173, 255, 233], 1],
  farm:   [[69, 86, 59], [255, 241, 175], 1],
  robots: [[33, 39, 77], [173, 234, 255], 1],
  colors: [[85, 54, 133], [255, 222, 235], 1],
};
const clamp = t => Math.max(0, Math.min(1, t));
const smooth = t => t*t*(3-2*t);
const mix = (a,b,t) => a+(b-a)*t;

function noise(x, y, seed, channel) {
  const c = Math.floor(x), r = Math.floor(y);
  const u = smooth(x-c), v = smooth(y-r);
  return mix(
    mix(sample(c,r,seed,channel), sample(c+1,r,seed,channel), u),
    mix(sample(c,r+1,seed,channel), sample(c+1,r+1,seed,channel), u), v);
}

// World-anchored, independent of the dungeon RNG. Bend the smaller banks
// around the larger ones, with a shallower vertical scale like drifting vapour.
function cloud(x, y, seed) {
  const drift = noise(x*.73, y*.91, seed, 51);
  const u = x + drift*.68, v = y*1.35 + drift*.49;
  return .41*noise(x*.36, y*.52, seed, 52) + .32*noise(u, v, seed, 53)
    + .19*noise(u*2.1, v*2.1, seed, 54) + .08*noise(u*4.3, v*4.3, seed, 55);
}

// Noise is independent of palette, sight and exploration. Keep only the last
// immutable plane (90 KiB) for re-entry after battles. Never cache fog or RGBA.
let lastClouds;
function cloudPlane(width, height, variant) {
  if (lastClouds?.width === width && lastClouds.height === height && lastClouds.variant === variant) {
    return lastClouds.data;
  }
  const data = new Uint8Array(width*height);
  for (let y=0; y<height; y++) for (let x=0; x<width; x++) {
    data[y*width+x] = Math.round(255*cloud((x+.5)/TEXELS, (y+.5)/TEXELS, variant));
  }
  lastClouds = {width,height,variant,data};
  return data;
}

// Only pull denser fog into clearer cells. At a shared edge both texels
// must carry the higher opacity, even when the GPU samples between them.
function veil(a, b, c, left, right) {
  return b + Math.max(0, (a-b)*left, (c-b)*right);
}

// Integrate a triangular blur over the five cells around each texel.
// A broad penumbra rounds corners. Contract it for the tiny unlit cave.
function kernel(range) {
  const tail = d => .5*clamp(1-d/range)**2;
  return Array.from({length:TEXELS}, (_,x) => {
    const t = (x+.5)/TEXELS;
    return [tail(1+t), tail(t)-tail(1+t), 1-tail(t)-tail(1-t), tail(1-t)-tail(2-t), tail(2-t)];
  });
}

export function createMistField(key, variant, fog, pixels) {
  const [shade, sun, reach] = skies[key];
  const {tiles} = fog;
  const rows = tiles.length, cols = tiles[0].length;
  const width = cols*TEXELS, height = rows*TEXELS;
  const clouds = cloudPlane(width,height,variant);
  // In wholly unexplored neighbourhoods both blur channels are one.
  // Only scattered light varies, with exactly 256 possible input values.
  const bank = new Uint8ClampedArray(256*3);
  for (let i=0; i<256; i++) {
    const light = clamp(.37 + .95*(i/255-.5));
    for (let k=0; k<3; k++) bank[i*3+k] = mix(shade[k],sun[k],light);
  }
  const previous = new Float64Array(rows*cols).fill(-1);
  const dirty = new Set();
  function density(c,r) {
    const alpha = tiles[Math.max(0,Math.min(rows-1,r))][Math.max(0,Math.min(cols-1,c))].alpha;
    return clamp(alpha/UNSEEN);
  }
  const span = reach*.54*(TEXELS-1);
  const edge = Array.from({length:TEXELS}, (_,x) => smooth(clamp(1-x/span)));
  let weights, radius;
  const cells = new Float64Array(25);
  const memory = new Float64Array(5*TEXELS);
  const unknown = new Float64Array(5*TEXELS);
  function paint(c,r) {
    // Separate memory from deep fog so rounding the opening does not
    // turn an explored trail opaque. Reuse horizontal sums for all rows.
    let opaque = true;
    for (let j=0; j<5; j++) for (let i=0; i<5; i++) {
      const value = density(c+i-2,r+j-2);
      cells[j*5+i] = value;
      if (value !== 1) opaque = false;
    }
    if (opaque) {
      for (let y=0; y<TEXELS; y++) for (let x=0; x<TEXELS; x++) {
        const p = (r*TEXELS+y)*width + c*TEXELS+x, color = clouds[p]*3;
        pixels[p*4] = bank[color];
        pixels[p*4+1] = bank[color+1];
        pixels[p*4+2] = bank[color+2];
        pixels[p*4+3] = 255;
      }
      return;
    }
    for (let j=0; j<5; j++) {
      for (let x=0; x<TEXELS; x++) {
        let m = 0, u = 0;
        for (let i=0; i<5; i++) {
          const value = cells[j*5+i];
          m += weights[x][i]*clamp(value/MEMORY);
          u += weights[x][i]*clamp((value-MEMORY)/(1-MEMORY));
        }
        memory[x*5+j] = m;
        unknown[x*5+j] = u;
      }
    }
    for (let y=0; y<TEXELS; y++) for (let x=0; x<TEXELS; x++) {
      const p = (r*TEXELS+y)*width + c*TEXELS+x;
      const billow = clouds[p]/255;
      const left = edge[x], right = edge[TEXELS-1-x];
      const top = edge[y], bottom = edge[TEXELS-1-y];
      const floor = veil(veil(cells[6],cells[7],cells[8],left,right),
        veil(cells[11],cells[12],cells[13],left,right),
        veil(cells[16],cells[17],cells[18],left,right), top, bottom);
      let m = 0, u = 0;
      for (let i=0; i<5; i++) {
        m += weights[y][i]*memory[x*5+i];
        u += weights[y][i]*unknown[x*5+i];
      }
      const threshold = Math.max(.055, .09 - .48*(billow-.5));
      const cover = Math.max(floor, MEMORY*smooth(clamp((m-threshold)*2.12))
        + (1-MEMORY)*smooth(clamp((u-threshold)*2.12)));
      const light = clamp(.37 + .95*(billow-.5) + .58*(1-u) - .36*(m-u));
      for (let k=0; k<3; k++) pixels[p*4+k] = mix(shade[k],sun[k],light);
      pixels[p*4+3] = Math.ceil(255*cover);
    }
  }
  // A fade changes two short strips. Repaint only their two-cell halos.
  return function update() {
    dirty.clear();
    if (radius !== fog.radius) {
      radius = fog.radius;
      weights = kernel(radius === 1 ? 1.16 : 2);
      previous.fill(-1);
    }
    for (let r=0; r<rows; r++) for (let c=0; c<cols; c++) {
      const index = r*cols+c, alpha = tiles[r][c].alpha;
      if (previous[index] === alpha) continue;
      previous[index] = alpha;
      for (let y=Math.max(0,r-2); y<=Math.min(rows-1,r+2); y++) {
        for (let x=Math.max(0,c-2); x<=Math.min(cols-1,c+2); x++) dirty.add(y*cols+x);
      }
    }
    for (const index of dirty) paint(index%cols, Math.floor(index/cols));
    return dirty.size;
  };
}

// Called only by a validated model map. The original Graphics continues
// receiving every reveal so a toggle or failed upload can fall back instantly.
export function installMist(scene, linearFilter) {
  const { fog, textures } = scene;
  const w = fog.tiles[0].length, h = fog.tiles.length;
  let texture, image, update, revision, failed = false;
  scene.events.once('shutdown', () => {
    if (texture) textures.remove(MIST);
  });
  return function sync(enabled) {
    if (failed) return;
    if (!enabled) {
      image?.setVisible(false);
      fog.graphics.setVisible(true);
      return;
    }
    try {
      if (!texture) {
        texture = textures.createCanvas(MIST, w*TEXELS, h*TEXELS);
        update = createMistField(scene.locationKey, scene.mapVariant, fog, texture.imageData.data);
      }
      if (revision !== fog.revision) {
        if (update()) {
          texture.getContext().putImageData(texture.imageData,0,0);
          texture.refresh();
          // Phaser's pixelArt canvas upload can restore NEAREST.
          texture.setFilter(linearFilter);
        }
        revision = fog.revision;
      }
      if (!image) {
        image = scene.add.image(0,0,MIST).setOrigin(0).setDisplaySize(w*TILE_SIZE,h*TILE_SIZE).setDepth(5);
        scene.worldLayer.add(image);
      }
      image.setVisible(true);
      fog.graphics.setVisible(false);
    } catch (error) {
      failed = true;
      image?.setVisible(false);
      fog.graphics.setVisible(true);
      console.warn('Using tile fog after mist texture failure', error);
    }
  };
}
