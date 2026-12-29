// Robot joueur : vérifie le rythme de progression. Lancer avec : node test/sim.js
const vm = require('vm'), fs = require('fs'), path = require('path');
const src = ['data', 'core'].map(f => fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8')).join('\n');
vm.runInThisContext(src + `
;(function(){
 const s=newState(),dr=[];let T=0,ld=0;const at=m=>console.log((T/60).toFixed(1).padStart(6)+' min  '+m);
 const once={};const log=m=>{if(!once[m]){once[m]=1;at(m)}};
 while(T<4*3600&&s.district<4){
  T+=.25;step(s,dr,.25,()=>{});
  if(T%1<.25){ // environ un geste par seconde
   let i=s.grid.findIndex(p=>p&&p.g>=1&&!p.lamp);
   if(i>=0)harvest(s,i);else{i=s.grid.findIndex(p=>p&&p.g<1);if(i>=0)boost(s,i)}
  }
  if(T%5<.25){
   const free=s.grid.map((p,i)=>!p&&isOpen(s,i)?i:-1).filter(i=>i>=0);
   let best=0;for(let k=0;k<s.seen;k++)if(seedCost(s,k)<=s.lm)best=k;
   if(free.length){if(plant(s,free[(free.length/2)|0],best))log(s.district+': '+PLANTS[best].name)}
   else{ // remplace la plus faible
    let w=-1;s.grid.forEach((p,i)=>{if(p&&p.k<best&&(w<0||p.k<s.grid[w].k))w=i});
    const cnt=s.grid.filter(p=>p&&p.k===1).length;
    if(w>=0&&!(s.grid[w].k===1&&cnt<=2&&best<4)&&s.lm>seedCost(s,best)*1.2){pull(s,w);plant(s,w,best);log(s.district+': '+PLANTS[best].name)}
   }
   const ks=Object.keys(UPGRADES).filter(k=>k!=='batterie'&&k!=='luciole').sort((a,b)=>upCost(s,a)-upCost(s,b));
   if(upCost(s,ks[0])<=s.lm*.6||(!free.length&&upCost(s,ks[0])<=s.lm)){const n=lvl(s,ks[0]);buyUp(s,ks[0]);if(['drone','terrasse'].includes(ks[0]))log(s.district+': '+ks[0]+' '+(n+1))}
   if(mutGain(s)){at('=== SURCHARGE '+s.district+' gain '+mutGain(s));surge(s);dr.length=0;let c=1;while(c){c=0;for(const k in LAB)if(buyLab(s,k))c=1}}
  }
 }
 at('fin quartier '+s.district+' run '+fmt(s.run)+'/'+fmt(goalOf(s))+' taux '+fmt(ratePerSec(s)));
 const c=cleanState(JSON.parse(JSON.stringify(s)));if(JSON.stringify(c.grid)!==JSON.stringify(s.grid))throw Error('sauvegarde');
 if(cleanState({grid:[{k:99}],lm:-5}).lm!==12)throw Error('nettoyage');
})()`);
