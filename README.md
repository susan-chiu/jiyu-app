# 技遇手機 App

這個分支（`app`）是 iOS 和 Android 的殼。`gh-pages` 是網站，`main` 是舊版，都不要在這裡改。

- `web/`：網站內容的複本，由 `npm run pull` 從 `gh-pages` 拿，不要手改
- `native/`：手機專屬。`boot.js` 讓登入狀態存在系統、`native.js` 取代網站的 `push.js`（推播、分享選單、震動、返回鍵）
- `scripts/build.mjs`：把兩者組成 `www/`（不進版控），字型也放進 App
- `scripts/art.mjs`：畫圖示和開場畫面，成品在 `design/`
- `codemagic.yaml`：雲端打包，要手動按 Start new build，分支選 `app`

## 更新
`npm ci && npm run pull && npm test`，改版本號（iOS 在 `project.pbxproj` 的 MARKETING_VERSION，Android 在 `codemagic.yaml` 的 VERSION_NAME），推上來再打包。

## 推播
- iPhone：後端 Secrets 有 APNS_KEY_P8、APNS_KEY_ID、APNS_TEAM_ID 後，把 `codemagic.yaml` 的 JIYU_PUSH_IOS 改成 "1"
- Android：放入 `android/app/google-services.json` 後自動打開，後端要有 FCM_SERVICE_ACCOUNT
- 金鑰、簽章檔絕對不能放進來，這是公開倉庫
