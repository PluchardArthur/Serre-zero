// Robot joueur : vérifie le rythme de progression. Lancer avec : node test/sim.js
const vm = require('vm'), fs = require('fs'), path = require('path');
globalThis.process = process;
const src = ['data', 'core'].map(f => fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8')).join('\n');
vm.runInThisContext(src + `
;(function(){
 const s=newState();let dr=[[],[],[]];let T=0,ld=0;const at=m=>console.log((T/60).toFixed(1).padStart(6)+' min  '+m);
 const SLOW=+(process.env.SLOW||1);let hole=-99;const br={};let chains=0,len=0,orders=0;const once={};const log=m=>{if(!once[m]){once[m]=1;at(m)}};
 while(T<4*3600&&s.district<(+process.env.Q||4)){
  T+=.25;stepAll(s,dr,.25,()=>{});if(T%20<.25)goFloor(s,(T/20|0)%floorCount(s)); // il fait le tour des étages
  if(T%SLOW<.25){ // environ un geste par seconde
   const st=s.grid.map((p,i)=>i).filter(i=>pickable(s,i));
   if(st.length>=Math.min(chainMax(s),s.grid.filter(Boolean).length*.5)){let bc=[];for(const i of st){const c=[i];while(c.length<chainMax(s)){const o=NEAR[c[c.length-1]].filter(([j,d])=>d===1&&pickable(s,j)&&!c.includes(j)).map(q=>q[0]).sort((x,y)=>(s.grid[x].k===s.grid[c[c.length-1]].k)-(s.grid[y].k===s.grid[c[c.length-1]].k));if(!o.length)break;c.push(o[0])}if(c.length>bc.length)bc=c}harvestChain(s,bc);chains++;len+=bc.length}
   else{const i=s.grid.findIndex(p=>p&&p.g<1&&!p.v);if(i>=0)boost(s,i)}
   stepGlitch(s,1);s.grid.forEach((p,i)=>{if(p&&p.v>3)cure(s,i)});const q=stepOrder(s,1);if(q==='done'){orders++;endOrder(s,30)}if(q==='late')endOrder(s,15);
   stepWeather(s,1);const bb=stepBreed(s,br,1);if(bb)log('espèce '+PLANTS[bb.k].name);
   if(T%60<.25){const bs=[...Array(36).keys()].filter(i=>s.grid[i]&&NEAR[i].some(([j,d])=>d===1&&s.grid[j]&&hybridOf(s.grid[i].k,s.grid[j].k)>=0&&!s.found.includes(hybridOf(s.grid[i].k,s.grid[j].k))));if(bs.length&&!s.grid.some((p,i)=>!p&&isOpen(s,i))){const v=s.grid.map((p,i)=>i).filter(i=>s.grid[i]&&!bs.slice(0,2).includes(i)&&touching(i,bs[0]));if(v.length){pull(s,v[0]);hole=T}}}
  }
  if(T%5<.25){
   const free=s.grid.map((p,i)=>!p&&isOpen(s,i)?i:-1).filter(i=>i>=0);
   let best=0;for(const k of BASE.slice(0,s.seen))if(seedCost(s,k)<=s.lm&&Math.random()<.85)best=k;
   if(free.length){if(T-hole>45&&plant(s,free[(free.length/2)|0],best))log(s.district+': '+PLANTS[best].name)}
   else{ // remplace la plus faible
    let w=-1;s.grid.forEach((p,i)=>{if(p&&PLANTS[p.k].cost<PLANTS[best].cost&&(w<0||PLANTS[p.k].cost<PLANTS[s.grid[w].k].cost))w=i});
    if(w<0&&s.grid.every((p,i)=>!isOpen(s,i)||p)){}const cnt=s.grid.filter(p=>p&&p.k===1).length;
    if(w>=0&&!(s.grid[w].k===1&&cnt<=2&&best<4)&&s.lm>seedCost(s,best)*1.2){pull(s,w);plant(s,w,best);log(s.district+': '+PLANTS[best].name)}
   }
   const ks=Object.keys(UPGRADES).filter(k=>k!=='batterie'&&k!=='luciole').sort((a,b)=>upCost(s,a)-upCost(s,b));
   if(upCost(s,ks[0])<=s.lm*.6||(!free.length&&upCost(s,ks[0])<=s.lm)){const n=lvl(s,ks[0]);buyUp(s,ks[0]);if(['drone','terrasse','etage'].includes(ks[0]))log(s.district+': '+ks[0]+' '+(n+1))}
   if(mutGain(s)){at('=== SURCHARGE '+s.district+' gain '+mutGain(s));surge(s);dr=[[],[],[]];let c=1;while(c){c=0;for(const k in LAB)if(buyLab(s,k))c=1}}
  }
 }
 at('circuits '+chains+' longueur '+(len/chains).toFixed(1)+' espèces '+s.found.length+' commandes '+orders+' pollen '+s.pol);at('fin quartier '+s.district+' run '+fmt(s.run)+'/'+fmt(goalOf(s))+' taux '+fmt(ratePerSec(s)));
 const c=cleanState(JSON.parse(JSON.stringify(s)));if(c.grid.map(p=>p&&p.k).join()!==s.grid.map(p=>p&&p.k).join())throw Error('sauvegarde');
 if(cleanState({grid:[{k:99}],lm:-5}).lm!==12)throw Error('nettoyage');
})()`);
