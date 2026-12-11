import {MenuItem,nextId} from './models.js';
export const ADDITIONAL_DISHES=[
 ['Chicken Biryani','Aromatic rice with chicken and warming spices.','160.00','/food/meals.svg','Rice','non-veg'],
 ['Egg Curry Meal','Boiled eggs in tomato-onion gravy served with rice.','130.00','/food/meals.svg','Meals','non-veg'],
 ['Chicken Curry Meal','Chicken curry with steamed rice and vegetables.','170.00','/food/meals.svg','Meals','non-veg'],
 ['Egg Fried Rice','Fried rice tossed with egg and vegetables.','120.00','/food/rice.svg','Rice','non-veg'],
 ['Chicken 65','Spiced South Indian chicken starter.','150.00','/food/meals.svg','Starters','non-veg'],
 ['Veg Lunch Box','Rice, sambar, vegetable palya, curd and pickle.','120.00','/food/meals.svg','Meals','veg']
];
const LEGACY_VEG=['Idli (4 pcs)','Medu Vada (2 pcs)','Masala Dosa','Plain Dosa','Set Dosa','Rava Idli','Pongal','Upma','Chow Chow Bath','Poori Sagu','Bisi Bele Bath','Lemon Rice','Curd Rice','Mini Meals','Kesari Bath','Filter Coffee'];
export async function ensureDietaryMenu(){
 await MenuItem.updateMany({name:{$in:LEGACY_VEG},$or:[{dietaryType:{$exists:false}},{dietaryType:'unspecified'}]},{$set:{dietaryType:'veg'}});
 let created=0;
 for(const [name,description,price,imageUrl,category,dietaryType] of ADDITIONAL_DISHES){
  if(await MenuItem.exists({name}))continue;
  await MenuItem.create({_id:await nextId('menu'),name,description,price,imageUrl,category,dietaryType,isAvailable:true});
  created++;
 }
 return created;
}
