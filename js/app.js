// 網址切換、點擊動作、撕紙條的手感
{
const {db, ui, views, esc} = JY, app = document.getElementById('app'), toast = document.getElementById('toast');
let cur = '', last = '', tt;
const go = (h, replace) => { if (location.hash === '#' + h) return draw(); if (replace) location.replace('#' + h); else location.hash = h; };
const parse = () => { const h = location.hash.slice(1), i = h.indexOf('-'); return i < 0 ? [h, ''] : [h.slice(0, i), h.slice(i + 1)]; };
function draw() {
  let [v, id] = parse();
  if (!db.s.seen && !['privacy', 'terms'].includes(v) && !(JY.live && v === 'join')) v = ui.gone && v === 'delete' ? v : 'start';
  let html = views[v] && Object.hasOwn(views, v) ? views[v](id) : null;
  if (html == null) { v = db.s.seen ? 'home' : 'start'; html = views[v](); }
  const key = v + '-' + id, same = key === cur, main = app.querySelector('main'), y = same && main ? main.scrollTop : JY.keep?.[key] || 0, fx = same && document.activeElement, fid = fx && (fx.id || (fx.dataset?.do && [fx.dataset.do, fx.dataset.v, fx.dataset.k]));
  const rows = same ? [...app.querySelectorAll('.row')].map(r => r.scrollLeft) : [];
  app.innerHTML = html;
  const m = app.querySelector('main'); if (m) { m.scrollTop = v === 'chat' ? 1e6 : y; }
  app.querySelectorAll('.row').forEach((r, i) => r.scrollLeft = rows[i] || 0);
  if (fid) { const el = typeof fid === 'string' ? document.getElementById(fid) : [...app.querySelectorAll(`[data-do="${fid[0]}"]`)].find(e => e.dataset.v === fid[1] && e.dataset.k === fid[2]); el?.focus({preventScroll:true}); }
  if (!same) { last = cur; cur = key; if (v === 'inbox') { db.s.inbox.forEach(n => n.read = true); db.save(); db.readAll?.(); } }
  if (v === 'share') poster(id);
}
// 記住每頁捲到哪裡，返回時回到原位
JY.keep = {};
app.addEventListener('scroll', e => { if (e.target.tagName === 'MAIN' && /^(home|search|me|swaps)-/.test(cur)) JY.keep[cur] = e.target.scrollTop; }, true);
addEventListener('hashchange', () => {
  const [v] = parse();
  if (v === 'home' || v === 'search') { ui.from = v; ui.more = ''; }
  if (!['post', 'cert', 'join', 'privacy', 'terms'].includes(v) || ui.post?.sent) ui.post = null; if (v !== 'review') ui.rv = null; if (v !== 'change') ui.ch = null; if (v !== 'spot') ui.sp = null; if (v !== 'report') ui.rp = null; if (v !== 'cert') ui.cert = ui.cert && !ui.cert.sent && v === 'cert' ? ui.cert : null;
  if (!['join', 'privacy', 'terms'].includes(v)) ui.join = null; if (v !== 'delete') { ui.del = false; if (ui.gone) ui.gone = false; }
  toast.classList.remove('on'); draw();
});
function say(t, to) { toast.textContent = t; toast.dataset.go = to || ''; toast.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('on'), 4200); }
toast.addEventListener('click', () => { toast.classList.remove('on'); if (toast.dataset.go) go(toast.dataset.go); });

