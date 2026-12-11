import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
test('frontend entry point references React source',async()=>{const html=await readFile(new URL('../index.html',import.meta.url),'utf8');assert.match(html,/src="\/src\/main\.jsx"/);});

test('real lunch photos replace all cartoon imagery and include reuse credits',async()=>{
 const app=await readFile(new URL('../src/App.jsx',import.meta.url),'utf8');
 const office=await readFile(new URL('../src/OfficePortal.jsx',import.meta.url),'utf8');
 const css=await readFile(new URL('../src/style.css',import.meta.url),'utf8');
 assert.match(app,/<img className="office-hero-image" src="https:\/\//);
 assert.match(office,/alt="Karnataka vegetarian lunch with rice and vegetables"/);
 assert.match(office,/South_Indian_Chicken_curry\.jpg/);
 assert.match(office,/className="order-hero-mark"><img/);
 assert.match(app,/Kalesh \(CC BY-SA 4\.0\)/);
 assert.match(app,/Bluemantis07 \(CC BY 4\.0\)/);
 assert.match(css,/\.order-hero-mark img\{/);
 assert.doesNotMatch(app+office,/\/illustrations\/|Lunch-box illustration|lunch-hero\.svg|veg-lunch\.svg|nonveg-lunch\.svg/);
});

test('manager overview keeps core counts visible and secondary work in separate tabs',async()=>{
 const manager=await readFile(new URL('../src/OfficeAdmin.jsx',import.meta.url),'utf8');
 const shell=await readFile(new URL('../src/Admin.jsx',import.meta.url),'utf8');
 assert.match(manager,/manager-briefing/);
 assert.match(manager,/manager-simple-kitchen-list/);
 assert.match(manager,/report\.totalVeg/);
 assert.match(manager,/report\.totalNonVeg/);
 assert.match(manager,/report\.totalBoxes/);
 assert.match(manager,/tab==='orders'/);
 assert.match(manager,/tab==='kitchens'/);
 assert.match(manager,/tab==='offices'/);
 assert.match(manager,/tab==='staff'/);
 assert.match(manager,/CompanyOrdersPanel/);
 assert.match(manager,/downloadProductionSheet/);
 assert.match(shell,/manager-minimal-header/);
});

test('branding is wordmark-only without AI-style sunburst and sparkle symbols',async()=>{
 const app=await readFile(new URL('../src/App.jsx',import.meta.url),'utf8');
 assert.match(app,/className="brand-name">Annapoorna/);
 assert.match(app,/className="hero-image-note"/);
 assert.doesNotMatch(app,/[✺✦✳]/);
 assert.doesNotMatch(app,/brand-mark|hero-image-note-icon/);
});

test('manager approves signups by selecting only a kitchen, without retyping office identity',async()=>{
 const ui=await readFile(new URL('../src/OfficeAdmin.jsx',import.meta.url),'utf8');
 assert.match(ui,/pending-representatives\/.*approve/);
 assert.match(ui,/Approve &amp; assign/);
 assert.match(ui,/person\.officeName/);
 assert.match(ui,/person\.email/);
 assert.match(ui,/New office registrations|Awaiting approval/);
 assert.doesNotMatch(ui,/Add an office|Add office/);
 assert.doesNotMatch(ui,/placeholder="office@example\.com"/);
 assert.match(ui,/Manage approved office/);
 assert.match(ui,/Save assignment/);
});
