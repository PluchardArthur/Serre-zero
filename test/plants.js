// Vérifie circuits, croisements, glitchs et commandes : node test/plants.js
const vm = require('vm'), fs = require('fs'), path = require('path'), assert = require('assert');
globalThis.assert = assert;
vm.runInThisContext(['data', 'core'].map(f => fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8')).join('\n') + `;(function(){
 const no=()=>.99,P=(k,g=1)=>({k,g,lamp:false,r:0,v:0});let s=newState();s.up.terrasse=3;
 [0,1,2].forEach((k,i)=>s.grid[i]=P(k));const m=chainMult(s,[0,1,2]);assert(Math.abs(m-1.4)<1e-9);const q=harvestChain(s,[0,1,2],no);assert(q.res.length===3&&q.pol===1&&s.grid[0].g===0);
 // orchidée : emporte ses voisines mûres
 s=newState();s.up.terrasse=3;s.grid[7]=P(11);s.grid[8]=P(0);s.grid[1]=P(0,.5);assert(harvestChain(s,[7],no).res.length===2);
 // croisements : les 8 recettes existent, une paire stérile est refusée sans rien coûter
 for(let k=NB;k<PLANTS.length;k++){s=newState();s.pol=999;const[a,b]=PLANTS[k].from;s.grid[0]=P(a);s.grid[1]=P(b);const r=cross(s,1,0);assert(r.k===k&&r.fresh&&s.grid[0].k===k&&s.pol===999-PLANTS[k].pol)}
 s=newState();s.pol=99;s.grid[0]=P(0);s.grid[1]=P(5);assert(cross(s,0,1).why&&s.pol===99&&s.grid[0].g===1);s.grid[14]=P(1);assert(cross(s,0,14).why);
 // glitch : se propage aux voisines de même espèce, bloque, puis se soigne
 s=newState();s.harv=99;s.vir=0;for(let i=0;i<36;i++)s.grid[i]=P(0);for(let t=0;t<200;t++)stepGlitch(s,.1);let n=s.grid.filter(p=>p.v).length;assert(n>1&&n<=6);const i=s.grid.findIndex(p=>p.v);assert(harvest(s,i)===null&&!pickable(s,i)&&cure(s,i)&&pickable(s,i));
 for(let t=0;t<600;t++)for(const p of s.grid)if(p.v&&(p.v+=.1)>45)p.v=0;
 // commande : comptée par toute récolte, livrée une fois
 s=newState();s.harv=50;s.ordIn=0;s.grid[14]=P(0);assert(stepOrder(s,1)==='new');for(const o of s.ord.need)o.k=0,o.n=2;for(let j=0;j<2;j++){s.grid[14].g=1;harvest(s,14,no)}assert(stepOrder(s,1)==='done'&&s.pol>=5);
 // ancienne sauvegarde sans les nouveaux champs, et sauvegarde abîmée
 const old=cleanState({grid:[{k:2,g:.5,lamp:true}],lm:7});assert(old.pol===0&&old.found.length===0&&old.grid[0].v===0);assert(cleanState({grid:[],found:[6,99,'x',6]}).found.length===1);
 console.log('plantes : ok');
})()`);