// 撕下來：紙條先掉下去，再翻到寫紙條
function tear(pid, el) {
  const slot = ui.pick[pid], p = JY.person(pid), slip = el?.closest('.slip') || [...app.querySelectorAll('.slip[aria-pressed=true]')].find(x => x.dataset.k === pid);
  if (!slot) return; const w = JY.wants(p), mine = db.s.me.teach;
  db.s.draft = {person:pid, slot, teach:w.hit ? w.word : mine[0] || p.wants[0], hours:1, place:p.online ? '線上' : '咖啡店'}; db.save();
  slip?.classList.add('fall'); navigator.vibrate?.(14);
  setTimeout(() => { delete ui.pick[pid]; go('write'); }, slip && !matchMedia('(prefers-reduced-motion:reduce)').matches ? 380 : 0);
}
async function give() { const w = await db.propose(db.s.draft); db.s.draft = null; db.save(); go('sent-' + w.id, true); }
function enough() { const d = ui.post, why = JY.check(d.title), ok = d.title.trim() && d.parts.length && d.teach.trim() && d.learn.trim() && !why, b = document.getElementById('pgo'), a = document.getElementById('pwhy'); if (!b) return; b.disabled = !ok; b.textContent = ok ? '貼出去' : why ? '改好標題就能貼' : !d.title.trim() ? '寫上標題就能貼' : !d.parts.length ? '剪至少一張紙條就能貼' : '寫上技能就能貼'; a.hidden = !why; a.textContent = why; }

