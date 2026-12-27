import { getLocation } from '../data/locations.js';
import optimizedAssets from '../data/optimizedAssets.json';
import { COLORS, textStyle } from './theme.js';
import { Button } from './widgets.js';

// Each scene owns its loader. The texture cache is shared, including tower battles.
export function loadBackground(scene, key) {
  const { background } = getLocation(key, 0);
  if (scene.textures.exists(background)) return;
  scene.load.setBaseURL(import.meta.env.BASE_URL);
  scene.load.image(background, optimizedAssets['backgrounds/'+background] ?? 'assets/backgrounds/'+background+'.png');
}

export function backgroundReady(scene, location) {
  if (scene.textures.exists(location.background)) return true;
  const {width, height} = scene.scale;
  const data = scene.sys.settings.data;
  scene.cameras.main.setBackgroundColor(COLORS.night);
  scene.add.text(width/2, height/2-65, 'Не удалось загрузить фон', textStyle(32, COLORS.cream)).setOrigin(.5);
  new Button(scene, {x:width/2, y:height/2+50, width:320, height:96, fontSize:30,
    variant:'primary', label:'Повторить', onClick:()=>scene.scene.restart(data)});
  return false;
}
