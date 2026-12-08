// Parkur ölçümü: her tema için yarış süresi, DNF ve finiş yakınlığı.
// Kullanım: node scripts/parkur-olcum.mjs [tema,tema,...] [bilye=32] [tohum=425]
import {Race} from '../shared/race.mjs';
import {THEMES} from '../shared/track.mjs';
const themes=(process.argv[2]&&process.argv[2]!=='hepsi'?process.argv[2].split(','):Object.keys(THEMES));
const n=+process.argv[3]||32,seed=+process.argv[4]||425;
for(const theme of themes){
 const t0=performance.now();
 const r=new Race();r.seed=seed;r.selectTrack(theme);
 for(let i=0;i<n;i++)r.admit({id:'g'+i,name:'Oyuncu '+i},'e'+i);
 r.begin();let steps=0,boosts=0;
 const origEmit=r.emit.bind(r);r.emit=(type,...a)=>{if(type==='boost')boosts++;return origEmit(type,...a);};
 while(r.phase==='race'&&steps++<28801)r.step(1/120);
 const fin=r.results.filter(p=>p.finish!==null).map(p=>p.finish).sort((a,b)=>a-b);
 const dnf=r.active.filter(p=>p.dnf).length;
 if(r.phase!=='results'||dnf||fin.length<Math.min(n,10))throw new Error(theme+' finiş doğrulaması başarısız');
 const f=x=>x===undefined?'-':x.toFixed(1);
 console.log(theme.padEnd(8),'süre',f(r.time),'| bitiren',fin.length+'/'+n,'| DNF',dnf,'| 1.',f(fin[0]),'3.',f(fin[2]),'10.',f(fin[9]),'son',f(fin.at(-1)),'| hız bandı',boosts,'| gerçek',((performance.now()-t0)/1000).toFixed(0)+'sn');
}
