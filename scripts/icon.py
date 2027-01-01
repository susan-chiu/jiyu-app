# 由 Susan 給的擊掌圖（design/icon-source.png）產生 iPhone、Android、網頁圖示。換圖後重跑：python3 scripts/icon.py [網頁圖示要放的資料夾]
import sys, os
import numpy as np
from PIL import Image, ImageDraw
src = Image.open('design/icon-source.png').convert('RGB')
X, Y, N = 50, 12, 1172                     # 裁掉左下、右下衣服被切成弧形的邊
sq = src.crop((X, Y, X + N, Y + N)); fit = lambda im, n: im.resize((n, n), Image.LANCZOS)
fit(sq, 1024).save('design/icon.png')
fit(sq, 1024).save('ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png')
# Android：108 單位的圖只看得到中間 72，外圍用原圖和邊緣顏色補滿
P = N // 4; big = np.pad(np.array(src), ((P, P), (P, P), (0, 0)), mode='edge')
full = Image.fromarray(big[Y:Y + N + 2 * P, X:X + N + 2 * P]); full.save('design/icon-foreground.png')
for d, k in dict(mdpi=1, hdpi=1.5, xhdpi=2, xxhdpi=3, xxxhdpi=4).items():
    r = f'android/app/src/main/res/mipmap-{d}/ic_launcher'; n = int(48 * k)
    fit(full, int(108 * k)).save(r + '_foreground.png'); fit(sq, n).save(r + '.png')
    m = Image.new('L', (n * 4, n * 4)); ImageDraw.Draw(m).ellipse((0, 0, n * 4, n * 4), fill=255)
    o = fit(sq, n).convert('RGBA'); o.putalpha(fit(m, n)); o.save(r + '_round.png')
if len(sys.argv) > 1:
    os.makedirs(sys.argv[1], exist_ok=True)
    for n in (180, 192, 512): fit(sq, n).save(f'{sys.argv[1]}/icon-{n}.png', optimize=True)
    fit(src, 512).save(f'{sys.argv[1]}/icon-maskable-512.png', optimize=True)   # 會被裁成圓形的版本，四周多留一點
