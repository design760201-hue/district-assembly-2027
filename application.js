/* Approved personnel from the user supplied 12/03 overview; no historical records are mutated. */
(function(root){
'use strict';
const districts={"光興":{"guidance":"圈副總合長蔡清標","happiness":"陳書涵、林妍汝","experience":""},"德芳":{"guidance":"副總合壯年部長林文生","happiness":"","experience":"陳璇怡（婦人部）"},"宜昌":{"guidance":"區婦人部長許秀玲","happiness":"","experience":"徐國英（婦人部）"},"烏日":{"guidance":"圈婦人部長黃素萩","happiness":"","experience":"余淑寶（婦人部）"},"坪林":{"guidance":"區副婦人部長蔡麗淑","happiness":"","experience":"林晴薇（婦人部）"},"樹義":{"guidance":"區副婦人部長蘇麗華","happiness":"","experience":"吳聲樓（壯年部）"},"內新":{"guidance":"圈副婦人部長張美雲","happiness":"","experience":"黃凱琪（女子部）"},"明道":{"guidance":"區副婦人部長蔡春桂","happiness":"","experience":"許瓊方（婦人部）"},"永興":{"guidance":"區副婦人部長高友馨","happiness":"","experience":"王怡蓁（婦人部）"},"和平":{"guidance":"副區長吳永富","happiness":"菅原淳子、鐘譽","experience":""},"霧峰":{"guidance":"副圈長蘇建志","happiness":"","experience":"林淑芬（婦人部）"},"成功":{"guidance":"區副總合長周彥亨","happiness":"","experience":"呂映蓉（婦人部）"},"建成":{"guidance":"副區長郭境成","happiness":"","experience":"黃怡嘉"},"喀哩":{"guidance":"圈企劃長陳鴻賓","happiness":"施名芬、劉芸妘","experience":""},"塗城":{"guidance":"區副婦人部長許慧玲","happiness":"","experience":"余淑寶（婦人部）"},"大東":{"guidance":"本部婦人部長張美麗","happiness":"","experience":"林兆陽（男子部）"},"新坪":{"guidance":"副區長賴明旺","happiness":"","experience":"陳章傑（壯年部）"},"十九甲":{"guidance":"本部婦人部長戴秀珠","happiness":"","experience":"陳筠融（女子部）"},"樂業":{"guidance":"圈婦人部企劃長張雅舒","happiness":"王瀞逸、陳智恩","experience":""},"萬豐":{"guidance":"區副婦人部長黃潔芬","happiness":"","experience":"蔡小燕（婦人部）"},"健康":{"guidance":"本部總合長賴建忠","happiness":"張雅淯、曾筱葵","experience":""},"長億":{"guidance":"副區長吳榮國","happiness":"","experience":"蘇美慧（婦人部）"}},appliedAt="2026-12-03T15:01:58.199Z";
function get(name,directory){const source=directory?.districts?.[name]||{},fixed=districts[name];return fixed?{...source,...fixed,guidance:source.guidance||fixed.guidance,confirmedSource:'12/03版'}:source}
function display(name){const r=districts[name];if(!r)return '';return [...new Set([r.happiness,r.experience].filter(Boolean))].join('、')}
function happiness(name,current,latest,fallback){if(!districts[name])return fallback||'待確認';const edited=[current?.staffUpdatedAt,latest?.updatedAt].filter(Boolean).sort().at(-1)||'';return edited>appliedAt?(fallback||'待確認'):display(name)||'待確認'}
// Scope the correction to welcome-speaker fields; other ranks and names are unchanged.
function welcomeTitle(value){return String(value??'').replace(/地區\s*壯\s*(?:[、／/＆&暨及與和]\s*)?婦(?:人)?\s*部長/g,'地區部長／地區婦人部長').replace(/地區\s*壯年部長/g,'地區部長')}
function welcomeRow(row){return row?.role==='致歡迎詞'?{...row,person:welcomeTitle(row.person),notes:welcomeTitle(row.notes)}:row}
function welcomeStaff(staff){const out={...staff};for(const key of ['致歡迎詞','地區部長','地區婦人部長'])if(typeof out[key]==='string')out[key]=welcomeTitle(out[key]);return out}
root.AssemblyRoster={get,display,happiness,appliedAt,districts,welcomeTitle,welcomeRow,welcomeStaff};
})(typeof window==='undefined'?globalThis:window);

