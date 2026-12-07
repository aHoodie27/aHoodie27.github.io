/* Feet follow a closed route on the painted floor. The anchor, not a canvas hitbox,
   moves with each sprite, so tapping and opening in a new tab are normal browser links. */
(() => {
  'use strict';
  const casting={'coordinator':{speed:4.9,opening:'work',fraction:.32},'game-engineer':{speed:6.0,opening:'walk',fraction:.62},'risk-educator':{speed:4.5,opening:'work',fraction:.69},'story-director':{speed:5.0,opening:'chill',fraction:.38},'prototype-engineer':{speed:5.7,opening:'walk',leg:2,fraction:.54},'gtm-strategist':{speed:5.2,opening:'chill',fraction:.25}};
  function plan(points,aspect,speed){
    const cuts=[];let end=0;
    function add(state,a,b,length){if(length<=0)return;const start=end;end+=length;cuts.push({state,a,b,start,end});}
    points.forEach((a,n)=>{const b=points[(n+1)%points.length];if(a.state!=='pass')add(a.state,a,a,a.hold);add('walk',a,b,Math.hypot((b.floorX-a.floorX)*aspect,b.y-a.y)/speed);});
    return {cuts,end};
  }
  function mount({actors,layout,paused=false}){
    let frozen=paused,raf=0,last=0,disposed=false;
    const cast=Object.entries(actors).map(([id,data])=>({id,...data,...casting[id],clock:0,stop:false,focus:false,pressed:false,pose:'',facing:'right',unlisten:[]}));
    const warm=[];
    for(const a of cast){
      const listen=(event,fn)=>{a.node.addEventListener(event,fn);a.unlisten.push(()=>a.node.removeEventListener(event,fn));};
      listen('pointerenter',e=>{if(e.pointerType==='mouse')a.stop=true;});listen('pointerleave',e=>{if(e.pointerType==='mouse')a.stop=false;});
      listen('focus',()=>{a.focus=true;});listen('blur',()=>{a.focus=false;a.pressed=false;});
      listen('pointerdown',()=>{a.pressed=true;});
      for(const url of Object.values(a.poses)){const img=new Image();img.decoding='async';img.src=url;warm.push(img);}
    }
    function applyLayout(next){
      for(const a of cast){const oldFraction=a.plan?a.clock/a.plan.end:null;a.plan=plan(next.routes[a.id],next.aspect,a.speed);const matching=a.plan.cuts.filter(s=>s.state===a.opening);const intro=matching[Math.min(a.leg||0,matching.length-1)];a.clock=oldFraction===null?intro.start+(intro.end-intro.start)*a.fraction:oldFraction*a.plan.end;paint(a);}
    }
    function paint(a){
      const seg=a.plan.cuts.find(s=>a.clock<s.end)||a.plan.cuts[0];const t=a.clock-seg.start,progress=t/(seg.end-seg.start),walk=seg.state==='walk';
      const floorX=seg.a.floorX+(seg.b.floorX-seg.a.floorX)*progress, y=seg.a.y+(seg.b.y-seg.a.y)*progress;
      if(walk && Math.abs(seg.b.floorX-seg.a.floorX)>.4)a.facing=seg.b.floorX<seg.a.floorX?'left':'right';
      const beat=t*a.speed/1.24, stride=Math.floor(beat)%4;
      // Passing pose between the two contact frames keeps both feet from sliding together.
      let pose=walk?['step-a','idle','step-b','idle'][stride]:seg.state==='work'?(Math.floor(t/.72)%2?'work-b':'work-a'):seg.state;
      if(a.pose!==pose){a.sprite.src=a.poses[pose];a.pose=pose;}
      const bob=walk?-(1-Math.cos(beat*Math.PI))*0.65:0;
      a.node.style.setProperty('--lift',bob.toFixed(2)+'px');a.node.style.setProperty('--depth',(.92+y*.0019).toFixed(3));a.node.style.left=floorX.toFixed(3)+'%';a.node.style.top=y.toFixed(3)+'%';a.node.style.zIndex=String(Math.round(y*10)+10);a.node.dataset.state=seg.state;a.node.dataset.facing=a.facing;
    }
    function tick(now){raf=0;if(disposed||frozen||document.hidden)return;const dt=last?Math.min((now-last)/1000,.075):0;last=now;for(const a of cast){if(a.stop||a.focus||a.pressed)continue;a.clock=(a.clock+dt)%a.plan.end;paint(a);}raf=requestAnimationFrame(tick);}
    function schedule(){if(raf)cancelAnimationFrame(raf);raf=0;last=0;if(!disposed&&!frozen&&!document.hidden)raf=requestAnimationFrame(tick);}
    const release=()=>{for(const a of cast)a.pressed=false;};
    // The release may land on the floor instead of the anchor after a drag.
    window.addEventListener('pointerup',release,true);window.addEventListener('pointercancel',release,true);window.addEventListener('blur',release);
    document.addEventListener('visibilitychange',schedule);applyLayout(layout);schedule();
    return {setPaused(value){const next=!!value;if(next!==frozen){frozen=next;schedule();}},setLayout(next){applyLayout(next);schedule();},destroy(){disposed=true;schedule();document.removeEventListener('visibilitychange',schedule);window.removeEventListener('pointerup',release,true);window.removeEventListener('pointercancel',release,true);window.removeEventListener('blur',release);cast.forEach(a=>a.unlisten.forEach(f=>f()));warm.length=0;}};
  }
  window.LoungeActors={mount};
})();
