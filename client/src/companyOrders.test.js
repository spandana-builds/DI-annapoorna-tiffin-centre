import test from 'node:test';
import assert from 'node:assert/strict';
import {companyOrderRows,companyOrderSummary,filterCompanyOrders} from './companyOrders.js';
const report={serviceDate:'2026-12-10',kitchens:[
 {id:'kitchen-1',name:'Kitchen 1',orders:[
  {officeId:1,officeName:'Hebbal software office',vegCount:40,nonVegCount:20,boxes:60,notes:'Reception'},
  {officeId:2,officeName:'Saraswathipuram bank',vegCount:15,nonVegCount:0,boxes:15}
 ]},
 {id:'kitchen-2',name:'Kitchen 2',orders:[
  {officeId:3,officeName:'Hospital admin',vegCount:30,nonVegCount:0,boxes:30}
 ]}
]};
const offices=[
 {id:1,name:'Hebbal software office',kitchenId:'kitchen-1',active:true,customerEmail:'hebbal@example.com'},
 {id:2,name:'Saraswathipuram bank',kitchenId:'kitchen-1',active:true},
 {id:3,name:'Hospital admin',kitchenId:'kitchen-2',active:true},
 {id:4,name:'Law college office',kitchenId:'kitchen-2',active:true},
 {id:5,name:'Inactive office',kitchenId:'kitchen-2',active:false}
];
test('shows company totals with the late office pending, never faking an order',()=>{
 const rows=companyOrderRows(offices,report);
 assert.equal(rows.length,5);
 assert.deepEqual(companyOrderSummary(rows),{registered:4,ordered:3,pending:1,unclassified:0});
 const late=rows.find(r=>r.id===4);
 assert.equal(late.state,'pending');assert.equal(late.boxes,0);assert.equal(late.vegCount,null);
 const hebbal=rows.find(r=>r.id===1);
 assert.equal(hebbal.vegCount,40);assert.equal(hebbal.nonVegCount,20);assert.equal(hebbal.boxes,60);
 assert.equal(hebbal.notes,'Reception');
});
test('search, kitchen, pending and ordered filters work independently',()=>{
 const rows=companyOrderRows(offices,report);
 assert.deepEqual(filterCompanyOrders(rows,{status:'pending'}).map(r=>r.name),['Law college office']);
 assert.equal(filterCompanyOrders(rows,{kitchen:'kitchen-1',status:'ordered'}).length,2);
 assert.equal(filterCompanyOrders(rows,{search:'HEBBAL'}).length,1);
 assert.equal(filterCompanyOrders(rows,{status:'inactive'}).length,1);
});
test('preserves missing office record, unclassified legacy orders and saved kitchen assignment',()=>{
 const rows=companyOrderRows([{...offices[0],kitchenId:'kitchen-2'}],{
  kitchens:[{id:'kitchen-1',name:'Kitchen 1',orders:[
   {officeId:1,officeName:'Hebbal',vegCount:null,nonVegCount:null,boxes:18},
   {officeId:999,officeName:'Old deleted office',vegCount:2,nonVegCount:3,boxes:5}
  ]},{id:'kitchen-2',name:'Kitchen 2',orders:[]}]
 });
 assert.equal(rows.find(r=>r.id===1).kitchenId,'kitchen-1');
 assert.equal(rows.find(r=>r.id===1).state,'unclassified');
 assert.equal(rows.find(r=>r.id===999).name,'Old deleted office');
 assert.equal(companyOrderSummary(rows).unclassified,1);
});
