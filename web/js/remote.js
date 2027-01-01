// 正式版的資料層：把 JY.db 的動作換成真的送到後端。畫面不用改。
// 做法：登入後把自己看得到的資料抓成一份快照（跟示範版同樣的形狀），每次動作完再抓一次。
{
const sb = supabase.createClient(JY_CONFIG.url, JY_CONFIG.key), db = JY.db, s = db.s, KEY = 'jiyu-live-v1';
JY.live = true;
let uid = null, map = {}, lastMe = null, lastNote = 0;
// 別人寫的字會直接放進畫面，先把有特殊作用的符號換成全形
const clean = t => String(t ?? '').replace(/[<>&"'`]/g, c => ({'<':'＜','>':'＞','&':'＆','"':'＂',"'":'＇','`':'｀'}[c]));
const ms = t => Date.parse(t), cut = d => (d || '').replace(/^高雄市/, '');
const ok = r => { if (r.error) throw r.error; return r.data; };
const rpc = async (f, a) => ok(await sb.rpc(f, a));
JY.why = e => { const m = e?.message || ''; if (/[\u4e00-\u9fff]/.test(m)) return m; if (/policy "active/.test(m)) return '你的帳號暫停使用中，有問題請聯絡技遇'; if (/fetch|network|load failed/i.test(m)) return '網路不穩，再試一次'; if (/expired|invalid.*(otp|token)|otp/i.test(m)) return '驗證碼不對或過期了'; if (/not authorized|error sending/i.test(m)) return '技遇還沒開放登入，先逛逛吧'; if (/rate|too many|seconds/i.test(m)) return '試太多次了，等一下再來'; if (e?.code === '23505') return '這個已經有了'; if (e?.code === '23514') return '這個內容不能送出'; return '沒有成功，再試一次'; };
const photo = path => path ? `${JY_CONFIG.url}/storage/v1/object/public/photos/${path.split('/').map(encodeURIComponent).join('/')}` : null;
const upload = async (bucket, data) => { const b = await (await fetch(data)).blob(), path = `${uid}/${crypto.randomUUID()}.jpg`; ok(await sb.storage.from(bucket).upload(path, b, {contentType:'image/jpeg'})); return path; };

// 還沒登入的選擇和寫到一半的紙條留在手機，其他資料不存
const old = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
Object.assign(s, {seen:!!old.seen, draft:old.draft || null, wishes:old.wishes || [], me:{name:'', area:'', joined:false, teach:[], learn:[], certs:{}, hours:0, ...old.me}, swaps:[], chats:{}, posts:[], notes:[], said:[], inbox:[], blocked:[], later:[]});
db.save = () => { try { localStorage.setItem(KEY, JSON.stringify({seen:s.seen, draft:s.draft, ...(uid ? {} : {wishes:s.wishes, me:{area:s.me.area, teach:s.me.teach, learn:s.me.learn}})})); } catch {} return true; };
JY.PEOPLE = [];
const GONE = {id:'', name:'離開的朋友', area:'', gone:true, wants:[], pics:[], notes:[], slotsAt:[], hours:0, n:0};
JY.person = id => map[id] || GONE;

async function load() {
  const {data:{session}} = await sb.auth.getSession(); uid = session?.user.id || null;
  const pub = sb.from('notices').select('id,user_id,title,teach,learn,photo_path,online,live,parts,created_at,notice_slots(id,starts_at,taken)').order('created_at', {ascending:false}).limit(200);
  const mine = uid ? [sb.from('swaps').select('*,lessons(*)').order('created_at', {ascending:false}).limit(60), sb.from('messages').select('id,swap_id,sender,body,created_at').order('id', {ascending:false}).limit(600), sb.from('notifications').select('*').order('id', {ascending:false}).limit(40), sb.from('wishes').select('skill,created_at').order('created_at', {ascending:false}), sb.from('blocks').select('blocked'), sb.from('user_skills').select('kind,skill').eq('user_id', uid), sb.rpc('my_certificates'), sb.from('profiles').select('name,district').eq('id', uid).maybeSingle(), sb.from('reviews').select('lesson_id,about,stars,body,skill,lesson_no,photo_path,created_at').eq('author', uid).order('created_at', {ascending:false}).limit(100)] : [];
  const [notices, swaps = [], msgs = [], notes = [], wishes = [], blocks = [], skills = [], certs = [], prof = null, said = []] = (await Promise.all([pub, ...mine])).map(ok);
  const joined = !!prof, ids = [...new Set([...notices.map(n => n.user_id), ...swaps.flatMap(w => [w.asker, w.owner]), ...notes.map(n => n.from_user), ...(uid ? [uid] : [])].filter(Boolean))];
  const chunk = (f, n = 100) => Promise.all(Array.from({length:Math.ceil(ids.length / n)}, (_, i) => f(ids.slice(i * n, i * n + n)).then(ok))).then(x => x.flat());
  const [people, stats, seals, reviews] = await Promise.all([chunk(x => sb.from('profiles').select('id,name,district').in('id', x)), chunk(x => sb.rpc('profile_stats', {p_users:x})), chunk(x => sb.from('certificates').select('user_id,skill,name,status').in('user_id', x).in('status', ['official', 'seen'])), chunk(x => sb.from('reviews').select('about,author,stars,body,skill,lesson_no,photo_path,created_at').in('about', x).order('created_at', {ascending:false}).limit(300))]);
  const names = Object.fromEntries(people.map(p => [p.id, clean(p.name)])), lost = [...new Set(reviews.map(r => r.author).filter(a => a && !names[a]))].slice(0, 100);
  if (lost.length) for (const p of ok(await sb.from('profiles').select('id,name').in('id', lost))) names[p.id] = clean(p.name);

  const now = Date.now(), all = {};
  for (const p of people) {
    const n = notices.find(x => x.user_id === p.id && x.live), st = stats.find(x => x.user_id === p.id) || {hours:0, reviews:0}, rs = reviews.filter(r => r.about === p.id), c = n && seals.find(x => x.user_id === p.id && x.skill === n.teach), bad = [st.late_cancels > 0 && `臨時取消 ${st.late_cancels} 次`, st.no_shows > 0 && `沒到 ${st.no_shows} 次`].filter(Boolean);
    const pics = [n && photo(n.photo_path) || JY.SKILLPIC[n?.teach] || 'together', ...rs.map(r => photo(r.photo_path)).filter(Boolean)].slice(0, 3);
    all[p.id] = {id:p.id, name:names[p.id], area:cut(p.district), teach:clean(n?.teach), line:'', wants:n ? [clean(n.learn)] : [], cert:c ? {kind:c.status, name:clean(c.name)} : null, hours:+st.hours, n:+st.reviews, avg:+st.stars || 0, onTime:bad.join('，') || (+st.hours ? '每次都準時到' : ''), reply:'', online:!!n?.online, title:clean(n?.title), pics, focus:'50% 30%',
      slotsAt:(n?.notice_slots || []).filter(x => !x.taken && ms(x.starts_at) > now).map(x => ({id:x.id, t:ms(x.starts_at)})).sort((a, b) => a.t - b.t),
      notes:rs.map(r => [clean(r.body), names[r.author] || '離開的朋友', `第 ${r.lesson_no} 堂`, photo(r.photo_path)])};
  }
  map = all; JY.PEOPLE = Object.values(all).filter(p => p.title && p.id !== uid);
  s.me.joined = joined; if (!uid) { s.swaps = []; s.chats = {}; s.posts = []; s.notes = []; s.said = []; s.inbox = []; s.blocked = []; return null; }

  if (joined) {
    s.me.name = clean(prof.name); s.me.area = cut(prof.district); s.me.teach = skills.filter(x => x.kind === 'teach').map(x => clean(x.skill)); s.me.learn = skills.filter(x => x.kind === 'learn').map(x => clean(x.skill));
    s.me.hours = all[uid]?.hours || 0; s.me.certs = Object.fromEntries(certs.filter(c => c.status !== 'rejected').map(c => [clean(c.skill), {kind:c.status === 'pending' ? 'wait' : c.status, name:clean(c.name)}]));
    s.wishes = wishes.map(w => clean(w.skill)); s.seen = true; lastMe = {name:s.me.name, area:s.me.area, teach:[...s.me.teach], learn:[...s.me.learn]};
    const pf = await rpc('my_prefs', {}); if (pf) Object.assign(s.prefs, pf);
  }
  s.blocked = blocks.map(b => b.blocked);
  for (const b of s.blocked) map[b] = map[b] || {...GONE, id:b, name:'你封鎖的人'};
  s.swaps = swaps.map(w => {
    const me = w.asker === uid, ls = [...w.lessons].sort((a, b) => ms(a.created_at) - ms(b.created_at)), A = ls.find(l => l.status === 'agreed'), P = ls.find(l => l.status === 'proposed'), done = ls.filter(l => l.status === 'done').sort((a, b) => ms(a.starts_at) - ms(b.starts_at)), cur = A || P || ls.at(-1), by = l => l.teacher === uid ? 'me' : 'them', owe = [...done].reverse().find(l => !said.some(r => r.lesson_id === l.id));
    const o = {id:w.id, person:me ? w.owner : w.asker, teach:clean(me ? w.asker_teaches : w.owner_teaches), learn:clean(me ? w.owner_teaches : w.asker_teaches), hours:w.hours, meLeft:me ? w.asker_left : w.owner_left, themLeft:me ? w.owner_left : w.asker_left, host:me ? 'them' : 'me', area:me ? all[w.owner]?.area : s.me.area, place:cur?.place || '線上', spot:cur?.spot ? clean(cur.spot) : null, lesson:A?.id, prop:P?.id, status:w.status, slot:A ? ms(A.starts_at) : null, log:done.map(l => ({by:by(l), slot:ms(l.starts_at)}))};
    if (A) o.by = by(A);
    if (A?.ask_by) o.askSpot = {by:A.ask_by === uid ? 'me' : 'them', place:A.ask_place, name:clean(A.ask_spot)};
    if (w.status === 'waiting') { o.slot = P && ms(P.starts_at); if (!me) o.status = 'incoming'; }
    else if (P && P.proposed_by === uid) { if (A) o.want = ms(P.starts_at); else { o.status = 'waiting'; o.re = true; o.slot = ms(P.starts_at); } }
    else if (P) o.askSlot = {id:P.id, slot:ms(P.starts_at)};
    if (owe && !A) { o.owe = owe.id; o.oweBy = by(owe); }
    return o;
  });
  s.chats = {}; for (const m of [...msgs].reverse()) db.chat(m.swap_id).push({by:m.sender === uid ? 'me' : 'them', text:m.body, at:ms(m.created_at)});
  s.posts = notices.filter(n => n.user_id === uid && n.live).map(n => {
    const taken = {}; for (const w of swaps) for (const l of w.lessons) if (['agreed', 'proposed'].includes(l.status) && n.notice_slots.some(x => x.id === l.slot_id)) { const d = new Date(ms(l.starts_at)), k = JY.PARTS.findIndex(x => x[0] === d.getDay() && x[1] === d.getHours()); if (k >= 0) taken[k] = w.asker === uid ? w.owner : w.asker; }
    return {id:n.id, title:clean(n.title), teach:clean(n.teach), learn:clean(n.learn), paper:'yellow', pic:photo(n.photo_path), path:n.photo_path, online:n.online, parts:[...n.parts].sort(), taken};
  });
  s.notes = reviews.filter(r => r.about === uid).map(r => ({person:r.author, text:clean(r.body), no:r.lesson_no, stars:r.stars, pic:photo(r.photo_path)}));
  s.said = said.map(r => ({person:r.about, text:r.body, stars:r.stars, pic:photo(r.photo_path), no:r.lesson_no, skill:r.skill}));
  s.redo = Object.fromEntries(certs.filter(c => c.status === 'rejected').map(c => [clean(c.skill), clean(c.reason)]));
  s.inbox = notes.map(say).filter(Boolean);
  const top = notes[0], fresh = top && lastNote && top.id > lastNote ? s.inbox.find(n => n.id === top.id) : null; lastNote = Math.max(lastNote, top?.id || 0, 1);
  return fresh;
}
// 通知：把代號換成人話
function say(n) {
  const p = JY.person(n.from_user), w = s.swaps.find(x => x.id === n.swap_id), d = clean(n.detail), chat = w ? 'chat-' + w.id : 'swaps', m = {
    tear:[`${p.name}撕了你的紙條`, `想用${d}跟你換`, 'swaps'], yes:[`${p.name}說好了`, w?.slot ? JY.when(w.slot) : '去看看', chat], no:[`${p.name}說這次不行`, '可以再約別的時間', 'swaps'], message:[`${p.name}傳訊息給你`, d, chat], propose:[`${p.name}想約時間`, w?.askSlot ? JY.when(w.askSlot.slot) : '去看看', 'swaps'],
    spot:[`${p.name}想約在這裡`, d, chat], spot_yes:[`${p.name}說好了`, '約在' + d, chat], spot_no:[`${p.name}想換個地方`, d + '不方便', chat], cancel:[`${p.name}取消了這堂`, d || '課還留著，可以再約', 'swaps'], no_show:[`${p.name}說你沒有到`, '一天內在聊天裡說明一下', chat], review:[`${p.name}留了一句話`, d, w?.owe ? 'review-' + w.id : 'me'],
    wish:[`有人教${d}了`, `${p.name}剛貼了公告`, 'notice-' + n.from_user], before:['明天要上課', w?.slot ? `${JY.when(w.slot)}，跟${p.name}` : `跟${p.name}`, chat], expired:['這張紙條過期了', '對方沒有在時間前回覆，再約一次吧', 'home'], left:[`${d}離開技遇了`, '你們沒上完的課已經取消', 'swaps'], cert_official:[`${d}蓋章了`, '已認證', 'me'], cert_seen:[`${d}蓋章了`, '已看過證書', 'me'], staff_cert:['有證書等你審核', '到「我」打開審核後台', 'me'], staff_report:['有新的檢舉', '到「我」打開審核後台', 'me'], paused:[`${d}的帳號暫停了`, '你們沒上完的課已經取消', 'swaps'], cert_rejected:[`${d}的證書要補一張`, s.redo?.[d] || '重新拍一張送出', 'me']}[n.kind];
  return m && {id:n.id, person:n.from_user, title:m[0], sub:m[1], go:m[2], at:ms(n.created_at), read:!!n.read_at};
}
let going = null, again = false;
const refresh = () => { if (going) { again = true; return going; } return going = (async () => { let r; do { again = false; r = await load() || r; } while (again); db.save(); return r; })().finally(() => going = null); };
const sync = async () => { try { const n = await refresh(); if (n) desk(); JY.arrive?.({note:n}); } catch {} };
// 動作完一定重新抓，抓不到也不算動作失敗
const then = async x => { const r = await x; await refresh().catch(() => {}); return r; };

const slotId = (pid, t) => { const x = (pid === uid ? [] : JY.person(pid).slotsAt).find(x => x.t === t); if (!x) throw Error('這張紙條剛剛被撕走了，換一張'); return x.id; };
Object.assign(db, {
  refresh, reset() {},
  slots(p) { return (p.slotsAt || []).map(x => x.t).filter(t => t > Date.now()); },
  swapSlots(w) { const a = JY.person(w.person).slotsAt; return (a?.length ? a : map[uid]?.slotsAt || []).map(x => x.t).filter(t => t > Date.now()); },
  score(p) { return p.n ? p.avg.toFixed(1) : '新'; }, taught(p) { return p.hours; }, myScore() { const m = map[uid]; return m?.n ? m.avg.toFixed(1) : ''; },
  turn(w) { return w.by || (w.meLeft === w.themLeft ? (w.host === 'me' ? 'me' : 'them') : w.meLeft > w.themLeft ? 'me' : 'them'); },
  async propose(d) { const id = await then(rpc('tear_slip', {p_slot:slotId(d.person, d.slot), p_teach:d.teach, p_hours:d.hours, p_place:d.place})); return db.swap(id) || {id}; },
  withdraw: w => then(w.re ? rpc('withdraw_lesson', {p_lesson:w.prop}) : rpc('withdraw_swap', {p_swap:w.id})),
  answer: (w, yes) => then(rpc('answer_swap', {p_swap:w.id, p_yes:yes})), answerSlot: (w, yes) => then(rpc('answer_lesson', {p_lesson:w.askSlot.id, p_yes:yes})),
  async move(w, t) { const x = [...JY.person(w.person).slotsAt, ...(map[uid]?.slotsAt || [])].find(x => x.t === t); if (!x) throw Error('這個時間剛剛被約走了，換一個'); await then(rpc('propose_lesson', {p_swap:w.id, p_slot:x.id, p_place:w.place})); },
  cancel: async (w, why) => { await then(rpc('cancel_lesson', {p_lesson:w.lesson, p_reason:why})); }, noShow: async w => { await then(rpc('report_no_show', {p_lesson:w.lesson})); },
  suggest: (w, place, name) => then(rpc('suggest_spot', {p_lesson:w.lesson, p_place:place, p_spot:name})), answerSpot: (w, yes) => then(rpc('answer_spot', {p_lesson:w.lesson, p_yes:yes})),
  async finish(w, text, stars, pic) { await then(rpc('finish_lesson', {p_lesson:w.lesson || w.owe, p_stars:stars, p_body:text, p_photo:pic ? await upload('photos', pic) : null})); },
  async send(w, t) { ok(await sb.from('messages').insert({swap_id:w.id, sender:uid, body:t})); db.chat(w.id).push({by:'me', text:t, at:Date.now()}); },
  async publish(p) { const path = p.pic?.startsWith('data:') ? await upload('photos', p.pic) : p.path || null; return {id:await then(rpc('save_notice', {p_id:p.id || null, p_title:p.title, p_teach:p.teach, p_learn:p.learn, p_photo:path, p_online:p.online !== false, p_parts:p.parts}))}; },
  unpublish: async id => then(sb.from('notices').update({live:false}).eq('id', id).then(ok)),
  async wish(t) { if (!t || s.wishes.includes(t)) return; s.wishes.unshift(t); if (s.me.joined) ok(await sb.from('wishes').insert({user_id:uid, skill:t})); else db.save(); },
  async unwish(t) { s.wishes = s.wishes.filter(x => x !== t); if (s.me.joined) ok(await sb.from('wishes').delete().eq('skill', t).eq('user_id', uid)); else db.save(); },
  block: async pid => { if (!s.me.joined) throw Error('先註冊才能封鎖'); await then(rpc('block_user', {p_user:pid})); }, unblock: pid => then(sb.from('blocks').delete().eq('blocked', pid).eq('blocker', uid).then(ok)),
  async report(pid, why, more, block) { if (!s.me.joined) throw Error('先註冊才能檢舉'); ok(await sb.from('reports').insert({reporter:uid, about:pid, why, more:more || null})); if (block) await db.block(pid); },
  async setPref(k) { Object.assign(s.prefs, await rpc('my_prefs', {p_set:{[k]:!s.prefs[k]}})); },
  async cert(skill, name, pic) { const path = await upload('certs', pic); await then(sb.from('certificates').insert({user_id:uid, skill, name, file_path:path}).then(ok)); },
  async setMe() {
    if (!s.me.joined) return db.save(); const m = s.me, o = lastMe || {teach:[], learn:[]}; m.name = clean(m.name); m.teach = m.teach.map(clean); m.learn = m.learn.map(clean);
    if (m.name !== o.name || m.area !== o.area) ok(await sb.from('profiles').update({name:m.name, district:'高雄市' + m.area}).eq('id', uid));
    for (const kind of ['teach', 'learn']) {
      const add = m[kind].filter(x => !o[kind].includes(x)), del = o[kind].filter(x => !m[kind].includes(x));
      if (add.length) ok(await sb.from('user_skills').upsert(add.map(skill => ({user_id:uid, kind, skill})), {ignoreDuplicates:true})); if (del.length) ok(await sb.from('user_skills').delete().eq('user_id', uid).eq('kind', kind).in('skill', del));
    }
    lastMe = {name:m.name, area:m.area, teach:[...m.teach], learn:[...m.learn]};
  },
  async register(name) {
    const teach = [...s.me.teach], learn = [...s.me.learn], wishes = [...s.wishes], area = JY.area();
    await rpc('save_profile', {p_name:name, p_district:'高雄市' + area, p_adult:true}); lastMe = {name, area, teach:[], learn:[]}; Object.assign(s.me, {name, area, joined:true});
    await db.setMe(); if (wishes.length) ok(await sb.from('wishes').upsert(wishes.map(skill => ({user_id:uid, skill})), {ignoreDuplicates:true})); await refresh(); listen();
  },
  async remove() {
    for (const b of ['photos', 'certs']) { const f = ok(await sb.storage.from(b).list(uid, {limit:1000})); if (f.length) ok(await sb.storage.from(b).remove(f.map(x => `${uid}/${x.name}`))); }
    await rpc('delete_me'); await out();
  },
  async readAll() { const top = s.inbox[0]; if (uid && top) await sb.from('notifications').update({read_at:new Date().toISOString()}).is('read_at', null).lte('id', top.id); }
});
async function out() { await JY.push?.stop().catch(() => {}); await sb.auth.signOut({scope:'local'}).catch(() => {}); uid = null; lastMe = null; lastNote = 0; s.seen = false; s.draft = null; s.wishes = []; s.me = {name:'', area:'', joined:false, teach:[], learn:[], certs:{}, hours:0}; db.save(); await refresh().catch(() => {}); }

// 登入：寄驗證碼到信箱。Apple、Google 等開發者帳號設好再加
const ui = JY.ui, esc = JY.esc;
JY.views.join = () => {
  const d = s.draft, p = d && JY.person(d.person), j = ui.join || (ui.join = {step:uid && !s.me.joined ? 2 : 0, ok:false, mail:''});
  const head = p && !p.gone ? `紙條要署名，<br>${p.name}才找得到你` : '登入技遇';
  if (j.step === 0) return `${JY.top(p ? 'write' : 'home')}<main><form class="pad" data-form="mail"><h1 class="big">${head}</h1><label class="f">你的信箱<input class="in" id="mail" type="email" inputmode="email" autocomplete="email" required placeholder="我們會寄一組驗證碼" value="${esc(j.mail)}"></label><label class="k"><input type="checkbox" id="adult" data-do="adult"${j.ok ? ' checked' : ''}>我滿 18 歲，也同意使用條款和隱私權政策</label>${j.warn ? '<p class="red" role="alert">要先勾選這一行才能登入。</p>' : ''}<button class="btn">寄驗證碼給我</button><p class="note">信箱只用來登入，別人看不到。</p><div class="links" style="justify-content:flex-start"><a class="link" href="#terms">使用條款</a><a class="link" href="#privacy">隱私權政策</a><button type="button" class="link" data-do="bypass">商店審查員登入</button></div></form></main>`;
  if (j.step === 3) return `<header class="top"><button class="icb" data-do="unlogin" aria-label="返回">${JY.icon('back')}</button><b></b><span></span></header><main><form class="pad" data-form="pass"><h1 class="big">商店審查員登入</h1><p>App Review sign-in. 一般使用者請返回，用信箱驗證碼登入。</p><label class="f">Email<input class="in" id="mail" type="email" autocomplete="username" required value="${esc(j.mail)}"></label><label class="f">Password<input class="in" id="pass" type="password" autocomplete="current-password" required></label><button class="btn">登入 Sign in</button></form></main>`;
  if (j.step === 1) return `<header class="top"><button class="icb" data-do="unlogin" aria-label="返回">${JY.icon('back')}</button><b></b><span></span></header><main><form class="pad" data-form="code"><h1 class="big">驗證碼寄出去了</h1><p>寄到 ${esc(j.mail)}，沒看到的話找一下垃圾信。</p><label class="f">信裡的數字<input class="in" id="code" inputmode="numeric" autocomplete="one-time-code" maxlength="8" required></label><button class="btn">登入</button></form></main>`;
  return `${JY.top('home')}<main><form class="pad" data-form="name"><h1 class="big">要怎麼叫你？</h1><label class="f">名字或暱稱<input class="in" id="myname" maxlength="8" autocomplete="nickname" placeholder="別人會看到這個名字"></label><p>信箱不會出現在公告上。</p><button class="btn">好了</button></form></main>`;
};
async function enter() {
  const j = ui.join, keep = {teach:[...s.me.teach], learn:[...s.me.learn], area:s.me.area}; await refresh(); if (s.me.joined) { listen(); return JY.joined(); }
  Object.assign(s.me, keep); j.step = 2; JY.app.draw(); document.getElementById('myname')?.focus();
}
JY.forms = {
  // 只給商店審查員用的帳號有密碼，其他人都用驗證碼
  async pass() { const {error} = await sb.auth.signInWithPassword({email:document.getElementById('mail').value.trim(), password:document.getElementById('pass').value}); if (error) throw /invalid login/i.test(error.message) ? Error('帳號或密碼不對') : error; await enter(); },
  async mail() { const j = ui.join; j.mail = document.getElementById('mail').value.trim(); if (!j.ok) { j.warn = true; return JY.app.draw(); } const {error} = await sb.auth.signInWithOtp({email:j.mail}); if (error) throw error; j.step = 1; JY.app.draw(); document.getElementById('code')?.focus(); },
  async code() { const j = ui.join, {error} = await sb.auth.verifyOtp({email:j.mail, token:document.getElementById('code').value.trim(), type:'email'}); if (error) throw error; await enter(); }
};
document.addEventListener('input', e => { if (e.target.id === 'mail' && ui.join) ui.join.mail = e.target.value; });
JY.act = {bypass: () => { ui.join.step = 3; JY.app.draw(); }, logout: async () => { await out(); JY.app.go('start', true); }};

// 有新通知就更新。連不上即時通道時，每 25 秒看一次
let ch = null;
function listen() { if (!uid) return; desk(); JY.push?.check().catch(() => {}); if (ch) sb.removeChannel(ch); ch = sb.channel('me-' + uid).on('postgres_changes', {event:'INSERT', schema:'public', table:'notifications', filter:'user_id=eq.' + uid}, sync).subscribe(); }
setInterval(() => { if (!document.hidden) sync(); }, 25000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
const desk = async () => { if (uid) try { const n = await rpc('staff_todo'); if (n !== JY.desk) { JY.desk = n; JY.app?.draw(); } } catch {} };
JY.rpc = rpc; JY.sync = sync;
JY.ready = refresh().then(listen);
}
