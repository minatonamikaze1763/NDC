"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const html=fs.readFileSync(path.join(__dirname,"../dealersphere/index.html"),"utf8");
const section=html.match(/<section[^>]*id="features"[\s\S]*?<\/section>/)?.[0];
const cards=Object.fromEntries([...section.matchAll(/<article class="cw-feature"><h3>(.*?)<\/h3><p>(.*?)<\/p>[\s\S]*?<\/article>/g)].map(m=>[m[1].replaceAll("&amp;","&"),m[2]]));
test("DealerSphere features include the expanded source-audited sales and inventory capabilities",()=>{
 assert.equal(Object.keys(cards).length,28);
 for(const [title,terms] of Object.entries({
  "Enquiries & Quotations":["enquiries","quotations","sale drafts"],
  "Advance Booking & Quotation Linking":["against a quotation","link existing advances","partial or full","refunds","allocation history"],
  "Discount Approval":["When enabled","GM/MD","reject","resubmit"],
  "On-Road Pricing & Additional Charges":["optional charges","transaction-specific","accessories"],
  "Payment Ledgers & Reconciliation":["default Cash ledger","historically unallocated","without duplicating"],
  "Accessories & Spares Inventory":["SKU","HSN","low-stock","returns"],
  "Accessory Sales & Stock Integration":["reservations","deductions","accessory invoices"],
  "CSV, Excel & TVS DMS Import":["TVS DMS V501","duplicate chassis"],
  "Vehicle History & Sale Reversal":["eligible sales","safeguards"],
  "Vehicle Tax Invoices & Delivery Challans":["GST/HSN","required information"],
  "Ledger Reports & Analytics":["opening and closing","CSV, Excel and ZIP"],
 })){
  assert(cards[title],title);for(const term of terms)assert(cards[title].includes(term),title+": "+term);
 }
});
test("conditional and hidden features are represented accurately without advertising unreleased features",()=>{
 assert.match(cards["Discount Approval"],/When enabled/);
 assert.match(cards["Cloud Document Management"],/when enabled and connected/);
 assert.match(cards["Smart Scan & Document Preparation"],/When enabled/);
 assert.match(cards["Connected Accounting with VaultSphere"],/Optionally link/);
 assert.doesNotMatch(section,/Wings Sync|Format as CSV|subsidy selector|selector-based charges/i);
 assert.match(section,/employee permissions, dealership configuration and connected services/);
 assert.match(section,/href="#print-samples"/);
 assert.match(html,/id="print-samples"/);
});
