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
 it('provides kitchen staff only their assigned kitchen totals and refreshed corrections',async()=>{
  const app=appAt(BEFORE_CUTOFF);
  const office1=await setup(app,'Hebbal office','kitchen-1');
  const office2=await setup(app,'Hospital office','kitchen-2');
  const a=await registerCustomer(app,{name:'Kitchen Staff One'});
  const b=await registerCustomer(app,{name:'Kitchen Staff Two'});
  const email1=a.credentials.email,email2=b.credentials.email;
  expect((await request(app).post('/api/admin/kitchen-staff').set(office1.user).send({email:email1,kitchenId:'kitchen-1'})).status).toBe(403);
  expect((await request(app).post('/api/admin/kitchen-staff').set(office1.admin).send({email:email1,kitchenId:'kitchen-1'})).status).toBe(200);
  expect((await request(app).post('/api/admin/kitchen-staff').set(office1.admin).send({email:email2,kitchenId:'kitchen-2'})).status).toBe(200);
  const staff1=await request(app).post('/api/auth/login').send({email:email1,password:a.credentials.password});
  const staff2=await request(app).post('/api/auth/login').send({email:email2,password:b.credentials.password});
  expect(staff1.body.user.role).toBe('kitchen');
  expect(staff1.body.user.kitchenId).toBe('kitchen-1');
  await request(app).post('/api/offices/order').set(office1.user).send({vegCount:40,nonVegCount:20,notes:'Reception'});
  await request(app).post('/api/offices/order').set(office2.user).send({vegCount:30,nonVegCount:0});
  const one=await request(app).get('/api/kitchen/production').set(bearer(staff1.body.token));
  const two=await request(app).get('/api/kitchen/production').set(bearer(staff2.body.token));
  expect(one.status).toBe(200);
  expect(one.body.kitchen).toMatchObject({id:'kitchen-1',vegCount:40,nonVegCount:20,boxes:60,offices:1});
  expect(one.body.kitchen.orders.map(o=>o.officeName)).toEqual(['Hebbal office']);
  expect(two.body.kitchen).toMatchObject({id:'kitchen-2',vegCount:30,nonVegCount:0,boxes:30,offices:1});
  expect(two.body.kitchen.orders.map(o=>o.officeName)).toEqual(['Hospital office']);
  expect((await request(app).get('/api/kitchen/production').set(office1.user)).status).toBe(403);
  expect((await request(app).get('/api/admin/kitchen-counts').set(bearer(staff1.body.token))).status).toBe(403);
  expect((await request(app).post('/api/offices/order').set(bearer(staff1.body.token)).send({vegCount:2,nonVegCount:0})).status).toBe(403);
  await request(app).post('/api/offices/order').set(office1.user).send({vegCount:55,nonVegCount:15});
  const changed=await request(app).get('/api/kitchen/production').set(bearer(staff1.body.token));
  expect(changed.body.kitchen).toMatchObject({vegCount:55,nonVegCount:15,boxes:70,offices:1});
  expect((await request(app).post('/api/admin/kitchen-staff').set(office1.admin).send({email:office1.office.customerEmail,kitchenId:'kitchen-2'})).status).toBe(409);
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

 it('enforces exactly 250 boxes across both kitchens and rejects a whole oversized order',async()=>{
  const app=appAt(BEFORE_CUTOFF);
  const one=await setup(app,'Capacity Office 1','kitchen-1');
  const two=await setup(app,'Capacity Office 2','kitchen-2');
  const three=await setup(app,'Capacity Office 3','kitchen-2');
  expect((await request(app).post('/api/offices/order').set(one.user).send({vegCount:120,nonVegCount:10})).status).toBe(200);
  expect((await request(app).post('/api/offices/order').set(two.user).send({vegCount:90,nonVegCount:30})).status).toBe(200);
  const full=await request(app).post('/api/offices/order').set(three.user).send({vegCount:1,nonVegCount:0});
  expect(full.status).toBe(409);
  expect(full.body.error).toMatchObject({code:'CAPACITY_EXCEEDED',details:{limit:250,confirmed:250,available:0,requested:1}});
  const counts=(await request(app).get('/api/admin/kitchen-counts').set(one.admin)).body.report;
  expect(counts).toMatchObject({totalBoxes:250,totalOffices:2});
  expect(counts.kitchens.map(k=>k.boxes)).toEqual([130,120]);
  const me=await request(app).get('/api/offices/my').set(three.user);
  expect(me.body.capacity).toEqual({limit:250,confirmed:250,available:0});
  expect(await OfficeOrder.countDocuments()).toBe(2);
 });
 it('allows editing an existing order inside 250 and releases slots to other offices',async()=>{
  const app=appAt(BEFORE_CUTOFF);
  const first=await setup(app,'Edit Capacity A','kitchen-1');
  const second=await setup(app,'Edit Capacity B','kitchen-2');
  const third=await setup(app,'Edit Capacity C','kitchen-2');
  await request(app).post('/api/offices/order').set(first.user).send({vegCount:100,nonVegCount:50});
  await request(app).post('/api/offices/order').set(second.user).send({vegCount:90,nonVegCount:10});
  const excessive=await request(app).post('/api/offices/order').set(first.user).send({vegCount:110,nonVegCount:50});
  expect(excessive.status).toBe(409);
  expect(excessive.body.error.details.available).toBe(150);
  const before=(await request(app).get('/api/admin/kitchen-counts').set(first.admin)).body.report;
  expect(before.totalBoxes).toBe(250);
  const reduced=await request(app).post('/api/offices/order').set(first.user).send({vegCount:90,nonVegCount:40});
  expect(reduced.status).toBe(200);expect(reduced.body.updated).toBe(true);
  const thirdAccepted=await request(app).post('/api/offices/order').set(third.user).send({vegCount:12,nonVegCount:8});
  expect(thirdAccepted.status).toBe(200);
  const after=(await request(app).get('/api/admin/kitchen-counts').set(first.admin)).body.report;
  expect(after).toMatchObject({totalBoxes:250,totalOffices:3,totalVeg:192,totalNonVeg:58});
  const editMe=await request(app).get('/api/offices/my').set(first.user);
  expect(editMe.body.capacity).toEqual({limit:250,confirmed:250,available:0});
  expect(await OfficeOrder.countDocuments()).toBe(3);
 });
 it('never overbooks when two offices simultaneously request the last remaining boxes',async()=>{
  const app=appAt(BEFORE_CUTOFF);
  const first=await setup(app,'Concurrent Office A','kitchen-1');
  const second=await setup(app,'Concurrent Office B','kitchen-2');
  const third=await setup(app,'Concurrent Office C','kitchen-2');
  expect((await request(app).post('/api/offices/order').set(first.user).send({vegCount:230,nonVegCount:0})).status).toBe(200);
  const results=await Promise.all([
   request(app).post('/api/offices/order').set(second.user).send({vegCount:15,nonVegCount:0}),
   request(app).post('/api/offices/order').set(third.user).send({vegCount:15,nonVegCount:0})
  ]);
  expect(results.map(r=>r.status).sort()).toEqual([200,409]);
  const counts=(await request(app).get('/api/admin/kitchen-counts').set(first.admin)).body.report;
  expect(counts).toMatchObject({totalBoxes:245,totalOffices:2});
  expect(await OfficeOrder.countDocuments()).toBe(2);
 });
 it('includes older unclassified records in available capacity',async()=>{
  const app=appAt(BEFORE_CUTOFF);
  const first=await setup(app,'Historic Orders A','kitchen-1');
  const second=await setup(app,'Historic Orders B','kitchen-2');
  await OfficeOrder.create({_id:await nextId('officeOrder'),officeId:first.office.id,userId:1,kitchenId:'kitchen-1',
   serviceDate:'2026-12-10',boxes:245,status:'confirmed',placedAt:new Date(BEFORE_CUTOFF)});
  const invalid=await request(app).post('/api/offices/order').set(second.user).send({vegCount:0,nonVegCount:6});
  expect(invalid.status).toBe(409);
  const valid=await request(app).post('/api/offices/order').set(second.user).send({vegCount:0,nonVegCount:5});
  expect(valid.status).toBe(200);
  const report=(await request(app).get('/api/admin/kitchen-counts').set(first.admin)).body.report;
  expect(report).toMatchObject({totalBoxes:250,totalUnclassified:245,totalNonVeg:5});
 });

});