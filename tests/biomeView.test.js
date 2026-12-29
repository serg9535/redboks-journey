import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { register } from 'node:module';
import { biomeMap, TILE_SIZE } from '../src/data/maps.js';
import { getLocation } from '../src/data/locations.js';
import { generateDungeon } from '../src/data/proceduralMap.js';
import { secretPassage } from '../src/data/secrets.js';
import { getAdventure, markPetOwned, setPet, setTorch } from '../src/data/progress.js';
import { findPath } from '../src/world/pathfinding.js';
import { FogOfWar } from '../src/world/FogOfWar.js';
import { BIOME_ART, biomePlan, density, paintBiome } from '../src/world/biomePlan.js';
import { BIOMES } from '../src/data/vocab.js';
import { loadWoodland, installWoodland } from '../src/world/woodlandView.js';
import { installBiomeView, loadBiomeView } from '../src/world/biomeView.js';

register('./helpers/sceneLoader.mjs', import.meta.url);
const { WorldScene } = await import('../src/scenes/WorldScene.js');

const fixtures = [
  ['desert', 2002, [23,12,18,9,13,14,23,11]],
  ['cave',   3003, [14,19,29,28,35,34,8,13,20]],
  ['winter', 9009, [19,17,13,30,23,24,18,23]],
  ['ocean',  4004, [12,25,31,35,22,31,16,25]],
  ['robots', 5005, [12,10,21,12,27,12,11,9]],
  ['farm',   6006, [24,28,21,13,37,27,28,33]],
  ['colors', 7007, [24,20,26,16,13,8,25,15]],
  ['food', 8008, [14,25,11,14,8,17,19,25]],
  ['home', 1010, [30,16,12,29,9,23,30,14]],
  ['transport', 1052964649, [24,27,22,12,16,22,30,25,24,28]],
  ['toys', 3566293, [16,10,8,10,14,23,6,15,14,14]],
  ['clothes', 866569288, [23,15,30,19,27,33,39,24,28,20]],
  ['actions', 3133163773, [13,27,20,12,9,24,18,29]],
  ['family', 3013106532, [18,8,13,9,9,19,23,8]],
  ['feelings', 4111075191, [15,11,12,21,12,11,20,10]],
  ['body', 3029410, [14,14,22,11,6,14,24,19,18,20]],
  ['numbers', 2294451786, [15,16,16,9,9,23,12,16,15,15,16,16]],
  ['weather', 1223440372, [12,20,19,16,21,30,8,25]],
  ['bugs', 3035263, [22,30,14,11,21,8,27,28,33]],
  ['time', 3560141, [19,15,11,8,8,10,10,24,14,15]],
  ['shapes', 3391399154, [17,25,14,16,8,12,21,25]],
];

test.beforeEach(() => {
  const storage = new Map();
  globalThis.localStorage = { getItem:k=>storage.get(k)??null, setItem:(k,v)=>storage.set(k,v) };
});

function setup(key) {
  const scene = new WorldScene();
  scene.locationKey = key;
  scene.mapVariant = 0;
  scene.location = getLocation(key,0);
  const { layout, door } = secretPassage(scene.location.map.layout);
  scene.layout = layout;
  scene.doors = [{...door, magic:true, id:'secret:'+key+':0'}];
  scene.playerTile = {...scene.location.map.playerStart};
  scene.worldLayer = { add() {} };
  scene.cameras = { main: { setBackgroundColor(value) { scene.edge = value; },
    getWorldPoint(x,y) { return {x:x/2.2, y:y/2.2}; } } };
  scene.stations = [];
  scene.monsters = [];
  scene.mapBackground = scene.add.graphics();
  scene.walls = scene.add.graphics();
  scene.fog = new FogOfWar(scene, scene.worldLayer, layout, [], scene.sightRadius());
  scene.fog.reveal(scene.playerTile.col, scene.playerTile.row, true);
  const file = readFileSync('public/assets/map-2.5d/'+key+'.webp');
  assert.ok(file.length <= 64*1024);
  assert.equal(file[20] & 16,16); // VP8X alpha flag
  assert.equal(file.toString('ascii',12,16),'VP8X');
  const width = file.readUIntLE(24,3)+1, height = file.readUIntLE(27,3)+1;
  assert.deepEqual([width,height],[512,800]);
  const source = { width, height, image: {} };
  scene.textures.get = () => ({
    source:[source], has:i => i>=0 && i<20,
    get:i => ({source,cutX:i%4*128,cutY:Math.floor(i/4)*160,cutWidth:128,cutHeight:160}),
  });
  const ctx = { save(){}, restore(){}, scale(){}, putImageData(){},
    drawImage(image,x,y,w,h) {
      assert.equal(image,source.image);
      assert.ok(x>=0 && y>=0 && x+w<=width && y+h<=height);
      scene.draws++;
    } };
  scene.draws = scene.uploads = 0;
  scene.textures.createCanvas = (name,w,h) => {
    assert.deepEqual([w,h],name==='world-mist' ? [384,240] : [1152,720]);
    return {getContext:()=>ctx, setFilter(){}, imageData:{data:new Uint8ClampedArray(w*h*4)},
      refresh() { scene.uploads++; }};
  };
  scene.removed = [];
  scene.textures.remove = name => scene.removed.push(name);
  return scene;
}

