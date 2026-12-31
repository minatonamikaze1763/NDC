"use strict";
// Use the GSTIN print review checkout and the sale docket payment review checkout.
// Execute the original print functions with a tiny DOM adapter (not a browser).
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const [root,docketRoot]=process.argv.slice(2);
if(!root||!docketRoot)throw Error("Usage: node capture-dealersphere-sample-data.cjs /path/to/gstin-review /path/to/payment-review");
const read=name=>fs.readFileSync(path.join(root,"upload",name),"utf8");
const slice=(source,start,end)=>{const a=source.indexOf(start),b=source.indexOf(end,a);if(a<0||b<0)throw Error("Print function not found");return source.slice(a,b);};
class Element{
 constructor(tag){this.tag=tag;this.className="";this.children=[];this.text="";this.style={setProperty(){}};this.classList={add(){},remove(){},contains(){return false;}};}
 set textContent(v){this.text=String(v);this.children=[];}
 get textContent(){return this.text+this.children.map(n=>n.textContent).join("");}
 append(...nodes){this.children.push(...nodes);}
 prepend(node){this.children.unshift(node);}
 replaceChildren(...nodes){this.text="";this.children=nodes;}
 get lastElementChild(){return this.children.at(-1);}
 getBoundingClientRect(){return {height:0};}
 toJSON(){return {tag:this.tag,cls:this.className,text:this.text,children:this.children,...(this.colSpan>1?{colSpan:this.colSpan}:{})};}
}
function document(){return {head:new Element("head"),body:new Element("body"),createElement:tag=>new Element(tag),getElementById:()=>null};}
const dealer={name:"Sample Motors · Demo Dealership",address:"Example Road, Nizamabad, Telangana",gstin:"DEMO ONLY - NOT REGISTERED"};
const date="2026-12-30T10:30:00+05:30";
const customer={customerName:"Sample Customer",address:"Sample address, Nizamabad, Telangana",vehicleColor:"Pearl White",chassisNumber:"DEMO-CHASSIS-0001",engineNumber:"DEMO-ENGINE-0001",invoiceNumber:"DEMO-INV-001"};
const charges=[{label:"Ex-showroom",amount:8000000},{label:"Life tax / TR",amount:1200000}];
const additionalCharges=[{description:"Delivery",amount:200000},{description:"Other charges",amount:50000}];
const accessories={lines:[{name:"Vehicle accessory",sku:"DEMO-ACC",quantity:1,netPaise:20000,taxPaise:3600}]};
const discount=300000,orp=charges.reduce((s,c)=>s+c.amount,0)+additionalCharges.reduce((s,c)=>s+c.amount,0)+accessories.lines.reduce((s,c)=>s+c.netPaise+c.taxPaise,0);
const net=orp-discount;
const pricing={model:"Demo Scooter",variant:"Standard",mode:"Cash",charges,additionalCharges,accessories,discount,orp,net};
const receipt=(receiptNumber,mode,amount,reference,ledger)=>({receiptNumber,mode,amount,reference,ledger,receivedAt:date,receivedBy:"Demo Cashier",branch:"Main showroom"});
const payments=[{...receipt("REC0000001","Advance Booking",500000,"Demo advance booking allocation","Cash"),sourceKind:"advanceAllocation",originalTransactionId:"TRAN0000001",receivedAt:"2026-12-28T10:30:00+05:30"},receipt("REC0000002","Cash",4336800,"Demo cash settlement","Cash"),receipt("REC0000003","UPI",4336800,"DEMO-UPI-001","Demo UPI ledger")];
const paid=payments.reduce((s,r)=>s+r.amount,0);
if(net!==paid||net!==9173600)throw Error("Sample settlement mismatch");
const base={dealer,customer,pricing,createdAt:date,createdBy:"Demo Sales Executive",quotationNumber:"QTN-DEMO-001",registerAt:"Demo RTA office"};
const sold={...base,customerId:"demo-customer",customerCode:"CX-DEMO-001",status:"sold",payments,paid};
const quote={...base,pricing:{...pricing,charges:[...charges,{label:"Delivery",amount:200000},{label:"Other charges",amount:50000},{label:"Optional accessories",amount:23600}],additionalCharges:[],accessories:null},customer:{...customer,chassisNumber:"",engineNumber:"",invoiceNumber:""},status:"pending",advanceReceipts:[{receiptNumber:"REC0000001",date,amount:500000,receivingAccountName:"Cash"}]};
const sales=read("dealer-sales.js");
// The GSTIN and receipt-table changes are separate ERP review branches.
// For the illustrative docket only, combine the independently reviewed header line
// with the exact payment review renderer. This does not modify either ERP repository.
const paymentSales=fs.readFileSync(path.join(docketRoot,"upload","dealer-sales.js"),"utf8");
const headerLine=source=>source.split("\n").find(line=>line.includes('add(identity,"h1",d.name')&&line.includes('"dealer-meta"'));
const gstinHeader=headerLine(sales),paymentHeader=headerLine(paymentSales);
if(!gstinHeader?.includes("d.gstin")||!paymentHeader||!paymentSales.includes('"Total received"')||!paymentSales.includes('entry.originalTransactionId'))throw Error("Expected reviewed GSTIN and payment print sources");
const docketSales=paymentSales.replace(paymentHeader,gstinHeader);
function sale(record,payment,source=sales){
 const sandbox={window:{},console,Date,Intl},doc=document();
 vm.createContext(sandbox);
 vm.runInContext(source.slice(0,source.indexOf("  function create("))+"\nwindow.renderSale=print;})();",sandbox);
 sandbox.window.renderSale(record,payment,{popup:{document:doc,focus(){}},focus:false,canPrint:false});
 return doc.body.children.find(n=>n.tag==="main");
}
(async()=>{
 const inventory=read("inventory-workspace.js");
 const doc=document(),popup={document:doc,focus(){},print(){},closed:false};
 const ctx={document:document(),window:{},request:async()=>({dealer}),console,branchLabel:x=>x,dateTime:x=>new Date(x).toLocaleString("en-IN",{timeZone:"Asia/Kolkata",dateStyle:"medium",timeStyle:"short"}),toast:msg=>{throw Error(msg);}};
 vm.createContext(ctx);
 vm.runInContext(slice(inventory,"    async function printTransferReceipt(","    async function loadTransfers("),ctx);
 await ctx.printTransferReceipt({receiptNumber:"TRF-DEMO-001",at:date,chassisNumber:customer.chassisNumber,fromBranchId:"Central stockyard",toBranchId:"Main showroom",actor:"Demo Inventory Executive",reason:"Stock allocated for display and sale",vehicleDetails:{vehicleModel:pricing.model,variant:pricing.variant,vehicleColor:customer.vehicleColor,fuelType:"petrol",engineNumber:customer.engineNumber,manufacturingMonthYear:"12/2026"}},x=>x,popup);
 process.stdout.write(JSON.stringify({"sale-docket":sale(sold,null,docketSales),"payment-receipt":sale(sold,payments[2]),"transfer-receipt":doc.body.children.find(n=>n.tag==="main"),"customer-quotation":sale(quote)},null,2));
})().catch(err=>{console.error(err);process.exitCode=1;});
