// One-kitchen handoff summary. Uses only confirmed data from the authenticated report.
export function kitchenHandoffText(serviceDate,kitchen){
 const lines=[
  'ANNAPOORNA TIFFIN CENTRE — KITCHEN PRODUCTION',
  'Service date: '+serviceDate,
  'Kitchen: '+kitchen.name,
  'Veg lunch boxes: '+kitchen.vegCount,
  'Non-veg lunch boxes: '+kitchen.nonVegCount,
  'Jain lunch boxes: '+(kitchen.jainCount??0)
 ];
 if(kitchen.unclassifiedBoxes>0)lines.push('Unclassified boxes: '+kitchen.unclassifiedBoxes);
 lines.push('TOTAL BOXES: '+kitchen.boxes,'Offices: '+kitchen.offices,'OFFICE BREAKDOWN');
 for(const order of kitchen.orders){
  const classified=Number.isInteger(order.vegCount)&&Number.isInteger(order.nonVegCount)&&order.vegCount+order.nonVegCount+(order.jainCount??0)===order.boxes;
  lines.push('- '+order.officeName+': '+(classified?order.vegCount+' veg, '+order.nonVegCount+' non-veg, '+(order.jainCount??0)+' Jain':order.boxes+' unclassified')+' ('+order.boxes+' total)');
 }
 if(kitchen.orders.length===0)lines.push('- No confirmed office orders');
 lines.push('Generated from confirmed office counts. Check the service date before preparing boxes.');
 return lines.join('\n');
}
