// Provision a manager account only; no breakfast menu, retail carts or sample sales.
import {hashPassword} from '../lib/passwords.js';
import {User,nextId} from './models.js';

export async function seed(config){
 const email=(process.env.SEED_ADMIN_EMAIL||'admin@annapoorna.local').trim().toLowerCase();
 const password=process.env.SEED_ADMIN_PASSWORD;
 if(!password||password.length<8)throw Error('Set SEED_ADMIN_PASSWORD to a private password of at least 8 characters before provisioning an admin.');
 const existing=await User.findOne({email});
 if(existing){
  if(existing.role!=='admin')throw Error('Seed admin email already belongs to a different role.');
  return {id:existing._id,created:false};
 }
 const created=await User.create({
  _id:await nextId('user'),name:process.env.SEED_ADMIN_NAME||'Annapoorna Manager',
  email,passwordHash:await hashPassword(password,config.bcryptRounds),role:'admin'
 });
 return {id:created._id,created:true};
}
