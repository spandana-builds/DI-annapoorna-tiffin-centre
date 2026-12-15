import mongoose from 'mongoose';
import {evaluateOrderWindow} from '../lib/cutoff.js';
import {HttpError} from '../lib/errors.js';
import {Office,OfficeOrder,Kitchen,KITCHEN_IDS,DailyCapacityLock} from '../db/officeModels.js';
import {User,nextId} from '../db/models.js';

function viewOffice(o,u){return {id:o._id,name:o.name,customerEmail:u?.email||null,kitchenId:o.kitchenId,active:o.active};}
function viewOrder(o){return {id:o._id,officeId:o.officeId,userId:o.userId,kitchenId:o.kitchenId,serviceDate:o.serviceDate,boxes:o.boxes,vegCount:o.vegCount??null,nonVegCount:o.nonVegCount??null,jainCount:o.jainCount??0,notes:o.notes||'',status:o.status,placedAt:o.placedAt,updatedAt:o.updatedAt};}
function ordering(now,config){return evaluateOrderWindow(now(),{timeZone:config.businessTimezone,cutoff:config.orderCutoffTime});}
async function assignedOffice(userId){
 const office=await Office.findOne({userId,active:true}).lean();
 if(!office)throw new HttpError(403,'No office is assigned to this account. Ask an admin to assign an office.',null,'OFFICE_REQUIRED');
 return office;
}
export const DAILY_BOX_CAPACITY=250;

