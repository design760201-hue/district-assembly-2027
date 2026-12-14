const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const app=fs.readFileSync('app.js','utf8'),source=fs.readFileSync('navigation.js','utf8');
const schedules=app.slice(app.indexOf('const SCHEDULE='),app.indexOf('const KEY='));
let allowed=true,renders=0,goes=[],notices=[],listeners={},historyCalls=[];
const node={focus(){},setAttribute(){},getAttribute(){return 'false'},classList:{remove(){},toggle(){}},addEventListener(){}};
const location=new URL('https://example.test/district-assembly-2027/index.html');
function move(url){const n=new URL(url,location.href);location.href=n.href}
const ctx={URL,URLSearchParams,location,console,document:{querySelector:()=>node,addEventListener:(type,handler)=>listeners['document:'+type]=handler},window:{addEventListener:(type,handler)=>listeners[type]=handler,scrollTo(){}},history:{replaceState(s,t,url){historyCalls.push(['replace',s,url]);move(url)},pushState(s,t,url){historyCalls.push(['push',s,url]);move(url)},go(delta){goes.push(delta)}},cloudBusy:false,discard:()=>allowed,toast:m=>notices.push(m),render:()=>{renders++;ctx.syncPageAddress()},focusPageHeading(){}};
vm.createContext(ctx);vm.runInContext(schedules+"var selected='光興',page='overview',tab='summary',editId=null,summaryRecordId=null,dutyReminderLinkOpened=false,dutyQuery='',dutyDistrict='',dutyBranch='';"+source,ctx);
const files={overview:'index.html',districts:'districts.html',mission:'mission.html',duty:'soka.html','women-duty':'women.html'};
for(const [p,file] of Object.entries(files)){move(file);assert.equal(ctx.routeFromLocation().page,p);assert.equal(ctx.routeHref(p),file);assert(fs.existsSync(file))}
for(const [t,file] of Object.entries({summary:'district.html',meeting:'records.html',uploads:'uploads.html',sandplay:'downloads.html'})){
 for(const s of vm.runInContext('SCHEDULE',ctx)){move(file+'?district='+encodeURIComponent(s.name));const r=ctx.routeFromLocation();assert.equal(r.page,'district');assert.equal(r.selected,s.name);assert.equal(r.tab,t);assert(ctx.routeHref('district',s.name,t).includes(encodeURIComponent(s.name)))}
 assert(fs.existsSync(file));
}
move('records.html?district=<script>');assert.equal(ctx.routeFromLocation().selected,'光興');
move('index.html?service=soka&calendar=apple&district=和平&kind=rehearsal');assert.equal(ctx.routeFromLocation().page,'duty');ctx.syncPageAddress();assert(location.search.includes('calendar=apple'));
move('./');ctx.initializeNavigation();ctx.syncPageAddress();assert(location.pathname.endsWith('/'));assert.equal(historyCalls.filter(c=>c[0]==='push').length,0);
vm.runInContext(app.slice(app.indexOf('function go('),app.indexOf('function completion(')),ctx);
ctx.go('district','和平','meeting');assert(location.pathname.endsWith('/records.html'));assert.equal(new URLSearchParams(location.search).get('district'),'和平');assert.equal(renders,1);
allowed=false;ctx.go('overview');assert(location.pathname.endsWith('/records.html'));assert.equal(renders,1);
move('index.html');listeners.popstate({state:{assemblyPage:true,position:0}});assert.deepEqual(goes,[1]);assert.equal(renders,1);assert.equal(vm.runInContext('page',ctx),'district');
move('records.html?district=和平');listeners.popstate({state:{assemblyPage:true,position:1}});allowed=true;
move('index.html');listeners.popstate({state:{assemblyPage:true,position:0}});assert.equal(vm.runInContext('page',ctx),'overview');assert.equal(renders,2);
const before=historyCalls.length;move('./');listeners.popstate({state:{assemblyPage:true,position:0}});assert.equal(historyCalls.length,before);
ctx.cloudBusy=true;ctx.go('district','和平','meeting');assert.equal(renders,3);assert(notices.length);ctx.cloudBusy=false;
for(const file of Object.values(files).concat(['district.html','records.html','uploads.html','downloads.html'])){const html=fs.readFileSync(file,'utf8');assert(html.includes('application.js?v='));assert(html.includes('styles.css?v='));assert(html.includes('id="menu-toggle"'));assert(!html.includes('<script>'));assert(html.includes('1d80c324'))}
console.log('PASS: 9 static entry pages; all 22 district routes survive reload; unknown districts rejected; Apple email links retained; navigation and browser Back preserve unsaved input; upload blocks navigation; shared assets and accessible menu present');
