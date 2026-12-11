// Update already-seeded MongoDB menu items without changing prices or custom photos.
import {getConfig} from '../config.js';
import {connectDb,disconnectDb} from './connection.js';
import {MenuItem} from './models.js';
const sources = {
  "Idli (4 pcs)": "https://commons.wikimedia.org/wiki/Special:FilePath/Idli%20(South%20Indian%20dish).jpg",
  "Medu Vada (2 pcs)": "https://commons.wikimedia.org/wiki/Special:FilePath/Medhu%20Vadai%20%26%20Coconut%20Chutney.jpg",
  "Masala Dosa": "https://commons.wikimedia.org/wiki/Special:FilePath/MasalaDosa.jpg",
  "Plain Dosa": "https://commons.wikimedia.org/wiki/Special:FilePath/Dosa%20(Plain).jpg",
  "Set Dosa": "https://commons.wikimedia.org/wiki/Special:FilePath/Set%20Dosa%2C%20Mysore%2C%20Karnataka.jpg",
  "Rava Idli": "https://commons.wikimedia.org/wiki/Special:FilePath/Rava%20Idli.jpg",
  "Pongal": "https://commons.wikimedia.org/wiki/Special:FilePath/Venpongal.jpg",
  "Upma": "https://commons.wikimedia.org/wiki/Special:FilePath/Upma%20South%20India.JPG",
  "Chow Chow Bath": "https://commons.wikimedia.org/wiki/Special:FilePath/Chow%20chow%20bath%20(%20khara%20bath%20%26%20kesari%20bath%20).jpg",
  "Poori Sagu": "https://commons.wikimedia.org/wiki/Special:FilePath/Indian%20food.jpg",
  "Bisi Bele Bath": "https://commons.wikimedia.org/wiki/Special:FilePath/Bisibele%20bath.jpg",
  "Lemon Rice": "https://commons.wikimedia.org/wiki/Special:FilePath/Lemon%20Rice.JPG",
  "Curd Rice": "https://commons.wikimedia.org/wiki/Special:FilePath/Curd%20Rice.jpg",
  "Mini Meals": "https://commons.wikimedia.org/wiki/Special:FilePath/South-Indian%20thali.jpg",
  "Kesari Bath": "https://commons.wikimedia.org/wiki/Special:FilePath/Kesari%20Bath%201.jpg",
  "Filter Coffee": "https://commons.wikimedia.org/wiki/Special:FilePath/Filter-Coffee.jpg"
};
const config=getConfig();
try{
  await connectDb(config);
  let updated=0;
  for(const [name,url] of Object.entries(sources)){
    const result=await MenuItem.updateMany({name,$or:[{imageUrl:{$regex:'^/food/'}},{imageUrl:''},{imageUrl:null}]},{$set:{imageUrl:url}});
    updated+=result.modifiedCount;
  }
  console.log('Updated dish photos for '+updated+' existing menu items.');
}finally{await disconnectDb();}
