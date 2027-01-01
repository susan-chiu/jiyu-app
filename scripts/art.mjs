// 畫 App 圖示和開場畫面。改設計才要重跑：node scripts/art.mjs（需要 playwright）
import fs from 'node:fs';
import {createRequire} from 'node:module';
const {chromium} = createRequire('/opt/node22/lib/node_modules/')('playwright');
const b = await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome', args:['--allow-file-access-from-files']});
const font = `<link rel="stylesheet" href="file://${process.cwd()}/www/fonts/iansui.css">`;
const you = (s, y = 0) => `<div style="position:absolute;left:0;right:0;top:${y}px;text-align:center;font:400 ${s}px/1 Iansui;color:#1E2A47;-webkit-text-stroke:${s * .025}px #1E2A47">遇</div>`;
const icon = `<body style="margin:0;width:1024px;height:1024px;background:#FFE9AE;position:relative;overflow:hidden">${you(500, 116)}
<div style="position:absolute;left:0;top:728px;width:512px;height:296px;background:#D3E2F6"></div><div style="position:absolute;left:768px;top:728px;width:256px;height:296px;background:#D3E2F6"></div>
<svg width="1024" height="1024" style="position:absolute;inset:0" fill="none" stroke="#1E2A47" stroke-opacity=".55" stroke-width="14" stroke-dasharray="28 20"><path d="M0 730H1024M256 744V1024M768 744V1024"/></svg>
<div style="position:absolute;left:506px;top:806px;width:250px;height:300px;background:#FFDCD0;transform:rotate(-7deg);box-shadow:0 8px 20px #1E2A4740"></div></body>`;
const fg = `<body style="margin:0;width:1024px;height:1024px;position:relative">${you(480, 262)}</body>`;
const splash = `<body style="margin:0;width:2732px;height:2732px;background:#FFE9AE;position:relative">${you(420, 1156)}</body>`;
const shot = async (body, w, out, clear) => { const p = await b.newPage({viewport:{width:w, height:w}}), t = '/tmp/art.html'; fs.writeFileSync(t, `<!DOCTYPE html><meta charset="utf-8">${font}${body}`); await p.goto('file://' + t); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300); await p.screenshot({path:out, omitBackground:!!clear}); await p.close(); };
await shot(icon, 1024, 'design/icon.png'); await shot(fg, 1024, 'design/icon-foreground.png', true); await shot(splash, 2732, 'design/splash.png');
await b.close();
