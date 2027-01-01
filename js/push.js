// 手機和電腦的通知。只在正式版載入
(() => {
const can = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const app = matchMedia('(display-mode:standalone)').matches || navigator.standalone;
const P = JY.push = {state:can ? 'off' : apple && !app ? 'home' : 'none'};
const draw = () => JY.app?.draw(), reg = can ? navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).catch(() => null) : null;
const bytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const give = sub => { const j = sub.toJSON(); return JY.rpc('push_on', {p_endpoint:j.endpoint, p_p256dh:j.keys.p256dh, p_auth:j.keys.auth}); };
const now = async () => (await reg)?.pushManager.getSubscription();
// 登入後看這支手機是不是已經開過
P.check = async () => {
  if (!can) return; const was = P.state; 
  if (Notification.permission === 'denied') P.state = 'blocked';
  else { const sub = Notification.permission === 'granted' ? await now() : null; if (sub && !localStorage.getItem('jiyu-push-off')) { await give(sub); P.state = 'on'; } else P.state = 'off'; }
  if (P.state !== was) draw();
};
P.on = async () => {
  // iPhone 要在按下去的當下就問，前面不能先等別的事
  const ask = await Notification.requestPermission(); if (ask !== 'granted') { P.state = ask === 'denied' ? 'blocked' : 'off'; draw(); throw Error(ask === 'denied' ? '這支手機擋住了技遇的通知，要到瀏覽器設定打開' : '沒有打開，之後想開再按'); }
  const key = await JY.rpc('push_key'), r = await reg; if (!key || !r) throw Error('現在還不能開通知，等一下再試');
  const sub = await now() || await r.pushManager.subscribe({userVisibleOnly:true, applicationServerKey:bytes(key)}).catch(() => { throw Error('這個瀏覽器開不了通知，換 Chrome 或 Safari 試試'); });
  await give(sub); localStorage.removeItem('jiyu-push-off'); P.state = 'on'; draw(); JY.app.say('開好了，有人找你就會通知');
};
P.stop = async () => { const sub = can && await now(); if (sub) { await JY.rpc('push_off', {p_endpoint:sub.endpoint}); await sub.unsubscribe().catch(() => {}); } };
P.off = async () => { await P.stop(); localStorage.setItem('jiyu-push-off', '1'); P.state = 'off'; draw(); };
const how = '按瀏覽器的分享鈕，選「加入主畫面」，再從主畫面打開技遇。';
P.row = () => `<div class="set"><span>這台裝置的通知</span>${P.state === 'on' || P.state === 'off' ? `<button class="sw" role="switch" aria-checked="${P.state === 'on'}" aria-label="這台裝置的通知" data-do="push">${P.state === 'on' ? '開著' : '關了'}</button>` : ''}</div>${P.state === 'home' ? `<p class="note">iPhone 要先把技遇放到主畫面才收得到通知。${how}</p>` : P.state === 'blocked' ? '<p class="note">你之前擋住了技遇的通知，要到瀏覽器或手機的設定裡打開。</p>' : P.state === 'none' ? '<p class="note">這個瀏覽器不能收通知，可以換 Chrome 或 Safari 試試。</p>' : ''}`;
P.ask = () => P.state === 'off' ? '<div class="nudge"><p>對方回覆時，要通知你嗎？</p><button class="btn soft" data-do="push">通知我</button></div>' : P.state === 'home' ? `<div class="nudge"><p><b>想在 iPhone 收到回覆通知？</b><br>${how}</p></div>` : '';
JY.act.push = () => P.state === 'on' ? P.off() : P.on();
if (can) navigator.serviceWorker.addEventListener('message', e => { if (e.data?.jiyu === 'go' && /^#[a-z]+(-[\w-]+)?$/.test(e.data.hash)) { location.hash = e.data.hash; } if (e.data?.jiyu) JY.sync(); });
})();