const own = (k, v) => { const o = v === '自己寫…'; if (o && ui[k + 'Own']) return; ui[k + 'Own'] = o; ui[k] = o ? '' : v; draw(); if (o) document.getElementById('own-' + k).focus(); };
const act = {
  te: d => own('te', d.v), le: d => own('le', d.v),
  skill: async d => { const l = db.s.me[d.k], i = l.indexOf(d.v); if (i < 0) l.push(d.v); else if (l.length > 1) l.splice(i, 1); else return say('至少留一個，別人才找得到你'); draw(); await db.setMe(); },
  enter: () => { const m = db.s.me; const te = ui.te.trim(), le = ui.le.trim(); if (!te || !le) return; m.teach = [te]; m.learn = [le]; m.area = JY.area(); if (!JY.PEOPLE.some(p => JY.same(p.teach, le))) db.wish(le); db.s.seen = true; db.save(); go('home', true); },
  f: d => { ui.f = d.v; draw(); }, more: d => { ui.more = d.v; draw(); }, towish: () => { ui.wishq = ui.q.trim().slice(0, 8); go('wish'); }, unwish: async d => { await db.unwish(d.v); draw(); },
  slip: d => { const t = +d.v; ui.pick[d.k] = ui.pick[d.k] === t ? 0 : t; for (const k in ui.pick) if (k !== d.k) ui.pick[k] = 0; draw(); },
  tear: d => tear(d.k), give: () => db.s.me.joined ? give() : go('join'),
  adult: (d, el) => { ui.join.ok = el.checked; ui.join.warn = false; draw(); }, login: () => { if (ui.join.ok) { ui.join.step = 1; draw(); document.getElementById('myname')?.focus(); } else { ui.join.warn = true; draw(); } }, unlogin: () => { ui.join.step = 0; draw(); },
  recall: async d => { const w = db.swap(d.v); if (w.status !== 'waiting') return draw(); if (w.re) { await db.withdraw(w); return go('swaps', true); } await db.withdraw(w); db.s.draft = {person:w.person, slot:w.slot, teach:w.teach, hours:w.hours, place:w.place}; db.save(); go('write', true); },
  withdraw: async d => { await db.withdraw(db.swap(d.v)); say('收回來了'); draw(); },
  yes: async d => { const w = db.swap(d.v); await db.answer(w, true); say('說好了！' + JY.when(w.slot) + '見。', 'chat-' + w.id); draw(); }, no: async d => { const w = db.swap(d.v); await db.answer(w, false); say('已經跟' + JY.person(w.person).name + '說下次。'); draw(); },
  canned: d => { const i = document.getElementById('msg'); i.value = d.v; i.focus(); },
  rvp: d => { ui.rv.t = d.v; draw(); }, rvs: d => { ui.rv.stars = d.v; draw(); }, rvnopic: () => { ui.rv.pic = null; draw(); },
  rvgo: async d => { const r = ui.rv; if (!r.t.trim() || !r.stars) return; await db.finish(db.swap(d.v), r.t.trim(), +r.stars, r.pic); r.sent = true; cur = ''; draw(); },
  next: async d => { const k = 'next-' + d.v; await db.move(db.swap(d.v), ui.pick[k]); delete ui.pick[k]; go('swaps'); say('問好了，等對方回覆。'); },
  chm: d => { ui.ch.m = d.v; draw(); }, chw: d => { ui.ch.why = d.v; draw(); },
  move: async d => { const w = db.swap(d.v), k = 'move-' + d.v, t = ui.pick[k], n = JY.person(w.person).name; const c = ui.ch; c.old = await db.move(w, t); delete ui.pick[k]; c.done = ['問' + n + '了', `想約${JY.when(t)}。${n}一回你就會知道。`]; draw(); },
  cancel: async d => { const w = db.swap(d.v), n = JY.person(w.person).name; const c = ui.ch; c.old = await db.cancel(w, c.why); c.done = ['取消好了', `已經跟${n}說：${c.why}。課還留著，隨時可以再約。`]; draw(); },
  noshow: async d => { const w = db.swap(d.v), n = JY.person(w.person).name; const c = ui.ch; c.old = await db.noShow(w); c.done = ['收到了', `我們正在問${n}。結果出來會通知你。`]; draw(); },
  undo: () => { const o = ui.ch.old; if (ui.ch.m === '取消') { const c = db.chat(o.id); if (c.at(-1)?.text.startsWith('這堂先取消')) c.pop(); } db.restore(o); ui.ch = null; say('復原了'); draw(); },
  spk: d => { ui.sp.place = d.v; draw(); }, spotyes: async d => { await db.answerSpot(db.swap(d.v), true); draw(); say('約好地方了'); },
  slotyes: async d => { await db.answerSlot(db.swap(d.v), true); draw(); say('約好了'); }, slotno: async d => { await db.answerSlot(db.swap(d.v), false); draw(); say('已經跟對方說不行，可以再約別的時間'); },
  copy: async () => { const e = document.getElementById('tellme'); try { await navigator.clipboard.writeText(e.textContent); say('複製好了，貼給朋友就行。上完課記得報平安。'); } catch { getSelection().selectAllChildren(e); say('已經選起來了，按複製就行。'); } },
  paper: () => { const d = ui.post; d.paper = JY.PAPERS[(JY.PAPERS.indexOf(d.paper) + 1) % 4]; draw(); }, part: d => { const p = ui.post, i = +d.v; if (p.taken?.[i]) return say('這張已經有人撕走了'); p.parts = p.parts.includes(i) ? p.parts.filter(x => x !== i) : [...p.parts, i].sort((a, b) => a - b); draw(); },
  publish: async () => { const d = ui.post; if (!db.s.me.joined) { JY.after = {...d}; return go('join'); } const {key, sent, near, teachOwn, learnOwn, ...p} = d; p.title = p.title.trim(); p.teach = p.teach.trim(); p.learn = p.learn.trim(); d.id = (await db.publish(p)).id; d.near = db.people().filter(x => JY.has(x.wants, p.teach)).length; d.sent = true; cur = ''; draw(); },
  unpub: async d => { await db.unpublish(d.v); draw(); say('公告撕下來了'); },
  spaper: () => { const p = db.s.posts.find(x => x.id === parse()[1]); p.paper = JY.PAPERS[(JY.PAPERS.indexOf(p.paper) + 1) % 4]; db.save(); poster(p.id); },
  certfor: d => { ui.cert = {skill:d.v, name:'', pic:null}; go('cert'); ui.cert = ui.cert || {skill:d.v, name:'', pic:null}; }, certgo: async () => { const c = ui.cert; await db.cert(c.skill, c.name.trim(), c.pic); c.sent = true; cur = ''; draw(); },
  rpw: d => { ui.rp.why = d.v; draw(); }, rpb: (d, el) => { ui.rp.block = el.checked; }, report: async () => { await db.report(ui.rp.id, ui.rp.why, ui.rp.more, ui.rp.block); ui.rp.done = 'r'; cur = ''; draw(); }, blockonly: async () => { await db.block(ui.rp.id); ui.rp.done = 'b'; cur = ''; draw(); },
  pref: async d => { await db.setPref(d.v); draw(); }, unblock: async d => { await db.unblock(d.v); draw(); },
  again: () => { db.reset(); go('start', true); draw(); }, sure: (d, el) => { ui.del = el.checked; draw(); }, delete: async () => { await db.remove(); ui.gone = true; cur = ''; draw(); },
  goback: () => { last && history.length > 1 ? history.back() : go('home'); },
  sendimg: async () => { const m = document.getElementById('smsg'); try { const f = new File([JY.blob], 'jiyu.png', {type:'image/png'}); if (!navigator.canShare?.({files:[f]})) throw 0; await navigator.share({files:[f]}); } catch (e) { if (e?.name !== 'AbortError') m.textContent = '這個試用頁不能直接打開 IG 或 LINE。長按圖片存起來，就能貼過去。'; } },
  saveimg: async () => { const m = document.getElementById('smsg'); try { const d = window.claude?.use ? await Promise.race([window.claude.use('downloads'), new Promise(r => setTimeout(r, 4000))]) : null; if (!d) throw 0; await d.save({filename:'技遇公告.png', data:JY.blob}); m.textContent = '存好了。'; } catch { m.textContent = '長按上面的圖片，選「儲存影像」就能存。'; } }
};
Object.assign(act, JY.act);
// 送出中不重複送；失敗就把原因說出來
let busy = false;
const run = r => { if (!r?.then) return; busy = true; app.classList.add('busy'); return r.catch(e => say(JY.why ? JY.why(e) : '沒有成功，再試一次')).finally(() => { busy = false; app.classList.remove('busy'); }); };
JY.app = {draw, go, say};
let pulled = false;
app.addEventListener('click', e => {
  const el = e.target.closest('[data-do]'); if (!el || el.disabled) return; if (busy) { e.preventDefault(); return; } if (pulled) { pulled = false; return; }
  if (el.tagName === 'A') e.preventDefault(); run(act[el.dataset.do]?.(el.dataset, el));
});
// 翹起來的紙條可以往下拉，拉夠遠就撕下來
let drag;
app.addEventListener('pointerdown', e => { const el = e.target.closest('.slip[aria-pressed=true]'); if (!el || !JY.person(el.dataset.k)) return; drag = {el, x:e.clientX, y:e.clientY}; el.setPointerCapture(e.pointerId); });
app.addEventListener('pointermove', e => { if (!drag) return; const dy = Math.max(0, e.clientY - drag.y), dx = e.clientX - drag.x; drag.dy = dy; if (dy > 4) { drag.el.classList.add('drag'); drag.el.style.transform = `translate(${dx * .5}px,${13 + dy}px) rotate(${-5 - dy / 9}deg)`; } });
const drop = () => { if (!drag) return; const {el, dy = 0} = drag; drag = null; el.classList.remove('drag'); if (dy > 6) { pulled = true; setTimeout(() => pulled = false, 60); } if (dy > 62) tear(el.dataset.k, el); else el.style.transform = ''; };
app.addEventListener('pointerup', drop); app.addEventListener('pointercancel', drop);