for (const [key,seed,distances] of fixtures) {
  test(key+' respects the original seeds, targets, trail centres and OPEN across 32 layouts', () => {
    assert.equal(TILE_SIZE,48);
    for (let variant=0; variant<32; variant++) {
      const map = biomeMap(key,variant);
      const original = generateDungeon({seed:seed+7919*variant,monsterCount:distances.length-2});
      const secret = secretPassage(map.layout);
      const layout = secret?.layout ?? map.layout;
      const doors = secret ? [secret.door] : [];
      const plan = biomePlan(key,layout,variant,doors);
      assert.deepEqual(map,original);
      assert.deepEqual([plan.width,plan.height,density],[1536,960,.75]);
      assert.deepEqual(plan,biomePlan(key,layout,variant,doors));
      assert.deepEqual(plan.walls, layout.map((line,r) => [...line].map((cell,c) =>
        cell === '#' && !(secret?.door.col === c && secret.door.row === r))));
      const targets = [...map.monsterTiles,...map.chestTiles];
      const routes = targets.map(t => findPath(layout,map.playerStart,t));
      if (!variant) assert.deepEqual(routes.map(path => path.length),distances);
      assert.deepEqual(routes,targets.map(t => findPath(original.layout,original.playerStart,t)));
      const opened = plan.walls.map(row => row.map(w => w ? '#' : '.').join(''));
      assert.deepEqual(plan,biomePlan(key,opened,variant));
      for (const {x,y,frame,scale} of plan.props) {
        const c = Math.floor(x/48), r = Math.floor(y/48);
        assert.ok(frame>=0 && frame<20);
        if (frame>=12) continue;
        assert.ok(plan.walls[r][c]);
        // Conservatively bound all nontransparent shapes by atlas row.
        const top = y-[66,41,27][frame>>2]*scale;
        for (let row=r-1; row<=r+1; row++) for (let col=c-1; col<=c+1; col++) {
          if (opened[row]?.[col] !== '.') continue;
          const cx = col*48+24, cy = row*48+24;
          assert.ok(Math.abs(cx-x)>32*scale+11 || cy+11<top || cy-11>y+10*scale);
        }
      }
      if (!variant) {
        assert.notDeepEqual(plan.props,biomePlan(key,layout,1,doors).props);
        const render = p => paintBiome(p,new Uint8ClampedArray(p.width*p.height*4*density**2));
        const pixels = render(plan);
        assert.deepEqual(pixels,render(biomePlan(key,opened,variant)));
        opened.forEach((line,r) => [...line].forEach((ch,c) => {
          if (ch !== '.') return;
          const index = 4*((r+.5)*48*density*plan.width*density+(c+.5)*48*density);
          assert.equal(pixels[index+3],255);
          assert.ok(pixels[index+1] >= (key==='cave' ? 85 : 185));
        }));
      }
    }
  });

  test(key+' reuses inert ground and mist across pixel toggles, zoomed taps and wall replacement', () => {
    const scene = setup(key);
    const {map} = scene.location;
    const visited = scene.fog.visitedTiles();
    const before = [...scene.layout];
    scene.game.useModel = false;
    installBiomeView(scene,0);
    assert.equal(scene.uploads,0);
    const target = map.monsterTiles[0];
    const {x,y} = scene.tileCenter(target);
    for (const enabled of [true,false,true]) {
      scene.game.useModel = enabled;
      scene.events.emit('postupdate');
      assert.equal(scene.images.length,2);
      const [ground,mist] = scene.images;
      assert.equal(mist.texture.key,'world-mist');
      assert.equal(mist.visible,enabled);
      assert.equal(mist.input,undefined);
      assert.deepEqual([mist.displayWidth,mist.displayHeight],[1536,960]);
      assert.equal(ground.visible,enabled);
      assert.equal(ground.input,undefined);
      assert.deepEqual([ground.displayWidth,ground.displayHeight],[1536,960]);
      assert.equal(scene.mapBackground.visible,!enabled);
      assert.equal(scene.walls.visible,!enabled);
      assert.equal(scene.fog.graphics.visible,!enabled);
      assert.deepEqual(scene.fog.visitedTiles(),visited);
      assert.deepEqual(scene.layout,before);
      assert.deepEqual(scene.playerTile,map.playerStart);
      scene.handleTapMove({x:x*2.2,y:y*2.2});
      assert.deepEqual(scene.pendingPath,findPath(before,map.playerStart,target));
    }
    const draws = scene.draws;
    assert.ok(draws>0);
    const [door] = scene.doors;
    const {treasure} = secretPassage(map.layout);
    assert.equal(findPath(scene.layout,map.playerStart,treasure),null);
    scene.doorGfx = [scene.drawDoor(door)];
    scene.showToast = () => {};
    scene.tryDoor(door,true);
    scene.events.emit('postupdate');
    assert.ok(findPath(scene.layout,map.playerStart,treasure));
    assert.equal(scene.walls.visible,false);
    assert.equal(scene.draws,draws);
    assert.equal(scene.uploads,2);
    scene.events.emit('shutdown');
    assert.equal(scene.events.listenerCount('postupdate'),0);
    assert.deepEqual(scene.removed.sort(),['biome-ground','world-mist']);
  });

  test(key+' saves identical steps, patrols and explored cells when switching art mid-walk', () => {
    function walk(switchStyle) {
      const scene = setup(key);
      const {map} = scene.location;
      scene.game.useModel = false;
      installBiomeView(scene,0);
      Object.assign(scene, { defeatedSprites:[], incomingMonsterTiles:{}, characterScales:{player:1,monster:1},
        portals:[], treasures:[], pickables:[], npcs:[], plots:[], furnitureActions:[], walkTurns:0,
        chests:map.chestTiles.map(tile=>({tile})), player:scene.add.image(0,0,'redbok_00'),
        playerShadow:scene.add.ellipse(), time:{addEvent(){}},
      });
      const graphics = scene.add.graphics;
      scene.add.graphics = () => Object.assign(graphics(), {fillPoints(){return this;}, strokePoints(){return this;}});
      scene.createMonsters(map,false);
      assert.ok(scene.monsters[2].marker);
      const initial = scene.monsterPositions();
      scene.tweens.addCounter = config => config.onUpdate({getValue:()=>1});
      const states = [];
      scene.tweens.add = ({targets,x,y,onComplete}) => {
        if (targets === scene.player && switchStyle) {
          scene.game.useModel = !scene.game.useModel;
          scene.events.emit('postupdate');
        }
        targets.setPosition(x,y);
        onComplete?.();
      };
      for (const tile of findPath(scene.layout,map.playerStart,map.monsterTiles[0]).slice(0,2)) {
        scene.attemptMove(tile.col-scene.playerTile.col,tile.row-scene.playerTile.row);
        const saved = getAdventure();
        assert.deepEqual(saved.playerTile,tile);
        assert.deepEqual(saved.visitedTiles,scene.fog.visitedTiles());
        states.push(saved);
      }
      assert.notDeepEqual(states[1].monsterTiles,initial);
      scene.events.emit('shutdown');
      return states;
    }
    assert.deepEqual(walk(true),walk(false));
  });
}

