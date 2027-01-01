// 畫開場畫面（App 圖示改由 scripts/icon.py 產生）。改設計才要重跑：node scripts/art.mjs（需要 playwright）
import fs from 'node:fs';
import {createRequire} from 'node:module';
const {chromium} = createRequire('/opt/node22/lib/node_modules/')('playwright');
const b = await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome', args:['--allow-file-access-from-files']});
const font = `<link rel="stylesheet" href="file://${process.cwd()}/www/fonts/iansui.css">`;
const you = (s, y = 0) => `<div style="position:absolute;left:0;right:0;top:${y}px;text-align:center;font:400 ${s}px/1 Iansui;color:#1E2A47;-webkit-text-stroke:${s * .025}px #1E2A47">遇</div>`;
const splash = `<body style="margin:0;width:2732px;height:2732px;background:#FFE9AE;position:relative">${you(420, 1156)}</body>`;
const shot = async (body, w, out, clear) => { const p = await b.newPage({viewport:{width:w, height:w}}), t = '/tmp/art.html'; fs.writeFileSync(t, `<!DOCTYPE html><meta charset="utf-8">${font}${body}`); await p.goto('file://' + t); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300); await p.screenshot({path:out, omitBackground:!!clear}); await p.close(); };
await shot(splash, 2732, 'design/splash.png');
await b.close();
