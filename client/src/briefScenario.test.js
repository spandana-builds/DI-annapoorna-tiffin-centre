import test from 'node:test';
import assert from 'node:assert/strict';
import {calculateSampleScenario} from './briefScenario.js';

test('four sample office orders yield 85 veg and 20 non-veg boxes',()=>{
 const s=calculateSampleScenario();
 assert.equal(s.totalVeg,85);
 assert.equal(s.totalNonVeg,20);
 assert.equal(s.totalBoxes,105);
 assert.equal(s.acceptedOrders,3);
 assert.equal(s.rejectedOrders,1);
 assert.deepEqual(s.kitchens.map(k=>[k.vegCount,k.nonVegCount,k.boxes]),[[55,20,75],[30,0,30]]);
 assert.deepEqual(s.rows.map(r=>r.accepted),[true,true,false,true]);
});
test('an order at exactly 10:00 is late; one at 09:59 is accepted',()=>{
 const s=calculateSampleScenario([
  {office:'Before',vegCount:1,nonVegCount:0,time:'09:59',kitchenId:'kitchen-1'},
  {office:'At cutoff',vegCount:0,nonVegCount:1,time:'10:00',kitchenId:'kitchen-2'}
 ]);
 assert.equal(s.totalBoxes,1);
 assert.equal(s.rejectedOrders,1);
});
