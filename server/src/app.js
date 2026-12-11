import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import {errorHandler} from './middleware/errorHandler.js';
import {HttpError} from './lib/errors.js';
import {authRouter} from './routes/authRoutes.js';
import {officeRouter,officeAdminRouter,kitchenStaffRouter} from './routes/officeRoutes.js';

// Sprint scope: office ordering and kitchen production only.
// Legacy retail collections remain in MongoDB, but no retail endpoints are exposed.
export function createApp({config,now=()=>new Date()}){
 const app=express();
 const origins=config.clientOrigin.split(',').map(x=>x.trim()).filter(Boolean);
 app.disable('x-powered-by');
 app.use(helmet());
 app.use(cors({origin:origins,allowedHeaders:['Content-Type','Authorization']}));
 app.use(express.json({limit:'1mb'}));
 app.use((req,_res,next)=>{req.context={config,now};next();});
 app.get('/api/health',(_req,res)=>res.json({ok:true,service:'annapoorna-api'}));
 app.use('/api/auth',authRouter);
 app.use('/api/offices',officeRouter);
 app.use('/api/kitchen',kitchenStaffRouter);
 app.use('/api/admin',officeAdminRouter);
 app.use((_req,_res,next)=>next(new HttpError(404,'Route not found',null,'NOT_FOUND')));
 app.use(errorHandler);
 return app;
}
