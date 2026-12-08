// Local-only H.264/MP4 recording; no desktop/screen-share permission or external upload.
import {mapLayout,mapVisible} from './race-map.js';
import {timingTowerVisible} from './timing-tower.js';
import {THEMES,frame} from '/shared/track.mjs';
const W=1080,H=1920;
export function createRaceVideo({sceneCanvas,stage,auto,status,download,resize,isBroadcast,audioStream,remoteRecord=false}){
 const output=document.createElement('canvas');output.width=W;output.height=H;
 const ctx=output.getContext('2d',{alpha:false});const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('arena-video-v080'):null;let recorder=null,stream=null,chunks=[],current=null,ready=null,url=null,resultsAt=null,lastFrame=-Infinity,blocked='',mapKey='',layout;
 const supported=()=>typeof MediaRecorder!=='undefined'&&[
 'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
 'video/mp4;codecs=avc1.42001E,mp4a.40.2',
 'video/mp4;codecs=avc1.42E01E',
 'video/mp4;codecs=avc1.42001E',
 'video/mp4;codecs=avc1',
 'video/mp4'
].find(t=>MediaRecorder.isTypeSupported(t));
 function setStatus(t){status.textContent=t;}
 function publish(blob,name){if(url)URL.revokeObjectURL(url);ready={blob,name};url=URL.createObjectURL(blob);download.disabled=false;setStatus('Video hazır · '+(blob.size/1048576).toFixed(1)+' MB');}
 if(channel&&!isBroadcast)channel.onmessage=e=>{if(e.data?.kind==='video'&&e.data.blob instanceof Blob)publish(e.data.blob,e.data.name);else if(e.data?.kind==='recording')setStatus('● Temiz yayın ekranı kayıt yapıyor.');};
 function box(x,y,w,h,c,r=10){ctx.fillStyle=c;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();}
 function text(t,x,y,size,color='#f6f7fa',weight=600,align='left',max=1000){ctx.font=`${weight} ${size}px Segoe UI, Arial, sans-serif`;ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(t,x,y,max);}
 function names(){const rect=stage.getBoundingClientRect(),sx=W/rect.width,sy=H/rect.height;
  for(const line of stage.querySelectorAll('#labelLines line')){ctx.strokeStyle=line.getAttribute('stroke');ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(+line.getAttribute('x1')*sx,+line.getAttribute('y1')*sy);ctx.lineTo(+line.getAttribute('x2')*sx,+line.getAttribute('y2')*sy);ctx.stroke();}
  for(const el of stage.querySelectorAll('.name-label:not([hidden])')){const b=el.getBoundingClientRect(),x=(b.x-rect.x)*sx,y=(b.y-rect.y)*sy,w=b.width*sx,h=b.height*sy;if(w<1||h<1)continue;const leader=el.classList.contains('leader');box(x,y,w,h,leader?'#dfffe8':'#09131ee3',6);ctx.fillStyle=el.style.getPropertyValue('--label-color')||'#94d8f8';ctx.fillRect(x,y+h-3,w,3);text(el.textContent,x+w/2,y+h/2,Math.min(26,h*.62),leader?'#10352d':'#fff',700,'center',w-8);}
 }
 function map(s,order){if(!mapVisible(s.phase,s.time))return;if(mapKey!==s.theme){mapKey=s.theme;layout=mapLayout(s.theme);}ctx.save();ctx.translate(43,260);ctx.scale(1.75,1.75);ctx.lineCap='round';ctx.lineJoin='round';const p=new Path2D(layout.outline);ctx.lineWidth=6;ctx.strokeStyle='#081218';ctx.stroke(p);ctx.lineWidth=2.8;ctx.strokeStyle='#e5edef';ctx.stroke(p);for(const [i,b] of [...order].reverse().entries()){if(b.dnf||b.cleared)continue;const f=frame(Math.max(0,Math.min(layout.length,b.s)),s.theme),pos=b.pos||{x:f.x+f.nx*b.l,z:f.z+f.nz*b.l};const [x,y]=layout.point(pos.x,pos.z);ctx.beginPath();ctx.arc(x,y,b.id===order[0]?.id?3.9:2.8,0,Math.PI*2);ctx.fillStyle=`hsl(${b.color} 84% 55%)`;ctx.fill();ctx.strokeStyle='#18232b';ctx.lineWidth=1;ctx.stroke();}const [x,y]=layout.finish;ctx.fillStyle='#fff';ctx.fillRect(x-5,y-3,10,6);ctx.fillStyle='#152331';for(let i=0;i<5;i++)for(let j=0;j<3;j++)if((i+j)%2===0)ctx.fillRect(x-5+i*2,y-3+j*2,2,2);ctx.restore();}
 function tower(s,order){if(!timingTowerVisible(s.phase,s.time))return;const x=675,y=192,w=372,h=44+order.slice(0,10).length*39;box(x,y,w,h,'#10141ded',11);ctx.fillStyle='#f54843';ctx.fillRect(x,y,w,6);text('YARIŞ',x+13,y+25,24);text('LİDERE FARK · sn',x+w-12,y+25,17,'#cdd3dd',700,'right');order.slice(0,10).forEach((p,i)=>{const yy=y+46+i*39;ctx.fillStyle='#ffffff18';ctx.fillRect(x,yy,w,1);text(String(i+1).padStart(2,'0'),x+11,yy+19,23);ctx.fillStyle=`hsl(${p.color} 84% 58%)`;ctx.fillRect(x+47,yy+6,6,26);text('@'+p.name,x+62,yy+19,23,'#f4f6fa',650,'left',190);text(i===0?'LİDER':Number.isFinite(p.gap)?'+'+p.gap.toFixed(2):'—',x+w-12,yy+19,22,i===0?'#ffd579':'#e5e8eb',650,'right',95);});}
 function draw(s,order){ctx.drawImage(sceneCanvas,0,0,W,H);names();if(s.phase==='race'){map(s,order);tower(s,order);return;}const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#08111bd9');g.addColorStop(.27,'#08111b00');g.addColorStop(.72,'#08111b00');g.addColorStop(1,'#08111bea');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);text('YARIŞ ARENASI  /  GP',65,100,40,'#77f3d4',800);text(THEMES[s.theme].name.toLocaleUpperCase('tr'),65,163,38,'#fff',700);text('YARIŞ '+String(s.round).padStart(2,'0'),65,214,26,'#cbd8df');if(s.phase==='countdown'){text('BAŞLANGIÇ',W/2,590,42,'#e9f8f6',800,'center');text(String(Math.max(1,Math.ceil(s.remaining))),W/2,850,260,'#77f3d4',900,'center');}if(s.phase==='results'){const rows=s.results.filter(p=>p.place!=null).slice(0,10);box(55,1150,970,100+rows.length*52,'#091622ef',20);text('YARIŞ SONUCU  /  İLK '+rows.length,85,1198,36,'#77f3d4',800);rows.forEach((p,i)=>{const yy=1260+i*52;text(String(p.place).padStart(2,'0'),88,yy,32,'#77f3d4',800);text('@'+p.name,155,yy,30,'#fff',650,'left',590);text(p.finish==null?'Süre doldu':p.finish.toFixed(2)+' sn',990,yy,27,'#cddbe2',650,'right');});}}
 function stop(keep=true){if(!recorder||recorder.state==='inactive')return;current.keep=keep;recorder.stop();}
 function start(s){if(recorder||(isBroadcast&&!remoteRecord)||!auto.checked)return;const mime=supported();if(!mime){setStatus('Bu tarayıcı MP4 kaydını desteklemiyor. Güncel Chrome veya Edge kullan.');return;}
  try{
   stream=output.captureStream(30);
   const sound=audioStream?.();
   if(sound){for(const t of sound.getAudioTracks())stream.addTrack(t.clone());}
   const preferredAudio='video/mp4;codecs=avc1.42E01E,mp4a.40.2';
   const preferredVideo='video/mp4;codecs=avc1.42E01E';
   const chosen=(sound&&MediaRecorder.isTypeSupported(preferredAudio))?preferredAudio:(MediaRecorder.isTypeSupported(preferredVideo)?preferredVideo:mime);
   const opts={mimeType:chosen,videoBitsPerSecond:6000000,audioBitsPerSecond:sound?128000:undefined};
   if(sound&&!String(opts.mimeType).includes('mp4a')){for(const t of stream.getAudioTracks()){stream.removeTrack(t);t.stop();}}
   recorder=new MediaRecorder(stream,opts);chunks=[];current={round:s.round,seed:s.seed,theme:s.theme,mode:s.mode,keep:false};resultsAt=null;lastFrame=-Infinity;
   recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};recorder.onerror=e=>{setStatus('Kayıt hatası: '+(e.error?.message||'MP4 kodlayıcı'));stop(false);};
   recorder.onstop=()=>{const data=current;const blob=new Blob(chunks,{type:'video/mp4'});if(data.keep&&blob.size>1024){const name=`Yaris-Arenasi-${data.theme}-Tur-${data.round}-${Date.now()}.mp4`;publish(blob,name);if(remoteRecord)channel?.postMessage({kind:'video',blob,name});}else setStatus('Tamamlanmamış kayıt iptal edildi.');stream.getTracks().forEach(t=>t.stop());recorder=null;stream=null;current=null;chunks=[];resize();};
   recorder.start(1000);resize();setStatus('● KAYIT · H.264 MP4 (WhatsApp uyumlu) · Tur '+s.round+' · 1080 × 1920');if(remoteRecord)channel?.postMessage({kind:'recording'});
  }catch(e){stream?.getTracks().forEach(t=>t.stop());recorder=null;current=null;setStatus('MP4 kaydı başlatılamadı: '+e.message);resize();}}
 function before(s,now){if(isBroadcast&&!remoteRecord)return;const key=s.mode+':'+s.round+':'+s.seed;if(current&&(current.round!==s.round||current.seed!==s.seed||current.mode!==s.mode||s.phase==='lobby')){stop(resultsAt!==null);return;}if(!current&&s.phase==='countdown'&&blocked!==key){blocked=key;start(s);}if(current&&s.phase==='results'&&resultsAt===null)resultsAt=now;if(current&&resultsAt!==null&&now-resultsAt>5500)stop(true);}
 function after(s,now,rank){if(!current||recorder?.state!=='recording'||now-lastFrame<31)return;lastFrame=now;draw(s,rank(s.active));}
 download.onclick=()=>{if(!ready)return;const a=document.createElement('a');a.href=url;a.download=ready.name;a.click();};
 auto.onchange=()=>{if(!auto.checked&&current)stop(resultsAt!==null);else if(!current)setStatus(auto.checked?'Bir sonraki geri sayımda kayıt başlar.':'Otomatik kayıt kapalı.');};
 if(!supported()&&!isBroadcast)setStatus('H.264 MP4 için güncel Chrome veya Edge gerekiyor.');
 return {before,after,get active(){return !!current;}};
}
