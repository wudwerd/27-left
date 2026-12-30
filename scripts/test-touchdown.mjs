// Run with node --test scripts/test-touchdown.mjs. No network or analytics.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const read = file => readFileSync(new URL('../touchdown/'+file, import.meta.url), 'utf8');
const script = read('touch.js');
function game(withFrames=false,tag='web-touchdown') {
  const elements = {};
  for (const [,id] of read('index.html').matchAll(/\bid="([^"]+)"/g)) {
    elements[id] = Object.assign(new EventTarget(), {dataset:{}, style:{}, setAttribute(){}, focus(){}, scrollIntoView(){}});
  }
  elements.iphone.href='https://apps.apple.com/app/apple-store/id6847284000?pt=120290037&ct='+tag+'&mt=8';
  const doc = Object.assign(new EventTarget(), {
    getElementById:id=>elements[id], querySelector:()=>null,
    body:{tagName:'BODY',classList:{toggle(){}}}
  });
  const actions = [];
  const window = Object.assign(new EventTarget(), {countTouchdown:name=>actions.push(name)});
  const film = Object.assign(elements.video, {
    HAVE_FUTURE_DATA:3, currentTime:0, paused:true,
    async play(){ this.paused=false; }, pause(){ this.paused=true; }
  });
  if (withFrames) {
    film.requestVideoFrameCallback = fn=>{film.nextFrame=fn;return 1;};
    film.cancelVideoFrameCallback = ()=>{film.nextFrame=null;};
  }
  const timers = new Set();
  elements.freeze.getContext = ()=>({drawImage(){}});
  runInNewContext(script, {
    window, document:doc, navigator:{userAgent:''}, location:{hash:''}, Image:class {}, performance,
    setTimeout:fn=>{timers.add(fn);return fn;}, clearTimeout:fn=>timers.delete(fn)
  });
  const fire = (target,type,props={})=>target.dispatchEvent(Object.assign(new Event(type),props));
  const media = (type,readyState=4)=>{ film.readyState=readyState; fire(film,type); };
  const space = ()=>fire(doc,'keydown',{code:'Space'});
  const phase = ()=>elements.challenge.dataset.phase;
  fire(elements.primary,'click');
  media('playing');
  film.currentTime=192/60;
  film.nextFrame?.(0,{expectedDisplayTime:0,mediaTime:film.currentTime});
  media('waiting',2);
  return {elements, film, media, fire, space, phase, actions, timers, doc};
}

test('a resumed flight scores the presented frame and cancels its frame callback',()=>{
  const {film,media,actions,space,elements} = game(true);
  media('playing');
  film.nextFrame(1,{expectedDisplayTime:1,mediaTime:193/60});
  film.currentTime=200/60;
  space();
  assert.equal(elements.counter.textContent,'Frame 193');
  assert.equal(film.nextFrame,null);
  assert.deepEqual(actions,['start','hit']);
});

test('an end or error while waiting leaves no timer behind',()=>{
  for (const event of ['ended','error']) {
    const {media,phase,timers,actions} = game();
    media(event);
    assert.equal(phase(),'ready');
    assert.equal(timers.size,0);
    assert.deepEqual(actions,event==='ended' ? ['start','timeout'] : ['start']);
  }
});

test('a wait one frame before touchdown resumes without losing the first go',()=>{
  const {elements,film,media,fire,space,phase,actions,timers} = game();
  assert.equal(phase(),'buffering');
  assert.equal(film.paused,false);
  media('waiting',2);
  space();
  fire(elements.screen,'pointerdown',{button:0,isPrimary:true});
  assert.equal(phase(),'buffering');
  assert.equal(timers.size,1);
  media('playing');
  fire(elements.screen,'click',{detail:1});
  assert.equal(phase(),'live');
  assert.equal(film.currentTime,192/60);
  assert.equal(timers.size,0);
  film.currentTime=193/60;
  space();
  assert.equal(phase(),'result');
  assert.match(elements.kicker.textContent,/First go/);
  assert.match(decodeURIComponent(elements.whatsapp.href),/#1\.0\.f$/);
  assert.deepEqual(actions,['start','hit']);
  elements.retry.onclick();
  assert.equal(film.currentTime,0);
  media('playing');
  media('waiting',2);
  media('playing');
  film.currentTime=197/60;
  fire(elements.screen,'pointerdown',{button:0,isPrimary:true});
  assert.match(decodeURIComponent(elements.whatsapp.href),/#1\.4\.r$/);
  assert.match(elements.hint.textContent,/First go · Dead on/);
  assert.match(elements.coach.textContent,/Late/);
  assert.match(elements.resultStore.href,/ct=web-touch-result&/);
  assert.deepEqual(actions,['start','hit','retry','miss']);
});

test('late waiting events are ignored and a real stall can time out',()=>{
  const {media,phase,timers,elements,actions} = game();
  media('playing');
  media('waiting',4);
  assert.equal(phase(),'live');
  media('waiting',2);
  for (const expire of timers) expire();
  media('playing');
  assert.equal(phase(),'ready');
  assert.match(elements.note.textContent,/taking a while/);
  assert.deepEqual(actions,['start']);
});

test('leaving a stalled flight cancels the timer and ignores late playback',()=>{
  const {doc,fire,media,phase,timers,actions} = game();
  doc.hidden=true;
  fire(doc,'visibilitychange');
  media('playing');
  assert.equal(phase(),'ready');
  assert.equal(timers.size,0);
  assert.deepEqual(actions,['start']);
});

test('Mobile install button counts the result without overwriting a paid or referred visit',()=>{
  for (const tag of ['web-touchdown','tt-paid','mate-touchdown','webbrowser-games']) {
    const {elements,film,media,space} = game(false,tag);
    assert.equal(elements.topStore.href,elements.iphone.href);
    media('playing');
    film.currentTime=192/60;
    space();
    const expected = tag==='web-touchdown'?'web-touch-result':tag;
    assert.equal(new URL(elements.topStore.href).searchParams.get('ct'),expected);
    assert.equal(elements.topStore.href,elements.resultStore.href);
    elements.pass.onclick();
    assert.equal(elements.topStore.href,elements.iphone.href);
  }
});
