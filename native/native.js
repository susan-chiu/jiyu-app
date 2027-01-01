// 手機 App 專屬的功能。取代網站的 push.js，其他畫面和網站共用
import {Capacitor} from '@capacitor/core';
import {App} from '@capacitor/app';
import {Browser} from '@capacitor/browser';
import {Directory, Filesystem} from '@capacitor/filesystem';
import {Haptics, ImpactStyle} from '@capacitor/haptics';
import {Preferences} from '@capacitor/preferences';
import {PushNotifications} from '@capacitor/push-notifications';
import {Share} from '@capacitor/share';
import {SplashScreen} from '@capacitor/splash-screen';

const JY = window.JY, SITE = 'https://susan-chiu.github.io/jiyu-app/', os = Capacitor.getPlatform();
const draw = () => JY.app?.draw(), hash = () => location.hash.slice(1);

// ── 通知：iPhone 走蘋果，Android 走 Google。金鑰還沒設好的平台先不顯示開關 ──
const can = os === 'ios' ? PUSH_IOS : os === 'android' ? PUSH_ANDROID : false, KEY = 'jiyu-push';
const P = JY.push = {state:can ? 'off' : 'none'};
const saved = async () => { try { return JSON.parse((await Preferences.get({key:KEY})).value) || {}; } catch { return {}; } };
const keep = v => Preferences.set({key:KEY, value:JSON.stringify(v)});
let waiting = null;
if (can) {
  PushNotifications.addListener('registration', async ({value}) => { const w = waiting; waiting = null; try { await JY.rpc('push_on_device', {p_platform:os, p_token:value}); await keep({token:value}); w?.ok(); } catch (e) { w?.no(e); } });
  PushNotifications.addListener('registrationError', () => { waiting?.no(Error('現在還不能開通知，等一下再試')); waiting = null; });
  PushNotifications.addListener('pushNotificationReceived', () => JY.sync());
  PushNotifications.addListener('pushNotificationActionPerformed', ({notification}) => open(notification.data?.link));
}
const register = () => new Promise((ok, no) => { waiting = {ok, no}; setTimeout(() => { if (waiting?.no === no) { waiting = null; no(Error('現在還不能開通知，等一下再試')); } }, 15000); PushNotifications.register().catch(no); });
// 點通知進來：等資料載好再換頁，只接受 App 裡的頁面
async function open(link) { await JY.ready.catch(() => {}); if (link === 'desk.html') return Browser.open({url:SITE + link}); if (/^#[a-z]+(-[\w-]+)?$/.test(link || '')) location.hash = link; JY.sync(); }
P.check = async () => {
  if (!can) return; const was = P.state, {receive} = await PushNotifications.checkPermissions();
  if (receive === 'denied') P.state = 'blocked';
  else if (receive === 'granted' && !(await saved()).off) { await register(); P.state = 'on'; } else P.state = 'off';
  if (P.state !== was) draw();
};
P.on = async () => {
  const {receive} = await PushNotifications.requestPermissions();
  if (receive !== 'granted') { P.state = receive === 'denied' ? 'blocked' : 'off'; draw(); throw Error('手機沒有允許技遇的通知，可以到手機的設定裡打開'); }
  await register(); P.state = 'on'; draw(); JY.app.say('開好了，有人找你就會通知');
};
P.stop = async () => { if (!can) return; const {token} = await saved(); if (token) { await JY.rpc('push_off_device', {p_token:token}); await keep({}); } await PushNotifications.unregister().catch(() => {}); };
P.off = async () => { await P.stop(); await keep({off:true}); P.state = 'off'; draw(); };
P.row = () => !can ? '' : `<div class="set"><span>這支手機的通知</span>${P.state === 'blocked' ? '' : `<button class="sw" role="switch" aria-checked="${P.state === 'on'}" aria-label="這支手機的通知" data-do="push">${P.state === 'on' ? '開著' : '關了'}</button>`}</div>${P.state === 'blocked' ? '<p class="note">你之前擋住了技遇的通知，要到手機的設定裡打開。</p>' : ''}`;
P.ask = () => P.state === 'off' ? '<div class="nudge"><p>對方回覆時，要通知你嗎？</p><button class="btn soft" data-do="push">通知我</button></div>' : '';

// ── 分享：打開手機的分享選單，可以直接選 LINE、IG，或存成照片 ──
const b64 = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = no; r.readAsDataURL(blob); });
async function sendImage() {
  if (!JY.blob) return JY.app.say('圖還在畫，等一下再按');
  const {uri} = await Filesystem.writeFile({path:'技遇公告.png', data:await b64(JY.blob), directory:Directory.Cache});
  await share({files:[uri]});
}
const share = o => Share.share(o).catch(e => { if (!/cancel/i.test(e?.message || '')) throw Error('打不開分享選單，再試一次'); });
Object.assign(JY.act, {
  push: () => P.state === 'on' ? P.off() : P.on(), sendimg: sendImage, saveimg: sendImage,
  copy: () => share({text:document.getElementById('tellme').textContent})
});

// ── 手感 ──
const tap = () => Haptics.impact({style:ImpactStyle.Light}).catch(() => {});
Object.defineProperty(navigator, 'vibrate', {value:() => { tap(); return true; }, configurable:true});
document.addEventListener('click', e => { if (e.target.closest?.('.slip,.w,.sw,[data-do=yes],[data-do=slotyes],[data-do=spotyes]')) tap(); }, true);

// 審核後台在網站上，用瀏覽器打開
document.addEventListener('click', e => { if (e.target.closest?.('a[href="desk.html"]')) { e.preventDefault(); e.stopPropagation(); Browser.open({url:SITE + 'desk.html'}); } }, true);

// Android 返回鍵：分頁回到逛，逛再按一次就離開，其他回上一頁
if (os === 'android') App.addListener('backButton', () => {
  const h = hash(); if (!h || h === 'home' || h === 'start' || !JY.db.s.seen && h !== 'join') return App.minimizeApp();
  if (['search', 'swaps', 'me', 'post'].includes(h) || history.length < 2) return JY.app.go('home', true); history.back();
});
App.addListener('resume', () => JY.sync());
// 資料到了才收起開場畫面，最多等 4 秒
JY.ready.catch(() => {}).finally(() => setTimeout(() => SplashScreen.hide().catch(() => {}), 60));
