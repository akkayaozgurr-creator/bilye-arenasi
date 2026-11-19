import {randomBytes} from 'node:crypto';
import {randomStream,clean,THEMES,trackLength} from './track.mjs';
import {Physics} from './physics.mjs';

export class Race {
  constructor(saved = null) {
    this.seed = randomBytes(4).readUInt32LE();
    if(saved?.version===1 && saved.seed===undefined && saved.phase==='race')this.seed=null;
    this.round = 1; this.phase = 'lobby'; this.remaining = 40; this.time = 0;
    this.active = []; this.queue = []; this.results = []; this.history = [];
    this.theme = 'neon'; this.votes = {}; this.voteUsers = {}; this.seen = [];
    this.leader = null; this.candidate = null; this.candidateTime = 0; this.lastLead = -20;
    this.events = []; this.seq = 0; this.paused = false; this.auto = true;
    this.likes = 0; this.capacity = 32; this.maxRace = 240; this.nextOrder = 0;
    if (saved && saved.version === 1) {
      for (const k of ['seed','round','phase','remaining','time','active','queue','results','history','theme','votes','voteUsers','seen','leader','candidate','candidateTime','lastLead','seq','paused','auto','likes','nextOrder']) {
        if (saved[k] !== undefined) this[k] = saved[k];
      }
    }
    this.coastTime=saved?.coastTime||0;
    this.wins=new Map(saved?.wins||[]);
    if(!saved?.wins)for(const round of [...this.history].reverse())this.recordWinner(round.results);
    this.updateStandings();
    if(saved?.version===1 && saved.layoutVersion!==4 && this.phase==='race'){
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
    this.assignColors();
  }
  emit(type, data = {}) {
    this.events.push({ type, seq: ++this.seq, round: this.round, time: this.time, ...data });
    this.events = this.events.slice(-30);
  }
  save() {
    const data = { version: 1, layoutVersion:4, coastTime:this.coastTime||0, wins:[...this.wins] };
    for (const k of ['seed','round','phase','remaining','time','active','queue','results','history','theme','votes','voteUsers','seen','leader','candidate','candidateTime','lastLead','seq','paused','auto','likes','nextOrder']) data[k] = this[k];
    return data;
  }
  gift(user, eventId) {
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
      this.emit('thanks', { id, name });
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
    this.active.forEach((p, i) => { p.s = 10 - Math.floor(i / 8) * 1.05; p.l = (i % 8 - 3.5) * 1.23; });
  }
  start() {
    if (this.phase !== 'lobby' || !this.active.length) return false;
    this.phase = 'countdown'; this.remaining = 5; this.emit('countdown'); return true;
  }
  begin() {
    const rng=randomStream(this.seed,'grid');
    const slots=Array.from({length:this.capacity},(_,i)=>i);
    for(let i=slots.length-1;i>0;i--){
      const j=Math.floor(rng()*(i+1));
      [slots[i],slots[j]]=[slots[j],slots[i]];
    }
    this.active.forEach((p,i)=>{
      const slot=slots[i];
      p.s=10-Math.floor(slot/8)*1.15+(rng()-.5)*.22;
      p.l=(slot%8-3.5)*1.25+(rng()-.5)*.24;
      p.vs=0; p.vl=0; p.best=p.s; p.checkpoint=0;
    });
    this.rank().forEach((p,i)=>{p.startRank=i+1;});
    this.physics=new Physics(this.active,this.theme,0,this.seed);
    this.phase = 'race'; this.time = 0; this.leader = null; this.lastLead = -20; this.emit('start');
  }
  rank() {
    return [...this.active].sort((a,b) => {
      if (a.finish !== null || b.finish !== null) return (a.finish ?? Infinity) - (b.finish ?? Infinity) || a.order - b.order;
      return Number(!!a.dnf)-Number(!!b.dnf) || b.s - a.s || a.order - b.order;
    });
  }
  chat(user, comment) {
    const id = clean(user?.id, 96), text = clean(comment).toLocaleLowerCase('tr');
    if (text === '!bilyem') {
      const p = this.rank().find(x => x.id === id);
      if (p) this.emit('focus', { id, name: p.name, rank: this.rank().indexOf(p) + 1 });
    }
    const theme = { '!neon': 'neon', '!buz': 'ice', '!otoban':'highway', '!lav': 'lava', '!doga':'nature', '!doğa':'nature' }[text];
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
        if(!this.physics)this.physics=new Physics(this.active,this.theme,this.time,this.seed);
        this.physics.step(dt,this.active,this.time+this.coastTime,()=>{},false);
      }
      if (this.auto) { this.remaining -= dt; if (this.remaining <= 0) this.next(); } return; }
    this.time += dt;
    if(!this.physics)this.physics=new Physics(this.active,this.theme,this.time-dt,this.seed);
    this.physics.step(dt,this.active,this.time,(type,data)=>this.emit(type,data));
    const first = this.rank()[0];
    if (first) {
      if (!this.leader) this.leader = first.id;
      if (first.id !== this.leader) {
        if (this.candidate !== first.id) { this.candidate = first.id; this.candidateTime = 0; }
        this.candidateTime += dt;
        if (this.candidateTime > 0.4) {
          const from = this.leader; this.leader = first.id; this.candidate = null;
          if (this.time - this.lastLead > 8) {
            this.emit('lead', { from, id: first.id, name: first.name }); this.lastLead = this.time;
          }
        }
      } else { this.candidate = null; this.candidateTime = 0; }
    }
    const finished=this.active.filter(p=>p.finish!==null).length;
    const everyoneResolved=this.active.every(p=>p.finish!==null||p.dnf);
    if(finished>=Math.min(10,this.active.length)||everyoneResolved||this.time>=this.maxRace)this.end();
  }
  recordWinner(results){
    const p=results.find(entry=>entry.place===1 && entry.finish!=null);
    if(p)this.wins.set(p.id,{name:p.name,wins:(this.wins.get(p.id)?.wins||0)+1});
  }
  updateStandings(){
    this.standings=[...this.wins].map(([id,w])=>({id,...w}))
      .sort((a,b)=>b.wins-a.wins||a.name.localeCompare(b.name,'tr')||a.id.localeCompare(b.id)).slice(0,3);
  }
  end() {
    if(this.phase!=='race')return;
    this.coastTime=0;
    this.results = this.rank().map((p,i) => ({ id:p.id, name:p.name, color:p.color, place:p.finish===null?null:i+1, finish:p.finish, gain:p.startRank-i-1 }));
    this.recordWinner(this.results);this.updateStandings();
    this.history.unshift({ round:this.round, theme:this.theme, results:this.results, at:new Date().toISOString() });
    this.history = this.history.slice(0,100);
    this.phase = 'results'; this.remaining = 15; this.emit('results');
  }
  next() {
    if (this.phase !== 'results') return false;
    this.seed=randomBytes(4).readUInt32LE(); this.physics=null; this.round++; this.active = this.queue.splice(0,this.capacity); this.results = [];
    this.theme = Object.keys(THEMES).sort((a,b)=>(this.votes[b]||0)-(this.votes[a]||0))[0];
    this.votes = {}; this.voteUsers = {}; this.time = 0; this.leader = null; this.candidate = null;
    this.phase = 'lobby'; this.remaining = 40; this.placeLobby(); this.emit('lobby'); return true;
  }
  snapshot() {
    return { standings:this.standings, seed:this.seed, round:this.round, phase:this.phase, remaining:this.remaining, time:this.time, theme:this.theme,
      active:this.active, queue:this.queue.map(p=>({id:p.id,name:p.name,color:p.color})), results:this.results,
      length:trackLength(this.theme), targetFinishers:Math.min(10,this.active.length), maxRace:this.maxRace, events:this.events, votes:this.votes, leader:this.leader, paused:this.paused, auto:this.auto, likes:this.likes };
  }
}
