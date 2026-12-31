"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const root=path.join(__dirname,"..","dealersphere"),html=fs.readFileSync(path.join(root,"index.html"),"utf8");
const samples=["sale-docket","payment-receipt","transfer-receipt","customer-quotation"];
test("four sample documents have accessible previews, view links and download links",()=>{
 const section=html.match(/<section[^>]*id="print-samples"[\s\S]*?<\/section>/)?.[0];
 assert(section);assert(html.includes('href="#print-samples"'));
 assert.equal((section.match(/class="ds-print-card"/g)||[]).length,4);
 assert.match(section,/fictitious.*data/);
 for(const slug of samples){
  const pdf="samples/"+slug+".pdf",webp="samples/"+slug+".webp",version=slug==="sale-docket"?"?v=20261231-receipts":"";
  assert.equal(section.split('href="'+pdf+version+'"').length-1,3);
  assert(section.includes('href="'+pdf+version+'" download'));
  assert(section.includes('src="'+webp+version+'"'));
  const bytes=fs.readFileSync(path.join(root,pdf)),preview=fs.readFileSync(path.join(root,webp));
  assert(bytes.subarray(0,5).equals(Buffer.from("%PDF-")));
  assert(preview.subarray(0,4).equals(Buffer.from("RIFF")));
  assert(preview.subarray(8,12).equals(Buffer.from("WEBP")));
 }
});
test("sample gallery is separate, responsive and does not require external PDF viewers",()=>{
 const css=fs.readFileSync(path.join(root,"print-samples.css"),"utf8");
 assert(html.includes('href="print-samples.css"'));
 assert.match(css,/grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
 assert.match(css,/@media\(max-width:470px\)/);
 assert.doesNotMatch(css,/url\(https?:/);
});

test("sale docket showcase describes the dated receipt numbers and total",()=>{
 assert.match(html,/dated REC and advance-booking TRAN numbers, and a payment total/);
});
