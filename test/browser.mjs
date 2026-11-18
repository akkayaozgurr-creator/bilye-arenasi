import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { once } from 'node:events';
const dir=mkdtempSync(join(tmpdir(),'arena-browser-')),base='http://127.0.0.1:18787';
mkdirSync('test-results',{recursive:true});
const child=spawn(process.execPath,['server.mjs'],{env:{...process.env,BILYE_PORT:'18787',BILYE_DATA_DIR:dir},stdio:'inherit'});
let browser;
try{
  let ready=false;for(let i=0;i<100;i++){try{if((await fetch(base+'/config')).ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,100));}
  assert.ok(ready);
  browser=await chromium.launch({executablePath:process.env.ARENA_TEST_CHROMIUM,headless:true,args:['--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
  const page=await browser.newPage({viewport:{width:1440,height:1100}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base);await page.waitForFunction(()=>window.__arena?.state);
  await page.click('#auto'); // Capture lobby compositions without an automatic countdown.
  for(const n of [1,3,9,32]){
    await page.click('#reset');await page.waitForFunction(()=>window.__arena.state.active.length===0);
    await page.evaluate(async(count)=>{
      const{token}=await(await fetch('/config')).json();
      await fetch('/control',{method:'POST',headers:{'Content-Type':'application/json','X-Arena-Token':token},body:JSON.stringify({action:'auto'})});
      for(let i=0;i<count;i++)await fetch('/control',{method:'POST',headers:{'Content-Type':'application/json','X-Arena-Token':token},body:JSON.stringify({action:'demoGift',name:i===0?'Özgür ŞİĞ':'İzleyici '+i})});
    },n);
    await page.waitForFunction(count=>window.__arena.marbleCount===count,n);
    await page.waitForTimeout(900);await page.locator('#stage').screenshot({path:'test-results/lobby-'+n+'.png'});
    if(n===32)console.log('ARENA_PREVIEW_LOBBY='+(await page.locator('#stage').screenshot({type:'jpeg',quality:65})).toString('base64'));
  }
  for(const theme of ['nature','ice','lava','neon']){
    await page.selectOption('#trackSelect',theme);await page.waitForFunction(key=>window.__arena.state.theme===key,theme);
    await page.waitForTimeout(650);await page.locator('#stage').screenshot({path:'test-results/'+theme+'-lobby.png'});
  }
  assert.equal(await page.evaluate(()=>new Set(window.__arena.state.active.map(p=>p.color)).size),32);
  const monitor=await browser.newPage();
  await monitor.goto(base+'/?broadcast=1');
  for(const [id,key] of [['closePass','close'],['replayPass','replay']]){
    await page.uncheck('#'+id);await monitor.waitForFunction(k=>window.__arena?.state?.director[k]===false,key);
    await page.check('#'+id);await monitor.waitForFunction(k=>window.__arena?.state?.director[k]===true,key);
  }
  await monitor.close();
  await page.fill('#demoName','Özgür ŞİĞ');await page.click('#gift');await page.waitForTimeout(150);
  assert.equal(await page.evaluate(()=>window.__arena.state.active.length),32);
  await page.fill('#demoName','<img src=x onerror=alert(1)>');await page.click('#gift');
  await page.waitForFunction(()=>window.__arena.state.queue.length===1);
  assert.equal(await page.locator('#stage img').count(),0);
  await page.click('#start');await page.waitForFunction(()=>window.__arena.state.phase==='race');
  await page.waitForFunction(()=>window.__arena.replay,null,{timeout:60000});
  const replayTime=await page.evaluate(()=>window.__arena.state.time);
  await page.waitForTimeout(700);
  assert.ok(await page.evaluate(()=>window.__arena.state.time)>replayTime,'live simulation continues during replay');
  await page.locator('#stage').screenshot({path:'test-results/replay.png'});
  console.log('ARENA_PREVIEW_REPLAY='+(await page.locator('#stage').screenshot({type:'jpeg',quality:65})).toString('base64'));
  await page.waitForFunction(()=>!window.__arena.replay);
  await page.locator('#stage').screenshot({path:'test-results/race.png'});
  console.log('ARENA_PREVIEW_RACE='+(await page.locator('#stage').screenshot({type:'jpeg',quality:65})).toString('base64'));
  await page.click('#pause');await page.waitForFunction(()=>window.__arena.state.paused);
  const t=await page.evaluate(()=>window.__arena.state.time);await page.waitForTimeout(400);
  assert.equal(await page.evaluate(()=>window.__arena.state.time),t);await page.click('#pause');
  await page.reload();await page.waitForFunction(()=>window.__arena?.state?.phase==='race');
  assert.equal(await page.evaluate(()=>window.__arena.state.active.length),32);
  const out=await browser.newPage({viewport:{width:1080,height:1920}});
  out.on('pageerror',e=>errors.push(e.message));await out.goto(base+'/?broadcast=1');
  await out.waitForFunction(()=>window.__arena?.marbleCount===32);await out.waitForTimeout(1500);
  assert.equal(await out.locator('#desk').isVisible(),false);
  await out.screenshot({path:'test-results/broadcast-1080x1920.png'});
  writeFileSync('test-results/validation.json',JSON.stringify({errors,marbles:32,viewport:[1080,1920],fps:await out.locator('#fps').textContent(),note:'Software-rendered CI FPS is not desktop hardware performance.'},null,2));
  assert.deepEqual(errors,[]);
}finally{
  await browser?.close();child.kill();await once(child,'exit');rmSync(dir,{recursive:true,force:true});
}