test('cave retains radii, memory and unseen cells in both styles', () => {
  const scene = setup('cave');
  const fog = scene.fog;
  installBiomeView(scene,0);
  markPetOwned('chick');
  for (const [torch,pet,radius] of [[false,null,1],[false,'chick',2],[true,null,3],[true,'chick',4]]) {
    if (torch) setTorch();
    setPet(pet);
    fog.radius = scene.sightRadius();
    assert.equal(fog.radius,radius);
    fog.reveal(8,10,true);
    for (const enabled of [false,true]) {
      scene.game.useModel = enabled;
      scene.events.emit('postupdate');
      assert.equal(fog.visible.size,(radius*2+1)**2);
      assert.equal(fog.tiles[10][8+radius].alpha,0);
      assert.equal(fog.tiles[10][8+radius+1].alpha,.9);
      assert.equal(fog.tiles[10][27].alpha,.5);
      assert.equal(fog.graphics.visible,!enabled);
      assert.equal(scene.images[1].visible,enabled);
    }
  }
  scene.events.emit('shutdown');
});

test('other locations, missing atlases and incomplete sheets keep the original map', () => {
  for (const locationKey of ['forest','village','redbok_house','redbok_kitchen','redbok_playroom','arena']) {
    loadBiomeView({locationKey});
    installBiomeView({locationKey});
  }
  const scene = setup('winter');
  scene.textures.exists = () => false;
  installBiomeView(scene);
  scene.textures.exists = () => true;
  scene.textures.get = () => ({has:i=>i<19});
  installBiomeView(scene);
  assert.equal(scene.events.listenerCount('postupdate'),0);
  assert.equal(scene.mapBackground.visible,true);
  assert.equal(scene.walls.visible,true);
  assert.equal(scene.uploads,0);
});

