import test from 'node:test';
import assert from 'node:assert/strict';
import {kitchenHandoffText} from './kitchenHandoff.js';

test('summary shows per-kitchen meal totals and office quantities',()=>{
 const text=kitchenHandoffText('2026-12-10',{name:'Kitchen 1',vegCount:55,nonVegCount:20,unclassifiedBoxes:0,boxes:75,offices:2,orders:[
  {officeName:'Hebbal software office',vegCount:40,nonVegCount:20,boxes:60},
  {officeName:'Saraswathipuram bank',vegCount:15,nonVegCount:0,boxes:15}
 ]});
 assert.match(text,/Service date: 2026-12-10/);
 assert.match(text,/Veg lunch boxes: 55/);
 assert.match(text,/Non-veg lunch boxes: 20/);
 assert.match(text,/TOTAL BOXES: 75/);
 assert.match(text,/Hebbal software office: 40 veg, 20 non-veg/);
});
test('unclassified legacy boxes are never silently presented as vegetarian',()=>{
 const text=kitchenHandoffText('2026-12-10',{name:'Kitchen 2',vegCount:30,nonVegCount:0,unclassifiedBoxes:5,boxes:35,offices:2,orders:[
  {officeName:'Hospital',vegCount:30,nonVegCount:0,boxes:30},
  {officeName:'Legacy',vegCount:null,nonVegCount:null,boxes:5}
 ]});
 assert.match(text,/Unclassified boxes: 5/);
 assert.match(text,/Legacy: 5 unclassified/);
});
