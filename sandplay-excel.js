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
