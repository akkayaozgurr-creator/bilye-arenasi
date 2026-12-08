import http from 'node:http';
import { readFileSync, mkdirSync, existsSync } from 'node:fs';
import {writeFile,rename} from 'node:fs/promises';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';
import { WebSocketServer, WebSocket } from 'ws';
import { Race } from './shared/race.mjs';
import { clean } from './shared/track.mjs';
import { ViewerBook } from './lib/viewers.mjs';
import { connectLive } from './lib/tiktok.mjs';

const root=dirname(fileURLToPath(import.meta.url));
const port=Number(process.env.BILYE_PORT || 8787), origin='http://127.0.0.1:'+port;
const dataDir=process.env.BILYE_DATA_DIR ? resolve(process.env.BILYE_DATA_DIR) : join(root,'data');
mkdirSync(dataDir,{recursive:true});
const saveFile=join(dataDir,'session.json');
const token=randomBytes(24).toString('hex');
let saved=null;
if(existsSync(saveFile)){
  try{ saved=JSON.parse(readFileSync(saveFile,'utf8')); }
  catch{ console.error('Kayıt dosyası okunamıyor. Kaybı önlemek için başlatma durduruldu: '+saveFile);process.exit(1); }
}
let race=new Race(saved?.race), mode=saved?.mode || 'demo', username=saved?.username || '';
const cameras=['auto','wide','topten','overview','center','front','drone'];
const director={camera:cameras.includes(saved?.director?.camera)?saved.director.camera:'auto',close:false};
const scorebooks=new Map(saved?.scorebooks||[]);
const otherMode = key => key === 'live' ? 'demo' : 'live';
const sessions = {[mode]:race};
if (saved?.otherRace) sessions[otherMode(mode)] = new Race(saved.otherRace);
function switchRace(nextMode) {
  if (!sessions[nextMode]) {
    const next = new Race();
    next.entryMode = race.entryMode;
    next.wins = new Map(scorebooks.get(nextMode) || []);
    next.updateStandings();
    sessions[nextMode] = next;
  }
  mode = nextMode;
  race = sessions[mode];
}
const books=new Map((saved?.viewerBooks||[]).map(([host,rows])=>[host,new ViewerBook(rows)]));
function bookFor(host) {
  const key=host.toLowerCase();
  if(!books.has(key))books.set(key,new ViewerBook());
  return books.get(key);
}
if(username && sessions.live && !books.has(username.toLowerCase())){
  const old=sessions.live, book=bookFor(username);
  for(const p of [...old.history.slice().reverse().flatMap(h=>h.results),...[...old.wins].map(([id,p])=>({...p,id})),...old.active,...old.queue]){
    if(p.name!==p.id.replace(/^uid:/,''))book.identify(p,p.name);
  }
}
function enterLiveLobby() {
  switchRace('live');
  const old=race, next=new Race();
  next.theme=old.theme;next.entryMode=old.entryMode;next.auto=old.auto;
  next.round=old.phase==='lobby'?old.round:old.round+1;
  next.wins=old.wins;next.history=old.history;next.updateStandings();
  next.seen=old.seen;next.seenSet=old.seenSet;next.likes=old.likes;
  const entrants=old.phase==='lobby'?[...old.active,...old.queue]:[...old.queue,...(old.phase==='results'?[]:old.active.filter(p=>p.finish===null))];
  for(const entrant of entrants)next.admit(entrant);
  sessions.live=race=next;lastEntryNotice='';
}
function resetDemo() {
  const next = new Race();
  next.entryMode = race.entryMode;
  next.wins = new Map(race.wins);
  next.updateStandings();
  sessions.demo = race = next;
}
let connection=username || mode==='live'
  ? {state:'offline',message:'Canlı etkinlikleri almak için TikTok bağlantısını başlat.'}
  : {state:'demo',message:'Deneme modu'};
