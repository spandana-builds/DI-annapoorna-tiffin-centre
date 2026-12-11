// Explicitly opt-in demo data for local/staging use only. Never execute in production.
import {getConfig} from '../config.js';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {connectDb,disconnectDb} from './connection.js';
import {User,nextId} from './models.js';
import {Office,OfficeOrder} from './officeModels.js';
import {hashPassword} from '../lib/passwords.js';
import {validateReportDate,kitchenReport} from '../services/officeService.js';

export const DEMO_MANAGER_EMAIL='manager@annapoorna.demo';
// Six confirmed office orders total 250 boxes; Law college remains pending due to a 10:04 order.
export const DEMO_OFFICES=[
 {name:'Hebbal software office',email:'hebbal.office@annapoorna.demo',kitchenId:'kitchen-1',vegCount:40,nonVegCount:20,time:'09:12'},
 {name:'Saraswathipuram bank branch',email:'saraswathipuram.bank@annapoorna.demo',kitchenId:'kitchen-1',vegCount:15,nonVegCount:0,time:'09:58'},
 {name:'Law college office',email:'lawcollege.office@annapoorna.demo',kitchenId:'kitchen-2',vegCount:0,nonVegCount:10,time:'10:04'},
 {name:'Hospital admin',email:'hospital.admin@annapoorna.demo',kitchenId:'kitchen-2',vegCount:30,nonVegCount:0,time:'08:40'},
 {name:'Vijayanagar technology office',email:'vijayanagar.tech@annapoorna.demo',kitchenId:'kitchen-1',vegCount:48,nonVegCount:12,time:'09:24'},
 {name:'Mysuru industrial office',email:'industrial.office@annapoorna.demo',kitchenId:'kitchen-2',vegCount:25,nonVegCount:15,time:'09:36'},
 {name:'University administration',email:'university.admin@annapoorna.demo',kitchenId:'kitchen-2',vegCount:35,nonVegCount:10,time:'09:45'}
];
export const DEMO_KITCHENS=[
 {name:'Kitchen 1 staff',email:'kitchen1@annapoorna.demo',role:'kitchen',kitchenId:'kitchen-1'},
 {name:'Kitchen 2 staff',email:'kitchen2@annapoorna.demo',role:'kitchen',kitchenId:'kitchen-2'}
];

function istTime(date,time){
 const value=new Date(date+'T'+time+':00+05:30');
 if(Number.isNaN(value.getTime()))throw Error('Invalid demo timestamp');
 return value;
}
async function ensureAccount({name,email,role,kitchenId},passwordHash){
 const old=await User.findOne({email}).lean();
 if(old){
  if(old.role!==role||(role==='kitchen'&&old.kitchenId!==kitchenId))throw Error('Existing account conflicts with sample role or kitchen: '+email);
  return {user:old,created:false};
 }
 const user=await User.create({_id:await nextId('user'),name,email,role,...(kitchenId?{kitchenId}:{}),passwordHash});
 return {user,created:true};
}
async function ensureOffice(spec,user){
 const old=await Office.findOne({$or:[{name:spec.name},{userId:user._id}]}).lean();
 if(old){
  if(old.name!==spec.name||old.userId!==user._id||old.kitchenId!==spec.kitchenId)
   throw Error('Existing office assignment conflicts with demo record: '+spec.name);
  return old;
 }
 return Office.create({_id:await nextId('office'),name:spec.name,userId:user._id,kitchenId:spec.kitchenId,active:true});
}
export async function seedOfficeDemo(config,{date,password}){
 validateReportDate(date);
 if(config.nodeEnv==='production')throw Error('Demo seeding is disabled in production.');
 if(!password||password.length<8)throw Error('Set DEMO_PASSWORD (at least 8 characters) to run demo seeding.');
 const passwordHash=await hashPassword(password,config.bcryptRounds);
 const manager=await ensureAccount({name:'Annapoorna Office Manager',email:DEMO_MANAGER_EMAIL,role:'admin'},passwordHash);
 const accounts=[{name:'Manager',email:DEMO_MANAGER_EMAIL,created:manager.created}];
 for(const kitchen of DEMO_KITCHENS){
  const result=await ensureAccount(kitchen,passwordHash);
  accounts.push({name:kitchen.name,email:kitchen.email,created:result.created});
 }
 for(const spec of DEMO_OFFICES){
  const {user,created}=await ensureAccount({name:spec.name+' representative',email:spec.email,role:'customer'},passwordHash);
  accounts.push({name:spec.name,email:spec.email,created});
  const office=await ensureOffice(spec,user);
  // 10:04 is intentionally rejected, so no fake confirmed order is written.
  if(spec.time>='10:00')continue;
  if(await OfficeOrder.exists({officeId:office._id,serviceDate:date}))continue;
  await OfficeOrder.create({_id:await nextId('officeOrder'),officeId:office._id,userId:user._id,
   kitchenId:office.kitchenId,serviceDate:date,boxes:spec.vegCount+spec.nonVegCount,
   vegCount:spec.vegCount,nonVegCount:spec.nonVegCount,status:'confirmed',
   notes:'DEMO SAMPLE — fictional client brief',placedAt:istTime(date,spec.time)});
 }
 const report=await kitchenReport(date);
 return {accounts,report};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const config=getConfig();
 if(config.nodeEnv==='production'||process.env.ALLOW_DEMO_SEED!=='true'){
  console.error('Demo seeding blocked. Set ALLOW_DEMO_SEED=true on local/staging only, never production.');
  process.exitCode=1;
 }else{
  try{
   await connectDb(config);
   const date=validateReportDate(process.env.DEMO_SERVICE_DATE||'2026-12-10');
   const seeded=await seedOfficeDemo(config,{date,password:process.env.DEMO_PASSWORD});
   console.log('Demo accounts (new=true means password was set by this run):');
   for(const a of seeded.accounts)console.log(a.name+' | '+a.email+' | new='+a.created);
   console.log('Sample production totals:',JSON.stringify({
    date,totalVeg:seeded.report.totalVeg,totalNonVeg:seeded.report.totalNonVeg,
    totalBoxes:seeded.report.totalBoxes,kitchens:seeded.report.kitchens.map(k=>({name:k.name,veg:k.vegCount,nonVeg:k.nonVegCount,boxes:k.boxes}))
   }));
  }catch(e){console.error(e.message);process.exitCode=1}
  finally{await disconnectDb()}
 }
}