'use strict';
let cloudDirectory={districts:{}};
let cloudDuty={entries:[]};
let cloudWomenDuty={entries:[]};
let cloudTestMode=false,cloudEndpoint='',cloudConnected=false,cloudBusy=false,cloudError='',cloudBridge=null,cloudNonce='',cloudMetadata={districts:{}},cloudReady=null,cloudSyncAt='',cloudPollTimer=null;const cloudPending=new Map();let cloudOperation=null,cloudLoading=false;
function cloudEnabled(){return Boolean(cloudEndpoint)}
function cloudPanel(){if(!cloudEnabled())return '';return `<section class="cloud-panel ${cloudConnected?'connected':''}" aria-label="雲端上傳服務"><div><b>${cloudBusy?'正在上傳 Google 雲端…':cloudConnected?(cloudTestMode?'測試環境 · 已就緒':'自動上傳已就緒'):'正在連接雲端…'}</b><p>${cloudConnected?'確認送出後，自動產生 Word 並存入對應資料夾。':esc(cloudError||'正在準備上傳服務，無需輸入代碼。')}</p></div>${cloudError?'<button class="btn" id="cloud-refresh">重新連接</button>':''}</section>`}
function cloudCopy(html){if(!cloudConnected)return html;const pairs=[['可操作版本：資料只存於目前瀏覽器，尚未同步給其他人。請定期匯出備份。','已連接共用資料。送出後會自動產生 Word 並上傳指定的每週資料夾。'],['目前僅顯示此瀏覽器的紀錄','目前顯示總會共用雲端紀錄'],['尚未串接多人共用資料與雲端歸檔。這裡沒有紀錄，不代表其他幹部未回報；共用串接後才可用來催報。','資料來自共用雲端；切換週次查看各地區回報狀態。只有 Google 確認檔案建立成功的紀錄會顯示已歸檔。'],['目前儲存在此瀏覽器，尚未回傳每週雲端資料夾。','送出時自動產生 Word，並上傳本次運營資料夾。'],['資料夾會依運營週次切換。目前仍需自行上傳，儲存不代表雲端已收到。','資料夾會依運營週次切換。送出後請等待成功訊息；若失敗可保留內容重試。'],['儲存前會先顯示全部內容供確認；目前不會自動上傳雲端。','確認送出後，系統會產生 Word 並上傳；成功後顯示歸檔狀態。'],['確認送出後儲存在此瀏覽器，尚未與其他人共用。','確認後送至共用雲端。運營紀錄會自動產生 Word 並上傳。'],['此處用於紀錄狀態，尚未自動傳送資料至區。','確認後將更新共用雲端資料。'],['儲存運營紀錄','確認並送出運營紀錄'],['尚未串接','尚未歸檔'],['已連結「幸福1+1＆體驗稿件回傳區」。請開啟雲端資料夾手動上傳；下方保存功能只存於此瀏覽器，不會自動上傳。','上傳後會自動存入「幸福1+1＆體驗稿件回傳區」，並與各地區幹部共用。'],['保存稿件到此瀏覽器','上傳稿件至雲端'],['保存PPT到此瀏覽器','上傳PPT至雲端'],['檔案本體不包含在 JSON 紀錄備份中，請從各檔案列表個別下載備份。','雲端檔案本體不包含在 JSON 備份內，請從檔案連結下載。']];pairs.forEach(([a,b])=>html=html.split(a).join(b));return html}
function cloudDomain(origin){try{const u=new URL(origin);return u.protocol==='https:'&&(u.hostname==='script.google.com'||u.hostname.endsWith('.googleusercontent.com'))}catch{return false}}
window.addEventListener('message',e=>{const m=e.data;if(!cloudDomain(e.origin)||!m||m.channel!=='assembly-cloud'||m.nonce!==cloudNonce)return;if(m.ready){cloudBridge=e.source;if(cloudReady){cloudReady.resolve();cloudReady=null}return}const pending=cloudPending.get(m.id);if(!pending||e.source!==cloudBridge)return;clearTimeout(pending.timer);cloudPending.delete(m.id);m.ok?pending.resolve(m.data):pending.reject(Error(m.error||'雲端作業失敗'))});
function ensureCloudBridge(){if(cloudBridge)return Promise.resolve();if(cloudReady)return cloudReady.promise;cloudNonce=crypto.randomUUID();let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});cloudReady={promise,resolve,reject};const iframe=document.createElement('iframe');iframe.hidden=true;iframe.id='assembly-cloud-bridge';const url=new URL(cloudEndpoint);url.searchParams.set('client',location.origin);url.searchParams.set('nonce',cloudNonce);iframe.src=url.href;document.getElementById('assembly-cloud-bridge')?.remove();document.body.append(iframe);setTimeout(()=>{if(cloudReady){cloudReady.reject(Error('Google 雲端連線逾時，請重新連接。'));cloudReady=null;iframe.remove()}},30000);return promise}
async function cloudRequest(action,payload={}){await ensureCloudBridge();return new Promise((resolve,reject)=>{const id=crypto.randomUUID(),timer=setTimeout(()=>{cloudPending.delete(id);reject(Error('送出逾時，尚未確認是否完成。請使用原內容重試，系統會防止重複建立。'))},120000);cloudPending.set(id,{resolve,reject,timer});cloudBridge.postMessage({channel:'assembly-cloud',nonce:cloudNonce,id,request:JSON.parse(JSON.stringify({action,payload,public:true,test:cloudTestMode}))},'*')})}
function cloudApply(db){validate(db);removeRetiredTestRecord(db);state=db;cloudSyncAt=new Date().toLocaleTimeString('zh-TW',{timeZone:'Asia/Taipei'});try{sessionStorage.setItem(KEY+'-cloud-cache',JSON.stringify(db))}catch{}}
function cloudEditingView(){return page==='district'&&(tab==='meeting'||Boolean(document.querySelector('#content [data-upload]')))}
function cloudPreserveInput(){return dirty||cloudBusy||(typeof sandplayExportBusy!=='undefined'&&sandplayExportBusy)||cloudConnected&&cloudEditingView()||Boolean(document.querySelector('dialog[open]'))}
async function cloudLoad(silent=false){
  if(cloudBusy||cloudLoading||silent&&cloudConnected&&(dirty||cloudEditingView()))return;
  if(!silent&&dirty&&!discard())return;
  cloudLoading=true;
  try{
    const result=await cloudRequest('load');
    // Recheck after the network wait: the user may have begun typing or opened a form.
    const preserve=cloudPreserveInput(),firstConnection=!cloudConnected;
    if(!preserve){if(result.state)cloudApply(result.state);if(result.metadata)cloudMetadata=result.metadata}
    else if(firstConnection&&result.metadata)cloudMetadata=result.metadata;
    if(result.directory)cloudDirectory=result.directory;
    if(result.duty)cloudDuty=result.duty;
    if(result.womenDuty)cloudWomenDuty=result.womenDuty;
    cloudConnected=true;cloudError='';
    if(preserve){if(firstConnection){bindCloud();bindSubmissionReview()}else{const label=document.querySelector('.topbar .local');if(label)label.textContent='Google 雲端自動上傳'}return}
    dirty=false;
    if(['duty','women-duty'].includes(page)&&$('#duty-results')){renderDutyResults();bindCloud();openDutyReminderLink()}else render();
  }catch(e){
    cloudError=e.message;
    if(!silent&&!cloudPreserveInput()){cloudConnected=false;render()}
    else toast('共用資料暫時無法更新：'+e.message);
  }finally{cloudLoading=false}
}
function cloudBusyUi(value){cloudBusy=value;document.querySelectorAll('#meeting-form input,#meeting-form select,#meeting-form textarea,#counts-form input,#counts-form textarea,#tasks-form select,#tasks-form textarea').forEach(el=>{if(value){el.dataset.beforeUploadDisabled=String(el.disabled);el.disabled=true}else if(el.dataset.beforeUploadDisabled!==undefined){el.disabled=el.dataset.beforeUploadDisabled==='true';delete el.dataset.beforeUploadDisabled}});const whole=document.getElementById('submit-whole-report');if(whole){whole.disabled=value;whole.textContent=value?'正在送出全部資料…':'確認並送出全部資料'}const progress=document.getElementById('whole-report-status');if(progress)progress.textContent=value?'正在送出，請等待完成訊息':'本頁資料尚未送出';document.querySelectorAll('#content button[type="submit"]').forEach(b=>b.disabled=value);const b=document.getElementById('cloud-refresh');if(b)b.disabled=value;const status=document.querySelector('.cloud-panel b');if(status)status.textContent=value?'正在上傳 Google 雲端…':cloudConnected?(cloudTestMode?'測試環境 · 已就緒':'自動上傳已就緒'):'正在連接雲端…';window.onbeforeunload=value?()=>true:null}
async function blobBase64(blob){const bytes=new Uint8Array(await blob.arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(binary)}
function cloudSuccess(message,url){render();toast(message);if(url){const n=document.createElement('div');n.className='cloud-receipt';n.setAttribute('role','status');n.textContent='Word 已成功上傳至本次運營資料夾，填寫完成。';document.querySelector('.weekly-meeting')?.prepend(n)}}
function showMeetingSuccess(record,emailReceipt,sheetSync){
  const dialog=document.createElement('dialog');
  dialog.className='submission-review submission-success';
  dialog.setAttribute('aria-labelledby','submission-success-title');
  dialog.setAttribute('aria-describedby','submission-success-message');
  dialog.innerHTML=`<div class="review-heading"><h2 id="submission-success-title">運營紀錄已送出</h2><p>${esc(record.district)}地區 · ${esc(dateLabel(record.date))}</p></div><div class="success-content"><p id="submission-success-message">${record.statistics?'全部資料已儲存，Word 已存入雲端資料夾。':'Word 已存入雲端資料夾。'}</p>${sheetSync?`<p class="${sheetSync.status==='failed'?'notice':'saved-note'}" role="status">${sheetSync.status==='failed'?esc(sheetSync.message):sheetSync.status==='preserved'?'總表已更新；另有 '+Number(sheetSync.preserved)+' 格保留雲端表格原有內容。':sheetSync.status==='synced'?'程序擔當總表已同步更新。':''}</p>`:''}${emailReceipt?`<p class="${emailReceipt.status==='sent'?'saved-note':'notice'}" role="status">${emailReceipt.status==='sent'?'Word 副本已寄至 '+esc(emailReceipt.recipient)+'。':emailReceipt.status==='pending'?'Word 已上傳；Email 寄送狀態尚未確認，請先檢查信箱。':'Word 已上傳，但 Email 副本未寄出。'+esc(emailReceipt.message||'請稍後聯絡管理幹部協助。')}</p>`:''}<p class="muted">返回地區總覽，確認本次的人員分工、人數目標與運營內容。</p></div><div class="review-footer"><button type="button" class="btn primary" autofocus>返回地區總覽，查看本次資料</button></div>`;
  const returnToSummary=()=>{summaryRecordId=record.id;go('district',record.district,'summary');$('#summary-record-heading')?.focus()};
  dialog.onclose=()=>{dialog.remove();returnToSummary()};
  dialog.querySelector('button').onclick=()=>dialog.close();
  document.body.append(dialog);dialog.showModal();
}
async function cloudSaveMeeting(m){if(!cloudConnected){cloudError='請先連接共用雲端再送出';toast(cloudError+'，輸入內容已保留。');return}if(cloudBusy)return;cloudBusyUi(true);try{const normalized={...m};delete normalized.id;delete normalized.updatedAt;delete normalized.cloud;const fingerprint=JSON.stringify(normalized);if(!cloudOperation||cloudOperation.fingerprint!==fingerprint)cloudOperation={fingerprint,id:crypto.randomUUID()};const old=data(m.district).meetings.find(v=>sameWeeklyRecord(v,m));const result=await cloudRequest('submit',{record:m,requestId:cloudOperation.id,baseRevision:cloudMetadata.districts[m.district]?.meetings?.[m.date]??m.cloud?.revision??old?.cloud?.revision??0});const d=data(m.district),list=d.meetings.filter(v=>!(sameWeeklyRecord(v,m)));list.push(result.record);state.districts[m.district]={...d,meetings:list,updatedAt:result.record.updatedAt};state.revision=result.revision;const meta=cloudMetadata.districts[m.district]||{meetings:{}};meta.meetings[m.date]=result.record.cloud.revision;meta.updatedAt=result.record.updatedAt;cloudMetadata.districts[m.district]=meta;cloudKeepLocal();editId=result.record.id;dirty=false;cloudOperation=null;cloudSuccess('Word 已成功上傳');showMeetingSuccess(result.record,null,result.sheetSync)}catch(e){toast('上傳未完成：'+e.message);cloudError=e.message}finally{cloudBusyUi(false)}}
async function cloudSaveWholeReport(initial){
  if(!cloudConnected||cloudBusy)return;
  let packet=structuredClone(initial);const comparable={...packet.record};delete comparable.id;delete comparable.updatedAt;delete comparable.cloud;const fingerprint=JSON.stringify({record:comparable,change:packet.change,recipientEmail:packet.recipientEmail||''});
  if(!cloudOperation||cloudOperation.fingerprint!==fingerprint)cloudOperation={fingerprint,id:crypto.randomUUID()};
  cloudBusyUi(true);
  try{
    for(let attempt=0;attempt<5;attempt++){
      const result=await cloudRequest('submitBundle',{...packet,requestId:cloudOperation.id});
      if(result.conflict){cloudBusyUi(false);const merged=await resolveReportConflict(result);if(!merged){toast('尚未送出，你的輸入仍保留。');return}packet={...merged,recipientEmail:packet.recipientEmail,record:{...packet.record,...merged.record},baseRecord:result.baseRecord,baseChange:result.baseChange};cloudBusyUi(true);continue}
      const name=result.record.district,d=data(name),list=d.meetings.filter(v=>!(sameWeeklyRecord(v,result.record)));list.push(result.record);
      state.districts[name]={...d,...result.change,meetings:list,updatedAt:result.updatedAt,countsUpdatedAt:result.record.updatedAt};state.revision=result.revision;
      const meta=cloudMetadata.districts[name]||{meetings:{}};meta.meetings[result.record.date]=result.record.cloud.revision;meta.updatedAt=result.updatedAt;cloudMetadata.districts[name]=meta;
      cloudKeepLocal();editId=result.record.id;dirty=false;cloudError='';cloudOperation=null;cloudSuccess('全部資料已送出，Word 已上傳');showMeetingSuccess(result.record,result.emailReceipt,result.sheetSync);return;
    }
    toast('同地區持續有人更新，尚未送出；你的輸入仍保留，請稍後重試。');
  }catch(e){cloudError=e.message;toast(/CONFLICT/.test(e.message)?'同地區資料已更新，尚未送出。你的輸入仍保留，請重試核對。':'全部資料尚未送出：'+e.message+'；你的輸入仍保留。')}
  finally{cloudBusyUi(false)}
}

async function cloudPatch(change){if(!cloudConnected){toast('請先連接共用雲端再送出');return}if(cloudBusy)return;cloudBusyUi(true);try{const name=selected,result=await cloudRequest('patch',{district:name,change,baseUpdatedAt:cloudMetadata.districts[name]?.updatedAt||''});state.districts[name]={...data(name),...result.change,updatedAt:result.updatedAt};cloudMetadata.districts[name]={...(cloudMetadata.districts[name]||{meetings:{}}),updatedAt:result.updatedAt};state.revision=result.revision;cloudKeepLocal();dirty=false;cloudSuccess('已更新共用資料')}catch(e){toast('儲存失敗：'+e.message)}finally{cloudBusyUi(false)}}
async function cloudConfirm(name,id,by){if(!cloudConnected||cloudBusy)return;cloudBusyUi(true);try{const m=data(name).meetings.find(v=>v.id===id);const result=await cloudRequest('confirm',{district:name,id,by,baseRevision:m.cloud.revision});state.districts[name]=result.district;state.revision=result.revision;dirty=false;cloudSuccess('已更新內容確認狀態')}catch(e){toast('確認失敗：'+e.message)}finally{cloudBusyUi(false)}}
function cloudAttachmentHtml(d,type){return (d.attachments||[]).filter(v=>v.type===type).map(v=>`<article class="uploaded-file"><strong>${esc(v.name)}</strong><small>${esc(new Date(v.uploadedAt).toLocaleString('zh-TW'))}</small><p>${esc(v.description||'')}</p><span class="tag">已上傳至共用雲端</span></article>`).join('')||'<div class="empty">尚無雲端檔案。</div>'}
function bindCloud(){const label=document.querySelector('.topbar .local');if(label)label.textContent=cloudConnected?'Google 雲端自動上傳':'正在連接雲端';const refresh=$('#cloud-refresh');if(refresh)refresh.onclick=()=>cloudLoad();if(!cloudConnected){if(cloudEnabled())document.querySelectorAll('#content form:not(#cloud-connect-form) input,#content form:not(#cloud-connect-form) textarea,#content form:not(#cloud-connect-form) select,#content form:not(#cloud-connect-form) button').forEach(el=>el.disabled=true);return}document.querySelectorAll('[data-upload]').forEach(f=>{f.onsubmit=async e=>{e.preventDefault();if(cloudBusy)return;const file=f.elements.file.files[0];if(!file||!file.size)return;if(file.size>25*1024*1024){toast('檔案超過25 MB');return}const name=selected,key=[name,f.dataset.upload,file.name,file.size,file.lastModified].join('|');if(!f.cloudOperation||f.cloudOperation.key!==key)f.cloudOperation={key,id:crypto.randomUUID()};cloudBusyUi(true);try{const result=await cloudRequest('attachment',{district:name,type:f.dataset.upload,name:file.name,mime:file.type,description:f.elements.description.value,content:await blobBase64(file),requestId:f.cloudOperation.id});const d=data(name);state.districts[name]={...d,attachments:[...(d.attachments||[]).filter(a=>a.id!==result.attachment.id),result.attachment],updatedAt:result.updatedAt};cloudMetadata.districts[name]={...(cloudMetadata.districts[name]||{meetings:{}}),updatedAt:result.updatedAt};cloudKeepLocal();dirty=false;cloudSuccess('檔案已成功上傳至共用雲端')}catch(err){toast('上傳失敗：'+err.message)}finally{cloudBusyUi(false)}}});for(const type of ['manuscript','ppt']){const el=$('#files-'+type);if(el)el.innerHTML=cloudAttachmentHtml(data(),type)}}
async function initializeCloud(){try{const res=await fetch('cloud-config.json',{cache:'no-store'});if(!res.ok)return;const cfg=await res.json();if(!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(cfg.endpoint||''))return;cloudEndpoint=cfg.endpoint;cloudTestMode=cfg.testMode===true;try{localStorage.removeItem(KEY+'-cloud-code');sessionStorage.removeItem(KEY+'-cloud-code')}catch{}if(!dirty)render();await cloudLoad(true);cloudPollTimer=setInterval(()=>{if(cloudConnected&&!cloudBusy&&!dirty&&!document.hidden)cloudLoad(true)},60000)}catch(e){cloudError=e.message}}

function cloudBackup(){return `<h1>備份與匯出</h1><section class="panel"><h2>下載共用資料備份</h2><p>下載目前已讀取的各地區運營紀錄、人員、人數與籌備狀態。Word 與稿件本體由系統保存於雲端，不包含在此備份內。</p><div class="actions"><button class="btn primary" id="export-json">匯出完整備份</button><button class="btn" id="export-csv">匯出人數統計 CSV</button></div></section><section class="panel"><h2>儲存與同步</h2><p>送出運營紀錄後，系統會自動產生 Word 並歸檔。看到成功訊息才代表 Google 已收到。</p><p>共用資料會每分鐘重新讀取；有尚未送出的輸入時暫停更新，以保留正在填寫的內容。</p><p>個人釘選仍保存在各自的裝置，填寫與上傳不需代碼。</p></section>`}

function cloudKeepLocal(){try{localStorage.setItem(KEY,JSON.stringify(state))}catch{}}

/* Formal sandplay PDF: local, read-only rendering of the supplied three time-slot grids. */
(function (root) {
  'use strict';
  const clean = value => String(value ?? '').trim();
  const pending = value => !clean(value) || /待確認|待確|暫定|待討論|待定|未填寫|未確認|協議安排|依.*確認/.test(clean(value));
  const person = value => clean(value) || '待確認';
  const unique = values => [...new Set(values.map(clean).filter(Boolean))].join('、');
  function slot(time) {
    const known = {'09:30': ['morning', '早上場'], '14:00': ['afternoon', '下午場'], '19:50': ['evening', '晚上場']};
    if (!known[time]) throw Error('本場次時間尚無對應範本，請聯絡管理幹部確認。');
    return {key: known[time][0], label: known[time][1]};
  }
  function model(schedule, current, latest, directory, duty, womenDuty, readAt) {
    const staff = current.staff || {}, roster = root.AssemblyRoster?root.AssemblyRoster.get(schedule.name,directory):(directory?.districts?.[schedule.name] || {});
    const program = latest?.weekly?.program || [];
    // Respect the same precedence as the district overview, including a newer staff edit.
    const weeklyWins = latest && (latest.updatedAt || '') > (current.staffUpdatedAt || '');
    const programPerson = (role, index, ...keys) => {
      const entry = program.find(v => v.role === role) || (!program[index]?.role?program[index]:null);
      if (weeklyWins && entry) return person(entry.person);
      return person(keys.map(k => staff[k]).find(v => clean(v)));
    };
    const service = entries => (entries || []).find(v => v.district === schedule.name);
    const giftService=service(womenDuty?.entries);
    const montage = clean(staff['地區活動剪影']);
    const playback = person(staff['筆電音控'] || staff['電腦播放']);
    const people = {
      montageTeam: montage ? '剪影製作：' + montage + '\nPPT 播放：' + playback : '',
      control: person(staff['場控']), cue: person(staff['催場']), sound: person(staff['金城會音效']),
      computer: person(staff['電腦播放'] || staff['筆電音控']),
      women: person(service(womenDuty?.entries)?.leader || staff['頒贈禮物引導']),
      soka: person(service(duty?.entries)?.leader || staff['創價班負責人']),
      general: unique([staff['報到處負責人'] && '報到：' + staff['報到處負責人'], staff['庶務負責人'] && '庶務：' + staff['庶務負責人'], staff['場務負責人（壯）'] && '場務：' + staff['場務負責人（壯）']]) || '待確認',
      service: person(staff['服務組負責人']), beauty: person(staff['美化負責人']),
      stage: person(staff['場務負責人（壯）']), transport: person(staff['輸送負責人']),
      host: programPerson('司儀', 0, '程序司儀') === '待確認' ? person(unique([staff['司儀（男）'],staff['司儀（女）']])) : programPerson('司儀', 0, '程序司儀'),
      welcome: weeklyWins ? programPerson('致歡迎詞', 1, '地區部長', '致歡迎詞') : person(staff['致歡迎詞'] || unique([staff['地區部長'],staff['地區婦人部長']])),
      future: person(staff['未來部負責人']), gifts: person(giftService?.leader || staff['頒贈禮物引導']), giftMembers: unique(giftService?.members || []),
      spotlight: programPerson('地區聚光燈',7,'地區聚光燈負責人'), guidance: person(roster.guidance || staff['指導幹部']),
      awarder: person(staff['頒獎前輩'] || staff['頒贈禮物前輩']),
      photo: person(staff['攝影人員']), farewell: programPerson('歡迎、歡送式', 5, '歡迎、歡送式'),
      chant: person(roster.guidance || staff['指導幹部']),
      happiness: root.AssemblyRoster?root.AssemblyRoster.happiness(schedule.name,current,latest,programPerson('幸福1+1／體驗',3,'幸福1+1／體驗發表人')):'待定稿（暫不帶入提報人選）'
    };
    const columns = {9: 'control', 10: 'cue', 12: 'sound', 13: 'computer', 14: 'women', 15: 'soka', 16: 'general', 17: 'service', 18: 'beauty', 19: 'stage', 20: 'transport'};
    if(root.AssemblyRoster?.welcomeTitle)people.welcome=root.AssemblyRoster.welcomeTitle(people.welcome);
    return {schedule: {...schedule}, slot: slot(schedule.time), people, columns, readAt: readAt || new Date().toISOString(), sourceDate: latest?.date || '', pending: Object.entries(people).filter(([,v]) => pending(v)).map(([k]) => k)};
  }
  function cellText(cell, m) {
    if (cell.col === 1 && cell.row >= 6) { const order = [6,7,8,9,11,13,15,17,19,21,22,24,26,28,30,32].indexOf(cell.row); if (order >= 0) return String(order+1); }
    if (cell.row === 5 && m.columns[cell.col]) return m.people[m.columns[cell.col]];
    let text = cell.text;
    const p = m.people;
    if (cell.col === 6) {
      const role = {8: p.montageTeam, 9: p.chant,26: p.chant,11: p.host, 13: p.future, 15: p.welcome, 17: p.gifts, 21: p.spotlight, 22: p.happiness, 24: p.guidance, 28: p.photo, 30: p.farewell}[cell.row];
      if (role) text = text.replace(/\s+V$/, '') + '\n' + role;
    }
    return text
      .replace(/指導前輩\(職稱[+＋]姓名\)/g, '指導前輩（' + p.guidance + '）')
      .replace(/前輩\(職稱[+＋]姓名\)/g, '前輩（' + p.awarder + '）')
      .replace(/地區聚光燈\(擔當者\)/g, '地區聚光燈（' + p.spotlight + '）')
      .replace(/地區壯婦部長|地區部長／地區婦人部長/g, '致歡迎詞擔當（' + p.welcome + '）')
      .replace(/地區部長&地區婦人部長/g, '致歡迎詞擔當（' + p.welcome + '）')
      .replace(/體驗擔當人員_+/g, '體驗擔當人員（'+p.happiness+'）')
      .replace(/攝影人員準備/g, '攝影人員（' + p.photo + '）準備')
      .replace(/_+組/g, '待確認組').replace(/_+/g, '待確認')
      .replace(/[ \t]{2,}/g, ' ').trim();
  }
  function wrap(text, width, size, font, cache) {
    const result = [];
    for (const paragraph of String(text).split('\n')) {
      let line = '', length = 0;
      for (const char of Array.from(paragraph)) {
        if (!cache.has(char)) cache.set(char, font.widthOfTextAtSize(char, 1));
        const next = cache.get(char) * size;
        if (line && length + next > width) {result.push(line); line = ''; length = 0;}
        line += char; length += next;
      }
      result.push(line);
    }
    return result;
  }
  async function createPdf(m, grids, fontBytes, PDFLib, fontkit) {
    const {PDFDocument, rgb} = PDFLib;
    const pdf = await PDFDocument.create();
    pdf.registerFontkit(fontkit);
    const font = await pdf.embedFont(fontBytes, {subset: true});
    const glyphs = new Set(font.getCharacterSet());
    const grid = grids[m.slot.key];
    if (!grid?.cells?.length) throw Error('沙推表範本不完整，請重新下載。');
    const texts = grid.cells.map(c => cellText(c, m));
    const date = m.schedule.date.replaceAll('-', '/'), rehearse = m.schedule.rehearsal.replaceAll('-', '/');
    const subtitle = '正式：' + date + ' ' + m.schedule.time + ' 文化會堂　／　彩排：' + rehearse + ' ' + m.schedule.rehearsalTime + ' ' + m.schedule.venue;
    const stamp = new Date(m.readAt).toLocaleString('zh-TW', {timeZone: 'Asia/Taipei', hour12: false});
    const heading = '2027 ' + m.schedule.name + '地區友好總會｜正式沙推表・' + m.slot.label;
    const footer = '姓名依網站已儲存分工與執勤表套入；待確認項目請於現場確認。幸福1+1/體驗依12/03版及後續已儲存安排。';
    for (const c of Array.from(texts.join('') + subtitle + heading + footer + stamp + '正面背面資料讀取第頁0123456789 / A3 橫式雙面短邊翻頁')) {
      if (c.codePointAt(0) > 31 && !glyphs.has(c.codePointAt(0))) throw Error('字型尚未支援姓名中的「' + c + '」，請聯絡管理幹部協助。');
    }
    const width = 1190.551181, height = 841.889764, margin = 14.173228;
    const base = [18,34,8,34,28,8,62,18,80,24,58,90,94,75,90,65,75,65,55,76];
    const ratio = (width - margin * 2) / base.reduce((a,b) => a+b, 0);
    const widths = base.map(v => v * ratio), xs = [margin]; widths.forEach(v => xs.push(xs.at(-1) + v));
    const pages = [Array.from({length: 17}, (_,i) => i+4), [4,5,...Array.from({length: 13}, (_,i) => i+21)]];
    const cache = new Map(); let minimumFontSize = Infinity;
    for (let n = 0; n < pages.length; n++) {
      const rows = pages[n], cells = grid.cells.filter(c => rows.includes(c.row));
      let size = 8.6, layout;
      for (; size >= 7.2; size -= .2) {
        const heights = Object.fromEntries(rows.map(r => [r, r <= 5 ? 25 : 19]));
        const fitted = cells.map(c => {
          const text = cellText(c,m), w = widths.slice(c.col-1,c.col-1+c.colspan).reduce((a,b) => a+b,0);
          const lines = wrap(text, w-7, size, font, cache);
          return {...c, text, lines, w, need: lines.length * size * 1.34 + 8};
        });
        // Grow short rows first, then merged spans, keeping every instruction intact.
        fitted.sort((a,b) => a.rowspan-b.rowspan).forEach(c => {
          const span = rows.filter(r => r >= c.row && r < c.row+c.rowspan);
          const have = span.reduce((sum,r) => sum+heights[r],0);
          if (c.need > have) span.forEach(r => heights[r] += (c.need-have)/span.length);
        });
        const total = Object.values(heights).reduce((a,b) => a+b,0), available = height-margin-78;
        if (total <= available) {
          const surplus = (available-total)/(rows.length-2);
          rows.filter(r => r>5).forEach(r => heights[r] += surplus);
          layout = {heights, fitted}; break;
        }
      }
      if (!layout) throw Error('部分填寫內容過長，兩頁 A3 無法清楚容納，請縮短人員欄位的說明後再下載。');
      minimumFontSize = Math.min(minimumFontSize,size);
      const page = pdf.addPage([width,height]);
      page.drawText(heading, {x: margin, y: height-29, size: 17, font});
      page.drawText((n ? '背面' : '正面') + '　' + (n+1) + ' / 2', {x: width-110, y: height-28, size: 11, font});
      page.drawText(subtitle, {x: margin, y: height-47, size: 10, font});
      page.drawText('資料讀取：' + stamp + (m.sourceDate ? '　最近運營紀錄：' + m.sourceDate : '') + '　｜　A3 橫式・雙面短邊翻頁', {x: margin, y: height-63, size: 8.4, font});
      const tops = {}; let y = height-73; rows.forEach(r => {tops[r]=y; y-=layout.heights[r];});
      for (const c of layout.fitted) {
        const h = rows.filter(r => r>=c.row && r<c.row+c.rowspan).reduce((sum,r) => sum+layout.heights[r],0);
        const x = xs[c.col-1], bottom = tops[c.row]-h;
        const fill = c.row <= 5 ? rgb(.91,.92,.93) : pending(c.text) ? rgb(1,.98,.91) : rgb(1,1,1);
        page.drawRectangle({x, y: bottom, width: c.w, height: h, color: fill, borderWidth: .45, borderColor: rgb(.22,.22,.22)});
        const centered = c.row<=5 || c.col<=8;
        let lineY = centered ? bottom+(h+c.lines.length*size*1.34)/2-size : tops[c.row]-5-size;
        for (const line of c.lines) {
          const lineWidth = font.widthOfTextAtSize(line,size);
          page.drawText(line, {x: centered ? x+(c.w-lineWidth)/2 : x+3.5, y: lineY, size, font, color: rgb(.06,.06,.06)});
          lineY -= size*1.34;
        }
      }
      page.drawText(footer, {x: margin, y: 8, size: 7.2, font, color: rgb(.3,.3,.3)});
    }
    pdf.setTitle(m.schedule.name+'地區正式沙推表 - '+m.slot.label);
    pdf.setSubject('A3 橫式，兩頁，雙面短邊翻頁');
    pdf.setAuthor('台中南區地區友好總會');
    // Request actual-size, correct tray and landscape duplex. Printer support still governs printing.
    const preferences = pdf.catalog.getOrCreateViewerPreferences();
    preferences.setPrintScaling(PDFLib.PrintScaling.None);
    preferences.setDuplex(PDFLib.Duplex.DuplexFlipShortEdge);
    preferences.setPickTrayByPDFSize(true);
    return {bytes: await pdf.save(), minimumFontSize, filename: m.schedule.name+'地區-'+m.schedule.date+'-'+m.slot.label+'-正式沙推表-A3雙面.pdf'};
  }
  root.AssemblySandplay = {slot, model, cellText, createPdf};
})(typeof window === 'undefined' ? globalThis : window);

/* Independent rehearsal, formal-program and rehearsal-review PDFs from the supplied workbook. */
(function(root){
'use strict';
const names={rehearsal:'彩排沙推表',program:'正式程序表',review:'彩排檢討表'};
const text=v=>String(v??'').trim();
const person=v=>text(v)||'待確認';
function minute(value){if(!/^\d{2}:\d{2}$/.test(value))throw Error('場次時間尚未確認');const [h,m]=value.split(':').map(Number);if(h>23||m>59)throw Error('場次時間不符');return h*60+m}
function clock(n){n=((n%1440)+1440)%1440;return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')}
function spec(kind,m,grid){
 if(!names[kind]||!grid)throw Error('下載文件類型不符');
 const schedule=m.schedule,formal=kind==='program';
 const first=formal?minute(schedule.time)-30:minute(schedule.rehearsalTime);
 let cursor=first;const times=(grid.durations||[]).map(duration=>{if(!Number.isInteger(duration)||duration<0)throw Error('程序分鐘數不符');const start=cursor;cursor+=duration;return {start:clock(start),end:clock(cursor),duration}});
 return {kind,title:names[kind],date:formal?schedule.date:schedule.rehearsal,time:formal?schedule.time:schedule.rehearsalTime,venue:formal?'文化會堂':schedule.venue,times,total:cursor-first};
}
function extraPeople(current){const s=current?.staff||{};return {maleLead:person(s['地區男子部長']),chant:person(s['唱導人員']||s['唱導者']||s['唱導']),rehearsalGuidance:person(s['彩排總結幹部']||s['彩排指導幹部'])}}
function giftTeam(p){return ['引導：'+p.gifts,p.giftMembers&&'服務人員：'+p.giftMembers,p.awarder&&p.awarder!=='待確認'&&'頒獎前輩：'+p.awarder].filter(Boolean).join('\n')}
function cellText(kind,c,m,info,extra){
 const p=m.people,e={...(extra||extraPeople({})),...(p.chant?{chant:p.chant}:{})},r=c.row,col=c.col;
 if(kind==='program'){
  const t=info.times[r-4];if(t){if(col===1)return r===4?'':String(r-4);if(col===4)return t.start;if(col===6)return t.end;if(col===7)return String(t.duration)+' 分';if(col===8)return ({4:p.montageTeam||p.computer,5:e.chant,6:p.host,7:p.future,8:p.welcome,9:giftTeam(p),10:p.sound,11:p.spotlight,12:p.happiness,13:p.guidance,14:e.chant,15:p.photo,16:p.farewell})[r]}
 }
 if(kind==='review'){
  if(r>=6&&col===1)return String(r-5);
  if(r>=6&&r<=13&&col===3)return ({6:p.future,7:p.happiness,8:p.welcome,9:giftTeam(p),10:p.sound,11:p.spotlight,12:p.host,13:e.rehearsalGuidance})[r];
  if(r===3&&col===1)return p.montageTeam?c.text+'\n'+p.montageTeam.replace('\n','　'):c.text;
 }
 if(kind==='rehearsal'){
  if(r===3){if(col===9)return '擔當者';if(col===10)return '音效：'+p.sound;if(col===11)return '創價班：'+p.soka;if(col===12)return '催場：'+p.cue}
  const t=info.times[r-4];
  if(t){if(col===2)return t.start;if(col===4)return t.end;if(col===5)return String(t.duration);if(col===9){
    const roles={4:'各工作組負責人（見表頭）'+(p.montageTeam?'\n'+p.montageTeam:''),5:e.chant,6:e.maleLead,7:'未來部：'+p.future+'\n禮物引導：'+p.gifts+'\n聚光燈：'+p.spotlight+'\n'+p.happiness+'\n歡迎詞：'+p.welcome,8:e.chant,9:p.host,10:p.future,11:p.welcome,12:giftTeam(p),13:p.sound,14:p.spotlight,15:p.happiness,16:e.rehearsalGuidance,17:e.chant,18:'攝影：'+p.photo+'\n地區男子部長：'+e.maleLead+'\n說明預計要喊的口號和手勢'};
    if(r!==19)return roles[r]||'待確認';
  }}
  if(r===20){if(col===5)return String(info.total);if(col===11)return '電腦操作：'+p.computer;if(col===12)return '道搬：'+p.stage}
  return c.text.replace(/地區男子部長/g,'地區男子部長（'+e.maleLead+'）').replace(/催致歡迎詞人員待命/g,'催致歡迎詞（'+p.welcome+'）待命').replace(/確認輕鬆時間擔任者就位/g,'確認地區聚光燈擔當（'+p.spotlight+'）就位').replace(/確認【幸福1\+1】體驗發表者就位/g,'確認【幸福1+1】體驗發表者（'+p.happiness+'）就位').replace(/確認【總結前輩】發表者就位/g,'確認【總結前輩】（'+e.rehearsalGuidance+'）就位');
 }
 return c.text;
}
function wrap(value,width,size,font,cache){const lines=[];for(const para of String(value).split('\n')){let line='',w=0;for(const char of para){if(!cache.has(char))cache.set(char,font.widthOfTextAtSize(char,1));const next=cache.get(char)*size;if(line&&w+next>width){lines.push(line);line='';w=0}line+=char;w+=next}lines.push(line)}return lines}
async function createPdf(kind,m,grids,fontBytes,PDFLib,fontkit,current){
 const grid=grids[kind],info=spec(kind,m,grid),e=extraPeople(current),{PDFDocument,rgb}=PDFLib;
 // Full static font avoids missing-glyph subset rendering in the new sparse grids.
 const pdf=await PDFDocument.create();pdf.registerFontkit(fontkit);const font=await pdf.embedFont(fontBytes,{subset:false});
 const rehearsal=kind==='rehearsal',width=rehearsal?1190.551181:595.275591,height=841.889764,margin=rehearsal?14.173228:22.677165;
 const base=rehearsal?[6,40,8,40,26,20,45,45,145,140,125,125]:kind==='program'?[22,80,115,42,10,42,42,110]:[22,72,94,46,58,58,152];
 const scale=(width-2*margin)/base.reduce((a,b)=>a+b,0),widths=base.map(v=>v*scale),xs=[margin];widths.forEach(v=>xs.push(xs.at(-1)+v));
 const cells=grid.cells.map(c=>({...c,text:cellText(kind,c,m,info,e)}));
 const title='2027 '+m.schedule.name+'地區友好總會｜'+info.title;
 const date=info.date.replaceAll('-','/');
 const subtitle=(kind==='program'?'正式總會：':'彩排：')+date+' '+info.time+'　'+info.venue;
 const note=kind==='rehearsal'?'時間由網站彩排時段起點（集合準備）依範本分鐘數推算；共 '+info.total+' 分鐘。':kind==='program'?'時間依正式場次推算；歡迎進場為正式開始前 30 分鐘。':'請於現場填寫計時與檢討建議。';
 const stamp='資料讀取：'+new Date(m.readAt).toLocaleString('zh-TW',{timeZone:'Asia/Taipei',hour12:false});
 const footer='未登錄的擔當者顯示待確認；幸福1+1/體驗依12/03版一覽表及後續已儲存安排。';
 const glyphs=new Set(font.getCharacterSet());for(const char of title+subtitle+note+stamp+footer+cells.map(c=>c.text).join(''))if(char.codePointAt(0)>31&&!glyphs.has(char.codePointAt(0)))throw Error('字型尚未支援「'+char+'」，請聯絡管理幹部。');
 const rows=Array.from({length:grid.lastRow-grid.firstRow+1},(_,i)=>grid.firstRow+i),cache=new Map();let layout,size;
 const startSize=rehearsal?10.6:11.2,minSize=9.0;
 for(size=startSize;size>=minSize-.01;size-=.2){
  const heights=Object.fromEntries(rows.map(r=>[r,kind==='review'&&r>=6?48:kind==='program'&&r>=4?36:24]));
  const fit=cells.map(c=>{const w=widths.slice(c.col-1,c.col-1+c.colspan).reduce((a,b)=>a+b,0),lines=wrap(c.text,w-9,size,font,cache);return {...c,w,lines,need:lines.length*size*1.34+10}});
  fit.sort((a,b)=>a.rowspan-b.rowspan).forEach(c=>{const span=rows.filter(r=>r>=c.row&&r<c.row+c.rowspan),have=span.reduce((a,r)=>a+heights[r],0);if(c.need>have)span.forEach(r=>heights[r]+=(c.need-have)/span.length)});
  const available=height-margin-94,total=Object.values(heights).reduce((a,b)=>a+b,0);
  if(total<=available){const grow=(available-total)/rows.length;rows.forEach(r=>heights[r]+=grow);layout={heights,fit};break}
 }
 if(!layout)throw Error('人員或說明內容過長，請縮短欄位說明後重試，以免列印文字過小。');
 const page=pdf.addPage([width,height]);page.drawText(title,{x:margin,y:height-30,size:rehearsal?17:14,font});page.drawText(subtitle,{x:margin,y:height-48,size:10,font});
 page.drawText(note,{x:margin,y:height-64,size:rehearsal?9.5:8.6,font});page.drawText(stamp,{x:margin,y:height-78,size:8,font});
 let top=height-90;const tops={};for(const r of rows){tops[r]=top;top-=layout.heights[r]}
 for(const c of layout.fit){const h=rows.filter(r=>r>=c.row&&r<c.row+c.rowspan).reduce((a,r)=>a+layout.heights[r],0),x=xs[c.col-1],y=tops[c.row]-h;
 const header=rehearsal?c.row===3:kind==='program'?c.row<4:c.row<=5;
 const pending=/待確認|待定稿/.test(c.text),fill=header?rgb(.91,.92,.93):pending?rgb(1,.98,.91):rgb(1,1,1);
 page.drawRectangle({x,y,width:c.w,height:h,color:fill,borderWidth:.5,borderColor:rgb(.23,.23,.23)});
 const centered=header||kind==='program'&&[1,4,5,6,7].includes(c.col)||kind==='review'&&c.col<=4||rehearsal&&c.col<=8;
 let lineY=centered?y+(h+c.lines.length*size*1.34)/2-size:tops[c.row]-5-size;
 for(const line of c.lines){page.drawText(line,{x:centered?x+(c.w-font.widthOfTextAtSize(line,size))/2:x+4.5,y:lineY,size,font});lineY-=size*1.34}
 }
 page.drawText(footer,{x:margin,y:10,size:7.8,font,color:rgb(.3,.3,.3)});
 const prefs=pdf.catalog.getOrCreateViewerPreferences();prefs.setPrintScaling(PDFLib.PrintScaling.None);prefs.setPickTrayByPDFSize(true);
 pdf.setTitle(m.schedule.name+'地區'+info.title);pdf.setAuthor('台中南區地區友好總會');
 return {bytes:await pdf.save(),filename:m.schedule.name+'地區-'+info.date+'-'+info.title+'.pdf',pageCount:1,minimumFontSize:size,info};
}
root.AssemblyRelated={names,spec,extraPeople,cellText,createPdf};
})(typeof window==='undefined'?globalThis:window);

/* Editable XLSX downloads use the same field mapping and grids as the PDFs. */
(function(root){
'use strict';
const MIME='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
function columnName(n){let s='';for(;n;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s}
function layout(kind,m,assets,current){
 if(!['formal','rehearsal'].includes(kind))throw Error('此文件尚未提供 Excel 格式');
 const formal=kind==='formal',grid=formal?assets.grids[m.slot.key]:assets.relatedGrids.rehearsal;
 if(!grid?.cells?.length)throw Error('Excel 沙推表範本不完整');
 const info=formal?null:root.AssemblyRelated.spec('rehearsal',m,grid),extra=formal?null:root.AssemblyRelated.extraPeople(current);
 return {grid,info,formal,cells:grid.cells.map(c=>({...c,text:String(formal?root.AssemblySandplay.cellText(c,m):root.AssemblyRelated.cellText('rehearsal',c,m,info,extra))}))};
}
async function createXlsx(kind,m,assets,ExcelJS,current){
 if(!ExcelJS?.Workbook)throw Error('Excel 元件尚未載入，請重試');
 const plan=layout(kind,m,assets,current),{formal,cells,info}=plan;
 const title=formal?'正式沙推表':'彩排沙推表',date=formal?m.schedule.date:m.schedule.rehearsal;
 const widths=formal?[4,8,2,8,6,3,14,4,18,5,13,20,20,17,20,15,17,15,13,17]:[4,9,3,9,7,5,10,10,32,30,27,27];
 const cols=widths.length,lastColumn=columnName(cols),offset=formal?0:1;
 const book=new ExcelJS.Workbook();book.creator='台中南區地區友好總會';book.created=new Date(m.readAt);book.modified=new Date(m.readAt);
 const sheet=book.addWorksheet(formal?m.slot.label+'正式沙推表':'彩排沙推表',{views:[{state:'frozen',ySplit:formal?5:4,zoomScale:formal?65:85}],pageSetup:{paperSize:8,orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:formal?2:1,margins:{left:0.2,right:0.2,top:0.25,bottom:0.25,header:0.1,footer:0.1}}});
 widths.forEach((width,i)=>sheet.getColumn(i+1).width=width);
 const headings=['2027 '+m.schedule.name+'地區友好總會｜'+title+(formal?'・'+m.slot.label:''),formal?'正式：'+m.schedule.date+' '+m.schedule.time+' 文化會堂　／　彩排：'+m.schedule.rehearsal+' '+m.schedule.rehearsalTime+' '+m.schedule.venue:'彩排：'+date+' '+m.schedule.rehearsalTime+' '+m.schedule.venue,'資料讀取：'+new Date(m.readAt).toLocaleString('zh-TW',{timeZone:'Asia/Taipei',hour12:false})+'；未登錄人員顯示「待確認」。'];
 headings.forEach((text,i)=>{sheet.mergeCells(i+1,1,i+1,cols);const c=sheet.getCell(i+1,1);c.value=text;c.font={name:'新細明體',size:i===0?18:11,bold:i===0};c.alignment={vertical:'middle',wrapText:true};sheet.getRow(i+1).height=i===0?30:24});
 const heights=new Map(),border={style:'thin',color:{argb:'FF737373'}};
 for(const c of cells){
  const row=c.row+offset,col=c.col,rowspan=c.rowspan||1,colspan=c.colspan||1;
  if(rowspan>1||colspan>1)sheet.mergeCells(row,col,row+rowspan-1,col+colspan-1);
  const header=formal?c.row<=5:c.row===3,needs=/待確認|待定|未確認|待定稿/.test(c.text);
  for(let r=row;r<row+rowspan;r++)for(let k=col;k<col+colspan;k++){
   const cell=sheet.getCell(r,k);cell.border={top:border,bottom:border,left:border,right:border};
   cell.font={name:'新細明體',size:11,bold:header,color:{argb:needs?'FF8A5100':'FF182D40'}};
   cell.alignment={vertical:'middle',horizontal:col<6?'center':'left',wrapText:true};
   if(header||needs)cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:needs?'FFFFF2CF':'FFE9ECEF'}};
  }
  // Inline text stays editable and is never interpreted as a formula.
  sheet.getCell(row,col).value=c.text;
  const width=widths.slice(col-1,col-1+colspan).reduce((a,b)=>a+b,0)-2;
  const lines=c.text.split('\n').reduce((n,line)=>n+Math.max(1,Math.ceil(Array.from(line).reduce((a,ch)=>a+(ch.charCodeAt(0)>255?2:1),0)/Math.max(2,width))),0);
  const required=Math.max(header?30:24,lines*16+10),present=Array.from({length:rowspan},(_,i)=>heights.get(row+i)||24).reduce((a,b)=>a+b,0);
  if(required>present)for(let r=row;r<row+rowspan;r++)heights.set(r,(heights.get(r)||24)+(required-present)/rowspan);
 }
 heights.forEach((height,row)=>sheet.getRow(row).height=Math.ceil(height));
 const lastRow=Math.max(...cells.map(c=>c.row+offset+(c.rowspan||1)-1));
 sheet.pageSetup.printArea='A1:'+lastColumn+lastRow;sheet.pageSetup.printTitlesRow=formal?'1:5':'1:4';
 sheet.headerFooter.oddFooter='&L'+m.schedule.name+'地區 '+title+'&R第 &P 頁／共 &N 頁';
 if(formal)sheet.getRow(20).addPageBreak();
 const bytes=await book.xlsx.writeBuffer();
 return {bytes,filename:m.schedule.name+'地區-'+date+'-'+(formal?m.slot.label+'-':'')+title+'.xlsx',mime:MIME};
}
root.AssemblySandplayExcel={createXlsx,layout,MIME};
})(typeof window==='undefined'?globalThis:window);

let sandplayAssetsPromise = null, sandplayExportBusy = false;
const sandplayLastDownloads = new Map();
function sandplayFileLink(file){return file?`<a class="sandplay-direct" href="${esc(file.url)}" download="${esc(file.filename)}">下載已產生的 ${file.format||'PDF'}</a><span class="saved-note">若未自動下載，請點此連結。</span>`:''}
const RELATED_DOWNLOADS=[
  {kind:'formal',title:'正式沙推表',format:'PDF · A3 橫式 · 正反兩頁'},
  {kind:'rehearsal',title:'彩排沙推表',format:'PDF · A3 橫式 · 單頁'},
  {kind:'program',title:'正式程序表',format:'PDF · A4 直式 · 單頁'},
  {kind:'review',title:'彩排檢討表',format:'PDF · A4 直式 · 單頁'}
];
function sandplayDownloadIds(kind){const base=kind==='formal'?'sandplay':kind;return {button:'download-'+base,status:base+'-download-status',file:base+'-file'}}
function sandplayDownloadKey(name,kind){return JSON.stringify([name,kind])}
function sandplayDownloadPage(s) {
 const slot=AssemblySandplay.slot(s.time);
 const proofread=s.date+'T'+s.time>='2026-12-19T19:50'?'<p class="notice" role="note">司儀稿校稿提醒：致歡迎詞的職稱為「地區部長、地區婦人部長」，請依本場實際擔當者核對；喀哩及後續場次請特別留意。</p>':'';
 return proofread+'<div class="related-downloads" aria-label="相關下載">'+RELATED_DOWNLOADS.map(({kind,title,format})=>{
  const excel=['formal','rehearsal'].includes(kind),excelKind=kind+'-excel',excelIds=sandplayDownloadIds(excelKind),excelReady=sandplayLastDownloads.get(sandplayDownloadKey(s.name,excelKind));
  const ids=sandplayDownloadIds(kind),ready=sandplayLastDownloads.get(sandplayDownloadKey(s.name,kind)),isRehearsal=['rehearsal','review'].includes(kind);
  const description=kind==='formal'?`${s.name}地區的${slot.label}沙推表，依已儲存的人員安排自動套入。`:kind==='rehearsal'?'依本地區彩排時間、場地及各組負責人，產生獨立的彩排沙推表。':kind==='program'?'依本地區正式總會場次，帶入程序時間及擔當者。下載前須勾選同意，將 PDF 傳送給區男子部企劃長。':'帶入本地區彩排資料與程序擔當者，保留計時及建議空格供現場填寫。';
  return `<section class="panel sandplay-download" aria-labelledby="${kind}-download-heading"><h2 id="${kind}-download-heading">${title}下載</h2><p class="sandplay-description">${esc(description)}</p><dl class="sandplay-facts"><div><dt>${isRehearsal?'彩排':'正式總會'}</dt><dd>${esc(dateLabel(isRehearsal?s.rehearsal:s.date))} ${esc(isRehearsal?s.rehearsalTime:s.time)} · ${esc(isRehearsal?s.venue:'文化會堂')}</dd></div><div><dt>下載格式</dt><dd>${format}${excel?' ／ Excel（.xlsx，可編輯）':''}</dd></div></dl><button type="button" class="btn sandplay-download-button" id="${ids.button}" data-document-kind="${kind}" ${cloudEnabled()&&!cloudConnected?'disabled':''}>${tabIcon('M12 3v12 M7 10l5 5 5-5 M4 16v5h16v-5')}<span>下載${esc(s.name)}地區${title}</span></button>${excel?` <button type="button" class="btn sandplay-download-button sandplay-excel-button" id="${excelIds.button}" data-document-kind="${excelKind}" ${cloudEnabled()&&!cloudConnected?'disabled':''}>${tabIcon('M4 3h12l4 4v14H4z M16 3v5h4 M8 11l6 6 M14 11l-6 6')}<span>下載 Excel 沙推表</span></button><p id="${excelIds.status}" class="saved-note download-status" role="status" aria-live="polite"></p><div id="${excelIds.file}" class="sandplay-file">${sandplayFileLink(excelReady)}</div>`:''}<p id="${ids.status}" class="saved-note download-status" role="status" aria-live="polite">${cloudEnabled()&&!cloudConnected?'正在連接共用資料，連接完成後即可下載。':ready?'PDF 已產生，可使用下方連結下載。':'點選後會重新讀取已儲存資料，再產生 PDF。'}</p><div id="${ids.file}" class="sandplay-file">${sandplayFileLink(ready)}</div><div class="sandplay-notes"><p>${kind==='formal'?'表頭帶入各工作組負責人，程序內文帶入對應擔當者。':kind==='rehearsal'?'時間由網站彩排時段起點（集合準備）依範本分鐘數推算。':kind==='review'?'計時與建議留白，請於彩排現場記錄。':'依正式開始時間推算各程序，歡迎進場安排於正式開始前 30 分鐘。'}未確認的人員顯示「待確認」，幸福1+1/體驗依12/03版一覽表及後續已儲存安排帶入。</p><p>${kind==='formal'?'使用 A3 紙張、雙面短邊翻頁；PDF 已設定對應列印偏好，實際套用依印表機支援。':'已預排紙張尺寸與分頁，直接下載本地區的獨立檔案。'}</p></div></section>`;
 }).join('')+'</div>';
}
function sandplayLoadScript(src, check) {
  if (check()) return Promise.resolve();
  return new Promise((resolve,reject) => {
    const script=document.createElement('script');script.src=src;script.async=true;
    const timer=setTimeout(()=>{script.remove();reject(Error('下載元件讀取逾時，請確認網路後重試。'))},30000);
    script.onload=()=>{clearTimeout(timer);check()?resolve():reject(Error('下載元件載入不完整，請重新整理後重試。'))};
    script.onerror=()=>{clearTimeout(timer);script.remove();reject(Error('無法讀取 下載元件，請確認網路後重試。'))};
    document.head.append(script);
  });
}
async function sandplayAssets() {
  if (!sandplayAssetsPromise) sandplayAssetsPromise=(async()=>{
    const read=async(url,type)=>{const response=await fetch(url,{signal:AbortSignal.timeout(45000)});if(!response.ok)throw Error('PDF 範本或字型無法讀取，請稍後重試。');return type==='json'?response.json():response.arrayBuffer()};
    const [grids,fontBytes,relatedGrids]=await Promise.all([
      read('assets/sandplay-grid.json','json'),read('assets/NotoSansTC-Regular.ttf','bytes'),read('assets/related-grids.json','json'),
      sandplayLoadScript('assets/vendor/pdf-lib-1.17.1.min.js',()=>Boolean(window.PDFLib)),
      sandplayLoadScript('assets/vendor/fontkit-1.1.1.min.js',()=>Boolean(window.fontkit))
    ]);
    return {grids,fontBytes,relatedGrids};
  })().catch(error=>{sandplayAssetsPromise=null;throw error});
  return sandplayAssetsPromise;
}
const programMailPending=new Map();
function confirmProgramDelivery(name){return new Promise(resolve=>{
 const dialog=document.createElement('dialog');dialog.className='submission-review';dialog.setAttribute('aria-labelledby','program-delivery-heading');
 dialog.innerHTML=`<div class="review-heading"><h2 id="program-delivery-heading">下載並傳送正式程序表</h2><p>${esc(name)}地區</p></div><div class="review-content"><p>正式程序表 PDF 將同時傳送給區男子部企劃長。</p><label class="program-delivery-check"><input type="checkbox" id="program-delivery-consent"><span>將資料傳送給區男子部企劃長</span></label><p id="program-delivery-warning" role="alert" hidden>請先勾選「將資料傳送給區男子部企劃長」，才能傳送並下載。</p></div><div class="review-footer"><div class="actions"><button type="button" class="btn" data-program-cancel autofocus>取消</button><button type="button" class="btn primary" data-program-confirm>確認傳送並下載</button></div></div>`;
 const finish=value=>{dialog.close();dialog.remove();resolve(value)};
 dialog.querySelector('[data-program-cancel]').onclick=()=>finish(false);dialog.oncancel=e=>{e.preventDefault();finish(false)};
 dialog.querySelector('[data-program-confirm]').onclick=()=>{const check=dialog.querySelector('#program-delivery-consent');if(!check.checked){dialog.querySelector('#program-delivery-warning').hidden=false;check.setAttribute('aria-invalid','true');check.setAttribute('aria-describedby','program-delivery-warning');check.focus();return}finish(true)};
 document.body.append(dialog);dialog.showModal();
})}
function programPdfBase64(bytes){let binary='';for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.slice(i,i+16384));return btoa(binary)}
async function sandplayExcelAssets(){await sandplayLoadScript('assets/vendor/exceljs-4.4.0.min.js',()=>Boolean(window.ExcelJS));const read=async path=>{const r=await fetch(path,{signal:AbortSignal.timeout(45000)});if(!r.ok)throw Error('Excel 範本無法讀取，請重試');return r.json()};const [grids,relatedGrids]=await Promise.all([read('assets/sandplay-grid.json'),read('assets/related-grids.json')]);return {grids,relatedGrids}}
function bindSandplayDownload() {
 const buttons=Array.from(document.querySelectorAll('[data-document-kind]'));
 buttons.forEach(button=>button.onclick=async()=>{
  if(sandplayExportBusy)return;
  const exportKind=button.dataset.documentKind,excel=exportKind.endsWith('-excel'),format=excel?'Excel':'PDF',kind=excel?exportKind.slice(0,-6):exportKind,definition=RELATED_DOWNLOADS.find(v=>v.kind===kind);if(!definition)return;
  const name=selected,key=sandplayDownloadKey(name,exportKind),schedule=SCHEDULE.find(s=>s.name===name),ids=sandplayDownloadIds(exportKind),status=$('#'+ids.status),label=button.querySelector('span');
  sandplayExportBusy=true;buttons.forEach(b=>b.disabled=true);button.setAttribute('aria-busy','true');label.textContent='正在產生 '+format+'…';
  try {
   if(kind==='program'&&!(await confirmProgramDelivery(name)))return;
  const previous=sandplayLastDownloads.get(key);if(previous)URL.revokeObjectURL(previous.url);sandplayLastDownloads.delete(key);const fileArea=$('#'+ids.file);if(fileArea)fileArea.innerHTML='';
  status.textContent='正在讀取已儲存的人員資料與範本…';
   const assetsPromise=excel?sandplayExcelAssets():sandplayAssets();assetsPromise.catch(()=>{});
   let raw=data(name),directory=cloudDirectory,duty=cloudDuty,womenDuty=cloudWomenDuty;
   if(cloudEnabled()){
    const result=await cloudRequest('load');
    if(!result.state?.districts)throw Error('無法取得共用人員資料，請重新連接雲端後重試。');
    if(result.directory?.error)throw Error('總結幹部資料暫時無法讀取，請稍後重試。');
    if(result.duty?.error||result.womenDuty?.error)throw Error('執勤人員資料暫時無法讀取，請稍後重試。');
    raw=result.state.districts[name]||{meetings:[],staff:{},counts:{},tasks:{}};
    directory=result.directory||{districts:{}};duty=result.duty||{entries:[]};womenDuty=result.womenDuty||{entries:[]};
   }
   const latest=latestWeeklyMeeting(raw),current=overviewCurrentData(raw,latest),model=AssemblySandplay.model(schedule,current,latest,directory,duty,womenDuty,new Date().toISOString()),assets=await assetsPromise;
   status.textContent='正在排版'+definition.title+'，請稍候…';
   let result=excel?await AssemblySandplayExcel.createXlsx(kind,model,assets,window.ExcelJS,current):kind==='formal'?await AssemblySandplay.createPdf(model,assets.grids,assets.fontBytes,window.PDFLib,window.fontkit):await AssemblyRelated.createPdf(kind,model,assets.relatedGrids,assets.fontBytes,window.PDFLib,window.fontkit,current);
   if(kind==='program'){
    if(!cloudEnabled())throw Error('尚未連接寄信服務，無法傳送正式程序表。');
    let pending=programMailPending.get(key);if(!pending){pending={result,date:schedule.date,requestId:crypto.randomUUID()};programMailPending.set(key,pending)}else result=pending.result;
    status.textContent='正在傳送正式程序表給區男子部企劃長，請稍候…';
    const receipt=await cloudRequest('sendProgram',{district:name,date:pending.date,consent:true,requestId:pending.requestId,content:programPdfBase64(result.bytes)});
    if(receipt.status!=='sent')throw Error(receipt.message||'寄送尚未確認，請保留畫面並聯絡管理幹部。');
    programMailPending.delete(key);
   }
   const url=URL.createObjectURL(new Blob([result.bytes],{type:excel?AssemblySandplayExcel.MIME:'application/pdf'})),file={url,filename:result.filename,format};sandplayLastDownloads.set(key,file);
   if(selected===name&&$('#'+ids.file))$('#'+ids.file).innerHTML=sandplayFileLink(file);
   const link=document.createElement('a');link.href=url;link.download=result.filename;document.body.append(link);link.click();link.remove();
   status.textContent=kind==='program'?`${name}地區正式程序表已傳送給區男子部企劃長，並已提供下載。`:`${name}地區${definition.title} ${format} 已產生。下載後請確認標示「待確認」的人員。`;
   toast(definition.title+' '+format+' 已產生');
  }catch(error){status.textContent='下載未完成：'+error.message+(kind==='program'?' 若重試，系統會沿用同一份程序表並防止重複寄送。':' 請再按一次下載重試。');toast('無法下載，請查看該文件下方說明後重試。')}
  finally{sandplayExportBusy=false;buttons.forEach(b=>b.disabled=false);button.removeAttribute('aria-busy');label.textContent=excel?'下載 Excel 沙推表':'下載'+name+'地區'+definition.title}
 });
}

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