test('new model maps retain exact sight, memory and collision at every cell along a route', () => {
  for (const [key] of fixtures.filter(([name])=>name!=='cave')) {
    const scene = setup(key);
    const {fog,layout,location:{map}} = scene;
    const original = secretPassage(map.layout).layout;
    const visited = new Set();
    assert.equal(fog.radius,2);
    scene.game.useModel = true;
    installBiomeView(scene,0);
    for (const {col,row} of [map.playerStart,...findPath(original,map.playerStart,map.monsterTiles[0])]) {
      fog.reveal(col,row,true);
      const visible = new Set();
      original.forEach((line,r) => [...line].forEach((_,c) => {
        if (Math.max(Math.abs(c-col),Math.abs(r-row)) <= 2) {
          visible.add(c+','+r);
          visited.add(c+','+r);
        }
      }));
      for (const enabled of [false,true]) {
        scene.game.useModel = enabled;
        scene.events.emit('postupdate');
        assert.deepEqual(fog.visible,visible);
        assert.deepEqual(new Set(fog.visitedTiles().map(pair=>pair.join())),visited);
        assert.deepEqual(scene.layout,original);
        assert.equal(scene.layout,layout);
        fog.tiles.forEach((line,r) => line.forEach((tile,c) => {
          const id = c+','+r;
          assert.equal(tile.alpha,visible.has(id) ? 0 : visited.has(id) ? .5 : .9);
        }));
      }
    }
    scene.events.emit('shutdown');
  }
});

test('all 22 battle locations request exactly their own atlas and retain pixel fallback', () => {
  const keys = fixtures.map(([key])=>key).sort();
  assert.equal(keys.length,21);
  assert.deepEqual(Object.keys(BIOME_ART).sort(),keys);
  assert.deepEqual(Object.keys(BIOMES).sort(),['forest',...keys].sort());
  const files = new Set();
  for (const locationKey of ['forest',...keys]) {
    const calls = [];
    const scene = new WorldScene();
    scene.locationKey = locationKey;
    scene.textures.exists = () => false;
    scene.load = {setBaseURL(url){assert.equal(url,'/');}, spritesheet(...args){calls.push(args);}};
    loadWoodland(scene);
    loadBiomeView(scene);
    const forest = locationKey==='forest';
    const url = 'assets/map-2.5d/'+(forest?'woodland':locationKey)+'.webp';
    assert.deepEqual(calls,[[forest?'map-woodland':'map-biome-'+locationKey, url,
      forest?{frameWidth:192,frameHeight:240}:{frameWidth:128,frameHeight:160}]]);
    files.add(readFileSync('public/'+url).toString('base64'));
    scene.mapBackground = scene.add.graphics();
    scene.walls = scene.add.graphics();
    scene.fog = {graphics:scene.add.graphics()};
    scene.game.useModel = true;
    installWoodland(scene,0);
    installBiomeView(scene,0);
    assert.ok(scene.mapBackground.visible && scene.walls.visible && scene.fog.graphics.visible);
    assert.equal(scene.events.listenerCount('postupdate'),0);
  }
  assert.equal(files.size,22);
});

test('battle returns reuse the current atlas and changing islands releases only old biome sheets', () => {
  const live = new Set(['map-biome-home','map-biome-food','world-mist','home_00']);
  const textures = { exists:key=>live.has(key), remove:key=>live.delete(key) };
  loadBiomeView({locationKey:'food', textures});
  assert.deepEqual([...live],['map-biome-food','world-mist','home_00']);
});

test('unavailable terrain canvas does not disable original walls or fog', () => {
  const scene = setup('desert');
  scene.textures.createCanvas = () => null;
  installBiomeView(scene,0);
  scene.events.emit('postupdate');
  assert.ok(scene.mapBackground.visible && scene.walls.visible && scene.fog.graphics.visible);
  assert.equal(scene.images.length,0);
  scene.events.emit('shutdown');
  assert.deepEqual(scene.removed,[]);
});
