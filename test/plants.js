// Vérifie circuits, croisements, glitchs et commandes : node test/plants.js
const vm = require('vm'), fs = require('fs'), path = require('path'), assert = require('assert');
globalThis.assert = assert;
vm.runInThisContext(['data', 'core'].map(f => fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8')).join('\n') + `;(function(){
 const no=()=>.99,P=(k,g=1)=>({k,g,r:0,v:0});let s=newState();s.up.terrasse=3;
 [0,1,2].forEach((k,i)=>s.grid[i]=P(k));const m=chainMult(s,[0,1,2]);assert(Math.abs(m-1.4)<1e-9);const cv=chainValue(s,[0,1,2]),q=harvestChain(s,[0,1,2],no);assert(Math.abs(cv-q.total)<1e-6,'gain annoncé');assert(q.res.length===3&&q.pol===1&&s.grid[0].g===0);
 // orchidée : emporte ses voisines mûres
 s=newState();s.up.terrasse=3;s.grid[7]=P(11);s.grid[8]=P(0);s.grid[1]=P(0,.5);assert(harvestChain(s,[7],no).res.length===2);
 // naissances : chaque recette naît quand tout est réuni, et chaque condition retirée la bloque
 const set={light:s=>{s.up.reflet=60},ripe:()=>{},gear:(s,c)=>{s.up[c[1]]=c[2]},near:(s,c)=>{s.grid[20]=P(c[1])},wx:(s,c)=>{s.wx={k:c[1],t:99}},free:()=>{},dark:()=>{},mast:(s,c,k)=>{for(const p of PLANTS[k].from)s.xp[p]=mastNeed(p,c[1]-1)},kinds:s=>{[0,1,2,3,14,15,24,25,26,27,28,29].forEach((k,n)=>s.grid[n<6?30+n:n-6]=P(k))}};
 for(const k of HYB){const mk=skip=>{const s=newState();s.up.terrasse=3;s.found=HYB.filter(q=>q!==k);const[a,b]=PLANTS[k].from;s.grid[14]=P(a);s.grid[15]=P(b);for(const c of PLANTS[k].need)if(c!==skip)set[c[0]](s,c,k);if(skip&&skip[0]==='dark'){s.grid[13]=P(8);s.up.reflet=9}if(skip&&skip[0]==='ripe')s.grid[14].g=.2;if(skip&&skip[0]==='free')for(const[j,d]of NEAR[14].concat(NEAR[15]))if(d===1&&!s.grid[j]&&j!==16)s.grid[j]=P(0);return s};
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
 {let worst=1,exact=0,runs=0;const all=[...BASE,...HYB];for(let t=0;t<200;t++){s=newState();s.up.terrasse=2+t%2;s.up.bobine=t%3?0:4;s.up.prisme=t%4?0:4;for(let i=0;i<36;i++)if(isOpen(s,i)&&Math.random()<.8){s.grid[i]=P(all[Math.random()*(t%2?6:PLANTS.length)|0]);s.grid[i].r=60}
  const L=tech(s,'bobine')?4:5,ok=i=>pickable(s,i);let top=0;const go=c=>{top=Math.max(top,chainValue(s,c));if(c.length<L)for(const[j,d]of NEAR[c[c.length-1]])if(d<=(tech(s,'bobine')?2:1)&&ok(j)&&!c.includes(j))go([...c,j])};for(let i=0;i<36;i++)if(ok(i))go([i]);
  const b=bestChain(s,ok,L),q=chainValue(s,b)/top;assert(b.length<=L&&b.every((i,n)=>!n||linkable(s,b[n-1],i)));worst=Math.min(worst,q);runs++;if(q>1-1e-9)exact++}
  console.log('combos de drones : '+exact+'/'+runs+' parfaits, pire cas '+(worst*100).toFixed(1)+' %');assert(worst>.9);
  // en jeu : les combos sortent, le joueur reste prioritaire, et rien ne reste bloqué
  s=newState();s.up={terrasse:3,drone:3,combo:4,bobine:4};for(let i=0;i<36;i++)s.grid[i]=P([0,1,14,15][i%4],0);const dr=[];dr.hold=[14];let n=0,len=0;const h0=s.harv;for(let t=0;t<1200;t++)step(s,dr,.1,()=>{},c=>{assert(!c.includes(14));n++;len+=c.length});assert(n>5&&len/n>3&&s.harv>h0+40&&s.grid[14].g>=1,'cadence '+n+' '+len/n);
  s.pause=true;dr.hold=null;const h1=s.harv;for(let t=0;t<600;t++)step(s,dr,.1,()=>{},()=>{});assert(s.harv===h1&&dr.every((d,i)=>!d.path&&Math.abs(d.x+.6)<.01&&Math.abs(d.y-i*.9)<.01)&&offline(s,9999)===0&&cleanState(JSON.parse(JSON.stringify(s))).pause);s.pause=false;for(let t=0;t<300;t++)step(s,dr,.1,()=>{},()=>{});assert(s.harv>h1);
  s.up.combo=0;for(let t=0;t<50;t++)step(s,dr,.1,()=>{});assert(dr.every(d=>!d.path));
  s.up.combo=10;s.up.bobine=12;for(const p of s.grid){p.g=1;p.r=60}let mx=0;for(let q=0;q<5;q++){const g=chainSearch(s,i=>pickable(s,i),12);for(;;){const t0=performance.now(),r=g.next();if(q)mx=Math.max(mx,performance.now()-t0);if(r.done)break}}console.log('plus longue étape de calcul : '+mx.toFixed(1)+' ms')}
 // naissance en cours : les drones laissent les parents, avec ou sans combos, puis reprennent
 for(const combo of [0,4])for(const k of HYB){const m0=PLANTS[k].need.map(c=>c[0]);if(m0.includes('free')||m0.includes('kinds'))continue;s=newState();s.up={terrasse:3,drone:5,bobine:4,combo,nutri:6,main:6};const[a,b]=PLANTS[k].from;for(let i=0;i<36;i++)s.grid[i]=P(1);s.grid[14]=P(a,.97);s.grid[15]=P(b,.6);s.grid[16]=null;for(const c of PLANTS[k].need){if(c[0]==='near')s.grid[20]=P(c[1]);if(c[0]==='wx')s.wx={k:c[1],t:1e6}}if(m0.includes('light'))s.up.reflet=12;if(m0.includes('dark'))for(let i=0;i<36;i++)if(![14,15,16].includes(i))s.grid[i]=i%6>4?P(0):null;set.mast(s,[0,2],k);if(m0.includes('mast'))set.mast(s,[0,2],k);for(const c of PLANTS[k].need)if(c[0]==='gear')s.up[c[1]]=Math.max(lvl(s,c[1]),c[2]);
  s.found=HYB.filter(q=>q!==k);const dr=[],br={};let born=null,t=0;dr.lock=breedLock(s,br);for(;t<9000&&!born;t++){step(s,dr,.1,i=>assert(i!==14&&i!==15,'parent récolté '+PLANTS[k].name));if(t%5===0){born=stepBreed(s,br,.5);dr.lock=breedLock(s,br)}}
  assert(born&&born.k===k,'pas née '+PLANTS[k].name);const x0=s.harv;s.wx=null;dr.lock=breedLock(s,br);assert(dr.lock.size===0);let again=false;for(let q=0;q<4000&&!again;q++)step(s,dr,.1,i=>{if(i===14||i===15)again=true});assert(again,'jamais relâchée')}
 // effets de la deuxième vague : chacun change bien ce qu'il annonce
 {const G=(...a)=>{const s=newState();s.up.terrasse=3;for(const[i,k,g]of a)s.grid[i]=P(k,g??1);return s},rel=(s,i)=>valueAt(s,i)/PLANTS[s.grid[i].k].val,near=(a,b,m)=>assert(Math.abs(a-b)<1e-6,m+' '+a+' '+b),mix=n=>1+.15*n;
  const done=new Set(),T=(k,name)=>{assert(PLANTS[k].fx&&name in PLANTS[k].fx,name+' '+k);done.add(name)};let s;
  T(25,'kin');near(rel(G([14,25],[35,25]),14),1.08,'kin');T(26,'ripe');near(rel(G([14,26],[15,0],[13,0,.2]),14),1.15*mix(1),'ripe');T(31,'young');near(rel(G([14,31],[15,0],[13,0,.2]),14),1.2*mix(1),'young');
  T(27,'anyWx');s=G([14,27]);s.wx={k:'orage',t:9};near(rel(s,14),2,'wx');T(52,'moon');s=G([14,52]);s.wx={k:'lune',t:9};near(rel(s,14),4,'lune');s.wx.k='orage';near(rel(s,14),1,'lune');
  T(28,'sun');s=G([14,28],[15,8]);near(rel(s,14),lightX(s,14)*mix(1),'sun');s.up.reflet=60;near(rel(s,14),3*mix(1),'sun max');T(29,'col');near(rel(G([14,29],[2,0],[32,0],[13,29]),14),1.24,'col');
  T(32,'quest');s=G([14,32]);s.ordN=4;near(rel(s,14),1.2,'quest');s.ordN=99;near(rel(s,14),2,'quest');T(34,'edge');near(rel(G([14,34]),14),1,'edge');near(rel(G([0,34]),0),2,'edge');T(35,'best');s=G([14,35]);s.best=10;near(rel(s,14),1.6,'best');
  T(38,'hyb');near(rel(G([14,38],[15,6],[13,0]),14),1.2*mix(2),'hyb');T(46,'base');near(rel(G([14,46],[15,6],[13,0]),14),1.15*mix(2),'base');T(39,'only');near(rel(G([14,39]),14),3,'only');near(rel(G([14,39],[35,39]),14),1,'only');
  T(41,'drone');s=G([14,41]);s.up.drone=5;near(rel(s,14),1.5,'drone');T(43,'gold');s=G([14,43]);s.xp[0]=1e4;s.xp[1]=1e4;near(rel(s,14),1.1,'gold');T(49,'vars');s=G([14,49]);s.vars={0:[1,1,0]};near(rel(s,14)/1.02,1.06,'vars');T(62,'deco');s=G([14,62]);s.deco=[0,1];near(rel(s,14),1.3,'deco');T(63,'found');s=G([14,63]);s.found=[6];near(rel(s,14)/1.04,1.1,'found');
  T(61,'diverse');near(rel(G([14,61],[15,0],[13,1],[8,3],[20,4]),14),3*mix(4),'diverse');near(rel(G([14,61],[15,0],[13,0],[8,3],[20,4]),14),mix(3),'diverse');T(53,'drain');near(rel(G([14,53],[15,5]),14),(1+.2*PLANTS[5].val/PLANTS[53].val)*mix(1),'drain');
  T(48,'row');near(rel(G([14,0],[17,48]),14),1.1,'row');near(rel(G([14,0],[20,48]),14),mix(1),'row');T(42,'cross');near(rel(G([14,0],[17,42],[32,42],[35,42]),14),1.12,'cross');
  T(36,'haste');s=G([14,0],[15,36]);const sp=speedAt(s,14);s.grid[15].v=1;near(sp/speedAt(s,14)*(1+lightAt(s,14)),1.25*(1+(s.grid[15].v=0,lightAt(s,14))),'haste');T(57,'hasteAll');near(speedAt(G([14,0],[35,57],[30,57]),14),1.1,'hasteAll');
  T(30,'growCol');s=G([14,30],[2,0,0],[13,0,0]);harvest(s,14,no);near(s.grid[2].g,.15,'col');near(s.grid[13].g,0,'col');T(56,'growRow');s=G([14,56],[2,0,0],[13,0,0],[35,0,0]);harvest(s,14,no);near(s.grid[2].g+s.grid[13].g+s.grid[35].g,.2,'croix');T(37,'growAll');s=G([14,37],[35,0,0]);harvest(s,14,no);near(s.grid[35].g,.01,'all');
  T(50,'jolt');s=G([14,50],[15,0,0]);assert(harvest(s,14,no).arcs.length===1);near(s.grid[15].g,.25,'jolt');T(33,'pol');s=G([14,33]);for(let i=0;i<6;i++){s.grid[14].g=1;harvest(s,14,no)}assert(s.pol===2);T(54,'again');s=G([14,54]);harvest(s,14,no);near(s.grid[14].g,.4,'again');
  T(51,'auto');s=G([14,51]);let v=valueAt(s,14);near(harvest(s,14,no).v,2*v,'auto');s.grid[14].g=1;near(harvest(s,14,no,1,1).v,v,'auto main');T(40,'tenth');s=G([14,40]);let tot=0;for(let i=0;i<9;i++){s.grid[14].g=1;v=valueAt(s,14);near(harvest(s,14,no,1,1).v,v,'dix')}s.grid[14].g=1;v=valueAt(s,14);near(harvest(s,14,no,1,1).v/v,10,'dix');
  T(60,'wxMore');s=G([14,60]);s.wx={k:'orage',t:10};harvest(s,14,no,1,1);near(s.wx.t,14,'wx+');s.grid[14].g=1;harvest(s,14,no);near(s.wx.t,14,'wx+ drone');
  T(24,'luck');T(55,'luckAura');let c=[0,0,0];for(let i=0;i<60000;i++)[[14,24],[14,0],[14,0]].forEach(([a,k],n)=>{const s=G([a,k]);if(n===2)s.grid[15]=P(55);harvest(s,a,Math.random,1,1);if(s.grid[a].q)c[n]++});assert(Math.abs(c[0]/c[1]-2)<.2&&Math.abs(c[2]/c[1]-2)<.2,'chance '+c);
  T(44,'first');near(chainMult(G([14,44],[15,0]),[14,15]),1.7,'first');near(chainMult(G([14,44],[15,0]),[15,14]),1.2,'first');T(45,'last');near(chainMult(G([14,45],[15,0]),[15,14]),1.7,'last');T(58,'link');near(chainMult(G([14,0],[15,58]),[14,15]),1.6,'link');
  T(47,'full');s=G([14,0],[15,47,.01]);near(lightAt(s,14),.8,'full');T(47,'guard');s=G([14,47]);[8,9,13,15,19,20,21].forEach(i=>s.grid[i]=P(0));s.harv=99;s.vir=0;for(let t=0;t<200;t++)stepGlitch(s,.1);assert(!s.grid.some(p=>p&&p.v),'garde');
  const all=new Set(PLANTS.flatMap(P=>Object.keys(P.fx||{})));for(const f of all)assert(done.has(f),'effet non testé : '+f);assert(BASE.length===30&&HYB.length===34&&HYB.filter(k=>k>=24).every(k=>PLANTS[k].from.every(p=>!isBase(p))));assert(new Set(PLANTS.map(P=>P.name)).size===64);console.log(all.size+' effets vérifiés');}
 // ancienne sauvegarde sans les nouveaux champs, et sauvegarde abîmée
 const old=cleanState({grid:[{k:2,g:.5,lamp:true}],lm:7});const top=(v,n)=>BASE[cleanState({grid:[],seen:n,v}).seen-1];assert(top(undefined,6)===5&&top(undefined,2)===1&&top(2,10)===5&&top(2,3)===14&&cleanState({grid:[],seen:12,v:3}).seen===12,'migration');assert(!('lamp' in old.grid[0])&&(old.grid[0].g=1,pickable(old,0)));assert(old.pol===0&&old.found.length===0&&old.grid[0].v===0);assert(cleanState({grid:[],found:[6,99,'x',6]}).found.length===1);
 console.log('plantes : ok');
})()`);
