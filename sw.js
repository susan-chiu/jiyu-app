// 收通知用。不存任何頁面，所以改版後一定看到最新的
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
const home = self.registration.scope;
self.addEventListener('push', e => e.waitUntil((async () => {
  let d = {}; try { d = e.data.json(); } catch {}
  const open = (await self.clients.matchAll({type:'window', includeUncontrolled:true})).filter(c => c.visibilityState === 'visible');
  open.forEach(c => c.postMessage({jiyu:'sync'}));
  // 正在看技遇就不用再跳通知。蘋果規定每次都要顯示，所以例外
  const apple = /iPhone|iPad|Macintosh/.test(navigator.userAgent) && !/Chrome|Firefox/.test(navigator.userAgent);
  if (open.some(c => c.focused) && !apple) return;
  await self.registration.showNotification(d.title || '技遇', {body:d.body || '有新的消息', tag:d.tag || 'jiyu', renotify:true, icon:'img/icon-192.png?v=2834d401', badge:'img/badge.png', data:{link:d.link || ''}});
})()));
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil((async () => {
  let url = new URL(e.notification.data?.link || '', home); if (!url.href.startsWith(home)) url = new URL(home);
  const c = (await self.clients.matchAll({type:'window', includeUncontrolled:true})).find(c => c.url.startsWith(home) && !/desk\.html/.test(c.url) === !/desk\.html/.test(url.href));
  if (!c) return self.clients.openWindow(url.href);
  await c.focus().catch(() => {}); if (url.hash) c.postMessage({jiyu:'go', hash:url.hash}); else c.postMessage({jiyu:'sync'});
})()); });
