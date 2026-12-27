// Pack original Blender frames in one 1792 × 2016 lossless WebP. No resampling.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const base = 'docs/2.5d/hero-v02';
const read = file => JSON.parse(readFileSync(base+'/'+file,'utf8'));
const { size, field, baseField, clips, frames, stepMs } = read('motion.json');
const poses = {...frames, ...read('battle/reactions.json')};
const names = Object.keys(poses);
if (names.length!==72 || size!==224 || names.some(n=>!/^[a-z0-9-]+$/.test(n))) throw Error('Unexpected Redbok frames');
const files = names.map(name => "file '../"+base+(frames[name]?'/frames/':'/battle/')+name+".png'");
mkdirSync('raw',{recursive:true});
writeFileSync('raw/redbok-sheet.txt',files.join('\n')+'\n');
execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','concat','-safe','0','-i','raw/redbok-sheet.txt',
  '-vf','format=rgba,tile=8x9','-frames:v','1','-c:v','libwebp','-lossless','1','-compression_level','5','public/assets/redbok-v02.webp']);
const sockets = Object.fromEntries(names.map((name,i)=>[name,[i,...poses[name].hat.map(n=>Number(n.toFixed(5)))]]));
writeFileSync('src/data/redbokMotion.json', JSON.stringify({
  size, field, baseField, stepMs, floor:frames['front-rest-0'].feet[0][1], clips, sockets
})+'\n');
