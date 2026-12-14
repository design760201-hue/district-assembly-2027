---
version: 1
slug: "index-html"
primary_target: "index.html"
related_targets: ["districts.html","mission.html","soka.html","women.html","district.html","records.html","uploads.html","downloads.html"]
---

# 多頁總會入口

## Scope and visitor mode
首頁與主要功能入口；桌面及手機使用者先找地區或任務，再進入獨立工作頁。主要受眾是總會籌備與服務人員，首頁不是填報表單或完整名單。

## Job, action, and content
首頁沿用使用者提供的 Banner，接一個主要「選擇你的地區」入口、依日期排序且尚未結束的最近三場正式總會，以及姓名查詢、創價班、女子部、相關下載四個功能連結。若本年度活動皆結束，顯示完成訊息。

## Chosen direction
依使用者明確指定的 2026/12/14 早上南區男子部網站方向：精簡首頁、獨立功能頁、手機展開選單和四項底部快捷列。User-pinned reference overrides seed 1d80c324；code-led，沒有 approved comp，也沒有新增生成圖片。首頁近期日期列與明確地區入口是主要掃讀節點；不要把所有表單重新堆回首頁。

## Routes and workflow constraints
九個靜態入口為 index.html、districts.html、mission.html、soka.html、women.html、district.html、records.html、uploads.html、downloads.html。後四個以 district 查詢參數保存地區，可直接分享、重整。頁內連結更新網址、標題、目前位置與主標題焦點，保留原生另開頁行為。返回／前進及切頁必須遵守未儲存資料與送出中防護；背景同步不覆寫輸入。既有雲端、寄信、PDF／Excel、行事曆與停用規則保留；進頁不自動產生檔案或寄信。

## Evidence and unresolved decisions
方向合約保留於 build.py 與產出 HTML 的 body 開頭。完成證據為 .impeccable/review/desktop.png、mobile.png、downloads-desktop.png、downloads-mobile.png；finish-verdict.md 為 ship，地區返回與切換控制修正已關閉。沒有未決視覺方向。表單與文件細則仍由既有功能紀錄約束。
