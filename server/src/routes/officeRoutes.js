import {Router} from 'express';
import {z} from 'zod';
import {requireAuth,requireAdmin} from '../middleware/auth.js';
import {validateBody} from '../middleware/validate.js';
import {asyncHandler} from '../middleware/asyncHandler.js';
import {parseId} from '../lib/parseId.js';
import {getMyOffice,submitOfficeOrder,listOffices,saveOffice,approveOfficeRegistration,listKitchens,kitchenReport,validateReportDate} from '../services/officeService.js';
import {evaluateOrderWindow} from '../lib/cutoff.js';
import {User} from '../db/models.js';
import {Office,KITCHEN_IDS} from '../db/officeModels.js';
import {HttpError} from '../lib/errors.js';
const officeOrderSchema=z.object({
 vegCount:z.number().int().min(0).max(500),
 nonVegCount:z.number().int().min(0).max(500),
 jainCount:z.number().int().min(0).max(500).default(0),
 notes:z.string().trim().max(300).optional()
}).strict().refine(o=>o.vegCount+o.nonVegCount+o.jainCount>=1&&o.vegCount+o.nonVegCount+o.jainCount<=500,{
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
// Read-only kitchen production route; determines kitchen from DB, never from request params.
export const kitchenStaffRouter=Router();
kitchenStaffRouter.use(requireAuth);
kitchenStaffRouter.get('/production',asyncHandler(async(req,res)=>{
 const staff=await User.findById(req.user.id).lean();
 if(!staff||staff.role!=='kitchen'||!KITCHEN_IDS.includes(staff.kitchenId))
  throw new HttpError(403,'Kitchen staff access required',null,'FORBIDDEN');
 const date=validateReportDate(req.query.date||evaluateOrderWindow(req.context.now(),{
  timeZone:req.context.config.businessTimezone,cutoff:req.context.config.orderCutoffTime
 }).businessDate);
 const report=await kitchenReport(date);
 const kitchen=report.kitchens.find(k=>k.id===staff.kitchenId);
 if(!kitchen)throw new HttpError(404,'Assigned kitchen not found',null,'NOT_FOUND');
 res.json({serviceDate:report.serviceDate,kitchen});
}));
export const officeAdminRouter=Router();
officeAdminRouter.use(requireAuth,requireAdmin);
officeAdminRouter.get('/offices',asyncHandler(async(_req,res)=>res.json({offices:await listOffices()})));
officeAdminRouter.get('/pending-representatives',asyncHandler(async(_req,res)=>{
 const [representatives,assigned]=await Promise.all([
  User.find({role:'customer'}).select('_id name email officeName createdAt').sort({createdAt:-1}).lean(),
  Office.find().select('userId').lean()
 ]);
 const assignedIds=new Set(assigned.map(office=>office.userId));
 res.json({representatives:representatives.filter(user=>!assignedIds.has(user._id)).map(user=>({
  id:user._id,name:user.name,email:user.email,officeName:user.officeName||null,createdAt:user.createdAt
 }))});
}));

// Approving a request uses the saved office name and representative email.
// The manager only selects the kitchen; registration details are not retyped.
const officeApprovalSchema=z.object({kitchenId:z.enum(['kitchen-1','kitchen-2'])}).strict();
officeAdminRouter.post('/pending-representatives/:id/approve',validateBody(officeApprovalSchema),asyncHandler(async(req,res)=>{
 const userId=parseId(req.params.id,'representative id');
 res.status(201).json({office:await approveOfficeRegistration(userId,req.body.kitchenId)});
}));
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

const kitchenAssignmentSchema=z.object({
 email:z.string().trim().email().transform(v=>v.toLowerCase()),
 kitchenId:z.enum(['kitchen-1','kitchen-2'])
}).strict();
officeAdminRouter.get('/kitchen-staff',asyncHandler(async(_req,res)=>{
 const staff=await User.find({role:'kitchen'}).sort({name:1}).lean();
 res.json({staff:staff.map(u=>({id:u._id,name:u.name,email:u.email,kitchenId:u.kitchenId}))});
}));
officeAdminRouter.post('/kitchen-staff',validateBody(kitchenAssignmentSchema),asyncHandler(async(req,res)=>{
 const user=await User.findOne({email:req.body.email}).lean();
 if(!user)throw new HttpError(404,'Register the staff account first',null,'NOT_FOUND');
 if(user.role==='admin')throw new HttpError(403,'Cannot assign an admin account to a kitchen',null,'FORBIDDEN');
 if(await Office.exists({userId:user._id}))throw new HttpError(409,'Office representative accounts cannot become kitchen staff',null,'CONFLICT');
 await User.findByIdAndUpdate(user._id,{$set:{role:'kitchen',kitchenId:req.body.kitchenId}},{runValidators:true});
 res.json({staff:{id:user._id,name:user.name,email:user.email,kitchenId:req.body.kitchenId}});
}));
