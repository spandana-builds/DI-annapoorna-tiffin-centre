import {evaluateOrderWindow} from '../lib/cutoff.js';
import {HttpError} from '../lib/errors.js';
import {Office,OfficeOrder,Kitchen,KITCHEN_IDS} from '../db/officeModels.js';
import {User,nextId} from '../db/models.js';

function viewOffice(o,u){return {id:o._id,name:o.name,customerEmail:u?.email||null,kitchenId:o.kitchenId,active:o.active};}
function viewOrder(o){return {id:o._id,officeId:o.officeId,userId:o.userId,kitchenId:o.kitchenId,serviceDate:o.serviceDate,boxes:o.boxes,vegCount:o.vegCount??null,nonVegCount:o.nonVegCount??null,notes:o.notes||'',status:o.status,placedAt:o.placedAt,updatedAt:o.updatedAt};}
function ordering(now,config){return evaluateOrderWindow(now(),{timeZone:config.businessTimezone,cutoff:config.orderCutoffTime});}
async function assignedOffice(userId){
 const office=await Office.findOne({userId,active:true}).lean();
 if(!office)throw new HttpError(403,'No office is assigned to this account. Ask an admin to assign an office.',null,'OFFICE_REQUIRED');
 return office;
}
export async function getMyOffice(userId,now,config){
 const office=await Office.findOne({userId,active:true}).lean();
 const window=ordering(now,config);
 const currentOrder=office?await OfficeOrder.findOne({officeId:office._id,serviceDate:window.businessDate}).lean():null;
 return {office:office?{id:office._id,name:office.name,kitchenId:office.kitchenId}:null,
   currentOrder:currentOrder?viewOrder(currentOrder):null,window};
}
export async function submitOfficeOrder(userId,input,now,config){
 const office=await assignedOffice(userId);
 let window=ordering(now,config);
 if(!window.open)throw new HttpError(422,window.message,{nextAvailableDate:window.nextAvailableDate,cutoff:window.cutoff},'ORDERING_CLOSED');
 const serviceDate=window.orderingForDate;
 const current=await OfficeOrder.findOne({officeId:office._id,serviceDate}).lean();
 window=ordering(now,config);
 if(!window.open||window.businessDate!==serviceDate)throw new HttpError(422,window.message,{nextAvailableDate:window.nextAvailableDate,cutoff:window.cutoff},'ORDERING_CLOSED');
 const attributes={userId,vegCount:input.vegCount,nonVegCount:input.nonVegCount,boxes:input.vegCount+input.nonVegCount,notes:input.notes??'',status:'confirmed',placedAt:now()};
 try{
   const value=await OfficeOrder.findOneAndUpdate(
     {officeId:office._id,serviceDate},
     {$set:attributes,$setOnInsert:{_id:await nextId('officeOrder'),officeId:office._id,serviceDate,kitchenId:office.kitchenId}},
     {upsert:true,new:true,runValidators:true}
   ).lean();
   // A repeated submission replaces the day's count; it never adds a second record.
   // Existing orders retain their kitchen allocation even after office reassignment.
   window=ordering(now,config);
   return {order:viewOrder(value),window,updated:Boolean(current)};
 }catch(err){
   if(err.code===11000)throw new HttpError(409,'Order was updated concurrently; reload and retry',null,'CONFLICT');
   throw err;
 }
}
export async function listOffices(){
 const offices=await Office.find().sort({name:1}).lean();
 const users=await User.find({_id:{$in:offices.map(o=>o.userId)}}).lean();
 const map=new Map(users.map(u=>[u._id,u]));
 return offices.map(o=>viewOffice(o,map.get(o.userId)));
}
export async function saveOffice(input,id){
 if(!KITCHEN_IDS.includes(input.kitchenId))throw new HttpError(400,'Invalid kitchen',null,'INVALID_INPUT');
 const user=await User.findOne({email:input.customerEmail.toLowerCase(),role:'customer'}).lean();
 if(!user)throw new HttpError(404,'Register the office representative account before assigning this office',null,'CUSTOMER_NOT_FOUND');
 const existing=id?await Office.findById(id):null;
 if(id&&!existing)throw new HttpError(404,'Office not found',null,'NOT_FOUND');
 const owner=await Office.findOne({userId:user._id,...(id?{_id:{$ne:id}}:{})}).lean();
 if(owner)throw new HttpError(409,'This customer is already assigned to another office',null,'CONFLICT');
 try{
   const office=id
    ?await Office.findByIdAndUpdate(id,{$set:{name:input.name,userId:user._id,kitchenId:input.kitchenId,active:input.active!==false}},{new:true,runValidators:true})
    :await Office.create({_id:await nextId('office'),name:input.name,userId:user._id,kitchenId:input.kitchenId,active:input.active!==false});
   return viewOffice(office,user);
 }catch(err){
   if(err.code===11000)throw new HttpError(409,'Office name or account is already assigned',null,'CONFLICT');
   throw err;
 }
}
export async function listKitchens(){return Kitchen.find().sort({_id:1}).lean();}
export async function kitchenReport(date){
 const offices=await Office.find().lean();
 const officeMap=new Map(offices.map(o=>[o._id,o]));
 const [kitchens,orders]=await Promise.all([listKitchens(),OfficeOrder.find({serviceDate:date}).lean()]);
 const summary=kitchens.map(k=>({id:k._id,name:k.name,boxes:0,vegCount:0,nonVegCount:0,unclassifiedBoxes:0,offices:0,orders:[]}));
 const kitchenMap=new Map(summary.map(k=>[k.id,k]));
 for(const o of orders){
   if(o.status==='cancelled')continue;
   const kitchen=kitchenMap.get(o.kitchenId);
   if(!kitchen)continue;
   kitchen.boxes+=o.boxes;
   if(Number.isInteger(o.vegCount)&&Number.isInteger(o.nonVegCount)&&o.vegCount+o.nonVegCount===o.boxes){
     kitchen.vegCount+=o.vegCount;
     kitchen.nonVegCount+=o.nonVegCount;
   }else{
     // Older records have only a total. Never guess a dietary classification.
     kitchen.unclassifiedBoxes+=o.boxes;
   }
   kitchen.offices+=1;
   kitchen.orders.push({...viewOrder(o),officeName:officeMap.get(o.officeId)?.name||'Office '+o.officeId});
 }
 const confirmed=orders.filter(o=>o.status!=='cancelled'&&kitchenMap.has(o.kitchenId));
 const latest=confirmed.reduce((value,o)=>{
  const change=new Date(o.updatedAt||o.placedAt).getTime();
  return Number.isFinite(change)?Math.max(value,change):value;
 },0);
 return {serviceDate:date,lastOrderUpdate:latest?new Date(latest).toISOString():null,totalBoxes:summary.reduce((sum,k)=>sum+k.boxes,0),
   totalVeg:summary.reduce((sum,k)=>sum+k.vegCount,0),
   totalNonVeg:summary.reduce((sum,k)=>sum+k.nonVegCount,0),
   totalUnclassified:summary.reduce((sum,k)=>sum+k.unclassifiedBoxes,0),
   totalOffices:summary.reduce((sum,k)=>sum+k.offices,0),kitchens:summary};
}
export function validateReportDate(value){
 const date=new Date(String(value)+'T00:00:00Z');
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value)||Number.isNaN(date.getTime())||date.toISOString().slice(0,10)!==value)
  throw new HttpError(400,'Provide a valid YYYY-MM-DD service date',null,'INVALID_INPUT');
 return value;
}
