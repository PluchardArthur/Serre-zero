// Robot joueur : joue comme quelqu'un d'attentif et mesure la durée de chaque ville. node test/sim.js
// GESTES=.5 pour un joueur deux fois plus lent, Q=6 pour le nombre de villes.
const vm = require('vm'), fs = require('fs'), path = require('path'); globalThis.process = process;
vm.runInThisContext(['data', 'core'].map(f => fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8')).join('\n') + `
;(function(){
const E=process.env.BAL;if(E){Object.assign(BAL,JSON.parse(E));tunePlants()}if(process.env.UPD)for(const [k,q] of Object.entries(JSON.parse(process.env.UPD)))Object.assign(UPGRADES[k],q);
 const CAL=process.env.CAL&&(process.env.CAL.includes(',')?process.env.CAL:'15,19,23,28,34,41,48,56,64,72,80').split(',').map(Number); // règle les objectifs : durée voulue de chaque ville, en minutes
 const GEST=+(process.env.GESTES||1),Q=+(process.env.Q||5),MAX=+(process.env.MAX||10)*3600,LOG=process.env.LOG;
 const s=newState();let sq=[[],[],[]],T=0,t0=0,act=0,ordT=0,bred=0;const src={plantes:0,quetes:0,lucioles:0,capsules:0,clients:0};const max={};let seen=1,lastS=0;const say2=m=>process.env.SEEDS&&console.log(m);
 const say=m=>console.log(m);
 // rendement estimé : ce que drones et joueur ont le temps de cueillir
 const est=()=>perFloor(s,f=>{const l=[];for(let i=0;i<36;i++){const p=s.grid[i];if(p)l.push([valueAt(s,i),1/(PLANTS[p.k].time/speedAt(s,i)+4)])}l.sort((a,b)=>b[0]-a[0]);let cap=GEST*2/floorCount(s),r=0,j=0;for(;j<l.length&&cap>0;j++){const n=Math.min(cap,l[j][1]);r+=l[j][0]*n;cap-=n}cap=droneCount(s)*.45*(1+BAL.rotor*lvl(s,'rotor'))*(lvl(s,'combo')?1.5:1);for(;j<l.length&&cap>0;j++){const n=Math.min(cap,l[j][1]);r+=l[j][0]*n*BAL.droneCut;cap-=n}return r*(1+.1*Math.min(10,chainMax(s)))}).reduce((a,b)=>a+b,0);
 while(T<MAX&&s.district<Q){
  T+=.5;const a0=s.all;stepAll(s,sq,.5,()=>{},()=>{},()=>{});
  act+=.5*GEST;while(act>=1){act--;const n=s.grid.filter(p=>p&&p.g>=1).length;if(n>=Math.min(chainMax(s),Math.max(1,s.grid.filter(Boolean).length*.4))){const c=bestChain(s,i=>pickable(s,i),chainMax(s),12);if(c)harvestChain(s,c)}else{const i=s.grid.findIndex(p=>p&&p.g<1);if(i>=0)boost(s,i)}}
  while(s.seen>seen){say2('graine '+(++seen)+' : '+PLANTS[BASE[seen-1]].name.padEnd(20)+fmt(PLANTS[BASE[seen-1]].cost).padStart(9)+'  à '+(T/60).toFixed(1).padStart(6)+' min  (+'+((T-lastS)/60).toFixed(1)+')  ville '+(s.district+1));lastS=T}
  if(LOG&&s.run>=(max.n||1e3)){say('   '+((T-t0)/60).toFixed(1).padStart(6)+' min : '+fmt(max.n||1e3)+' produits, meilleure plante '+PLANTS[s.grid.reduce((a,p)=>p&&PLANTS[p.k].cost>PLANTS[a].cost?p.k:a,0)].name+', '+fmt(est())+'/s, '+s.grid.filter(Boolean).length+' plantes, amélios '+Object.values(s.up).reduce((a,b)=>a+b,0));max.n=(max.n||1e3)*10}
  src.plantes+=s.all-a0;stepWeather(s,.5);stepSeason(s,.5);if(T%5===0)newPatterns(s);while(stepGift(s));if(s.talP.length)pickTalent(s,s.talP[0]);{const q=stepClient(s,.5);if(s.cli&&s.fl===2&&s.cli.k.every(k=>s.grid.some(p=>p&&p.k===k&&p.g>=1))){const b=s.all;serve(s,new Set(s.cli.k),s.cli.k.reduce((a,k)=>{const i=s.grid.findIndex(p=>p&&p.k===k);return a+valueAt(s,i)},0)*1.3);src.clients+=s.all-b}}
  if(T%15===0&&floorCount(s)>1)goFloor(s,(T/15)%floorCount(s));
  if((ordT+=.5)>=110&&s.harv>40){ordT=0;const o=newOrder(s);if(o){const b=s.all;earn(s,o.lm);src.quetes+=s.all-b;addPollen(s,o.pol);s.ordN++;s.caps++;s.mut+=o.mut||0}}
  if((s.ch||0)>=1)discharge(s);
  if(T%90===0&&s.harv>15){const b=s.all;flyPrize(s);src.lucioles+=s.all-b}
  while(s.caps){const b=s.all;openCapsule(s);src.capsules+=s.all-b}
  if(T-bred>=150){const k=HYB.find(k=>!s.found.includes(k)&&PLANTS[k].from.every(p=>unlocked(s,p))&&(soon(s,k)||T%900<1)&&PLANTS[k].cost<Math.max(2e3,s.lm*3));if(k!==undefined){s.found.push(k);bred=T}}
  if(T%4===0)for(let n=0;n<8;n++){ // une dépense utile à la fois : la mieux remboursée
   const r0=est(),opt=[];
   for(const k of SHOP){const c=upCost(s,k);if(c===Infinity||c>s.lm*30+500)continue;s.up[k]=lvl(s,k)+1;let g=est()-r0;s.up[k]--;if(k==='terrasse'||k==='etage')g=Math.max(g,r0*.45);if(k==='bobine')g=Math.max(g,r0*.03);if(MACH.includes(k))g=Math.max(g,r0*.1);opt.push({c,g,f:()=>buyUp(s,k)})}
   const ks=[...BASE.slice(0,s.seen),...s.found].filter(k=>seedCost(s,k)<=s.lm).sort((a,b)=>PLANTS[b].val/PLANTS[b].time-PLANTS[a].val/PLANTS[a].time).slice(0,6);
   perFloor(s,f=>{let w=-1,wv=1e99;for(let i=0;i<36;i++)if(isOpen(s,i)){const p=s.grid[i],v=p?PLANTS[p.k].val/PLANTS[p.k].time:0;if(v<wv){wv=v;w=i}}if(w<0)return;for(const k of ks){if(!growOk(s,w,k))continue;const g=PLANTS[k].val/PLANTS[k].time-wv;if(g<=0)continue;const scale=r0/Math.max(1e-9,perFloor(s,()=>s.grid.reduce((a,p)=>a+(p?PLANTS[p.k].val/PLANTS[p.k].time:0),0)).reduce((a,b)=>a+b,0)||1);opt.push({c:seedCost(s,k),g:g*(r0?scale:1),f:()=>onFloor(s,f,()=>{if(s.grid[w])pull(s,w);plant(s,w,k)})})}});
   const o=opt.filter(o=>o.g>0).map(o=>({...o,t:Math.max(0,o.c-s.lm)/Math.max(r0,1e-6)+o.c/o.g})).sort((a,b)=>a.t-b.t)[0];if(!o||o.c>s.lm)break;const d0=lvl(s,'drone'),e0=lvl(s,'etage');o.f();if(lvl(s,'drone')>d0)say2('   drone '+(d0+1)+' à '+(T/60).toFixed(0)+' min, ville '+(s.district+1));if(lvl(s,'etage')>e0)say2('   étage '+(e0+1)+' à '+(T/60).toFixed(0)+' min, ville '+(s.district+1));
  }
  if(CAL){const d=s.district,m=(T-t0)/60;if(m<CAL[d]){if(s.run>BAL.goals[d]*.9)BAL.goals[d]=s.run*1.5}else{BAL.goals[d]=s.run*.999}}
  if(mutGain(s)){const m=(T-t0)/60;say('ville '+(s.district+1)+' : '+m.toFixed(1).padStart(6)+' min · espèces '+s.found.length+' · collection x'+collBonus(s).toFixed(2)+' · labo '+Object.values(s.lab).reduce((a,b)=>a+b,0)+' · amélios '+Object.entries(s.up).filter(q=>q[1]).map(([k,n])=>k.slice(0,4)+n).join(' ')+' · quêtes '+Math.round(src.quetes/s.run*100)+' % lucioles '+Math.round(src.lucioles/s.run*100)+' % caps '+Math.round(src.capsules/s.run*100)+' % clients '+Math.round(src.clients/s.run*100)+' %');for(const k in src)src[k]=0;t0=T;max.n=0;surge(s);sq=[[],[],[]];let c=1;while(c){c=0;for(const k of Object.keys(LAB).sort((a,b)=>labCost(s,a)-labCost(s,b)))if(k!=='memoire'&&buyLab(s,k)){c=1;break}}}
 }
 if(s.district<Q)say('arrêt ville '+(s.district+1)+' après '+((T-t0)/60).toFixed(0)+' min à '+(lit(s)*100).toFixed(0)+' % (run '+fmt(s.run)+' / '+fmt(goalOf(s))+')');if(CAL)say('goals: ['+BAL.goals.map(g=>g.toPrecision(2)).join(', ')+']');say('total '+(T/3600).toFixed(1)+' h');
})()`);
