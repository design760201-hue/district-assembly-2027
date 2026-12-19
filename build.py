from pathlib import Path
p=Path(__file__).parent
version='20261219-welcome1'
js='\n'.join((p/name).read_text() for name in ['assembly-roster.js','cloud-client.js','sandplay-pdf.js','related-pdf.js','sandplay-excel.js','sandplay-download.js','navigation.js','app.js'])+'\ninitializeCloud();'
(p/'application.js').write_text(js)
icon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="{path}"/></svg>'
paths={
'overview':'M3 10l9-7 9 7v10H3z M9 20v-7h6v7',
'districts':'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
'mission':'M10 18a8 8 0 1 0 0-16a8 8 0 1 0 0 16 M16 16l6 6',
'duty':'M8 2v4 M16 2v4 M3 10h18 M3 5h18v16H3z',
'women-duty':'M8 2v4 M16 2v4 M3 10h18 M3 5h18v16H3z',
'district':'M12 3v12 M7 10l5 5 5-5 M4 16v5h16v-5'}
navs=[('overview','index.html','首頁'),('districts','districts.html','地區工作區'),('mission','mission.html','快速檢索投入使命'),('duty','soka.html','創價班執勤表'),('women-duty','women.html','女子部服務執勤表'),('district','downloads.html','相關下載')]
def link(k,file,label,mobile=False):
    attrs=' data-tab="sandplay"' if k=='district' else ''
    if k in ['duty','women-duty']:attrs+=' data-reset-duty="true"'
    return f'<a href="{file}" data-route="{k}"{attrs}>{icon.format(path=paths[k])}<span>{label}</span></a>'
nav=''.join(link(*item) for item in navs)
mobile=''.join(link(k,file,label,True) for k,file,label in [navs[0],navs[1],('duty','soka.html','執勤查詢'),navs[-1]])
contract='''<!-- THESIS: A concise assembly home leads to independently addressable work pages, following the user-approved South Men multipage reference.
OWN-WORLD: Retain the assembly banner; navy navigation, cyan identity, white work surfaces, rose women's service, orange downloads.
STORY: Find a district or assignment, complete the existing workflow, return without losing place or edits.
FIRST VIEWPORT: Shared navigation, wide assembly banner, one primary district entry and three upcoming formal assemblies. Mobile uses a disclosure menu and four bottom shortcuts.
FORM: User-pinned multipage portal reference overrides seed 1d80c324; code-led implementation of the existing working interface.
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance. -->'''
html='''<!doctype html>
<html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#17334e"><link rel="apple-touch-icon" sizes="180x180" href="sgi-icon-180.png"><link rel="icon" type="image/png" sizes="192x192" href="sgi-icon-192.png"><link rel="manifest" href="site.webmanifest"><meta name="apple-mobile-web-app-title" content="地區友好總會"><meta name="description" content="台中南區 2027 年度地區友好總會：場次查詢、運營紀錄、執勤安排與地區專屬文件下載。"><title>TITLE｜2027 地區友好總會</title><link rel="stylesheet" href="styles.css?v=VERSION"><script src="application.js?v=VERSION" defer></script></head>
<body>CONTRACT<a class="skip-link" href="#content">跳至主要內容</a><div class="shell"><aside class="sidebar"><div class="brand-row"><button type="button" class="brand-home" id="brand-home" aria-label="地區友好總會，回到首頁"><span class="brand">地區友好總會</span><span class="subbrand">台中南區 · 2027 年度</span></button><button type="button" class="menu-toggle" id="menu-toggle" aria-label="開啟或關閉主要選單" aria-controls="site-navigation" aria-expanded="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 6h16 M4 12h16 M4 18h16"/></svg><span>選單</span></button></div><nav class="nav" id="site-navigation" aria-label="主要功能">NAV</nav><div class="side-note"><b>異體同心 · 勇躍前進</b><p>晴爽、歡喜、無事故<br>全員出席、大勝利<br>異體同心、人才輩出</p></div></aside><main class="main"><header class="topbar"><span id="page-location">TITLE</span><span class="local" role="status">正在連接雲端</span></header><div class="content" id="content"></div></main></div><nav class="mobile-shortcuts" aria-label="手機快捷功能">MOBILE</nav><noscript><p class="notice">請啟用 JavaScript 以查詢雲端名單、填寫紀錄及產生下載文件。</p></noscript><div class="toast" id="toast" role="status" aria-live="polite" hidden></div></body></html>'''
html=html.replace('CONTRACT',contract).replace('VERSION',version).replace('NAV',nav).replace('MOBILE',mobile)
for file,title in [('index.html','首頁'),('districts.html','地區工作區'),('mission.html','快速檢索投入使命'),('soka.html','創價班執勤表'),('women.html','女子部服務執勤表'),('district.html','地區總覽'),('records.html','運營紀錄'),('uploads.html','幸福1+1稿件與PPT'),('downloads.html','相關下載')]:
    (p/file).write_text(html.replace('TITLE',title))