app.addEventListener('input', e => {
  const t = e.target, v = t.value;
  if (t.id === 'q') { ui.q = v; if (!e.isComposing) document.getElementById('results').innerHTML = JY.results(); }
  else if (t.dataset.start) { ui[t.dataset.start] = v; document.getElementById('startcard').innerHTML = JY.startCard(); document.getElementById('startgo').disabled = !ui.te.trim() || !ui.le.trim(); }
  else if (t.id === 'spname') { ui.sp.name = v; const why = JY.checkSpot(v), b = document.getElementById('spwhy'); b.hidden = !why; b.textContent = why; document.getElementById('spgo').disabled = !v.trim() || !!why; }
  else if (t.id === 'rvt') { ui.rv.t = v; const b = document.getElementById('rvgo'); b.disabled = !v.trim() || !ui.rv.stars; b.textContent = !ui.rv.stars ? '先點幾顆星' : v.trim() ? '貼上去' : '寫一句就能貼'; }
  else if (t.id === 'ptitle') { ui.post.title = v; enough(); } else if (t.dataset.own) { ui.post[t.dataset.own] = v; enough(); }
  else if (t.id === 'cname') { ui.cert.name = v; const ok = v.trim() && ui.cert.pic, b = document.getElementById('cgo'); b.disabled = !ok; b.textContent = ok ? '送出審核' : '寫好名稱、放上照片，就能送出'; }
  else if (t.id === 'rpm') ui.rp.more = v; else if (t.id === 'wq') ui.wishq = v;
});
app.addEventListener('compositionend', e => { if (e.target.id === 'q') document.getElementById('results').innerHTML = JY.results(); });
app.addEventListener('change', async e => {
  const t = e.target, k = t.dataset.pick; if (t.dataset.set) { db.s.me.area = t.value; run(db.setMe()); return; } if (t.id === 'ename') { if (t.value.trim()) { db.s.me.name = t.value.trim(); run(db.setMe()); } return; }
  if (k) { if (k[0] === 'p' && ui.post && k !== 'place') { const f = k.slice(1); if (f === 'online') ui.post.online = !!t.value; else if (t.value === '__own') { ui.post[f] = ''; ui.post[f + 'Own'] = true; draw(); document.getElementById('own-' + f).focus(); } else { ui.post[f] = t.value; draw(); } } else { db.s.draft[k] = k === 'hours' || k === 'slot' ? +t.value : t.value; db.save(); draw(); } return; }
  if (t.dataset.file && t.files[0]) { try { const u = await JY.shrink(t.files[0]); ({rv:ui.rv, post:ui.post, cert:ui.cert})[t.dataset.file].pic = u; draw(); } catch { say('這張照片打不開，換一張試試。'); } }
});
app.addEventListener('submit', e => { if (busy) return e.preventDefault(); run(submit(e)); });
async function submit(e) {
  e.preventDefault(); const f = e.target, k = f.dataset.form;
  if (k === 'chat') { const i = document.getElementById('msg'), t = i.value.trim(); if (!t) return; i.value = ''; try { await db.send(db.swap(f.dataset.v), t); } catch (x) { i.value = t; throw x; } chatAgain(f.dataset.v); }
  if (k === 'spot') { const d = ui.sp, n = d.name.trim(); if (!n || JY.checkSpot(n)) return; await db.suggest(db.swap(f.dataset.v), d.place, n); go('chat-' + f.dataset.v, true); }
  if (JY.forms?.[k]) return JY.forms[k](f);
  if (k === 'skill') { const i = f.querySelector('input'), v = i.value.trim(), l = db.s.me[f.dataset.k]; i.value = ''; if (v && !l.includes(v)) { l.push(v); draw(); await db.setMe(); } }
  if (k === 'wish') { const t = ui.wishq.trim(); if (t) { ui.wishq = ''; await db.wish(t); draw(); } }
  if (k === 'name') { const t = document.getElementById('myname').value.trim(); if (!t) return say('先寫上名字'); await db.register(t); await JY.joined(); }
}
JY.joined = async () => { if (db.s.draft && !JY.after) return give(); if (JY.after) { const a = JY.after; JY.after = null; go('post', true); setTimeout(() => { ui.post = a; run(act.publish()); }, 30); } else go('home', true); };
const chatAgain = id => { const m = document.getElementById('msgs'); m.innerHTML = JY.msgs(db.swap(id)); m.scrollTop = 1e6; };
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'q') e.target.blur(); });

