import {DAILY_REFERENCE_BOXES} from './operationsMetrics.js';

// 250 is the client's usual DAILY service volume across both kitchens.
// The brief does not provide per-kitchen capacity or a hard order limit.
export function dailyProductionPlan(report){
 const kitchens=(report?.kitchens||[]).map(k=>({
  id:k.id,name:k.name,boxes:k.boxes,veg:k.vegCount,nonVeg:k.nonVegCount,
  unclassified:k.unclassifiedBoxes||0,offices:k.offices,
  share:report.totalBoxes>0?Math.round(k.boxes/report.totalBoxes*100):0
 }));
 const total=report?.totalBoxes||0;
 return {
  reference:DAILY_REFERENCE_BOXES,
  total,
  remaining:Math.max(0,DAILY_REFERENCE_BOXES-total),
  aboveReference:Math.max(0,total-DAILY_REFERENCE_BOXES),
  referencePercent:Math.round(total/DAILY_REFERENCE_BOXES*100),
  progress:Math.min(100,total/DAILY_REFERENCE_BOXES*100),
  kitchens
 };
}
