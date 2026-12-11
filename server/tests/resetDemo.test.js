import {afterAll,beforeAll,beforeEach,describe,expect,it} from 'vitest';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import mongoose from 'mongoose';
import {closeDb,initDb,resetDatabase} from './helpers.js';
import {validateDemoResetTarget,resetDemoDatabase} from '../src/db/reset-office-demo.js';
import {User} from '../src/db/models.js';
import {Office,OfficeOrder} from '../src/db/officeModels.js';

beforeAll(initDb);afterAll(closeDb);beforeEach(resetDatabase);
const config={nodeEnv:'development',bcryptRounds:4};
describe('protected demo database reset',()=>{
 it('rejects production, mismatched names and unapproved database targets',()=>{
  expect(()=>validateDemoResetTarget({nodeEnv:'production'},'annapoorna_demo',{
   password:'strong-test-secret',allowReset:'true',confirmDatabase:'annapoorna_demo'
  })).toThrow(/production/);
  expect(()=>validateDemoResetTarget(config,'annapoorna_demo',{
   password:'strong-test-secret',allowReset:'true',confirmDatabase:'annapoorna'
  })).toThrow(/match/);
  expect(()=>validateDemoResetTarget(config,'annapoorna',{
   password:'strong-test-secret',allowReset:'true',confirmDatabase:'annapoorna'
  })).toThrow(/demo, dev, test or staging/);
  expect(()=>validateDemoResetTarget(config,'annapoorna_demo',{
   password:'strong-test-secret',allowReset:'false',confirmDatabase:'annapoorna_demo'
  })).toThrow(/ALLOW_DEMO_RESET/);
 });
 it('backs up existing records before deleting and reseeds 250 boxes across two kitchens',async()=>{
  const actual=mongoose.connection.db.databaseName;
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'annapoorna-reset-test-'));
  try{
   const original=await User.countDocuments();
   expect(original).toBeGreaterThan(0);
   const result=await resetDemoDatabase(config,{date:'2026-12-11',password:'Demo-Only-Strong-Password-123',
    confirmDatabase:actual,allowReset:'true',backupDir:dir});
   expect(result.backupDirectory).toContain('office-demo-reset-');
   const manifest=JSON.parse(await fs.readFile(path.join(result.backupDirectory,'manifest.json'),'utf8'));
   expect(manifest.database).toBe(actual);
   expect(manifest.collections.some(row=>row.name==='users'&&row.count>=1)).toBe(true);
   expect(result.report).toMatchObject({serviceDate:'2026-12-11',totalBoxes:250,totalVeg:193,totalNonVeg:57,totalOffices:6});
   expect(result.report.kitchens.map(k=>k.boxes)).toEqual([135,115]);
   expect(await User.countDocuments()).toBe(10);
   expect(await Office.countDocuments()).toBe(7);
   expect(await OfficeOrder.countDocuments()).toBe(6);
  }finally{await fs.rm(dir,{recursive:true,force:true})}
 });
});
