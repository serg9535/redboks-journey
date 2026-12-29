// Local CPU microbenchmark. Run with node scripts/bench_biomes.mjs.
// No Canvas, texture uploads, browser, device input, or save storage.
import { performance } from 'node:perf_hooks';
import { getLocation } from '../src/data/locations.js';
import { secretPassage } from '../src/data/secrets.js';
import { biomePlan, paintBiome, density } from '../src/world/biomePlan.js';
import { findPath } from '../src/world/pathfinding.js';
import { FogOfWar } from '../src/world/FogOfWar.js';
import { createMistField, TEXELS } from '../src/world/atmosphericMist.js';

const samples = new Map();
function time(name, fn) {
  const start = performance.now();
  const result = fn();
  const elapsed = performance.now()-start;
  if (!samples.has(name)) samples.set(name,[]);
  samples.get(name).push(elapsed);
  return result;
}

const g = {setDepth(){return g},clear(){return g},fillStyle(){return g},fillRect(){}};
const scene = {add:{graphics:()=>g},events:{once(){}},tweens:{addCounter:config=>({
  stop(){}, advance:fraction=>config.onUpdate({getValue:()=>fraction}),
})}};
const biomes = ['ocean','farm','robots','colors'];
let maxCells = 0;
for (let run=-2; run<20; run++) {
  if (run===0) samples.clear();
  const key = biomes[(run+4)%4], variant = run+2;
  const {map} = getLocation(key,variant);
  const {layout,door} = secretPassage(map.layout);
  const plan = biomePlan(key,layout,variant,[door]);
  const soil = new Uint8ClampedArray(plan.width*plan.height*4*density**2);
  time('terrain',()=>paintBiome(plan,soil));
  const fog = new FogOfWar(scene,{add(){}},layout,[],2);
  fog.reveal(map.playerStart.col,map.playerStart.row,true);
  const rgba = new Uint8ClampedArray(layout.length*layout[0].length*TEXELS*TEXELS*4);
  const update = time('cloud field',()=>createMistField(key,variant,fog,rgba));
  time('first mask',update);
  const routes = map.monsterTiles.map(t=>time('tap BFS',()=>findPath(layout,map.playerStart,t)));
  const path = routes.sort((a,b)=>b.length-a.length)[0];
  for (const tile of path.slice(0,8)) {
    fog.reveal(tile.col,tile.row);
    for (let frame=1; frame<=12; frame++) {
      fog.fade.advance(frame/12);
      maxCells = Math.max(maxCells,time('fade mask',update));
    }
  }
  time('return with memory',()=>createMistField(key,variant,fog,rgba)());
}
console.log(process.version,'max cells per fade update',maxCells);
for (const [label,ms] of samples) {
  ms.sort((a,b)=>a-b);
  const percentile = p => ms[Math.ceil(p*ms.length)-1].toFixed(3);
  console.log(label, ms.length, 'median',percentile(.5),'p95',percentile(.95),'ms');
}
