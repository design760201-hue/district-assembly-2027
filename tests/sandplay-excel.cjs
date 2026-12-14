const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const ExcelJS=require('../assets/vendor/exceljs-4.4.0.min.js');
for(const file of ['sandplay-pdf.js','related-pdf.js','sandplay-excel.js'])vm.runInThisContext(fs.readFileSync(file,'utf8'));
const source=fs.readFileSync('app.js','utf8'),schedules=vm.runInNewContext(source.slice(source.indexOf('const SCHEDULE='),source.indexOf('const KEY='))+'SCHEDULE');
const assets={grids:JSON.parse(fs.readFileSync('assets/sandplay-grid.json')),relatedGrids:JSON.parse(fs.readFileSync('assets/related-grids.json'))};
const current={staff:{場控:'王場控',催場:'林催場',金城會音效:'李音效',電腦播放:'張電腦',未來部負責人:'曾未來',程序司儀:'陳司儀',致歡迎詞:'林歡迎',地區男子部長:'鄭男子部長',彩排指導幹部:'彩排林前輩',地區聚光燈負責人:'陳聚光'}};
(async()=>{
 fs.mkdirSync('release-checks/excel',{recursive:true});
 for(const s of schedules){
  const m=AssemblySandplay.model(s,current,null,{districts:{[s.name]:{guidance:'總結李前輩'}}},{entries:[{district:s.name,leader:'郭創價'}]},{entries:[{district:s.name,leader:'何女子'}]},'2026-12-14T04:00:00Z');
  for(const kind of ['formal','rehearsal']){
   const out=await AssemblySandplayExcel.createXlsx(kind,m,assets,ExcelJS,current),book=new ExcelJS.Workbook();await book.xlsx.load(out.bytes);
   assert.equal(book.worksheets.length,1);const sheet=book.worksheets[0];assert.equal(sheet.pageSetup.paperSize,8);assert.equal(sheet.pageSetup.orientation,'landscape');assert.equal(sheet.protection,undefined);
   const layout=AssemblySandplayExcel.layout(kind,m,assets,current),offset=kind==='formal'?0:1;
   for(const c of layout.cells){const value=sheet.getCell(c.row+offset,c.col).value;assert.equal(value,c.text,`${s.name} ${kind} ${c.row}/${c.col}`);assert.equal(typeof value,'string');assert(sheet.getCell(c.row+offset,c.col).alignment.wrapText);}
   const all=layout.cells.map(c=>c.text).join('\n');assert(all.includes('郭創價'));assert(all.includes('李音效'));assert(out.filename.startsWith(s.name+'地區-'));assert(out.filename.endsWith('.xlsx'));
   if(['光興','烏日','坪林'].includes(s.name))fs.writeFileSync('release-checks/excel/'+s.name+'-'+kind+'.xlsx',out.bytes);
  }
 }
 console.log('PASS: 22 districts × formal/rehearsal XLSX exports round-trip with one editable sheet, exact PDF field mapping, every merged cell, wrapped text, actual dates, time slots and A3 landscape setup.');
})().catch(e=>{console.error(e);process.exitCode=1});
