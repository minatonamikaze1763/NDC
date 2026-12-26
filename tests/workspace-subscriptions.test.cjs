'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
test('Cloud Workspace is an independent existing product page with fixed monthly pricing and limited features',()=>{
 const source=read('cloud-workspace/index.html');assert.doesNotMatch(source,/http-equiv="refresh"|location.replace/);assert.match(source,/₹2,000\/month/);assert.match(source,/30 days after/);assert.match(source,/One user/);assert.match(source,/does not include|do not include/);
});
test('existing privacy pages disclose grandfathering, independent validity and per-document retention',()=>{
 for(const file of ['privacy-policy.html','dealersphere/policy/index.html']){const source=read(file);for(const phrase of ['limited-workspace-retention','30 days after','grandfathered','independent subscription validity','50 dedicated employee'])assert(source.includes(phrase),file+': '+phrase);}
});
