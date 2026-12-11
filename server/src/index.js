import {createApp} from './app.js';
import {getConfig} from './config.js';
import {connectDb,disconnectDb} from './db/connection.js';
import {seed} from './db/seed.js';

const config=getConfig();
await connectDb(config);
if(process.env.SEED_ON_START==='true'){
 const outcome=await seed(config);
 console.log('Admin bootstrap:',outcome.passwordReset?'existing admin password recovered':outcome.created?'admin created':'admin already exists; password unchanged');
}
const server=createApp({config}).listen(config.port,()=>{
 console.log('API listening on '+config.port);
});
server.on('error',async err=>{
 console.error(err.code==='EADDRINUSE'?'Port '+config.port+' is already in use.':err);
 try{await disconnectDb()}catch(closeError){console.error(closeError)}
 process.exitCode=1;
});
async function stop(){
 await new Promise(resolve=>server.close(resolve));
 await disconnectDb();
}
process.on('SIGTERM',()=>{stop().catch(console.error)});
process.on('SIGINT',()=>{stop().catch(console.error)});
