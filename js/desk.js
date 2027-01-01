// 審核後台。權限在資料庫把關：不是審核人員，這裡什麼都拿不到
(() => {
const sb = supabase.createClient(JY_CONFIG.url, JY_CONFIG.key), box = document.getElementById('desk'), toast = document.getElementById('toast');
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rpc = async (f, a) => { const {data, error} = await sb.rpc(f, a); if (error) throw error; return data; };
const day = t => { const d = new Date(t), p = n => String(n).padStart(2, '0'); return `${d.getMonth() + 1}/${d.getDate()} ${p(d.getHours())}:${p(d.getMinutes())}`; };
const BAD = ['照片不清楚，請重拍一張', '看不到證書名稱，請拍完整', '這張不是這項技能的證書', '證書過期了'];
const MARK = {official:'已認證', seen:'已看過證書', rejected:'請對方補一張'};
let tab = 'certs', certs = [], reports = [], pics = {}, pick = {}, busy = false, tm;
const say = t => { toast.textContent = t; toast.classList.add('on'); clearTimeout(tm); tm = setTimeout(() => toast.classList.remove('on'), 3200); };
const why = e => /[\u4e00-\u9fff]/.test(e?.message || '') ? e.message : '沒有成功，再試一次';

const opt = (c, v, t, s) => `<label><input type="radio" name="r-${c.id}" data-c="${c.id}" value="${v}"${pick[c.id]?.r === v ? ' checked' : ''}><span>${t}<small>${s}</small></span></label>`;
function certView(c) {
  const p = pick[c.id] || {};
  return `<section class="case" data-case="${c.id}"><button type="button" class="proof" data-do="zoom" aria-label="放大證書照片">${pics[c.file_path] ? `<img src="${pics[c.file_path]}" alt="${esc(c.who)}上傳的證書">` : pics[c.file_path] === null ? '照片打不開' : '照片載入中'}</button>
  <div class="info"><h2>${esc(c.name)}</h2><p>${esc(c.who)}會教<b>${esc(c.skill)}</b>，${day(c.created_at)} 送來</p>
  <div class="choice" role="radiogroup" aria-label="審核結果">${opt(c, 'official', '蓋「已認證」', '我向發證單位查過，資料都相符')}${opt(c, 'seen', '蓋「已看過證書」', '照片看起來沒問題，但沒有官方可以查')}${opt(c, 'rejected', '請對方補一張', '對方會看到你選的原因')}</div>
  ${p.r === 'rejected' ? `<select class="pick" data-why="${c.id}" aria-label="原因">${BAD.map(b => `<option${p.why === b ? ' selected' : ''}>${b}</option>`).join('')}</select>` : ''}
  <button class="btn" data-do="cert" data-id="${c.id}"${p.r ? '' : ' disabled'}>${p.r ? '送出結果' : '先選一個結果'}</button><p class="note">送出後不能改。原圖會在 7 天後自動刪除。</p></div></section>`;
}
function reportView(r) {
  const who = r.about_name ? esc(r.about_name) : '已刪除帳號的人';
  return `<section class="case solo"><div class="info"><h2>${who}：${esc(r.why)}</h2><p>${r.reporter_name ? esc(r.reporter_name) : '已離開的人'}在 ${day(r.created_at)} 檢舉</p>${r.more ? `<p class="words2">${esc(r.more)}</p>` : '<p class="note">沒有寫補充說明。</p>'}
  <p>${r.about ? `總共 ${r.total} 個人檢舉過，確認沒到 ${r.no_shows} 次。${r.suspended ? '<b class="red">帳號已經暫停。</b>' : ''}` : ''}</p>
  ${pick[r.id] ? `<p><b>要暫停${who}嗎？</b>公告會收起來，還沒上的課會取消並通知對方。之後可以恢復帳號，但取消的課不會回來。</p><div class="two"><button class="btn line" data-do="unask" data-id="${r.id}">先不要</button><button class="btn danger" data-do="suspend" data-id="${r.id}">暫停這個帳號</button></div>` : `<div class="two"><button class="btn line" data-do="fine" data-id="${r.id}">看過了，不用處理</button>${r.about && !r.suspended ? `<button class="btn danger" data-do="asksus" data-id="${r.id}">暫停帳號</button>` : ''}</div>`}</div></section>`;
}
function draw() {
  const wait = certs.filter(c => c.status === 'pending'), done = certs.filter(c => c.status !== 'pending'), fresh = reports.filter(r => r.status === 'new'), old = reports.filter(r => r.status !== 'new'), seen = new Set();
  const list = tab === 'certs'
    ? (wait.map(certView).join('') || '<p class="none">沒有等你看的證書。</p>') + (done.length ? `<h2>最近審過的</h2>${done.map(c => `<div class="old"><div>${esc(c.who)}，${esc(c.name)}<span>${esc(c.reason || '')}${c.reason ? '，' : ''}${c.file_path ? `原圖 ${day(c.file_delete_after)} 後刪除` : '原圖已刪除'}</span></div><b>${MARK[c.status]}</b></div>`).join('')}` : '')
    : (fresh.map(reportView).join('') || '<p class="none">沒有新的檢舉。</p>') + (old.length ? `<h2>處理過的</h2>${old.map(r => { const back = r.suspended && !seen.has(r.about); seen.add(r.about); return `<div class="old"><div>${esc(r.about_name || '已刪除帳號的人')}：${esc(r.why)}<span>${r.result === 'suspended' ? '處理時暫停了帳號' : '看過，沒有處理'}</span></div>${back ? `<button class="link" data-do="back" data-id="${r.about}">恢復帳號</button>` : ''}</div>`; }).join('')}` : '');
  box.innerHTML = `<header class="dtop"><h1>審核後台</h1><button class="link" data-do="reload">重新整理</button></header><div class="tabs">${[['certs', '證書', wait.length], ['reports', '檢舉', fresh.length]].map(([k, t, n]) => `<button aria-pressed="${tab === k}" data-do="tab" data-id="${k}">${t}${n ? `（${n}）` : ''}</button>`).join('')}</div>${list}`;
}
const shut = (t, p, link) => { box.innerHTML = `<div class="none"><h1 class="big">${t}</h1><p style="margin:12px 0 20px">${p}</p>${link || ''}</div>`; };
async function load() {
  const {data:{session}} = await sb.auth.getSession();
  if (!session) return shut('先登入技遇', '用同一個瀏覽器登入後，再回到這一頁。', '<a class="btn" style="max-width:280px;margin:0 auto" href="./#join">去登入</a>');
  if (await rpc('staff_todo') == null) return shut('這裡只有審核人員能進', '你的帳號沒有審核權限。');
  [certs, reports] = await Promise.all([rpc('staff_certificates'), rpc('staff_reports')]); draw();
  for (const c of certs.filter(c => c.status === 'pending' && c.file_path && !pics[c.file_path])) sb.storage.from('certs').download(c.file_path).then(({data}) => { pics[c.file_path] = data && /^image\//.test(data.type) ? URL.createObjectURL(data) : null; const el = box.querySelector(`[data-case="${c.id}"] .proof`); if (el) el.innerHTML = pics[c.file_path] ? `<img src="${pics[c.file_path]}" alt="${esc(c.who)}上傳的證書">` : '照片打不開'; });
}
const act = {
  zoom:(_, el) => el.classList.toggle('full'), tab:id => { tab = id; draw(); }, reload:() => load(),
  asksus:id => { pick[id] = true; draw(); }, unask:id => { delete pick[id]; draw(); },
  cert:async id => { const p = pick[id]; await rpc('review_certificate', {p_cert:id, p_result:p.r, p_reason:p.r === 'rejected' ? p.why || BAD[0] : null}); await load(); say('送出了，對方會收到通知'); },
  fine:async id => { await rpc('staff_report_done', {p_report:id, p_suspend:false}); await load(); say('收起來了'); },
  suspend:async id => { await rpc('staff_report_done', {p_report:id, p_suspend:true}); delete pick[id]; await load(); say('帳號暫停了'); },
  back:async id => { await rpc('staff_suspend', {p_user:id, p_on:false}); await load(); say('帳號恢復了'); }
};
box.addEventListener('click', async e => { const el = e.target.closest('[data-do]'); if (!el || el.disabled || busy) return; busy = true; try { await act[el.dataset.do](el.dataset.id, el); } catch (x) { say(why(x)); } finally { busy = false; } });
box.addEventListener('change', e => { const d = e.target.dataset; if (d.c) { pick[d.c] = {r:e.target.value, why:BAD[0]}; draw(); box.querySelector(`input[data-c="${d.c}"]:checked`)?.focus(); } if (d.why) pick[d.why].why = e.target.value; });
document.addEventListener('keydown', e => { if (e.key === 'Escape') box.querySelector('.proof.full')?.classList.remove('full'); });
load().catch(e => shut('沒有連上', why(e), '<button class="btn" style="max-width:280px;margin:0 auto" onclick="location.reload()">再試一次</button>'));
})();
