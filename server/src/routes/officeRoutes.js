import {Router} from 'express';
import {z} from 'zod';
import {requireAuth,requireAdmin} from '../middleware/auth.js';
import {validateBody} from '../middleware/validate.js';
import {asyncHandler} from '../middleware/asyncHandler.js';
import {parseId} from '../lib/parseId.js';
import {getMyOffice,submitOfficeOrder,listOffices,saveOffice,listKitchens,kitchenReport,validateReportDate} from '../services/officeService.js';
import {evaluateOrderWindow} from '../lib/cutoff.js';
const officeOrderSchema=z.object({
 vegCount:z.number().int().min(0).max(500),
 nonVegCount:z.number().int().min(0).max(500),
 notes:z.string().trim().max(300).optional()
}).strict().refine(o=>o.vegCount+o.nonVegCount>=1&&o.vegCount+o.nonVegCount<=500,{
 message:'Total lunch boxes must be between 1 and 500',path:['vegCount']
});
const officeSchema=z.object({name:z.string().trim().min(2).max(120),
 customerEmail:z.string().trim().email().transform(s=>s.toLowerCase()),
 kitchenId:z.enum(['kitchen-1','kitchen-2']),
 active:z.boolean().optional()}).strict();
export const officeRouter=Router();
officeRouter.use(requireAuth);
officeRouter.get('/my',asyncHandler(async(req,res)=>{
 res.json(await getMyOffice(req.user.id,req.context.now,req.context.config));
}));
officeRouter.post('/order',validateBody(officeOrderSchema),asyncHandler(async(req,res)=>{
 res.json(await submitOfficeOrder(req.user.id,req.body,req.context.now,req.context.config));
}));
export const officeAdminRouter=Router();
officeAdminRouter.use(requireAuth,requireAdmin);
officeAdminRouter.get('/offices',asyncHandler(async(_req,res)=>res.json({offices:await listOffices()})));
officeAdminRouter.post('/offices',validateBody(officeSchema),asyncHandler(async(req,res)=>{
 res.status(201).json({office:await saveOffice(req.body)});
}));
officeAdminRouter.put('/offices/:id',validateBody(officeSchema),asyncHandler(async(req,res)=>{
 res.json({office:await saveOffice(req.body,parseId(req.params.id,'office id'))});
}));
officeAdminRouter.get('/kitchens',asyncHandler(async(_req,res)=>res.json({kitchens:await listKitchens()})));
officeAdminRouter.get('/kitchen-counts',asyncHandler(async(req,res)=>{
 const date=req.query.date||evaluateOrderWindow(req.context.now(),{
  timeZone:req.context.config.businessTimezone,cutoff:req.context.config.orderCutoffTime
 }).businessDate;
 res.json({report:await kitchenReport(validateReportDate(date))});
}));
