import mongoose from 'mongoose';
const {Schema,model}=mongoose;
export const Counter=model('Counter',new Schema({_id:String,seq:{type:Number,default:0}}));
export async function nextId(name,session){
 const result=await Counter.findOneAndUpdate({_id:name},{$inc:{seq:1}},{upsert:true,new:true,session});
 return result.seq;
}
export const User=model('User',new Schema({
 _id:Number,
 name:{type:String,required:true},
 email:{type:String,required:true,unique:true,lowercase:true},
 passwordHash:{type:String,required:true},
 phone:{type:String,default:null},
 // Office name provided during signup; manager approves the actual assignment.
 officeName:{type:String,trim:true,maxlength:120,default:null},
 // 'customer' is the legacy database value for an office representative.
 role:{type:String,enum:['customer','admin','kitchen'],default:'customer'},
 kitchenId:{type:String,enum:['kitchen-1','kitchen-2'],default:undefined}
},{timestamps:true,versionKey:false}));
export const allModels=[Counter,User];
