---
name: 台中南區地區友好總會
description: 2027 年度總會多頁工作入口與共用操作介面
colors:
  ink: "#182f46"
  muted: "#53697c"
  blue: "#245c88"
  pale: "#eaf1f6"
  paper: "#f3f6f8"
  line: "#d8e2e9"
  navy: "#17334e"
  cyan: "#4ba8d3"
  white: "#ffffff"
  rose: "#8d2857"
  rose-action: "#a12c63"
  rose-pale: "#fff0f6"
  orange: "#943907"
  formal-orange: "#ad4b10"
  formal-disabled: "#85644c"
  formal-border: "#963b08"
  excel: "#217346"
  excel-deep: "#185a35"
  gold: "#af7f35"
  green: "#20745c"
  red: "#ad403d"
  confirmation-bg: "#fff3d6"
  confirmation-ink: "#754400"
  confirmation-line: "#d6a33e"
typography:
  headline:
    fontSize: "34px"
    fontWeight: 750
    lineHeight: 1.35
  title:
    fontSize: "22px"
    lineHeight: 1.4
  body:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif'
    fontSize: "15px"
    lineHeight: 1.65
  action:
    fontSize: "18px"
    fontWeight: 700
rounded:
  field: "5px"
  button: "6px"
  panel: "9px"
spacing:
  panel: "24px"
  action: "14px 24px"
components:
  button-primary:
    backgroundColor: "{colors.blue}"
    textColor: "{colors.white}"
    rounded: "{rounded.button}"
    padding: "9px 16px"
  button-secondary:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.button}"
    padding: "9px 16px"
  formal-download:
    backgroundColor: "{colors.formal-orange}"
    textColor: "{colors.white}"
    rounded: "{rounded.button}"
    padding: "{spacing.action}"
  formal-download-hover:
    backgroundColor: "{colors.orange}"
  excel-download:
    backgroundColor: "{colors.excel}"
    textColor: "{colors.white}"
    rounded: "{rounded.button}"
    padding: "{spacing.action}"
  panel:
    backgroundColor: "{colors.white}"
    rounded: "{rounded.panel}"
    padding: "{spacing.panel}"
---

# Design System: 台中南區地區友好總會

## Overview

本檔記錄已出貨的全站多頁介面，取代原本僅限相關下載的紀錄。依使用者指定的南區男子部網站方向，保留總會 Banner、深藍導覽、青色識別線與白色工作面板，以清楚的中文標題及大操作入口服務桌面與手機使用者；不是另創品牌世界。

這是以程式實作與既有工作流程為依據的操作介面，沒有核准的視覺合成稿。首頁與各路由的內容策略記於 [多頁入口 brief](.impeccable/surfaces/index-html.md)；產品與資料約束見 PRODUCT.md。四張完成截圖與最終 ship 判定位於 `.impeccable/review/`。

**Key Characteristics:**
- 深藍框架、淺藍灰底、白色有邊線工作面板。
- 女子部粉色、相關下載暖橘、Excel 綠色，顏色對應服務或檔案操作。
- 中文操作文字優先，圖示輔助辨識，手機有展開選單與固定快捷列。

## Colors

主操作使用 blue，navy 支撐導覽，服務色只在對應功能內建立識別。frontmatter 為色值來源；下列說明用途。

### Primary
- **工作藍（blue）**：主要按鈕、日期、連結、選取的地區功能及輸入焦點。
- **導覽深藍（navy）與識別青（cyan）**：側欄背景、頂端細線及手機快捷列目前位置標記。

### Secondary
- **女子部玫瑰（rose、rose-action、rose-pale）**：女子部標題、服務名單、查詢與行事曆操作的局部粉色系。
- **下載暖橘（formal-orange、orange）**：文件下載按鈕、下載入口與其選取／hover 狀態；formal-border 界定下載按鈕，formal-disabled 表示產生中。
- **試算表綠（excel、excel-deep）**：Excel 下載及 hover。
- **金、綠、紅（gold、green、red）**：既有釘選／時間標記、完成／進度、危險動作；待確認資料使用 confirmation 三色並搭配文字提示。

### Neutral
- **正文墨色（ink）、輔助灰藍（muted）**：標題／正文與次要說明。
- **頁底（paper）、工作白（white）、細線（line）、淡藍（pale）**：區分頁面、面板、表格與標籤。

**The Service Color Rule.** 玫瑰色和暖橘色維持女子部與下載的對應，不擴大為全站主色。

## Typography

全站使用 frontmatter 的 body 系統中文字體堆疊；這是現有操作介面的文字選擇，不作新增品牌展示字體的承諾。標題粗細、中文可讀性與明確動詞形成層級，沒有另用裝飾字體。

- **頁標題**：headline；手機（760px 以下）為 29px。首頁標題桌面為 38px，1500px 以上為 42px，手機為 29px。
- **區段標題**：一般 h2 使用 title；首頁區段為 23px、手機 21px。
- **正文**：body；頁首說明可讀寬度上限 75ch，下載補充說明為 70ch。
- **操作**：主要首頁／下載操作使用 action；下載按鈕於 700px 以下改為 17px。桌面主導覽 16px，手機展開選單 14px，底部快捷標籤 12px。
- **日期與名單**：日期與下載摘要使用等寬數字，避免時間欄位跳動；輔助文字通常 12–14px。

## Layout

