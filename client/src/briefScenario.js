// Read-only example from the client brief. Never written to the production database.
// Kitchen choices are illustrative because the brief doesn't specify kitchen assignments.
export const sampleOfficeOrders=Object.freeze([
 {office:'Hebbal software office',vegCount:40,nonVegCount:20,time:'09:12',kitchenId:'kitchen-1'},
 {office:'Saraswathipuram bank branch',vegCount:15,nonVegCount:0,time:'09:58',kitchenId:'kitchen-1'},
 {office:'Law college office',vegCount:0,nonVegCount:10,time:'10:04',kitchenId:'kitchen-2'},
 {office:'Hospital admin',vegCount:30,nonVegCount:0,time:'08:40',kitchenId:'kitchen-2'}
]);

export function calculateSampleScenario(orders=sampleOfficeOrders,cutoff='10:00'){
 const toMinutes=time=>{const [h,m]=time.split(':').map(Number);return h*60+m;};
 const cutoffMinutes=toMinutes(cutoff);
 const kitchens=['kitchen-1','kitchen-2'].map((id,i)=>({id,name:'Kitchen '+(i+1),vegCount:0,nonVegCount:0,boxes:0}));
 const rows=orders.map(order=>{
  const accepted=toMinutes(order.time)<cutoffMinutes;
  const boxes=order.vegCount+order.nonVegCount;
  if(accepted){
   const kitchen=kitchens.find(k=>k.id===order.kitchenId);
   if(kitchen){kitchen.vegCount+=order.vegCount;kitchen.nonVegCount+=order.nonVegCount;kitchen.boxes+=boxes;}
  }
  return {...order,boxes,accepted};
 });
 return {rows,kitchens,totalVeg:kitchens.reduce((n,k)=>n+k.vegCount,0),
  totalNonVeg:kitchens.reduce((n,k)=>n+k.nonVegCount,0),
  totalBoxes:kitchens.reduce((n,k)=>n+k.boxes,0),
  acceptedOrders:rows.filter(r=>r.accepted).length,
  rejectedOrders:rows.filter(r=>!r.accepted).length,cutoff};
}
