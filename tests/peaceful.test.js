import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { register } from 'node:module';
import { MAPS, TILE_SIZE } from '../src/data/maps.js';
import { getLocation } from '../src/data/locations.js';
import { addKeys, getKeys, isDoorOpen } from '../src/data/progress.js';
import { installPeacefulView } from '../src/world/peacefulView.js';
import { findPath } from '../src/world/pathfinding.js';

register('./helpers/sceneLoader.mjs', import.meta.url);
const { WorldScene } = await import('../src/scenes/WorldScene.js');

function setup(key, available=true) {
  const scene = new WorldScene();
  scene.locationKey = key;
  scene.location = getLocation(key);
  scene.layout = [...MAPS[key].layout];
  scene.worldLayer = { add(objects) { scene.layers=objects; } };
  scene.cameras = { main:{ setBackgroundColor(value) { scene.edge=value; } } };
  scene.mapBackground = scene.add.graphics().setVisible(true);
  scene.walls = scene.add.graphics().setVisible(true);
  scene.textures.exists = ()=>available;
  if (available) {
    const file = readFileSync('public/assets/map-2.5d/'+key+'.webp');
    assert.equal(file.toString('ascii',12,16),'VP8X');
    const width=file.readUIntLE(24,3)+1, height=file.readUIntLE(27,3)+1;
    scene.textures.get = ()=>({ source:[{width,height}], has:i=>i<2, setFilter(){} });
  }
  installPeacefulView(scene,1);
  return scene;
}

for (const key of ['village','garden','meadow']) {
  test(key+' layers match actual WebP sizes, preserve interaction routes and release listeners', () => {
    const map=MAPS[key];
    const layout = [...map.layout];
    const scene=setup(key);
    const targets = [...map.portals, ...map.npcTiles, ...map.pickTiles??[], ...map.plotTiles??[], ...map.rescueTiles??[]];
    assert.equal(scene.layers.length,2);
    for (const enabled of [true,false,true,false]) {
      scene.game.useModel=enabled;
      scene.events.emit('postupdate');
      assert.equal(scene.walls.visible,!enabled);
      assert.equal(scene.mapBackground.visible,!enabled);
      for (const layer of scene.layers) {
        assert.equal(layer.visible,enabled);
        assert.equal(layer.displayWidth,layout[0].length*TILE_SIZE);
        assert.equal(layer.displayHeight,layout.length*TILE_SIZE);
      }
      assert.deepEqual(scene.layout,layout);
      for (const to of targets) {
        const path = findPath(scene.layout,map.playerStart,to);
        assert.ok(path);
        assert.deepEqual(path,findPath(layout,map.playerStart,to));
      }
    }
    assert.equal(scene.edge,scene.location.palette.edge);
    scene.events.emit('shutdown');
    assert.equal(scene.events.listenerCount('postupdate'),0);
  });
}

test('village KEY door and chest remain behind the original collision until unlocked', () => {
  const storage=new Map();
  globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
  const scene=setup('village');
  const { playerStart,doors,treasureTiles }=MAPS.village;
  scene.doors=[...doors];
  scene.doorGfx=[scene.drawDoor(doors[0])];
  scene.showToast=()=>{};
  scene.tweens={add:({onComplete})=>onComplete()};
  scene.tryDoor(doors[0]);
  assert.equal(findPath(scene.layout,playerStart,treasureTiles[0]),null);
  addKeys(1);
  scene.tryDoor(doors[0]);
  assert.equal(getKeys(),0);
  assert.ok(isDoorOpen(doors[0].id));
  for (const enabled of [true,false]) {
    scene.game.useModel=enabled;
    scene.events.emit('postupdate');
    assert.equal(scene.walls.visible,!enabled);
    assert.ok(findPath(scene.layout,playerStart,treasureTiles[0]));
    assert.equal(MAPS.village.layout[5][6],'#');
  }
});

test('missing map sheet keeps the original background and walls visible', () => {
  const scene=setup('meadow',false);
  assert.equal(scene.walls.visible,true);
  assert.equal(scene.mapBackground.visible,true);
  assert.equal(scene.images.length,0);
});
