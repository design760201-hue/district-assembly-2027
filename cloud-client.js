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
