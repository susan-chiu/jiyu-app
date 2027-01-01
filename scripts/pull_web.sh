#!/bin/bash
# 把正式網站（gh-pages 分支）的最新內容拿進 web/。web/ 不要手改，要改請改網站那邊
set -e; cd "$(dirname "$0")/.."
git fetch -q --depth 1 origin gh-pages
rm -rf web && mkdir web && git archive FETCH_HEAD | tar x -C web
cd web && rm -rf .nojekyll README.md delete-account.html desk.html css/desk.css js/desk.js js/push.js sw.js manifest.webmanifest
git rev-parse FETCH_HEAD > VERSION; echo "網站版本 $(cut -c1-8 VERSION)"
