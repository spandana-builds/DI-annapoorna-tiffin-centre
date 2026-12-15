// Build an accurate company-wise manager view from registered offices and saved
// confirmed kitchen orders. Never add unsubmitted offices to production totals.
export function companyOrderRows(offices=[],report){
 if(!report)return [];
 const saved=new Map();
 for(const kitchen of report.kitchens||[]){
  for(const order of kitchen.orders||[]){
   saved.set(order.officeId,{
    id:order.officeId,
    name:order.officeName,
    kitchenId:kitchen.id,
    kitchenName:kitchen.name,
    vegCount:order.vegCount,
    nonVegCount:order.nonVegCount,
    jainCount:order.vegCount==null||order.nonVegCount==null?null:(order.jainCount??0),
    boxes:order.boxes,
    notes:order.notes||'',
    placedAt:order.placedAt||null,
    updatedAt:order.updatedAt||null,
    state:order.vegCount==null||order.nonVegCount==null?'unclassified':'confirmed',
    registered:true
   });
  }
 }
 const rows=offices.map(office=>{
  const found=saved.get(office.id);
  if(found){
   saved.delete(office.id);
   return {...found,name:office.name,registered:true,active:office.active!==false,
    email:office.customerEmail||''};
  }
  return {id:office.id,name:office.name,kitchenId:office.kitchenId,
   kitchenName:(report.kitchens||[]).find(k=>k.id===office.kitchenId)?.name||office.kitchenId,
   vegCount:null,nonVegCount:null,jainCount:null,boxes:0,notes:'',placedAt:null,updatedAt:null,
   state:office.active===false?'inactive':'pending',registered:true,active:office.active!==false,
   email:office.customerEmail||''};
 });
 for(const order of saved.values()){
  rows.push({...order,registered:false,active:false,email:''});
 }
 return rows.sort((a,b)=>{
  const priority={unclassified:0,pending:1,confirmed:2,inactive:3};
  return (priority[a.state]-priority[b.state])||a.name.localeCompare(b.name);
 });
}
export function companyOrderSummary(rows){
 const active=rows.filter(row=>row.active);
 return {
  registered:active.length,
  ordered:active.filter(row=>row.state==='confirmed'||row.state==='unclassified').length,
  pending:active.filter(row=>row.state==='pending').length,
  unclassified:rows.filter(row=>row.state==='unclassified').length
 };
}
export function filterCompanyOrders(rows,{search='',kitchen='all',status='all'}={}){
 const term=search.trim().toLocaleLowerCase();
 return rows.filter(row=>
  (!term||[row.name,row.email,row.kitchenName].join(' ').toLocaleLowerCase().includes(term))&&
  (kitchen==='all'||row.kitchenId===kitchen)&&
  (status==='all'||(status==='ordered'?(row.state==='confirmed'||row.state==='unclassified'):row.state===status))
 );
}
