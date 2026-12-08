/*! Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import fs from 'node:fs/promises';
import path from 'node:path';
const creditSource=await fs.readFile('shared/credits.ts','utf8');const line=creditSource.match(/line:\s*["']([^"']+)["']/)?.[1];if(!line)throw new Error('Missing canonical credit');
const roots=['client/src','server','shared','drizzle','scripts','film/src'];const ext=/\.(tsx?|jsx?|mjs|css|html|sql|sh|ya?ml)$/;const files=[];
async function walk(dir,matcher=ext){for(const e of await fs.readdir(dir,{withFileTypes:true}).catch(()=>[])){const p=path.join(dir,e.name);if(e.isDirectory()&&!['node_modules','.git','dist','meta'].includes(e.name))await walk(p,matcher);else if(e.isFile()&&matcher.test(p))files.push(p);}}
for(const root of roots)await walk(root);for(const e of await fs.readdir('.'))if(/\.(ts|mjs|html|md)$/.test(e)&&!['README.md','TODO.md'].includes(e))files.push(e);
files.push('client/index.html','README.md','TODO.md');const errors=[];
for(const file of [...new Set(files)]){let text=await fs.readFile(file,'utf8');if(!text.slice(0,400).includes(line)){if(process.argv.includes('--fix')){const header=/\.sql$/.test(file)?`-- Patti · ${line}\n`:/\.(md|html)$/.test(file)?`<!-- Patti · ${line} -->\n`:/\.(sh|yaml|yml)$/.test(file)?`# Patti · ${line}\n`:`/*! Patti · ${line} */\n`;await fs.writeFile(file,header+text);}else errors.push('Missing header: '+file);}}
const pkg=JSON.parse(await fs.readFile('package.json','utf8'));if(pkg.author!=='mydesignnexus (https://www.mydesignnexus.in/)')errors.push('Missing package author');
for(const f of['NOTICE','client/public/humans.txt']){const s=await fs.readFile(f,'utf8').catch(()=> '');if(!s.includes(line))errors.push('Missing canonical credit: '+f);}
if(process.argv.includes('--bundles')){const before=files.length;await walk('dist/public',/\.(js|css)$/);for(const f of files.slice(before)){const s=await fs.readFile(f,'utf8');if(!s.slice(0,400).includes(line))errors.push('Missing bundle banner: '+f);}}
console.log(`Credit source/bundle guard: ${errors.length?'FAIL':'PASS'}. ${[...new Set(files)].length} files inspected.`);console.log('Coverage limit: this guard does NOT prove every rendered route/contact, every film frame, contrast, or wording in all generated exports. Those remain separate acceptance checks.');for(const e of errors)console.error(e);process.exitCode=errors.length?1:0;