// 對方的回覆到了：聊天只換訊息，正在打字的畫面不重畫
function arrive(r) {
  if (!r) return; const [v, id] = parse();
  if (v === 'chat' && db.swap(id) && document.getElementById('msgs')) chatAgain(id);
  else if (!busy && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) && ['home', 'swaps', 'sent', 'inbox', 'me'].includes(v)) draw();
  if (r.note && r.note.title && db.s.prefs.tear && !(v === 'chat' && r.note.go === 'chat-' + id)) say(r.note.title + '：' + r.note.sub, r.note.go);
  if (r.note && v === 'chat' && r.note.go === 'chat-' + id) { r.note.read = true; db.save(); }
}
JY.arrive = arrive;
if (!JY.live) setInterval(() => arrive(db.run()), 700);

// 分享圖：1080×1920，直接畫在畫布上
const PAPER = {yellow:'#FFE9AE', blue:'#D3E2F6', pink:'#FFDCD0', white:'#FFFFFF'};
async function poster(id) {
  const p = db.s.posts.find(x => x.id === id); if (!p) return; const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 1080; c.height = 1920;
  const all = p.title + p.teach + p.learn + db.s.me.name + '想換教我撕一張跟在技遇找週三四五六日晚早上下午'; try { await document.fonts.load('400 90px Iansui', all); } catch {}
  const hand = n => `400 ${n}px Iansui,"Noto Sans TC",sans-serif`, own = 'img/' + (JY.SKILLPIC[p.teach] || 'together') + '.jpg';
  // 別的網域的照片要這樣要，不然畫上去之後圖存不出來。加 ?share 是避開畫面上已經存著的那一份
  const load = src => new Promise(r => { const i = new Image(), far = /^https?:/.test(src); if (far) i.crossOrigin = 'anonymous'; i.onload = () => r(i); i.onerror = () => r(null); i.src = far ? src + (src.includes('?') ? '&' : '?') + 'share' : src; });
  const img = p.pic && await load(p.pic) || await load(own);
  x.fillStyle = '#E6E9EE'; x.fillRect(0, 0, 1080, 1920); x.fillStyle = PAPER[p.paper]; x.fillRect(70, 170, 940, 1130);
  x.fillStyle = '#1E2A47'; x.textBaseline = 'top'; x.font = hand(96); let y = 232;
  for (const part of p.title.split('\n')) { let l = ''; for (const ch of part) { if (x.measureText(l + ch).width > 800) { x.fillText(l, 130, y); y += 120; l = ''; } l += ch; } x.fillText(l, 130, y); y += 120; }
  const top = y + 24, h = 1150 - top; if (img) { const k = Math.max(940 / img.width, h / img.height), sw = 940 / k, sh = h / k; x.drawImage(img, (img.width - sw) / 2, Math.min((img.height - sh) * .3, img.height - sh), sw, sh, 70, top, 940, h); }
  x.font = hand(78); x.fillText('想換：' + (p.learn === '什麼都可以' ? '什麼都可以' : '教我' + p.learn), 130, 1182);
  const n = p.parts.length, w = 940 / n; x.font = hand(54);
  p.parts.forEach((k, i) => { const gone = p.taken?.[k]; x.fillStyle = PAPER[p.paper]; x.fillRect(70 + i * w, 1300, w, gone ? 34 : 320); if (!gone) { x.fillStyle = '#1E2A47'; [...JY.PARTS[k][2]].forEach((ch, j) => x.fillText(ch, 70 + i * w + w / 2 - 27, 1326 + j * 62)); } });
  x.strokeStyle = '#1E2A4766'; x.lineWidth = 4; x.setLineDash([14, 10]); x.beginPath(); x.moveTo(70, 1300); x.lineTo(1010, 1300); for (let i = 1; i < n; i++) { x.moveTo(70 + i * w, 1300); x.lineTo(70 + i * w, 1620); } x.stroke();
  x.fillStyle = '#1E2A47'; x.textAlign = 'center'; x.font = hand(80); x.fillText('撕一張，跟我換', 540, 1682); x.font = '700 44px "Noto Sans TC",sans-serif'; x.fillText(JY.CITY + JY.area() + '，在技遇找' + db.s.me.name, 540, 1792);
  JY.blob = await new Promise(r => c.toBlob(r, 'image/png')); const o = document.getElementById('poster'); if (o) { o.src = c.toDataURL('image/png'); o.hidden = false; }
}
if (JY.ready) JY.ready.catch(e => say(JY.why(e))).finally(draw); else { draw(); arrive(db.run()); }
}
