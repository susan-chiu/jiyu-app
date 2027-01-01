// web/（網站內容）加上 native/（手機專屬）組成 www/
import fs from 'node:fs';
import {buildSync} from 'esbuild';
const must = (ok, why) => { if (!ok) { console.error('打包停止：' + why); process.exit(1); } };
fs.rmSync('www', {recursive:true, force:true}); fs.cpSync('web', 'www', {recursive:true}); fs.rmSync('www/VERSION');
buildSync({entryPoints:['native/boot.js', 'native/native.js'], bundle:true, minify:true, format:'iife', target:['safari15', 'chrome80'], outdir:'www/native', define:{PUSH_IOS:String(process.env.JIYU_PUSH_IOS === '1'), PUSH_ANDROID:String(fs.existsSync('android/app/google-services.json'))}});
// 手寫字型放進 App，沒有網路也看得到
fs.mkdirSync('www/fonts/files', {recursive:true});
let css = ''; for (const f of ['400', 'extra-400']) css += fs.readFileSync(`node_modules/@fontsource/iansui/${f}.css`, 'utf8') + '\n';
css = css.replace(/,\s*url\([^)]*\.woff\)\s*format\(['"]woff['"]\)/g, ''); const files = new Set([...css.matchAll(/url\(\.\/files\/([^)]+)\)/g)].map(m => m[1])); must(files.size > 50, '字型檔不齊');
files.forEach(f => fs.copyFileSync('node_modules/@fontsource/iansui/files/' + f, 'www/fonts/files/' + f));
fs.writeFileSync('www/fonts/iansui.css', css); fs.copyFileSync('node_modules/@fontsource/iansui/LICENSE', 'www/fonts/LICENSE.txt');
fs.copyFileSync('native/native.css', 'www/native/native.css');
let h = fs.readFileSync('www/index.html', 'utf8');
h = h.replace(/<meta name="robots"[^>]*>\n?/, '').replace(/<link rel="(manifest|icon|apple-touch-icon|preconnect)"[^>]*>\n?/g, '').replace(/<meta name="apple-mobile[^>]*>\n?/, '').replace(/\?v=[0-9a-f]+/g, '');
const swap = (from, to) => { const n = h.split(from).length - 1; must(n === 1, `網站首頁找不到「${from}」，可能改版了`); h = h.replace(from, to); };
h = h.replace(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis[^>]*>/, '<link rel="stylesheet" href="fonts/iansui.css">');
swap('<link rel="stylesheet" href="css/app.css">', '<link rel="stylesheet" href="css/app.css">\n<link rel="stylesheet" href="native/native.css">');
swap('<script src="js/remote.js"></script>', '<script src="native/boot.js"></script>\n<script src="js/remote.js"></script>');
swap('<script src="js/push.js"></script>', '<script src="native/native.js"></script>');
must(!/https?:\/\//.test(h), '首頁還有外部網址'); fs.writeFileSync('www/index.html', h);
console.log('www/ 好了');
