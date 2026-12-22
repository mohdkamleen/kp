// Export a snapshot of the simulated log without sending records off-device.
function excelReport(rows){
  const xml='<?xml version="1.0" encoding="UTF-8"?>';
  const ns='http://schemas.openxmlformats.org/';
  const rel=ns+'officeDocument/2006/relationships';
  const sheet=ns+'spreadsheetml/2006/main';
  const type='application/vnd.openxmlformats-officedocument.spreadsheetml.';
  const relationships=(kind,target)=>xml+`<Relationships xmlns="${ns}package/2006/relationships"><Relationship Id="rId1" Type="${rel}/${kind}" Target="${target}"/></Relationships>`;
  const escape=value=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const cols=[19,28,10,21,19,15,16].map((width,i)=>`<col min="${i+1}" max="${i+1}" width="${width}" customWidth="1"/>`).join('');
  const data=rows.map((row,i)=>{
    const cells=row.map((value,j)=>`<c r="${'ABCDEFG'[j]}${i+1}" t="inlineStr"><is><t>${escape(value)}</t></is></c>`);
    return `<row r="${i+1}">${cells.join('')}</row>`;
  }).join('');
  return workbookArchive({
    '[Content_Types].xml':xml+`<Types xmlns="${ns}package/2006/content-types">
      <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
      <Override PartName="/xl/workbook.xml" ContentType="${type}sheet.main+xml"/>
      <Override PartName="/xl/worksheets/sheet1.xml" ContentType="${type}worksheet+xml"/></Types>`,
    '_rels/.rels':relationships('officeDocument','xl/workbook.xml'),
    'xl/workbook.xml':xml+`<workbook xmlns="${sheet}" xmlns:r="${rel}"><sheets><sheet name="Production simulation" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels':relationships('worksheet','worksheets/sheet1.xml'),
    'xl/worksheets/sheet1.xml':xml+`<worksheet xmlns="${sheet}">
      <sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
      <cols>${cols}</cols><sheetData>${data}</sheetData><autoFilter ref="A1:G${rows.length}"/></worksheet>`
  });
}

// Small uncompressed ZIP with one directory entry per workbook file.
function workbookArchive(files){
  const encoder=new TextEncoder(), parts=[], directory=[];
  const word=n=>[n&255,(n>>>8)&255];
  const long=n=>[...word(n),...word(n>>>16)];
  let offset=0;
  for(const [name,xml] of Object.entries(files)){
    const path=encoder.encode(name), bytes=encoder.encode(xml);
    let crc=-1;
    for(const byte of bytes){
      crc^=byte;
      for(let bit=0;bit<8;bit++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);
    }
    const common=[...word(20),...word(0),...word(0),...word(0),...word(33),
      ...long(~crc),...long(bytes.length),...long(bytes.length),...word(path.length),...word(0)];
    const header=new Uint8Array([...long(0x04034b50),...common,...path]);
    parts.push(header,bytes);
    directory.push(new Uint8Array([...long(0x02014b50),...word(20),...common,
      ...word(0),...word(0),...word(0),...long(0),...long(offset),...path]));
    offset+=header.length+bytes.length;
  }
  const size=directory.reduce((sum,item)=>sum+item.length,0);
  const end=new Uint8Array([...long(0x06054b50),...long(0),...word(directory.length),
    ...word(directory.length),...long(size),...long(offset),...word(0)]);
  return new Blob([...parts,...directory,end],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}

function pdfReport([headers,...rows]){
  const objects=['<< /Type /Catalog /Pages 2 0 R >>','',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>'];
  const pages=[], perPage=25;
  const columns=[38,148,307,369,493,600,706];
  const orange='0.85 0.26 0.06', ink='0.1 0.11 0.13';
  for(let start=0;start<rows.length;start+=perPage){
    let content='';
    function text(value,x,y,size=10,color=ink,font='F1'){
      // The simulation uses ASCII, keeping byte offsets equal to string lengths.
      const safe=value.replace(/[^\x20-\x7e]/g,'?').replace(/[\\()]/g,'\\$&');
      content+=`BT /${font} ${size} Tf ${color} rg ${x} ${y} Td (${safe}) Tj ET\n`;
    }
    text('Production log',38,544,24,ink,'F2');
    text(`SIMULATION   /   ${rows.length} SCANS   /   IST`,38,522,10,orange,'F2');
    text(`Mohd Kamleen    /    ${pages.length+1} of ${Math.ceil(rows.length/perPage)}`,684,544);
    content+='0.11 0.11 0.12 rg 28 484 786 24 re f\n';
    headers.forEach((label,i)=>text(label,columns[i],492,10,'1 1 1','F2'));
    rows.slice(start,start+perPage).forEach((row,i)=>{
      const y=471-i*17;
      if(i%2===0)content+=`0.96 0.96 0.96 rg 28 ${y-4} 786 17 re f\n`;
      row.forEach((value,j)=>text(value,columns[j],y,10,j===6?(value==='NG'?'0.8 0.1 0.1':'0.05 0.42 0.23'):ink));
    });
    text('Sample operator names    /    Shift A 06-14    /    B 14-22    /    C 22-06 IST',38,28,9);
    const id=objects.length+1;
    pages.push(`${id} 0 R`);
    objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${id+1} 0 R >>`,
      `<< /Length ${content.length} >>\nstream\n${content}endstream`);
  }
  objects[1]=`<< /Type /Pages /Count ${pages.length} /Kids [${pages.join(' ')}] >>`;
  let pdf='%PDF-1.4\n', xref=`xref\n0 ${objects.length+1}\n0000000000 65535 f \n`;
  objects.forEach((obj,i)=>{
    xref+=String(pdf.length).padStart(10,'0')+' 00000 n \n';
    pdf+=`${i+1} 0 obj\n${obj}\nendobj\n`;
  });
  pdf+=xref+`trailer\n<< /Size ${objects.length+1} /Root 1 0 R >>\nstartxref\n${pdf.length}\n%%EOF\n`;
  return new Blob([pdf],{type:'application/pdf'});
}

document.querySelectorAll('[data-report]').forEach(button=>{
  button.addEventListener('click',()=>{
    const table=document.querySelector('.production-log table');
    const rows=Array.from(table.rows,row=>Array.from(row.cells,cell=>cell.textContent));
    if(rows.length<2||rows[1].length!==7)return;
    const format=button.dataset.report;
    const file=format==='xlsx'?excelReport(rows):pdfReport(rows);
    const link=document.createElement('a');
    link.href=URL.createObjectURL(file);
    link.download='production-simulation-'+rows[1][1].replace(/[ :]/g,'-')+'-IST.'+format;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(()=>URL.revokeObjectURL(link.href),60000);
  });
});
