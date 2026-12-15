// Client-brief loss assumptions are illustrative; 250 is now an enforced daily capacity.
export const DAILY_REFERENCE_BOXES=250;
export const ERROR_INTERVAL_DAYS=20;
export const BOXES_AFFECTED_PER_ERROR=15;
export const COST_PER_WASTED_BOX_INR=80;

export function businessContext(totalBoxes){
 const actual=Math.max(0,Number(totalBoxes)||0);
 return {
  dailyReference:DAILY_REFERENCE_BOXES,
  referenceDifference:actual-DAILY_REFERENCE_BOXES,
  referencePercent:Math.round(actual/DAILY_REFERENCE_BOXES*100),
  hypotheticalLossOnErrorDay:BOXES_AFFECTED_PER_ERROR*COST_PER_WASTED_BOX_INR,
  baselineErrorIntervalDays:ERROR_INTERVAL_DAYS,
  // This is the hypothetical average of error-day losses over a 20-day interval.
  hypotheticalAverageLossPerDay:BOXES_AFFECTED_PER_ERROR*COST_PER_WASTED_BOX_INR/ERROR_INTERVAL_DAYS
 };
}

function csvCell(value){
 const text=String(value??'');
 return '"'+text.replaceAll('"','""')+'"';
}
export function kitchenProductionCsv(report){
 const lines=[['Service date','Kitchen','Office','Veg boxes','Non-veg boxes','Jain boxes','Unclassified boxes','Total boxes']];
 for(const kitchen of report.kitchens){
  for(const order of kitchen.orders){
   const classified=Number.isInteger(order.vegCount)&&Number.isInteger(order.nonVegCount)&&order.vegCount+order.nonVegCount+(order.jainCount??0)===order.boxes;
   lines.push([report.serviceDate,kitchen.name,order.officeName,
    classified?order.vegCount:0,classified?order.nonVegCount:0,classified?(order.jainCount??0):0,classified?0:order.boxes,order.boxes]);
  }
  lines.push([report.serviceDate,kitchen.name,'KITCHEN TOTAL',kitchen.vegCount,kitchen.nonVegCount,kitchen.jainCount??0,kitchen.unclassifiedBoxes,kitchen.boxes]);
 }
 lines.push([report.serviceDate,'ALL KITCHENS','GRAND TOTAL',report.totalVeg,report.totalNonVeg,report.totalJain??0,report.totalUnclassified,report.totalBoxes]);
 return '\uFEFF'+lines.map(row=>row.map(csvCell).join(',')).join('\r\n')+'\r\n';
}
