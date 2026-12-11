import test from 'node:test';
import assert from 'node:assert/strict';
import {dailyProductionPlan} from './productionPlanning.js';
const mock=(a,b)=>({totalBoxes:a+b,kitchens:[
 {id:'kitchen-1',name:'Kitchen 1',boxes:a,vegCount:a,nonVegCount:0,offices:2},
 {id:'kitchen-2',name:'Kitchen 2',boxes:b,vegCount:0,nonVegCount:b,offices:1}
]});
test('250 boxes reference is shared across two kitchens, not 125 per kitchen',()=>{
 const p=dailyProductionPlan(mock(180,70));
 assert.equal(p.total,250);
 assert.equal(p.reference,250);
 assert.equal(p.remaining,0);
 assert.equal(p.aboveReference,0);
 assert.deepEqual(p.kitchens.map(k=>k.boxes),[180,70]);
 assert.deepEqual(p.kitchens.map(k=>k.share),[72,28]);
});
test('sample 105 lunch boxes reflect 42 percent of 250 without rejecting the rest',()=>{
 const p=dailyProductionPlan(mock(75,30));
 assert.equal(p.total,105);
 assert.equal(p.referencePercent,42);
 assert.equal(p.remaining,145);
 assert.equal(p.aboveReference,0);
});
test('orders above typical volume show alert without imposing a cutoff',()=>{
 const p=dailyProductionPlan(mock(220,95));
 assert.equal(p.total,315);
 assert.equal(p.referencePercent,126);
 assert.equal(p.aboveReference,65);
 assert.equal(p.progress,100);
});
test('empty production report has safe totals',()=>{
 const p=dailyProductionPlan(mock(0,0));
 assert.equal(p.total,0);
 assert.deepEqual(p.kitchens.map(k=>k.share),[0,0]);
});