'use strict';
const SCHEDULE=[["光興","12-03","19:50","11-23","19:50","講堂一","坪林"],["德芳","12-04","19:50","11-26","19:50","講堂一","永興"],["宜昌","12-05","19:50","11-26","19:50","文化會堂","光興"],["烏日","12-06","14:00","11-26","19:50","講堂二","和平"],["坪林","12-12","09:30","12-05","09:30","講堂一","宜昌"],["樹義","12-12","14:00","12-05","09:30","講堂二","烏日"],["內新","12-12","19:50","12-05","14:00","講堂一","德芳"],["明道","12-13","09:30","12-05","14:00","講堂二","樹義"],["永興","12-13","14:00","12-05","19:50","講堂二","內新"],["和平","12-17","19:50","12-12","09:30","講堂一","明道"],["霧峰","12-18","19:50","12-12","09:30","講堂二","萬豐"],["成功","12-19","09:30","12-12","14:00","講堂一","十九甲"],["建成","12-19","14:00","12-12","14:00","講堂二","健康"],["喀哩","12-19","19:50","12-12","19:50","講堂一","霧峰"],["塗城","12-20","09:30","12-12","19:50","講堂二","成功"],["大東","12-20","14:00","12-13","09:30","講堂二","建成"],["新坪","12-21","19:50","12-17","19:50","講堂一","長億"],["十九甲","12-22","19:50","12-17","19:50","講堂二","塗城"],["樂業","12-23","19:50","12-18","19:50","講堂二","新坪"],["萬豐","12-26","09:30","12-19","09:30","講堂二","喀哩"],["健康","12-27","09:30","12-20","09:30","講堂二","大東"],["長億","12-27","14:00","12-20","09:30","講堂一","樂業"]].map(([name,date,time,rehearsal,rehearsalTime,venue,support])=>({name,date:'2026-'+date,time,rehearsal:'2026-'+rehearsal,rehearsalTime,venue,support}));
const KEY='district-assembly-2027-v1';
const groups=['壯年部','婦人部','男子部','女子部','未來部','新朋友','教宣對象'];
const roles=['地區部長','地區婦人部長','運營投入與支援負責人','青年部投入幹部（男）','青年部投入幹部（女）','會後青年部鼓勵幹部','未來部負責人','地區聚光燈負責人','幸福1+1／體驗發表人','校稿人','場控','催場','筆電音控','司儀（男）','司儀（女）','司儀訓練人員','當天司儀陪同人員','指導幹部','金城會音效','攝影人員','服務組負責人','創價班負責人','創價班人員','輸送負責人','場務負責人（壯）','場務負責人（婦）','報到處負責人','庶務負責人','財務負責人','美化負責人','聚點禮物份數','校稿日期'];
const tasks=[['邀約目標與人員分工確認','由地區四部協商'],['幸福1+1／體驗稿件回傳','2026/11/08 前回傳'],['校稿與發表練習','彩排前完成'],['沙推與工作人員確認','彩排前完成'],['地區活動剪影與播放檔準備','彩排前確認'],['司儀稿與程序銜接確認','彩排前確認'],['全程序彩排','依表定彩排時間'],['總會當日人數紀錄','正式活動當日'],['大合照回傳','正式活動當天會後'],['會後檢討表回傳','活動結束後 3 日內']];
const reports=['未來部報告','青年部報告','庶務組報告','財務報告','輸送報告','其他工作組報告'];
const WEEKLY_SESSIONS=[["2026-11-02","一","10pUPfWv5jUeDONCIIplUcC1jVg4xPm8W"],["2026-11-09","二","1lVFUsz10b00n6OwtidrCPvFYAAeiYKnG"],["2026-11-16","三","1AHf9eDh50h9UX0kYWzwsgBad6uzAgEfI"],["2026-11-23","四","18KN-pAwawbJnbR1AcuTuXioWVeRSHTPx"],["2026-11-30","五","17oKQHTcLOMATShCact1_4c5ZK97juHqa"],["2026-12-07","六","1ss9DAfym84U5mfg2Wc0cWTmKyrfCZU3N"],["2026-12-14","七","13yXdwzLlhIY37FJLr3G4zhB04JGQ6prE"],["2026-12-21","八","1T-UMLX1jSJJYGHOh_MJ2DPVLA87eXJ_k"]];
const CHANGYI_SESSIONS=['2026-11-04','2026-11-11','2026-11-18','2026-11-25','2026-12-02','2026-12-09'].map((date,i)=>[date,['一','二','三','四','五','六'][i],null]);
const WEEKLY_WORK=[['男子部','場控','場控','青年部／地區男子部長'],['男子部','地區活動剪影','地區活動剪影','青年部製作 PPT，四部提供資料'],['男子部','沙推表製作','沙推表製作','青年部協議安排'],['女子部','頒贈禮物引導','頒贈禮物引導','青年部協議安排'],['女子部','會議紀錄','會議紀錄','青年部協議安排'],['女子部','催場','催場','地區女子部長協議安排'],['壯年部','音效','金城會音效','金城會音效人員依今年安排確認'],['壯年部','輸送','輸送負責人','地區級幹部協議安排'],['壯年部','攝影','攝影人員','無人選時可與支部協調'],['壯年部','場務','場務負責人（壯）','座椅、主題板等'],['壯年部／婦人部','報名人數統計','報名人數統計','彙整四部組長回報人數'],['婦人部','現場人數統計','現場人數統計','正式總會當日統計'],['未來部','未來部負責人','未來部負責人',''],['婦人部','報到處','報到處負責人','布置與報到事宜'],['婦人部','服務','服務組負責人','場內外引導'],['婦人部','庶務','庶務負責人','供品採購與擺設'],['婦人部','財務','財務負責人','費用收支管控'],['婦人部','美化','美化負責人','依地區協議安排'],['青年部','電腦播放','電腦播放','']];
const WEEKLY_PROGRAM=[['司儀','司儀（男）','司儀人選與訓練安排'],['致歡迎詞','地區部長','地區部長、地區婦人部長協議'],['地區活動剪影 PPT 播放','筆電音控','青年部協議安排'],['幸福1+1／體驗','幸福1+1／體驗發表人','發表內容與人選依今年企劃確認'],['輕鬆時間','輕鬆時間','青年部協議安排'],['歡迎、歡送式','歡迎、歡送式','四部協議專責幹部'],['題目三唱','唱導人員','自動帶入本場次指導幹部，不需另填'],['地區聚光燈','地區聚光燈負責人','填寫地區聚光燈程序擔當者']];
const WEEKLY_GROUPS=['壯年部','婦人部','男子部（含學生部）','女子部（含學生部）','未來部'];
const WEEKLY_TARGET_ROWS=['目標數','新朋友','教宣對象'];
let reportRound=1,reportFilter='attention',reportQuery='',reportDemo=false;
function removeRetiredTestRecord(db){
  const district=db.districts?.光興;if(!Array.isArray(district?.meetings))return false;
  const before=district.meetings.length;district.meetings=district.meetings.filter(m=>!(m.id==='光興-weekly-1'&&m.date==='2026-10-26'&&m.updatedAt==='2026-10-30T10:44:12.738Z'));
  return district.meetings.length!==before;
}
let state={version:1,districts:{}};let loadError='';
try{const raw=localStorage.getItem(KEY);if(raw){const data=JSON.parse(raw);validate(data);const cleaned=removeRetiredTestRecord(data);state=data;if(cleaned){try{localStorage.setItem(KEY,JSON.stringify(data))}catch{}}}}catch(e){loadError='既有資料無法讀取，請勿覆寫；可先匯出原始資料備份，再重新整理或匯入有效備份。'}
const PIN_KEY=KEY+'-pins';
let pinned=[];let otherDistrictsOpen=false;
try{const saved=JSON.parse(localStorage.getItem(PIN_KEY)||'[]');if(Array.isArray(saved))pinned=[...new Set(saved.filter(n=>SCHEDULE.some(s=>s.name===n)))];}catch{}
function togglePin(name){const next=pinned.includes(name)?pinned.filter(n=>n!==name):[...pinned,name];try{localStorage.setItem(PIN_KEY,JSON.stringify(next));pinned=next;cards();toast(next.includes(name)?name+'地區已釘選':name+'地區已取消釘選');}catch{toast('無法儲存釘選設定，請檢查瀏覽器儲存空間。');}}
let staffQuery='';
let summaryRecordId=null;
let dutyQuery='',dutyDistrict='',dutyBranch='';
let page='overview',selected=SCHEDULE[0].name,tab='summary',query='',filter='all',editId=null,dirty=false;
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=()=>new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Taipei'});
const dateLabel=s=>{const d=new Date(s+'T12:00:00+08:00');return `${d.getUTCMonth()+1}/${d.getUTCDate()}（${'日一二三四五六'[d.getUTCDay()]}）`};
const timeMs=(date,time)=>new Date(`${date}T${time}:00+08:00`).getTime();
const days=(date)=>Math.max(0,Math.ceil((timeMs(date,'00:00')-timeMs(today(),'00:00'))/86400000));
function data(name=selected){return state.districts[name]||{meetings:[],staff:{},counts:{},tasks:{},updatedAt:''}}
function toast(message){$('#toast').textContent=message;$('#toast').hidden=false;clearTimeout(window.toastTimer);window.toastTimer=setTimeout(()=>$('#toast').hidden=true,4200)}
function persist(next){if(loadError){toast('資料讀取異常，請先匯出原始備份或匯入有效資料。');return false}try{localStorage.setItem(KEY,JSON.stringify(next));state=next;dirty=false;toast('已儲存在此瀏覽器');return true}catch(e){toast('儲存失敗，請檢查瀏覽器儲存空間。輸入內容仍保留在畫面上。');return false}}
function saveDistrict(change){if(cloudEnabled()){if(change.meetings){const old=data().meetings;const m=change.meetings.find(v=>!old.some(o=>o.id===v.id&&o.updatedAt===v.updatedAt));if(m)cloudSaveMeeting(m)}else cloudPatch(change);return false}const next=structuredClone(state);next.districts[selected]={...data(),...change,updatedAt:new Date().toISOString()};return persist(next)}
function validate(s){if(!s||s.version!==1||!s.districts||typeof s.districts!=='object'||Array.isArray(s.districts))throw Error('格式不符');const valid=new Set(SCHEDULE.map(x=>x.name));for(const [name,d] of Object.entries(s.districts)){if(!valid.has(name)||!d||typeof d!=='object'||!Array.isArray(d.meetings)||!d.staff||!d.counts||!d.tasks)throw Error('地區格式不符');if(d.uploadSettings){if(typeof d.uploadSettings!=='object'||Array.isArray(d.uploadSettings))throw Error('雲端設定格式不符');for(const v of Object.values(d.uploadSettings))if(typeof v!=='string'||v&&!driveFolder(v))throw Error('雲端連結不符')}if(d.meetings.length>1000)throw Error('紀錄過多');for(const m of d.meetings){if(!m||typeof m.id!=='string'||typeof m.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(m.date)||typeof m.decisions!=='string')throw Error('會議格式不符');if(m.kind==='weekly-v1'&&districtWeeklySessions(SCHEDULE.find(v=>v.name===name))[Number(m.round)-1]?.[0]===m.date)validateWeeklyRecord(m,true);if(m.reporting&&(!m.reporting.confirmedBy||typeof m.reporting.confirmedBy!=='string'||m.reporting.confirmedBy.length>500||typeof m.reporting.confirmedAt!=='string'||!Number.isFinite(Date.parse(m.reporting.confirmedAt))))throw Error('確認紀錄格式不符');if(m.reports&& (typeof m.reports!=='object'||Array.isArray(m.reports)))throw Error('報告格式不符')}for(const v of Object.values(d.staff))if(typeof v!=='string'||v.length>10000)throw Error('分工格式不符');for(const [g,row] of Object.entries(d.counts)){if(!groups.includes(g)||!row||typeof row!=='object')throw Error('人數格式不符');for(const v of Object.values(row))if(v!==''&&(!Number.isInteger(Number(v))||Number(v)<0||Number(v)>100000))throw Error('人數不符')}for(const [k,v] of Object.entries(d.tasks))if(!/^\d+$/.test(k)||+k>=tasks.length||!['尚未開始','進行中','已完成','不適用'].includes(v))throw Error('進度不符')}}
function discard(){if(!dirty)return true;if(confirm('尚有未儲存的輸入，確定要離開此頁嗎？')){dirty=false;return true}return false}
function go(p,name,t){if(cloudBusy){toast('正在送出全部資料，請等待完成訊息。');return}if(!discard())return;if(p!=='district'||t&&t!=='summary'||name&&name!==selected)summaryRecordId=null;page=p;if(name)selected=name;if(t)tab=t;editId=null;closeNavigationMenu();render();window.scrollTo({top:0,behavior:'instant'});focusPageHeading()}
function completion(d){const applicable=tasks.filter((_,i)=>d.tasks[i]!=='不適用').length;const done=tasks.filter((_,i)=>d.tasks[i]==='已完成').length;return {done,total:applicable,pct:applicable?Math.round(done/applicable*100):0}}
// Formal program: 75 minutes from opening to the end of the farewell, excluding early admission.
function activityEndMs(s){return timeMs(s.date,s.time)+75*60000}
function activityEnded(s,now=Date.now()){return now>=activityEndMs(s)}
function activityStatus(s){const now=Date.now();if(activityEnded(s,now))return ['總會已結束','done'];if(now>=timeMs(s.date,s.time))return ['總會進行中',''];if(now>=timeMs(s.rehearsal,s.rehearsalTime))return ['彩排時間已到',''];return ['籌備中','']}
function timeline(s){const start=timeMs('2026-10-13','19:30'),end=timeMs(s.date,s.time),r=timeMs(s.rehearsal,s.rehearsalTime);const pct=Math.max(0,Math.min(100,(Date.now()-start)/(end-start)*100));const mark=Math.max(0,Math.min(100,(r-start)/(end-start)*100));return `<div class="timeline" role="progressbar" aria-label="${esc(s.name)}總會時間進度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}"><div class="fill" style="width:${pct}%"></div><span class="marker" style="left:${mark}%" title="彩排：${dateLabel(s.rehearsal)} ${s.rehearsalTime}"></span><span class="marker end" title="正式總會"></span></div><div class="timeline-caption"><span>10/13 出發式</span><span><span class="legend-dot rehearsal" aria-hidden="true">●</span> 彩排　<span class="legend-dot formal" aria-hidden="true">●</span> 正式總會</span></div>`}
function field(label,name,value='',type='text',wide=false,required=false){return `<label class="field ${wide?'wide':''}"><span>${esc(label)}${required?' <span aria-hidden="true">*</span>':''}</span>${type==='textarea'?`<textarea name="${esc(name)}" maxlength="10000" ${required?'required':''}>${esc(value)}</textarea>`:`<input name="${esc(name)}" type="${type}" ${type==='number'?'min="0" max="100000" step="1"':''} ${required?'required':''} value="${esc(value)}" maxlength="500">`}</label>`}
let attentionObserver;
function bindAttentionControls(){
 if(typeof IntersectionObserver==='undefined')return;
 if(attentionObserver)attentionObserver.disconnect();
 attentionObserver=new IntersectionObserver(entries=>entries.forEach(entry=>entry.target.classList.toggle('attention-visible',entry.isIntersecting)),{threshold:.5});
 document.querySelectorAll('.other-districts>summary,.district-card [data-open]:not(:disabled),#submit-whole-report,.sandplay-nav').forEach(el=>{el.classList.add('attention-control');attentionObserver.observe(el)});
}
function render(){if(!['overview','districts','mission','district','duty','women-duty'].includes(page))page='overview';if(!districtTabs().some(([key])=>key===tab))tab='summary';updatePageShell();const body=page==='overview'?homePage():page==='districts'?overview():page==='mission'?missionPage():['duty','women-duty'].includes(page)?dutyPage():district();$('#content').classList.toggle('women-duty',page==='women-duty');$('#content').innerHTML=(page==='district'?cloudPanel():'')+cloudCopy((loadError?`<div role="alert" class="notice">${esc(loadError)}</div>`:'')+body);bind();bindDuty();bindWeeklyMeeting();bindOperationalForms();bindCloud();bindSubmissionReview();bindWholeReport();bindConfirmationInputs();openDutyReminderLink()}

