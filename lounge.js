(() => {
  'use strict';
  // Accept the public portfolio's old bookmarks without adding another section under the room.
  const oldSpots = new Set(['about','builds','contact','roboflow-gtm','lorelock','systems-engineering','testimonials']);
  function savedBookmark() {
    const anchor = location.hash.slice(1);
    if (oldSpots.has(anchor)) { location.replace('work/index.html#' + anchor); return true; }
    return false;
  }
  if (savedBookmark()) return;
  window.addEventListener('hashchange', savedBookmark);
  const room = document.getElementById('room');
  const roster = document.getElementById('roster');
  const directory = document.getElementById('directory');
  const motionPreference = document.getElementById('reduce-motion');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const actors = Object.create(null);
  const poses = ['idle','step-a','step-b','work-a','work-b','chill'];
  const base = new URL('assets/cast/', document.baseURI);
  room.querySelectorAll('a[data-role]').forEach(node => {
    const name = node.dataset.role;
    const files = Object.fromEntries(poses.map(pose => [pose, new URL(`${name}-${pose}.webp`,base).href]));
    actors[name] = {node, sprite:node.querySelector('.figure img'), poses:files};
  });
  const w=(floorX,y,hold)=>({floorX,y,state:'work',hold}), c=(floorX,y,hold)=>({floorX,y,state:'chill',hold}), i=(floorX,y,hold)=>({floorX,y,state:'idle',hold}), p=(floorX,y)=>({floorX,y,state:'pass',hold:0});
  // Coordinates are feet in the selected painting, not viewport coordinates. The square
  // camera uses the upper lounge of the portrait painting, including the back workbenches.
  const wideRoutes={
    'coordinator':[w(57.7,60.7,5.8),p(55.2,69.2),i(50.4,72.4,2.5),p(49.5,75.5),c(47.3,80.1,5.2),p(52.8,68.6)],
    'game-engineer':[w(38.8,61.5,6.3),p(38.1,69.6),p(35.6,78.9),c(34.2,84.5,5.4),i(36.1,74.7,1.7),p(38.7,68.2)],
    'risk-educator':[w(75.1,60.5,7.2),p(72.3,66.5),i(70.6,72.2,2),c(73.8,84.5,6),p(74.9,73.9),p(76.1,65.7)],
    'story-director':[w(24.8,61.3,5),p(23.5,65.8),c(16.7,72.5,5.5),p(19.9,67.5),i(24.6,65.2,2.1)],
    'prototype-engineer':[w(88.9,60.8,5.4),p(87.5,69.6),i(85.8,75.3,1.8),c(88,84.3,4.9),p(91.3,72.1)],
    'gtm-strategist':[w(48.6,61,6),p(47.2,69.4),i(44.6,73.2,2.2),c(42.8,80.6,5.6),p(46.8,76.8),p(49.6,68.4)]
  };
  const phoneRoutes={
    'coordinator':[w(50.9,31.3,5.8),p(53.1,38.8),i(51,45.6,2.5),c(44.3,51.5,5.2),p(45.4,39.7)],
    'game-engineer':[w(22.2,84.5,6.3),p(33.2,78.7),i(41.6,72.9,1.7),c(34,66.8,5.4),p(28.8,74.6)],
    'risk-educator':[w(74.3,31.2,7.2),p(72.1,37.8),i(68.5,43.4,2),c(77.9,47.6,6),p(78.3,39.1)],
    'story-director':[w(20.4,31.2,5),p(22.6,36.5),i(28.6,43.8,2.1),c(25.5,56.4,5.5),p(27.3,43.1)],
    'prototype-engineer':[w(80.3,74.9,5.4),p(69.4,69.2),i(62.4,66.4,1.8),c(74.4,57.8,4.9),p(77.8,67.4)],
    'gtm-strategist':[w(36.5,31.4,6),p(35.2,38.6),i(38.2,44.6,2.2),c(33.4,52.4,5.6),p(34.8,40.2)]
  };
  const squareRoutes={
    'coordinator':[w(52.1,41.8,5.8),p(52,50),i(50.5,58.5,2.5),c(48.6,71.7,5.2),p(50.3,53.6)],
    'game-engineer':[w(34.1,41.9,6.3),p(35.3,49.8),p(36.6,59.5),c(35.1,76.8,5.4),i(34.4,66.2,1.7),p(34.6,54.6)],
    'risk-educator':[w(72.5,41,7.2),p(72.1,49.3),i(69.6,56.7,2),c(67.7,65.9,6),p(70.1,51.9)],
    'story-director':[w(20.1,42,5),p(21.8,49),i(24.2,58.2,2.1),c(23.7,72.3,5.5),p(24.7,55.5)],
    'prototype-engineer':[w(84.2,41.8,5.4),p(84.1,52.6),i(81.8,61.2,1.8),c(80.3,74.8,4.9),p(82.9,57.4)],
    'gtm-strategist':[w(43.2,41.6,6),p(42.4,50.4),i(39.8,57.6,2.2),c(38.2,68.4,5.6),p(41.6,52.8)]
  };
  const routesByScene={wide:wideRoutes,square:squareRoutes,phone:phoneRoutes};
  function layout(){const scene=getComputedStyle(room).getPropertyValue('--scene').trim();return {scene,aspect:room.clientWidth/Math.max(1,room.clientHeight),routes:routesByScene[scene]};}
  // The downloadable review shell keeps this object alive across profile pages, even
  // where storage for local files is disabled. The hosted site uses normal tab storage.
  const session=window.afterHoursMotionSession;
  function readSetting(){let value=session?.choice;try{value=value??sessionStorage.getItem('studio-motion');}catch{}return value==='paused'||value==='playing'?value:null;}
  function saveSetting(value){if(session)session.choice=value;try{sessionStorage.setItem('studio-motion',value);}catch{}}
  let preference=readSetting();
  let paused=preference===null?reduce.matches:preference==='paused';
  if(!window.LoungeActors) return;
  const cast = window.LoungeActors.mount({room,actors,layout:layout(),paused});
  function renderMotion(){
    if(motionPreference) motionPreference.checked=paused;
    cast.setPaused(paused||roster.open);
  }
  renderMotion();
  if(motionPreference){
    motionPreference.closest('label').hidden=false;
    motionPreference.addEventListener('change',()=>{paused=motionPreference.checked;preference=paused?'paused':'playing';saveSetting(preference);renderMotion();});
  }
  reduce.addEventListener('change',event=>{if(preference!==null)return;paused=event.matches;renderMotion();});
  roster.addEventListener('toggle',renderMotion);
  document.addEventListener('pointerdown',event=>{if(roster.open&&!roster.contains(event.target))roster.open=false;});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&roster.open){roster.open=false;directory.focus();}});
  document.addEventListener('focusin',event=>{if(roster.open&&!roster.contains(event.target))roster.open=false;});
  let currentScene=layout().scene;
  window.addEventListener('resize',()=>{const next=layout();if(next.scene!==currentScene){currentScene=next.scene;cast.setLayout(next);renderMotion();}},{passive:true});
})();
