// Gift schema and completed-streak handling adapted from Furkan Cavlak's kopru.js.
// Original MIT notice: licenses/tiktok-oyun-fabrikasi-MIT.txt.
import { clean } from '../shared/track.mjs';

export function normalizeGift(d = {}, room = '') {
  const user = d.user || d;
  const handle = clean(user.uniqueId ?? d.uniqueId, 64).replace(/^@/, '');
  const userId = clean(user.userId ?? user.id ?? d.userId, 96);
  if (!handle && !userId) return null;
  const g = d.giftDetails || d.gift || {};
  const type = Number(d.giftType ?? g.giftType ?? g.type);
  // A series has several incremental packets. Only its confirmed final packet admits a player.
  if (type === 1 && !(d.repeatEnd === true || d.repeatEnd === 1 || d.repeatEnd === '1')) return null;
  const message = d.msgId ?? d.common?.msgId;
  const group = d.groupId ?? d.repeatGroupId;
  const giftId = String(d.giftId ?? g.id ?? g.gift_id ?? '');
  const eventId = group ? room + ':series:' + userId + ':' + handle + ':' + giftId + ':' + group
    : message ? room + ':msg:' + message : null;
  return { user:{ id:userId ? 'uid:' + userId : 'handle:' + handle.toLowerCase(), name:handle || clean(user.nickname) || userId },
    eventId, giftId, count:Math.max(1,Number(d.repeatCount)||1) };
}

export async function connectLive(username, callbacks) {
  const mod = await import('tiktok-live-connector');
  const api = mod.TikTokLiveConnection ? mod : mod.default;
  const C = api.TikTokLiveConnection || api.WebcastPushConnection;
  const E = api.WebcastEvent || {}, K = api.ControlEvent || {};
  let stopped = false, instance = null, timer = null, retry = 15000;
  let room = '', aliases = new Map();
  function identity(d) {
    const u = d.user || d;
    const handle = clean(u.uniqueId ?? d.uniqueId,64).replace(/^@/,'');
    const raw = clean(u.userId ?? u.id ?? d.userId,96);
    const key = handle.toLowerCase();
    if (aliases.has(key)) return {id:aliases.get(key),name:handle || raw};
    const id = raw ? 'uid:' + raw : 'handle:' + key;
    if (key) aliases.set(key,id);
    return {id,name:handle || raw};
  }
  function schedule() {
    if (stopped || timer) return;
    callbacks.status('offline','Bağlantı koptu; yeniden deneniyor. Eksik hediyeler otomatik geri getirilemeyebilir.');
    timer = setTimeout(()=>{timer=null;attempt();},retry); retry=Math.min(120000,retry*1.6);
  }
  async function attempt() {
    if (stopped) return;
    const old = instance; instance = null;
    try { old?.disconnect(); } catch {}
    callbacks.status('connecting','@' + username + ' yayınına bağlanılıyor…');
    try {
      const c = new C(username,{ processInitialData:false, enableExtendedGiftInfo:false });
      instance = c;
      const valid = ()=> !stopped && instance === c;
      c.on(E.GIFT || 'gift',d=>{
        if (!valid()) return;
        const gift = normalizeGift(d,room);
        if (gift) { gift.user=identity(d); callbacks.gift(gift); }
      });
      c.on(E.CHAT || 'chat',d=>{if(valid()) callbacks.chat(identity(d),String(d.comment ?? ''),(d.msgId??d.common?.msgId)?room+':chat:'+String(d.msgId??d.common.msgId):null);});
      c.on(E.LIKE || 'like',d=>{if(valid()) callbacks.like(Math.min(500,Number(d.likeCount)||1));});
      c.on(K.DISCONNECTED || 'disconnected',()=>{if(valid()) schedule();});
      c.on(K.STREAM_END || 'streamEnd',()=>{if(valid()) schedule();});
      c.on(K.ERROR || 'error',()=>{if(valid()) callbacks.status('warning','TikTok bağlantısı hata bildirdi. Bağlantı durumunu kontrol et.');});
      const state=await c.connect();
      if(!valid()){try{c.disconnect();}catch{}return;}
      room=String(state?.roomId || '');retry=15000;clearTimeout(timer);timer=null;
      callbacks.status('connected','@' + username + ' canlı yayını bağlı');
    } catch {
      if(!stopped) schedule();
    }
  }
  attempt();
  return ()=>{stopped=true;clearTimeout(timer);try{instance?.disconnect();}catch{};};
}
