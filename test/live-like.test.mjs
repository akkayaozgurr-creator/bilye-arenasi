import test from 'node:test';
import assert from 'node:assert/strict';
import {TikTokLiveConnection} from 'tiktok-live-connector';
import {WebcastLikeMessage, CommonMessageData, User} from 'tiktok-live-proto/v3';
import {connectLive} from '../lib/tiktok.mjs';
import {Race} from '../shared/race.mjs';

test('TikTok like batches admit identified viewers once and keep the 100-seat queue',async t=>{
  const race=new Race();
  let connection,result;
  t.mock.method(TikTokLiveConnection.prototype,'connect',async function(){
    connection=this;
    return {roomId:'701'};
  });
  t.mock.method(TikTokLiveConnection.prototype,'disconnect',async()=>{});
  t.after(await connectLive('bilye_yarisi',{
    status(){},
    like(user,count,id){result=race.like(user,count,id);}
  }));
  async function send(handle,count,msgId){
    const data=WebcastLikeMessage.decode(new Uint8Array());
    data.common=Object.assign(CommonMessageData.decode(new Uint8Array()),{msgId,roomId:'701'});
    if(handle)data.user=Object.assign(User.decode(new Uint8Array()),{displayId:handle});
    Object.assign(data,{count,total:'12000'});
    const decoded=WebcastLikeMessage.decode(WebcastLikeMessage.encode(data).finish());
    await connection.processDecodedData({type:'WebcastLikeMessage',data:decoded});
    return result.status;
  }
  assert.equal(race.entryMode,'like');
  assert.equal(await send('ada',10,'1'),'joined');
  assert.equal(await send('ada',10,'1'),'duplicate');
  assert.equal(await send('ada',5,'2'),'existing');
  assert.equal(await send(null,3,'3'),'ignored');
  assert.equal(race.likes,18);
  assert.deepEqual(race.active.map(p=>p.name),['ada']);
  for(let i=1;i<100;i++)await send('u'+i,1,'0');
  assert.equal(await send('efe',4,'4'),'queued');
  assert.equal(race.active.length,100);
  race.start();
  assert.equal(await send('can',1,'5'),'queued');
  assert.equal(await send('can',1,'6'),'existing');
  assert.deepEqual(race.queue.map(p=>p.name),['efe','can']);
  const restored=new Race(JSON.parse(JSON.stringify(race.save())));
  assert.equal(restored.like({id:'handle:can',name:'can'},1,'701:like:5').status,'duplicate');
  for(const mode of ['gift','comment']){
    race.entryMode=mode;
    assert.equal(await send('ipek',1,'7'),'ignored');
    assert.equal(new Race(race.save()).entryMode,mode);
  }
  const legacy=race.save();
  delete legacy.entryModeVersion;
  const upgraded=new Race(legacy);
  assert.equal(upgraded.entryMode,'like');
  assert.equal(upgraded.active.length,100);
  assert.equal(upgraded.queue.length,2);
});
