import {randomBytes} from 'node:crypto';
import {randomStream,clean,THEMES,trackLength,GP_KEYS,LEGACY_GP} from './track.mjs';
import {Physics} from './physics.mjs';

// Race clock is real-time; a uniform simulation rate applies to every body.
export const RACE_LIMIT = 90;
export const SIM_RATE = 2;
export class Race {
  constructor(saved = null) {
    this.seed = randomBytes(4).readUInt32LE();
    if(saved?.version===1 && saved.seed===undefined && saved.phase==='race')this.seed=null;
    this.round = 1; this.phase = 'lobby'; this.remaining = 40; this.time = 0;
    this.active = []; this.queue = []; this.results = []; this.history = [];
    this.theme = 'citygp'; this.votes = {}; this.voteUsers = {}; this.seen = [];
    this.leader = null; this.candidate = null; this.candidateTime = 0; this.lastLead = -20;
    this.events = []; this.seq = 0; this.paused = false; this.auto = true;
    this.likes = 0; this.capacity = 100; this.nextOrder = 0;
    if (saved && saved.version === 1) {
      for (const k of ['seed','round','phase','remaining','time','active','queue','results','history','theme','votes','voteUsers','seen','leader','candidate','candidateTime','lastLead','seq','paused','auto','likes','nextOrder']) {
        if (saved[k] !== undefined) this[k] = saved[k];
      }
    }
    this.entryMode = saved?.entryModeVersion === 2 && ['like','gift','comment'].includes(saved.entryMode) ? saved.entryMode : 'like';
    this.splits=saved?.splits||[];
    this.front=saved?.front??Math.max(0,...this.active.map(p=>p.s));
    this.frontTime=saved?.frontTime??this.time;
    this.coastTime=saved?.coastTime||0;
    this.wins=new Map(saved?.wins||[]);
    if(!saved?.wins)for(const round of [...this.history].reverse())this.recordWinner(round.results);
    this.updateStandings();
    if(saved?.version===1 && (saved.layoutVersion==null||saved.layoutVersion<8||(this.theme.endsWith('gp')&&saved.layoutVersion===4)) && this.phase==='race'){
      this.seed??=randomBytes(4).readUInt32LE();
      this.phase='lobby';this.time=0;this.remaining=40;this.leader=null;
      for(const p of this.active){
        for(const k of ['pos','velocity','spin','rotation','dnf','cleared','runOut','usedPads','finishL','previousL'])delete p[k];
        Object.assign(p,{finish:null,vs:0,vl:0,stuck:0,best:0});
      }
      this.placeLobby();
    }
    this.seenSet = new Set(this.seen);
    this.physics=null;
    if(saved?.version===1 && this.phase==='race' && this.active.some(p=>!p.pos)){this.phase='lobby';this.remaining=40;this.time=0;for(const p of this.active){p.finish=null;p.vs=0;p.vl=0;delete p.pos;delete p.velocity;delete p.spin;delete p.rotation;}this.placeLobby();}
    // Upgrade unfinished entries from releases that retired fallen marbles.
    if(this.phase==='race')for(const p of this.active)if(p.finish===null && (p.dnf||p.cleared)){
      p.dnf=false;p.cleared=false;p.s=Math.max(0,Math.min(p.best||0,trackLength(this.theme)-2));
      p.l=0;p.stuck=2.5;delete p.pos;delete p.velocity;delete p.spin;
    }
    this.assignColors();
  }
  emit(type, data = {}) {
    this.events.push({ type, seq: ++this.seq, round: this.round, time: this.time, ...data });
    this.events = this.events.slice(-30);
  }
  save() {
    const data = { version: 1, entryModeVersion:2, entryMode:this.entryMode, splits:this.splits, front:this.front, frontTime:this.frontTime, layoutVersion:8, coastTime:this.coastTime||0, wins:[...this.wins] };
    for (const k of ['seed','round','phase','remaining','time','active','queue','results','history','theme','votes','voteUsers','seen','leader','candidate','candidateTime','lastLead','seq','paused','auto','likes','nextOrder']) data[k] = this[k];
    return data;
  }
  like(user, count, eventId) {
    if (!Number.isSafeInteger(count) || count <= 0) return {status:'ignored'};
    const result = this.entryMode === 'like' && user?.id
      ? this.admit(user,eventId) : {status:'ignored'};
    if (result.status !== 'duplicate') this.likes += count;
    return result;
  }
  gift(user,eventId) {
    if(this.entryMode!=='gift')return {status:'ignored'};
    return this.admit(user,eventId);
  }
  admit(user, eventId) {
    const id = clean(user?.id, 96), name = clean(user?.name || user?.id, 48).replace(/^@/, '');
    if (!id || !name) return { status: 'invalid' };
    if (eventId) {
      eventId = clean(eventId, 180);
      if (this.seenSet.has(eventId)) return { status: 'duplicate' };
      this.seenSet.add(eventId); this.seen.push(eventId);
      if (this.seen.length > 20000) this.seenSet.delete(this.seen.shift());
    }
    let entry = this.active.find(p => p.id === id) || this.queue.find(p => p.id === id);
    if (entry) {
      entry.name = name;
      if(this.entryMode==='gift')this.emit('thanks', { id, name });
      return { status: 'existing', id };
    }
    entry = { id, name, color: null, order: this.nextOrder++, s: 0, l: 0, vs: 0, vl: 0, finish: null, checkpoint: 0, stuck: 0, best: 0, rescues: 0, startRank: 0 };
    if (this.phase === 'lobby' && this.active.length < this.capacity) {
      this.active.push(entry); this.placeLobby();
      this.emit('joined', { id, name, targetRound: this.round });
      return { status: 'joined', id };
    }
    this.queue.push(entry);
    const targetRound = this.round + 1 + Math.floor((this.queue.length - 1) / this.capacity);
    this.emit('queued', { id, name, targetRound });
    return { status: 'queued', id, targetRound };
  }
  assignColors() {
    const used=new Set();
    for(const p of this.active){
      if(typeof p.color!=='number'||used.has(p.color)){let i=0;while(used.has((i*137.507764)%360))i++;p.color=(i*137.507764)%360;}
      used.add(p.color);
    }
  }
  selectTrack(key) {
    if(this.phase!=='lobby' || !THEMES[key])return false;
    this.theme=key;this.placeLobby();return true;
  }
  placeLobby() {
    this.assignColors();
    this.active.forEach((p, i) => { p.s = 10 - Math.floor(i / 10) * 1.08; p.l = (i % 10 - 4.5) * 1.03; });
  }
  start() {
    if (this.phase !== 'lobby' || !this.active.length) return false;
    this.phase = 'countdown'; this.remaining = 5; this.emit('countdown'); return true;
  }
  begin() {
    const rng=randomStream(this.seed,'grid');
    const slots=Array.from({length:Math.min(this.capacity,Math.max(10,Math.ceil(this.active.length/10)*10))},(_,i)=>i);
    for(let i=slots.length-1;i>0;i--){
      const j=Math.floor(rng()*(i+1));
      [slots[i],slots[j]]=[slots[j],slots[i]];
    }
    this.active.forEach((p,i)=>{
      const slot=slots[i];
      p.s=10-Math.floor(slot/10)*1.08+(rng()-.5)*.12;
      p.l=(slot%10-4.5)*1.03+(rng()-.5)*.12;
      p.vs=0; p.vl=0; p.best=p.s; p.checkpoint=0;
    });
    this.rank().forEach((p,i)=>{p.startRank=i+1;});
    this.splits=[];this.front=Math.max(...this.active.map(p=>p.s));this.frontTime=0;
    this.physics=new Physics(this.active,this.theme,0,this.seed);
    this.phase = 'race'; this.time = 0; this.leader = null; this.lastLead = -20; this.emit('start');
  }
  rank() {
    return [...this.active].sort((a,b) => {
      if (a.finish !== null || b.finish !== null) return (a.finish ?? Infinity) - (b.finish ?? Infinity) || a.order - b.order;
      return Number(!!a.dnf)-Number(!!b.dnf) || b.s - a.s || a.order - b.order;
    });
  }
  chat(user, comment,eventId) {
    const id = clean(user?.id, 96), text = clean(comment).toLocaleLowerCase('tr');
    const phrase = String(comment ?? '').normalize('NFKD').toLowerCase()
      .replace(/[\p{M}\p{Cf}]/gu, '').replaceAll('ı', 'i').trim();
    if (/^[\p{P}\p{S}\s]*hadi\s+yarisalim[\p{P}\p{S}\s]*$/u.test(phrase)) {
      if (this.entryMode !== 'comment') return {status:'ignored'};
      return this.admit(user,eventId);
    }
    if (text === '!bilyem') {
      const p = this.rank().find(x => x.id === id);
      if (p) this.emit('focus', { id, name: p.name, rank: this.rank().indexOf(p) + 1 });
    }
    const requestedTheme = { '!neon': 'neon', '!buz': 'ice', '!otoban':'highway', '!lav': 'lava', '!doga':'nature', '!doğa':'nature', '!col':'desert', '!çöl':'desert', '!seker':'candy', '!şeker':'candy', '!ay':'moon', '!liman':'port',
      '!sehir':'citygp', '!şehir':'citygp', '!city':'citygp', '!colgp':'desertgp', '!çölgp':'desertgp', '!çolgp':'desertgp',
      '!zirve':'mountaingp', '!dag':'mountaingp', '!dağ':'mountaingp', '!marina':'marinagp','!orman':'forestgp','!buzul':'glaciergp','!volkan':'volcanogp','!otoyol':'highwaygp','!ayussu':'lunargp','!limangp':'dockgp','!ev':'housegp','!muze':'museumgp','!ucak':'airportgp','!metro':'metrogp','!fabrika':'factorygp','!bahce':'gardengp','!akvaryum':'aquariumgp','!stad':'stadiumgp','!kanyon':'canyongp','!otel':'hotelgp' }[text];
    const theme=LEGACY_GP[requestedTheme]||requestedTheme;
    if (theme && id) {
      if (this.voteUsers[id]) this.votes[this.voteUsers[id]]--;
      this.voteUsers[id] = theme; this.votes[theme] = (this.votes[theme] || 0) + 1;
    }
  }
  step(dt) {
    if (this.paused) return;
    if (this.phase === 'lobby') {
      if (this.auto && this.active.length) { this.remaining -= dt; if (this.remaining <= 0) this.start(); }
      return;
    }
    if (this.phase === 'countdown') { this.remaining -= dt; if (this.remaining <= 0) this.begin(); return; }
    if (this.phase === 'results') {
      this.coastTime??=0;
      if(this.coastTime<8){
        this.coastTime+=dt;
        if(!this.physics)this.physics=new Physics(this.active,this.theme,this.time*SIM_RATE,this.seed);
        this.physics.step(dt*SIM_RATE,this.active,(this.time+this.coastTime)*SIM_RATE,()=>{},false);
      }
      if (this.auto) { this.remaining -= dt; if (this.remaining <= 0) this.next(); } return; }
    dt=Math.min(dt,Math.max(0,RACE_LIMIT-this.time));
    if(dt<=0){this.closeAtLimit();return;}
    this.time += dt;
    if(!this.physics)this.physics=new Physics(this.active,this.theme,(this.time-dt)*SIM_RATE,this.seed);
    const racing=this.active.filter(p=>p.finish===null);
    this.physics.step(dt*SIM_RATE,this.active,this.time*SIM_RATE,(type,data)=>this.emit(type,data));
    for(const p of racing)if(p.finish!==null)p.finish=Math.min(this.time,p.finish/SIM_RATE);
    const first = this.active.reduce((lead,p)=>p.dnf?lead:!lead||p.s>lead.s?p:lead,null);
    if(first && first.s>this.front){
      const end=Math.min(first.s,trackLength(this.theme));
      for(let i=Math.floor(this.front*2)+1;i<=Math.floor(end*2);i++)
        this.splits[i]=this.frontTime+(i/2-this.front)/(first.s-this.front)*(this.time-this.frontTime);
      this.front=first.s;this.frontTime=this.time;
    }
    const leader=this.active.find(p=>p.finish!==null);
    const rankedFirst=leader?this.rank()[0]:first;
    if (rankedFirst) {
      if (!this.leader) this.leader = rankedFirst.id;
      if (rankedFirst.id !== this.leader) {
        if (this.candidate !== rankedFirst.id) { this.candidate = rankedFirst.id; this.candidateTime = 0; }
        this.candidateTime += dt;
        if (this.candidateTime > 0.4) {
          const from = this.leader; this.leader = rankedFirst.id; this.candidate = null;
          if (this.time - this.lastLead > 8) {
            this.emit('lead', { from, id: rankedFirst.id, name: rankedFirst.name }); this.lastLead = this.time;
          }
        }
      } else { this.candidate = null; this.candidateTime = 0; }
    }
    const finished=this.active.filter(p=>p.finish!==null).length;
    if(finished>=Math.min(10,this.active.length))this.end();
    else if(this.time>=RACE_LIMIT-1e-8)this.closeAtLimit();
  }
  recordWinner(results){
    const p=results.find(entry=>entry.place===1 && (entry.finish!=null||entry.status==='timeLimit'));
    if(p)this.wins.set(p.id,{name:p.name,wins:(this.wins.get(p.id)?.wins||0)+1});
  }
  updateStandings(){
    this.standings=[...this.wins].map(([id,w])=>({id,...w}))
      .sort((a,b)=>b.wins-a.wins||a.name.localeCompare(b.name,'tr')||a.id.localeCompare(b.id)).slice(0,3);
  }
  closeAtLimit(){
    if(this.phase!=='race')return;
    this.time=RACE_LIMIT;this.end(true);
  }
  end(timedOut=false) {
    if(this.phase!=='race')return;
    this.coastTime=0;
    this.results = this.rank().map((p,i) => ({ id:p.id, name:p.name, color:p.color, place:p.finish!==null||timedOut?i+1:null, status:p.finish!==null?'finished':timedOut?'timeLimit':'roundClosed', finish:p.finish, progress:Math.max(0,Math.min(100,p.s/trackLength(this.theme)*100)), gain:p.startRank-i-1 }));
    this.recordWinner(this.results);this.updateStandings();
    this.history.unshift({ round:this.round, theme:this.theme, results:this.results, at:new Date().toISOString() });
    this.history = this.history.slice(0,100);
    this.phase = 'results'; this.remaining = 15; this.emit('results');
  }
  next() {
    if (this.phase !== 'results') return false;
    this.seed=randomBytes(4).readUInt32LE(); this.physics=null; this.round++; this.active = this.queue.splice(0,this.capacity); this.results = [];
    // Oy yoksa ya da eşitlikse sonraki parkur, önceki parkur hariç eşit adaylar arasından turun tohumuyla seçilir; böylece parkurlar dönüşür.
    const keys=GP_KEYS,top=Math.max(0,...keys.map(k=>this.votes[k]||0)),tied=keys.filter(k=>(this.votes[k]||0)===top);
    const pool=tied.length>1?tied.filter(k=>k!==this.theme):tied;
    this.theme=pool[Math.floor(randomStream(this.seed,'theme')()*pool.length)];
    this.votes = {}; this.voteUsers = {}; this.time = 0; this.leader = null; this.candidate = null;
    this.phase = 'lobby'; this.remaining = 40; this.placeLobby(); this.emit('lobby'); return true;
  }
  gap(p,winner){
    if(p.dnf||!winner||this.phase!=='race')return null;
    if(p.id===winner.id)return 0;
    if(p.finish!==null && winner.finish!==null)return p.finish-winner.finish;
    const d=p.s*2,i=Math.floor(d),a=this.splits[i];
    if(a==null)return null;
    const next=this.splits[i+1];
    const portion=next==null?(p.s-i/2)/Math.max(.00001,this.front-i/2):d-i;
    const passage=a+Math.max(0,Math.min(1,portion))*((next??this.frontTime)-a);
    return Math.max(0,this.time-passage);
  }
  snapshot() {
    const winner=this.rank()[0];
    return { standings:this.standings, seed:this.seed, round:this.round, phase:this.phase, remaining:this.remaining, time:this.time, simTime:this.time*SIM_RATE, raceLimit:RACE_LIMIT, theme:this.theme,
      capacity:this.capacity,entryMode:this.entryMode,
      active:this.active.map(p=>({id:p.id,name:p.name,color:p.color,order:p.order,s:p.s,l:p.l,pos:p.pos,velocity:p.velocity,rotation:p.rotation,finish:p.finish,dnf:p.dnf,cleared:p.cleared,rescues:p.rescues||0,gap:this.gap(p,winner)})), queue:this.queue.map(p=>({id:p.id,name:p.name,color:p.color})), results:this.results,
      length:trackLength(this.theme), targetFinishers:Math.min(10,this.active.length), events:this.events, votes:this.votes, leader:this.leader, paused:this.paused, auto:this.auto, likes:this.likes };
  }
}
