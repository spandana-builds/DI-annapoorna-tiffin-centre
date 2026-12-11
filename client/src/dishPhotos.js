// Wikimedia Commons file URLs. See README for per-image source and license information.
export const DISH_PHOTOS = {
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
  "Filter Coffee": "https://commons.wikimedia.org/wiki/Special:FilePath/Filter-Coffee.jpg",
};
export function dishImage(item) {
  // Honour custom photo URLs set in the admin panel.
  if (/^https?:\/\//i.test(item.imageUrl || '')) return item.imageUrl;
  return DISH_PHOTOS[item.name] || item.imageUrl || '';
}
