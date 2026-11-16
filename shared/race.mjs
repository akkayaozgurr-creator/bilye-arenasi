import { LENGTH, RADIUS, height, width, curvature, BUMPERS, SPINNERS, hash, clean, THEMES } from './track.mjs';

export class Race {
  constructor(saved = null) {
    this.round = 1; this.phase = 'lobby'; this.remaining = 40; this.time = 0;
    this.active = []; this.queue = []; this.results = []; this.history = [];
    this.theme = 'neon'; this.votes = {}; this.voteUsers = {}; this.seen = [];
    this.leader = null; this.candidate = null; this.candidateTime = 0; this.lastLead = -20;
    this.events = []; this.seq = 0; this.paused = false; this.auto = true;
    this.likes = 0; this.capacity = 32; this.maxRace = 180; this.nextOrder = 0;
    if (saved && saved.version === 1) {
      for (const k of ['round','phase','remaining','time','active','queue','results','history','theme','votes','voteUsers','seen','leader','candidate','candidateTime','lastLead','seq','paused','auto','likes','nextOrder']) {
        if (saved[k] !== undefined) this[k] = saved[k];
      }
    }
    this.seenSet = new Set(this.seen);
  }
  emit(type, data = {}) {
    this.events.push({ type, seq: ++this.seq, round: this.round, time: this.time, ...data });
    this.events = this.events.slice(-30);
  }
  save() {
    const data = { version: 1 };
    for (const k of ['round','phase','remaining','time','active','queue','results','history','theme','votes','voteUsers','seen','leader','candidate','candidateTime','lastLead','seq','paused','auto','likes','nextOrder']) data[k] = this[k];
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
    entry = { id, name, color: hash(id) % 360, order: this.nextOrder++, s: 0, l: 0, vs: 0, vl: 0, finish: null, checkpoint: 0, stuck: 0, best: 0, rescues: 0, startRank: 0 };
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
  placeLobby() {
    this.active.forEach((p, i) => { p.s = 10 - Math.floor(i / 8) * 1.05; p.l = (i % 8 - 3.5) * 1.23; });
  }
  start() {
    if (this.phase !== 'lobby' || !this.active.length) return false;
    this.phase = 'countdown'; this.remaining = 5; this.emit('countdown'); return true;
  }
  begin() {
    // A round seed randomizes the grid independently of gift value and arrival time.
    this.active.sort((a,b) => hash(a.id + ':' + this.round) - hash(b.id + ':' + this.round));
    this.placeLobby();
    this.active.forEach((p, i) => { p.vs = 0; p.vl = 0; p.startRank = i + 1; p.best = p.s; p.checkpoint = 0; });
    this.phase = 'race'; this.time = 0; this.leader = null; this.lastLead = -20; this.emit('start');
  }
  rank() {
    return [...this.active].sort((a,b) => {
      if (a.finish !== null || b.finish !== null) return (a.finish ?? Infinity) - (b.finish ?? Infinity) || a.order - b.order;
      return b.s - a.s || a.order - b.order;
    });
  }
  chat(user, comment) {
    const id = clean(user?.id, 96), text = clean(comment).toLocaleLowerCase('tr');
    if (text === '!bilyem') {
      const p = this.rank().find(x => x.id === id);
      if (p) this.emit('focus', { id, name: p.name, rank: this.rank().indexOf(p) + 1 });
    }
    const theme = { '!neon': 'neon', '!buz': 'ice', '!lav': 'lava' }[text];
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
    if (this.phase === 'results') { if (this.auto) { this.remaining -= dt; if (this.remaining <= 0) this.next(); } return; }
    this.time += dt;
    const runners = this.active.filter(p => p.finish === null);
    for (const p of runners) {
      const prev = p.s;
      const dh = (height(p.s + 0.1, p.l) - height(p.s - 0.1, p.l)) / 0.2;
      p.vs += (-9.81 * dh * 5 / 7 - p.vs * 0.018) * dt;
      p.vl += (-p.l * 0.18 - curvature(p.s) * p.vs * p.vs - p.vl * 0.28) * dt;
      p.vs = Math.max(-2, Math.min(11, p.vs));
      p.vl = Math.max(-6, Math.min(6, p.vl));
      p.s += p.vs * dt; p.l += p.vl * dt;
      const w = width(p.s) - RADIUS;
      if (Math.abs(p.l) > w) { p.l = Math.sign(p.l) * w; p.vl *= -0.65; p.vs *= 0.985; }
      // A central island creates two physical corridors; left corridor has extra bumpers.
      if (p.s > 310 && p.s < 370 && Math.abs(p.l) < 0.7 + RADIUS) {
        const side = Math.sign(p.l) || (hash(p.id) % 2 ? 1 : -1);
        p.l = side * (0.7 + RADIUS); p.vl = side * Math.abs(p.vl) * 0.7;
      }
      for (const o of BUMPERS) this.hit(p, o.s, o.l, o.r, 0, 0);
      for (const o of SPINNERS) {
        const a = this.time * o.speed;
        const ds = p.s - o.s, dl = p.l - o.l;
        const q = Math.max(-o.length, Math.min(o.length, ds * Math.sin(a) + dl * Math.cos(a)));
        this.hit(p, o.s + q * Math.sin(a), o.l + q * Math.cos(a), 0.23, q * Math.cos(a) * o.speed, -q * Math.sin(a) * o.speed);
      }
      p.s = Math.max(0, p.s);
      p.checkpoint = Math.max(p.checkpoint, Math.floor(p.s / 50) * 50);
      if (p.s > p.best + 0.2) { p.best = p.s; p.stuck = 0; } else p.stuck += dt;
      if (p.stuck > 9) {
        p.s = Math.max(0, p.checkpoint - 1); p.l = (hash(p.id + p.rescues) % 2 ? 1 : -1) * 4.5;
        p.vs = 1; p.vl = 0; p.stuck = 0; p.best = p.s; p.rescues++;
        this.emit('rescue', { id: p.id, name: p.name });
      }
      if (p.s >= LENGTH) {
        const fraction = (LENGTH - prev) / Math.max(0.000001, p.s - prev);
        p.finish = this.time - dt + dt * Math.max(0, Math.min(1, fraction)); p.s = LENGTH;
        this.emit('finish', { id: p.id, name: p.name });
      }
    }
    for (let i = 0; i < runners.length; i++) for (let j = i + 1; j < runners.length; j++) {
      const a = runners[i], b = runners[j]; if (a.finish !== null || b.finish !== null) continue;
      let ds = a.s - b.s, dl = a.l - b.l, d = Math.hypot(ds, dl);
      if (d >= RADIUS * 2) continue;
      if (d < 0.00001) { dl = 0.001; ds = 0; d = 0.001; }
      const ns = ds / d, nl = dl / d, push = (RADIUS * 2 - d) * 0.5;
      a.s += ns * push; b.s -= ns * push; a.l += nl * push; b.l -= nl * push;
      const v = (a.vs - b.vs) * ns + (a.vl - b.vl) * nl;
      if (v < 0) {
        const impulse = -0.84 * v;
        a.vs += impulse * ns; b.vs -= impulse * ns; a.vl += impulse * nl; b.vl -= impulse * nl;
      }
    }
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
    if (this.active.every(p => p.finish !== null) || this.time >= this.maxRace ||
        (first?.finish !== null && first?.finish !== undefined && this.time - first.finish > 45)) this.end();
  }
  hit(p, s, l, radius, vs, vl) {
    const ds = p.s - s, dl = p.l - l, dist = Math.hypot(ds, dl), gap = radius + RADIUS;
    if (dist >= gap) return;
    const ns = dist > 0.00001 ? ds / dist : -1, nl = dist > 0.00001 ? dl / dist : 0;
    p.s = s + ns * gap; p.l = l + nl * gap;
    const dot = (p.vs - vs) * ns + (p.vl - vl) * nl;
    if (dot < 0) { p.vs -= 1.55 * dot * ns; p.vl -= 1.55 * dot * nl; }
  }
  end() {
    this.results = this.rank().map((p,i) => ({ id:p.id, name:p.name, color:p.color, place:i+1, finish:p.finish, gain:p.startRank-i-1 }));
    this.history.unshift({ round:this.round, theme:this.theme, results:this.results, at:new Date().toISOString() });
    this.history = this.history.slice(0,100);
    this.phase = 'results'; this.remaining = 15; this.emit('results');
  }
  next() {
    if (this.phase !== 'results') return false;
    this.round++; this.active = this.queue.splice(0,this.capacity); this.results = [];
    this.theme = Object.keys(THEMES).sort((a,b)=>(this.votes[b]||0)-(this.votes[a]||0))[0];
    this.votes = {}; this.voteUsers = {}; this.time = 0; this.leader = null; this.candidate = null;
    this.phase = 'lobby'; this.remaining = 40; this.placeLobby(); this.emit('lobby'); return true;
  }
  snapshot() {
    return { round:this.round, phase:this.phase, remaining:this.remaining, time:this.time, theme:this.theme,
      active:this.active, queue:this.queue.map(p=>({id:p.id,name:p.name,color:p.color})), results:this.results,
      events:this.events, votes:this.votes, leader:this.leader, paused:this.paused, auto:this.auto, likes:this.likes };
  }
}
