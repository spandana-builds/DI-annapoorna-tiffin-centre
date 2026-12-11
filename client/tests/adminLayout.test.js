import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

test('manager portal uses focused navigation instead of a decorative sidebar',async()=>{
 const admin=await readFile(new URL('../src/Admin.jsx',import.meta.url),'utf8');
 const manager=await readFile(new URL('../src/OfficeAdmin.jsx',import.meta.url),'utf8');
 assert.doesNotMatch(admin,/admin-sidebar|admin-sidebar-logo|✺|✦/);
 for(const label of ['Overview','Office orders','Kitchens','Offices','Staff'])
  assert.match(manager,new RegExp('label:\\x27'+label+'\\x27'));
 assert.match(manager,/aria-label="Manager dashboard sections"/);
 assert.match(manager,/tab==='overview'/);
 assert.match(manager,/tab==='orders'/);
 assert.match(manager,/tab==='kitchens'/);
 assert.match(manager,/manager-simple-kitchen-list/);
 assert.match(manager,/manager-followup/);
 assert.match(manager,/tab==='offices'/);
 assert.match(manager,/tab==='staff'/);
});
test('manager retains production controls while hiding secondary details by default',async()=>{
 const manager=await readFile(new URL('../src/OfficeAdmin.jsx',import.meta.url),'utf8');
 for(const key of ['kitchenProductionCsv','kitchenHandoffText','CompanyOrdersPanel','BriefScenario','setShowHandoff','setShowExample','autoRefresh','assignStaff','async function save('])
  assert.ok(manager.includes(key),key+' is preserved');
 assert.match(manager,/useState\(false\)/);
 assert.match(manager,/Show office breakdown/);
 assert.match(manager,/250-box daily capacity/);
});

test('detailed kitchen handoff is moved out of the quick overview',async()=>{
 const manager=await readFile(new URL('../src/OfficeAdmin.jsx',import.meta.url),'utf8');
 const overview=manager.split("{tab==='overview'&&")[1].split("{tab==='orders'&&")[0];
 const kitchens=manager.split("{tab==='kitchens'&&")[1].split("{tab==='offices'&&")[0];
 assert.match(overview,/manager-briefing/);
 assert.match(overview,/manager-simple-kitchens/);
 assert.doesNotMatch(overview,/manager-kitchen-orders/);
 assert.match(kitchens,/manager-kitchen-orders/);
 assert.match(kitchens,/copyKitchenSummary/);
 assert.match(kitchens,/showHandoff/);
});
