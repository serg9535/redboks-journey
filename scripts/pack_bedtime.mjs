// From game/ after build_bedtime.py. Keep the original .blend and source mockup outside the shipped game.
import { readFileSync, mkdirSync, copyFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const source = process.argv[2];
if (!source) throw Error('Pass the folder rendered by build_bedtime.py');
const docs = 'docs/2.5d';
const dest = 'public/assets/bedtime';
const mockup = readFileSync(join(docs,'mockups/Redbok.html'),'utf8');
const clips = [...mockup.matchAll(/data:audio\/wav;base64,([A-Za-z0-9+/=]+)/g)];
if (clips.length !== 11) throw Error('Unexpected story voice list');
mkdirSync(dest, {recursive:true});
for (const part of ['room','bed','quilt','lamp','dark','stand','book','open','sprout','asleep']) {
  copyFileSync(join(source,part+'.png'),join(dest,part+'.png'));
}
for (const frame of ['front-rest-0','front-rest-2','front-blink','wave-0','wave-1','wave-2','wave-3','wave-4']) {
  copyFileSync(join(docs,'hero-v02/frames',frame+'.png'),join(dest,frame+'.png'));
}
const names = ['find-book','tuck-in','lights-out','night','book','bed','lamp','redbok','sprout','find-lamp','find-bed'];
for (const [i,name] of names.entries()) {
  const wav = Buffer.from(clips[i][1],'base64');
  if (wav.toString('ascii',0,4)!=='RIFF' || wav.toString('ascii',8,12)!=='WAVE') throw Error(name);
  writeFileSync(join(dest,name+'.wav'),wav);
}