let connectionGeneration=0;
let liveCommentCount=0;
let lastEntryNotice='';
let stopLive=null, busy=false, storageError=false;
let writing=null,dirty=false;
function persist(){
  dirty=true;
  if(!writing)writing=(async()=>{
    do{
      dirty=false;
      try{
        const data=JSON.stringify({mode,username,director,viewerBooks:[...books].map(([host,book])=>[host,[...book.records.values()]]),scorebooks:[...scorebooks],race:race.save(),otherRace:sessions[otherMode(mode)]?.save()});
        await writeFile(saveFile+'.tmp',data);await rename(saveFile+'.tmp',saveFile);storageError=false;
      }catch{
        storageError=true;race.paused=true;connection={state:'error',message:'Kayıt yazılamadı. Yarış duraklatıldı. Disk alanını kontrol et.'};
        break;
      }
    }while(dirty);
  })().finally(()=>{writing=null;});
  return writing;
}
function snapshot(){return {...race.snapshot(),serverMs:performance.now(),mode,username,hasLiveSession:!!sessions.live,viewerCount:books.get(username.toLowerCase())?.byHandle.size||0,connection,liveCommentCount,lastEntryNotice,storageError,director};}
function broadcast(){
  if(!wss.clients.size)return;
  const message=JSON.stringify(snapshot());
  for(const c of wss.clients) if(c.readyState===WebSocket.OPEN && c.bufferedAmount<65536)c.send(message);
}
const mime={'.webp':'image/webp','.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8'};
const routes={
  '/playout.js':'public/playout.js',
  '/premium-hazards.js':'public/premium-hazards.js','/pack-camera.js':'public/pack-camera.js','/playout.js':'public/playout.js','/elite-scenes.js':'public/elite-scenes.js','/race-video.js':'public/race-video.js','/':'public/index.html','/app.js':'public/app.js','/race-map.js':'public/race-map.js','/timing-tower.js':'public/timing-tower.js','/course-art.js':'public/course-art.js','/materials.js':'public/materials.js','/scenery.js':'public/scenery.js','/grand-prix.js':'public/grand-prix.js','/style.css':'public/style.css',
  '/shared/track.mjs':'shared/track.mjs',
  '/vendor/three.module.js':'node_modules/three/build/three.module.js',
  '/vendor/three.core.js':'node_modules/three/build/three.core.js'
};
const server=http.createServer(async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; object-src 'none'; frame-ancestors 'self'");
  if(req.headers.host!=='127.0.0.1:'+port){res.writeHead(403);res.end('Geçersiz host');return;}
  const url=new URL(req.url,origin);
  if(req.method==='GET' && url.pathname==='/config'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({token}));return;}
  if(req.method==='POST' && url.pathname==='/control'){
    if(req.headers.origin!==origin || req.headers['x-arena-token']!==token){res.writeHead(403);res.end();return;}
    let body='';
    try{
      for await(const chunk of req){body+=chunk;if(body.length>4096)throw new Error('İstek çok büyük');}
      const command=JSON.parse(body);await control(command);
      await persist();res.setHeader('Content-Type','application/json');res.end(JSON.stringify({ok:true}));broadcast();
    }catch(e){res.writeHead(400,{'Content-Type':'application/json'});res.end(JSON.stringify({error:clean(e.message,180)}));}
    return;
  }
  if(req.method==='GET' && url.pathname==='/results.csv'){
    const quote=s=>'"'+String(s ?? '').replace(/^[=+\-@]/,"'$&").replaceAll('"','""')+'"';
    const rows=[['Yarış','Parkur','Sıra','Kullanıcı','Süre','Kazanılan sıra']];
    for(const h of race.history)for(const p of h.results)rows.push([h.round,h.theme,p.place,p.name,p.finish?.toFixed(3)??(p.status==='timeLimit'?'Süre doldu':p.status==='roundClosed'?'Tur tamamlandı':'DNF'),p.gain]);
    res.setHeader('Content-Type','text/csv; charset=utf-8');res.setHeader('Content-Disposition','attachment; filename="bilye-sonuclar.csv"');
    res.end('\uFEFF'+rows.map(r=>r.map(quote).join(',')).join('\r\n'));return;
  }
  const path=/^\/effects\/(?:postprocessing|shaders|math)\/[A-Za-z]+\.js$/.test(url.pathname)?'public'+url.pathname:/^\/textures\/[a-z]+-(?:color|normal|rough|glow)\.webp$/.test(url.pathname)||/^\/gp\/[a-z]+(?:-[a-z]+){0,3}\.webp$/.test(url.pathname)?'public'+url.pathname:routes[url.pathname];
  if(req.method!=='GET'||!path){res.writeHead(404);res.end('Bulunamadı');return;}
  try{const data=readFileSync(join(root,path));res.setHeader('Content-Type',mime[path.slice(path.lastIndexOf('.'))]||'application/octet-stream');res.end(data);}
  catch{res.writeHead(404);res.end('Dosya bulunamadı; npm install çalıştırın.');}
});
const wss=new WebSocketServer({noServer:true,maxPayload:1024});
server.on('upgrade',(req,socket,head)=>{
  const url=new URL(req.url,origin);
  if(req.headers.host!=='127.0.0.1:'+port||req.headers.origin!==origin||url.pathname!=='/stream'||url.searchParams.get('token')!==token){socket.destroy();return;}
  wss.handleUpgrade(req,socket,head,c=>{wss.emit('connection',c,req);c.send(JSON.stringify(snapshot()));});
});
async function control(c){
  if(c.action==='entryMode'){
    if(!['like','gift','comment'].includes(c.value))throw new Error('Geçersiz katılım modu.');
    race.entryMode=c.value;
  }else if(c.action==='camera'){
    if(!cameras.includes(c.value))throw new Error('Geçersiz kamera.');
    director.camera=c.value;
  }else if(['demoLike','demoGift','demoComment'].includes(c.action)){
    if(mode!=='demo')throw new Error('Deneme işlemleri yalnızca deneme modunda kullanılabilir.');
    const name=clean(c.name||'Deneme',48),user={id:'demo:'+name.toLocaleLowerCase('tr'),name};
    if(c.action==='demoGift')race.gift(user,'demo:'+randomBytes(8).toString('hex'));
    else if(c.action==='demoLike')race.like(user,1);
    else race.chat(user,c.text);
  }else if(c.action==='liveFill'){
    if(mode!=='live'||race.phase!=='lobby')throw new Error('Canlı lobiyi aç.');
    bookFor(username).fill(race);
  }else if(c.action==='newLiveLobby'){
    if(mode!=='live')throw new Error('Önce canlı moda geç.');
    enterLiveLobby();
  }else if(c.action==='demoFill'){
    if(mode!=='demo')throw new Error('Canlı modda deneme kapalı.');
    const names=['Özgür','Ada','Deniz','Ece','Mert','Selin','Arda','İpek','Can','Duru','Efe','Maya','Bora','Ela','Ali','Lina','Sarp','Derin','Yağmur','Umut','Defne','Ozan','Asya','Eren','Nil','Kaan','İdil','Cem','Lale','Doruk','İrem','Barış'];
    for(let i=0;i<race.capacity;i++){
      const name=names[i]||'Yarışçı '+(i+1),user={id:'demo:'+name.toLocaleLowerCase('tr'),name};
      if(race.entryMode==='like')race.like(user,1);
      else if(race.entryMode==='gift')race.gift(user);
      else race.chat(user,'Hadi Yarışalım');
    }
  }else if(c.action==='start'){if(!race.start())throw new Error('Lobide en az bir katılımcı gerekli.');}
  else if(c.action==='track'){if(!race.selectTrack(c.theme))throw new Error('Parkur yalnızca lobide değiştirilebilir.');}
  else if(c.action==='director'){
    if(c.setting!=='close'||typeof c.enabled!=='boolean')throw new Error('Geçersiz kamera ayarı.');
    director[c.setting]=c.enabled;
  }
  else if(c.action==='pause')race.paused=!race.paused;
  else if(c.action==='auto')race.auto=!race.auto;
  else if(c.action==='next'){if(!race.next())throw new Error('Önce yarışın bitmesi gerekiyor.');}
  else if(c.action==='resetDemo'){
    if(mode!=='demo')throw new Error('Canlı katılımcılar silinemez.');resetDemo();
  }else if(c.action==='connect'){
    if(busy)throw new Error('Bağlantı hazırlanıyor.');
    const name=String(c.username||username||'').trim().replace(/^@/,'').toLowerCase();
    if(!/^[a-zA-Z0-9_.]{2,64}$/.test(name))throw new Error('Profil bağlantısındaki kullanıcı adını yaz.');
    if((sessions.live?.active.length||sessions.live?.queue.length)&&username.toLowerCase()!==name)throw new Error('Katılımcılar varken yayın hesabı değiştirilemez.');
    busy=true;
    const generation=++connectionGeneration;
    try{
      stopLive?.();stopLive=null;
      if(username && username.toLowerCase()!==name){
        sessions.live=new Race();sessions.live.entryMode=race.entryMode;
      }
      if(mode!=='live' || username.toLowerCase()!==name || connection.state!=='connected')enterLiveLobby();
      const book=bookFor(name);
      const identify=u=>book.identify(u?.uid?{...u,id:'uid:'+u.uid}:u,u?.handle);
      username=name;liveCommentCount=0;lastEntryNotice='';persist();
      const stop=await connectLive(name,{
        member(u){if(generation===connectionGeneration)identify(u);},
        gift(g){if(generation===connectionGeneration && sessions.live.gift(identify(g.user),g.eventId).status!=='ignored')persist();},
        chat(u,text,eventId){
          if(generation!==connectionGeneration)return;
          liveCommentCount++;
          const result=sessions.live.chat(identify(u),text,eventId);
          if(!result || result.status==='duplicate')return;
          const notices={
            joined:'bu yarışa katıldı', queued:result.targetRound+'. yarışın sırasına alındı',
            existing:'zaten kayıtlı', ignored:'katılamadı (yorumla katılım kapalı)', invalid:'katılamadı (kullanıcı bilgisi eksik)'
          };
          lastEntryNotice=(u?.name?'@'+u.name:'İzleyici')+' '+notices[result.status]+'.';
          if(['joined','queued','existing'].includes(result.status))persist();
        },
        like(user,count,eventId){
          if(generation!==connectionGeneration)return;
          const result=sessions.live.like(identify(user),count,eventId);
          if(result.status==='joined' || result.status==='queued'){
            lastEntryNotice='@'+user.name+(result.status==='joined'?' beğeniyle yarışa katıldı.':' beğeniyle '+result.targetRound+'. yarışın sırasına alındı.');
            persist();
          }
        },
        status(state,message){if(generation!==connectionGeneration)return;connection={state,message};broadcast();}
      });
      if(generation===connectionGeneration)stopLive=stop;else stop();
    }finally{busy=false;}
  }else if(c.action==='disconnect'){
    connectionGeneration++;
    stopLive?.();stopLive=null;connection={state:'offline',message:'TikTok bağlantısı durduruldu. Mevcut yarış korunuyor.'};
  }else if(c.action==='demo'){
    switchRace('demo');
  }else if(c.action==='resumeLive'){
    if(!sessions.live)throw new Error('Önce TikTok kullanıcı adınla canlı bağlantıyı başlat.');
    if(mode!=='live')enterLiveLobby();
  }else throw new Error('Bilinmeyen işlem');
}
// A bounded real-time loop: no long synchronous catch-up that freezes WebSocket delivery.
const STEP=1/60;
let last=performance.now(),acc=0,lastSent=0,lastSaved=0,wallRace=null,wallRound=null,wallElapsed=0;
const interval=setInterval(()=>{
  const now=performance.now(),elapsed=(now-last)/1000;last=now;
  if(race.phase==='race'){
    if(wallRace!==race||wallRound!==race.round){wallRace=race;wallRound=race.round;wallElapsed=race.time;acc=0;}
    if(!race.paused)wallElapsed+=elapsed;
    if(wallElapsed>=90){race.closeAtLimit();acc=0;}
  }else{wallRace=null;wallRound=null;wallElapsed=0;}
  acc=race.paused?0:Math.min(.10,acc+Math.min(.10,elapsed));
  const deadline=performance.now()+10;
  for(let n=0;acc>=STEP&&n<3;n++){
    race.step(STEP);acc-=STEP;
    if(performance.now()>=deadline)break;
  }
  const stamp=performance.now(),period=race.paused?500:race.phase==='race'?1000/30:100;
  if(stamp-lastSent>=period-1){lastSent=stamp;broadcast();}
  if(stamp-lastSaved>=2000){lastSaved=stamp;persist();}
},1000/60);
server.listen(port,'127.0.0.1',()=>console.log('\nYarış Arenası: '+origin+'\nYayın: '+origin+'/?broadcast=1\nKapatmak için Ctrl+C.\n'));
server.on('error',e=>{console.error('Başlatılamadı: '+e.message);process.exit(1);});
async function stop(){stopLive?.();clearInterval(interval);wss.close();server.close();await persist();process.exit(storageError?1:0);}
process.on('SIGINT',stop);process.on('SIGTERM',stop);
