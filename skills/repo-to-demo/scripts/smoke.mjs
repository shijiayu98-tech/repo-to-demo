import assert from 'node:assert/strict';
import { readFile, writeFile, stat, mkdtemp } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { sample } from './session.mjs';

const dir=await mkdtemp('out/scenes-');
const read=async file=>JSON.parse(await readFile(file,'utf8'));
const render=async path=>read(join(path,'render.json'));
function run(...args) {
  return spawnSync(process.execPath,['scripts/run.mjs','sample',...args],{encoding:'utf8',timeout:180000});
}
const main=await render('out');
assert.equal(main.style,'product');
assert.equal(main.width,1920);
assert.equal(main.height,1080);
assert.ok(main.shots.some(s=>s.view.w<1280));
assert.equal(main.shots.at(-1).view.w,1280);
assert.ok((await read('out/preflight.json')).every(step=>step.ok));
const launch=await render('out/launch');
assert.equal(launch.style,'minimal');
assert.equal(launch.height,720);
const goal=run('-',dir,'--style','tutorial','--goal','Add "New release" and refresh','--gif-kb','480');
assert.equal(goal.status,0,goal.stderr);
const movie=await render(dir);
assert.equal(movie.style,'tutorial');
assert.ok(movie.gif.bytes<=480*1024);
assert.equal((await stat(join(dir,'demo.gif'))).size,movie.gif.bytes);
assert.equal((await read(join(dir,'storyboard.json'))).at(-1).text,'New release');
const wrong=join(dir,'wrong.json'),failure=join(dir,'failure');
await writeFile(wrong,JSON.stringify([...sample.slice(0,5),{...sample[5],text:'Wrong'}]));
const failed=run(wrong,failure);
assert.equal(failed.status,1,failed.stderr);
assert.equal((await read(join(failure,'preflight.json'))).at(-1).ok,false);
assert.ok((await stat(join(failure,'preflight-failure.png'))).size>0);
await assert.rejects(stat(join(failure,'demo.mp4')),{code:'ENOENT'});
console.log('All styles, preflight, automatic storyboard and GIF budget verified');
