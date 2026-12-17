import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {initialLifecycle, foldLifecycle} from '../lifecycle.js';
let definition;
vm.runInNewContext(fs.readFileSync(new URL('../client.js',import.meta.url),'utf8'),{window:{__ModuleLoader__:{load(value){definition=value;}}}});
const plugin=definition.factory(()=>({createElement(){}}));
const DAY=86400000, now=100*DAY;
const event=(type,time,data,seq=1)=>({type,time,data,seq});
const row=(id,lifecycle,running=false)=>({id,running,updatedAt:now,projectionValues:lifecycle?{dshRunningSessionsLifecycle:lifecycle}:undefined});
const list=rows=>({byId:Object.fromEntries(rows.map(r=>[r.id,r]))});
const recent=(rows,statuses=new Map(),windowMs=DAY)=>plugin.selectRecent(list(rows),statuses,now,windowMs);
const ids=rows=>Array.from(rows,r=>r.id);
test('lifecycle replay records success and resets prior failure on a new turn',()=>{
  let state=foldLifecycle(initialLifecycle(),event('turn/end',now-20,{turn:1,reason:{kind:'error',error:{code:'E',message:'failed'}}}));
  assert.equal(state.status,'error');assert.equal(state.detail,'E: failed');
  state=foldLifecycle(state,event('turn/start',now-10,{turn:2},2));
  assert.equal(state.detail,'');assert.equal(state.endedAt,null);
  state=foldLifecycle(state,event('turn/end',now,{turn:2,reason:{kind:'completed'}},3));
  assert.equal(state.status,'completed');assert.equal(state.endedAt,now);
});
test('terminal reasons remain distinct and unknown reasons are not success',()=>{
  for(const kind of ['completed','error','aborted','blocked','max-tokens','interrupted','forked']){
    const state=foldLifecycle(initialLifecycle(),event('turn/end',now,{turn:1,reason:{kind,reason:{kind:'user'},error:{message:'oops'}}}));
    assert.equal(state.status,kind);
  }
  assert.equal(foldLifecycle(initialLifecycle(),event('turn/end',now,{turn:1,reason:{kind:'new-reason'}})).status,'unknown');
});
test('unrelated events preserve reference and inherited history is ignored',()=>{
  const state=initialLifecycle({},10);
  assert.equal(foldLifecycle(state,event('turn/end',now,{turn:1,reason:{kind:'completed'}},9)),state);
  assert.equal(foldLifecycle(state,event('tool/result',now,{},11)),state);
});
test('completed recent sessions remain visible after they stop',()=>{
  const result=recent([row('finished',{status:'completed',lastAt:now-100,endedAt:now-100,detail:''})]);
  assert.deepEqual(ids(result),['finished']);assert.equal(result[0].activityState,'completed');assert.equal(result[0].active,false);
});
test('expired history is omitted while long-running work stays visible',()=>{
  assert.deepEqual(ids(recent([row('old',{status:'completed',lastAt:now-2*DAY}),row('live',null,true)])),['live']);
  assert.deepEqual(ids(recent([row('old',{status:'completed',lastAt:now-2*DAY})],new Map(),3*DAY)),['old']);
});
test('live restart overrides an old failure and waiting interaction overrides completion',()=>{
  const failed={status:'error',lastAt:now-1,detail:'old error'};
  const result=recent([row('restart',failed,true),row('wait',{status:'completed',lastAt:now-1})],new Map([['wait',{running:false,pendingInteraction:{kind:'question'}}]]));
  assert.equal(result.find(r=>r.id==='restart').activityState,'running');assert.equal(result.find(r=>r.id==='restart').detail,'');
  assert.equal(result.find(r=>r.id==='wait').activityState,'waiting');
});
test('a stopped running flag is never labelled completed without a terminal record',()=>{
  assert.equal(recent([row('unknown',{status:'running',lastAt:now-1})])[0].activityState,'stopped');
  assert.deepEqual(ids(recent([row('idle',null)])),[]);
});
test('history is capped without dropping active work',()=>{
  const rows=Array.from({length:120},(_,i)=>row(`end-${i}`,{status:'completed',lastAt:now-i}));
  rows.push(row('active',null,true));
  const result=recent(rows);
  assert.equal(result.length,101);assert.equal(result[0].id,'active');
});
test('projection fallback and input immutability',()=>{
  const r=Object.freeze(row('done',null));
  const source={byId:{done:r},projectionsBySession:{done:{values:{dshRunningSessionsLifecycle:{status:'completed',lastAt:now}}}}};
  assert.deepEqual(ids(plugin.selectRecent(source,new Map(),now)),['done']);
  assert.equal(r.activityState,undefined);
});
test('duplicate session records render once and keep the active row',()=>{
  const source={byId:{
    ended:row('duplicate',{status:'error',lastAt:now-100,endedAt:now-100,detail:'old error'}),
    live:row('duplicate',null,true),
  }};
  const result=plugin.selectRecent(source,new Map(),now,DAY);
  assert.deepEqual(ids(result),['duplicate']);
  assert.equal(result[0].activityState,'running');
  assert.equal(result[0].active,true);
});
test('duplicate ended records keep the latest activity time',()=>{
  const source={byId:{
    older:row('duplicate',{status:'completed',lastAt:now-100}),
    newer:row('duplicate',{status:'completed',lastAt:now-10}),
  }};
  const result=plugin.selectRecent(source,new Map(),now,DAY);
  assert.deepEqual(ids(result),['duplicate']);
  assert.equal(result[0].activityAt,now-10);
});
