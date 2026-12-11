import {HttpError} from '../lib/errors.js';import {MenuItem,nextId} from '../db/models.js';import {paiseToRupees,rupeesToPaise} from '../lib/money.js';import {toMenuItem} from './mappers.js';const money=v=>paiseToRupees(rupeesToPaise(typeof v==='number'?v.toFixed(2):v));
export async function listMenu(_db,{category,includeUnavailable=false}={}){const filter={...(includeUnavailable?{}:{isAvailable:true}),...(category?{category}:{})};const [items,categories]=await Promise.all([MenuItem.find(filter).sort({category:1,name:1}).lean(),MenuItem.distinct('category',includeUnavailable?{}:{isAvailable:true})]);return {items:items.map(toMenuItem),categories:categories.sort()};}
export async function getMenuItem(_db,id,{includeUnavailable=false}={}){const m=await MenuItem.findById(id).lean();if(!m||(!includeUnavailable&&!m.isAvailable))throw new HttpError(404,'Menu item not found',null,'NOT_FOUND');return toMenuItem(m);}
export async function createMenuItem(_db,input){const m=await MenuItem.create({_id:await nextId('menu'),name:input.name,description:input.description,price:money(input.price),imageUrl:input.imageUrl,category:input.category,dietaryType:input.dietaryType||'veg',isAvailable:input.isAvailable!==false});return toMenuItem(m);}
export async function updateMenuItem(_db,id,input){const m=await MenuItem.findByIdAndUpdate(id,{$set:{name:input.name,description:input.description,price:money(input.price),imageUrl:input.imageUrl,category:input.category,...(input.dietaryType?{dietaryType:input.dietaryType}:{}),isAvailable:input.isAvailable!==false}},{new:true,runValidators:true});if(!m)throw new HttpError(404,'Menu item not found',null,'NOT_FOUND');return toMenuItem(m);}
export async function deactivateMenuItem(_db,id){const m=await MenuItem.findByIdAndUpdate(id,{isAvailable:false},{new:true});if(!m)throw new HttpError(404,'Menu item not found',null,'NOT_FOUND');return toMenuItem(m);}
export async function deleteMenuItem(_db,id){const m=await MenuItem.findByIdAndDelete(id);if(!m)throw new HttpError(404,'Menu item not found',null,'NOT_FOUND');}
export async function setMenuAvailability(_db,id,isAvailable){
 const m=await MenuItem.findByIdAndUpdate(id,{$set:{isAvailable}},{new:true,runValidators:true});
 if(!m)throw new HttpError(404,'Menu item not found',null,'NOT_FOUND');
 return toMenuItem(m);
}
