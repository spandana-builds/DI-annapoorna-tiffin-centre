import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import {
  OPEN_MORNING,
  appAt,
  bearer,
  closeDb,
  initDb,
  registerCustomer,
  resetDatabase,
} from './helpers.js';

let app;

beforeAll(async () => {
  await initDb();
  app = appAt(OPEN_MORNING);
});

afterAll(closeDb);
beforeEach(resetDatabase);

describe('customer registration and login', () => {
  it('registers a customer and returns a token without the password', async () => {
    const { response, credentials } = await registerCustomer(app);
    expect(response.status).toBe(201);
    expect(response.body.token).toEqual(expect.any(String));
    expect(response.body.user).toMatchObject({
      name: 'Meera Rao',
      email: credentials.email,
      role: 'customer',
      phone: '9845012345',
    });
    expect(JSON.stringify(response.body)).not.toMatch(/password/i);
  });

  it('logs in with the registered password', async () => {
    const { credentials } = await registerCustomer(app);
    const response = await request(app).post('/api/auth/login').send({
      email: credentials.email.toUpperCase(),
      password: credentials.password,
    });
    expect(response.status).toBe(200);
    expect(response.body.user.email).toBe(credentials.email);
    expect(response.body.token).toEqual(expect.any(String));
  });

  it('rejects a wrong password and a duplicate email', async () => {
    const { credentials } = await registerCustomer(app, { email: 'meera@example.com' });
    const wrong = await request(app).post('/api/auth/login').send({
      email: credentials.email,
      password: 'wrong-password',
    });
    expect(wrong.status).toBe(401);

    const duplicate = await request(app).post('/api/auth/register').send({
      name: 'Meera Rao',
      officeName: 'Mysuru Sample Office',
      email: 'meera@example.com',
      password: 'Customer@123',
    });
    expect(duplicate.status).toBe(409);
  });

  it('rejects invalid registration input', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: 'short',
      phone: '123',
    });
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_INPUT');
    expect(response.body.error.details.length).toBeGreaterThan(0);
  });

  it('returns the current user and rejects a missing token', async () => {
    const { response } = await registerCustomer(app);
    const me = await request(app)
      .get('/api/auth/me')
      .set(bearer(response.body.token));
    expect(me.status).toBe(200);
    expect(me.body.user.role).toBe('customer');
    expect(me.body.user.passwordHash).toBeUndefined();

    const missing = await request(app).get('/api/auth/me');
    expect(missing.status).toBe(401);
  });
});

describe('office name registration and manager approval', () => {
  it('stores office name for manager review without automatically granting kitchen access', async () => {
    const {response,credentials}=await registerCustomer(app,{officeName:'  Hebbal IT Office  '});
    expect(response.status).toBe(201);
    expect(response.body.user.officeName).toBe('Hebbal IT Office');
    const denied=await request(app).post('/api/offices/order')
      .set(bearer(response.body.token)).send({vegCount:2,nonVegCount:0});
    expect(denied.status).toBe(403);
    const anonymous=await request(app).get('/api/admin/pending-representatives');
    expect(anonymous.status).toBe(401);
    const admin=await request(app).post('/api/auth/login')
      .send({email:'admin@annapoorna.local',password:'Admin@12345'});
    const pending=await request(app).get('/api/admin/pending-representatives')
      .set(bearer(admin.body.token));
    expect(pending.status).toBe(200);
    expect(pending.body.representatives).toEqual(expect.arrayContaining([
      expect.objectContaining({email:credentials.email,officeName:'Hebbal IT Office'})
    ]));
    const blockedApproval=await request(app).post('/api/admin/pending-representatives/'+response.body.user.id+'/approve')
      .set(bearer(response.body.token)).send({kitchenId:'kitchen-1'});
    expect(blockedApproval.status).toBe(403);
    const invalidApproval=await request(app).post('/api/admin/pending-representatives/'+response.body.user.id+'/approve')
      .set(bearer(admin.body.token)).send({kitchenId:'kitchen-3'});
    expect(invalidApproval.status).toBe(400);
    const approved=await request(app).post('/api/admin/pending-representatives/'+response.body.user.id+'/approve')
      .set(bearer(admin.body.token)).send({kitchenId:'kitchen-2'});
    expect(approved.status).toBe(201);
    const after=await request(app).get('/api/admin/pending-representatives')
      .set(bearer(admin.body.token));
    expect(after.body.representatives.find(person=>person.email===credentials.email)).toBeUndefined();
    const office=await request(app).get('/api/offices/my').set(bearer(response.body.token));
    expect(office.body.office).toMatchObject({name:'Hebbal IT Office',kitchenId:'kitchen-2'});
    const twice=await request(app).post('/api/admin/pending-representatives/'+response.body.user.id+'/approve')
      .set(bearer(admin.body.token)).send({kitchenId:'kitchen-1'});
    expect(twice.status).toBe(409);
  });
});

describe('health', () => {
  it('responds ok', async () => {
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body.ok).toBe(true);
  });
});

describe('office-only API scope',()=>{
 it('does not expose old retail menu, cart, checkout or sales endpoints',async()=>{
  const paths=['/api/menu','/api/cart','/api/orders','/api/admin/menu','/api/admin/stats'];
  const admin=await request(app).post('/api/auth/login').send({email:'admin@annapoorna.local',password:'Admin@12345'});
  expect(admin.status).toBe(200);
  for(const path of paths){
   // The /api/admin router is authenticated; test retired routes as a manager.
   const response=await request(app).get(path).set(bearer(admin.body.token));
   expect(response.status,path).toBe(404);
   expect(response.body.error.code).toBe('NOT_FOUND');
  }
  const retailCheckout=await request(app).post('/api/orders/checkout').send({});
  expect(retailCheckout.status).toBe(404);
 });
});
