import mongoose from 'mongoose';
const {Schema,model}=mongoose;
export const KITCHEN_IDS=['kitchen-1','kitchen-2'];
export const Kitchen=model('Kitchen',new Schema({
 _id:{type:String,enum:KITCHEN_IDS},
 name:{type:String,required:true},
 active:{type:Boolean,default:true}
},{timestamps:true,versionKey:false}));
export const Office=model('Office',new Schema({
 _id:Number,
 name:{type:String,required:true,trim:true,unique:true},
 userId:{type:Number,required:true,unique:true},
 kitchenId:{type:String,required:true,enum:KITCHEN_IDS},
 active:{type:Boolean,default:true}
},{timestamps:true,versionKey:false}));
export const OfficeOrder=model('OfficeOrder',new Schema({
 _id:Number,
 officeId:{type:Number,required:true,index:true},
 userId:{type:Number,required:true},
 kitchenId:{type:String,required:true,enum:KITCHEN_IDS},
 serviceDate:{type:String,required:true,index:true},
 boxes:{type:Number,required:true,min:1,max:500},
 vegCount:{type:Number,min:0,max:500},
 nonVegCount:{type:Number,min:0,max:500},
 jainCount:{type:Number,min:0,max:500,default:0},
 notes:{type:String,default:''},
 status:{type:String,enum:['confirmed','cancelled'],default:'confirmed'},
 placedAt:{type:Date,required:true}
},{timestamps:true,versionKey:false}));
OfficeOrder.schema.index({officeId:1,serviceDate:1},{unique:true});
// The per-date write lock serializes capacity checks across all API instances.
// We still calculate confirmed totals from orders, including old database records.
export const DailyCapacityLock=model('DailyCapacityLock',new Schema({
 _id:{type:String,required:true},
 revision:{type:Number,default:0,required:true}
},{timestamps:true,versionKey:false}));
export const officeModels=[Kitchen,Office,OfficeOrder,DailyCapacityLock];
export async function ensureKitchens(){
  await Kitchen.bulkWrite(KITCHEN_IDS.map((id,i)=>({
   updateOne:{filter:{_id:id},update:{$setOnInsert:{name:'Kitchen '+(i+1),active:true}},upsert:true}
  })));
}
