import fs from 'node:fs/promises';
import {tumblerCustomizationPages} from '../coffee/lib/tumbler-customization-pages.js';
function keyed(value){if(Array.isArray(value))return value.map((entry,index)=>entry&&typeof entry==='object'?{_key:`row-${index}`,...keyed(entry)}:entry);if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([key,entry])=>[key,key==='rows'&&Array.isArray(entry)?entry.map((cells,index)=>({_key:`row-${index}`,cells})):keyed(entry)]));return value;}
const data={id:'coffee-storefront',set:{customizationPages:keyed(tumblerCustomizationPages)}};
await fs.writeFile('../flask-sanity-20261204/storefront-customization-extra.json',JSON.stringify(data,null,2));console.log('Exported 3 customization pages for incremental coffee-storefront patch.');
