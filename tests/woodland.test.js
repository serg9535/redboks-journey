import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { biomeMap, TILE_SIZE, MAPS } from '../src/data/maps.js';
import { generateDungeon } from '../src/data/proceduralMap.js';
import { secretPassage } from '../src/data/secrets.js';
import { findPath } from '../src/world/pathfinding.js';
import { woodlandPlan, paintGround, groundScale, foliageAlpha, footDepth } from '../src/world/woodlandPlan.js';
import { installWoodland, loadWoodland } from '../src/world/woodlandView.js';

test('forest uses the original grid, seeds, targets and BFS routes, including replays', () => {
  assert.equal(TILE_SIZE,48);
  const {layout,playerStart,monsterTiles,chestTiles} = MAPS.forest;
  assert.deepEqual([layout[0].length,layout.length,playerStart],[32,20,{col:4,row:7}]);
  assert.deepEqual([...monsterTiles,...chestTiles].map(t=>findPath(layout,playerStart,t).length),
    [19,21,8,25,8,11,26,25,22]);
  for (let variant=0; variant<32; variant++) {
    const original = generateDungeon({seed:1001+7919*variant,monsterCount:7});
    const map = biomeMap('forest',variant);
    const secret = secretPassage(map.layout);
    const field = secret?.layout ?? map.layout;
    const plan = woodlandPlan(field,variant,secret ? [secret.door] : []);
    assert.deepEqual(map,original);
    for (const {col,row,x,y,frame,scale,depth} of plan.props) {
      assert.equal(field[row][col],'#');
      assert.ok(Math.floor(x/48)===col && Math.floor(y/48)===row);
      assert.ok(!secret || col!==secret.door.col || row!==secret.door.row);
      assert.ok(frame>=0 && frame<16 && depth>2 && depth<4);
      if (field[row-1]?.[col]==='.') {
        const top = y-scale*(frame<8 ? 90 : 40);
        assert.ok(top>=row*48-18,'a south bank must never hide the centre of a trail');
      }
    }
  }
});

test('OPEN, save restore and changing style keep the same grove and all visible trail centres',()=>{
  const {layout,door} = secretPassage(MAPS.forest.layout);
  const opened = layout.map((s,r)=>r===door.row ? s.slice(0,door.col)+'.'+s.slice(door.col+1) : s);
  const a = woodlandPlan(layout,0,[door]);
  const b = woodlandPlan(opened,0);
  assert.deepEqual(a.props,b.props);
  assert.deepEqual(a.flecks,b.flecks);
  assert.notDeepEqual(a.props,woodlandPlan(opened,1).props);
  const render = plan => paintGround(plan,new Uint8ClampedArray(plan.width*plan.height*4/groundScale**2));
  const pixels = render(a);
  assert.deepEqual(pixels,render(b));
  opened.forEach((s,r)=>[...s].forEach((ch,c)=>{
    if (ch!=='.') return;
    const x=(c+.5)*TILE_SIZE/groundScale, y=(r+.5)*TILE_SIZE/groundScale;
    const k=4*(y*a.width/groundScale+x);
    assert.ok(pixels[k]>180 && pixels[k+3]===255);
  }));
});

test('depth follows the interpolated feet, transparent crown behind actors, clear in front',()=>{
  const shrub = {x:100,y:150,scale:.64,frame:3};
  const actor = {x:100,y:106,halfWidth:22};
  assert.ok(footDepth(actor.y,960)<footDepth(shrub.y,960));
  assert.equal(foliageAlpha(shrub,[actor]),.28);
  assert.equal(foliageAlpha(shrub,[{...actor,y:160}]),1);
  assert.equal(foliageAlpha(shrub,[{...actor,x:190}]),1);
  assert.ok(foliageAlpha(shrub,[{...actor,x:145}])>.28);
});

test('only forest requests the optional sheet and a missing frame leaves the original view intact',()=>{
  const requests=[];
  const scene={textures:{exists:()=>false}, load:{spritesheet:(...args)=>requests.push(args)}};
  for (const locationKey of ['redbok_house','village','cave']) {
    loadWoodland({...scene,locationKey});
    installWoodland({...scene,locationKey});
  }
  assert.equal(requests.length,0);
  scene.locationKey='forest';
  installWoodland(scene);
  scene.textures={exists:()=>true,get:()=>({has:()=>false})};
  installWoodland(scene);
  assert.ok(fs.statSync('public/assets/map-2.5d/woodland.webp').size>1000);
});
