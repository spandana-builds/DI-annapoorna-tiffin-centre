import request from 'supertest';
import {MongoMemoryReplSet} from 'mongodb-memory-server';
import {createApp} from '../src/app.js';
import {getConfig} from '../src/config.js';
import {connectDb,disconnectDb} from '../src/db/connection.js';
import {Counter,User,nextId} from '../src/db/models.js';
import {hashPassword} from '../src/lib/passwords.js';
import {Office,OfficeOrder,DailyCapacityLock} from '../src/db/officeModels.js';

let mongo,config;
export const OPEN_MORNING='2026-12-10T04:00:00.000Z';
export const BEFORE_CUTOFF='2026-12-10T04:29:59.000Z';
export const AT_CUTOFF='2026-12-10T04:30:00.000Z';
export const AFTER_CUTOFF='2026-12-10T05:30:00.000Z';
export async function initDb(){
 mongo=await MongoMemoryReplSet.create({replSet:{count:1}});
 process.env.MONGODB_URI=mongo.getUri('annapoorna_test');
 config=getConfig();
 await connectDb(config);
}
export async function closeDb(){await disconnectDb();if(mongo)await mongo.stop();mongo=null}
export function appAt(date){return createApp({config,now:()=>new Date(date)})}
export async function resetDatabase(){
 await Promise.all([Counter.deleteMany({}),User.deleteMany({}),Office.deleteMany({}),OfficeOrder.deleteMany({}),DailyCapacityLock.deleteMany({})]);
 await User.create({_id:await nextId('user'),name:'Annapoorna Admin',email:'admin@annapoorna.local',
  passwordHash:await hashPassword('Admin@12345',config.bcryptRounds),role:'admin'});
}
export function bearer(t){return {Authorization:'Bearer '+t}}
export async function registerCustomer(app,overrides={}){
 const body={name:'Meera Rao',officeName:'Mysuru Sample Office',email:'meera.'+Date.now()+'-'+Math.random().toString(16).slice(2)+'@example.com',
  password:'Customer@123',phone:'9845012345',...overrides};
 return {response:await request(app).post('/api/auth/register').send(body),credentials:body};
}
export async function loginAdmin(app){
 return request(app).post('/api/auth/login').send({email:'admin@annapoorna.local',password:'Admin@12345'});
}
