// 資料層：畫面只透過 JY.db 讀寫。現在存在手機裡，並由 later/run 模擬對方的回覆；
// 接上後端時，換掉這一層就好，畫面不用重寫。
{
const KEY = 'jiyu-v1';
const fresh = () => ({v:1, seen:false, me:{name:'', area:'', joined:false, teach:[], learn:[], certs:{}, hours:0}, draft:null,
  swaps:[], chats:{}, posts:[], notes:[], said:[], inbox:[], wishes:[], blocked:[], later:[],
  prefs:{ask:true, tear:true, chat:true, before:true, wish:true, mail:true}, seq:1});
let s;
try { const raw = JSON.parse(localStorage.getItem(KEY)); s = raw && raw.v === 1 ? Object.assign(fresh(), raw) : fresh(); } catch (e) { s = fresh(); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch (e) { return false; } };
const id = p => p + (s.seq++);
const swap = i => s.swaps.find(x => x.id === i);
const active = w => ['waiting','agreed','incoming','open'].includes(w.status);

const db = JY.db = {
  get s() { return s; }, save, id, swap, active,
  reset() { s = fresh(); save(); },

  // ── 人與時段 ──
  people() { return JY.PEOPLE.filter(p => !s.blocked.includes(p.id)); },
  fits(p) { return p.wants.some(w => JY.has(s.me.teach, w)); },
  mutual(p) { return db.fits(p) && JY.has(s.me.learn, p.teach); },
  ranked() { const r = p => (db.mutual(p) ? 4 : 0) + (db.fits(p) ? 2 : 0) + (JY.has(s.me.learn, p.teach) ? 1 : 0) + (p.area === JY.area() ? .5 : 0); return [...db.people()].sort((a, b) => r(b) - r(a)); },
  slots(p) {
    const now = Date.now(), used = new Set(s.swaps.filter(w => w.person === p.id && w.status !== 'gone').flatMap(w => [w.slot, w.want, ...w.log.map(l => l.slot)]));
    return p.slots.map(x => { if (!x) return null; const d = new Date(); d.setDate(d.getDate() + x[0]); d.setHours(x[1], 0, 0, 0); const t = d.getTime(); return t < now || used.has(t) ? null : t; });
  },
  score(p) { const mine = s.said.filter(n => n.person === p.id); return ((p.avg * p.n + mine.reduce((a, n) => a + n.stars, 0)) / (p.n + mine.length)).toFixed(1); },
  taught(p) { return p.hours + s.swaps.filter(w => w.person === p.id).reduce((a, w) => a + w.log.filter(l => l.by === 'them').length, 0); },

  // ── 交換 ──
  between(pid) { return s.swaps.find(w => w.person === pid && active(w)); },
  // 輪到誰教：剩比較多堂的人；一樣多就貼公告的人先（host 是我，代表對方撕了我的公告）
  turn(w) { return w.meLeft === w.themLeft ? (w.host === 'me' ? 'me' : 'them') : w.meLeft > w.themLeft ? 'me' : 'them'; },
  propose(d) {
    if (!JY.has(s.me.teach, d.teach)) s.me.teach.push(d.teach);
    const p = JY.person(d.person);
    const w = {id:id('s'), person:d.person, teach:d.teach, learn:p.teach, hours:d.hours, meLeft:d.hours, themLeft:d.hours, slot:d.slot, place:d.place, area:p.area, status:'waiting', log:[]};
    s.swaps.unshift(w); db.chat(w.id);
    later('agree', w.id, 4000); save(); return w;
  },
  withdraw(w) { cancelLater(w.id); if (w.re) { w.status = 'open'; w.slot = null; delete w.re; } else w.status = 'gone'; save(); },
  // 改時間時可以挑的時段
  swapSlots(w) { return db.slots(JY.person(w.person)); },
  // 一起選見面的店：一個人提，另一個人說好才算數
  suggest(w, place, name) { w.askSpot = {by:'me', place, name}; later('spot', w.id, 4000); save(); },
  answerSpot(w, yes) { const a = w.askSpot; if (!a) return; if (yes) { w.spot = a.name; w.place = a.place; say(w, 'me', '好，就約' + a.name + '。'); } delete w.askSpot; save(); },
  // 我的資料、設定、證書、檢舉。接後端時會換成真的送出
  setMe() { save(); }, setPref(k) { s.prefs[k] = !s.prefs[k]; save(); }, register(name) { s.me.name = name; s.me.joined = true; save(); }, remove() { db.reset(); },
  cert(skill, name) { s.me.certs[skill] = {kind:'wait', name}; save(); }, report(pid, why, more, block) { if (block) db.block(pid); },
  myScore() { return s.notes.length ? (s.notes.reduce((a, n) => a + n.stars, 0) / s.notes.length).toFixed(1) : ''; },
  answer(w, yes) {
    w.status = yes ? 'agreed' : 'gone';
    if (!yes) for (const p of s.posts) for (const k in p.taken) if (p.taken[k] === w.person) delete p.taken[k];
    if (yes) { db.chat(w.id); say(w, 'them', '太好了！我沒學過' + w.teach + '，要先準備什麼嗎？'); }
    save();
  },
  move(w, slot) { const old = {...w, log:[...w.log]}; w.want = slot; if (w.status === 'open') { w.status = 'waiting'; w.re = true; w.slot = slot; delete w.want; later('agree', w.id, 4000); } else later('moved', w.id, 4000); save(); return old; },
  cancel(w, why) { const old = {...w, log:[...w.log]}; cancelLater(w.id); w.status = 'open'; w.slot = null; say(w, 'me', '這堂先取消，' + why + '，抱歉。'); save(); return old; },
  noShow(w) { const old = {...w, log:[...w.log]}; w.status = 'open'; w.slot = null; save(); return old; },
  restore(old) { cancelLater(old.id); const i = s.swaps.findIndex(x => x.id === old.id); if (i >= 0) s.swaps[i] = old; save(); },
  finish(w, text, stars, pic) {
    const by = db.turn(w);
    if (by === 'me') { w.meLeft--; s.me.hours++; } else w.themLeft--;
    w.log.push({by, slot:w.slot, at:Date.now()});
    s.said.unshift({person:w.person, text, stars, pic, no:w.log.length, skill:w.teach});
    w.status = w.meLeft + w.themLeft ? 'open' : 'done'; w.slot = null; delete w.want;
    if (by === 'me') later('note', w.id, 5000);
    const ok = save(); if (!ok && pic) { s.said[0].pic = null; save(); }
    return by;
  },

  // ── 聊天 ──
  chat(i) { return s.chats[i] || (s.chats[i] = []); },
  send(w, t) { say(w, 'me', t); s.later.some(l => l.type === 'reply' && l.id === w.id) || later('reply', w.id, 2200); save(); },

  // ── 公告、等人、封鎖 ──
  publish(p) {
    const old = s.posts.find(x => x.id === p.id);
    if (old) Object.assign(old, p); else { p.id = id('p'); p.taken = {}; s.posts.unshift(p); }
    if (!s.me.teach.includes(p.teach)) s.me.teach.push(p.teach);
    if (!s.me.learn.includes(p.learn) && p.learn !== '什麼都可以') s.me.learn.push(p.learn);
    later('tear', p.id, 9000); save(); return p;
  },
  unpublish(i) { s.posts = s.posts.filter(p => p.id !== i); save(); },
  wish(t) { if (t && !s.wishes.includes(t)) s.wishes.unshift(t); save(); },
  unwish(t) { s.wishes = s.wishes.filter(x => x !== t); save(); },
  block(pid) { if (!s.blocked.includes(pid)) s.blocked.push(pid); for (const w of s.swaps) if (w.person === pid && active(w)) { cancelLater(w.id); w.status = 'gone'; } s.inbox = s.inbox.filter(n => n.person !== pid); save(); },
  unblock(pid) { s.blocked = s.blocked.filter(x => x !== pid); save(); },
  unread() { return s.inbox.filter(n => !n.read).length; },

  // ── 模擬對方的動作（只有試用版需要）──
  run() {
    const now = Date.now(), due = s.later.filter(l => l.at <= now); if (!due.length) return null;
    s.later = s.later.filter(l => l.at > now); let top = null;
    for (const l of due) top = play(l) || top;
    save(); return {note:top};
  }
};
function say(w, by, text) { db.chat(w.id).push({by, text, at:Date.now()}); }
function later(type, i, ms) { s.later.push({type, id:i, at:Date.now() + ms}); }
function cancelLater(i) { s.later = s.later.filter(l => l.id !== i); }
function tell(person, title, sub, go, act) { const n = {id:id('n'), person, title, sub, go, act, at:Date.now(), read:false}; s.inbox.unshift(n); s.inbox = s.inbox.slice(0, 40); return n; }
function play(l) {
  if (l.type === 'tear') {
    const post = s.posts.find(p => p.id === l.id); if (!post) return null;
    const open = post.parts.filter(k => !post.taken[k]);
    const p = db.people().find(x => JY.has(x.wants, post.teach) && !db.between(x.id)); if (!p || !open.length) return null;
    const k = open[Math.floor(open.length / 2)], [wd, h] = JY.PARTS[k], d = new Date();
    d.setDate(d.getDate() + ((wd - d.getDay() + 7) % 7 || 7)); d.setHours(h, 0, 0, 0);
    post.taken[k] = p.id;
    s.swaps.unshift({id:id('s'), person:p.id, teach:post.teach, learn:p.teach, hours:1, meLeft:1, themLeft:1, slot:d.getTime(), place:p.online && post.online !== false ? '線上' : '咖啡店', area:JY.area(), host:'me', status:'incoming', log:[]});
    return tell(p.id, p.name + '撕了你的紙條', '想學' + post.teach + '，' + JY.when(d.getTime()), 'swaps', '去回');
  }
  const w = swap(l.id); if (!w || w.status === 'gone') return null;
  const p = JY.person(w.person);
  if (l.type === 'agree' && w.status === 'waiting') {
    w.status = 'agreed'; delete w.re;
    const first = !db.chat(w.id).some(m => m.by === 'them');
    say(w, 'them', first ? (JY.has(p.wants, w.teach) ? p.hi : '我沒想過要學' + w.teach + '，聽起來很有趣，說好了！') : '好，那就' + JY.when(w.slot) + '見！');
    return tell(p.id, p.name + '說好了', JY.when(w.slot) + '，' + JY.spot(w), 'chat-' + w.id, '聊天');
  }
  if (l.type === 'moved' && w.want) { w.slot = w.want; delete w.want; say(w, 'them', '可以，改到' + JY.when(w.slot) + '。'); return tell(p.id, p.name + '答應改時間', JY.when(w.slot) + '，' + JY.spot(w), 'chat-' + w.id, '聊天'); }
  if (l.type === 'reply') {
    const c = db.chat(w.id), mine = [...c].reverse().find(m => m.by === 'me').text, n = c.filter(m => m.by === 'them').length;
    say(w, 'them', /哪裡|哪一家|地點/.test(mine) ? '捷運站旁的咖啡店怎麼樣？我放在上面了。' : /連結|http/.test(mine) ? '收到連結了，到時候見！' : /晚|遲到/.test(mine) ? '沒關係，慢慢來。' : n === 1 ? p.then : /[?？嗎]$/.test(mine) ? '好問題，我想一下再跟你說。' : ['好啊，就這樣。','哈哈好。','了解，到時候見！'][n % 3]);
    if (/哪裡|哪一家|地點/.test(mine) && w.place !== '線上' && !w.spot && !w.askSpot) w.askSpot = {by:'them', place:'咖啡店', name:'捷運站旁的咖啡店'};
    return location.hash === '#chat-' + w.id ? {quiet:true} : tell(p.id, p.name + '回你了', c[c.length - 1].text, 'chat-' + w.id, '聊天');
  }
  if (l.type === 'spot' && w.askSpot?.by === 'me') { const a = w.askSpot; w.spot = a.name; w.place = a.place; delete w.askSpot; say(w, 'them', '好啊，就約' + a.name + '！'); return tell(p.id, p.name + '說好了', '約在' + a.name, 'chat-' + w.id, '聊天'); }
  if (l.type === 'note') {
    const t = ['講解超清楚，回家還想再練。','比想像中簡單，笑著學完。','很有耐心，一直等我跟上。'][s.notes.length % 3];
    s.notes.unshift({person:p.id, text:t, no:w.log.length, stars:5});
    return tell(p.id, p.name + '留了一句話', t, 'me', '去看');
  }
  return null;
}
}
