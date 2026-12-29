'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
test('Cloud Workspace is an independent existing product page with fixed monthly pricing and limited features',()=>{
 const source=read('cloud-workspace/index.html');assert.doesNotMatch(source,/http-equiv="refresh"|location.replace/);assert.match(source,/₹2,000\/month/);assert.match(source,/30 days after/);assert.match(source,/One user/);assert.match(source,/does not include|do not include/);
});
test('existing privacy pages disclose grandfathering, independent validity and per-document retention',()=>{
 for(const file of ['privacy-policy.html','dealersphere/policy/index.html']){const source=read(file);for(const phrase of ['limited-workspace-retention','30 days after','grandfathered','independent subscription validity','50 total employee accounts'])assert(source.includes(phrase),file+': '+phrase);}
});

test('all public subscription pages advertise monthly ERP and preserve legacy entitlements',()=>{
 for (const file of ['index.html','privacy-policy.html','cloud-workspace/index.html','dealersphere/index.html','dealersphere/policy/index.html']) {
  const source=read(file);
  for (const phrase of ['₹9,999','₹1,799.82','₹11,798.82','10 TR Operator IDs','40 other employee IDs','50 total employee accounts','one active login','Unlimited','grandfathered','Separately purchased']) assert(source.toLowerCase().includes(phrase.toLowerCase()),file+': '+phrase);
  assert.doesNotMatch(source,/₹20,000|₹23,600|SIMPLE ANNUAL PRICING|ANNUAL LICENSE|Up to 3 sessions|final 30 days before/i,file);
  assert.match(source,/₹2,000\/month/,file);
 }
});
test('DealerSphere marketing describes monthly cross-client login policy',()=>{
 const source=read('dealersphere/index.html');
 assert.match(source,/One active session across website, Android APK and extension/);
 assert.match(source,/Employee ID required for ERP/);
 assert.match(source,/10 with included VAHAN extension access/);
 assert.doesNotMatch(source,/Independent platform sessions|Dedicated Cloud slots \+ unused extension slots/);
});
