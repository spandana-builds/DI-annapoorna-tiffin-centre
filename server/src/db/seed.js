import {hashPassword} from '../lib/passwords.js';
import {ensureDietaryMenu} from './dietaryMenu.js';import {MenuItem,Order,User,nextId} from './models.js';
export const SAMPLE_MENU=[
['Idli (4 pcs)','Steamed rice cakes with coconut chutney and sambar.','40.00','/food/idli.svg','Steamed'],
['Medu Vada (2 pcs)','Crisp lentil doughnuts with chutney and sambar.','50.00','/food/vada.svg','Fried'],
['Masala Dosa','Rice crepe filled with spiced potato masala.','80.00','/food/dosa.svg','Dosa'],
['Plain Dosa','Thin rice-and-lentil crepe, served with chutney.','60.00','/food/dosa.svg','Dosa'],
['Set Dosa','A set of three soft dosas with vegetable saagu.','90.00','/food/dosa.svg','Dosa'],
['Rava Idli','Semolina cakes tempered with mustard and curry leaves.','55.00','/food/idli.svg','Steamed'],
['Pongal','Rice and moong dal cooked with pepper and ghee.','70.00','/food/pongal.svg','Tiffin'],
['Upma','Roasted semolina with vegetables and ghee.','50.00','/food/pongal.svg','Tiffin'],
['Chow Chow Bath','A plate of khara bath and kesari bath.','65.00','/food/sweet.svg','Tiffin'],
['Poori Sagu','Puffed pooris with a mild potato sagu.','75.00','/food/vada.svg','Tiffin'],
['Bisi Bele Bath','Hot lentil rice with vegetables and a spice paste.','90.00','/food/rice.svg','Rice'],
['Lemon Rice','Tangy rice tempered with peanuts and curry leaves.','70.00','/food/rice.svg','Rice'],
['Curd Rice','Cool rice folded with yogurt, served with pickle.','65.00','/food/rice.svg','Rice'],
['Mini Meals','Rice, sambar, rasam, palya, curd, and a sweet.','140.00','/food/meals.svg','Meals'],
['Kesari Bath','Warm semolina sweet with ghee and cashews.','45.00','/food/sweet.svg','Sweets'],
['Filter Coffee','Decoction coffee in a tumbler and davara.','25.00','/food/coffee.svg','Drinks']];
async function user(config,{name,email,password,role}){const existing=await User.findOne({email});if(existing)return existing._id;return (await User.create({_id:await nextId('user'),name,email,role,passwordHash:await hashPassword(password,config.bcryptRounds)}))._id;}
export async function seed(config){if(!process.env.SEED_ADMIN_PASSWORD||!process.env.SEED_CUSTOMER_PASSWORD)throw Error('Set SEED_ADMIN_PASSWORD and SEED_CUSTOMER_PASSWORD before seeding');for(const [name,description,price,imageUrl,category] of SAMPLE_MENU){if(!await MenuItem.exists({name}))await MenuItem.create({_id:await nextId('menu'),name,description,price,imageUrl,category,dietaryType:'veg',isAvailable:true});}
await ensureDietaryMenu();
await user(config,{name:process.env.SEED_ADMIN_NAME||'Annapoorna Admin',email:process.env.SEED_ADMIN_EMAIL||'admin@annapoorna.local',password:process.env.SEED_ADMIN_PASSWORD,role:'admin'});
const customerId=await user(config,{name:'Demo Customer',email:process.env.SEED_CUSTOMER_EMAIL||'demo@annapoorna.local',password:process.env.SEED_CUSTOMER_PASSWORD,role:'customer'});
if(!await Order.exists({orderNumber:'ATC-SAMPLE-1001'})){const idli=await MenuItem.findOne({name:'Idli (4 pcs)'}),coffee=await MenuItem.findOne({name:'Filter Coffee'});await Order.create({_id:await nextId('order'),userId:customerId,orderNumber:'ATC-SAMPLE-1001',checkoutKey:'sample:1001',status:'delivered',serviceDate:'2026-12-01',subtotal:'105.00',total:'105.00',notes:'Extra chutney',placedAt:new Date('2026-12-01T02:45:00Z'),items:[{id:1,menuItemId:idli._id,name:idli.name,unitPrice:idli.price,quantity:2,lineTotal:'80.00'},{id:2,menuItemId:coffee._id,name:coffee.name,unitPrice:coffee.price,quantity:1,lineTotal:'25.00'}]});}}