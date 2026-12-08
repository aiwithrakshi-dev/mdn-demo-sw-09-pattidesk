/*! Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs/promises';
const base=process.env.AUDIT_URL||'http://127.0.0.1:3000';
const out='docs/screenshots/audit';await fs.mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true});
const context=await browser.newContext({reducedMotion:'reduce'});
await context.route('**/manus-storage/public/async-images/nA2tlB8JkrVCMN8mZ3j4im/image-1.webp',route=>route.fulfill({path:'docs/screenshots/counter.webp',contentType:'image/webp'}));
// Direct development-port captures bypass the platform storage gateway.
try { const film=JSON.parse(await fs.readFile('client/public/film.json','utf8')); if(film.poster)await context.route('**'+film.poster,route=>route.fulfill({path:'film/poster.webp',contentType:'image/webp'})); } catch {}
const auth=await context.request.post(base+'/api/v1/auth/login',{data:{email:'owner@manjunatha.demo',password:'Demo@12345'}});if(!auth.ok())throw new Error('Owner login failed '+auth.status());
const orders=(await(await context.request.get(base+'/api/v1/orders?limit=1')).json()).orders;
const retailers=(await(await context.request.get(base+'/api/v1/retailers')).json()).retailers;
const runs=(await(await context.request.get(base+'/api/v1/runs')).json()).runs;
const routes=['/','/try','/login','/forgot-password','/guides','/privacy','/terms','/app','/app/orders','/app/orders/'+orders[0].id,'/app/review','/app/catalog','/app/retailers','/app/retailers/'+retailers[0].id,'/app/prices','/app/beats','/app/runs','/app/tally','/app/reports','/app/messages','/app/simulator','/app/activity','/app/settings','/app/about','/app/design-system','/app/team'];
if(runs[0])routes.push('/app/runs/'+runs[0].id,'/app/driver/'+runs[0].id);
const sizes=process.argv.includes('--quick')?[[390,844],[1440,900]]:[[360,740],[390,844],[768,1024],[1024,768],[1280,800],[1440,900],[1920,1080]];
const filmRefresh=process.argv.includes('--film');
const repair=process.argv.includes('--repair')||filmRefresh;
const previous=repair?JSON.parse(await fs.readFile('docs/UI_AUDIT_RESULTS.json','utf8')).results:[];
const selected=previous.filter(r=>filmRefresh?['/','/guides'].includes(r.route):(r.status!=='layout-smoke-pass'||r.axe?.length));
const repairKeys=new Set(selected.map(r=>`${r.route}|${r.width}|${r.theme}`));
if(repair){const targets=[...new Set(selected.map(r=>r.route))];routes.splice(0,routes.length,...targets);console.log('[ui-audit] targeted recheck',targets);}
const results=[];let n=0;
for(const theme of ['light','dark'])for(const [width,height] of sizes){
 await context.addInitScript(t=>{localStorage.setItem('patti-theme',t);},theme);
 const page=await context.newPage();await page.setViewportSize({width,height});let errors=[];page.on('pageerror',e=>errors.push(String(e)));
 for(const route of routes){if(repair&&!repairKeys.has(`${route}|${width}|${theme}`))continue;errors=[];const id=route.replaceAll('/','_').replace(/^_/,'')||'landing';try{
 await page.goto(base+route,{waitUntil:'domcontentloaded',timeout:30000});await page.waitForFunction(()=>document.querySelector('h1')&&!document.body.innerText.includes('Checking workspace session'),{},{timeout:25000});await page.waitForLoadState('networkidle',{timeout:3500}).catch(()=>{});await page.waitForTimeout(400);await page.evaluate(()=>document.fonts.ready);await page.evaluate(()=>{document.documentElement.classList.toggle('dark',localStorage.getItem('patti-theme')==='dark')});
 const state=await page.evaluate(()=>{const w=innerWidth;const overflow=[...document.querySelectorAll('main *, .workspace-content *')].filter(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&s.position!=='fixed'&&(r.right>w+2||r.left< -2)&&!e.closest('.data-table-wrap,.ops-table-wrap')}).slice(0,8).map(e=>({tag:e.tagName,cls:e.className,text:e.textContent?.slice(0,65)}));return{scrollWidth:document.documentElement.scrollWidth,width:w,heading:document.querySelector('h1')?.textContent,credit:document.body.textContent.includes('mydesignnexus'),contact:document.body.textContent.includes('+91 8861 241984'),overflow,body:document.body.innerText.slice(0,100)}});
 const filename=`${out}/${id}-${width}-${theme}.png`;await page.screenshot({path:filename,fullPage:true});
 let axe=[];if([390,1440].includes(width)){try{axe=(await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze()).violations.map(v=>({id:v.id,impact:v.impact,description:v.description,nodes:v.nodes.map(x=>x.target).slice(0,6)}));}catch(e){axe=[{id:'axe-error',description:String(e)}]}}
 results.push({route,theme,width,height,...state,errors:[...errors],axe,screenshot:filename,status:state.scrollWidth<=width&&errors.length===0?'layout-smoke-pass':'finding'});
 }catch(e){results.push({route,theme,width,height,status:'error',error:String(e)});}n++;console.log(`[ui-audit] ${n}/${repair?repairKeys.size:routes.length*sizes.length*2} ${route} ${width} ${theme}`);await fs.writeFile('docs/UI_AUDIT_RESULTS.json',JSON.stringify({scope:'Populated-route smoke captures; not full Section15 all states/manual/worstcase audit',results},null,2));}
 await page.close();}
await browser.close();if(repair){const key=r=>`${r.route}|${r.width}|${r.theme}`;const combined=new Map(previous.map(r=>[key(r),r]));for(const r of results)combined.set(key(r),r);results.splice(0,results.length,...combined.values());await fs.writeFile('docs/UI_AUDIT_RESULTS.json',JSON.stringify({scope:'Populated-route smoke matrix with targeted post-fix rechecks; not full Section15 all states/manual/worstcase audit',results},null,2));}const failed=results.filter(r=>r.status!=='layout-smoke-pass');const a11y=results.filter(r=>r.axe?.length);await fs.writeFile('docs/UI_AUDIT_REPORT.md',`<!-- Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->\n# UI audit evidence\n\nCaptured ${results.length} populated route/viewport/theme combinations using the seven required sizes. Actual generated counter asset is fulfilled locally for direct-development screenshots only; website uses managed storage unchanged.\n\n${failed.length} layout/runtime findings. ${a11y.length} captures have axe findings. See UI_AUDIT_RESULTS.json for every screenshot and finding. This is not a claim of WCAG compliance or a full Section 15 pass. Manual screen-reader, all dialog states, text-spacing, low-end device, exhaustive click, worst-case fixtures and subjective scores remain unverified.\n\n## Findings\n\n${failed.map(r=>`- ${r.route} · ${r.width} · ${r.theme}: ${r.error||`scrollWidth ${r.scrollWidth}, errors ${r.errors?.join('; ')}`}`).join('\n')||'No page overflow or uncaught JavaScript errors in the captured populated routes.'}\n\n## Accessibility findings\n\n${a11y.map(r=>`- ${r.route} · ${r.width} · ${r.theme}: ${r.axe.map(v=>`${v.id} (${v.impact})`).join(', ')}`).join('\n')||'No automated violations in the sampled axe runs; manual coverage remains outstanding.'}\n`);console.log('[ui-audit] complete',results.length,'findings',failed.length,'axe captures',a11y.length);
