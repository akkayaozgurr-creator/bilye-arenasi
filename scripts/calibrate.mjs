import {Race} from '../shared/race.mjs';
import {writeFileSync,mkdirSync} from 'node:fs';
mkdirSync('test-results',{recursive:true});
const stats=[];
for(const theme of ['neon','nature','ice','lava','desert','candy','moon','port']){
 const r=new Race();r.selectTrack(theme);
 for(let i=0;i<32;i++)r.admit({id:'g'+i,name:'Oyuncu '+i},'e'+i);
 r.begin();let captured=false;
 for(let i=0;i<28801&&r.phase==='race';i++){
  r.step(1/120);
  if(!captured&&r.rank()[0].s>180){const data=r.save();data.paused=true;writeFileSync('test-results/'+theme+'-session.json',JSON.stringify({mode:'demo',race:data}));captured=true;}
 }
 const row={theme,time:r.time,finishers:r.results.filter(p=>p.finish!==null).length,rescues:r.active.reduce((a,p)=>a+p.rescues,0)};
 console.log(row);stats.push(row);
}
writeFileSync('test-results/timing.json',JSON.stringify(stats,null,2));
