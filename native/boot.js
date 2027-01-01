// 在後端連線之前載入：登入狀態改存在手機系統的儲存區，iPhone 清理網頁資料時才不會被登出
import {Preferences} from '@capacitor/preferences';
const make = window.supabase.createClient, storage = {
  getItem: async key => (await Preferences.get({key})).value,
  setItem: (key, value) => Preferences.set({key, value}),
  removeItem: key => Preferences.remove({key})
};
window.supabase.createClient = (url, key, o = {}) => make(url, key, {...o, auth:{...o.auth, storage, detectSessionInUrl:false}});
