// 用假的手機外掛跑 www/，確認手機專屬的部分接得上。不連真的後端
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert';
import {createRequire} from 'node:module';
const {chromium} = createRequire('/opt/node22/lib/node_modules/')('playwright');
const types = {html:'text/html', js:'text/javascript', css:'text/css', woff2:'font/woff2', jpg:'image/jpeg', png:'image/png'};
const srv = http.createServer((q, r) => { const f = path.join('www', decodeURIComponent(q.url.split(/[?#]/)[0])).replace(/\/$/, '/index.html'); fs.readFile(f, (e, d) => e ? r.writeHead(404).end() : r.writeHead(200, {'content-type':types[f.split('.').pop()] || 'text/plain'}).end(d)); }).listen(0);
const url = `http://localhost:${srv.address().port}/`, b = await chromium.launch({executablePath:'/usr/bin/google-chrome'});
const run = async (os) => {
  const ctx = await b.newContext({viewport:{width:390, height:844}, deviceScaleFactor:2}), p = await ctx.newPage(), errs = [], outside = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith(url)) return r.continue(); outside.push(u); return /supabase\.co/.test(u) ? r.fulfill({status:200, headers:{'access-control-allow-origin':'*', 'access-control-allow-headers':'*'}, contentType:'application/json', body:'[]'}) : r.abort(); });
  await p.addInitScript(os => {
    const calls = window.calls = [], on = window.on = {}, store = {};
    const M = {Preferences:{get:({key}) => ({value:store[key] ?? null}), set:o => { store[o.key] = o.value; }, remove:o => { delete store[o.key]; }}, PushNotifications:{checkPermissions:() => ({receive:'prompt'}), requestPermissions:() => ({receive:'granted'}), register:() => { setTimeout(() => on.registration({value:'a'.repeat(64)}), 20); }, unregister:() => {}}, Share:{share:() => ({})}, Filesystem:{writeFile:o => ({uri:'file:///cache/' + o.path})}, App:{minimizeApp:() => {}}, Browser:{open:() => {}}, Haptics:{impact:() => {}}, SplashScreen:{hide:() => {}}};
    window.store = store; const rt = 'promise';
    window.Capacitor = {getPlatform:() => os, isNativePlatform:() => true, platform:os, PluginHeaders:Object.entries(M).map(([name, m]) => ({name, methods:[...Object.keys(m).map(n => ({name:n, rtype:rt})), {name:'addListener', rtype:'callback'}, {name:'removeListener', rtype:rt}]})),
      nativePromise:async (n, m, o) => { calls.push([n, m, o]); return M[n][m](o); }, nativeCallback:(n, m, o, cb) => { on[o.eventName] = cb; return 'x'; }};
    window.androidBridge = os === 'android' ? {} : undefined; if (os === 'ios') window.webkit = {messageHandlers:{bridge:{}}};
  }, os);
  await p.goto(url); await p.waitForSelector('#startgo', {timeout:8000});
  const did = (n, m) => p.evaluate(([n, m]) => calls.filter(c => c[0] === n && c[1] === m).map(c => c[2]), [n, m]);
  return {p, errs, outside, did, ctx};
};
const ok = t => console.log('✓', t);
{
  const {p, errs, outside, did} = await run('ios');
  await p.waitForTimeout(200); assert((await did('SplashScreen', 'hide')).length); ok('資料載完就收起開場畫面');
  assert((await did('Preferences', 'get')).some(o => /auth-token/.test(o.key))); ok('登入狀態存在手機系統');
  assert(await p.evaluate(() => document.fonts.check('40px Iansui', '遇') || document.fonts.load('40px Iansui', '遇').then(f => f.length > 0))); assert(!outside.some(u => !/supabase\.co/.test(u)), outside.join()); ok('字型在 App 裡，只連自己的後端');
  const words = await p.$$('[data-do=te]'), le = await p.$$('[data-do=le]'); await words[0].click(); await p.$$('[data-do=le]').then(l => l[1].click()); await p.click('#startgo'); await p.waitForFunction(() => location.hash === '#home'); assert((await did('Haptics', 'impact')).length); ok('走完開場，有震動');
  // 假裝已登入，試通知開關
  const state = await p.evaluate(async () => { const log = []; JY.rpc = async (f, a) => { log.push([f, a]); }; const s0 = JY.push.state; if (s0 === 'none') return {s0, row:JY.push.row()}; await JY.push.on(); const s1 = JY.push.state; await JY.push.off(); return {s0, s1, s2:JY.push.state, log, saved:store['jiyu-push']}; });
  if (state.s0 === 'none') { assert.equal(state.row, ''); ok('通知金鑰還沒好：不顯示開關'); }
  else { assert.deepEqual([state.s1, state.s2], ['on', 'off']); assert.equal(state.log[0][0], 'push_on_device'); assert.equal(state.log[0][1].p_platform, 'ios'); assert.equal(state.log[1][0], 'push_off_device'); assert.equal(state.saved, '{"off":true}'); ok('通知開、關都有告訴後端');
    for (const [l, h] of [['#inbox', '#inbox'], ['https://evil.example', '#inbox'], ['#me', '#me']]) { await p.evaluate(l => on.pushNotificationActionPerformed({notification:{data:{link:l}}}), l); await p.waitForTimeout(80); assert.equal(await p.evaluate(() => location.hash), h); } ok('點通知只會打開 App 裡的頁面'); }
  // 分享圖：本地圖片
  await p.evaluate(() => { JY.db.s.posts = [{id:'t1', title:'教你拍照', teach:'攝影', learn:'日文', paper:'yellow', pic:null, online:true, parts:[0, 1, 2], taken:{}}]; location.hash = '#share-t1'; });
  await p.waitForFunction(() => JY.blob && !document.getElementById('poster').hidden); await p.click('[data-do=sendimg]'); await p.waitForFunction(() => calls.some(c => c[0] === 'Share')); assert.match((await did('Share', 'share'))[0].files[0], /^file:/); ok('公告圖用手機的分享選單');
  await p.evaluate(() => { const a = document.createElement('a'); a.href = 'desk.html'; a.textContent = 'x'; document.getElementById('app').append(a); a.click(); }); assert.match((await did('Browser', 'open'))[0].url, /desk\.html$/); ok('審核後台用瀏覽器開');
  for (const h of ['home', 'search', 'swaps', 'me', 'prefs', 'post', 'join', 'privacy']) { await p.evaluate(h => location.hash = h, h); await p.waitForTimeout(40); assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), h); }
  await p.evaluate(() => location.hash = 'home'); await p.waitForTimeout(400); await p.screenshot({path:'/tmp/home.png'}); assert.deepEqual(errs, []); ok('iPhone 沒有錯誤');
}
{
  const {p, errs, did} = await run('android');
  await p.evaluate(() => { JY.db.s.seen = true; location.hash = 'home'; }); await p.waitForTimeout(60);
  await p.evaluate(() => location.hash = 'prefs'); await p.waitForTimeout(60); await p.evaluate(() => on.backButton({})); await p.waitForFunction(() => location.hash === '#home'); assert.equal((await did('App', 'minimizeApp')).length, 0);
  await p.evaluate(() => location.hash = 'me'); await p.waitForTimeout(60); await p.evaluate(() => on.backButton({})); await p.waitForFunction(() => location.hash === '#home'); await p.evaluate(() => on.backButton({})); assert.equal((await did('App', 'minimizeApp')).length, 1); assert.deepEqual(errs, []); ok('Android 返回鍵');
}
await b.close(); srv.close();