function dutyScheduleEntry(entry){const schedule=SCHEDULE.find(s=>s.name===entry.district);if(!schedule)return entry;const day=date=>date.slice(5).replace('-','/'),week=date=>'日一二三四五六'[new Date(date+'T12:00:00Z').getUTCDay()];return {...entry,date:day(schedule.date),weekday:week(schedule.date),time:schedule.time,rehearsalDate:day(schedule.rehearsal),rehearsalWeekday:week(schedule.rehearsal),rehearsalTime:schedule.rehearsalTime,venue:schedule.venue}}
function dutyDateKey(entry){const m=entry.date.match(/(\d{1,2})[\/月](\d{1,2})/);return (m?m[1].padStart(2,'0')+m[2].padStart(2,'0'):entry.date)+' '+entry.time}
function dutyFormalStart(entry){const schedule=SCHEDULE.find(s=>s.name===entry.district);if(!schedule)return null;const start=new Date(schedule.date+'T'+schedule.time+':00+08:00').getTime();return Number.isFinite(start)?start:null}
function dutyFiltered(entries,now=Date.now()){const q=dutyQuery.replace(/\s+/g,'').toLocaleLowerCase();return entries.map(dutyScheduleEntry).filter(e=>(dutyFormalStart(e)===null||dutyFormalStart(e)>now)&&(!dutyDistrict||e.district===dutyDistrict)&&(!dutyBranch||e.branch===dutyBranch)&&(!q||[e.leader,...e.members].some(name=>name.replace(/\s+/g,'').toLocaleLowerCase().includes(q)))).slice().sort((a,b)=>dutyDateKey(a).localeCompare(dutyDateKey(b))||a.district.localeCompare(b.district,'zh-TW'))}
function dutyName(name){const q=dutyQuery.replace(/\s+/g,'').toLocaleLowerCase(),matched=q&&name.replace(/\s+/g,'').toLocaleLowerCase().includes(q);return `<span class="duty-name ${matched?'is-match':''}">${esc(name)}</span>`}
function activeDuty(){return page==='women-duty'?cloudWomenDuty:cloudDuty}
function dutyServiceName(entry){return entry?.service==='women'||!entry&&page==='women-duty'?'女子部服務':'創價班'}
function dutyPage(){const women=page==='women-duty';const branches=[...new Set(activeDuty().entries.map(e=>e.branch).filter(Boolean))];return `<div class="head"><div><h1>${women?'女子部服務執勤表':'創價班執勤表'}</h1><p class="muted">依場次查看負責人、${women?'服務人員':'班員'}名單與彩排安排。名單來自「${women?'2027女子部服務人員名單':'2027 創價班'}」；場次依 11/5 最新一覽表。僅顯示尚未開始的正式總會場次。</p></div></div><section class="duty-tools" aria-label="執勤查詢"><label class="field"><span>搜尋姓名</span><input id="duty-search" type="search" placeholder="輸入負責人或${women?'服務人員':'班員'}姓名" value="${esc(dutyQuery)}" autocomplete="off"></label><label class="field"><span>地區</span><select id="duty-district"><option value="">所有地區</option>${SCHEDULE.map(e=>`<option value="${esc(e.name)}" ${dutyDistrict===e.name?'selected':''}>${esc(e.name)}地區</option>`).join('')}</select></label><label class="field"><span>支部</span><select id="duty-branch"><option value="">所有支部</option>${branches.map(name=>`<option value="${esc(name)}" ${dutyBranch===name?'selected':''}>${esc(name)}</option>`).join('')}</select></label><button class="btn" type="button" id="duty-refresh">重新讀取</button></section><p class="saved-note" id="duty-source-status"></p><div id="duty-results" aria-live="polite"></div>`}
let dutyExpiryTimer;
function scheduleDutyExpiry(){
  clearTimeout(dutyExpiryTimer);const now=Date.now(),upcoming=activeDuty().entries.map(dutyFormalStart).filter(t=>t!==null&&t>now);if(!upcoming.length)return;
  dutyExpiryTimer=setTimeout(()=>{if(['duty','women-duty'].includes(page))renderDutyResults()},Math.min(Math.min(...upcoming)-now+10,2147483647));
}
function renderDutyResults(){scheduleDutyExpiry();const women=page==='women-duty',service=dutyServiceName();const target=$('#duty-results');if(!target)return;const status=$('#duty-source-status');status.textContent=activeDuty().readAt?'最近讀取：'+new Date(activeDuty().readAt).toLocaleString('zh-TW',{timeZone:'Asia/Taipei'})+' · 約 1～2 分鐘自動更新':'';
  const branchSelect=$('#duty-branch');const branches=[...new Set(activeDuty().entries.map(e=>e.branch).filter(Boolean))];branchSelect.innerHTML='<option value="">所有支部</option>'+branches.map(name=>`<option value="${esc(name)}" ${dutyBranch===name?'selected':''}>${esc(name)}</option>`).join('');
  if(activeDuty().error||cloudError&&!cloudConnected){target.innerHTML=`<p class="notice" role="status">${esc(activeDuty().error||cloudError)} 請按「重新讀取」重試。</p>`;return}
  if(!activeDuty().readAt){target.innerHTML='<p class="empty">正在讀取'+service+'執勤資料…</p>';return}
  const entries=dutyFiltered(activeDuty().entries);if(!entries.length){target.innerHTML='<p class="empty">'+(activeDuty().entries.length?'沒有符合的未來執勤安排；已到正式總會開始時間的場次不再顯示。':'目前尚無'+service+'執勤安排。')+'</p>';return}
  const days=new Map();entries.forEach(e=>{const key=e.date+'（'+e.weekday+'）';if(!days.has(key))days.set(key,[]);days.get(key).push(e)});
  target.innerHTML=`<p class="duty-result-count">${entries.length} 場執勤安排${dutyQuery?' · 姓名符合的負責人或服務人員已標示':''}</p>${[...days].map(([day,list])=>`<section class="duty-day" aria-label="${esc(day)}執勤安排"><h2>${esc(day)}</h2>${list.map(e=>`<article class="duty-entry" aria-label="${esc(e.district)}地區執勤安排"><div class="duty-place"><h3>${esc(e.district)}地區</h3><p>${esc(e.time||'時間待確認')}<span> · ${esc(e.branch)}支部</span></p></div><div class="duty-people"><p class="duty-leader"><span class="muted">負責人</span> ${e.leader?dutyName(e.leader):'待確認'}</p><p class="duty-member-label">${women?'服務人員':'創價班員'}${e.members.length?' · '+e.members.length+' 位':''}</p>${e.members.length?`<ul class="duty-members">${e.members.map(name=>`<li>${dutyName(name)}</li>`).join('')}</ul>`:'<p class="muted">名單待確認</p>'}</div><dl class="duty-logistics"><div><dt>彩排</dt><dd>${esc(e.rehearsalDate||'日期待確認')} ${e.rehearsalWeekday?'（'+esc(e.rehearsalWeekday)+'）':''} ${esc(e.rehearsalTime)}<br>${esc(e.venue||'地點待確認')}</dd></div></dl><div class="duty-calendar-actions"><button type="button" class="btn" data-duty-calendar="google" data-duty-district="${esc(e.district)}" aria-label="${esc(e.district)}地區加入 Google 行事曆">Google 行事曆</button><button type="button" class="btn" data-duty-calendar="apple" data-duty-district="${esc(e.district)}" aria-label="${esc(e.district)}地區加入 Apple 行事曆">Apple 行事曆</button></div></article>`).join('')}</section>`).join('')}`;target.querySelectorAll('[data-duty-calendar]').forEach(button=>button.onclick=()=>{const entry=activeDuty().entries.find(e=>e.district===button.dataset.dutyDistrict);if(entry)showDutyCalendar({...entry,service:women?'women':'soka'},button.dataset.dutyCalendar)})}
function bindDuty(){if(!['duty','women-duty'].includes(page))return;$('#duty-search').oninput=e=>{dutyQuery=e.target.value;renderDutyResults()};$('#duty-district').onchange=e=>{dutyDistrict=e.target.value;renderDutyResults()};$('#duty-branch').onchange=e=>{dutyBranch=e.target.value;renderDutyResults()};$('#duty-refresh').onclick=async()=>{const button=$('#duty-refresh');button.disabled=true;button.textContent='正在讀取…';await cloudLoad();if(['duty','women-duty'].includes(page)){renderDutyResults();$('#duty-refresh').disabled=false;$('#duty-refresh').textContent='重新讀取'}};renderDutyResults()}

