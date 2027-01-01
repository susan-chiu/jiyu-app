// 共用的小零件：紅筆圈、紙條、印章、時間寫法
{
JY.esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const N = ['十二','一','兩','三','四','五','六','七','八','九','十','十一'], W = '日一二三四五六';
const midnight = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d; };
JY.when = t => {
  const d = new Date(t), h = d.getHours(), diff = Math.round((midnight(t) - midnight(Date.now())) / 864e5), clock = N[h % 12] + '點';
  if (diff === 0) return (h >= 18 ? '今晚' : '今天') + clock;
  if (diff === 1) return (h < 12 ? '明早' : h >= 18 ? '明晚' : '明天') + clock;
  if (diff > 1 && diff < 7) return '週' + W[d.getDay()] + clock;
  if (diff >= 7 && diff < 14) return '下週' + W[d.getDay()] + clock;
  return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + clock;
};
JY.full = t => { const d = new Date(t), h = d.getHours(); return `${d.getMonth() + 1}/${d.getDate()}（${W[d.getDay()]}）${h < 12 ? '早上' : h < 18 ? '下午' : '晚上'}${N[h % 12]}點`; };
const svg = '<svg aria-hidden="true" viewBox="0 0 100 40" preserveAspectRatio="none"><path pathLength="1" d="M62 3C30-1 4 6 3 20s24 18 50 17 45-7 44-19S74 2 48 5"></path></svg>';
JY.ring = t => `<span class="ring">${JY.esc(t)}${svg}</span>`;
JY.words = (list, on, act, size) => `<div class="words">${list.map(t => `<button type="button" class="w" aria-pressed="${t === on}" data-do="${act}" data-v="${JY.esc(t)}"${size ? ` style="font-size:${size}px"` : ''}>${JY.esc(t)}${svg}</button>`).join('')}</div>`;
JY.tape = (left, deg) => `<span aria-hidden="true" class="tape" style="left:${left}px;transform:rotate(${deg}deg)"></span>`;
JY.pic = (n, pos) => /^(data:image\/|https:\/\/|http:\/\/localhost)/.test(n) ? `<img src="${n}" alt="你放的照片">` : `<img src="img/${n}.${n.startsWith('poster') ? 'png' : 'jpg'}" alt="${JY.ALT[n] || ''}"${pos ? ` style="object-position:${pos}"` : ''}>`;
JY.face = (p, s) => `<span class="face ${s || ''}">${JY.av(p)}</span>`;
JY.av = p => JY.live ? `<i class="ini">${JY.esc([...p.name][0] || '')}</i>` : `<img src="img/av-${p.id}.jpg" alt="">`;
JY.pills = (list, on, act, k) => `<div class="pills">${list.map(t => `<button type="button" class="pill" aria-pressed="${t === on}" data-do="${act}" data-v="${JY.esc(t)}"${k ? ` data-k="${k}"` : ''}>${JY.esc(t)}</button>`).join('')}</div>`;
const I = {home:'<path d="M4 11.5 12 4l8 7.500V20h-5.500v-5h-5v5H4z"/>', search:'<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/>', post:'<path d="M5 3.500h14v11.500M5 3.500V20l2.300-2 2.300 2 2.400-2 2.300 2M12 7.500v7M8.500 11h7"/>', swaps:'<path d="M4 8.500h14M14.500 5 18 8.500 14.500 12M20 15.500H6M9.500 12 6 15.500 9.500 19"/>', me:'<circle cx="12" cy="8.500" r="4"/><path d="M4.500 20c.8-4 3.700-5.500 7.500-5.500s6.700 1.500 7.500 5.500"/>', back:'<path d="m14.500 5-7 7 7 7"/>', bell:'<path d="M4 5.500h16v11H11l-4 3.500v-3.500H4z"/>', gear:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'};
JY.icon = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
// 章分大小：列表裡用小標籤，只有「蓋章」的畫面才用大章
JY.tag = c => !c ? '<span class="tag none">未認證</span>' : c.kind === 'wait' ? '<span class="tag none">審核中</span>' : `<span class="tag ${c.kind}">${c.kind === 'official' ? '已認證' : '已看過證書'}<i>${JY.esc(c.name)}</i></span>`;
JY.stamp = c => !c || c.kind === 'wait' ? JY.tag(c) : `<span class="stamp ${c.kind === 'official' ? 'solid' : ''}"><b>${c.kind === 'official' ? '已認證' : '已看過證書'}</b><i>${JY.esc(c.name)}</i></span>`;
// 紙條一律藍色，黃色只給等你回的
JY.few = p => (p.swap ? JY.db.swapSlots(p.swap) : JY.db.slots(p)).filter(Boolean).slice(0, 4);
JY.slips = (key, times, paper, on) => `<div class="slips" style="--paper:var(--${paper})">${times.map(t => t ? `<button type="button" class="slip" aria-pressed="${on === t}" aria-label="撕下${JY.when(t)}" data-do="slip" data-k="${key}" data-v="${t}"><span>${JY.when(t)}</span></button>` : '<span class="torn" role="img" aria-label="已被撕走"></span>').join('')}</div>`;
const near = (a, b) => b.length > 1 && (a.includes(b) || (JY.ALIAS[a] || '').toLowerCase().split(' ').includes(b));
JY.same = (x, y) => { const a = x.trim().toLowerCase(), b = y.trim().toLowerCase(); return !!a && !!b && (a === b || near(a, b) || near(b, a)); };
JY.has = (list, x) => list.some(y => JY.same(y, x));
JY.area = () => JY.db.s.me.area || '左營區';
JY.spot = w => w.place === '線上' ? w.place : (w.area || JY.person(w.person).area) + (w.spot || w.place);
JY.map = (w, q) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(JY.CITY + (w.area || JY.person(w.person).area) + q);
JY.checkSpot = t => /(我|你|妳)(家|房間|宿舍|租屋)|旅館|汽旅|motel/i.test(t) ? '第一次見面，請約在公開的店或場所，不要約在家裡。' : '';
JY.areaSel = (k = 'area') => `<select class="pick" data-set="${k}" aria-label="我在哪一區">${JY.AREAS.map(a => `<option${a === JY.area() ? ' selected' : ''}>${a}</option>`).join('')}</select>`;
JY.wants = p => { const s = JY.db.s, any = p.wants.includes('什麼都可以') && s.me.teach[0], hit = any || p.wants.find(w => JY.has(s.me.teach, w)); return {word:hit || p.wants[0], hit:!!hit}; };
JY.wantHtml = p => { const w = JY.wants(p); return w.hit ? JY.ring(w.word) : JY.esc(w.word); };
JY.top = (to, title, right) => `<header class="top"><a class="icb" href="#${to}" aria-label="返回">${JY.icon('back')}</a><b>${title || ''}</b><span>${right || ''}</span></header>`;
JY.back = (to, label) => JY.top(to, label && label !== '返回' ? '' : '');
JY.nav = on => `<nav aria-label="主選單">${[['home','逛','逛公告'],['search','找','找技能'],['post','貼','貼公告'],['swaps','換','我的交換'],['me','我','我的檔案']].map(([h, t, l]) => `<a href="#${h}" aria-label="${l}"${h === on ? ' aria-current="page"' : ''}>${JY.icon(h)}<i>${t}</i></a>`).join('')}</nav>`;
// 把照片縮小再存，省空間，也順便去掉照片裡的拍攝地點
JY.shrink = file => new Promise((ok, no) => { const u = URL.createObjectURL(file), i = new Image(); i.onload = () => { const k = Math.min(1, 720 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = i.width * k; c.height = i.height * k; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', .78)); }; i.onerror = no; i.src = u; });
// 公告標題不能放聯絡方式，也擋掉不是換技能的話
JY.check = t => /\d[\d\s-]{6,}|line\s*[:：id]|加賴|賴\s*[:：]|@[\w.]{3,}|https?:/i.test(t) ? '標題裡像是有聯絡方式。公開貼出來不安全，約好後在聊天裡說就好。' : /匯款|投資|保證獲利|約會|借錢/.test(t) ? '技遇只用來換技能，這句話不能貼。' : '';
}
