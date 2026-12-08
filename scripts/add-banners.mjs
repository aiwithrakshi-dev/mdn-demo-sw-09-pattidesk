/*! Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import fs from 'node:fs/promises';import path from 'node:path';
const source=await fs.readFile('shared/credits.ts','utf8');const credit=source.match(/line:\s*["']([^"']+)["']/)?.[1];if(!credit)throw new Error('Canonical credit not found');
async function walk(dir){for(const e of await fs.readdir(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())await walk(p);else if(/\.(js|css)$/.test(p)){const content=await fs.readFile(p,'utf8');if(!content.slice(0,400).includes(credit))await fs.writeFile(p,`/*! Patti · ${credit} */\n`+content);}}}await walk('dist/public');
