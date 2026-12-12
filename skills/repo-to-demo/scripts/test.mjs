import test from 'node:test';
import assert from 'node:assert/strict';
import {local,validate,sample} from './session.mjs';

test('allow loopback projects only',()=>{
  assert.equal(local('http://localhost:8080'),'http://localhost:8080/');
  assert.equal(local('http://[::1]:8000'),'http://[::1]:8000/');
  for(const u of ['file:///x','http://example.org','https://localhost.example.org','http://u:p@localhost']) {
    assert.throws(()=>local(u));
  }
});
test('accept the example and reject malformed actions',()=>{
  assert.equal(validate(sample).length,6);
  for(const s of [{action:'exec'},{action:'click'},{action:'fill',selector:'input'},{action:'expect',selector:'div',text:''}]){
    assert.throws(()=>validate([s]));
  }
});

import {verifyOutcome,perform} from './session.mjs';
import {chromium} from 'playwright';
import {generate} from './plan.mjs';

test('require a real outcome and reject empty or ambiguous plans',()=>{
  for (const invalid of [[],{version:'2',steps:sample},Array(51).fill({action:'reload'}),
    [{action:'expect',selector:'p',text:'OK',match:'maybe'}]]) assert.throws(()=>validate(invalid));
  assert.throws(()=>verifyOutcome([{action:'click',selector:'button'}]));
  assert.throws(()=>verifyOutcome([...sample,{action:'reload'}]));
  verifyOutcome(validate({version:'1.0',steps:sample}));
});

test('run shared interactions in a browser',async()=>{
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined});
  try {
    const page=await browser.newPage();
    await page.route('http://127.0.0.1/**',route=>route.fulfill({contentType:'text/html',body:`
      <h1>Test page</h1>
      <input onkeydown="if(event.key==='Enter') location.hash='ok'">
      <select><option value="1">One</option><option value="2">Two</option></select>
      <button onmouseenter="this.textContent='Hovered'">Point here</button>
      <div id="from" draggable="true">Drag me</div>
      <div id="to" ondragover="event.preventDefault()" ondrop="this.textContent='Dropped'">Target</div>
      <footer style="margin-top:1400px">Done</footer>`}));
    await page.goto('http://127.0.0.1/');
    const auto=await generate(page,'展示页面');
    assert.equal(auto.at(-1).text,'Test page');
    await assert.rejects(generate(page,'unspecified intent'));
    await assert.rejects(generate(page,'点击“Missing”后显示“OK”'));
    const actions=validate([
      {action:'hover',selector:'button'},{action:'expect',selector:'button',text:'Hovered'},
      {action:'select',selector:'select',value:'2'},{action:'press',selector:'input',value:'Enter'},
      {action:'expectURL',value:'/#ok'},{action:'drag',selector:'#from',value:'#to'},
      {action:'expect',selector:'#to',text:'Drop',match:'contains'},
      {action:'waitFor',selector:'footer'},{action:'scroll',selector:'footer'},
      {action:'expectVisible',selector:'footer'}]);
    for(const step of actions) await perform(page,step);
    assert.equal(await page.locator('select').inputValue(),'2');
    assert.ok(await page.evaluate(()=>scrollY>500));
  } finally {await browser.close()}
});

import {crop,tween,full} from './camera.mjs';
test('focus keeps all four corners bounded and honors opt-out',()=>{
  for(const x of [0,1190]) for(const y of [0,680]){
    const box={x,y,width:90,height:40};
    const view=crop(box,2);
    assert.ok(view.x>=0 && view.y>=0 && view.x+view.w<=1280 && view.y+view.h<=720);
    assert.ok(view.x<=x && view.y<=y && x+90<=view.x+view.w && y+40<=view.y+view.h);
    assert.deepEqual(crop(box,1),full);
    assert.deepEqual(tween(full,view,0),full);
    assert.deepEqual(tween(full,view,1),view);
  }
});
test('custom timing and zoom stay within limits',()=>{
  const step={action:'click',selector:'button'};
  for(const invalid of [{zoom:0},{zoom:3},{holdMs:-1},{holdMs:'2'}])
    assert.throws(()=>validate([{...step,...invalid}]));
  validate([{...step,zoom:1.2,holdMs:1500}]);
});

import {duration,pointer} from './camera.mjs';
test('group nearby controls and adapt movement to distance',()=>{
  const view=crop({x:400,y:300,width:42,height:40});
  assert.equal(crop({x:440,y:300,width:40,height:40},undefined,view),view);
  assert.ok(duration(full,view)>duration(view,view));
  const a={x:0,y:200},b={x:200,y:200};
  assert.ok(pointer(a,b,0.5).y<200);
  assert.deepEqual(pointer(a,b,1),b);
});
