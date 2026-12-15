import test from 'node:test';
import assert from 'node:assert/strict';
import {kitchenProductionCsv} from './operationsMetrics.js';
import {kitchenHandoffText} from './kitchenHandoff.js';
import {companyOrderRows} from './companyOrders.js';
test('Jain-only orders appear in production exports and office rows',()=>{
 const order={officeId:1,officeName:'Office',vegCount:0,nonVegCount:0,jainCount:12,boxes:12};
 const kitchen={id:'kitchen-1',name:'Kitchen 1',vegCount:0,nonVegCount:0,jainCount:12,boxes:12,unclassifiedBoxes:0,offices:1,orders:[order]};
 const report={serviceDate:'2026-12-15',totalVeg:0,totalNonVeg:0,totalJain:12,totalBoxes:12,totalUnclassified:0,kitchens:[kitchen]};
 assert.match(kitchenProductionCsv(report),/"0","0","12","0","12"/);
 assert.match(kitchenHandoffText(report.serviceDate,kitchen),/Jain lunch boxes: 12/);
 assert.equal(companyOrderRows([],report)[0].jainCount,12);
});
