// 每個畫面一個函式，回傳 HTML。ui 是暫時的畫面狀態，不會存起來。
{
const {esc, ring, words, tape, pic, face, stamp, tag, few, pills, icon, top, slips, back, nav, when, db} = JY;
const ui = JY.ui = {te:'木吉他', le:'日文', pick:{}, q:'', f:'全部', post:null, rv:null, ch:null, rp:null, join:null, cert:null, meet:'咖啡店', del:false, gone:false, wishq:'', paper:0};
const s = () => db.s, V = JY.views = {};
const pairText = w => `你教${w.teach}，學${w.learn}`;

// ── 第一次打開 ──
JY.startCard = () => {
  const te = ui.te.trim(), le = ui.le.trim(), P = JY.PEOPLE, want = P.filter(p => JY.has(p.wants, te)), can = P.filter(p => JY.same(p.teach, le)), hit = can.find(p => want.includes(p)), names = l => l.map(p => p.name).join('、');
  if (!te || !le) return `<p class="say">${te ? '還差一個想學的' : '先寫一個你會的'}</p><p class="note">生活裡的小本事都算，會煮飯也可以。</p>`;
  const line = hit ? `${hit.name}會${esc(hit.teach)}，\n正好想學${esc(te)}！` : can.length ? `${names(can)}會教${esc(le)}` : want.length ? `${names(want)}想學你的${esc(te)}` : '你是第一個寫這個的人';
  const sub = hit ? '你們剛好對得上，可以直接換。' : !can.length ? `還沒有人教${esc(le)}，有人貼就通知你。` : '還沒有人兩樣都對上，也可以問問看。';
  return `<div style="display:flex;gap:12px;align-items:center">${hit ? face(hit) : ''}<p class="say" style="white-space:pre-line">${line}</p></div><p style="font-size:14px;margin-top:4px">${sub}</p>`;
};
V.start = () => {
  const ask = (k, title, list, ph) => `<section><h2 style="font-size:16px">${title}</h2>${words([...list, '自己寫…'], ui[k + 'Own'] ? '自己寫…' : ui[k], k)}${ui[k + 'Own'] ? `<input class="in" id="own-${k}" data-start="${k}" maxlength="8" autocomplete="off" aria-label="${title}" placeholder="${ph}" value="${esc(ui[k])}">` : ''}</section>`;
  return `<main class="bg-white"><div style="padding:calc(var(--top) + 22px) 20px 20px;display:flex;flex-direction:column;gap:14px">
  <h1 class="hand" style="font-size:52px;line-height:1.2;-webkit-text-stroke:.7px">會一樣，<br>換一樣。</h1><p style="font-size:16px">不用錢，用你會的，跟附近的人換想學的。</p><p style="font-size:16px">我在${JY.CITY} ${JY.areaSel()}</p>
  ${ask('te', '圈一個你會的', JY.TEACH, '例如：台語、Excel')}${ask('le', '再圈一個想學的', JY.LEARN, '例如：游泳、韓文')}</div></main>
  <div style="flex:none;background:var(--gray);padding:16px 16px var(--bottom)"><div id="startcard" class="bg-blue" style="padding:14px 16px">${JY.startCard()}</div>
  <button class="btn" id="startgo" style="margin-top:14px" data-do="enter"${ui.te.trim() && ui.le.trim() ? '' : ' disabled'}>去看公告</button><p class="note c" style="margin-top:10px">先逛，要撕紙條時再註冊</p>${JY.live ? '<a class="link soft" style="display:block;text-align:center" href="#join">我已經有帳號</a>' : '<p class="note c">試用版：裡面的人和回覆都是示範</p>'}</div>`;
};

// ── 逛 ──
const where = p => p.area + (p.online ? '，可線上' : '');
const stars = p => db.score(p) === '新' ? '新來的，還沒有評分' : `<b>${db.score(p)}</b> 分，教過 ${db.taught(p)} 小時`;
const tearBar = (key, p, on) => few(p).length ? slips(key, few(p), 'blue', on) : '<p class="note c" style="padding:14px 16px">目前沒有空的時間了</p>';
const notice = (p, first) => {
  const on = ui.pick[p.id], w = JY.wants(p), busy = db.between(p.id);
  return `<article class="post"><header><a class="who" href="#notice-${p.id}">${face(p)}<div><b>${p.name}</b><span>${stars(p)}</span><span>${where(p)}</span></div></a>${tag(p.cert)}</header><a class="shot" href="#notice-${p.id}" aria-label="看${p.name}的公告">${pic(p.pics[0], p.focus)}</a>
  ${busy ? '' : tearBar(p.id, p, on)}<div class="cap">${busy ? `<a class="btn soft" href="#swaps">你們已經有一張紙條</a>` : on ? `<button class="btn up" data-do="tear" data-k="${p.id}">撕下來，跟${p.name}換</button>` : first ? '<p class="note">撕一張，就是約那個時間</p>' : ''}<p><b>${p.title}</b></p><p>想學${JY.wantHtml(p)}${w.hit ? '<span class="red">你會！</span>' : ''}</p>${p.notes[0] ? `<p class="cm"><b>${p.notes[0][1]}</b>${p.notes[0][0]}</p>` : ''}</div></article>`;
};
V.home = () => {
  const ps = db.ranked(), un = db.unread();
  const soon = ps.map(p => ({p, t:db.slots(p).filter(Boolean)[0]})).filter(x => x.t).sort((a, b) => a.t - b.t);
  return `<header class="top home"><h1>技遇</h1><a class="icb" href="#inbox" aria-label="訊息${un ? '，' + un + ' 則新的' : ''}">${icon('bell')}${un ? `<em>${un}</em>` : ''}</a></header>
  <main>${soon.length ? `<section class="row soon" aria-label="最快有空的人">${soon.map(x => `<a href="#notice-${x.p.id}"><span class="ava${db.fits(x.p) ? ' hit' : ''}">${JY.av(x.p)}</span><b>${x.p.teach}</b><small>${when(x.t)}</small></a>`).join('')}</section>` : ''}${ps.map((p, i) => notice(p, !i)).join('') || (s().blocked.length ? '<p class="pad">附近的人都被你封鎖了，可以到設定裡解除。</p>' : '<div class="pad empty"><b>附近還沒有人貼公告</b><p>貼上你會的，當第一個。</p><a class="btn" href="#post">貼一張</a></div>')}</main>${nav('home')}`;
};

// ── 找 ──
const mini = p => `<a class="cell" href="#notice-${p.id}"><span class="sq">${pic(p.pics[0], p.focus)}</span><strong>${p.title}</strong><span>${p.name}，<b>${db.score(p)}</b> 分</span><span>${where(p)}</span><span>想學${JY.wants(p).word}${JY.wants(p).hit ? '，<b class="red">你會！</b>' : ''}</span>${tag(p.cert)}</a>`;
JY.results = () => {
  const q = ui.q.trim().toLowerCase(), rank = p => !p.cert ? 2 : p.cert.kind === 'official' ? 0 : 1;
  const r = db.ranked().filter(p => (p.teach + JY.ALIAS[p.teach] + p.line + p.name + p.area).toLowerCase().includes(q) && (ui.f === '全部' || (ui.f === '跟我對得上' ? db.fits(p) : ui.f === '有證書' ? p.cert : p.online))).sort((a, b) => rank(a) - rank(b));
  if (!r.length) return `<div style="padding:22px 16px"><p class="say" style="font-size:28px">${q ? '還沒有人貼這張。' : '這裡還沒有公告。'}</p><p style="margin:6px 0 14px">${q ? '先留個名，有人貼就通知你。' : '換個條件看看。'}</p>${q ? '<button class="btn" data-do="towish">有人貼就告訴我</button>' : ''}<a class="link" style="width:100%" href="#post">去寫我的公告</a></div>`;
  return `<div class="grid">${r.map(mini).join('')}</div>`;
};
V.search = () => `<header class="find"><label>${icon('search')}<input id="q" type="search" enterkeyhint="search" autocomplete="off" aria-label="想學的技能" placeholder="找技能、名字或地區" value="${esc(ui.q)}"></label>${pills(['全部', '跟我對得上', '有證書', '線上'], ui.f, 'f')}</header><main id="results">${JY.results()}</main>${nav('search')}`;
V.wish = () => `${top('search', '等有人教')}<main><div class="pad"><p>還沒有人教的，先幫你留著。有人貼就通知你。</p><form data-form="wish" style="display:flex;gap:10px"><input class="in" id="wq" maxlength="8" autocomplete="off" aria-label="想學的技能" placeholder="寫想學的" value="${esc(ui.wishq)}"><button class="btn" style="width:84px">等</button></form><section>${s().wishes.map(t => `<div class="set"><span>${esc(t)}</span><button class="link" data-do="unwish" data-v="${esc(t)}">不等了</button></div>`).join('') || '<p class="note">現在沒有在等的技能。</p>'}</section><a class="btn soft" href="#post">把想學的寫上我的公告</a></div></main>`;

// ── 公告 ──
const num = (a, b) => `<div><b>${a}</b><span>${b}</span></div>`;
const said = (list, more) => list.map(n => `<div class="said"><p><b>${esc(n[1])}</b>${esc(n[0])}</p><span>${esc(n[2])}</span>${n[3] ? `<img src="${n[3]}" alt="上課的照片">` : ''}</div>`).join('') + (more || '');
V.notice = id => {
  const p = JY.person(id); if (!p || p.gone || s().blocked.includes(id)) return null;
  const on = ui.pick[id], w = JY.wants(p), busy = db.between(id), mine = s().said.filter(n => n.person === id);
  const all = [...mine.map(n => [n.text, (s().me.name || '你') + '（你）', `用${n.skill}換，第 ${n.no} 堂`, n.pic]), ...p.notes], show = ui.more === id ? all : all.slice(0, 2);
  return `${top(ui.from || 'home', p.name)}<main><div class="prof"><span class="ava">${JY.av(p)}</span><div class="nums">${num(db.score(p), '評分')}${num(db.taught(p) + ' 小時', '教過')}${num(all.length, '留言')}</div></div>
  <div class="bio"><h1>${p.title}</h1><p>${p.line}</p><p>想學${JY.wantHtml(p)}${w.hit ? '<span class="red">你會！</span>' : ''}</p><p>${where(p)}</p><p class="note">${[p.onTime, p.reply && p.reply + '回'].filter(Boolean).join('，')}</p><div class="certline">${tag(p.cert)}<span>${!p.cert ? '沒有證書，一樣可以教' : p.cert.kind === 'official' ? '向發證單位查過，相符' : '技遇的人看過，沒有官方可查'}</span></div></div>
  <div class="tri">${p.pics.map((x, i) => pic(x, i ? '' : p.focus)).join('')}</div>
  <section class="bio" style="gap:14px"><h2>上過課的人說</h2>${all.length ? '' : '<p class="note">還沒有人留言，你可以當第一個。</p>'}${said(show, all.length > show.length ? `<button class="link soft" data-do="more" data-v="${id}">看全部 ${all.length} 則</button>` : '')}<a class="link soft" href="#report-${id}">檢舉或封鎖</a></section></main>
  <div class="foot">${busy ? '' : tearBar(id, p, on)}<div class="cta">${busy ? `<a class="btn soft" href="#swaps">你們已經有一張紙條</a>` : on ? `<button class="btn" data-do="tear" data-k="${id}">撕下來，跟${p.name}換</button>` : '<p class="note">撕一張，就是約那個時間</p>'}</div></div>`;
};

// ── 寫紙條 ──
const sel = (k, list, on, label) => `<select class="pick" data-pick="${k}" aria-label="${label}">${list.map(x => { const [v, t] = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(v)}"${String(v) === String(on) ? ' selected' : ''}>${esc(t)}</option>`; }).join('')}</select>`;
const H = {1:'一小時', 2:'兩小時', 4:'四小時'};
V.write = () => {
  const d = s().draft; if (!d) return null; const p = JY.person(d.person), slots = db.slots(p).filter(Boolean);
  const skills = [...new Set([...s().me.teach, ...p.wants])], places = [...(p.online ? ['線上'] : []), '咖啡店', '圖書館', '公園'];
  return `${top('notice-' + p.id, '寫給' + p.name)}<main><div class="pad" style="gap:16px"><p class="note c">紅字點一下就能改</p><div class="letter">${p.name}：<br>我教你 ${sel('teach', skills, d.teach, '我教的技能')}，<br>你教我${p.teach}，<br>各教 ${sel('hours', Object.entries(H), d.hours, '時數')}。<br>${sel('slot', slots.map(t => [t, when(t)]), d.slot, '時間')}，<br>${sel('place', places.map(x => [x, x === '線上' ? x : p.area + x]), d.place, '地點')}見！<div class="r">${esc(s().me.name || '你的名字')}</div></div>
  <p class="quotebox c">第一堂${p.name}先教你${p.teach}，<br>下一堂換你教${esc(d.teach)}。</p>${JY.has(p.wants, d.teach) ? '' : `<p class="c red" style="font-size:15px">${p.name}寫的是想學${p.wants.join('、')}，還是可以問問看。</p>`}<button class="btn" style="min-height:54px" data-do="give">交給${p.name}</button><p class="note c">${p.name}答應才算約好，之前都可以收回</p></div></main>`;
};
V.sent = id => {
  const w = db.swap(id); if (!w) return null; const p = JY.person(w.person), ok = w.status === 'agreed';
  return `${back('swaps', '看手上的紙條')}<main><div class="pad" style="padding-top:6px"><h1 class="big">${ok ? p.name + '說好了！' : '紙條交出去了'}</h1><div style="position:relative"><div class="letter">${p.name}：<br>我教你${esc(w.teach)}，<br>你教我${w.learn}，<br>各教${H[w.hours]}。<br>${when(w.slot || Date.now())}，<br>${esc(JY.spot(w))}見！<div class="r">${esc(s().me.name)}</div></div><span class="seal" style="position:absolute;right:16px;top:26px">${ok ? '說好了' : '等' + p.name + '回'}</span></div><a class="btn" href="#chat-${id}">去跟${p.name}聊聊</a>${JY.push?.ask() || ''}${w.status === 'waiting' ? `<button class="link" data-do="recall" data-v="${id}">收回來改</button>` : w.place !== '線上' ? `<a class="link" href="#meet-${id}">見面之前看一下</a>` : ''}</div></main>`;
};
V.join = () => {
  const d = s().draft, p = d && JY.person(d.person), j = ui.join || (ui.join = {step:0, ok:false, warn:false});
  if (j.step === 0) return `${back(p ? 'write' : 'home')}<main><div class="pad"><h1 class="big">${p ? `紙條要署名，<br>${p.name}才找得到你` : '公告要署名，<br>別人才找得到你'}</h1>${p ? `<div class="quotebox"><p><b>${when(d.slot)}，${esc(d.teach)}換${p.teach}</b></p><p class="note">登入後就幫你交給${p.name}</p></div>` : ''}
  <div style="display:flex;flex-direction:column;gap:10px"><button class="btn" style="background:#000" data-do="login">使用 Apple 登入</button><button class="btn soft" data-do="login">使用 Google 登入</button><button class="btn soft" data-do="login">使用手機號碼登入</button></div><label class="k"><input type="checkbox" id="adult" data-do="adult"${j.ok ? ' checked' : ''}>我滿 18 歲，也同意使用條款</label>${j.warn ? '<p class="red" role="alert">要先勾選這一行才能登入。</p>' : ''}<p class="note">試用版不會真的登入，也不會跟你要帳號或電話。</p><a class="link" href="#privacy" style="align-self:flex-start">隱私說明</a></div></main>`;
  return `<header class="top"><button class="icb" data-do="unlogin" aria-label="返回">${icon('back')}</button><b></b><span></span></header><main><form class="pad" data-form="name"><h1 class="big">要怎麼叫你？</h1><label class="f">名字或暱稱<input class="in" id="myname" maxlength="8" autocomplete="nickname" placeholder="${p ? p.name + '會看到這個名字' : '別人會看到這個名字'}" value="${esc(s().me.name)}"></label><p>電話和信箱不會出現在公告上。</p><button class="btn">${p ? '好了，交出紙條' : '好了'}</button></form></main>`;
};

// ── 聊天 ──
const askTime = w => w.askSlot ? `<div class="pin asking"><div><b>${JY.person(w.person).name}想約${when(w.askSlot.slot)}</b><span>${w.slot ? '原本是' + when(w.slot) : '下一堂'}</span></div><div class="two"><button class="btn soft" data-do="slotno" data-v="${w.id}">不行</button><button class="btn" data-do="slotyes" data-v="${w.id}">好</button></div></div>` : '';
V.spot = id => {
  const w = db.swap(id); if (!w || w.status !== 'agreed' || w.place === '線上') return null; const p = JY.person(w.person), d = ui.sp && ui.sp.id === id ? ui.sp : (ui.sp = {id, place:JY.PLACETIP[w.place] ? w.place : '咖啡店', name:''}), why = JY.checkSpot(d.name);
  return `${top('chat-' + id, '約在哪一家')}<main><form class="pad" data-form="spot" data-v="${id}">${pills(Object.keys(JY.PLACETIP), d.place, 'spk')}<p class="note">${JY.PLACETIP[d.place]}</p><label class="f">店名或地點<input class="in" id="spname" maxlength="30" autocomplete="off" placeholder="例如：捷運站 2 號出口的咖啡店" value="${esc(d.name)}"></label><p id="spwhy" role="alert" class="red"${why ? '' : ' hidden'}>${why}</p><a class="btn soft" target="_blank" rel="noopener" href="${JY.map(w, d.place)}">在地圖上找${w.area || p.area}的${d.place}</a><button class="btn" id="spgo"${d.name.trim() && !why ? '' : ' disabled'}>問${p.name}好不好</button><p class="note c">${p.name}說好才算約定，只有你們兩個看得到</p></form></main>`;
};
JY.msgs = w => {
  const p = JY.person(w.person), c = db.chat(w.id);
  const off = w.status === 'agreed' && w.place !== '線上', a = w.askSpot, sp = !off ? '' : a?.by === 'them' ? `<div class="pin asking"><div><b>${p.name}想約在${esc(a.name)}</b><a class="link" target="_blank" rel="noopener" href="${JY.map(w, a.name)}">在地圖上看</a></div><div class="two"><a class="btn soft" href="#spot-${w.id}">換一家</a><button class="btn" data-do="spotyes" data-v="${w.id}">好</button></div></div>`
    : a ? `<div class="pin"><div><b>${esc(a.name)}</b><span>等${p.name}說好</span></div><a class="link" href="#spot-${w.id}">改</a></div>` : w.spot ? `<div class="pin"><div><b>在${esc(w.spot)}見</b><span>兩個人都說好了</span></div><a class="link" href="#spot-${w.id}">換一家</a></div>` : `<div class="pin"><div><b>還沒決定是哪一家</b><span>${w.area || p.area}，${w.place}</span></div><a class="link" href="#spot-${w.id}">選一家</a></div>`;
  const head = askTime(w) + (w.slot ? `<div class="pin"><div><b>${when(w.slot)}，${w.place === '線上' ? '線上' : (w.area || p.area) + w.place}</b><span>${w.status === 'agreed' ? `這堂${db.turn(w) === 'me' ? '你教' + esc(w.teach) : p.name + '教' + w.learn}` : w.status === 'incoming' ? '等你回' : '等' + p.name + '回'}</span></div>${w.status === 'agreed' ? `<a class="link" href="#change-${w.id}">改時間</a>` : ''}</div>${sp}${off ? `<a class="link soft" href="#meet-${w.id}">第一次見面？先看一下</a>` : ''}` : w.status === 'open' && !w.askSlot ? `<div class="pin"><div><b>下一堂還沒約</b></div><a class="link" href="#change-${w.id}">約下一堂</a></div>` : '');
  return head + c.map(m => `<div class="m ${m.by}">${esc(m.text)}</div>`).join('') + (c.length ? '' : `<p class="sys">${w.status === 'waiting' ? p.name + '回覆之前，也可以先說聲嗨' : ''}</p>`);
};
V.chat = id => {
  const w = db.swap(id); if (!w) return null; const p = JY.person(w.person);
  return `${top('swaps', `${face(p, 's')}${p.name}`)}<main id="msgs" class="msgs" aria-live="polite">${JY.msgs(w)}</main>${db.active(w) ? `<div class="write"><div class="row">${[w.place === '線上' ? '上課連結是：' : '約在哪裡碰面？', '要先準備什麼嗎？'].map(t => `<button type="button" data-do="canned" data-v="${t}">${t}</button>`).join('')}</div><form data-form="chat" data-v="${id}"><input class="in" id="msg" autocomplete="off" enterkeyhint="send" aria-label="寫給${p.name}" placeholder="寫給${p.name}"><button class="btn">傳</button></form></div>` : ''}`;
};

// ── 手上的紙條 ──
const left = (title, n, total, word, paper) => `<div><h3>${title}</h3><div class="left" style="--paper:var(--${paper})" aria-hidden="true">${Array.from({length:total}, (_, i) => i < total - n ? '<i class="torn"></i>' : `<i class="bg-${paper}"><span class="v">${esc(word.slice(0, 3))}</span></i>`).join('')}</div><p style="font-size:14px;margin-top:6px">${n ? `還有 ${n} 張` : '都上完了'}</p></div>`;
const both = w => { const p = JY.person(w.person); return `<div class="pair">${left(p.name + '教我' + w.learn, w.themLeft, w.hours, w.learn, 'blue')}${left('我教' + p.name + w.teach, w.meLeft, w.hours, w.teach, 'yellow')}</div>`; };
const swapBox = w => {
  const p = JY.person(w.person), at = esc(JY.spot(w));
  if (w.status === 'incoming') return `<section class="box you"><a class="who" href="#notice-${p.id}">${face(p)}<div><b>${p.name}撕了你的紙條</b><span>${stars(p)}</span></div></a><p>第一堂你先教${esc(w.teach)}，下一堂換${p.name}教你${w.learn}。<br><b>${when(w.slot)}，${at}</b></p><div class="two"><button class="btn soft" data-do="no" data-v="${w.id}">下次吧</button><button class="btn" data-do="yes" data-v="${w.id}">說好</button></div></section>`;
  const t = w.slot ? when(w.slot) + '，' + at : '下一堂還沒約', sub = w.status === 'waiting' ? `等${p.name}回你` : w.want ? `等${p.name}答應改到${when(w.want)}` : w.slot ? `跟${p.name}，這堂${db.turn(w) === 'me' ? '你教' + esc(w.teach) : p.name + '教' + w.learn}` : `跟${p.name}，還剩 ${w.meLeft + w.themLeft} 堂`;
  const act = w.status === 'waiting' ? [`<button class="btn soft" data-do="withdraw" data-v="${w.id}">收回</button><a class="btn" href="#chat-${w.id}">先聊聊</a>`, ''] : w.status === 'open' ? [`<a class="btn soft" href="#chat-${w.id}">聊天</a><a class="btn" href="#change-${w.id}">約下一堂</a>`, ''] : [`<a class="btn soft" href="#chat-${w.id}">${w.askSpot?.by === 'them' ? '看見面地點' : '聊天'}</a>${JY.live && w.slot > Date.now() ? '' : `<a class="btn" href="#review-${w.id}">上完了，留句話</a>`}`, `<a class="link soft" href="#change-${w.id}">改時間、取消或沒來</a>`];
  return `<section class="box">${askTime(w)}<div class="who">${face(p)}<div><b>${t}</b><span>${sub}</span></div></div><div class="two">${act[0]}</div>${w.owe ? `<a class="link" href="#review-${w.id}">上一堂還沒留話給${p.name}</a>` : ''}${act[1]}</section>`;
};
V.swaps = () => {
  const on = s().swaps.filter(db.active).sort((a, b) => (b.status === 'incoming') - (a.status === 'incoming')), done = s().swaps.filter(w => w.status === 'done');
  return `<header class="top home"><h1 class="t">手上的紙條</h1></header><main>${on.map(swapBox).join('') || `<div class="pad empty"><b>手上還沒有紙條</b><p>看到想學的，撕一張就約好時間。</p><a class="btn" href="#home">去逛逛</a></div>`}${!JY.live && on.some(w => w.status === 'agreed') ? '<p class="note c" style="padding:14px 16px">試用版不用等到上課那天，現在就能按「上完了」</p>' : ''}${done.length ? `<section class="bio"><h2>換完的</h2>${done.map(w => `<a class="item" href="#notice-${w.person}">${face(JY.person(w.person))}<span><strong>${esc(w.teach)}換${w.learn}</strong><small>跟${JY.person(w.person).name}，各教了 ${w.hours} 小時</small></span></a>`).join('')}</section>` : ''}</main>${nav('swaps')}`;
};

// ── 上完課 ──
V.review = id => {
  const w = db.swap(id); if (!w) return null; const p = JY.person(w.person), r = ui.rv && ui.rv.id === id ? ui.rv : (ui.rv = {id, t:'', stars:'', pic:null, sent:false});
  if (r.sent) { const on = ui.pick['next-' + id], over = w.status === 'done'; return `${top('swaps')}<main><div class="pad"><h1 class="big">${over ? '全部換完了！' : '又撕掉一張！'}</h1>${both(w)}${over ? `<p>你會一點${w.learn}了，${p.name}也會一點${esc(w.teach)}了。</p><a class="btn" href="#home">回去逛</a>` : `<p>先約下一堂吧？${p.name}還有空：</p><div style="margin:0 -16px">${tearBar('next-' + id, {swap:w}, on)}<div class="cta">${on ? `<button class="btn" data-do="next" data-v="${id}">約這個時間</button>` : '<a class="link soft" href="#swaps">晚點再約</a>'}</div></div>`}</div></main>`; }
  if (w.status !== 'agreed' && !w.owe) return null;
  const ph = (w.owe ? w.oweBy : db.turn(w)) === 'me' ? ['學得很快', '很好教', '笑著上完'] : ['敢開口了！', '很有耐心', '笑著學完'];
  if (w.learn !== '日文' && ph[0] === '敢開口了！') ph[0] = '真的學會了！';
  return `${top('swaps', '留一句給' + p.name)}<main><div class="pad"><div class="starrow" role="group" aria-label="幾分">${['1', '2', '3', '4', '5'].map(n => `<button type="button" data-do="rvs" data-v="${n}" aria-pressed="${n === r.stars}" aria-label="${n} 分" class="${+n <= +r.stars ? 'on' : ''}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.700 5.800 6.300.8-4.600 4.400 1.200 6.300L12 17.200l-5.600 3.100 1.200-6.300L3 9.600l6.300-.8z"/></svg></button>`).join('')}</div><input class="in" id="rvt" maxlength="24" autocomplete="off" aria-label="你想說" placeholder="寫一句，或點下面的" value="${esc(r.t)}">${pills(ph, r.t, 'rvp')}${r.pic ? `<div style="position:relative"><img src="${r.pic}" alt="你放的照片" style="height:220px"><button class="btn soft" style="margin-top:10px" data-do="rvnopic">拿掉照片</button></div>` : '<label class="btn soft"><input class="file" type="file" accept="image/*" data-file="rv"><span>加一張今天的照片</span></label>'}<button class="btn" id="rvgo" data-do="rvgo" data-v="${id}"${r.stars && r.t.trim() ? '' : ' disabled'}>${!r.stars ? '先點幾顆星' : r.t.trim() ? '貼上去' : '寫一句就能貼'}</button><p class="note c">會出現在${p.name}的公告上</p></div></main>`;
};

// ── 改時間、取消、沒來 ──
V.change = id => {
  const w = db.swap(id); if (!w) return null; const p = JY.person(w.person), c = ui.ch && ui.ch.id === id ? ui.ch : (ui.ch = {id, m:'改時間', why:'臨時有事', was:w.slot, done:null}), on = ui.pick['move-' + id], open = w.status === 'open' && !c.done;
  if (c.done) return `${back('swaps')}<main><div class="pad"><h1 class="big">${c.done[0]}</h1><p class="say">${c.done[1]}</p><a class="btn" href="#swaps">回手上的紙條</a>${c.old ? `<button class="link" data-do="undo">復原</button>` : ''}</div></main>`;
  if (!open && w.status !== 'agreed') return null;
  const late = w.slot && w.slot - Date.now() < 864e5;
  const pickTime = `<p>${p.name}還有空的時間，撕一張${open ? '約下去' : '換過去'}：</p><div style="margin:0 -16px">${tearBar('move-' + id, {swap:w}, on)}<div class="cta">${on ? `<button class="btn" data-do="move" data-v="${id}">${open ? '約這個時間' : `問${p.name}可不可以改`}</button>` : open ? '' : `<p class="note">${p.name}答應之前，原本的時間都還算數。</p>`}</div></div>`;
  return `${top('swaps', open ? '約下一堂' : when(w.slot))}<main><div class="pad" style="gap:16px">${open ? '' : pills(['改時間', '取消', '對方沒來'], c.m, 'chm')}${open || c.m === '改時間' ? pickTime : c.m === '取消' ? `<p>這堂不上了，課還留著，之後可以再約。跟${p.name}說一聲原因：</p>${pills(['臨時有事', '身體不舒服', '還沒準備好'], c.why, 'chw')}<p class="note">${late ? '離上課不到一天，這次會記一次臨時取消。' : '離上課不到一天才取消，會記一次臨時取消。'}</p><button class="btn" data-do="cancel" data-v="${id}">取消這堂</button>` : `<p>等了很久嗎？真抱歉。我們會先問${p.name}發生什麼事。一天內沒有回，就記一次沒到。</p><p>這堂不算你欠的課，紙條會還給你。</p><button class="btn" data-do="noshow" data-v="${id}">${p.name}沒有來</button><a class="link soft" href="#chat-${id}">再等等，先傳訊息</a>`}</div></main>`;
};
V.meet = id => {
  const w = db.swap(id); if (!w || !w.slot || w.place === '線上') return null; const p = JY.person(w.person), pl = w.spot || w.place;
  return `${top('swaps', '第一次見' + p.name)}<main><div class="pad"><section class="sec"><h2>約在人多的地方</h2><p>${w.spot ? '你們約在' + esc(w.spot) + '。' : '還沒決定是哪一家。'}${JY.PLACETIP[w.place] || ''}</p>${w.status === 'agreed' ? `<a class="btn soft" href="#spot-${id}">${w.spot ? '換一家' : '選一家'}</a>` : ''}</section><section class="sec"><h2>讓朋友知道你去哪</h2><p class="quotebox" id="tellme">我${JY.full(w.slot)}在${JY.CITY}${w.area || p.area}的${esc(pl)}，跟技遇的${p.name}換課，大概一小時後結束。</p><button class="btn" data-do="copy">複製，傳給朋友</button></section><p class="note">不用給錢、帳號或住址。覺得不對勁就先離開，不算放鳥。</p><div style="display:flex;justify-content:space-between"><a class="link" href="#report-${p.id}">檢舉或封鎖</a><a class="link red" href="tel:110">危險時打 110</a></div></div></main>`;
};

// ── 貼公告 ──
V.post = id => {
  const old = id && s().posts.find(p => p.id === id);
  if (!ui.post || ui.post.key !== (id || '')) { const t = old ? old.teach : s().me.teach[0] || ui.te; ui.post = old ? {...old, key:id, parts:[...old.parts]} : {key:'', title:'', teach:t, learn:s().me.learn[0] || ui.le, paper:'yellow', pic:null, parts:[3, 4, 6]}; }
  const d = ui.post; if (d.sent) return `<header class="top"></header><main><div class="pad"><h1 class="big">貼好了！</h1><p class="say">${d.near ? `附近有 ${d.near} 個人想學${esc(d.teach)}，會看到你的公告。` : `附近還沒有人寫想學${esc(d.teach)}，先貼著，有人撕就通知你。`}</p><a class="btn" href="#share-${d.id}">做成圖，分享給朋友</a>${JY.push?.ask() || ''}<a class="link" href="#me">看看我的公告</a></div></main>`;
  const why = JY.check(d.title), cert = s().me.certs[d.teach], ready = d.title.trim() && d.parts.length && d.teach.trim() && d.learn.trim() && !why;
  const word = (k, list, label) => d[k + 'Own'] ? `<input class="pick" id="own-${k}" data-own="${k}" maxlength="8" aria-label="${label}" placeholder="寫技能" value="${esc(d[k])}">` : sel('p' + k, [...new Set([d[k], ...list]), ['__own', '自己寫…']], d[k], label);
  return `${top(id ? 'me' : 'home', id ? '改公告' : '貼公告')}<main><label class="shot wide"><input class="file" type="file" accept="image/*" data-file="post">${pic(d.pic || JY.SKILLPIC[d.teach] || 'together', '50% 32%')}<span>換照片</span></label>
  <div class="slips" style="--paper:var(--blue)">${JY.PARTS.map((x, i) => { const on = d.parts.includes(i); return `<button type="button" class="slip pickable${on ? ' in' : ''}" aria-pressed="false" aria-label="${x[2]}${on ? '有空' : '沒空'}" data-do="part" data-v="${i}"><span>${x[2]}</span></button>`; }).join('')}</div><p class="note c" style="margin-top:10px">點有空的時段，現在有 ${d.parts.length} 張紙條</p>
  <div class="pad" style="gap:0"><textarea class="title" id="ptitle" rows="2" maxlength="18" aria-label="公告標題" placeholder="寫一句標題，例如：一小時彈第一首歌">${esc(d.title)}</textarea><p id="pwhy" role="alert" class="red"${why ? '' : ' hidden'}>${why}</p><div class="set"><span>我會</span>${word('teach', [...s().me.teach, ...JY.TEACH, ...JY.LEARN], '我會的')}</div><div class="set"><span>想學</span>${word('learn', [...JY.LEARN, ...JY.TEACH, '什麼都可以'], '想學的')}</div><div class="set"><span>線上教</span><select class="pick" data-pick="ponline" aria-label="線上教"><option value="1"${d.online === false ? '' : ' selected'}>可以</option><option value=""${d.online === false ? ' selected' : ''}>只面對面</option></select></div><div class="set"><span>證書</span>${cert ? tag(cert) : `<a class="link" href="#cert" data-do="certfor" data-v="${esc(d.teach)}">上傳，沒有也可以</a>`}</div></div></main><div style="flex:none;padding:8px 16px var(--bottom)"><button class="btn" id="pgo" data-do="publish"${ready ? '' : ' disabled'}>${ready ? '貼出去' : why ? '改好標題就能貼' : !d.title.trim() ? '寫上標題就能貼' : '剪至少一張紙條就能貼'}</button></div>`;
};
V.share = id => { const p = s().posts.find(x => x.id === id); if (!p) return null; return `<header class="bar dark"><a class="link" href="#me">返回</a><button class="link" data-do="spaper">換張紙</button></header><main class="dark"><div class="pad" style="align-items:center;padding-top:6px"><div style="width:min(274px,72vw);aspect-ratio:9/16;background:var(--wall)"><img id="poster" alt="你的公告圖：${esc(p.title)}" hidden></div><div class="two" style="width:100%"><button class="btn pale" data-do="sendimg">分享</button><button class="btn pale" data-do="saveimg">存圖片</button></div><p role="status" id="smsg" class="c">圖上沒有你的電話和地址。</p></div></main>`; };

// ── 我 ──
V.me = () => {
  const m = s().me, posts = s().posts, n = s().notes;
  return `<header class="top home"><h1 class="t">${m.name ? esc(m.name) : '我'}</h1><a class="icb" href="#prefs" aria-label="設定">${icon('gear')}</a></header><main><div class="prof"><span class="ava letter1">${m.name ? esc([...m.name][0]) : icon('me')}</span><div class="nums">${num(db.myScore() || '新來的', '評分')}${num(m.hours + ' 小時', '教過')}${num(n.length, '留言')}</div></div>
  <div class="bio"><p>${JY.CITY}${JY.area()}</p><p>想學 <b>${m.learn.map(esc).join('、') || '還沒寫'}</b></p><a class="btn soft" style="margin:8px 0 4px" href="#edit">改我的資料</a>${JY.desk != null ? `<a class="btn soft" style="margin:4px 0" href="desk.html">審核後台${JY.desk ? `（${JY.desk}）` : ''}</a>` : ''}${m.teach.map(t => `<div class="set"><span>會教 <b>${esc(t)}</b></span>${m.certs[t] ? tag(m.certs[t]) : `<a class="link" href="#cert" data-do="certfor" data-v="${esc(t)}">上傳證書</a>`}</div>`).join('')}${!JY.live && Object.values(m.certs).some(c => c.kind === 'wait') ? '<p class="note">試用版沒有真人審核，先看結果長怎樣：<a href="#certok">蓋章了</a>、<a href="#certfix">要補一張</a></p>' : ''}</div>
  ${posts.map(p => `<article class="post"><span class="shot">${pic(p.pic || JY.SKILLPIC[p.teach] || 'together', '50% 25%')}</span><div class="slips" style="--paper:var(--blue)">${p.parts.map(k => p.taken[k] ? `<div class="gone"><span class="torn"></span><p>${JY.person(p.taken[k]).name}<br>撕走</p></div>` : `<div class="slip"><span>${JY.PARTS[k][2]}</span></div>`).join('')}</div><div class="cap"><p><b style="white-space:pre-line">${esc(p.title)}</b></p><p>${esc(p.teach)}換${esc(p.learn)}</p><div class="two even"><a class="btn soft" href="#post-${p.id}">改公告</a><a class="btn soft" href="#share-${p.id}">分享</a></div><button class="link soft" data-do="unpub" data-v="${p.id}">撕下這張公告</button></div></article>`).join('') || `<div class="pad empty"><b>還沒貼公告</b><p>寫上你會什麼，想學的人會來撕。</p><a class="btn" href="#post">貼一張</a></div>`}
  ${n.length ? `<section class="bio" style="gap:14px"><h2>別人留給我的</h2>${said(n.map(x => [x.text, JY.person(x.person).name, `第 ${x.no} 堂`, x.pic]))}</section>` : ''}</main>${nav('me')}`;
};
V.edit = () => {
  const m = s().me, set = (k, title, list, ph) => `<section class="sec"><h2>${title}</h2><div class="pills">${[...new Set([...list, ...m[k]])].map(t => `<button type="button" class="pill" aria-pressed="${m[k].includes(t)}" data-do="skill" data-k="${k}" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div><form data-form="skill" data-k="${k}" style="display:flex;gap:10px"><input class="in" id="add-${k}" maxlength="8" autocomplete="off" aria-label="加一個${title}" placeholder="${ph}"><button class="btn soft" style="width:84px">加上</button></form></section>`;
  return `${top('me', '我的資料')}<main><div class="pad" style="gap:28px">${m.joined ? `<label class="f">名字或暱稱<input class="in" id="ename" maxlength="8" autocomplete="nickname" value="${esc(m.name)}"></label>` : ''}<div class="set"><span>我在${JY.CITY}</span>${JY.areaSel()}</div>${set('teach', '我會的', JY.TEACH, '例如：台語、Excel')}${set('learn', '想學的', JY.LEARN, '例如：游泳、韓文')}<a class="btn" href="#me">改好了</a></div></main>`;
};
const paperCert = (extra = '') => `<div role="img" aria-label="證書示意圖，姓名和證號已遮住" style="height:170px;background:#fff;padding:12px${extra}"><div style="height:100%;border:3px double #3F5F9A;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:9px"><p class="hand" style="font-size:27px;letter-spacing:8px;line-height:1.1">證書</p><span style="width:120px;height:13px;background:var(--ink)"></span><span style="width:164px;height:4px;background:#1E2A4733"></span><span style="width:130px;height:4px;background:#1E2A4733"></span></div></div>`;
V.cert = () => {
  const c = ui.cert || (ui.cert = {skill:s().me.teach[0] || '木吉他', name:'', pic:null});
  if (c.sent) return `${top('me')}<main><div class="pad"><h1 class="big">收到了，審核中</h1><div style="position:relative;padding:0 36px"><div style="height:190px;background:#fff;padding:8px"><img src="${c.pic}" alt="你的證書照片"></div><span class="seal" style="position:absolute;right:24px;bottom:-12px;background:#fff">審核中</span></div><p class="say c" style="margin-top:8px">${esc(c.name)}</p><p style="font-size:16px">先向發證單位查，查得到就蓋「已認證」。沒有官方可查的，由技遇的人看過，蓋「已看過證書」。</p><p style="font-size:16px">這段時間照樣可以教，公告先標示審核中。</p><p class="note">${JY.live ? '照片只有你和審核的人看得到。' : '試用版：照片沒有傳出去，離開這頁就不見了。'}</p><a class="btn" href="#me">回我的公告</a></div></main>`;
  const ready = c.name.trim() && c.pic, line = (x, t) => `<div style="display:flex;align-items:center;gap:14px;min-height:62px"><span style="flex:none;width:112px;text-align:center">${stamp(x)}</span><p>${t}</p></div>`;
  return `${top('me', esc(c.skill) + '的證書')}<main><div class="bio"><p>章只代表這一項技能。沒有證書也能教，公告會標示未認證。</p></div><div class="pad" style="padding-top:18px"><label class="f">證書名稱<input class="in" id="cname" maxlength="14" autocomplete="off" placeholder="例如：吉他檢定五級" value="${esc(c.name)}"></label>${c.pic ? `<div class="bg-wall" style="padding:14px 40px 4px"><div style="height:170px"><img src="${c.pic}" alt="你選的證書照片" style="object-fit:contain"></div><label class="link" style="width:100%;cursor:pointer"><input class="file" type="file" accept="image/*" data-file="cert"><span>換一張</span></label></div>` : '<label><input class="file" type="file" accept="image/*" data-file="cert"><span class="dropz">拍下證書，或選一張照片</span></label>'}<p>拍之前，先遮住身分證字號、生日和大頭照。照片只用來審核。公告上只會出現證書名稱，不會出現你的本名和證號。</p><button class="btn" id="cgo" data-do="certgo"${ready ? '' : ' disabled'}>${ready ? '送出審核' : '寫好名稱、放上照片，就能送出'}</button><section style="border-top:1.5px solid #1E2A4733;padding-top:16px"><h2 style="font-size:17px;margin-bottom:12px">會蓋哪一種？</h2>${line({kind:'official', name:'證書名稱'}, '向發證單位查過，資料相符。')}${line({kind:'seen', name:'證書名稱'}, '沒有官方可查，由技遇的人看過。')}${line(null, '沒有證書，一樣可以教。')}</section></div></main>`;
};
V.certok = () => { const [k, c] = Object.entries(s().me.certs)[0] || ['木吉他', {name:'吉他檢定五級'}]; return `${back('me')}<main><div class="pad" style="gap:24px"><h1 class="big">${esc(k)}，蓋章了！</h1><div class="bg-yellow" style="position:relative;padding:22px 18px 20px">${tape(130, 3)}<h2 class="hand" style="font-size:31px;line-height:1.3">${esc(s().posts[0]?.title || '零基礎，一小時彈第一首歌')}</h2><p class="hand" style="font-size:21px;margin-top:8px">我會${esc(k)}。</p><div style="display:flex;justify-content:flex-end;height:82px;align-items:flex-end;padding-right:12px">${stamp({kind:'seen', name:c.name})}</div></div><p class="say">以後別人找${esc(k)}，你會排在<br>沒有證書的人前面。</p><p>這張證書沒有官方管道可查，所以由技遇的人看過，蓋的是「已看過證書」。</p><p class="note">這是示範畫面。</p><a class="btn" href="#me">看看我的公告</a></div></main>`; };
V.certfix = () => `${back('me')}<main><div class="pad"><h1 class="big">差一點，<br>再拍一張就好</h1><div style="padding:0 36px">${paperCert()}</div><p class="hand red" style="font-size:23px">反光了，看不清楚證書上的名字。</p><p style="font-size:16px">換個角度，避開燈光再拍一次。你的公告還在，一樣可以教，只是先標示未認證。</p><p class="note">這是示範畫面。</p><a class="btn" href="#cert" data-do="certfor" data-v="${esc(Object.keys(s().me.certs)[0] || '木吉他')}">重拍一張</a></div></main>`;

// ── 訊息、檢舉、設定、隱私、刪除 ──
V.inbox = () => `${top('home', '訊息')}<main><div>${s().inbox.map(n => { const p = JY.person(n.person); return `<a class="item" href="#${n.go}">${face(p)}<span><strong>${esc(n.title)}</strong><small>${esc(n.sub)}</small></span>${n.read ? '' : '<em class="dot" aria-label="新的"></em>'}</a>`; }).join('') || '<div class="pad empty"><b>現在沒有新消息</b><p>撕一張紙條，或貼一張公告，回覆會出現在這裡。</p><a class="btn" href="#home">去逛公告</a></div>'}</div></main>`;
V.report = id => {
  const p = JY.person(id); if (!p || p.gone) return null; const r = ui.rp && ui.rp.id === id ? ui.rp : (ui.rp = {id, why:'沒有出現', more:'', block:true, done:''});
  if (r.done) return `<header class="top"></header><main><div class="pad"><h1 class="big">${r.done === 'b' ? '封鎖好了' : '收到了，謝謝你'}</h1><p class="say">${r.done === 'b' ? `${p.name}看不到你，你也看不到${p.name}。可以在設定裡解除。` : `我們會看過再處理，結果會通知你。${r.block ? p.name + '已經封鎖了。' : ''}`}</p>${!JY.live && r.done === 'r' ? '<p class="note">試用版：這份檢舉沒有真的送出去。</p>' : ''}<a class="btn" href="#home">回去逛</a></div></main>`;
  return `${top('notice-' + id)}<main><div class="pad"><h1 class="big">${p.name}怎麼了？</h1><p>${p.name}不會知道是誰說的。</p>${pills(['沒有出現', '要我付錢', '不舒服的話', '騷擾', '假證書', '不是本人', '其他'], r.why, 'rpw')}<label class="f">想補充的話<input class="in" id="rpm" maxlength="200" placeholder="發生什麼事" value="${esc(r.more)}"></label><label class="k"><input type="checkbox" id="rpb" data-do="rpb"${r.block ? ' checked' : ''}>也封鎖${p.name}，彼此都看不到對方</label><button class="btn" data-do="report">送出檢舉</button><button class="link soft" data-do="blockonly">只封鎖，不檢舉</button></div></main>`;
};
V.prefs = () => {
  const sw = (k, t) => `<div class="set"><span>${t}</span><button class="sw" role="switch" aria-checked="${s().prefs[k]}" aria-label="${t}" data-do="pref" data-v="${k}">${s().prefs[k] ? '開著' : '關了'}</button></div>`;
  return `${top('me', '設定')}<main><div class="pad" style="gap:24px"><section><h2 style="font-size:15px">什麼時候通知我</h2>${JY.push && s().me.joined ? JY.push.row() : ''}${sw('tear', '有人撕紙條或回覆')}${sw('chat', '有人傳訊息')}${sw('before', '上課前一天')}${sw('wish', '等的技能有人貼了')}${JY.live && JY_CONFIG.mail ? `${sw('mail', '沒看到時寄信給我')}<p class="note" style="margin-top:10px">開了手機通知就不會再寄信。信會合成一封，三小時內最多一封。</p>` : ''}</section><section><h2 style="font-size:15px">安全</h2>${s().blocked.map(b => `<div class="set"><span>已封鎖：${JY.person(b).name}</span><button class="link" data-do="unblock" data-v="${b}">解除</button></div>`).join('') || '<div class="set"><span>沒有封鎖的人</span></div>'}<div class="set"><span>隱私權政策</span><a class="link" href="#privacy">看</a></div><div class="set"><span>使用條款</span><a class="link" href="#terms">看</a></div><div class="set"><span>聯絡我們</span><a class="link" href="mailto:${JY_MAIL}">寫信</a></div></section>${JY.live ? (s().me.joined ? '<button class="link" style="align-self:flex-start" data-do="logout">登出</button>' : '') : `<section><h2 style="font-size:15px">關於這個試用版</h2><p style="padding:10px 0;font-size:16px">裡面的人和回覆都是示範，通知只會出現在畫面裡。你寫的東西只存在這支手機。</p><claude-share hidden><div class="set"><span>給朋友試試</span><button class="link">分享連結</button></div></claude-share><div class="set"><span>全部清掉，從頭再玩一次</span><button class="link" data-do="again">重新開始</button></div></section>`}${s().me.joined ? '<a class="link red" style="align-self:flex-start" href="#delete">刪除帳號</a>' : ''}</div></main>`;
};
V.privacy = () => legal('privacy');
V.terms = () => legal('terms');
function legal(k) { const L = JY_LEGAL, d = L[k], mail = `<a href="mailto:${JY_MAIL}">${JY_MAIL}</a>`; return `<header class="top"><a class="icb" href="#" data-do="goback" aria-label="返回">${icon('back')}</a><b>${d.title}</b><span></span></header><main><div class="pad" style="gap:22px;padding-top:18px">${L.draft ? '<p class="note">這是草稿，正式開放前還會請專業人士看過。</p>' : ''}${d.parts.map(([h, ps]) => `<section><h2 style="margin-bottom:6px">${h}</h2>${ps.length > 1 ? `<ul class="rules">${ps.map(p => `<li>${p.replace('{mail}', mail)}</li>`).join('')}</ul>` : `<p style="font-size:16px">${ps[0].replace('{mail}', mail)}</p>`}</section>`).join('')}<p class="note">${L.date}</p><a class="link" href="#${k === 'terms' ? 'privacy' : 'terms'}">${k === 'terms' ? '看隱私權政策' : '看使用條款'}</a></div></main>`; }
V.delete = () => {
  if (ui.gone) return `<header class="top"></header><main><div class="pad"><h1 class="big">帳號刪除了</h1><p class="say">謝謝你教過大家。<br>想回來的時候，再貼一張就好。</p><a class="btn" href="#start">回到最前面</a></div></main>`;
  const on = s().swaps.filter(w => ['agreed', 'waiting', 'open'].includes(w.status)).map(w => JY.person(w.person).name);
  return `${back('prefs')}<main><div class="pad"><h1 class="big">要把公告<br>撕下來嗎？</h1><div class="quotebox"><p><b>會刪掉</b></p><p style="font-size:16px">公告、照片、證書、聊天和登入資料。刪了就救不回來。</p><p style="margin-top:10px"><b>會留下</b></p><p style="font-size:16px">你寫給別人的留言，名字會改成「離開的朋友」。</p></div>${on.length ? `<div class="quotebox bg-yellow"><p>跟${on.join('、')}的課還沒上完</p><p>刪除時會幫你取消，並告訴對方。</p></div>` : ''}<label class="k"><input type="checkbox" id="sure" data-do="sure"${ui.del ? ' checked' : ''}>我知道刪了就救不回來</label>${ui.del ? '<button class="btn danger" data-do="delete">永久刪除帳號</button>' : ''}<a class="link" href="#prefs">先不刪，只是休息一下</a></div></main>`;
};
}
