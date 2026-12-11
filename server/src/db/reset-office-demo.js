// Explicit destructive reset for a DEDICATED non-production demo database only.
// Never invoked on app startup, deploy, or automated production migrations.
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import mongoose from 'mongoose';
import {getConfig} from '../config.js';
import {connectDb,disconnectDb} from './connection.js';
import {Counter,User} from './models.js';
import {Office,OfficeOrder,Kitchen,DailyCapacityLock,ensureKitchens} from './officeModels.js';
import {seedOfficeDemo} from './seed-office-demo.js';
import {validateReportDate} from '../services/officeService.js';

export function validateDemoResetTarget(config,actualDbName,options){
 if(config.nodeEnv==='production')throw Error('Reset is forbidden in production.');
 if(!options||options.allowReset!=='true')throw Error('Set ALLOW_DEMO_RESET=true explicitly.');
 if(typeof options.confirmDatabase!=='string'||!options.confirmDatabase)
  throw Error('Set RESET_DATABASE_NAME to the exact development database name.');
 if(actualDbName!==options.confirmDatabase)
  throw Error('Connected database does not match RESET_DATABASE_NAME; reset refused.');
 if(!/^(?=.{5,64}$)[a-z0-9_-]*(demo|dev|test|staging)[a-z0-9_-]*$/i.test(actualDbName))
  throw Error('Reset target name must clearly include demo, dev, test or staging.');
 if(!options.password||options.password.length<8)throw Error('Set DEMO_PASSWORD to at least eight characters.');
 return true;
}
export async function resetDemoDatabase(config,{date,password,confirmDatabase,allowReset,backupDir}){
 const db=mongoose.connection.db;
 if(!db)throw Error('MongoDB connection is required.');
 validateDemoResetTarget(config,db.databaseName,{password,confirmDatabase,allowReset});
 validateReportDate(date);
 const collections=(await db.listCollections({}, {nameOnly:true}).toArray())
  .map(item=>item.name).filter(name=>!name.startsWith('system.'));
 // Create a local pre-reset JSON backup before any deletion. Use a new directory,
 // never overwrite an earlier snapshot. Keep it out of Git and public servers.
 const base=path.resolve(backupDir||path.join(process.cwd(),'backups'));
 await fs.mkdir(base,{recursive:true,mode:0o700});
 const folder=await fs.mkdtemp(path.join(base,'office-demo-reset-'));
 await fs.chmod(folder,0o700);
 const manifest={database:db.databaseName,createdAt:new Date().toISOString(),
  warning:'Local JSON snapshot for demo rollback; dates/ObjectIds may require conversion before re-import.',
  collections:[]};
 for(const name of collections){
  const docs=await db.collection(name).find({}).toArray();
  const safeName=name.replace(/[^a-z0-9_.-]/gi,'_');
  const backupName=safeName+'.json';
  await fs.writeFile(path.join(folder,backupName),JSON.stringify(docs,null,2)+'\n',{flag:'wx',mode:0o600});
  manifest.collections.push({name,count:docs.length,file:backupName});
 }
 await fs.writeFile(path.join(folder,'manifest.json'),JSON.stringify(manifest,null,2)+'\n',{flag:'wx',mode:0o600});
 // Only after ALL backups succeeded, reset the dedicated demo DB.
 for(const name of collections)await db.dropCollection(name);
 const models=[Counter,User,Kitchen,Office,OfficeOrder,DailyCapacityLock];
 for(const model of models){await model.createCollection();await model.syncIndexes();}
 await ensureKitchens();
 const seeded=await seedOfficeDemo(config,{date,password});
 return {backupDirectory:folder,removedCollections:collections,
  createdAccounts:seeded.accounts.length,report:seeded.report};
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 let connected=false;
 try{
  const config=getConfig();
  if(config.nodeEnv==='production'||process.env.ALLOW_DEMO_RESET!=='true')
   throw Error('Set ALLOW_DEMO_RESET=true in a non-production environment only.');
  if(!process.env.RESET_DATABASE_NAME)throw Error('Specify RESET_DATABASE_NAME explicitly.');
  await connectDb(config);connected=true;
  const result=await resetDemoDatabase(config,{
   date:process.env.DEMO_SERVICE_DATE||'2026-12-11',
   password:process.env.DEMO_PASSWORD,
   confirmDatabase:process.env.RESET_DATABASE_NAME,
   allowReset:process.env.ALLOW_DEMO_RESET
  });
  console.log('Demo database reset complete; backup saved at: '+result.backupDirectory);
  console.log('Removed demo collections: '+result.removedCollections.join(', '));
  console.log('New demo accounts: '+result.createdAccounts);
  console.log('Confirmed boxes: '+result.report.totalBoxes+', veg: '+result.report.totalVeg+
   ', non-veg: '+result.report.totalNonVeg);
  for(const k of result.report.kitchens)console.log(k.name+': '+k.boxes+' boxes ('+k.vegCount+' veg, '+k.nonVegCount+' non-veg)');
 }catch(error){console.error('RESET ABORTED / FAILED: '+error.message);process.exitCode=1}
 finally{if(connected)await disconnectDb()}
}
