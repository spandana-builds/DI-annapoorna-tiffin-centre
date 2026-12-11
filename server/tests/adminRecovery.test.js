import {beforeAll,afterAll,beforeEach,describe,it,expect} from 'vitest';
import request from 'supertest';
import {appAt,initDb,closeDb,resetDatabase} from './helpers.js';
import {User} from '../src/db/models.js';
import {seed} from '../src/db/seed.js';

beforeAll(initDb);
afterAll(closeDb);
beforeEach(resetDatabase);
const envKeys=['SEED_ADMIN_EMAIL','SEED_ADMIN_PASSWORD','SEED_ADMIN_RESET_PASSWORD','SEED_ADMIN_RESET_CONFIRM_EMAIL'];
async function withSeedEnv(values,fn){
 const original=Object.fromEntries(envKeys.map(k=>[k,process.env[k]]));
 try{
  for(const k of envKeys){if(values[k]===undefined)delete process.env[k];else process.env[k]=values[k];}
  return await fn();
 }finally{
  for(const k of envKeys){if(original[k]===undefined)delete process.env[k];else process.env[k]=original[k];}
 }
}
const account='admin@annapoorna.local';
const newPassword='NewStrongManagerPassword#2026';
const cfg={bcryptRounds:4};

describe('explicit admin password recovery',()=>{
 it('does not change an existing password during ordinary seeding',async()=>{
  await withSeedEnv({SEED_ADMIN_EMAIL:account,SEED_ADMIN_PASSWORD:newPassword},async()=>{
   const result=await seed(cfg);
   expect(result).toMatchObject({created:false,passwordReset:false});
  });
  const oldLogin=await request(appAt('2026-12-10T04:00:00Z')).post('/api/auth/login').send({email:account,password:'Admin@12345'});
  const changedLogin=await request(appAt('2026-12-10T04:00:00Z')).post('/api/auth/login').send({email:account,password:newPassword});
  expect(oldLogin.status).toBe(200);
  expect(changedLogin.status).toBe(401);
 });
 it('recovers existing admin only with an explicit matching email confirmation',async()=>{
  await withSeedEnv({SEED_ADMIN_EMAIL:account,SEED_ADMIN_PASSWORD:newPassword,SEED_ADMIN_RESET_PASSWORD:'true',SEED_ADMIN_RESET_CONFIRM_EMAIL:account},async()=>{
   const result=await seed(cfg);
   expect(result).toMatchObject({created:false,passwordReset:true});
  });
  const app=appAt('2026-12-10T04:00:00Z');
  const oldLogin=await request(app).post('/api/auth/login').send({email:account,password:'Admin@12345'});
  const newLogin=await request(app).post('/api/auth/login').send({email:account,password:newPassword});
  expect(oldLogin.status).toBe(401);
  expect(newLogin.status).toBe(200);
  expect(newLogin.body.user.role).toBe('admin');
  expect(await User.countDocuments()).toBe(1);
 });
 it('refuses an unconfirmed password reset',async()=>{
  await withSeedEnv({SEED_ADMIN_EMAIL:account,SEED_ADMIN_PASSWORD:newPassword,SEED_ADMIN_RESET_PASSWORD:'true',SEED_ADMIN_RESET_CONFIRM_EMAIL:'other@example.com'},async()=>{
   await expect(seed(cfg)).rejects.toThrow(/match/);
  });
 });
 it('refuses resetting an account that is not an admin',async()=>{
  await User.updateOne({email:account},{$set:{role:'customer'}});
  await withSeedEnv({SEED_ADMIN_EMAIL:account,SEED_ADMIN_PASSWORD:newPassword,SEED_ADMIN_RESET_PASSWORD:'true',SEED_ADMIN_RESET_CONFIRM_EMAIL:account},async()=>{
   await expect(seed(cfg)).rejects.toThrow(/different role/);
  });
 });
 it('refuses short passwords during privileged reset',async()=>{
  await withSeedEnv({SEED_ADMIN_EMAIL:account,SEED_ADMIN_PASSWORD:'TooShort1',SEED_ADMIN_RESET_PASSWORD:'true',SEED_ADMIN_RESET_CONFIRM_EMAIL:account},async()=>{
   await expect(seed(cfg)).rejects.toThrow(/at least 12/);
  });
 });
});
