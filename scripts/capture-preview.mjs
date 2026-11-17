import {chromium} from 'playwright';import {spawn} from 'node:child_process';import{readFileSync,writeFileSync,mkdtempSync,rmSync}from'node:fs';import{tmpdir}from'node:os';import{join}from'node:path';import{once}from'node:events';
const browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
try{for(const key of ['nature','ice','lava']){
 const dir=mkdtempSync(join(tmpdir(),'arena-preview-'));writeFileSync(join(dir,'session.json'),readFileSync('test-results/'+key+'-session.json'));
 const child=spawn(process.execPath,['server.mjs'],{env:{...process.env,BILYE_PORT:'18789',BILYE_DATA_DIR:dir},stdio:'ignore'});
 try{for(let i=0;i<100;i++){try{if((await fetch('http://127.0.0.1:18789/config')).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
 const page=await browser.newPage({viewport:{width:1440,height:1100}});page.on('pageerror',e=>console.error(e));await page.goto('http://127.0.0.1:18789');await page.waitForFunction(()=>window.__arena?.state);await page.selectOption('#camera','overview');await page.waitForTimeout(2000);await page.locator('#stage').screenshot({path:'test-results/'+key+'-turn.png'});
 await page.selectOption('#camera','close');await page.waitForTimeout(2000);await page.locator('#stage').screenshot({path:'test-results/'+key+'-marble.png'});await page.close();
 }finally{child.kill();await once(child,'exit');rmSync(dir,{recursive:true,force:true});}
}}finally{await browser.close();}
