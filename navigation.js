/* Shared page addresses. Each entry also has a static HTML document for reloads and sharing. */
const ASSEMBLY_ROUTES={
 overview:{file:'index.html',label:'首頁'},
 districts:{file:'districts.html',label:'地區工作區'},
 mission:{file:'mission.html',label:'快速檢索投入使命'},
 duty:{file:'soka.html',label:'創價班執勤表'},
 'women-duty':{file:'women.html',label:'女子部服務執勤表'}
};
const DISTRICT_ROUTES={summary:{file:'district.html',label:'地區總覽'},meeting:{file:'records.html',label:'運營紀錄'},uploads:{file:'uploads.html',label:'幸福1+1稿件與PPT'},sandplay:{file:'downloads.html',label:'相關下載'}};
let navigationPosition=0,navigationRestoring=false,navigationReadingHistory=false;
function routeHref(p,name=selected,t='summary'){
 const route=p==='district'?DISTRICT_ROUTES[t]||DISTRICT_ROUTES.summary:ASSEMBLY_ROUTES[p]||ASSEMBLY_ROUTES.overview;
 const params=new URLSearchParams();
 if(p==='district')params.set('district',name);
 return route.file+(params.size?'?'+params:'');
}
function routeFromLocation(){
 const file=location.pathname.split('/').pop()||'index.html',params=new URLSearchParams(location.search);
 const name=SCHEDULE.some(s=>s.name===params.get('district'))?params.get('district'):selected;
 if(params.get('service')==='soka'&&params.get('calendar')==='apple')return {page:'duty',selected:name,tab:'summary'};
 for(const [key,r] of Object.entries(DISTRICT_ROUTES))if(r.file===file)return {page:'district',selected:name,tab:key};
 for(const [key,r] of Object.entries(ASSEMBLY_ROUTES))if(r.file===file)return {page:key,selected:name,tab:'summary'};
 return {page:'overview',selected:name,tab:'summary'};
}
function syncPageAddress(){
 if(navigationRestoring||navigationReadingHistory)return;
 // Retain an email calendar deep link until its roster has loaded and its dialog opens.
 const params=new URLSearchParams(location.search);
 if(params.get('service')==='soka'&&params.get('calendar')==='apple'&&!dutyReminderLinkOpened)return;
 const url=new URL(routeHref(page,selected,tab),location.href);
 const rootHome=page==='overview'&&location.pathname.endsWith('/')&&url.search===location.search;
 if(rootHome||url.pathname===location.pathname&&url.search===location.search)return;
 navigationPosition++;
 history.pushState({assemblyPage:true,position:navigationPosition},'',url.pathname+url.search);
}
function initializeNavigation(){
 const initial=routeFromLocation();page=initial.page;selected=initial.selected;tab=initial.tab;
 history.replaceState({assemblyPage:true,position:0},'',location.href);
 window.addEventListener('popstate',event=>{
  if(navigationRestoring){navigationRestoring=false;return}
  const nextPosition=event.state?.assemblyPage?event.state.position:0;
  if(cloudBusy||!discard()){
   if(cloudBusy)toast('正在送出資料，請等待完成後再離開。');
   const delta=navigationPosition-nextPosition;
   if(delta){navigationRestoring=true;history.go(delta)}else history.replaceState({assemblyPage:true,position:navigationPosition},'',routeHref(page,selected,tab));
   return;
  }
  const next=routeFromLocation();navigationPosition=nextPosition;
  page=next.page;selected=next.selected;tab=next.tab;editId=null;summaryRecordId=null;
  closeNavigationMenu();navigationReadingHistory=true;try{render()}finally{navigationReadingHistory=false}
  window.scrollTo({top:0,behavior:'instant'});focusPageHeading();
 });
 document.addEventListener('click',event=>{
  const anchor=event.target.closest('a[data-route]');
  if(!anchor||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  event.preventDefault();
  if(['duty','women-duty'].includes(anchor.dataset.route)&&anchor.dataset.resetDuty){dutyQuery='';dutyDistrict='';dutyBranch=''}
  go(anchor.dataset.route,anchor.dataset.district||selected,anchor.dataset.tab||'summary');
 });
 const toggle=document.querySelector('#menu-toggle'),nav=document.querySelector('#site-navigation');
 toggle.addEventListener('click',()=>{const open=toggle.getAttribute('aria-expanded')!=='true';toggle.setAttribute('aria-expanded',String(open));nav.classList.toggle('is-open',open)});
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&toggle.getAttribute('aria-expanded')==='true'){toggle.setAttribute('aria-expanded','false');nav.classList.remove('is-open');toggle.focus()}});
}
function closeNavigationMenu(){document.querySelector('#menu-toggle').setAttribute('aria-expanded','false');document.querySelector('#site-navigation').classList.remove('is-open')}
function focusPageHeading(){const heading=document.querySelector('#content h1');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true})}}
function updatePageShell(){
 const label=page==='district'?DISTRICT_ROUTES[tab].label:ASSEMBLY_ROUTES[page].label;
 document.title=(page==='district'?selected+'地區｜':'')+label+'｜2027 地區友好總會';
 document.body.dataset.page=page;document.body.dataset.section=tab;
 document.querySelectorAll('.nav a[data-route],.mobile-shortcuts a[data-route]').forEach(a=>{
  const parent=a.dataset.route==='districts'&&page==='district'&&tab!=='sandplay';
  const active=parent||a.dataset.route===page&&(page!=='district'||a.dataset.tab===tab);
  a.classList.toggle('active',active);if(active)a.setAttribute('aria-current',parent?'location':'page');else a.removeAttribute('aria-current');
  a.href=routeHref(a.dataset.route,selected,a.dataset.tab||'summary');
 });
 const crumb=document.querySelector('#page-location');crumb.textContent=page==='district'?selected+'地區 / '+label:label;
 syncPageAddress();
}
function routeLink(p,label,extra='',name=selected,t='summary'){
 return `<a href="${esc(routeHref(p,name,t))}" data-route="${p}" ${p==='district'?`data-district="${esc(name)}" data-tab="${t}"`:''} ${extra}>${label}</a>`;
}
function homePage(){
 const upcoming=SCHEDULE.filter(s=>!activityEnded(s)).slice().sort((a,b)=>timeMs(a.date,a.time)-timeMs(b.date,b.time)).slice(0,3);
 return `<section class="home-banner" aria-label="台中南區地區友好總會"><img src="assets/home-banner.jpg" alt="台中南區地區友好總會，台灣創價學會" width="4736" height="909" fetchpriority="high" decoding="async"></section>
 <section class="home-intro"><div><h1>地區友好總會</h1><p>找到你的地區，讓每一場準備都到位。</p></div>${routeLink('districts','選擇你的地區 '+tabIcon('M9 6l6 6-6 6'),'class="btn primary home-primary"')}</section>
 <section class="home-upcoming" aria-labelledby="upcoming-heading"><div class="section-heading"><h2 id="upcoming-heading">近期總會</h2>${routeLink('districts','查看全部地區 →')}</div>
 <div class="upcoming-list">${upcoming.length?upcoming.map(s=>`<article class="upcoming-event"><time datetime="${s.date}T${s.time}:00+08:00">${dateLabel(s.date)}<span>${s.time}</span></time><div><h3>${s.name}地區</h3><p>文化會堂</p><small>彩排 ${dateLabel(s.rehearsal)} ${s.rehearsalTime} · ${s.venue}</small></div>${routeLink('district','進入工作區 '+tabIcon('M9 6l6 6-6 6'),'class="event-link"',s.name)}</article>`).join(''):'<p class="empty">本年度各地區總會皆已舉辦完畢。</p>'}</div></section>
 <section class="home-functions" aria-labelledby="functions-heading"><h2 id="functions-heading">你想辦理什麼？</h2><div class="function-links">
 ${routeLink('mission',`<span><b>快速檢索投入使命</b><small>依姓名查詢各地區分工與執勤安排</small></span>${tabIcon('M10 18a8 8 0 1 0 0-16a8 8 0 1 0 0 16 M16 16l6 6')}`)}
 ${routeLink('duty',`<span><b>創價班執勤表</b><small>查看名單、彩排時間與加入行事曆</small></span>${tabIcon('M8 2v4 M16 2v4 M3 10h18 M3 5h18v16H3z')}`)}
 ${routeLink('women-duty',`<span><b>女子部服務執勤表</b><small>服務名單、負責人及執勤場次</small></span>${tabIcon('M8 2v4 M16 2v4 M3 10h18 M3 5h18v16H3z')}`,'class="women-link"')}
 ${routeLink('district',`<span><b>相關下載</b><small>依地區產生沙推表、程序表及檢討表</small></span>${tabIcon('M12 3v12 M7 10l5 5 5-5 M4 16v5h16v-5')}`,'class="downloads-link"',selected,'sandplay')}
 </div></section><p class="page-footnote">台中南區 · 2027 年度地區友好總會</p>`;
}
function missionPage(){return `<div class="head"><div><h1>快速檢索投入使命</h1><p class="muted">輸入姓名，即可查詢各地區已登錄的分工與執勤安排。</p></div></div><section class="panel mission-panel" aria-label="姓名查詢"><label class="field"><span>搜尋姓名</span><input id="staff-search" type="search" placeholder="輸入完整或部分姓名" autocomplete="off" value="${esc(staffQuery)}"></label><div id="staff-search-results" aria-live="polite"></div><p class="saved-note">查詢範圍：已儲存的工作分工、會議紀錄人員、創價班與女子部服務執勤表。</p></section>`}