// Use actual confirmed orders rather than a separately-maintained total so
// previously seeded and legacy orders count toward the same capacity.
async function confirmedBoxes(date,session){
 const orders=OfficeOrder.find({serviceDate:date,status:{$ne:'cancelled'}});
 if(session)orders.session(session);
 const records=await orders.select('boxes').lean();
 return records.reduce((sum,o)=>sum+o.boxes,0);
}
export async function getMyOffice(userId,now,config){
 const office=await Office.findOne({userId,active:true}).lean();
 const window=ordering(now,config);
 const pendingUser=office?null:await User.findById(userId).select('officeName').lean();
 const [currentOrder,total]=await Promise.all([
  office?OfficeOrder.findOne({officeId:office._id,serviceDate:window.businessDate}).lean():null,
  confirmedBoxes(window.businessDate)
 ]);
 return {office:office?{id:office._id,name:office.name,kitchenId:office.kitchenId}:null,
  currentOrder:currentOrder?viewOrder(currentOrder):null,window,
  pendingOfficeName:office?null:(pendingUser?.officeName||null),
  capacity:{limit:DAILY_BOX_CAPACITY,confirmed:total,available:Math.max(0,DAILY_BOX_CAPACITY-total)}};
}
export async function submitOfficeOrder(userId,input,now,config){
 const office=await assignedOffice(userId);
 const firstWindow=ordering(now,config);
 if(!firstWindow.open)throw new HttpError(422,firstWindow.message,{nextAvailableDate:firstWindow.nextAvailableDate,cutoff:firstWindow.cutoff},'ORDERING_CLOSED');
 const serviceDate=firstWindow.orderingForDate;
 const requested=input.vegCount+input.nonVegCount+(input.jainCount??0);
 const session=await mongoose.startSession();
 let saved;
 try{
  // A single write-locked document per service date makes concurrent checks
  // conflict and retry rather than allowing two requests to book the last slots.
  await session.withTransaction(async()=>{
   const window=ordering(now,config);
   if(!window.open||window.businessDate!==serviceDate)
    throw new HttpError(422,window.message,{nextAvailableDate:window.nextAvailableDate,cutoff:window.cutoff},'ORDERING_CLOSED');
   await DailyCapacityLock.findOneAndUpdate(
    {_id:serviceDate},{$inc:{revision:1}},
    {upsert:true,new:true,session,runValidators:true}
   );
   const current=await OfficeOrder.findOne({officeId:office._id,serviceDate}).session(session).lean();
   const total=await confirmedBoxes(serviceDate,session);
   const previous=current&&current.status!=='cancelled'?current.boxes:0;
   const available=Math.max(0,DAILY_BOX_CAPACITY-total+previous);
   if(total-previous+requested>DAILY_BOX_CAPACITY)
    throw new HttpError(409,`Only ${available} lunch boxes are available for today. Reduce your order quantity or contact the manager.`,
     {limit:DAILY_BOX_CAPACITY,confirmed:total,available,requested},'CAPACITY_EXCEEDED');
   const attributes={userId,vegCount:input.vegCount,nonVegCount:input.nonVegCount,jainCount:input.jainCount??0,boxes:requested,
    notes:input.notes??'',status:'confirmed',placedAt:now()};
   const value=await OfficeOrder.findOneAndUpdate(
    {officeId:office._id,serviceDate},
    {$set:attributes,$setOnInsert:{_id:await nextId('officeOrder',session),officeId:office._id,serviceDate,kitchenId:office.kitchenId}},
    {upsert:true,new:true,runValidators:true,session}
   ).lean();
   // Never accept an order that completes after the 10:00 AM IST cutoff.
   const finalWindow=ordering(now,config);
   if(!finalWindow.open||finalWindow.businessDate!==serviceDate)
    throw new HttpError(422,finalWindow.message,{nextAvailableDate:finalWindow.nextAvailableDate,cutoff:finalWindow.cutoff},'ORDERING_CLOSED');
   saved={order:viewOrder(value),window:finalWindow,updated:Boolean(current)};
  });
  return saved;
 }catch(err){
  if(err instanceof HttpError)throw err;
  if(err.code===11000||err.hasErrorLabel?.('TransientTransactionError'))
   throw new HttpError(409,'Orders are being updated concurrently. Please try again.',null,'CONFLICT');
  throw err;
 }finally{await session.endSession();}
}
export async function listOffices(){
 const offices=await Office.find().sort({name:1}).lean();
 const users=await User.find({_id:{$in:offices.map(o=>o.userId)}}).lean();
 const map=new Map(users.map(u=>[u._id,u]));
 return offices.map(o=>viewOffice(o,map.get(o.userId)));
}
// Managers approve the office name and contact already captured at registration.
// The request supplies only the kitchen; never trust a client-supplied name/email.
export async function approveOfficeRegistration(userId,kitchenId){
 if(!KITCHEN_IDS.includes(kitchenId))
  throw new HttpError(400,'Invalid kitchen',null,'INVALID_INPUT');
 const user=await User.findOne({_id:userId,role:'customer'}).lean();
 if(!user)throw new HttpError(404,'Pending representative not found',null,'NOT_FOUND');
 const officeName=user.officeName?.trim();
 if(!officeName||officeName.length<2)
  throw new HttpError(422,'This account was registered before office names were collected. The representative must provide their office name before approval.',null,'OFFICE_NAME_REQUIRED');
 if(await Office.exists({userId:user._id}))
  throw new HttpError(409,'This representative already has an office assignment',null,'ALREADY_ASSIGNED');
 try{
  const office=await Office.create({_id:await nextId('office'),name:officeName,userId:user._id,kitchenId,active:true});
  return viewOffice(office,user);
 }catch(err){
  if(err.code===11000)
   throw new HttpError(409,'This office name or representative is already assigned. Review the registered offices.',null,'CONFLICT');
  throw err;
 }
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
 const summary=kitchens.map(k=>({id:k._id,name:k.name,boxes:0,vegCount:0,nonVegCount:0,jainCount:0,unclassifiedBoxes:0,offices:0,orders:[]}));
 const kitchenMap=new Map(summary.map(k=>[k.id,k]));
 for(const o of orders){
   if(o.status==='cancelled')continue;
   const kitchen=kitchenMap.get(o.kitchenId);
   if(!kitchen)continue;
   kitchen.boxes+=o.boxes;
   if(Number.isInteger(o.vegCount)&&Number.isInteger(o.nonVegCount)&&Number.isInteger(o.jainCount??0)&&o.vegCount+o.nonVegCount+(o.jainCount??0)===o.boxes){
     kitchen.vegCount+=o.vegCount;
     kitchen.nonVegCount+=o.nonVegCount;
     kitchen.jainCount+=o.jainCount??0;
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
   totalJain:summary.reduce((sum,k)=>sum+k.jainCount,0),
   totalUnclassified:summary.reduce((sum,k)=>sum+k.unclassifiedBoxes,0),
   totalOffices:summary.reduce((sum,k)=>sum+k.offices,0),kitchens:summary};
}
export function validateReportDate(value){
 const date=new Date(String(value)+'T00:00:00Z');
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value)||Number.isNaN(date.getTime())||date.toISOString().slice(0,10)!==value)
  throw new HttpError(400,'Provide a valid YYYY-MM-DD service date',null,'INVALID_INPUT');
 return value;
}
