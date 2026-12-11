import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
test('frontend entry point references React source',async()=>{const html=await readFile(new URL('../index.html',import.meta.url),'utf8');assert.match(html,/src="\/src\/main\.jsx"/);});
