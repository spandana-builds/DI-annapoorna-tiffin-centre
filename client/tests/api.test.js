import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
test('frontend entry point references React source',async()=>{const html=await readFile(new URL('../index.html',import.meta.url),'utf8');assert.match(html,/src="\/src\/main\.jsx"/);});

test('real lunch photos replace all cartoon imagery and include reuse credits',async()=>{
 const app=await readFile(new URL('../src/App.jsx',import.meta.url),'utf8');
 const office=await readFile(new URL('../src/OfficePortal.jsx',import.meta.url),'utf8');
 const css=await readFile(new URL('../src/style.css',import.meta.url),'utf8');
 assert.match(app,/Lunch_from_Karnataka_on_a_plantain_leaf\.jpg/);
 assert.match(office,/Karnataka_Vegetarian_Meal\.jpg/);
 assert.match(office,/South_Indian_Chicken_curry\.jpg/);
 assert.match(office,/className="order-hero-mark"><img/);
 assert.match(app,/Kalesh \(CC BY-SA 4\.0\)/);
 assert.match(app,/Bluemantis07 \(CC BY 4\.0\)/);
 assert.match(css,/\.order-hero-mark img\{/);
 assert.doesNotMatch(app+office,/\/illustrations\/|Lunch-box illustration|lunch-hero\.svg|veg-lunch\.svg|nonveg-lunch\.svg/);
});
