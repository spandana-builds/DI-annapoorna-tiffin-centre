import {beforeAll,afterAll,beforeEach,describe,it,expect} from 'vitest';
import request from 'supertest';
import {appAt,bearer,BEFORE_CUTOFF,AT_CUTOFF,closeDb,initDb,loginAdmin,registerCustomer,resetDatabase} from './helpers.js';
import {OfficeOrder} from '../src/db/officeModels.js';
import {nextId} from '../src/db/models.js';
beforeAll(initDb);afterAll(closeDb);beforeEach(resetDatabase);
async function setup(app,name,kitchenId){
 const {response,credentials}=await registerCustomer(app);
 expect(response.status).toBe(201);
 const admin=await loginAdmin(app);expect(admin.status).toBe(200);
 const created=await request(app).post('/api/admin/offices').set(bearer(admin.body.token))
 .send({name,customerEmail:credentials.email,kitchenId});
 expect(created.status).toBe(201);
 return {user:bearer(response.body.token),admin:bearer(admin.body.token),office:created.body.office};
}
describe('office daily box orders',()=>{
 it('assigns offices to kitchens and counts boxes exactly',async()=>{
  const app=appAt(BEFORE_CUTOFF);
  const a=await setup(app,'Office A','kitchen-1');
  const b=await setup(app,'Office B','kitchen-2');
  expect((await request(app).post('/api/offices/order').set(a.user).send({vegCount:90,nonVegCount:30})).status).toBe(200);
  expect((await request(app).post('/api/offices/order').set(b.user).send({vegCount:30,nonVegCount:50})).status).toBe(200);
  const report=(await request(app).get('/api/admin/kitchen-counts').set(a.admin)).body.report;
  expect(report.totalBoxes).toBe(200);
  expect(report.totalOffices).toBe(2);
  expect(report.kitchens.map(k=>k.boxes)).toEqual([120,80]);
  expect(report).toMatchObject({totalVeg:120,totalNonVeg:80,totalUnclassified:0});
  expect(report.kitchens.map(k=>[k.vegCount,k.nonVegCount])).toEqual([[90,30],[30,50]]);
 });
 it('updates the same office order instead of double counting',async()=>{
  const app=appAt(BEFORE_CUTOFF);
  const a=await setup(app,'Office C','kitchen-1');
  await request(app).post('/api/offices/order').set(a.user).send({vegCount:40,nonVegCount:0});
  const updated=await request(app).post('/api/offices/order').set(a.user).send({vegCount:35,nonVegCount:15});
  expect(updated.status).toBe(200);
  expect(updated.body.updated).toBe(true);
  expect(await OfficeOrder.countDocuments()).toBe(1);
  const count=(await request(app).get('/api/admin/kitchen-counts').set(a.admin)).body.report;
  expect(count.totalBoxes).toBe(50);
  expect(count).toMatchObject({totalVeg:35,totalNonVeg:15});
 });
 it('rejects exactly 10 AM, invalid quantities and unauthorized access',async()=>{
  const app=appAt(BEFORE_CUTOFF);
  const a=await setup(app,'Office D','kitchen-2');
  expect((await request(app).post('/api/offices/order').set(a.user).send({vegCount:500,nonVegCount:1})).status).toBe(400);
  expect((await request(app).post('/api/offices/order').set(a.user).send({vegCount:0,nonVegCount:0})).status).toBe(400);
  expect((await request(app).post('/api/offices/order').set(a.user).send({boxes:10})).status).toBe(400);
  expect((await request(appAt(AT_CUTOFF)).post('/api/offices/order').set(a.user).send({vegCount:0,nonVegCount:10})).status).toBe(422);
  expect((await request(app).get('/api/admin/kitchen-counts').set(a.user)).status).toBe(403);
  expect((await request(app).get('/api/admin/kitchen-counts?date=2026-13-99').set(a.admin)).status).toBe(400);
  expect(await OfficeOrder.countDocuments()).toBe(0);
 });
 it('prevents unassigned customers ordering and duplicate office assignments',async()=>{
  const app=appAt(BEFORE_CUTOFF);
  const a=await setup(app,'Office E','kitchen-1');
  const extra=await registerCustomer(app);
  expect((await request(app).post('/api/offices/order').set(bearer(extra.response.body.token)).send({vegCount:15,nonVegCount:0})).status).toBe(403);
  const again=await request(app).post('/api/admin/offices').set(a.admin)
  .send({name:'Office F',customerEmail:a.office.customerEmail,kitchenId:'kitchen-2'});
  expect(again.status).toBe(409);
 });
 it('matches the brief sample: late law college order excluded',async()=>{
  const morning=appAt('2026-12-10T03:10:00.000Z'); // 08:40 IST
  const hebbal=await setup(morning,'Hebbal software office','kitchen-1');
  const bank=await setup(morning,'Saraswathipuram bank branch','kitchen-1');
  const college=await setup(morning,'Law college office','kitchen-2');
  const hospital=await setup(morning,'Hospital admin','kitchen-2');
  expect((await request(appAt('2026-12-10T03:42:00.000Z')).post('/api/offices/order').set(hebbal.user).send({vegCount:40,nonVegCount:20})).status).toBe(200);
  expect((await request(appAt('2026-12-10T04:28:00.000Z')).post('/api/offices/order').set(bank.user).send({vegCount:15,nonVegCount:0})).status).toBe(200);
  expect((await request(appAt('2026-12-10T04:34:00.000Z')).post('/api/offices/order').set(college.user).send({vegCount:0,nonVegCount:10})).status).toBe(422);
  expect((await request(morning).post('/api/offices/order').set(hospital.user).send({vegCount:30,nonVegCount:0})).status).toBe(200);
  const report=(await request(morning).get('/api/admin/kitchen-counts?date=2026-12-10').set(hebbal.admin)).body.report;
  expect(report).toMatchObject({totalVeg:85,totalNonVeg:20,totalBoxes:105,totalUnclassified:0,totalOffices:3});
  expect(report.kitchens.map(k=>[k.vegCount,k.nonVegCount,k.boxes])).toEqual([[55,20,75],[30,0,30]]);
 });
 it('retains legacy totals as unclassified without guessing the dietary split',async()=>{
  const app=appAt(BEFORE_CUTOFF);
  const a=await setup(app,'Legacy office','kitchen-2');
  await OfficeOrder.create({_id:await nextId('officeOrder'),officeId:a.office.id,userId:1,kitchenId:'kitchen-2',serviceDate:'2026-12-10',boxes:18,status:'confirmed',placedAt:new Date(BEFORE_CUTOFF)});
  const oldReport=(await request(app).get('/api/admin/kitchen-counts').set(a.admin)).body.report;
  expect(oldReport).toMatchObject({totalBoxes:18,totalVeg:0,totalNonVeg:0,totalUnclassified:18});
  expect(oldReport.kitchens.find(k=>k.id==='kitchen-2')).toMatchObject({boxes:18,unclassifiedBoxes:18});
  expect((await request(app).post('/api/offices/order').set(a.user).send({vegCount:10,nonVegCount:8})).status).toBe(200);
  const updated=(await request(app).get('/api/admin/kitchen-counts').set(a.admin)).body.report;
  expect(updated).toMatchObject({totalBoxes:18,totalVeg:10,totalNonVeg:8,totalUnclassified:0});
  expect(await OfficeOrder.countDocuments()).toBe(1);
 });

});