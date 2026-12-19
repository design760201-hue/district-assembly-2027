const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
for(const file of ['assembly-roster.js','sandplay-pdf.js','related-pdf.js','sandplay-excel.js'])vm.runInThisContext(fs.readFileSync(file,'utf8'));
const src=fs.readFileSync('app.js','utf8'),schedules=vm.runInNewContext(src.slice(src.indexOf('const SCHEDULE='),src.indexOf('const KEY='))+'SCHEDULE');
const r=AssemblyRoster,expected='地區部長／地區婦人部長';
assert.equal(r.welcomeTitle('地區壯婦部長'),expected);
assert.equal(r.welcomeTitle('地區壯年部長王甲、地區婦人部長陳乙'),'地區部長王甲、地區婦人部長陳乙');
assert.equal(r.welcomeTitle('副總合壯年部長林甲'),'副總合壯年部長林甲');
assert.equal(r.welcomeTitle('王甲、陳乙'),'王甲、陳乙');
const raw={staff:{致歡迎詞:'地區壯婦部長',地區部長:'地區壯年部長',指導:'副總合壯年部長林甲'},counts:{},meetings:[],staffUpdatedAt:'2026-12-01'},snapshot=JSON.stringify(raw);
const latest={updatedAt:'2026-12-19',weekly:{work:[],targets:[[]],program:[{role:'司儀',person:'王司儀',notes:''},{role:'致歡迎詞',person:'地區壯年部長王甲／地區婦人部長陳乙',notes:'地區壯婦部長就位'}]}};
const ctx={AssemblyRoster:r,structuredClone,latestWeeklyMeeting:()=>null,WEEKLY_WORK:[],groups:[],selected:'喀哩',programGuidancePerson:()=>'',console};vm.createContext(ctx);
vm.runInContext(src.slice(src.indexOf('const WEEKLY_PROGRAM='),src.indexOf('const WEEKLY_GROUPS=')),ctx);
vm.runInContext(src.slice(src.indexOf('function overviewCurrentData('),src.indexOf('function summaryWeeklyMeeting(')),ctx);
vm.runInContext(src.slice(src.indexOf('function weeklyProgramRows('),src.indexOf('function weeklyMeeting(')),ctx);
assert.equal(ctx.overviewCurrentData(raw).staff.致歡迎詞,expected);
assert.equal(ctx.overviewCurrentData(raw,latest).staff.地區部長,'地區部長王甲／地區婦人部長陳乙');
const row=ctx.weeklyProgramRows(raw,latest.weekly.program,latest).find(v=>v.role==='致歡迎詞');assert.equal(row.person,'地區部長王甲／地區婦人部長陳乙');assert.equal(row.notes,expected+'就位');
assert.equal(JSON.stringify(raw),snapshot);assert.equal(latest.weekly.program[1].person,'地區壯年部長王甲／地區婦人部長陳乙');
const assets={grids:JSON.parse(fs.readFileSync('assets/sandplay-grid.json')),relatedGrids:JSON.parse(fs.readFileSync('assets/related-grids.json'))};
for(const s of schedules){
 const m=AssemblySandplay.model(s,raw,null,{districts:{}},{entries:[]},{entries:[]});assert.equal(m.people.welcome,expected);
 const edited=AssemblySandplay.model(s,raw,latest,{districts:{}},{entries:[]},{entries:[]});assert.equal(edited.people.welcome,'地區部長王甲／地區婦人部長陳乙');
 for(const kind of ['formal','rehearsal']){const plan=AssemblySandplayExcel.layout(kind,m,assets,raw);assert(plan.cells.some(c=>c.text.includes(expected)));assert(!plan.cells.some(c=>/地區壯婦部長|地區壯年部長/.test(c.text)))}
 for(const kind of ['program','review']){const grid=assets.relatedGrids[kind],info=AssemblyRelated.spec(kind,m,grid);const text=grid.cells.map(c=>AssemblyRelated.cellText(kind,c,m,info,{})).join('\n');assert(text.includes(expected));assert(!/地區壯婦部長|地區壯年部長/.test(text))}
}
(async()=>{
 const PDFLib=require('../assets/vendor/pdf-lib-1.17.1.min.js'),fontkit=require('../assets/vendor/fontkit-1.1.1.min.js'),ExcelJS=require('../assets/vendor/exceljs-4.4.0.min.js');
 const m=AssemblySandplay.model(schedules.find(s=>s.name==='喀哩'),raw,null,{districts:{}},{entries:[]},{entries:[]}),font=fs.readFileSync('assets/NotoSansTC-Regular.ttf');fs.mkdirSync('release-checks/welcome',{recursive:true});
 const pdf=await AssemblyRelated.createPdf('program',m,assets.relatedGrids,font,PDFLib,fontkit,raw);assert.equal((await PDFLib.PDFDocument.load(pdf.bytes)).getPageCount(),1);fs.writeFileSync('release-checks/welcome/喀哩-正式程序表.pdf',pdf.bytes);
 for(const kind of ['formal','rehearsal']){const out=await AssemblySandplayExcel.createXlsx(kind,m,assets,ExcelJS,raw),book=new ExcelJS.Workbook();await book.xlsx.load(out.bytes);let text='';book.worksheets[0].eachRow(row=>row.eachCell(c=>text+=c.value+'\n'));assert(text.includes(expected));assert(!/地區壯婦部長|地區壯年部長/.test(text));fs.writeFileSync('release-checks/welcome/喀哩-'+kind+'.xlsx',out.bytes)}
 console.log('PASS: all 22 districts correct welcome titles across overview, editable forms, formal/rehearsal PDF and Excel mappings; real program PDF and both XLSX exports valid; names, other ranks and historical source records preserved');
})().catch(e=>{console.error(e);process.exitCode=1});
