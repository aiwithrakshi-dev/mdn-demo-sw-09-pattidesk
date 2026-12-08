/*! Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import fs from 'node:fs/promises';
const errors=[];const metadata=JSON.parse(await fs.readFile('client/public/film.json','utf8').catch(()=> '{}'));
const acceptance=JSON.parse(await fs.readFile('film/acceptance.json','utf8').catch(()=> '{}'));
if(!metadata.mp4)errors.push('Film master metadata missing');
if(metadata.draft!==false)errors.push('Film is explicitly draft, not approved for publication');
for(const field of['wordErrorRate','maxChapterOffsetMs','maxBulletOffsetMs','maxHighlightOffsetMs','integratedLufs','truePeakDbtp'])if(typeof acceptance[field]!=='number')errors.push('Missing measured '+field);
if(acceptance.wordErrorRate>=0.05)errors.push('Word error rate must be below5%');
if(acceptance.maxChapterOffsetMs>200||acceptance.maxBulletOffsetMs>250||acceptance.maxHighlightOffsetMs>300)errors.push('Measured synchronization exceeds tolerance');
if(typeof acceptance.integratedLufs==='number'&&(acceptance.integratedLufs < -17||acceptance.integratedLufs > -16))errors.push('Integrated loudness outside target');
if(acceptance.truePeakDbtp> -1.5)errors.push('True peak exceeds target');
for(const field of['allFeatureRowsCovered','allFrameBadgeSamplesPass','outroOcrPass','fullWatchAndListenPass','readableAt720p','auditsAccepted'])if(acceptance[field]!==true)errors.push('Unaccepted: '+field);
console.log(errors.length?'PRODUCTION FILM ACCEPTANCE: BLOCKED':'PRODUCTION FILM ACCEPTANCE: PASS');for(const e of errors)console.log('- '+e);process.exitCode=errors.length?1:0;
