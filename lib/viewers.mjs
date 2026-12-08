// Keep the original race identity if TikTok first supplies a handle and later a UID.
export class ViewerBook {
  constructor(rows=[]) {
    this.records=new Map();
    this.byUid=new Map();
    this.byHandle=new Map();
    for(const row of rows)this.index({...row});
  }
  index(row) {
    this.records.set(row.id,row);
    if(row.uid)this.byUid.set(row.uid,row);
    this.byHandle.set(row.name.toLowerCase(),row);
    return row;
  }
  identify(user,handle) {
    if(!user || !/^(?:uid|handle):/.test(user.id))return user;
    const uid=user.id.startsWith('uid:')?user.id:null;
    const name=String(handle||'').trim().replace(/^@/,'');
    const known=uid && this.byUid.get(uid);
    if(!/^[\p{L}\p{N}_.]{1,48}$/u.test(name))return known||user;
    const key=name.toLowerCase(),match=this.byHandle.get(key);
    const old=known || (match && (!uid || !match.uid || uid===match.uid)?match:null);
    if(old){
      if(this.byHandle.get(old.name.toLowerCase())===old)this.byHandle.delete(old.name.toLowerCase());
      old.name=name;old.uid=uid||old.uid;return this.index(old);
    }
    return this.index({id:user.id,uid,name});
  }
  fill(race) {
    const pool=[...this.byHandle.values()];
    const used=new Set([...race.active,...race.queue].map(p=>p.name.toLowerCase()));
    const ids=new Set([...race.active,...race.queue].map(p=>p.id));
    for(let i=pool.length-1;i>=0 && race.active.length<race.capacity;i--){
      const j=Math.floor(Math.random()*(i+1));
      const p=pool[j];pool[j]=pool[i];
      if(used.has(p.name.toLowerCase())||ids.has(p.id))continue;
      race.admit(p);used.add(p.name.toLowerCase());ids.add(p.id);
    }
  }
}
