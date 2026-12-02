import test from 'node:test';
import assert from 'node:assert/strict';
import { TikTokLiveConnection } from 'tiktok-live-connector';
import { WebcastChatMessage, CommonMessageData, User } from 'tiktok-live-proto/v3';
import { connectLive } from '../lib/tiktok.mjs';
import { Race } from '../shared/race.mjs';

// Exercise the production decoder and event dispatcher without contacting a LIVE room.
test('decoded TikTok comments admit each viewer once and queue late arrivals',async t=>{
  let connection;
  t.mock.method(TikTokLiveConnection.prototype,'connect',async function(){
    connection=this;
    return {roomId:'701'};
  });
  t.mock.method(TikTokLiveConnection.prototype,'disconnect',async()=>{});
  const race=new Race();
  let result;
  const stop=await connectLive('bilye_yarisi',{
    status(){},
    chat(user,text,id){result=race.chat(user,text,id);}
  });
  t.after(stop);
  async function comment(handle,text,msgId='0',id='0'){
    const data=WebcastChatMessage.decode(new Uint8Array());
    data.common=CommonMessageData.decode(new Uint8Array());
    Object.assign(data.common,{msgId,roomId:'701'});
    data.user=User.decode(new Uint8Array());
    Object.assign(data.user,{displayId:handle,id});
    data.content=text;
    const decoded=WebcastChatMessage.decode(WebcastChatMessage.encode(data).finish());
    await connection.processDecodedData({type:'WebcastChatMessage',data:decoded});
    return result?.status;
  }
  assert.equal(await comment('ada','Hadi Yarışalım','0','123'),'ignored');
  race.entryMode='comment';
  assert.equal(await comment('ada','hadi yarışalım','77','123'),'joined');
  assert.equal(await comment('ada','hadi yarışalım','77','123'),'duplicate');
  assert.equal(await comment('ada','HADİ YARIŞALIM!'),'existing');
  assert.equal(await comment('efe',' hadi  yarisalim 🏁 '),'joined');
  assert.equal(await comment('can','hadi yarışalım mı?'),undefined);
  assert.equal(await comment('','Hadi Yarışalım'),'invalid');
  assert.deepEqual(race.active.map(p=>[p.id,p.name]),[['uid:123','ada'],['handle:efe','efe']]);
  race.start();
  assert.equal(await comment('ipek','Hadi Yarışalım'),'queued');
  assert.equal(result.targetRound,race.round+1);
  connection.emit('chat',{uniqueId:'deniz',comment:'Hadi Yarışalım',msgId:'99'});
  assert.deepEqual(race.queue.map(p=>p.name),['ipek','deniz']);
});
