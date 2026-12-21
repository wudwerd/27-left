// Exercise the actual player with its 750 source frames. No media playback or network.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {runInNewContext} from 'node:vm';

const read = file => readFileSync(new URL('../spot/'+file, import.meta.url),'utf8');
const frames = runInNewContext(read('strip.js')+';runwayFrames');
const canonical = 'https://wudwerd.github.io/27-left/spot/';
const nativeSize = {left:0,top:0,width:1564,height:720};

function drawing() {
  const paths = [];
  let path = [];
  return {
    paths, beginPath(){path=[];}, rect(...args){path.push(args);}, arc(...args){path.push(args);},
    stroke(){paths.push({path,width:this.lineWidth,join:this.lineJoin});},
    save(){}, restore(){}, clip(){}, fill(){}, drawImage(){}, fillRect(){}, fillText(){},
    createLinearGradient(){return {addColorStop(){}};},
    translate(...args){this.offset=args;}, scale(...args){this.factor=args;}
  };
}

function player(bounds=nativeSize) {
  const el = {};
  for(const [,id] of read('index.html').matchAll(/\bid="([^"]+)"/g)) {
    el[id]=Object.assign(new EventTarget(), {style:{}, focus(){}, setAttribute(key,v){this[key]=v;}});
  }
  const actions=[], canvases=[];
  function canvas(){
    const ctx=drawing();
    canvases.push(ctx);
    return {getContext:()=>ctx,toDataURL:()=>'data:image/png;base64,AA=='};
  }
  const doc=Object.assign(new EventTarget(),{
    body:{classList:{add(){},remove(){}}}, getElementById:id=>el[id],
    querySelector:()=>({href:canonical}), querySelectorAll:()=>[], createElement:canvas
  });
  const win=Object.assign(new EventTarget(),{countSpot:k=>actions.push(k),scrollTo(){}});
  const film=Object.assign(el.film,{
    async play(){this.paused=false;},pause(){this.paused=true;},getBoundingClientRect:()=>bounds,
    videoWidth:1564,videoHeight:720,duration:25,
    requestVideoFrameCallback(cb){this.callback=cb;},cancelVideoFrameCallback(){this.callback=null;}
  });
  el.reveal.getContext=()=>drawing();
  el.cardDialog.showModal=function(){assert(!this.open);this.open=true;};
  runInNewContext(read('spot.js'),{
    document:doc,window:win,location:new URL(canonical),URL,runwayFrames:frames,atob,
    Image:class {naturalWidth=1564;},matchMedia:()=>({matches:false}),setTimeout(){},clearTimeout(){}
  });
  function play(index){
    el.start.onclick();
    film.onplaying();
    film.callback(0,{mediaTime:index/30});
    film.currentTime=(index+1)/30; // The playback clock has moved on since the displayed frame.
  }
  function tap(clientX,clientY){
    const ctx=drawing();
    el.reveal.getContext=()=>ctx;
    el.touch.dispatchEvent(Object.assign(new Event('pointerdown'),{isPrimary:true,button:0,clientX,clientY}));
    return ctx;
  }
  return {el,actions,play,tap,canvases};
}

test('the first speck accepts 16 pixels, rejects just beyond and has no minimum ring',()=>{
  // Frame 44 contains a single 1 x 1 pixel. Frame 45 is hidden again.
  for(const [x,y,hit] of [[1516,142,true],[1515.999,142,false],[1543.5,155,true],[1543.6,155,false]]){
    const {play,tap,el,actions}=player();
    play(44);
    const ctx=tap(x,y);
    assert.deepEqual(actions,['start',hit?'hit':'miss']);
    assert.deepEqual(ctx.paths[0],{path:[[1532,142,1,1]],width:32,join:'round'});
    assert.deepEqual(ctx.paths.at(-1).path[0].slice(0,2),[x,y]);
    assert.equal(el.score.textContent,hit?'1.47 s':'Missed it');
    assert.equal(el.runwayKey.textContent,'Hit area');
    assert.equal(el.tapKey.hidden,false);
  }
});

test('letterboxing, side insets and rotation preserve the same tap and all visible spans',()=>{
  const {el,actions,play,tap}=player({left:17,top:9,width:782,height:380});
  play(175);
  tap(732,11); // top bar
  assert.deepEqual(actions,['start']);
  // Within the old enclosing circle but well outside the narrow diagonal strip.
  const ctx=tap(17+1480/2,19+65/2);
  assert.deepEqual(actions,['start','miss']);
  assert.deepEqual(ctx.paths.at(-1).path[0].slice(0,2),[1480,65]);
  assert.equal(ctx.paths[0].path.length,50);
  assert(!el.comment.textContent.includes('ring'));
  for (const [w,h] of [[320,568],[390,844],[844,390],[1024,768],[1440,550]]){
    const p=player({left:13,top:7,width:w,height:h});
    p.play(749);
    const scale=Math.min(w/1564,h/720);
    const c=p.tap(13+w/2+3*scale,7+h/2-248*scale);
    assert.deepEqual(p.actions,['start','hit']);
    const [x,y]=c.paths.at(-1).path[0];
    assert(Math.abs(x-785)<1e-8 && Math.abs(y-112)<1e-8);
    assert.equal(c.paths[0].path.length,58);
  }
});

test('empty reveal, final frame, optional answer PNG and retry keep their own frames',()=>{
  const {el,play,tap,canvases}=player();
  play(45);
  const reveal=tap(1532,142);
  assert.equal(el.hitKey.hidden,true);
  assert.equal(reveal.paths[0].path.length,0);
  el.switchFrame.onclick();
  assert.equal(el.hitKey.hidden,false);
  assert.equal(el.tapKey.hidden,true);
  assert.equal(reveal.paths.at(-1).path.length,58);
  el.save.onclick();
  assert.equal(canvases.at(-1).paths.length,0);
  el.showAnswer.checked=true;
  el.showAnswer.onchange();
  const card=canvases.at(-1);
  assert.deepEqual(card.factor,[1080/1564,1080/1564]);
  assert.deepEqual(card.offset,[0,132]);
  assert.equal(card.paths[0].path.length,0);
  assert.deepEqual(card.paths.at(-1).path[0].slice(0,2),[1532,142]);
  assert.match(decodeURIComponent(el.whatsapp.href),/\?ct=mate-spot&t=miss$/);
  el.switchFrame.onclick();
  assert.equal(el.tapKey.hidden,false);
  el.cardDialog.open=false;
  play(44);
  tap(1532,142);
  assert.equal(el.showAnswer.checked,false);
  assert.match(decodeURIComponent(el.whatsapp.href),/\?ct=mate-spot&t=44&r=1$/);
  el.showAnswer.checked=true;
  el.showAnswer.onchange();
  assert.deepEqual(canvases.at(-1).paths[0],{path:[[1532,142,1,1]],width:32,join:'round'});
});

test('timeouts show the last scoring area without inventing a tap',()=>{
  const {el,play,actions,canvases}=player();
  play(749);
  el.film.ended=true;
  el.film.onended();
  assert.deepEqual(actions,['start','timeout']);
  assert(el.tapKey.hidden && el.switchFrame.hidden);
  assert.equal(el.runwayKey.textContent,'Hit area');
  el.showAnswer.checked=true;
  el.showAnswer.onchange();
  assert.deepEqual(canvases.at(-1).paths.map(p=>p.path.length),[58]);
});