function dutyCalendarEvent(entry,kind,minutes=60){
  const schedule=SCHEDULE.find(s=>s.name===entry.district);if(!schedule||!['formal','rehearsal'].includes(kind)||![60,90,120,180].includes(Number(minutes)))return null;
  entry=dutyScheduleEntry(entry);const rehearsal=kind==='rehearsal',sourceDate=rehearsal?entry.rehearsalDate:entry.date,time=rehearsal?entry.rehearsalTime:entry.time;
  const dateMatch=sourceDate.match(/^(\d{1,2})\/(\d{1,2})$/),timeMatch=time.match(/^(\d{1,2}):(\d{2})$/);if(!dateMatch||!timeMatch)return null;
  const year=(rehearsal?schedule.rehearsal:schedule.date).slice(0,4),date=year+'-'+dateMatch[1].padStart(2,'0')+'-'+dateMatch[2].padStart(2,'0'),clock=timeMatch[1].padStart(2,'0')+':'+timeMatch[2];
  const start=new Date(date+'T'+clock+':00+08:00');if(!Number.isFinite(start.getTime())||new Date(start.getTime()+28800000).toISOString().slice(0,16)!==date+'T'+clock)return null;
  const service=entry.service==='women'?'女子部服務':'創價班',end=new Date(start.getTime()+Number(minutes)*60000),title=entry.district+'地區總會'+(rehearsal?'彩排｜'+service:'｜'+service+'執勤'),location=rehearsal?entry.venue:'文化會堂';
  const description=[service+(rehearsal?'彩排':'總會執勤'),'地區：'+entry.district+'地區','支部：'+entry.branch,'時間為台灣時間（Asia/Taipei）。','原表未提供結束時間；此行程預留 '+minutes+' 分鐘，請依實際安排調整。','加入後，行程不會隨網站更新，請留意最新執勤安排。'].join('\n');
  return {district:entry.district,service:entry.service||'soka',kind,title,location,description,date,clock,start,end};
}
function dutyCalendarStamp(date){return date.toISOString().replace(/[-:]|\.\d{3}/g,'')}
function dutyGoogleCalendarUrl(event){const url=new URL('https://calendar.google.com/calendar/render');url.search=new URLSearchParams({action:'TEMPLATE',text:event.title,dates:dutyCalendarStamp(event.start)+'/'+dutyCalendarStamp(event.end),ctz:'Asia/Taipei',location:event.location,details:event.description}).toString();return url.href}
function dutyICSText(value){return String(value).replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;')}
function dutyICSFold(line){const lines=[];let part='',bytes=0;for(const char of line){const size=new TextEncoder().encode(char).length;if(bytes+size>75){lines.push(part);part=' ';bytes=1}part+=char;bytes+=size}lines.push(part);return lines.join('\r\n')}
function dutyAppleCalendarFile(event){const uid=(event.service==='women'?'women-':'')+encodeURIComponent(event.district)+'-'+event.kind+'-'+dutyCalendarStamp(event.start)+'@district-assembly-2027';return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//District Assembly//Duty Calendar//ZH-TW','CALSCALE:GREGORIAN','METHOD:PUBLISH','BEGIN:VEVENT','UID:'+uid,'DTSTAMP:'+dutyCalendarStamp(new Date()),'DTSTART:'+dutyCalendarStamp(event.start),'DTEND:'+dutyCalendarStamp(event.end),'SUMMARY:'+dutyICSText(event.title),'LOCATION:'+dutyICSText(event.location),'DESCRIPTION:'+dutyICSText(event.description),...(event.service==='women'?[]:['BEGIN:VALARM','TRIGGER:-PT1H','ACTION:DISPLAY','DESCRIPTION:創價班執勤提醒','END:VALARM']),'END:VEVENT','END:VCALENDAR'].map(dutyICSFold).join('\r\n')+'\r\n'}
function showDutyCalendar(entry,provider,options={}){
  const dialog=document.createElement('dialog'),apple=provider==='apple';let fileUrl='';dialog.className='submission-review duty-calendar-dialog'+(entry.service==='women'?' women-duty':'');dialog.setAttribute('aria-labelledby','duty-calendar-heading');dialog.innerHTML=`<div class="review-heading"><h2 id="duty-calendar-heading">加入 ${apple?'Apple':'Google'} 行事曆</h2><p>${esc(entry.district)}地區 · ${esc(dutyServiceName(entry))}執勤安排</p></div><div class="duty-calendar-content"><label class="field"><span>選擇正式日或彩排日</span><select id="duty-calendar-kind"><option value="formal">總會執勤</option><option value="rehearsal">彩排</option></select></label><dl class="duty-calendar-details" id="duty-calendar-details"></dl><label class="field"><span>預留時段</span><select id="duty-calendar-duration"><option value="60">1 小時</option><option value="90">1 小時 30 分鐘</option><option value="120">2 小時</option><option value="180">3 小時</option></select></label><p class="saved-note">原表未提供結束時間，請自行選擇預留時段。加入後，行程不會隨網站自動更新。</p>${apple?'<p class="saved-note">下載 .ics 檔後開啟並確認加入。若 iPhone 僅顯示預覽，可從 Apple「郵件」開啟此檔案附件，或使用 Mac 行事曆匯入。</p>':'<p class="saved-note">會開啟 Google 行事曆新增畫面，請確認內容後儲存。</p>'}</div><div class="review-footer"><div class="actions"><button type="button" class="btn" data-calendar-close>關閉</button><a class="btn primary" id="duty-calendar-link">${apple?'下載 .ics 行事曆檔':'開啟 Google 行事曆'}</a></div></div>`;
  const update=()=>{const event=dutyCalendarEvent(entry,dialog.querySelector('#duty-calendar-kind').value,Number(dialog.querySelector('#duty-calendar-duration').value)),link=dialog.querySelector('#duty-calendar-link');if(fileUrl){URL.revokeObjectURL(fileUrl);fileUrl=''}if(!event){dialog.querySelector('#duty-calendar-details').innerHTML='<p role="status">本場日期或時間尚未確認，請改選其他場次。</p>';link.removeAttribute('href');link.setAttribute('aria-disabled','true');return}link.removeAttribute('aria-disabled');dialog.querySelector('#duty-calendar-details').innerHTML=[['行程',event.title],['開始時間',event.date+' '+event.clock+'（台灣時間）'],['地點',event.location||'待確認']].map(([label,value])=>`<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('');if(apple){fileUrl=URL.createObjectURL(new Blob([dutyAppleCalendarFile(event)],{type:'text/calendar;charset=utf-8'}));link.href=fileUrl;link.download=entry.district+'地區-'+(entry.service==='women'?'女子部服務-':'')+(event.kind==='formal'?'總會執勤':'彩排')+'.ics'}else{link.href=dutyGoogleCalendarUrl(event);link.target='_blank';link.rel='noopener noreferrer'}};
  dialog.querySelector('#duty-calendar-kind').onchange=update;dialog.querySelector('#duty-calendar-duration').onchange=update;dialog.querySelector('[data-calendar-close]').onclick=()=>dialog.close();dialog.onclose=()=>{if(fileUrl)URL.revokeObjectURL(fileUrl);dialog.remove()};document.body.append(dialog);if(['formal','rehearsal'].includes(options.kind))dialog.querySelector('#duty-calendar-kind').value=options.kind;if([60,90,120,180].includes(options.minutes))dialog.querySelector('#duty-calendar-duration').value=String(options.minutes);update();dialog.showModal();
}

let dutyReminderLinkOpened=false;
function openDutyReminderLink(){
  if(dutyReminderLinkOpened||typeof location==='undefined'||!cloudDuty.readAt||cloudDuty.error)return;
  const params=new URLSearchParams(location.search);
  if(params.get('calendar')!=='apple'||params.get('service')!=='soka'||!['formal','rehearsal'].includes(params.get('kind')))return;
  const name=params.get('district'),entry=cloudDuty.entries.find(e=>e.district===name);
  if(!entry||!SCHEDULE.some(s=>s.name===name))return;
  dutyReminderLinkOpened=true;dutyQuery='';dutyBranch='';dutyDistrict=name;go('duty');
  showDutyCalendar({...entry,service:'soka'},'apple',{kind:params.get('kind'),minutes:120});
}

function reportRecord(d,round){return d.meetings.filter(m=>m.kind==='weekly-v1'&&Number(m.round)===Number(round)).slice().sort((a,b)=>(b.updatedAt||'').localeCompare(a.updatedAt||''))[0]}
function reportIssues(m){if(!m)return [];const issues=[];const missing=v=>!String(v??'').trim();const uncertain=v=>/待確認|未確認|待定|未定|待安排/.test(String(v??''));for(const [key,label] of [['recorder','紀錄人'],['meetingTime','開會時間'],['location','會議地點'],['decisions','本次討論與決議']]){if(missing(m[key]))issues.push(label+'未填寫');else if(uncertain(m[key]))issues.push(label+'待確認')}const w=m.weekly||{};let gaps=0;for(let r=0;r<3;r++)for(let c=0;c<5;c++)if(w.targets?.[r]?.[c]===''||w.targets?.[r]?.[c]===undefined)gaps++;if(gaps)issues.push('各部人數目標尚有 '+gaps+' 格未填寫');const work=(w.work||[]).filter(v=>missing(v.person)||uncertain(v.person)||uncertain(v.notes)).length;const program=(w.program||[]).filter(v=>missing(v.person)||uncertain(v.person)||uncertain(v.notes)).length;if(work)issues.push('工作分工尚有 '+work+' 項待確認');if(program)issues.push('程序擔當尚有 '+program+' 項待確認');if(missing(w.districtGoal)||uncertain(w.districtGoal))issues.push('地區祈念目標待確認');if(!w.sandDate)issues.push('沙推運營日期待確認');if(m.pending?.trim()&&!/^(無|無待確認事項|無待辦|不適用)[。\s]*$/.test(m.pending.trim()))issues.push('另有登錄待確認事項');return issues}
function reportState(s,d,round,now=today()){const session=districtWeeklySessions(s)[round-1];if(!session)return {key:'na',label:'不需回報',detail:'本週已完成正式總會',record:null,issues:[]};const m=reportRecord(d,round);const overdue=now>datePlus(session[0],2);if(!m)return {key:'missing',label:'未填寫',detail:overdue?'已超過會後兩日':'尚無本週運營紀錄',overdue,record:null,issues:[]};const issues=reportIssues(m);const confirmed=!issues.length&&m.reporting?.confirmedAt>=(m.updatedAt||'')&&Boolean(m.reporting?.confirmedBy?.trim());return {key:confirmed?(m.cloud?.fileId?'archived':'confirmed'):'pending',label:confirmed?(m.cloud?.fileId?'已歸檔':'已確認'):'待確認',detail:confirmed?(m.cloud?.fileId?'Word 已上傳，內容已確認':'已確認，等待雲端歸檔'):issues.length?issues[0]:'內容已填齊，尚未確認',record:m,issues,overdue}}
function reportRows(){return SCHEDULE.map((s,i)=>{const r=reportState(s,data(s.name),reportRound);if(!reportDemo||r.key==='na')return {schedule:s,...r};const key=['missing','pending','confirmed','archived'][i%4];return {schedule:s,key,label:{missing:'未填寫',pending:'待確認',confirmed:'已確認',archived:'已歸檔'}[key],detail:{missing:'尚未填寫本週資料',pending:'工作分工有 2 項待確認',confirmed:'內容已確認，等待歸檔',archived:'Word 已存入每週資料夾'}[key],record:null,issues:[],demo:true}})}
function reportingPage(){const rows=reportRows(),counts=Object.fromEntries(['missing','pending','confirmed','archived','na'].map(k=>[k,rows.filter(r=>r.key===k).length]));const visible=rows.filter(r=>(reportFilter==='all'||reportFilter==='attention'&&['missing','pending'].includes(r.key)||r.key===reportFilter)&&r.schedule.name.includes(reportQuery));const order={missing:0,pending:1,confirmed:2,archived:3,na:4};visible.sort((a,b)=>order[a.key]-order[b.key]);const session=WEEKLY_SESSIONS[reportRound-1];return `<div class="report-heading"><div><h1>運營回報總覽</h1><p class="muted">先看哪些地區還沒填，再追蹤哪些內容還待確認。</p></div><button class="btn" id="report-demo">${reportDemo?'返回本機資料':'查看示範狀態'}</button></div><div class="report-source ${reportDemo?'is-demo':''}" role="note"><strong>${reportDemo?'示範預覽，不會存入正式紀錄':'目前僅顯示此瀏覽器的紀錄'}</strong><p>${reportDemo?'以下狀態用來預覽完成後的管理畫面。返回本機資料即可查看實際紀錄。':'尚未串接多人共用資料與雲端歸檔。這裡沒有紀錄，不代表其他幹部未回報；共用串接後才可用來催報。'}</p></div><div class="report-controls"><label class="field"><span>運營週次</span><select id="report-round">${WEEKLY_SESSIONS.map(([date,n],i)=>`<option value="${i+1}" ${reportRound===i+1?'selected':''}>${dateLabel(date)} 第${n}次運營</option>`).join('')}</select></label><label class="field"><span>搜尋地區</span><input id="report-search" type="search" placeholder="輸入地區名稱" value="${esc(reportQuery)}"></label></div><div class="report-status-filters" aria-label="回報狀態篩選">${[['attention','需要追蹤',counts.missing+counts.pending],['missing','未填寫',counts.missing],['pending','待確認',counts.pending],['confirmed','已確認',counts.confirmed],...((reportDemo||cloudConnected)?[['archived','已歸檔',counts.archived]]:[]),['all','全部地區',rows.length]].map(([key,label,n])=>`<button class="report-filter ${key===reportFilter?'active':''}" data-report-filter="${key}" aria-pressed="${key===reportFilter}">${label}<b>${n}</b></button>`).join('')}</div><div class="report-results-heading"><h2>${reportFilter==='attention'?'需要追蹤的地區':{missing:'尚未填寫',pending:'資料待確認',confirmed:'已確認的地區',archived:'已歸檔的地區',all:'全部地區'}[reportFilter]}</h2><span class="muted" aria-live="polite">${visible.length} 個地區</span></div><p class="saved-note">${dateLabel(session[0])} 運營 · 回傳提醒：會後兩日內（${dateLabel(datePlus(session[0],2))}） · 本週不需回報 ${counts.na} 個地區。</p><div class="report-table" role="region" aria-label="各地區回報狀態"><div class="report-table-head"><span>地區</span><span>資料填寫</span><span>內容確認</span><span>雲端歸檔</span><span>查看</span></div>${visible.length?visible.map(r=>reportRow(r)).join(''):'<div class="empty">沒有符合篩選的地區。</div>'}</div><details class="report-rules"><summary>狀態如何判斷</summary><p>未填寫：沒有這一週的網站運營紀錄。待確認：資料有缺漏、文字標示待確認，或尚未由幹部確認。已確認：檢查項目填齊且完成確認。雲端歸檔須以實際上傳成功結果為準。</p><p>檢查範圍：紀錄人、開會時間與地點、出席人員、決議、15 格人數、${WEEKLY_WORK.length} 項分工、6 項程序、地區祈念目標、沙推日期及待確認事項。確實無需安排的人員可填「不適用」。</p><p>本週已舉辦完總會的地區顯示不需回報；修改運營紀錄後必須重新確認。</p></details>`}
function reportRow(r){const s=r.schedule,m=r.record,entered=!['missing','na'].includes(r.key),confirmed=['confirmed','archived'].includes(r.key);return `<details class="report-row ${r.key}"><summary><span class="report-district"><b>${s.name}地區</b><small>${esc(r.detail)}</small></span><span data-label="資料填寫"><span class="report-badge ${r.key==='na'?'neutral':entered?'complete':'missing'}">${r.key==='na'?'不需回報':entered?'已填寫':'未填寫'}</span></span><span data-label="內容確認"><span class="report-badge ${confirmed?'complete':entered?'pending':'neutral'}">${r.key==='na'?'—':confirmed?'已確認':entered?'待確認':'尚未填寫'}</span></span><span data-label="雲端歸檔"><span class="report-badge ${r.key==='archived'||m?.cloud?.fileId?'complete':'neutral'}">${r.key==='na'?'—':m?.cloud?.fileId?'已歸檔':r.demo?r.key==='archived'?'已歸檔':'尚未上傳':'尚未串接'}</span></span><span class="report-expand">展開</span></summary><div class="report-row-body">${r.demo?'<p>示範資料僅供查看狀態，不能儲存或確認。</p>':r.key==='na'?'<p>正式總會已結束，本週不再安排運營回報。</p>':m?`<p><b>紀錄人：</b>${esc(m.recorder||'未填寫')}　<b>更新：</b>${esc(new Date(m.updatedAt).toLocaleString('zh-TW'))}</p>${r.issues.length?`<h3>需要補齊或確認</h3><ul>${r.issues.map(v=>`<li>${esc(v)}</li>`).join('')}</ul>`:'<p>自動檢查項目已填齊，請由幹部核對實際內容。</p>'}<details class="report-content"><summary>查看本次紀錄內容</summary>${reportRecordContent(m)}</details>${confirmed?`<p class="report-confirmed-by">已由 ${esc(m.reporting.confirmedBy)} 於 ${esc(new Date(m.reporting.confirmedAt).toLocaleString('zh-TW'))} 確認。${m.cloud?.fileId?'Word 已歸檔。':'雲端尚未串接。'}</p>`:!r.issues.length?`<form class="report-confirm-form" data-review-title="運營內容確認" data-report-district="${s.name}" data-report-id="${esc(m.id)}">${field('確認人姓名','confirmedBy','','text',false,true)}<p class="saved-note">請先核對上方紀錄，再確認內容。</p><button class="btn primary" type="submit">確認這份運營資料</button></form>`:''}${true?`<button class="btn" data-report-edit="${s.name}" data-report-id="${esc(m.id)}">修改這份紀錄</button>`:''}`:`<p>目前此瀏覽器沒有${s.name}地區第${WEEKLY_SESSIONS[reportRound-1][1]}次運營紀錄。</p>${true?`<button class="btn primary" data-report-new="${s.name}">填寫本週運營紀錄</button>`:'<p class="saved-note">其他地區目前尚未套用新的運營表格，先保留總覽位置。</p>'}`}</div></details>`}
function needsConfirmation(value){const text=String(value??'').trim();if(!text||/^(無|無待確認事項|無待辦|不適用|已確認)[。\s]*$/.test(text))return false;return /待確(?:認)?|未確認|待定|未定|待安排|待區安排|待討論|討論中|待詢問|下次出爐|暫定|未填寫/.test(text)}
function bindConfirmationInputs(){
  const root=$('#content');if(!root)return;
  const selector='form input[type="text"],form input:not([type]),form textarea,form select';
  const update=el=>{if(!el.matches(selector))return;const value=el.tagName==='SELECT'?el.selectedOptions[0]?.textContent:el.value;el.classList.toggle('needs-confirmation',needsConfirmation(value));};
  root.querySelectorAll(selector).forEach(update);
  if(!root.dataset.confirmationBound){root.addEventListener('input',e=>update(e.target));root.addEventListener('change',e=>update(e.target));root.dataset.confirmationBound='true';}
}
function confirmationBadge(pending){return pending?'<span class="confirmation-badge">需確認</span>':''}
function recordDetailRow(label,html,pending=false){return `<div${pending?' class="needs-confirmation"':''}><dt>${esc(label)}</dt><dd>${confirmationBadge(pending)}${html}</dd></div>`}
function reportRecordContent(m){const w=m.weekly;return `<dl class="report-record-content">${[['開會日期',m.date],['開會時間',m.meetingTime],['會議地點',m.location],['紀錄人',m.recorder],['紀錄人部別',m.department],['出席人員',m.attendees],['導讀人員',m.reading],['沙推日期',w.sandDate],['地區祈念目標',w.districtGoal],['個人目標',w.personalGoal],['上次決議追蹤',m.previous],['本次決議',m.decisions],['待確認事項',m.pending],['下次運營事項',w.nextAgenda],['下次開會日期',m.nextDate]].map(([k,v])=>recordDetailRow(k,esc(v||'未填寫'),needsConfirmation(v))).join('')}${w.targets.map((row,i)=>recordDetailRow(WEEKLY_TARGET_ROWS[i],row.map((v,c)=>WEEKLY_GROUPS[c]+'：'+(v===''?'未填寫':esc(v))).join('；'))).join('')}${[...w.work,...w.program.map(v=>typeof AssemblyRoster!=='undefined'?AssemblyRoster.welcomeRow(v):v)].map(v=>recordDetailRow((v.department||'程序')+' · '+v.role,esc(v.person||'未填寫')+(v.notes?'｜'+esc(v.notes):''),!String(v.person||'').trim()||needsConfirmation(v.person)||needsConfirmation(v.notes))).join('')}</dl>${reportSupplement(m)}`}

function confirmReport(name,id,by){if(cloudEnabled()){cloudConfirm(name,id,by);return false}if(!by.trim())throw Error('請填寫確認人姓名');const next=structuredClone(state),d=next.districts[name],m=d?.meetings.find(v=>v.id===id);if(!m||reportIssues(m).length)throw Error('資料仍有待確認項目，請先補齊');m.reporting={confirmedAt:new Date().toISOString(),confirmedBy:by.trim()};d.updatedAt=new Date().toISOString();return persist(next)}
function bindReporting(){if(page!=='reporting')return;$('#report-round').onchange=e=>{if(!discard()){e.target.value=String(reportRound);return}reportRound=Number(e.target.value);render()};$('#report-search').oninput=e=>{if(e.isComposing)return;if(!discard()){e.target.value=reportQuery;return}reportQuery=e.target.value;const start=e.target.selectionStart;render();const input=$('#report-search');input.focus();if(start!==null)input.setSelectionRange(start,start)};$('#report-search').oncompositionend=e=>$('#report-search').oninput({target:e.target,isComposing:false});$('#report-demo').onclick=()=>{if(!discard())return;reportDemo=!reportDemo;if(reportFilter==='archived')reportFilter='all';render()};document.querySelectorAll('[data-report-filter]').forEach(b=>b.onclick=()=>{if(!discard())return;reportFilter=b.dataset.reportFilter;render()});document.querySelectorAll('[data-report-new],[data-report-edit]').forEach(b=>b.onclick=()=>{const name=b.dataset.reportNew||b.dataset.reportEdit;if(!discard())return;page='district';selected=name;tab='meeting';editId=b.dataset.reportId||null;render();if(!editId){const f=$('#meeting-form[data-weekly]');if(f){f.elements.round.value=String(reportRound);f.elements.round.onchange();dirty=false}}window.scrollTo({top:0})});document.querySelectorAll('.report-confirm-form').forEach(f=>f.onsubmit=e=>{e.preventDefault();try{if(confirmReport(f.dataset.reportDistrict,f.dataset.reportId,f.elements.confirmedBy.value))render()}catch(err){toast(err.message)}})}
function overview(){return `<div class="head"><div><h1>地區工作區</h1><p class="muted">選擇地區，查看籌備安排、填寫運營紀錄或下載文件。</p></div></div><div class="toolbar"><label class="sr-only" for="search">搜尋地區</label><input id="search" type="search" placeholder="搜尋地區名稱…" value="${esc(query)}"><label class="sr-only" for="filter">場次篩選</label><select id="filter"><option value="all">所有場次</option><option value="upcoming">總會時間未到</option><option value="rehearsed">彩排時間已到</option><option value="ended">總會已結束</option></select><span id="result-count" class="muted"></span></div><div id="cards"></div><p class="page-footnote">活動日期：2026/12/03–12/27 · 金色節點為彩排，藍色終點為正式總會。</p>`}
function normalizeName(value){return String(value??'').normalize('NFKC').replace(/\s+/g,'').toLocaleLowerCase()}
function staffSearchRecords(query){
 const q=normalizeName(query);if(!q)return [];
 const results=[];
 for(const s of SCHEDULE){const d=overviewCurrentData(data(s.name));
  for(const role of Object.keys(d.staff).filter(r=>!['notes','聚點禮物份數','校稿日期'].includes(r))){const value=d.staff[role];if(value&&normalizeName(value).includes(q))results.push({district:s.name,role,value,source:'工作分工',tab:'summary'})}
  for(const m of d.meetings)for(const [key,role] of [['recorder','會議紀錄人'],['host','會議司儀'],['reading','共讀／領讀及心得分享人員']]){const value=m[key];if(value&&normalizeName(value).includes(q))results.push({district:s.name,role,value,source:`第 ${m.round} 次運營會 · ${m.date}`,tab:'meeting'})}
 }
 const seen=new Set();
 const serviceEntries=(cloudDuty.entries||[]).map(entry=>({entry,service:'soka'})).concat((typeof cloudWomenDuty!=='undefined'?cloudWomenDuty.entries||[]:[]).map(entry=>({entry,service:'women'})));
 for(const {entry:raw,service} of serviceEntries){if(!SCHEDULE.some(s=>s.name===raw.district))continue;const entry=dutyScheduleEntry({...raw,service});
  const people=[{role:service==='women'?'女子部服務負責人':'創價班負責人',value:entry.leader},...(entry.members||[]).map(value=>({role:service==='women'?'女子部服務人員':'創價班員',value}))];
  for(const {role,value} of people){if(!value||!normalizeName(value).includes(q))continue;const key=JSON.stringify([service,entry.district,role,normalizeName(value)]);if(seen.has(key))continue;seen.add(key);results.push({district:entry.district,role,value,source:service==='women'?'女子部服務執勤表':'創價班執勤表',duty:entry})}
 }
 return results;
}
function searchStaff(){const q=normalizeName(staffQuery),target=$('#staff-search-results');if(!target)return;if(!q){target.innerHTML='<p class="search-prompt muted">輸入姓名後，這裡會顯示查詢結果。</p>';return}
 const results=staffSearchRecords(staffQuery),regions=new Set(results.map(r=>r.district));
 const dutyStatus=cloudDuty.error?'創價班執勤資料暫時無法讀取，這次結果尚未包含該表。':!cloudDuty.readAt?'創價班執勤資料讀取中，完成後會一併更新搜尋結果。':'';
 target.innerHTML=(results.length?`<p class="search-summary">找到 <b>${results.length}</b> 筆相關紀錄，涵蓋 <b>${regions.size}</b> 個地區</p><div class="staff-results">${results.map(r=>`<article class="staff-result"><div><span class="tag">${esc(r.district)}地區</span><h3>${esc(r.role)}</h3><p>${esc(r.value)}</p><small class="muted">來源：${esc(r.source)}</small>${r.duty?`<p class="saved-note">正式日：${esc(r.duty.date)}（${esc(r.duty.weekday)}） ${esc(r.duty.time)} · 文化會堂<br>彩排日：${esc(r.duty.rehearsalDate)}（${esc(r.duty.rehearsalWeekday)}） ${esc(r.duty.rehearsalTime)} · ${esc(r.duty.venue||'地點待確認')}</p>`:''}</div>${r.duty?`<button class="btn" data-staff-duty="${esc(r.district)}" data-staff-service="${r.duty.service}">查看${r.duty.service==='women'?'女子部服務':'創價班'}執勤 →</button>`:`<button class="btn" data-open="${esc(r.district)}" data-tab="${r.tab}">查看分工與紀錄 →</button>`}</article>`).join('')}</div>`:'<div class="empty">找不到「'+esc(staffQuery.trim())+'」的相關紀錄。請確認姓名，或確認運營紀錄與創價班執勤表是否已更新。</div>')+(dutyStatus?`<p class="saved-note" role="status">${esc(dutyStatus)}</p>`:'');
 bindOpens();target.querySelectorAll('[data-staff-duty]').forEach(button=>button.onclick=()=>{dutyQuery=staffQuery;dutyDistrict=button.dataset.staffDuty;dutyBranch='';go(button.dataset.staffService==='women'?'women-duty':'duty')});
}
function districtCard(s){const d=overviewCurrentData(data(s.name)),c=completion(d),[label,cls]=activityStatus(s),isPinned=pinned.includes(s.name),ended=activityEnded(s);return `<article class="district-card ${ended?'ended-card':''} ${isPinned?'pinned-card':''}"><div class="district-title"><h3>${s.name}地區</h3><div class="card-controls"><span class="tag ${cls}">${label}</span><button class="pin-button ${isPinned?'is-pinned':''}" data-pin="${s.name}" aria-label="${isPinned?'取消釘選':'釘選'}${s.name}地區" aria-pressed="${isPinned}"><span aria-hidden="true">${isPinned?'★':'☆'}</span> ${isPinned?'已釘選':'釘選'}</button></div></div><div class="dates"><div><small>正式總會</small><b>${dateLabel(s.date)}</b><p>${s.time} · 距活動 ${days(s.date)} 天</p></div><div><small>彩排</small><b>${dateLabel(s.rehearsal)}</b><p>${s.rehearsalTime} · ${s.venue}</p></div></div>${timeline(s)}<div class="card-bottom"><span>籌備 ${c.done}/${c.total} 項 · 紀錄 ${d.meetings.length} 份</span><button class="btn" data-open="${s.name}" data-tab="summary" ${ended?'disabled aria-disabled="true" title="總會已結束"':''}>${ended?'舉辦完畢':'進入工作區 →'}</button></div></article>`}
function cards(){const arr=SCHEDULE.filter(s=>s.name.includes(query)&& (filter==='all'||filter==='upcoming'&&Date.now()<timeMs(s.date,s.time)||filter==='rehearsed'&&Date.now()>=timeMs(s.rehearsal,s.rehearsalTime)&&Date.now()<timeMs(s.date,s.time)||filter==='ended'&&activityEnded(s)));const favorites=arr.filter(s=>pinned.includes(s.name)),others=arr.filter(s=>!pinned.includes(s.name));const searching=query.trim()!==''||filter!=='all';$('#result-count').textContent=arr.length+' 個地區';$('#cards').innerHTML=`<section aria-labelledby="pinned-title"><div class="pin-section-heading"><h3 id="pinned-title">我的釘選 <span class="muted">${favorites.length}</span></h3><small class="muted">個人釘選 · 僅保存在此瀏覽器</small></div><div class="district-grid" id="pinned-cards">${favorites.length?favorites.map(districtCard).join(''):`<div class="empty wide">${pinned.length?'沒有符合目前篩選的釘選地區。':'尚未釘選地區。點選下方「選擇你的地區」，按卡片上的「釘選」，即可固定顯示。'}</div>`}</div></section><details class="other-districts" id="other-districts" ${otherDistrictsOpen||searching?'open':''}><summary><span>選擇你的地區 <span class="other-count">${others.length}</span></span><span class="collapse-hint">展開／收合</span></summary><div class="district-grid" id="other-cards">${others.length?others.map(districtCard).join(''):'<div class="empty wide">沒有其他符合條件的地區。</div>'}</div></details>`;$('#other-districts').ontoggle=e=>{if(!searching)otherDistrictsOpen=e.target.open};document.querySelectorAll('[data-pin]').forEach(b=>b.onclick=()=>{const focusName=b.dataset.pin;togglePin(focusName);const moved=document.querySelector(`[data-pin="${focusName}"]`);if(moved&&(!moved.closest('details')||moved.closest('details').open))moved.focus();else $('#other-districts summary').focus()});bindOpens()}

const DISTRICT_TABS=[['summary','地區總覽','M3 10l9-7 9 7v10H3z M9 20v-7h6v7'],['meeting','會議紀錄','M6 3h12v18H6z M9 8h6 M9 12h6 M9 16h4'],['staff','工作分工','M9 7a3 3 0 1 0 6 0a3 3 0 1 0-6 0 M5 21v-3a7 7 0 0 1 14 0v3'],['counts','人數統計','M5 20V12 M12 20V4 M19 20V8 M3 20h18'],['tasks','籌備進度','M9 6h12 M9 12h12 M9 18h12 M3 6l1 1 2-2 M3 12l1 1 2-2 M3 18l1 1 2-2'],['uploads','幸福1+1稿件與PPT','M12 16V3 M7 8l5-5 5 5 M4 15v6h16v-6'],['sandplay','相關下載','M12 3v12 M7 10l5 5 5-5 M4 16v5h16v-5']];
function tabIcon(path){return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path.split(' M').map((p,i)=>`<path d="${i?'M':''}${p}"/>`).join('')}</svg>`}
function districtTabs(){return DISTRICT_TABS.filter(([key])=>['summary','meeting','uploads','sandplay'].includes(key)).map(([key,label,icon])=>[key,key==='meeting'?'運營紀錄':label,icon])}
function districtNavigation(){return `<nav class="district-navigation" aria-label="${esc(selected)}地區功能"><div class="tabs">${districtTabs().map(([k,v,icon])=>`<a href="${esc(routeHref('district',selected,k))}" ${tab===k?'aria-current="page"':''} class="${tab===k?'active':''}${k==='sandplay'?' sandplay-nav':''}" data-route="district" data-district="${esc(selected)}" data-tab="${k}">${tabIcon(icon)}<span>${v}</span></a>`).join('')}</div></nav>`}
function bindDistrictNavigation(){}
function district(){const s=SCHEDULE.find(x=>x.name===selected),d=data();return `<button class="text-btn" id="back">← 返回所有地區</button><div class="head"><div><h1>${esc(selected)}地區</h1><p class="muted">正式 ${dateLabel(s.date)} ${s.time}　／　彩排 ${dateLabel(s.rehearsal)} ${s.rehearsalTime}</p></div><label class="unit"><span>切換地區</span><select id="district-select">${SCHEDULE.map(x=>`<option ${x.name===selected?'selected':''}>${esc(x.name)}</option>`).join('')}</select></label></div>${districtNavigation()}<div id="district-tab-panel">${tab==='summary'?summary(s,d):tab==='sandplay'?sandplayDownloadPage(s):tab==='uploads'?uploadArea(d):meeting(d)}</div>`}

function summary(s,d){return consolidatedSummary(s,d)}
const GOOGLE_FORM_ROUTES={
  "formId": "1FAIpQLSc25H7Xc0h5Mc68XCKI7YHaSD1rabAeTkKORuUAiiMnhxb4bw",
  "branchEntry": "entry.71311095",
  "verifiedOn": "2026-10-19",
  "routes": [
    {
      "branch": "大興本部復興支部",
      "entry": "entry.290489649",
      "options": [
        "建成地區仁和組",
        "建成地區新榮組",
        "建成地區長春組",
        "大東地區南門組",
        "大東地區建中組",
        "大東地區大智組",
        "健康地區福平組",
        "健康地區福興組",
        "健康地區永和組"
      ]
    },
    {
      "branch": "大興本部高工支部",
      "entry": "entry.130705549",
      "options": [
        "烏日地區高鐵組",
        "烏日地區學田組",
        "烏日地區成功組",
        "明道地區仁德組",
        "明道地區九德組",
        "明道地區光德組",
        "樹義地區福康組",
        "樹義地區樹德組",
        "樹義地區福田組",
        "和平地區大慶組",
        "和平地區德富組",
        "和平地區福順組"
      ]
    },
    {
      "branch": "大里本部新里支部",
      "entry": "entry.824501397",
      "options": [
        "十九甲地區新仁組",
        "十九甲地區立德組",
        "十九甲地區立仁組",
        "塗城地區瑞隆組",
        "塗城地區仁化組",
        "塗城地區仁美組",
        "塗城地區美群組",
        "成功地區東湖組",
        "成功地區瑞城組",
        "成功地區金城組",
        "成功地區草湖組"
      ]
    },
    {
      "branch": "大里本部益民支部",
      "entry": "entry.1154297234",
      "options": [
        "永興地區東興組",
        "永興地區大榮組",
        "永興地區永隆組",
        "內新地區東昇組",
        "內新地區東榮組",
        "內新地區中新組",
        "德芳地區長榮組",
        "德芳地區至聖組",
        "德芳地區新田組"
      ]
    },
    {
      "branch": "太平本部東平支部",
      "entry": "entry.627718510",
      "options": [
        "樂業地區新光組",
        "樂業地區東英組",
        "樂業地區東信組",
        "新坪地區新高組",
        "新坪地區新吉組",
        "新坪地區新城組",
        "長億地區中政組",
        "長億地區永成組",
        "長億地區興平組",
        "長億地區小鎮組"
      ]
    },
    {
      "branch": "太平本部勤益支部",
      "entry": "entry.483846545",
      "options": [
        "坪林地區豐年組",
        "坪林地區光華組",
        "坪林地區光明組",
        "宜昌地區宜佳組",
        "宜昌地區宜欣組",
        "宜昌地區東村組",
        "光興地區光隆組",
        "光興地區興隆組",
        "光興地區建國組"
      ]
    },
    {
      "branch": "大興本部日峰支部",
      "entry": "entry.349589654",
      "options": [
        "喀哩地區東園組",
        "喀哩地區光明組",
        "喀哩地區南里組",
        "萬豐地區四德組",
        "萬豐地區六股組",
        "萬豐地區樹仁組",
        "霧峰地區中正組",
        "霧峰地區吉峰組",
        "霧峰地區桐林組"
      ]
    }
  ]
};
const formGroupSelections={};
function selectedFormRoute(name=selected){return GOOGLE_FORM_ROUTES.routes.find(r=>r.options.some(v=>v.startsWith(name+'地區')))}
function externalFormUrl(name=selected,group=formGroupSelections[name]||'',embed=false){const route=selectedFormRoute(name);const url=new URL('https://docs.google.com/forms/d/e/'+GOOGLE_FORM_ROUTES.formId+'/viewform');url.searchParams.set('usp','pp_url');if(embed)url.searchParams.set('embedded','true');if(route){url.searchParams.set(GOOGLE_FORM_ROUTES.branchEntry,route.branch);if(route.options.includes(group)&&group.startsWith(name+'地區'))url.searchParams.set(route.entry,group)}return url.href}
function externalMeeting(d){const route=selectedFormRoute();const options=route?route.options.filter(v=>v.startsWith(selected+'地區')):[];const current=formGroupSelections[selected]||'';return `<section class="panel form-entry"><h2>總會紀錄表</h2><p class="muted">使用女子部原有的 Google 表單回報，填寫及照片上傳依原表單規則辦理。</p><div class="form-context"><div><small>目前地區</small><strong>${esc(selected)}地區</strong></div><div><small>對應支部</small><strong>${esc(route?.branch||'尚未確認對應支部')}</strong></div></div>${route?`<label class="field form-group-field"><span>請選擇這次回報的組別</span><select id="report-group"><option value="">請選擇組別…</option>${options.map(v=>`<option value="${esc(v)}" ${current===v?'selected':''}>${esc(v)}</option>`).join('')}</select></label>`:'<p class="notice">目前表單尚無此地區的對應選項，開啟後請自行確認。</p>'}<div id="google-form-content">${formEntryContent(current)}</div></section>${d.meetings.length?`<details class="panel archived-meetings"><summary>先前儲存的網站會議紀錄（${d.meetings.length} 份）</summary><p class="saved-note">以下為舊版保存在此瀏覽器的紀錄，未提交到 Google 表單，可至「備份與匯出」下載保留。</p>${d.meetings.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(m=>`<article class="record"><h3>第 ${esc(m.round)} 次運營會 · ${esc(m.date)}</h3><small class="muted">紀錄人：${esc(m.recorder)}</small><p>${esc(m.decisions)}</p><details><summary>查看完整舊紀錄</summary>${[['紀錄人部別',m.department],['會議地點',m.location],['司儀',m.host],['共讀',m.reading],['區傳達',m.announcements],['上次決議',m.previous],...reports.map(r=>[r,m.reports?.[r]]),['待確認事項',m.pending],['下次開會',m.nextDate],['回傳狀態',m.returnStatus],['回傳日期',m.returnedAt],['附件連結',m.attachment]].map(([label,value])=>`<p><b>${esc(label)}</b><br>${esc(value||'未填寫')}</p>`).join('')}</details></article>`).join('')}</details>`:''}`}
function formEntryContent(group){if(!group)return '<p class="form-empty muted">選擇組別後，會自動帶入對應支部與地區組別。</p>';return `<div class="form-open-bar"><p>將帶入：<b>${esc(group)}</b>。進入後填寫姓名及回報內容，最後按 Google 表單內的「提交」。</p><a class="btn primary" id="open-google-form" href="${esc(externalFormUrl())}" target="_blank" rel="noopener noreferrer">進入頁面填寫</a></div><p class="saved-note">表單含登入與照片上傳，將另開 Google 填寫頁。支部與組別已預先帶入；若出現草稿選擇，請核對使用的是本次選取的組別。</p><p class="saved-note">提交結果以 Google 表單的完成畫面為準。網站目前無法讀取表單回覆，首頁舊版紀錄份數不包含這份表單的新回報。</p>`}
function bindGoogleForm(){const select=$('#report-group');if(select)select.onchange=e=>{formGroupSelections[selected]=e.target.value;$('#google-form-content').innerHTML=formEntryContent(e.target.value)}}

function wholeReportChange(forms){const f=new FormData(forms[1]),t=new FormData(forms[2]);return {counts:Object.fromEntries(groups.map((g,i)=>[g,Object.fromEntries(['target','invited'].map(k=>[k,Number(f.get('count'+i+'-'+k))]))])),countDate:String(f.get('countDate')||''),counter:String(f.get('counter')||'').trim(),countNotes:String(f.get('countNotes')||''),tasks:Object.fromEntries(tasks.map((_,i)=>[i,String(t.get('task'+i)||'尚未開始')])),taskNotes:String(t.get('taskNotes')||'')}}
function wholeReportBase(d){return structuredClone({counts:Object.fromEntries(Object.entries(d.counts||{}).map(([g,row])=>[g,Object.fromEntries(['target','invited'].filter(k=>row[k]!==undefined).map(k=>[k,row[k]]))])),countDate:d.countDate||'',counter:d.counter||'',countNotes:d.countNotes||'',tasks:d.tasks||{},taskNotes:d.taskNotes||''})}
function bindWholeReport(){
  const button=$('#submit-whole-report');if(!button)return;
  const forms=[$('#meeting-form'),$('#counts-form'),$('#tasks-form')],baseRecord=weeklyRecordFromForm(forms[0],editId),baseChange=wholeReportBase(data());let submitting=false,recorderEmailDraft='';
  const send=async e=>{e?.preventDefault();if(submitting||cloudBusy)return;if(!cloudConnected){toast('尚未連接雲端，請稍後再送出。輸入內容仍保留。');return}
    for(const form of forms)if(!form.reportValidity()){form.querySelector(':invalid')?.scrollIntoView({block:'center'});return}
    if(!forms[0].elements.recorder.value.trim()||!forms[0].elements.decisions.value.trim()){toast('請填寫紀錄人及本次討論內容與決議。');return}
    if(!forms[1].elements.counter.value.trim()){forms[1].elements.counter.focus();toast('請填寫統計人姓名。');return}
    const record=weeklyRecordFromForm(forms[0],editId),change=wholeReportChange(forms);try{validateWeeklyRecord(record)}catch(error){toast(error.message);return}submitting=true;
    try{const review={dataset:{reviewTitle:'全部資料：運營紀錄、人數統計、籌備進度'},elements:forms.flatMap(f=>Array.from(f.elements))},emailCopy={value:recorderEmailDraft};if(await reviewSubmission(review,emailCopy)){recorderEmailDraft=emailCopy.value;await cloudSaveWholeReport({record,change,baseRecord,baseChange,recipientEmail:recorderEmailDraft})}}finally{submitting=false}
  };
  button.onclick=send;forms.forEach(f=>f.onsubmit=send);
}
function conflictFieldLabel(path){
  if(path[0]==='change'){if(path[1]==='counts')return '人數統計 · '+path[2]+' · '+({target:'目標',invited:'已邀約'}[path[3]]||'人數');if(path[1]==='tasks')return '籌備進度 · '+(tasks[Number(path[2])]?.[0]||'狀態');return {countDate:'統計日期',counter:'統計人',countNotes:'人數備註',taskNotes:'進度備註'}[path[1]]||'統計與進度'}
  if(path[1]==='weekly'){const kind=path[2],index=Number(path[3]);if(kind==='work')return '工作分工 · '+(WEEKLY_WORK[index]?.[1]||'人員')+(path[4]==='notes'?'備註':'');if(kind==='program')return '程序 · '+(WEEKLY_PROGRAM[index]?.[0]||'擔當')+(path[4]==='notes'?'備註':'');if(kind==='plan')return '運營日期安排 · 第'+(index+1)+'項';if(kind==='targets')return (WEEKLY_GROUPS[Number(path[4])]||'各部')+' · '+(WEEKLY_TARGET_ROWS[index]||'人數目標');return {sandDate:'沙推日期',districtGoal:'地區祈念目標',nextAgenda:'下次運營提報事項'}[kind]||'運營安排'}
  return {date:'開會日期',round:'運營場次',meetingTime:'開會時間',location:'會議地點',recorder:'紀錄人',department:'紀錄人部別',reading:'導讀人員',previous:'上次決議追蹤',decisions:'本次討論內容與決議',pending:'待確認事項',nextDate:'下次開會日期'}[path[1]]||'會議紀錄';
}
function resolveReportConflict(result){return new Promise(resolve=>{
  const display=v=>typeof v==='object'?JSON.stringify(v,null,2):String(v??'').trim()||'未填寫',dialog=document.createElement('dialog');dialog.className='submission-review report-conflict';dialog.setAttribute('aria-labelledby','conflict-heading');
  dialog.innerHTML=`<div class="review-heading"><h2 id="conflict-heading">同地區資料已更新，請核對差異</h2><p>你的輸入仍保留。不同欄位的修改已合併；以下欄位請逐項選擇要保留的內容。</p></div><form id="conflict-choices"><div class="review-content">${result.conflicts.map((c,i)=>`<fieldset class="conflict-field"><legend>${esc(conflictFieldLabel(c.path))}</legend><label><input type="radio" name="choice${i}" value="mine" required><span><b>保留我的填寫</b><span class="conflict-value">${esc(display(c.mine))}</span></span></label><label><input type="radio" name="choice${i}" value="latest" required><span><b>使用雲端最新內容</b><span class="conflict-value">${esc(display(c.latest))}</span></span></label></fieldset>`).join('')}</div><div class="review-footer"><p class="saved-note">完成核對後才會送出，不會自動覆蓋其他人的修改。</p><div class="actions"><button type="button" class="btn" data-conflict-cancel>返回修改，保留輸入</button><button class="btn primary" type="submit">核對完成，送出全部資料</button></div></div></form>`;
  const finish=value=>{dialog.close();dialog.remove();resolve(value)};dialog.querySelector('[data-conflict-cancel]').onclick=()=>finish(null);dialog.oncancel=e=>{e.preventDefault();finish(null)};
  dialog.querySelector('form').onsubmit=e=>{e.preventDefault();const choices=new FormData(e.target),merged=structuredClone(result.merged);result.conflicts.forEach((c,i)=>{let node=c.path[0]==='meeting'?merged.record:merged.change;const keys=c.path.slice(1);for(const k of keys.slice(0,-1)){if(!node[k]||typeof node[k]!=='object')node[k]={};node=node[k]}node[keys.at(-1)]=choices.get('choice'+i)==='mine'?c.mine:c.latest});finish(merged)};
  document.body.append(dialog);dialog.showModal();
})}
function reportSupplement(m){if(!m.statistics||!m.preparation)return '';const st=m.statistics,pr=m.preparation;return `<h3>本次送出的人數統計</h3><p>統計日期：${esc(st.countDate)} · 統計人：${esc(st.counter)}</p><div class="table-wrap"><table><thead><tr><th>分類</th><th>人數目標</th><th>已邀約</th></tr></thead><tbody>${groups.map(g=>`<tr><th>${g}</th><td>${esc(st.counts[g]?.target??'')}</td><td>${esc(st.counts[g]?.invited??'')}</td></tr>`).join('')}</tbody></table></div>${st.countNotes?`<p>備註：${esc(st.countNotes)}</p>`:''}<h3>本次送出的籌備進度</h3><ul>${tasks.map(([label],i)=>`<li>${label}：${esc(pr.tasks[i])}</li>`).join('')}</ul>${pr.taskNotes?`<p>進度備註：${esc(pr.taskNotes)}</p>`:''}`}

function meeting(d){const current=overviewCurrentData(d);const sections=weeklyMeeting(current)+counts(current)+taskForm(current);return operatingAgenda()+'<p class="notice">本頁的運營紀錄、人數統計與籌備進度會一起送出。填寫完成後，請按最下方「確認並送出全部資料」。</p>'+sections.replace(/<div class="form-footer">[\s\S]*?<\/div>(?=<\/form>)/g,match=>match.includes('cancel-edit')?'<div class="actions"><button class="btn" type="button" id="cancel-edit">取消編輯</button></div>':'')+'<section class="panel whole-report-submit" aria-label="整頁送出"><p id="whole-report-status" role="status">本頁資料尚未送出</p><p class="saved-note">一次儲存運營紀錄、人數統計與籌備進度，並產生 Word 上傳。本頁所有備註皆可留白。</p><button type="button" class="btn primary" id="submit-whole-report">確認並送出全部資料</button></section>'}
function operatingAgenda(){
  const rows=[
    ['勤行唱題',10,'壯婦職務最高幹部',[]],
    ['報告程序',1,'地區男子部長',[]],
    ['共讀《創價新聞》\n第四版【信心園地】',10,'四部輪值',[]],
    ['傳達本次運營重點',10,'地區男、女子部長',['地區友好總會企劃案\n（第一次運營報告）','總會運營注意事項\n（第一次運營報告）','報告上次待議事項']],
    ['各部組報告',15,'四部地區正長/各部組負責人',['報告上次待議事項及目前進度']],
    ['議題協商',30,'以四部地區正長中心合議',[]],
    ['本次決議報告',5,'地區女子部長',[]],
    ['指導',5,'壯婦職務最高幹部',[]],
    ['題目三唱',1,'壯婦職務最高幹部',[]]
  ];
  return `<section class="panel operating-agenda" aria-labelledby="operating-agenda-heading"><h2 id="operating-agenda-heading">每週地區總會運營程序一覽表</h2><p class="agenda-location">地點、時間：地區據點、晚上 <strong>19:30</strong></p><table class="operating-agenda-table"><thead><tr><th scope="col">序</th><th scope="col">程序</th><th scope="col">時間</th><th scope="col">擔當者</th><th scope="col">內容</th></tr></thead><tbody>${rows.map(([program,minutes,owner,items],i)=>`<tr><td class="agenda-number">${i+1}</td><th scope="row" class="agenda-program">${esc(program)}</th><td class="agenda-time"><span class="agenda-cell-label">時間</span>${minutes}</td><td class="agenda-owner"><span class="agenda-cell-label">擔當者</span>${esc(owner)}</td><td class="agenda-content">${items.length?'<span class="agenda-cell-label">內容</span><ol>'+items.map(item=>`<li>${esc(item)}</li>`).join('')+'</ol>':''}</td></tr>`).join('')}</tbody></table><p class="agenda-notice agenda-report-note">備註：每週運營紀錄表請地區女子部長，於每次運營會後兩日內循女子部企劃管道回傳區女子部企劃長彙整。</p></section>`;
}
function weeklyInput(label,name,value='',type='text',readonly=false){return `<input aria-label="${esc(label)}" name="${esc(name)}" type="${type}" ${type==='number'?'min="0" max="100000" step="1"':''} ${readonly?'readonly':''} value="${esc(value)}" maxlength="10000">`}
function districtWeeklySessions(s){return s.name==='長億'?CHANGYI_SESSIONS:WEEKLY_SESSIONS.filter(v=>v[0]<s.date)}
function flexibleWeeklyDate(name,index){return name==='長億'&&(index===4||index===5)}
function validWeeklyDate(value){return /^2026-\d{2}-\d{2}$/.test(value)&&!Number.isNaN(Date.parse(value+'T12:00:00Z'))&&new Date(value+'T12:00:00Z').toISOString().slice(0,10)===value}
function effectiveWeeklySessions(s,m){const plan=m?.weekly?.plan||[];return districtWeeklySessions(s).map(([date,n],i)=>[flexibleWeeklyDate(s.name,i)&&validWeeklyDate(plan[i]?.date)?plan[i].date:date,n])}
function sameWeeklyRecord(a,b){return a.kind==='weekly-v1'&&(b.district==='長億'&&[5,6].includes(Number(b.round))?Number(a.round)===Number(b.round):a.date===b.date)}
function weeklySandDate(s,m){const allowed=effectiveWeeklySessions(s,m).map(v=>v[0]);const date=m.weekly?.sandDate??m.weekly?.plan?.find(v=>v.label==='沙推')?.date??'';return allowed.includes(date)?date:''}
function weeklyPlan(s,m,sandDate=weeklySandDate(s,m)){const old=m.weekly?.plan||[];return [...districtWeeklySessions(s).map(([date,n],i)=>{const saved=(flexibleWeeklyDate(s.name,i)?old.find(v=>v.label===`第${n}次運營日`)||old[i]:old.find(v=>v.date===date&&v.label.includes('運營日')))||{};if(flexibleWeeklyDate(s.name,i)&&validWeeklyDate(saved.date))date=saved.date;return {label:`第${n}次運營日`,date,time:saved.time||'',venue:saved.venue||'',notes:saved.notes||'',mode:s.name==='長億'?(date<'2026-11-25'?'實體運營':'線上運營'):''}}),{label:'彩排',date:s.rehearsal,time:s.rehearsalTime,venue:s.venue,notes:old.find(v=>v.label==='彩排')?.notes||''},{label:'地區總會',date:s.date,time:s.time,venue:'文化會堂',notes:old.find(v=>v.label==='地區總會')?.notes||''}]}
function womenGiftAssignment(name){const entry=typeof cloudWomenDuty==='undefined'?null:cloudWomenDuty.entries?.find(v=>v.district===name);if(!entry)return null;const person=String(entry.leader||'').trim(),members=[...new Set((entry.members||[]).map(v=>String(v).trim()).filter(Boolean))];return {person:person||'待確認',notes:members.length?'服務人員：'+members.join('、'):'服務人員名單待確認（依女子部服務表）'}}
function programGuidancePerson(name,staff={}){const directory=typeof cloudDirectory==='undefined'?{}:cloudDirectory;const roster=typeof AssemblyRoster!=='undefined'?AssemblyRoster.get(name,directory):directory.districts?.[name];return roster?.guidance||staff['指導幹部']||'待確認'}
function weeklyProgramRows(d,saved=[],record={}){return WEEKLY_PROGRAM.map(([role,key,note],i)=>{key=i===0?'程序司儀':key;const row=saved.find(v=>v.role===role)||(!saved[i]?.role?saved[i]:null);let person=row?.person??d.staff[key]??'';if(role==='題目三唱')person=programGuidancePerson(selected,d.staff);if(role==='幸福1+1／體驗'&&typeof AssemblyRoster!=='undefined')person=AssemblyRoster.happiness(selected,d,record.weekly?record:latestWeeklyMeeting(d),person);const result={role,person,notes:row?.notes??note};return typeof AssemblyRoster!=='undefined'?AssemblyRoster.welcomeRow(result):result})}
function weeklyMeeting(d){const s=SCHEDULE.find(v=>v.name===selected);const m=d.meetings.find(v=>v.id===editId)||{};const w=m.weekly||{};const planning=m.weekly?m:latestWeeklyMeeting(d)||m;const sessions=effectiveWeeklySessions(s,planning);const pending=sessions.findIndex(v=>v[0]>=today());const round=Math.min(sessions.length,(m.round?Number(m.round):m.date?sessions.findIndex(v=>v[0]===m.date)+1:0)||(pending>=0?pending+1:sessions.length));const date=sessions[round-1][0];const plan=weeklyPlan(s,planning);const sandDate=weeklySandDate(s,planning);const targets=w.targets||Array.from({length:3},()=>Array(5).fill(''));const work=WEEKLY_WORK.map(([department,role,key,note])=>{const saved=w.work?.find(v=>v.department===department&&v.role===role),service=key==='頒贈禮物引導'?womenGiftAssignment(selected):null;return {department,role,person:service?.person??saved?.person??d.staff[key]??'',notes:service?.notes??saved?.notes??note}});const program=weeklyProgramRows(d,w.program||[],m);return `<section class="panel weekly-meeting"><h2>${editId?'編輯':'新增'}四部運營協議紀錄</h2>${editId?`<p class="notice" role="status">正在修改 ${esc(selected)}地區 ${esc(m.date)} 第 ${esc(m.round)} 次已送出紀錄。確認送出後更新本場次資料，並覆蓋雲端原 Word 檔案；尚未送出前，原紀錄不變。</p>`:''}<p class="muted">依四部運營協議表整理：先確認日期與目標，再安排工作人員、程序擔當與討論事項。</p><p class="saved-note">${esc(selected)}地區運營紀錄 · 確認送出後自動產生 Word，並上傳本次運營資料夾。</p><p class="saved-note">填寫提醒：文字欄位若尚未確認，請填寫「待確認」；日期、時間及人數欄位請依實際確認結果填寫。</p><form id="meeting-form" data-weekly="true"><div class="form-grid weekly-basic"><label class="field"><span>運營場次 *</span><select name="round" id="weekly-round" required>${sessions.map(([day,n],i)=>`<option value="${i+1}" ${round===i+1?'selected':''}>${dateLabel(day)} 第${n}次運營</option>`).join('')}</select></label><label class="field"><span>開會日期 *</span><input aria-label="開會日期" name="date" type="date" value="${date}" readonly required></label>${field('開會時間','meetingTime',m.meetingTime||'','time')}${field('會議地點／方式','location',m.location||'')}${field('紀錄人','recorder',m.recorder||'','text',false,true)}<label class="field"><span>紀錄人部別</span><select name="department"><option value="">請選擇部別…</option>${['壯年部','婦人部','男子部','女子部','其他'].map(v=>`<option ${m.department===v?'selected':''}>${v}</option>`).join('')}</select></label>${field('導讀／領讀人員','reading',m.reading||'')}</div><p id="weekly-session-note" class="saved-note"></p><p class="saved-note">確認送出後，自動產生 Word 並歸檔。其他幹部可從原有 Google 雲端資料夾取用。</p><details class="weekly-section" open><summary>相關運營日期、時間與地點</summary><p class="muted">本地區共有 ${sessions.length} 次${s.name==='長億'?'運營（第五、六次日期可調整）':'週一運營'}，至 ${dateLabel(sessions[sessions.length-1][0])}；總會後不再列入。沙推請選擇本地區其中一次運營，不另增一場。${s.name==='長億'?'前三次實體運營，後三次線上運營。':''}</p><label class="field weekly-sand-field"><span>沙推安排（併入一次運營）</span><select name="sandDate" id="weekly-sand"><option value="">待確認，請選擇一次運營…</option>${sessions.map(([date,n])=>`<option value="${date}" ${sandDate===date?'selected':''}>${dateLabel(date)} 第${n}次運營</option>`).join('')}</select></label><p class="saved-note">地點若尚未確認，請填寫「待確認」。</p><div class="table-wrap"><table class="weekly-plan-table"><thead><tr><th>項目</th><th>日期／時間</th><th>地點</th></tr></thead><tbody>${plan.map((v,i)=>`<tr><th scope="row" data-plan-label="${i}">${esc(v.label)}${v.mode?'<br><small>'+esc(v.mode)+'</small>':''}</th><td>${weeklyInput(v.label+'日期','plan'+i+'-date',v.date,'date',!flexibleWeeklyDate(s.name,i))}${weeklyInput(v.label+'時間','plan'+i+'-time',v.time,'time',i>=sessions.length)}</td><td>${weeklyInput(v.label+'地點','plan'+i+'-venue',v.venue,'text',i>=sessions.length)}</td></tr>`).join('')}</tbody></table></div></details><details class="weekly-section" open><summary>各部人數目標與祈念目標</summary><p class="muted">本表記錄本次協議的目標。新朋友、教宣對象依部別分別填寫，不會自動加進目標數，以免重複計算。沒有人數請填寫 0。</p><div class="table-wrap"><table><thead><tr><th>項目</th>${WEEKLY_GROUPS.map(v=>`<th>${v}</th>`).join('')}<th>合計</th></tr></thead><tbody>${WEEKLY_TARGET_ROWS.map((label,r)=>`<tr><th scope="row">${label}</th>${WEEKLY_GROUPS.map((g,c)=>`<td>${weeklyInput(g+' '+label,'target'+r+'-'+c,targets[r]?.[c]??'','number')}</td>`).join('')}<th data-weekly-total="${r}">尚未填寫</th></tr>`).join('')}</tbody></table></div><p class="weekly-prayer">共同祈念目標：晴爽、歡喜、無事故；全員出席、大勝利；異體同心、人才輩出。</p><div class="form-grid">${field('地區四部自訂祈念目標','districtGoal',w.districtGoal||'','textarea',true)}</div></details><details class="weekly-section"><summary>運營工作人員 <span class="muted">${WEEKLY_WORK.length} 項分工</span></summary><p class="muted">人員會沿用已儲存的工作分工；這裡的修改只保留於本次會議紀錄，不會改動其他週次。</p><div class="table-wrap"><table class="weekly-assignments"><thead><tr><th>部別</th><th>工作組別</th><th>負責人</th><th>備註</th></tr></thead><tbody>${work.map((v,i)=>`<tr><th scope="row">${esc(v.department)}</th><td>${esc(v.role)}</td><td>${weeklyInput(v.department+v.role+'負責人','work'+i+'-person',v.person)}</td><td>${weeklyInput(v.department+v.role+'備註','work'+i+'-notes',v.notes)}</td></tr>`).join('')}</tbody></table></div></details><details class="weekly-section"><summary>程序擔當人員 <span class="muted">${WEEKLY_PROGRAM.length} 項程序</span></summary><p class="muted">依範本列出協議項目，年度程序與說明請依今年企劃確認。</p><div class="table-wrap"><table class="weekly-assignments"><thead><tr><th>程序</th><th>擔任者</th><th>備註</th></tr></thead><tbody>${program.map((v,i)=>`<tr><th scope="row">${esc(v.role)}</th><td>${v.role==='題目三唱'?weeklyInput(v.role+'擔任者','program'+i+'-person',v.person).replace('<input ','<input readonly '):weeklyInput(v.role+'擔任者','program'+i+'-person',v.person)}</td><td>${weeklyInput(v.role+'備註','program'+i+'-notes',v.notes)}</td></tr>`).join('')}</tbody></table></div></details><details class="weekly-section" open><summary>其他運營紀錄與後續追蹤</summary><div class="form-grid">${field('上次決議與待辦追蹤','previous',m.previous||'','textarea',true)}${field('本次討論內容與決議','decisions',m.decisions||'','textarea',true,true)}${field('待確認事項、負責人與預計確認時間','pending',m.pending||'','textarea',true)}${field('下次運營提報事項','nextAgenda',w.nextAgenda||'','textarea',true)}${field('下次開會日期','nextDate',m.nextDate||(sessions[round]?.[0]||''),'date')}</div><p class="saved-note">運營會後兩日內，請完成填寫並確認送出。</p></details><div class="form-footer"><span class="saved-note">確認送出後請等待成功訊息；上傳失敗會保留輸入供重試。</span><div class="actions">${editId?'<button class="btn" type="button" id="cancel-edit">取消編輯</button>':''}<button class="btn primary" type="submit">確認並送出運營紀錄</button></div></div></form></section>`}
function weeklyReadout(m){let items=[['會議地點／方式',m.location],['開會時間',m.meetingTime],['紀錄人部別',m.department],['導讀／領讀',m.reading],['出席人員',m.attendees],['上次決議',m.previous],['待確認事項',m.pending],['下次開會',m.nextDate],['附件連結',m.attachment]];const w=m.weekly;if(w){items.push(...w.plan.map(v=>[v.label,`${v.date||'日期未定'} ${v.time||''}／${v.venue||'地點未定'}${v.notes?'／'+v.notes:''}`]));w.targets.forEach((row,r)=>WEEKLY_GROUPS.forEach((g,c)=>items.push([g+' '+WEEKLY_TARGET_ROWS[r],row[c]])));items.push(['地區自訂祈念目標',w.districtGoal],['個人挑戰目標',w.personalGoal]);items.push(...w.work.map(v=>[v.department+' '+v.role,[v.person||'人選未定',v.notes].filter(Boolean).join('／')]),...w.program.map(v=>[v.role,[v.person||'人選未定',v.notes].filter(Boolean).join('／')]),['下次運營提報事項',w.nextAgenda])}return items.map(([label,value])=>`<p><b>${esc(label)}</b><br>${esc(value===''||value===undefined?'未填寫':value)}</p>`).join('')}
function weeklyRecordFromForm(form,id){const f=new FormData(form);const round=Number(f.get('round'));const s=SCHEDULE.find(v=>v.name===selected);const previous=data().meetings.find(m=>m.id===id)||{};const sandDate=String(f.get('sandDate')||'');const base=weeklyPlan(s,previous,sandDate);const read=n=>String(f.get(n)||'');const record={id:id||crypto.randomUUID(),kind:'weekly-v1',district:selected,round:read('round'),date:flexibleWeeklyDate(selected,round-1)?read('plan'+(round-1)+'-date'):districtWeeklySessions(s)[round-1][0],meetingTime:read('meetingTime'),location:read('location'),recorder:read('recorder').trim(),department:read('department'),reading:read('reading'),attendees:previous.attendees||'',previous:read('previous'),decisions:read('decisions').trim(),pending:read('pending'),nextDate:read('nextDate'),attachment:previous.attachment||'',reports:{},updatedAt:new Date().toISOString(),cloud:previous.cloud,weekly:{schemaVersion:2,sandDate,plan:base.map((v,i)=>({...v,date:flexibleWeeklyDate(selected,i)?read('plan'+i+'-date')||v.date:v.date,time:i>=base.length-2?v.time:read('plan'+i+'-time'),venue:i>=base.length-2?v.venue:read('plan'+i+'-venue')})),targets:WEEKLY_TARGET_ROWS.map((_,r)=>WEEKLY_GROUPS.map((_,c)=>{const v=read('target'+r+'-'+c);return v===''?'':Number(v)})),districtGoal:read('districtGoal'),personalGoal:previous.weekly?.personalGoal||'',work:WEEKLY_WORK.map(([department,role],i)=>({department,role,person:read('work'+i+'-person'),notes:read('work'+i+'-notes')})),program:WEEKLY_PROGRAM.map(([role],i)=>({role,person:read('program'+i+'-person'),notes:read('program'+i+'-notes')})),nextAgenda:read('nextAgenda')}};return record}
function validateWeeklyRecord(m,historical=false){const w=m.weekly;const text=v=>typeof v==='string'&&v.length<=10000;if(!Number.isInteger(Number(m.round))||Number(m.round)<1||Number(m.round)>(m.district?districtWeeklySessions(SCHEDULE.find(v=>v.name===m.district)||{}):WEEKLY_SESSIONS).length||(!flexibleWeeklyDate(m.district,Number(m.round)-1)&&m.date!==(m.district?districtWeeklySessions(SCHEDULE.find(v=>v.name===m.district)||{}):WEEKLY_SESSIONS)[Number(m.round)-1]?.[0])||!w||typeof w!=='object')throw Error('運營週次或日期不符');if(!Array.isArray(w.plan)||w.plan.length<3||w.plan.length>12||w.plan.some(v=>!v||!['label','date','time','venue','notes'].every(k=>text(v[k]))))throw Error('運營日期規劃不符');if(w.schemaVersion===2&&!historical){const district=SCHEDULE.find(v=>v.name===m.district);if(!district)throw Error('運營地區不符');const sessions=effectiveWeeklySessions(district,m);if(Number(m.round)>sessions.length||w.sandDate&&!sessions.some(v=>v[0]===w.sandDate))throw Error('運營場次或沙推日期不符');const expected=weeklyPlan(district,{},w.sandDate);if(w.plan.length!==expected.length||w.plan.some((v,i)=>(!flexibleWeeklyDate(m.district,i)&&v.date!==expected[i].date)||v.label.replace('（含沙推）','')!==expected[i].label)||(w.plan.at(-1).venue!=='文化會堂')||w.plan.slice(-2).some((v,i)=>v.time!==expected.slice(-2)[i].time||v.venue!==expected.slice(-2)[i].venue))throw Error('運營日期或場地不符');}if(m.district==='長億'&&w.schemaVersion===2&&!historical){const dates=w.plan.slice(0,6).map(v=>v.date);if(!dates.every(validWeeklyDate)||dates.some((v,i)=>i&&v<=dates[i-1])||dates[5]>=SCHEDULE.find(v=>v.name===m.district).date||m.date!==dates[Number(m.round)-1])throw Error('第五、六次日期須依序安排於第四次之後、總會之前');}if(!Array.isArray(w.targets)||w.targets.length!==3||w.targets.some(row=>!Array.isArray(row)||row.length!==5||row.some(v=>v!==''&&(!Number.isInteger(v)||v<0||v>100000))))throw Error('各部目標格式不符');if(!Array.isArray(w.work)||![18,19].includes(w.work.length)||w.work.some(v=>!v||!['department','role','person','notes'].every(k=>text(v[k])))||!Array.isArray(w.program)||![6,8].includes(w.program.length)||w.program.some(v=>!v||!['role','person','notes'].every(k=>text(v[k]))))throw Error('運營人員或程序格式不符');if(!['districtGoal','personalGoal','nextAgenda'].every(k=>text(w[k])))throw Error('運營紀錄格式不符')}
function bindWeeklyMeeting(){const form=$('#meeting-form[data-weekly]');if(!form)return;form.querySelectorAll('input[name^="target"]').forEach(el=>{el.placeholder='沒有請填 0';});form.querySelectorAll('textarea,input[type="text"]').forEach(el=>{el.placeholder='若尚未確認，請填寫「待確認」。'});const schedule=SCHEDULE.find(v=>v.name===selected);const sessions=districtWeeklySessions(schedule);const currentSessions=()=>sessions.map(([date,n],i)=>[flexibleWeeklyDate(selected,i)?form.elements['plan'+i+'-date'].value:date,n]);const update=()=>{const round=Number(form.elements.round.value),actual=currentSessions();form.elements.date.value=actual[round-1][0];Array.from(form.elements.round.options).forEach((option,i)=>option.textContent=dateLabel(actual[i][0])+' 第'+actual[i][1]+'次運營');$('#weekly-session-note').textContent='歸檔週次：'+dateLabel(actual[round-1][0])+' 第'+sessions[round-1][1]+'次運營紀錄表。'};form.elements.round.oninput=e=>e.stopPropagation();form.elements.round.onchange=()=>{const existing=data().meetings.find(v=>sameWeeklyRecord(v,{district:selected,round:form.elements.round.value,date:currentSessions()[Number(form.elements.round.value)-1][0]}));if(existing&&existing.id!==editId){if(dirty&&!discard())return;editId=existing.id;render();return}update();form.elements.nextDate.value=currentSessions()[Number(form.elements.round.value)]?.[0]||'';dirty=true};$('#weekly-sand').onchange=()=>{const plan=weeklyPlan(schedule,{},form.elements.sandDate.value);plan.forEach((v,i)=>{form.querySelector(`[data-plan-label="${i}"]`).innerHTML=esc(v.label)+(v.mode?'<br><small>'+esc(v.mode)+'</small>':'')});dirty=true};if(selected==='長億'){[4,5].forEach(i=>{const input=form.elements['plan'+i+'-date'];input.required=true;input.min=datePlus(form.elements['plan'+(i-1)+'-date'].value,1);input.max=datePlus(schedule.date,-1);input.onchange=()=>{if(!validWeeklyDate(input.value))return;form.elements['plan5-date'].min=datePlus(form.elements['plan4-date'].value,1);const actual=currentSessions(),select=form.elements.sandDate;Array.from(select.options).slice(1).forEach((option,j)=>{option.value=actual[j][0];option.textContent=dateLabel(actual[j][0])+' 第'+actual[j][1]+'次運營日'});update();if(Number(form.elements.round.value)<6)form.elements.nextDate.value=actual[Number(form.elements.round.value)]?.[0]||'';dirty=true;};});}update();const total=()=>WEEKLY_TARGET_ROWS.forEach((_,r)=>{const vals=WEEKLY_GROUPS.map((_,c)=>form.elements['target'+r+'-'+c].value);form.querySelector(`[data-weekly-total="${r}"]`).textContent=vals.every(v=>v==='')?'尚未填寫':vals.reduce((a,v)=>a+Number(v||0),0)+(vals.some(v=>v==='')?'（部分未填）':'')});form.addEventListener('input',total);total();form.onsubmit=e=>{e.preventDefault();const m=weeklyRecordFromForm(form,editId);validateWeeklyRecord(m);if(!m.recorder||!m.decisions){toast('請填寫紀錄人及本次討論內容與決議。');return}const list=data().meetings.slice();const i=list.findIndex(v=>v.id===m.id);if(i>=0)list[i]=m;else list.push(m);if(saveDistrict({meetings:list})){editId=null;render()}}}
function datePlus(date,n){const d=new Date(date+'T12:00:00+08:00');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)}

const summaryEditorOpen={staff:false,counts:false,tasks:false};
function latestWeeklyMeeting(d){return d.meetings.filter(m=>m.kind==='weekly-v1'&&m.weekly).slice().sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.updatedAt||'').localeCompare(a.updatedAt||''))[0]}
function overviewCurrentData(d,latest=latestWeeklyMeeting(d)){const current={...d,staff:{...d.staff},counts:structuredClone(d.counts)};if(!latest)return typeof AssemblyRoster!=='undefined'?{...current,staff:AssemblyRoster.welcomeStaff(current.staff)}:current;if((latest.updatedAt||'')>(d.staffUpdatedAt||'')){latest.weekly.work.forEach((row,i)=>{const key=WEEKLY_WORK.find(v=>v[0]===row.department&&v[1]===row.role)?.[2];if(key)current.staff[key]=row.person});latest.weekly.program.forEach((row,i)=>{const key=i===0?'程序司儀':(WEEKLY_PROGRAM.find(v=>v[0]===row.role)||(!row.role?WEEKLY_PROGRAM[i]:null))?.[1];if(key)current.staff[key]=row.person})}if((latest.updatedAt||'')>(d.countsUpdatedAt||'')){latest.weekly.targets[0].forEach((value,i)=>{const key=groups[i];if(value!=='')current.counts[key]={...current.counts[key],target:value}})}return typeof AssemblyRoster!=='undefined'?{...current,staff:AssemblyRoster.welcomeStaff(current.staff)}:current}
function summaryWeeklyMeeting(d){return d.meetings.find(m=>m.id===summaryRecordId&&m.kind==='weekly-v1'&&m.weekly)||latestWeeklyMeeting(d)}
function summaryStaffFields(d){const fields=new Map();WEEKLY_WORK.forEach(([department,label,key])=>fields.set(key,{key,label:department+' · '+label}));WEEKLY_PROGRAM.forEach(([label,key],i)=>{key=i===0?'程序司儀':key;if(!fields.has(key))fields.set(key,{key,label:'程序 · '+label})});Object.entries(d.staff).forEach(([key,value])=>{if(key!=='notes'&&value&&!fields.has(key))fields.set(key,{key,label:key})});return [...fields.values()]}
function withoutPanel(html){return html.replace(/^<section class="panel">/,'').replace(/<\/section>$/,'')}
function summaryEditor(key,label,html){return `<details class="summary-editor" id="summary-editor-${key}" ${summaryEditorOpen[key]?'open':''}><summary>${label}</summary><div class="summary-editor-body">${html}</div></details>`}
function summaryStaffEditor(d){return `<form id="staff-form" data-summary="true"><div class="form-grid">${summaryStaffFields(d).map(({key,label},i)=>field(label,'current-role'+i,d.staff[key]||'',key==='校稿日期'?'date':key==='聚點禮物份數'?'number':'text')).join('')}${field('分工備註與待確認事項','notes',d.staff.notes||'','textarea',true)}</div><div class="form-footer"><span class="saved-note">尚未確認的人員請填「待確認」。</span><button class="btn primary" type="submit">儲存工作分工</button></div></form>`}
function districtSupport(s){
  const directory=cloudDirectory,roster=typeof AssemblyRoster!=='undefined'?AssemblyRoster.get(s.name,directory):directory.districts[s.name],shown=value=>esc(value||'待確認');
  const rows=[['彩排／當天投入青年部幹部（男）',roster?.youthMale],['彩排／當天投入青年部幹部（女）',roster?.youthFemale],['會後青年部鼓勵幹部（正式）',[roster?.encouragementTitle,roster?.encouragementName].filter(Boolean).join(' · ')],['運營投入與支援負責人',roster?.support],['總結幹部（正式總會）',roster?.guidance],['幸福1+1/體驗',typeof AssemblyRoster!=='undefined'?AssemblyRoster.display(s.name):[roster?.happiness,roster?.experience].filter(Boolean).join('、')]];
  return `<section class="panel overview-block" aria-labelledby="summary-support-heading"><div class="overview-block-heading"><h2 id="summary-support-heading">幹部投入與指導安排</h2><span class="muted">依總會程序擔當總表（依舉辦日排序）更新</span></div>${directory.error?`<p role="status">${esc(directory.error)}</p>`:!roster?`<p class="muted" role="status">${cloudConnected?'總表尚無本地區的安排資料。':'正在讀取幹部安排…'}</p>`:`<p class="muted">指導幹部依總表更新；幸福1+1/體驗依12/03版一覽表，未填寫的欄位顯示「待確認」。</p><div class="table-wrap"><table class="overview-staff-table support-roster-table"><thead><tr><th>擔當項目</th><th>幹部姓名／安排</th></tr></thead><tbody>${rows.map(([label,value])=>`<tr${needsConfirmation(value||'待確認')?' class="needs-confirmation"':''}><th scope="row">${label}</th><td>${confirmationBadge(needsConfirmation(value||'待確認'))}${shown(value)}</td></tr>`).join('')}</tbody></table></div><p class="saved-note">最近讀取：${esc(new Date(directory.readAt).toLocaleString('zh-TW',{timeZone:'Asia/Taipei'}))} · 每分鐘自動更新</p>`}</section>`;
}
function consolidatedSummary(s,raw){const latest=summaryWeeklyMeeting(raw),d=overviewCurrentData(raw,latest),c=completion(d);if(typeof AssemblyRoster!=='undefined')d.staff['幸福1+1／體驗發表人']=AssemblyRoster.happiness(s.name,d,latest,d.staff['幸福1+1／體驗發表人']);const giftService=womenGiftAssignment(s.name);if(giftService)d.staff['頒贈禮物引導']=giftService.person;const staffFields=summaryStaffFields(d);const appointed=staffFields.filter(({key})=>d.staff[key]||key==='電腦播放');const total=k=>groups.reduce((sum,g)=>sum+Number(d.counts[g]?.[k]||0),0);const shown=v=>v===''||v===undefined?'未填寫':esc(v);return `${latest?`<section class="panel overview-record" aria-labelledby="summary-record-heading"><div class="overview-block-heading"><h2 id="summary-record-heading" tabindex="-1">${summaryRecordId===latest.id?'本次運營紀錄':'最近運營紀錄'}</h2><button type="button" class="btn primary summary-record-edit" data-summary-edit="${esc(latest.id)}" data-summary-district="${esc(s.name)}">修改這份紀錄</button></div><p>${esc(dateLabel(latest.date))} · 紀錄人：${esc(latest.recorder||'未填寫')}</p><p class="saved-note">最後更新時間：${esc(new Date(latest.updatedAt).toLocaleString('zh-TW',{timeZone:'Asia/Taipei'}))}${(latest.cloud?.archived||latest.cloud?.fileId)?' · Word 已存入雲端資料夾':''}</p><details class="report-content"><summary>查看完整運營內容</summary>${reportRecordContent(latest)}</details></section>`:''}<section class="panel"><h2>總會與彩排</h2>${timeline(s)}<div class="dates"><div><small>彩排</small><b>${dateLabel(s.rehearsal)} ${s.rehearsalTime}</b><p>${s.venue} · 支援地區：${s.support}</p></div><div><small>正式總會</small><b>${dateLabel(s.date)} ${s.time}</b><p>文化會堂 · 工作人員 ${String(Number(s.time.slice(0,2))-1).padStart(2,'0')+s.time.slice(2)} 集合</p></div></div></section>${districtSupport(s)}<section class="panel overview-block" aria-labelledby="summary-staff-heading"><div class="overview-block-heading"><h2 id="summary-staff-heading">工作分工</h2><span class="muted">已填寫 ${staffFields.filter(({key})=>d.staff[key]).length} 項</span></div><p class="muted">${latest?'顯示已確認的工作安排；最近運營紀錄：'+esc(latest.date)+'。':'確認後的人員安排會集中顯示在這裡。'}</p>${appointed.length?`<div class="table-wrap"><table class="overview-staff-table"><thead><tr><th>工作項目</th><th>負責人／擔任者</th></tr></thead><tbody>${appointed.map(({key,label})=>`<tr${needsConfirmation(d.staff[key]||'待確認')?' class="needs-confirmation"':''}><th scope="row">${esc(label)}</th><td>${confirmationBadge(needsConfirmation(d.staff[key]||'待確認'))}${esc(d.staff[key]||'待確認')}</td></tr>`).join('')}</tbody></table></div>`:'<p class="overview-empty">尚未填寫工作分工。請至「運營紀錄」填寫人員安排。</p>'}</section><section class="panel overview-block" aria-labelledby="summary-counts-heading"><div class="overview-block-heading"><h2 id="summary-counts-heading">人數統計</h2><span class="muted">${d.countDate?'統計日期：'+esc(d.countDate):'尚未登錄統計日期'}</span></div><p class="muted">顯示已儲存的人數目標與已邀約人數；請至「運營紀錄」更新。</p><div class="overview-count-totals"><div><span>已邀約</span><strong>${total('invited')}<small> 人</small></strong></div></div><div class="table-wrap"><table><thead><tr><th>分類</th><th>人數目標</th><th>已邀約</th></tr></thead><tbody>${groups.map(g=>`<tr><th scope="row">${g}</th>${['target','invited'].map(k=>`<td>${shown(d.counts[g]?.[k])}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section><section class="panel overview-block" aria-labelledby="summary-tasks-heading"><div class="overview-block-heading"><h2 id="summary-tasks-heading">籌備進度</h2><span>${c.done} / ${c.total} 項完成</span></div><div class="progress"><div style="width:${c.pct}%"></div></div><ul class="overview-task-list">${tasks.map(([name],i)=>`<li><span>${name}</span><span class="task-state ${d.tasks[i]==='已完成'?'completed':''}">${esc(d.tasks[i]||'尚未開始')}</span></li>`).join('')}</ul></section><p class="saved-note">地區總覽僅供查看目前內容與進度；填寫及更新資料請至「運營紀錄」。</p>`}
function editSummaryRecord(name,id){
  if(cloudBusy){toast('正在送出資料，請等待完成。');return}
  const record=data(name).meetings.find(m=>m.id===id&&m.kind==='weekly-v1'&&m.weekly);
  if(!record){toast('找不到這份紀錄，請重新讀取地區資料。');return}
  if(!discard())return;
  page='district';selected=name;tab='meeting';editId=id;summaryRecordId=null;render();
  const target=document.querySelector('.weekly-meeting');if(target)target.scrollIntoView({block:'start',behavior:'instant'});
}
function bindSummaryRecordEdit(){document.querySelectorAll('[data-summary-edit]').forEach(button=>button.onclick=()=>editSummaryRecord(button.dataset.summaryDistrict,button.dataset.summaryEdit))}
function bindOperationalForms(){if(page!=='district'||tab!=='meeting')return;const countsForm=$('#counts-form');if(countsForm)countsForm.onsubmit=e=>{e.preventDefault();const f=new FormData(countsForm),counts=Object.fromEntries(groups.map((g,i)=>[g,{...Object.fromEntries(['target','invited'].map(k=>[k,Number(f.get('count'+i+'-'+k))])),actual:Number(data().counts[g]?.actual||0)}]));if(saveDistrict({counts,countDate:f.get('countDate'),counter:f.get('counter'),countNotes:f.get('countNotes'),countsUpdatedAt:new Date().toISOString()}))render()}}
function staff(d){return `<section class="panel"><h2>工作人員與程序分工</h2><p class="muted">填寫今年確認的人員；可同時記錄多位姓名及彩排／正式場次備註。</p><form id="staff-form"><div class="form-grid">${roles.map((r,i)=>field(r,'role'+i,d.staff[r]||'',r==='校稿日期'?'date':r==='聚點禮物份數'?'number':'text')).join('')}${field('分工備註與待確認事項','notes',d.staff.notes||'','textarea',true)}</div><div class="form-footer"><span class="saved-note">欄位空白表示尚未填寫。</span><button class="btn primary" type="submit">儲存工作分工</button></div></form></section>`}
function counts(d){return `<section class="panel"><h2>邀約人數統計</h2><p class="muted">各分類請填不重複的人數。新朋友及教宣對象不要重複列入部別；表格內 14 個人數欄位皆為必填；確認無人請填 0，不能留白。統計日期與統計人也必須填寫，備註選填。</p><form id="counts-form"><div class="table-wrap"><table><thead><tr><th>分類</th><th>人數目標</th><th>已邀約</th></tr></thead><tbody>${groups.map((g,i)=>`<tr><td>${g}</td>${['target','invited'].map(k=>`<td><input aria-label="${g}${{target:'人數目標',invited:'已邀約'}[k]}" type="number" name="count${i}-${k}" min="0" max="100000" step="1" required value="${esc(d.counts[g]?.[k]??'')}"></td>`).join('')}</tr>`).join('')}<tr><th>四部合計</th>${['target','invited'].map(k=>`<th data-total="four-${k}">—</th>`).join('')}</tr><tr><th>全部分類合計</th>${['target','invited'].map(k=>`<th data-total="all-${k}">—</th>`).join('')}</tr></tbody></table></div><div class="form-grid" style="margin-top:20px">${field('人數統計日期','countDate',d.countDate||today(),'date',false,true)}${field('統計人','counter',d.counter||'','text',false,true)}${field('備註','countNotes',d.countNotes||'','textarea',true)}</div><div class="form-footer"><span class="saved-note">全部必填欄位完成後才能送出；合計會自動計算。</span><button class="btn primary" type="submit">儲存人數統計</button></div></form></section>`}
function taskForm(d){const s=SCHEDULE.find(x=>x.name===selected);return `<section class="panel"><h2>籌備事項與回報進度</h2><p class="muted">依實際狀況更新。設為「不適用」的事項不列入完成度。</p><form id="tasks-form">${tasks.map(([name,note],i)=>`<label class="task"><span><b>${name}</b><small>${i===6?dateLabel(s.rehearsal)+' '+s.rehearsalTime:i===7||i===8?dateLabel(s.date):i===9?datePlus(s.date,3)+' 前回傳':note}</small></span><select name="task${i}" aria-label="${name}">${['尚未開始','進行中','已完成','不適用'].map(v=>`<option ${d.tasks[i]===v?'selected':''}>${v}</option>`).join('')}</select></label>`).join('')}<div style="margin-top:20px">${field('進度備註','taskNotes',d.taskNotes||'','textarea')}</div><div class="form-footer"><span class="saved-note">此處用於紀錄狀態，尚未自動傳送資料至區。</span><button class="btn primary" type="submit">儲存籌備進度</button></div></form></section>`}
function resources(){return `<div class="head"><div><div class="eyebrow">共同參考資料</div><h1>企劃與開會資料</h1><p class="muted">先閱讀參考文件，再從各地區工作區輸入今年的紀錄。</p></div></div><div class="resources">${[['今年總會企劃案','2026 年籌備事項、活動安排與注意事項。','https://docs.google.com/document/d/1nMdcnDTTZC_Fw_W8QUbZD8XB-V-J7t9Y/edit'],['今年總會與彩排時程','2027 新年度總會時程，實際活動日期為 2026 年 12 月。','schedule-current.html'],['去年總會回報表','參考欄位與分工方式；去年的日期、人名、繳交狀態不套用於今年。','https://docs.google.com/spreadsheets/d/1cOhe_Cdrr983OaDjod-_gTE2ainmuLIk89Uqh9rQisU/edit'],['今年四部運營協議表 Word 範本','今年新表格的光興版面範例；各地區日期以網站為準。','templates/assembly-2027-guangxing.docx']].map(([t,d,u],i)=>`<article class="panel resource"><div><h2>${t}</h2><p>${d}</p></div><a class="btn" href="${u}" target="_blank" rel="noopener noreferrer">${['開啟企劃案','查看總會時程','開啟去年回報表','開啟紀錄表範本'][i]} ↗</a></article>`).join('')}</div><section class="panel"><h2>使用流程</h2><p>選擇地區 → 填寫運營紀錄 → 在總覽確認人員與目標 → 在運營回報查看缺漏 → 匯出備份。</p><p class="muted">網站資料目前保存在個人瀏覽器。每週雲端資料夾已提供入口，回傳請自行完成；多人同步與自動上傳尚未啟用。</p></section>`}
function backup(){if(cloudEnabled())return cloudBackup();return `<div class="head"><div><div class="eyebrow">資料管理</div><h1>備份與匯出</h1><p class="muted">讓目前瀏覽器的紀錄可以保留、轉移及查閱。</p></div></div><div class="notice">本版本尚未連接多人共用儲存。不同瀏覽器、不同裝置的資料不會自動同步；清除瀏覽器資料會移除本地紀錄。</div><section class="panel"><h2>完整資料備份</h2><p class="muted">下載所有地區的 JSON 備份，包含會議、人員、人數、籌備狀態及雲端位置設定；可用於重新匯入。上傳區的檔案本體請個別下載備份，不包含在 JSON 中。</p><div class="actions" style="margin-top:20px"><button class="btn primary" id="export-json">匯出完整備份</button><button class="btn" id="import-json">匯入備份</button><input type="file" accept=".json,application/json" id="import-file" hidden></div><p class="saved-note">匯入將取代此瀏覽器的全部網站紀錄，執行前請先匯出目前備份。</p></section><section class="panel"><h2>人數統計匯出</h2><p class="muted">匯出各地區人數、活動時間及籌備完成度，方便在試算表中彙整。</p><button class="btn" id="export-csv">匯出統計 CSV</button></section><section class="panel"><h2>這個版本的儲存方式</h2><p>每次按「儲存」後，資料會保留在目前的瀏覽器。網站重新整理仍可讀取；請留意隱私模式可能無法持久保存。</p><p>下一階段接上共用儲存後，才能讓各地區人員共同查看、輸入及同步紀錄。</p></section>`}
function submissionRows(form){return Array.from(form.elements).filter(el=>el.name&&!el.disabled&&!['submit','button','reset'].includes(el.type)).map(el=>{const label=el.getAttribute('aria-label')||el.closest('.field')?.querySelector('span')?.textContent||el.closest('.task')?.querySelector('b')?.textContent||el.name;const value=el.type==='file'?Array.from(el.files).map(f=>`${f.name}（${(f.size/1024/1024).toFixed(2)} MB）`).join('、'):el.value;return {label:label.replace(/\s*\*\s*$/,''),value:String(value||'').trim()||'未填寫'}})}
function reviewSubmission(form,emailCopy=null){return new Promise(resolve=>{const title=form.dataset.reviewTitle|| (form.dataset.weekly?'四部運營協議紀錄':form.dataset.upload?(form.dataset.upload==='ppt'?'幸福1+1 PPT':'幸福1+1稿件'):{'meeting-form':'會議紀錄','staff-form':'工作分工','counts-form':'人數統計','tasks-form':'籌備進度','upload-settings-form':'Google 雲端位置'}[form.id]||'填寫內容');const dialog=document.createElement('dialog');dialog.className='submission-review';dialog.setAttribute('aria-labelledby','submission-review-title');dialog.innerHTML=`<div class="review-heading"><h2 id="submission-review-title">確定輸入內容正確嗎？</h2><p>${esc(selected)}地區 · ${esc(title)}</p></div><div class="review-content">${emailCopy?`<div class="review-email-copy"><label class="field"><span>紀錄人 Email（選填）</span><input type="email" name="recorderEmail" autocomplete="email" maxlength="254" value="${esc(emailCopy.value||'')}" placeholder="例如：name@gmail.com" aria-describedby="review-email-help"></label><p id="review-email-help" class="saved-note">填寫後，Word 上傳雲端成功時會寄送一份附件至此信箱。留白只上傳雲端；Email 不會公開顯示。</p></div>`:''}<dl>${submissionRows(form).map(({label,value})=>`<div class="review-row"><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl></div><div class="review-footer"><p class="saved-note">確認送出後儲存在此瀏覽器，尚未與其他人共用。</p><div class="actions"><button type="button" class="btn" data-review="cancel" autofocus>返回修改</button><button type="button" class="btn primary" data-review="confirm">確認送出</button></div></div>`;if(cloudConnected)dialog.innerHTML=cloudCopy(dialog.innerHTML);document.body.append(dialog);const finish=confirmed=>{dialog.close();dialog.remove();resolve(confirmed)};dialog.querySelector('[data-review="cancel"]').onclick=()=>finish(false);dialog.querySelector('[data-review="confirm"]').onclick=()=>{if(emailCopy){const input=dialog.querySelector('[name="recorderEmail"]');input.value=input.value.trim();if(!input.reportValidity())return;emailCopy.value=input.value}finish(true)};dialog.oncancel=e=>{e.preventDefault();finish(false)};dialog.showModal()})}
function bindSubmissionReview(){document.querySelectorAll('#content form').forEach(form=>{if(form.id==='cloud-connect-form')return;const submit=form.onsubmit;if(!submit||submit.submissionReview)return;let reviewing=false;form.onsubmit=async e=>{e.preventDefault();if(reviewing)return;if(!form.reportValidity())return;if(form.classList.contains('report-confirm-form')&&!form.elements.confirmedBy.value.trim()){form.elements.confirmedBy.focus();toast('請填寫確認人姓名。');return}if(form.id==='counts-form'&&!form.elements.counter.value.trim()){form.elements.counter.focus();toast('請填寫統計人姓名。');return}if(form.id==='meeting-form'&&(!form.elements.recorder.value.trim()||!form.elements.decisions.value.trim()||Number(form.elements.round.value)<1)){toast('請填寫紀錄人、決議，運營次數需至少為 1。');return}reviewing=true;try{if(await reviewSubmission(form))await submit.call(form,e)}finally{reviewing=false}};form.onsubmit.submissionReview=true})}
function bindOpens(){bindAttentionControls();document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>{if(!b.disabled)go('district',b.dataset.open,b.dataset.tab)})}
function bind(){bindSandplayDownload();bindSummaryRecordEdit();bindOpens();bindGoogleForm();bindDistrictNavigation();document.querySelectorAll('button[data-tab]:not([data-open])').forEach(b=>b.onclick=()=>go('district',selected,b.dataset.tab));document.querySelectorAll('form').forEach(f=>f.oninput=()=>dirty=true);bindUploads();if($('#staff-search')){$('#staff-search').oninput=e=>{staffQuery=e.target.value;searchStaff()};searchStaff()}if($('#search')){$('#search').oninput=e=>{query=e.target.value;cards()};$('#filter').value=filter;$('#filter').onchange=e=>{filter=e.target.value;cards()};cards()}if($('#back'))$('#back').onclick=()=>go('districts');if($('#district-select'))$('#district-select').onchange=e=>{if(cloudBusy){e.target.value=selected;toast('正在送出，請等待完成訊息。');return}if(discard()){selected=e.target.value;summaryRecordId=null;editId=null;render()}else e.target.value=selected};if($('#meeting-form'))$('#meeting-form').onsubmit=e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target));if(!f.recorder.trim()||!f.decisions.trim()||+f.round<1){toast('請填寫紀錄人、決議，運營次數需至少為 1。');return}const m={...f,id:editId||crypto.randomUUID(),reports:Object.fromEntries(reports.map((r,i)=>[r,f['report'+i]])),updatedAt:new Date().toISOString()};reports.forEach((_,i)=>delete m['report'+i]);const list=data().meetings.slice();const index=list.findIndex(x=>x.id===m.id);if(index>=0)list[index]=m;else list.push(m);if(saveDistrict({meetings:list})){editId=null;render()}};document.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>{if(!discard())return;editId=b.dataset.edit;render();window.scrollTo({top:0})});document.querySelectorAll('[data-delete]').forEach(b=>b.onclick=()=>{if(!discard())return;if(confirm('確定刪除此份會議紀錄？可先匯出備份。')){if(saveDistrict({meetings:data().meetings.filter(x=>x.id!==b.dataset.delete)}))render()}});if($('#cancel-edit'))$('#cancel-edit').onclick=()=>{if(discard()){editId=null;render()}};if($('#print'))$('#print').onclick=()=>window.print();if($('#staff-form'))$('#staff-form').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);const staff=Object.fromEntries(roles.map((r,i)=>[r,f.get('role'+i)]));staff.notes=f.get('notes');if(saveDistrict({staff}))render()};if($('#counts-form')){const form=$('#counts-form');const sum=()=>{for(const k of ['target','invited'])for(const [type,n] of [['four',4],['all',7]]){const values=groups.slice(0,n).map((_,i)=>form.elements['count'+i+'-'+k].value);$(`[data-total="${type}-${k}"]`).textContent=values.every(v=>v==='')?'尚未填寫':values.reduce((a,v)=>a+Number(v||0),0)+(values.some(v=>v==='')?'（部分未填）':'')}};form.addEventListener('input',sum);sum();form.onsubmit=e=>{e.preventDefault();const f=new FormData(form),counts=Object.fromEntries(groups.map((g,i)=>[g,{...Object.fromEntries(['target','invited'].map(k=>[k,f.get('count'+i+'-'+k)===''?'':Number(f.get('count'+i+'-'+k))])),actual:Number(data().counts[g]?.actual||0)}]));if(saveDistrict({counts,countDate:f.get('countDate'),counter:f.get('counter'),countNotes:f.get('countNotes')}))render()}}if($('#tasks-form'))$('#tasks-form').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);if(saveDistrict({tasks:Object.fromEntries(tasks.map((_,i)=>[i,f.get('task'+i)])),taskNotes:f.get('taskNotes')}))render()};if($('#export-json'))$('#export-json').onclick=()=>{if(loadError){download(localStorage.getItem(KEY)||'','district-assembly-original.json','application/json');return}download(JSON.stringify({...state,exportedAt:new Date().toISOString()},null,2),'地區總會備份-'+today()+'.json','application/json')};if($('#export-csv'))$('#export-csv').onclick=exportCsv;if($('#import-json'))$('#import-json').onclick=()=>$('#import-file').click();if($('#import-file'))$('#import-file').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>10000000)throw Error('備份超過 10 MB');const imported=JSON.parse(await file.text());validate(imported);if(!confirm('匯入會取代此瀏覽器全部網站紀錄。已備份目前資料並確定要繼續？'))return;const previousError=loadError;loadError='';if(persist(imported)){render();toast('備份已匯入')}else loadError=previousError}catch(err){toast('無法匯入：'+err.message)}finally{e.target.value=''}}}
function download(text,name,type){const url=URL.createObjectURL(new Blob([text],{type:type+';charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('已產生下載檔案')}
function exportCsv(){const rows=[['地區','正式日期','正式時間','彩排日期','彩排時間','彩排場地','支援地區','會議紀錄份數','籌備完成度','分類','人數目標','已邀約']];SCHEDULE.forEach(s=>{const d=overviewCurrentData(data(s.name));groups.forEach(g=>rows.push([s.name,s.date,s.time,s.rehearsal,s.rehearsalTime,s.venue,s.support,d.meetings.length,completion(d).pct+'%',g,d.counts[g]?.target??'',d.counts[g]?.invited??'']))});download('\uFEFF'+rows.map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\r\n'),'地區總會統計-'+today()+'.csv','text/csv')}
function uploadArea(d){return `<section class="panel"><h2>幸福1+1稿件與PPT</h2><p class="muted">${esc(selected)}地區的發表稿與簡報，分開整理、保存。</p><div class="notice">選擇檔案並確認送出，由系統自動上傳至指定位置。使用者不需要進入雲端資料夾。</div><div class="upload-grid">${[['manuscript','幸福1+1稿件','Word、PDF 或文字檔','.doc,.docx,.pdf,.txt,.odt'],['ppt','幸福1+1 PPT','PowerPoint 或 PDF','.ppt,.pptx,.pdf']].map(([key,title,hint,accept])=>`<section class="upload-box"><h3>${title}</h3><p class="muted">${hint} · 每個檔案上限25 MB</p><form data-upload="${key}"><label class="field"><span>選擇${key==='ppt'?'簡報':'稿件'}檔案</span><input name="file" type="file" accept="${accept}" required aria-label="選擇${title}檔案"></label><div style="margin-top:14px">${field('發表人／檔案說明（選填）','description')}</div><button class="btn primary" type="submit" style="margin-top:18px">上傳${key==='ppt'?'PPT':'稿件'}</button></form><div class="file-list" id="files-${key}" aria-live="polite">正在讀取檔案…</div></section>`).join('')}</div></section>`}

function driveFolder(value){if(!value)return '';try{const u=new URL(value);if(u.protocol!=='https:'||u.hostname!=='drive.google.com'||!/^\/drive\/(?:u\/\d+\/)?folders\/[A-Za-z0-9_-]+\/?$/.test(u.pathname)||u.username||u.password)return '';return u.href}catch{return ''}}
let fileDBPromise;
function fileDB(){if(!fileDBPromise)fileDBPromise=new Promise((resolve,reject)=>{const request=indexedDB.open('district-assembly-files-2027',1);request.onupgradeneeded=()=>{const store=request.result.createObjectStore('files',{keyPath:'id'});store.createIndex('district','district')};request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);request.onblocked=()=>reject(Error('請關閉其他網站分頁後再試'))});return fileDBPromise}
async function fileOperation(mode,action){const db=await fileDB();return new Promise((resolve,reject)=>{const tx=db.transaction('files',mode);const req=action(tx.objectStore('files'));let value;req.onsuccess=()=>value=req.result;tx.oncomplete=()=>resolve(value);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('保存已中止'))})}
function bytesLabel(size){return size<1048576?Math.max(1,Math.round(size/1024))+' KB':(size/1048576).toFixed(1)+' MB'}
async function showFiles(districtName){try{const records=await fileOperation('readonly',store=>store.index('district').getAll(districtName));if(page!=='district'||tab!=='uploads'||selected!==districtName||cloudConnected)return;for(const type of ['manuscript','ppt']){const list=$('#files-'+type);if(!list)continue;const files=records.filter(f=>f.type===type).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));list.innerHTML=files.length?files.map(f=>`<article class="uploaded-file"><strong>${esc(f.name)}</strong><small>${bytesLabel(f.size)} · ${new Date(f.createdAt).toLocaleString('zh-TW',{timeZone:'Asia/Taipei'})}</small>${f.description?`<p>${esc(f.description)}</p>`:''}<span class="tag">已存於此瀏覽器 · 尚未上傳雲端</span><div class="actions"><button class="btn" data-file-download="${esc(f.id)}" aria-label="下載${esc(f.name)}">下載</button><button class="btn danger" data-file-delete="${esc(f.id)}" aria-label="刪除${esc(f.name)}">刪除</button></div></article>`).join(''):'<div class="empty">尚未保存檔案。</div>'}document.querySelectorAll('[data-file-download]').forEach(b=>b.onclick=async()=>{try{const f=await fileOperation('readonly',store=>store.get(b.dataset.fileDownload));if(!f)throw Error('檔案不存在');const url=URL.createObjectURL(f.blob);const a=document.createElement('a');a.href=url;a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}catch(e){toast('無法下載檔案：'+e.message)}});document.querySelectorAll('[data-file-delete]').forEach(b=>b.onclick=async()=>{if(!confirm('確定刪除此瀏覽器保存的檔案？請先下載備份；Google 雲端檔案不受影響。'))return;try{await fileOperation('readwrite',store=>store.delete(b.dataset.fileDelete));await showFiles(districtName);toast('已刪除此瀏覽器的檔案')}catch(e){toast('刪除失敗：'+e.message)}})}catch(e){if(page==='district'&&tab==='uploads'&&selected===districtName)for(const type of ['manuscript','ppt']){const el=$('#files-'+type);if(el)el.textContent='無法讀取本機檔案儲存，請檢查瀏覽器設定。'}}}
function bindUploads(){if(!document.querySelector('[data-upload]'))return;const districtName=selected;showFiles(districtName);document.querySelectorAll('[data-upload]').forEach(form=>{form.oninput=null;form.onsubmit=async e=>{e.preventDefault();const file=form.elements.file.files[0];if(!file)return;const allowed=form.dataset.upload==='ppt'?['ppt','pptx','pdf']:['doc','docx','pdf','txt','odt'];const ext=file.name.split('.').pop().toLowerCase();if(!allowed.includes(ext)){toast('檔案格式不符，請依上方列出的格式選擇。');return}if(file.size>25*1024*1024){toast('檔案超過 25 MB，請縮小檔案後再保存。');return}if(!file.size){toast('無法保存空白檔案。');return}const button=form.querySelector('[type=submit]');button.disabled=true;const label=button.textContent;button.textContent='正在保存…';try{await fileOperation('readwrite',store=>store.put({id:crypto.randomUUID(),district:districtName,type:form.dataset.upload,name:file.name,size:file.size,description:form.elements.description.value,blob:file,createdAt:new Date().toISOString()}));form.reset();await showFiles(districtName);toast('檔案已保存於此瀏覽器，尚未上傳 Google 雲端。')}catch(e){toast('保存檔案失敗，請確認瀏覽器可用空間。')}finally{button.disabled=false;button.textContent=label}}})}

initializeNavigation();$('#brand-home').onclick=()=>go('overview');window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});render();

window.addEventListener("storage",e=>{if(e.key===PIN_KEY){try{const v=JSON.parse(e.newValue||"[]");if(Array.isArray(v)){pinned=[...new Set(v.filter(n=>SCHEDULE.some(s=>s.name===n)))];if(page==="districts")cards();}}catch{}}});

initializeCloud();