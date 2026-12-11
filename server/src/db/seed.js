// Provision or explicitly recover the manager account; never touches orders or offices.
import {hashPassword} from '../lib/passwords.js';
import {User,nextId} from './models.js';

export async function seed(config){
 const email=(process.env.SEED_ADMIN_EMAIL||'admin@annapoorna.local').trim().toLowerCase();
 const password=process.env.SEED_ADMIN_PASSWORD;
 const resetRequested=process.env.SEED_ADMIN_RESET_PASSWORD==='true';
 if(!password||password.length<8)throw Error('Set SEED_ADMIN_PASSWORD to a private password of at least 8 characters before provisioning an admin.');
 if(resetRequested){
  if(password.length<12)throw Error('Admin password recovery requires SEED_ADMIN_PASSWORD of at least 12 characters.');
  if(process.env.SEED_ADMIN_RESET_CONFIRM_EMAIL?.trim().toLowerCase()!==email)
   throw Error('For admin password recovery, set SEED_ADMIN_RESET_CONFIRM_EMAIL to match SEED_ADMIN_EMAIL exactly.');
 }
 const existing=await User.findOne({email});
 if(existing){
  if(existing.role!=='admin')throw Error('Seed admin email already belongs to a different role. Recovery refused.');
  if(!resetRequested)return {id:existing._id,created:false,passwordReset:false};
  const passwordHash=await hashPassword(password,config.bcryptRounds);
  // Explicit operator action only. Keep the existing admin identity and role.
  await User.updateOne({_id:existing._id,role:'admin'},{$set:{passwordHash}});
  return {id:existing._id,created:false,passwordReset:true};
 }
 const created=await User.create({
  _id:await nextId('user'),name:process.env.SEED_ADMIN_NAME||'Annapoorna Manager',
  email,passwordHash:await hashPassword(password,config.bcryptRounds),role:'admin'
 });
 return {id:created._id,created:true,passwordReset:false};
}
