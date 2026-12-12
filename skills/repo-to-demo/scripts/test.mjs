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
