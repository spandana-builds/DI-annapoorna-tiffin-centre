import {createApp} from './app.js';
import {getConfig} from './config.js';
import {connectDb,disconnectDb} from './db/connection.js';
import {seed} from './db/seed.js';
import {ensureDietaryMenu} from './db/dietaryMenu.js';

const config=getConfig();
await connectDb(config);
if(process.env.SEED_ON_START==='true')await seed(config);
await ensureDietaryMenu();

const server=createApp({config}).listen(config.port,()=>{
  console.log('API listening on '+config.port);
});

server.on('error',async err=>{
  if(err.code==='EADDRINUSE'){
    console.error('Port '+config.port+' is already in use. Stop the other backend before starting this server.');
    console.error('Windows: Get-NetTCPConnection -LocalPort '+config.port+' -State Listen | Select-Object OwningProcess');
  }else{
    console.error('Unable to start API:',err);
  }
  try{await disconnectDb();}catch(closeError){console.error('Database disconnect failed:',closeError);}
  process.exitCode=1;
});

async function stop(){
  await new Promise(resolve=>server.close(resolve));
  await disconnectDb();
}
process.on('SIGTERM',()=>{stop().catch(console.error);});
process.on('SIGINT',()=>{stop().catch(console.error);});