共用框架採左側黏附導覽與右側工作區，桌面側欄寬 250px，內容最大寬 1420px，內距 34px 40px 70px；1500px 以上水平內距為 48px。761–1150px 側欄為 220px，內容內距 28px 26px 60px。上方白色位置／雲端狀態列與內容分離。

760px 以下改為單欄：深藍品牌列與可展開的兩欄主選單，內容內距 22px 18px；底部保留 94px 加安全區，容納固定四項快捷列。快捷列最小高 66px，toast 與固定提交區向上避讓。既有表單在 700px 以下單欄，表格在各自容器內水平捲動；不是將整頁縮小。

地區功能導覽桌面四欄、手機兩欄兩列（間距 8px），保留圖示和完整標籤。返回按鈕與切換地區置於標題區：桌面標籤不換行，手機標籤在全寬選單上方。

面板和表單沿用約 18–28px 的內容節奏；地區卡片一般兩欄，1000px 以下一欄、1500px 以上三欄。下載面板最大寬 940px，四份文件垂直堆疊、相隔 24px；摘要桌面 100px 標籤欄加 12px 間隔，700px 以下改為單欄。

## Elevation & Depth

工作面板、卡片及導覽以底色、細邊線和選取色區分層級，靜態面板不加陰影。下載按鈕保留低陰影（`0 3px 7px #77340524`）；toast 以浮動陰影（`0 8px 35px #12253633`）跨於內容上方。

既有注意力提示由可見性觀察器啟動外框光暈（1.5 秒、三圈），離開可見區暫停；hover／focus／active／disabled 不再閃動。減少動態效果時停用光暈、下載位移及連結箭頭動態。這是既有操作提示，不延伸為全站持續動畫。

## Shapes

工作面板與地區卡片為輕圓角（panel）；按鈕及地區導覽使用 button，欄位與返回／選單控制使用 field。面板和大部分欄位以 1px 邊線界定；下載按鈕保留 2px 深色邊線。狀態小標籤為 4px 圓角，使用文字與底色雙重提示。

## Components

### Buttons

一般主操作為工作藍底白字，次要操作為白底墨色字，沿用 frontmatter 的 padding 與圓角。首頁地區入口桌面至少高 56px、手機全寬且至少高 54px。返回所有地區採白底藍字有邊線，至少高 44px；切換地區桌面至少高 46px、手機 48px。

鍵盤焦點使用清楚外框（3px、外距 3px），通常為金色，深藍側欄改為淺青；輸入欄焦點為藍色 2px。一般停用控制灰底灰字，下載產生中的按鈕保留較深灰棕與等待游標。

### Cards / Containers

白色面板使用 panel，細線邊界與 panel 內距，手機一般內距為 18px。地區卡片桌面內距 22px、手機 20px，hover 改變邊線；釘選以金色頂線及釘選文字表達。已結束場次卡片去彩度、入口停用，內容仍可讀。表格以淡色欄頭和列分隔線維持掃讀性。

### Inputs / Fields

欄位白底、灰藍邊線、field 圓角與 10px 12px 內距；標籤在上方並保持與輸入的關聯。文字區可垂直調整大小。姓名查詢輸入至少高 56px，字級 18px；待確認欄位使用確認色與較粗文字，不只改邊框。

### Chips / Status

狀態標籤以淡色底、較深同系字與短文字表達。待確認標籤有明確文字與細邊線；雲端狀態放在 topbar 右側，以綠色淡底標示就緒。勿把狀態色當作可點選按鈕的唯一辨識。

### Navigation

桌面主導覽為有實際網址的連結，搭配 21px 線性 SVG 圖示；至少高 54px，hover 深藍提亮，active 以淡青底與深字區分。女子部與下載保留各自選取色。手機展開控制至少高 44px，使用 aria-expanded、Escape 關閉與焦點返回；快捷列顯示首頁、地區工作區、執勤查詢及下載，以 aria-current 與頂端青線標示位置。

地區四項導覽也使用連結而非舊版 tab 按鈕；桌面至少高 60px、手機 57px，手機兩欄。切頁後焦點移至 h1，頁面頂端提供跳至主要內容連結。網址、未儲存提醒與工作流程詳見多頁 brief。

### Related downloads

保留正式沙推表、彩排沙推表、正式程序表、彩排檢討表四個面板。PDF 按鈕使用 formal-download，含 24px SVG、間距 10px、最小高 58px；hover 深橘、按下下移 1px，手機全寬。Excel 使用同一尺寸語言與綠色。各面板使用禮貌即時狀態播報，成功後保留粗體直接下載連結及備援說明；連結區可換行，焦點外距 4px。

**The Explicit Action Rule.** 開啟頁面或重新整理只載入介面與資料；寄送和文件產生必須由使用者明確操作觸發。文件細節與直接連結生命週期見 [下載功能 brief](.impeccable/surfaces/formal-sandplay.md)。

## Do's and Don'ts

### Do:
- Do 保留使用者提供的總會 Banner 與台中南區／2027 年度識別。
- Do 延續深藍框架、白色工作面板與服務色對應。
- Do 在手機保留兩欄地區導覽、清楚選單、底部快捷列及內容安全空間。
- Do 保留可見鍵盤焦點、文字狀態與減少動態效果處理。
- Do 保留明確下載操作、產生後直接連結及原有表單保護。

### Don't:
- Don't 將下載暖橘色或女子部粉色擴大為全站主色。
- Don't 為所有面板加上浮動陰影或持續光暈。
- Don't 在導覽、重整或背景同步時自動寄送或產生下載。
- Don't 把首頁的內容組成當成每個工作頁的固定版型。
