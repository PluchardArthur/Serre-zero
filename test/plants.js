// Vérifie circuits, croisements, glitchs et commandes : node test/plants.js
const vm = require('vm'), fs = require('fs'), path = require('path'), assert = require('assert');
globalThis.assert = assert;
vm.runInThisContext(['data', 'core'].map(f => fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8')).join('\n') + `;(function(){
 const no=()=>.99,P=(k,g=1)=>({k,g,r:0,v:0});let s=newState();s.up.terrasse=3;
 [0,1,2].forEach((k,i)=>s.grid[i]=P(k));const m=chainMult(s,[0,1,2]);assert(Math.abs(m-1.4)<1e-9);const cv=chainValue(s,[0,1,2]),q=harvestChain(s,[0,1,2],no);assert(Math.abs(cv-q.total)<1e-6,'gain annoncé');assert(q.res.length===3&&q.pol===1&&s.grid[0].g===0);
 // orchidée : emporte ses voisines mûres
 s=newState();s.up.terrasse=3;s.grid[7]=P(11);s.grid[8]=P(0);s.grid[1]=P(0,.5);assert(harvestChain(s,[7],no).res.length===2);
 // naissances : chaque recette naît quand tout est réuni, et chaque condition retirée la bloque
 const set={light:s=>{s.up.reflet=60},ripe:()=>{},gear:(s,c)=>{s.up[c[1]]=c[2]},near:(s,c)=>{s.grid[20]=P(c[1])},wx:(s,c)=>{s.wx={k:c[1],t:99}},free:()=>{},kinds:s=>{[0,1,2,3,14,15].forEach((k,n)=>s.grid[30+n]=P(k))}};
 for(const k of HYB){const mk=skip=>{const s=newState();s.up.terrasse=3;const[a,b]=PLANTS[k].from;s.grid[14]=P(a);s.grid[15]=P(b);for(const c of PLANTS[k].need)if(c!==skip)set[c[0]](s,c);if(skip&&skip[0]==='ripe')s.grid[14].g=.2;if(skip&&skip[0]==='free')for(const[j,d]of NEAR[14].concat(NEAR[15]))if(d===1&&!s.grid[j]&&j!==16)s.grid[j]=P(0);return s};
  let s=mk(),br={},r=null;for(let t=0;t<60&&!r;t+=.5)r=stepBreed(s,br,.5);assert(r&&r.k===k&&r.fresh&&s.grid[r.at].k===k,'naissance '+PLANTS[k].name);
  for(const c of PLANTS[k].need){s=mk(c);br={};r=null;for(let t=0;t<60&&!r;t+=.5)r=stepBreed(s,br,.5);assert(!r,'condition ignorée '+PLANTS[k].name+' '+c[0]);const q=pollinate(s,{},14);assert(q.why,'pollen sans condition')}
  s=mk();s.found=[k];br={};r=null;for(let t=0;t<60&&!r;t+=.5)r=stepBreed(s,br,.5);assert(!r||r.k!==k);s=mk();s.found=[k];s.pol=PLANTS[k].pol;assert(pollinate(s,{},14).k===k&&s.pol===0)}
 // toutes les recettes sont des couples distincts, et chaque texte existe
 assert(new Set(HYB.map(k=>PLANTS[k].from.slice().sort().join())).size===HYB.length);for(const k of HYB)for(const c of recipe(k))assert(condText(c).length>4&&!condText(c).includes('undefined'));
 // quêtes et météo
 s=newState();s.seen=BASE.length;s.lm=1e9;s.harv=500;s.up.terrasse=3;const ty=new Set();for(let i=0;i<300;i++){const o=newOrder(s);ty.add(o.type);assert(o.lm>0&&o.need.length)}assert(ty.size===4);
 s.ord={type:'espece',need:[{k:11,n:1,d:0}]};s.wxIn=0;assert(stepWeather(s,1).start==='orage');
 // glitch : se propage aux voisines de même espèce, bloque, puis se soigne
 s=newState();s.harv=99;s.vir=0;for(let i=0;i<36;i++)s.grid[i]=P(0);for(let t=0;t<200;t++)stepGlitch(s,.1);let n=s.grid.filter(p=>p.v).length;assert(n>1&&n<=6);const i=s.grid.findIndex(p=>p.v);assert(harvest(s,i)===null&&!pickable(s,i)&&cure(s,i)&&pickable(s,i));
 for(let t=0;t<600;t++)for(const p of s.grid)if(p.v&&(p.v+=.1)>45)p.v=0;
 // commande : comptée par toute récolte, livrée une fois
 s=newState();s.harv=50;s.ordIn=0;s.grid[14]=P(0);assert(stepOrder(s,1)==='new');s.ord={type:'recolte',need:[{k:0,n:2,d:0}],end:99,max:99,lm:5,pol:5};for(let j=0;j<2;j++){s.grid[14].g=1;harvest(s,14,no)}assert(stepOrder(s,1)==='done'&&s.pol>=5);
 // maîtrise, variantes, collection, défi, capsules
 s=newState();s.up.terrasse=3;s.grid[14]=P(0);const v0=valueAt(s,14);let ups=[];for(let i=0;i<400;i++){s.grid[14].g=1;const r=harvest(s,14,no,1,1);if(r.up)ups.push(r.up)}assert(ups.join()==='1,2,3'&&s.caps===1&&Math.abs(valueAt(s,14)/v0-2)<1e-9);
 s.grid[14].q=3;s.grid[14].g=1;const vr=harvest(s,14,no,1,1);assert(vr.first&&vr.q===3&&s.vars[0][2]===1&&s.caps===2);let cnt=[0,0,0,0];for(let i=0;i<60000;i++)cnt[rollVariant(s,1,Math.random)]++;assert(Math.abs(cnt[1]/1000-1)<.2&&Math.abs(cnt[2]/333-1)<.25&&cnt[3]>50&&cnt[3]<160);
 s=newState();const b0=collBonus(s);s.found=HYB.slice(0,5);const b5=collBonus(s);s.found=HYB.slice();assert(b0===1&&Math.abs(b5-1.5)<1e-9&&collBonus(s)>3.8);
 for(let d=1;d<=60;d++){s=newState();s.harv=999;s.seen=10;s.streak=d;assert(ensureDay(s,'2027-01-'+d)&&!ensureDay(s,'2027-01-'+d)&&!DAY[s.day.type](s.day).includes('undefined'));assert(!claimDay(s));dayHit(s,s.day.type,9999,s.day.type==='plante'?s.day.k:undefined);const g=claimDay(s);assert(g&&g.caps<=3&&s.streak===d+1&&!claimDay(s))}
 s=newState();s.caps=200;const pz=new Set();while(s.caps)pz.add(openCapsule(s).type);assert(pz.size===6&&s.deco.length===DECOS.length&&!openCapsule(s));
 const rt=cleanState(JSON.parse(JSON.stringify(s)));assert(rt.deco.length===8&&rt.pol===s.pol);
 // combos de drones : comparés au meilleur circuit possible, calculé en essayant tout
 {let worst=1,exact=0,runs=0;const all=[...BASE,...HYB];for(let t=0;t<200;t++){s=newState();s.up.terrasse=2+t%2;s.up.bobine=t%3?0:4;s.up.prisme=t%4?0:4;for(let i=0;i<36;i++)if(isOpen(s,i)&&Math.random()<.8){s.grid[i]=P(all[Math.random()*(t%2?6:24)|0]);s.grid[i].r=60}
  const L=tech(s,'bobine')?4:5,ok=i=>pickable(s,i);let top=0;const go=c=>{top=Math.max(top,chainValue(s,c));if(c.length<L)for(const[j,d]of NEAR[c[c.length-1]])if(d<=(tech(s,'bobine')?2:1)&&ok(j)&&!c.includes(j))go([...c,j])};for(let i=0;i<36;i++)if(ok(i))go([i]);
  const b=bestChain(s,ok,L),q=chainValue(s,b)/top;assert(b.length<=L&&b.every((i,n)=>!n||linkable(s,b[n-1],i)));worst=Math.min(worst,q);runs++;if(q>1-1e-9)exact++}
  console.log('combos de drones : '+exact+'/'+runs+' parfaits, pire cas '+(worst*100).toFixed(1)+' %');assert(worst>.9);
  // en jeu : les combos sortent, le joueur reste prioritaire, et rien ne reste bloqué
  s=newState();s.up={terrasse:3,drone:3,combo:4,bobine:4};for(let i=0;i<36;i++)s.grid[i]=P([0,1,14,15][i%4],0);const dr=[];dr.hold=[14];let n=0,len=0;const h0=s.harv;for(let t=0;t<1200;t++)step(s,dr,.1,()=>{},c=>{assert(!c.includes(14));n++;len+=c.length});assert(n>5&&len/n>3&&s.harv>h0+40&&s.grid[14].g>=1,'cadence '+n+' '+len/n);
  s.pause=true;dr.hold=null;const h1=s.harv;for(let t=0;t<600;t++)step(s,dr,.1,()=>{},()=>{});assert(s.harv===h1&&dr.every((d,i)=>!d.path&&Math.abs(d.x+.6)<.01&&Math.abs(d.y-i*.9)<.01)&&offline(s,9999)===0&&cleanState(JSON.parse(JSON.stringify(s))).pause);s.pause=false;for(let t=0;t<300;t++)step(s,dr,.1,()=>{},()=>{});assert(s.harv>h1);
  s.up.combo=0;for(let t=0;t<50;t++)step(s,dr,.1,()=>{});assert(dr.every(d=>!d.path));
  s.up.combo=10;s.up.bobine=12;for(const p of s.grid){p.g=1;p.r=60}let mx=0;for(let q=0;q<5;q++){const g=chainSearch(s,i=>pickable(s,i),12);for(;;){const t0=performance.now(),r=g.next();if(q)mx=Math.max(mx,performance.now()-t0);if(r.done)break}}console.log('plus longue étape de calcul : '+mx.toFixed(1)+' ms')}
 // naissance en cours : les drones laissent les parents, avec ou sans combos, puis reprennent
 for(const combo of [0,4])for(const k of HYB){const m0=PLANTS[k].need.map(c=>c[0]);if(m0.includes('free')||m0.includes('kinds'))continue;s=newState();s.up={terrasse:3,drone:5,bobine:4,combo,nutri:6,main:6};const[a,b]=PLANTS[k].from;for(let i=0;i<36;i++)s.grid[i]=P(1);s.grid[14]=P(a,.97);s.grid[15]=P(b,.6);s.grid[16]=null;for(const c of PLANTS[k].need){if(c[0]==='near')s.grid[20]=P(c[1]);if(c[0]==='wx')s.wx={k:c[1],t:1e6}}if(m0.includes('light'))s.up.reflet=3;
  s.found=HYB.filter(q=>q!==k);const dr=[],br={};let born=null,t=0;dr.lock=breedLock(s,br);for(;t<9000&&!born;t++){step(s,dr,.1,i=>assert(i!==14&&i!==15,'parent récolté '+PLANTS[k].name));if(t%5===0){born=stepBreed(s,br,.5);dr.lock=breedLock(s,br)}}
  assert(born&&born.k===k,'pas née '+PLANTS[k].name);const x0=s.harv;s.wx=null;dr.lock=breedLock(s,br);assert(dr.lock.size===0);let again=false;for(let q=0;q<4000&&!again;q++)step(s,dr,.1,i=>{if(i===14||i===15)again=true});assert(again,'jamais relâchée')}
 // ancienne sauvegarde sans les nouveaux champs, et sauvegarde abîmée
 const old=cleanState({grid:[{k:2,g:.5,lamp:true}],lm:7});assert(cleanState({grid:[],seen:6}).seen===BASE.length&&cleanState({grid:[],seen:2}).seen===2);assert(!('lamp' in old.grid[0])&&(old.grid[0].g=1,pickable(old,0)));assert(old.pol===0&&old.found.length===0&&old.grid[0].v===0);assert(cleanState({grid:[],found:[6,99,'x',6]}).found.length===1);
 console.log('plantes : ok');
})()`);
