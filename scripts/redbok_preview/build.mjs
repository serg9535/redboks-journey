// From game/: node scripts/redbok_preview/build.mjs [docs/2.5d/hero-v02]
// Self-contained walk and story album. No network or persistent storage.
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { rolldown } from 'rolldown';
import { getLocation } from '../../src/data/locations.js';

const root = process.argv[2] ?? 'docs/2.5d/hero-v02';
const read = file => readFile(file, 'utf8');
const json = async file => JSON.parse(await read(file));
const motion = await json(join(root, 'motion.json'));
const optimized = await json('src/data/optimizedAssets.json');
const images = {};
async function add(key, file) {
  const buffer = await readFile(file);
  images[key] = 'data:image/' + file.split('.').at(-1) + ';base64,' + buffer.toString('base64');
}
for (const name of Object.keys(motion.frames)) await add(name, join(root, 'frames', name+'.png'));
const forest = getLocation('forest', 0);
const original = ['redbok_00', 'redbok_01', 'redbok_02', 'redbok_03', 'redbok_10', 'redbok_back_00',
  ...[0,1,2,3].map(i => 'redbok_back_walk_0'+i), 'garden_seedling', ...forest.words.map(w => w.sprite)];
for (const key of [forest.background, ...original]) {
  const path = (key === forest.background ? 'backgrounds/' : 'sprites/') + key;
  await add(key, join('public', optimized[path] ?? 'assets/'+path+'.png'));
}

// Keep the real WorldScene and house handlers, but isolate their storage at build time.
async function offline(entry, template, data, destination) {
const bundle = await rolldown({
  input: 'scripts/redbok_preview/'+entry+'.js', external: ['phaser'],
  plugins: [{
    name: 'preview-only',
    transform(code, id) {
      if (id.endsWith('parentSettings.js')) return "export const DEV_MODE_CHANGED='developer-mode-changed';";
      if (code.includes('import.meta.env.BASE_URL')) return code.replaceAll('import.meta.env.BASE_URL', "''");
      if (/[\\/]src[\\/]data[\\/](progress|settings)\.js$/.test(id)) {
        return "import { memory as localStorage } from '../../scripts/redbok_preview/memory.js';\n"+code;
      }
    },
  }],
});
const { output } = await bundle.generate({format:'iife', globals:{phaser:'Phaser'}, minify:true});
await bundle.close();
const script = output.find(part => part.type === 'chunk').code;
if (/\blocalStorage\b/.test(script)) throw Error('Preview tried to include persistent storage');
const phaser = await read('node_modules/phaser/dist/phaser.min.js');
const license = await read('node_modules/phaser/LICENSE.md');
const html = await read('scripts/redbok_preview/'+template+'.html');
const js = '/*!\n'+license+'\n*/\n'+phaser+'\n;const previewData = '+JSON.stringify(data)+';\n'+script;
await writeFile(destination, html.replace('/* PREVIEW */', () => js.replaceAll('</script', '<\\/script')));
console.log(destination);
}

await offline('scene','page',{motion,images},join(root,'Redbok.html'));
if (!process.argv[2]) {
  const {readdir} = await import('node:fs/promises');
  const assets = {};
  for (const folder of ['bedtime','breakfast']) {
    const dir = 'public/assets/'+folder;
    for (const file of await readdir(dir)) {
      if (!/\.(wav|png)$/.test(file)) continue;
      const type = file.endsWith('.wav') ? 'audio/wav' : 'image/png';
      assets[folder+'/'+file] = 'data:'+type+';base64,'+(await readFile(join(dir,file))).toString('base64');
    }
  }
  const poses = {};
  for (const pose of ['front','left','back','right','goodnight']) {
    poses[pose]='data:image/png;base64,'+(await readFile('docs/2.5d/hero-v01/'+pose+'.png')).toString('base64');
  }
  await offline('story','story',{assets,poses},'docs/2.5d/Redbok.html');
}
