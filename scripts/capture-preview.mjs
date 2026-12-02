import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {mkdirSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
import {Race} from '../shared/race.mjs';

mkdirSync('test-results',{recursive:true});
const browser=await chromium.launch({executablePath:process.env.ARENA_TEST_CHROMIUM,headless:true,args:['--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
try{
 for(const shot of ['neon','ice','lava','podium']){
  const key=shot==='podium'?'neon':shot;
  const race=new Race();race.seed=8621;race.selectTrack(key);
  for(const name of ['Ada','Deniz','İpek','Bora','Eylül','Mert','Lina','Özgür','Arda','Nil','Can','Ela'])race.admit({id:name,name},name);
  race.begin();
  while(race.rank()[0].s<45)race.step(1/120);
  if(shot==='podium')while(race.phase==='race')race.step(1/120);
  race.paused=true;
  const dir=mkdtempSync(join(tmpdir(),'arena-preview-'));
  writeFileSync(join(dir,'session.json'),JSON.stringify({mode:'demo',race:race.save()}));
  const child=spawn(process.execPath,['server.mjs'],{env:{...process.env,BILYE_PORT:'18789',BILYE_DATA_DIR:dir},stdio:'ignore'});
  try{
   const base='http://127.0.0.1:18789';
   for(let i=0;i<100;i++){try{if((await fetch(base+'/config')).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
   const page=await browser.newPage({viewport:{width:640,height:1024}});
   const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
   page.on('response',r=>{if(r.url().includes('/textures/') && !r.ok())errors.push(r.url()+' '+r.status());});
   await page.goto(base+'/?broadcast=1');await page.waitForFunction(()=>window.__arena?.marbleCount===12);
   async function view(value){
    await page.evaluate(async value=>{
     const {token}=await(await fetch('/config')).json();
     const res=await fetch('/control',{method:'POST',headers:{'X-Arena-Token':token,'Content-Type':'application/json'},body:JSON.stringify({action:'camera',value})});
     if(!res.ok)throw Error('Camera rejected');
    },value);
    await page.waitForFunction(v=>window.__arena.state.director.camera===v,value);
    const before=await page.evaluate(()=>window.__arena.frames);
    await page.waitForFunction(n=>window.__arena.assetsReady&&window.__arena.frames>=n+3,before,{polling:200,timeout:90000});
   }
   if(shot==='podium'){await page.waitForFunction(()=>document.querySelectorAll('#podiumRows .podium-row').length===10);await page.waitForTimeout(1400);await page.screenshot({path:'test-results/podium.png'});}
   else{await view('side');await page.screenshot({path:'test-results/'+key+'-side.png'});
   await view('overview');await page.screenshot({path:'test-results/'+key+'-track.png'});}
   await page.close();if(errors.length)throw new Error(errors.join('\n'));
  }finally{const stopped=once(child,'exit');child.kill();await stopped;rmSync(dir,{recursive:true,force:true});}
 }
}finally{await browser.close();}
