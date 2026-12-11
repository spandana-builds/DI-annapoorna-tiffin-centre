import mongoose from 'mongoose';
const { Schema, model }=mongoose;
export const Counter=model('Counter',new Schema({_id:String,seq:{type:Number,default:0}}));
export async function nextId(name,session){const x=await Counter.findOneAndUpdate({_id:name},{$inc:{seq:1}},{upsert:true,new:true,session});return x.seq;}
export const User=model('User',new Schema({_id:Number,name:{type:String,required:true},email:{type:String,required:true,unique:true,lowercase:true},passwordHash:{type:String,required:true},phone:{type:String,default:null},role:{type:String,enum:['customer','admin'],default:'customer'}},{timestamps:true,versionKey:false}));
export const MenuItem=model('MenuItem',new Schema({_id:Number,name:String,description:String,price:String,imageUrl:String,category:{type:String,index:true},dietaryType:{type:String,enum:['veg','non-veg','unspecified'],default:'unspecified',index:true},isAvailable:{type:Boolean,default:true,index:true}},{timestamps:true,versionKey:false}));
const line=new Schema({menuItemId:Number,quantity:{type:Number,min:1,max:20}},{_id:false});
export const Cart=model('Cart',new Schema({userId:{type:Number,unique:true,required:true},items:[line],revision:{type:Number,default:0}},{timestamps:true,versionKey:false}));
const orderLine=new Schema({id:Number,menuItemId:Number,name:String,unitPrice:String,quantity:Number,lineTotal:String},{_id:false});
export const Order=model('Order',new Schema({_id:Number,userId:{type:Number,index:true},orderNumber:{type:String,unique:true},checkoutKey:{type:String,unique:true},status:{type:String,enum:['placed','confirmed','preparing','ready','delivered','cancelled'],default:'placed',index:true},serviceDate:{type:String,index:true},subtotal:String,total:String,notes:String,placedAt:{type:Date,default:Date.now,index:true},items:[orderLine]},{timestamps:{createdAt:false,updatedAt:true},versionKey:false}));
export const allModels=[Counter,User,MenuItem,Cart,Order];