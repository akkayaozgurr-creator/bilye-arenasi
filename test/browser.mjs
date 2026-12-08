import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { Race } from '../shared/race.mjs';
const dir=mkdtempSync(join(tmpdir(),'arena-browser-')),base='http://127.0.0.1:18787';
mkdirSync('test-results',{recursive:true});
// Use a repeatable layout for the captured UI compositions.
const fixture=new Race();
fixture.seed=123;
writeFileSync(join(dir,'session.json'),JSON.stringify({mode:'demo',race:fixture.save()}));
const child=spawn(process.execPath,['server.mjs'],{env:{...process.env,BILYE_PORT:'18787',BILYE_DATA_DIR:dir},stdio:'inherit'});
let browser;
try{
  let ready=false;for(let i=0;i<100;i++){try{if((await fetch(base+'/config')).ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,100));}
  assert.ok(ready);
  browser=await chromium.launch({executablePath:process.env.ARENA_TEST_CHROMIUM,headless:true,args:['--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
  const page=await browser.newPage({viewport:{width:1040,height:720}});
  const navigation={waitUntil:'domcontentloaded',timeout:90000};
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base,navigation);await page.waitForFunction(()=>window.__arena?.state);
  await page.selectOption('#quality','low');
  await page.click('#auto'); // Capture lobby compositions without an automatic countdown.
  assert.equal(await page.locator('#entryMode').inputValue(),'like');
  await page.fill('#demoName','Özgür ŞİĞ');await page.click('#gift');
  await page.waitForFunction(()=>window.__arena.marbleCount===1 && window.__arena.state.likes===1);
  await page.selectOption('#entryMode','comment');
  await page.waitForFunction(()=>window.__arena.state.entryMode==='comment');
  await page.fill('#demoName','Özgür ŞİĞ');await page.click('#gift');
  await page.waitForFunction(()=>window.__arena.marbleCount===1);
  await page.selectOption('#entryMode','gift');
  await page.waitForFunction(()=>window.__arena.state.entryMode==='gift');
  for(const n of [1,3,9,100]){
    await page.evaluate(async count=>{
      const {token}=await(await fetch('/config')).json();
      for(let i=window.__arena.marbleCount;i<count;i++){
        const name=i===0?'Özgür ŞİĞ':'İzleyici '+i;
        const response=await fetch('/control',{method:'POST',headers:{'Content-Type':'application/json','X-Arena-Token':token},body:JSON.stringify({action:'demoGift',name})});
        if(!response.ok)throw new Error('Test participant could not join');
      }
    },n);
    await page.waitForFunction(count=>window.__arena.marbleCount===count,n);
    assert.equal(await page.locator('#labels .name-label').count(),n);
  }
  for(const theme of ['citygp','desertgp','mountaingp','marinagp','forestgp','glaciergp','volcanogp','highwaygp','lunargp','dockgp']){
    await page.selectOption('#trackSelect',theme);await page.waitForFunction(key=>window.__arena.state.theme===key,theme);
    assert.equal(await page.locator('#trackSelect').inputValue(),theme);
  }
  assert.equal(await page.evaluate(()=>new Set(window.__arena.state.active.map(p=>p.color)).size),100);
  const monitor=await browser.newPage({viewport:{width:270,height:480}});
  monitor.on('pageerror',e=>{errors.push(e.message);console.error('Broadcast:',e.message);});
  await monitor.goto(base+'/?broadcast=1',navigation);
  await monitor.waitForFunction(()=>window.__arena?.state!=null,null,{polling:100,timeout:60000});
  assert.equal(await monitor.locator('#deskReturn').isVisible(),false);
  await monitor.setViewportSize({width:1889,height:943});
  const rect=await monitor.locator('#stage').boundingBox();
  assert.ok(Math.abs(rect.width/rect.height-9/16)<.001);
  assert.ok(Math.abs(rect.x-(1889-rect.width)/2)<1);
  assert.ok(await monitor.locator('#deskReturn').isVisible());
  const opened=monitor.waitForEvent('popup');await monitor.keyboard.press('m');
  const desk=await opened;await desk.waitForURL(base+'/',{waitUntil:'domcontentloaded',timeout:90000});
  assert.ok(await desk.locator('#desk').isVisible());await desk.close();
  assert.ok(monitor.url().endsWith('?broadcast=1'));
  await monitor.setViewportSize({width:270,height:480});
  for(const [id,key] of [['closePass','close']]){
    for(const enabled of [false,true]){
      await page.bringToFront();
      const response=page.waitForResponse(res=>res.url()===base+'/control' && res.request().postDataJSON()?.setting===key);
      await page.setChecked('#'+id,enabled);
      assert.equal((await response).status(),200);
      await monitor.bringToFront();
      await monitor.waitForFunction(([k,v])=>window.__arena?.state?.director[k]===v,[key,enabled],{polling:100,timeout:60000});
    }
  }
  await page.selectOption('#camera','side');
  await monitor.waitForFunction(()=>window.__arena.state.director.camera==='side');
  await monitor.close();
  await page.fill('#demoName','Özgür ŞİĞ');await page.click('#gift');await page.waitForTimeout(150);
  assert.equal(await page.evaluate(()=>window.__arena.state.active.length),100);
  await page.fill('#demoName','<img src=x onerror=alert(1)>');await page.click('#gift');
  await page.waitForFunction(()=>window.__arena.state.queue.length===1);
  assert.equal(await page.locator('#stage img').count(),0);
  await page.click('#start');await page.waitForFunction(()=>window.__arena.state.phase==='race');
  assert.equal(await page.locator('#replayPass,#replayBadge').count(),0);
  await page.locator('#stage.race-only').waitFor();
  for(const overlay of ['.hud','.bottom-hud','#leaders','#event','#invite']){
    assert.equal(await page.locator('#stage '+overlay).isVisible(),false);
  }
  assert.ok(await page.locator('#standingsDesk').isVisible());
  await page.locator('#stage').screenshot({path:'test-results/race.png'});
  await page.click('#pause');await page.waitForFunction(()=>window.__arena.state.paused);
  const t=await page.evaluate(()=>window.__arena.state.time);await page.waitForTimeout(400);
  assert.equal(await page.evaluate(()=>window.__arena.state.time),t);
  // Keep this round paused while another WebGL window starts on software renderers.
  await page.reload(navigation);await page.waitForFunction(()=>window.__arena?.state?.phase==='race');
  assert.equal(await page.evaluate(()=>window.__arena.state.active.length),100);
  const out=await browser.newPage({viewport:{width:1080,height:1920}});
  out.on('pageerror',e=>errors.push(e.message));await out.goto(base+'/?broadcast=1',navigation);
  await out.bringToFront();await out.waitForFunction(()=>window.__arena?.marbleCount===100,null,{polling:100,timeout:60000});await out.waitForTimeout(1500);
  assert.equal(await out.locator('#desk').isVisible(),false);
  await out.screenshot({path:'test-results/broadcast-1080x1920.png'});
  writeFileSync('test-results/validation.json',JSON.stringify({errors,marbles:100,viewport:[1080,1920],fps:await out.locator('#fps').textContent(),note:'Software-rendered CI FPS is not desktop hardware performance.'},null,2));
  await page.bringToFront();await page.click('#pause');await out.bringToFront();await out.waitForFunction(time=>window.__arena.state.time>time,t,{polling:100});
  assert.deepEqual(errors,[]);
}finally{
  await browser?.close();child.kill();await once(child,'exit');rmSync(dir,{recursive:true,force:true});
}
