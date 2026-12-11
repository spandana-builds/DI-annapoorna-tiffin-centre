import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import {ensureDietaryMenu} from '../src/db/dietaryMenu.js';
import {MenuItem} from '../src/db/models.js';
import {
  OPEN_MORNING,
  appAt,
  bearer,
  closeDb,
  initDb,
  loginAdmin,
  menuItemId,
  resetDatabase,
} from './helpers.js';

let app;

beforeAll(async () => {
  await initDb();
  app = appAt(OPEN_MORNING);
});

afterAll(closeDb);
beforeEach(resetDatabase);

describe('menu API', () => {
  it('adds vegetarian and non-vegetarian recipes once without changing existing dishes',async()=>{
    expect(await ensureDietaryMenu()).toBe(6);
    expect(await ensureDietaryMenu()).toBe(0);
    const response=await request(app).get('/api/menu');
    expect(response.status).toBe(200);
    expect(response.body.items.find(m=>m.name==='Chicken Biryani')).toMatchObject({dietaryType:'non-veg',price:'160.00'});
    expect(response.body.items.find(m=>m.name==='Veg Lunch Box')).toMatchObject({dietaryType:'veg'});
    expect(await MenuItem.countDocuments({name:'Chicken Biryani'})).toBe(1);
  });
  it('creates and updates classified menu dishes and rejects invalid types',async()=>{
    const a=await loginAdmin(app),auth=bearer(a.body.token);
    const body={name:'Egg Biryani',description:'Eggs with rice',price:125,imageUrl:'/food/meals.svg',category:'Rice',dietaryType:'non-veg'};
    const created=await request(app).post('/api/admin/menu').set(auth).send(body);
    expect(created.status).toBe(201);
    expect(created.body.item.dietaryType).toBe('non-veg');
    const updated=await request(app).put('/api/admin/menu/'+created.body.item.id).set(auth).send({...body,dietaryType:'veg'});
    expect(updated.status).toBe(200);
    expect(updated.body.item.dietaryType).toBe('veg');
    const invalid=await request(app).post('/api/admin/menu').set(auth).send({...body,dietaryType:'unknown'});
    expect(invalid.status).toBe(400);
  });

  it('lists available items and hides unavailable ones', async () => {
    const response = await request(app).get('/api/menu');
    expect(response.status).toBe(200);
    const names = response.body.items.map((item) => item.name);
    expect(names).toEqual(expect.arrayContaining(['Idli', 'Filter Coffee']));
    expect(names).not.toContain('Hidden Dosa');
    expect(response.body.items[0].price).toMatch(/^\d+\.\d{2}$/);
    expect(response.body.categories).toEqual(expect.arrayContaining(['Steamed', 'Drinks']));
  });

  it('filters by category and returns one item', async () => {
    const list = await request(app).get('/api/menu').query({ category: 'Drinks' });
    expect(list.status).toBe(200);
    expect(list.body.items).toHaveLength(1);
    expect(list.body.items[0].name).toBe('Filter Coffee');

    const id = await menuItemId('Idli');
    const one = await request(app).get(`/api/menu/${id}`);
    expect(one.status).toBe(200);
    expect(one.body.item.name).toBe('Idli');
  });

  it('does not expose an unavailable item on the public menu', async () => {
    const id = await menuItemId('Hidden Dosa');
    const response = await request(app).get(`/api/menu/${id}`);
    expect(response.status).toBe(404);
  });

  it('lets an admin create, edit, and deactivate an item', async () => {
    const admin = await loginAdmin(app);
    expect(admin.status).toBe(200);
    const auth = bearer(admin.body.token);

    const created = await request(app).post('/api/admin/menu').set(auth).send({
      name: 'Rava Kesari',
      description: 'Warm ghee semolina sweet',
      price: '45.50',
      imageUrl: '/food/sweet.svg',
      category: 'Sweets',
    });
    expect(created.status).toBe(201);
    expect(created.body.item.price).toBe('45.50');
    expect(created.body.item.isAvailable).toBe(true);

    const updated = await request(app)
      .put(`/api/admin/menu/${created.body.item.id}`)
      .set(auth)
      .send({
        name: 'Rava Kesari',
        description: 'Warm ghee semolina sweet with cashew',
        price: 50,
        imageUrl: '/food/sweet.svg',
        category: 'Sweets',
        isAvailable: true,
      });
    expect(updated.status).toBe(200);
    expect(updated.body.item.price).toBe('50.00');

    const deactivated = await request(app)
      .delete(`/api/admin/menu/${created.body.item.id}`)
      .set(auth);
    expect(deactivated.status).toBe(200);
    expect(deactivated.body.item.isAvailable).toBe(false);

    const hidden = await request(app).get(`/api/menu/${created.body.item.id}`);
    expect(hidden.status).toBe(404);
  });

  it('rejects an invalid price and a customer who tries to edit the menu', async () => {
    const admin = await loginAdmin(app);
    const invalid = await request(app)
      .post('/api/admin/menu')
      .set(bearer(admin.body.token))
      .send({
        name: 'Bad Item',
        description: 'This price is not allowed',
        price: -5,
        imageUrl: '/food/idli.svg',
        category: 'Tiffin',
      });
    expect(invalid.status).toBe(400);

    const customer = await request(app).post('/api/auth/register').send({
      name: 'Meera Rao',
      email: 'menu-customer@example.com',
      password: 'Customer@123',
    });
    const forbidden = await request(app)
      .post('/api/admin/menu')
      .set(bearer(customer.body.token))
      .send({
        name: 'Sneaky Dosa',
        description: 'Should not be created',
        price: 10,
        imageUrl: '/food/dosa.svg',
        category: 'Dosa',
      });
    expect(forbidden.status).toBe(403);
  });
});
