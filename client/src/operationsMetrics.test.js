import test from 'node:test';
import assert from 'node:assert/strict';
import {businessContext,kitchenProductionCsv} from './operationsMetrics.js';

test('client brief baseline is labelled hypothetical and based on 250 boxes a day',()=>{
 const m=businessContext(105);
 assert.equal(m.dailyReference,250);
 assert.equal(m.referenceDifference,-145);
 assert.equal(m.referencePercent,42);
 assert.equal(m.hypotheticalLossOnErrorDay,1200);
 assert.equal(m.hypotheticalAverageLossPerDay,60);
});
test('production CSV includes office and kitchen-specific veg/non-veg counts and escapes names',()=>{
 const csv=kitchenProductionCsv({serviceDate:'2026-12-11',totalVeg:40,totalNonVeg:20,totalUnclassified:0,totalBoxes:60,kitchens:[
  {name:'Kitchen 1',vegCount:40,nonVegCount:20,unclassifiedBoxes:0,boxes:60,orders:[
   {officeName:'Hebbal "IT", Mysuru',vegCount:40,nonVegCount:20,boxes:60}
  ]},
  {name:'Kitchen 2',vegCount:0,nonVegCount:0,unclassifiedBoxes:0,boxes:0,orders:[]}
 ]});
 assert.match(csv,/"Hebbal ""IT"", Mysuru","40","20","0","0","60"/);
 assert.match(csv,/"Kitchen 2","KITCHEN TOTAL","0","0","0","0","0"/);
 assert.match(csv,/"ALL KITCHENS","GRAND TOTAL","40","20","0","0","60"/);
});
