import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
test('frontend entry point references React source',async()=>{const html=await readFile(new URL('../index.html',import.meta.url),'utf8');assert.match(html,/src="\/src\/main\.jsx"/);});

test('office lunch illustrations are locally available and match the streamlined brief',async()=>{
 for(const filename of ['lunch-hero.svg','veg-lunch.svg','nonveg-lunch.svg']){
  const svg=await readFile(new URL('../public/illustrations/'+filename,import.meta.url),'utf8');
  assert.match(svg,/<svg[^>]+xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  assert.match(svg,/<\/svg>/);
 }
 const app=await readFile(new URL('../src/App.jsx',import.meta.url),'utf8');
 const office=await readFile(new URL('../src/OfficePortal.jsx',import.meta.url),'utf8');
 assert.match(app,/\/illustrations\/lunch-hero\.svg/);
 assert.match(office,/\/illustrations\/veg-lunch\.svg/);
 assert.match(office,/\/illustrations\/nonveg-lunch\.svg/);
 assert.doesNotMatch(app,/upload\.wikimedia\.org/);
});
