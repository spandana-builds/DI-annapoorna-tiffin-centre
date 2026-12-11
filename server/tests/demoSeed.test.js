import {beforeAll,afterAll,beforeEach,describe,it,expect} from 'vitest';
import request from 'supertest';
import {appAt,bearer,initDb,closeDb,resetDatabase} from './helpers.js';
import {User} from '../src/db/models.js';
import {OfficeOrder} from '../src/db/officeModels.js';
import {seedOfficeDemo,DEMO_MANAGER_EMAIL,DEMO_OFFICES} from '../src/db/seed-office-demo.js';

beforeAll(initDb);
afterAll(closeDb);
beforeEach(resetDatabase);
const localConfig={nodeEnv:'development',bcryptRounds:4};

describe('safe seeded office demo and synchronized production reporting',()=>{
 it('creates office, manager and kitchen users and accepted orders exactly once',async()=>{
  const first=await seedOfficeDemo(localConfig,{date:'2026-12-10',password:'User@123'});
  expect(first.accounts).toHaveLength(10);
  expect(first.accounts.filter(a=>a.created)).toHaveLength(10);
  expect(first.report).toMatchObject({serviceDate:'2026-12-10',totalVeg:193,totalNonVeg:57,totalBoxes:250,totalOffices:6});
  expect(first.report.kitchens.map(k=>[k.vegCount,k.nonVegCount,k.boxes])).toEqual([[103,32,135],[90,25,115]]);
  expect(first.report.kitchens.flatMap(k=>k.orders.map(o=>o.officeName))).not.toContain('Law college office');
  expect(await OfficeOrder.countDocuments({serviceDate:'2026-12-10'})).toBe(6);
  const second=await seedOfficeDemo(localConfig,{date:'2026-12-10',password:'User@123'});
  expect(second.accounts.every(a=>a.created===false)).toBe(true);
  expect(await OfficeOrder.countDocuments({serviceDate:'2026-12-10'})).toBe(6);
  const manager=await User.findOne({email:DEMO_MANAGER_EMAIL}).lean();
  expect(manager.role).toBe('admin');
  expect(await User.countDocuments({email:{$in:DEMO_OFFICES.map(o=>o.email)}})).toBe(7);
 });
 it('keeps production and manager dashboard in sync with corrected office quantities',async()=>{
  await seedOfficeDemo(localConfig,{date:'2026-12-10',password:'User@123'});
  const app=appAt('2026-12-10T04:29:00.000Z'); // 09:59 IST
  const manager=await request(app).post('/api/auth/login').send({email:DEMO_MANAGER_EMAIL,password:'User@123'});
  const office=await request(app).post('/api/auth/login').send({email:'hebbal.office@annapoorna.demo',password:'User@123'});
  const kitchen=await request(app).post('/api/auth/login').send({email:'kitchen1@annapoorna.demo',password:'User@123'});
  expect(manager.status).toBe(200);expect(manager.body.user.role).toBe('admin');
  expect(office.status).toBe(200);
  expect(kitchen.status).toBe(200);expect(kitchen.body.user.kitchenId).toBe('kitchen-1');
  const rejected=await request(app).post('/api/offices/order').set(bearer(office.body.token)).send({vegCount:45,nonVegCount:20});
  expect(rejected.status).toBe(409);expect(rejected.body.error.code).toBe('CAPACITY_EXCEEDED');
  const updated=await request(app).post('/api/offices/order').set(bearer(office.body.token)).send({vegCount:35,nonVegCount:20});
  expect(updated.status).toBe(200);expect(updated.body.updated).toBe(true);
  const dashboard=await request(app).get('/api/admin/kitchen-counts?date=2026-12-10').set(bearer(manager.body.token));
  expect(dashboard.status).toBe(200);
  expect(dashboard.body.report).toMatchObject({totalVeg:188,totalNonVeg:57,totalBoxes:245,totalOffices:6});
  const prep=await request(app).get('/api/kitchen/production?date=2026-12-10').set(bearer(kitchen.body.token));
  expect(prep.status).toBe(200);
  expect(prep.body.kitchen).toMatchObject({vegCount:98,nonVegCount:32,boxes:130,offices:3});
  expect(await OfficeOrder.countDocuments({serviceDate:'2026-12-10'})).toBe(6);
 });
 it('rejects enabling demo account creation in production configuration',async()=>{
  await expect(seedOfficeDemo({nodeEnv:'production',bcryptRounds:4},{date:'2026-12-10',password:'User@123'})).rejects.toThrow(/production/i);
  expect(await User.countDocuments({email:DEMO_MANAGER_EMAIL})).toBe(0);
 });
});
