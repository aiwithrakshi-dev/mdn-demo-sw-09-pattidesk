/*! Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

const base = 'http://127.0.0.1:3000';
for (let attempt = 0; attempt < 30; attempt++) {
  try {
    if ((await fetch(base + '/api/health')).ok) break;
  } catch {}
  if (attempt === 29) throw new Error('Application did not become healthy');
  console.log('Waiting for managed runtime', attempt + 1);
  await new Promise(resolve => setTimeout(resolve, 2000));
}
const auth = await fetch(base + '/api/v1/auth/login', {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: 'owner@manjunatha.demo', password: 'Demo@12345' }),
});
assert.equal(auth.status, 200, 'Persistence probe login failed');
const cookie = auth.headers.get('set-cookie')?.split(';')[0];
assert(cookie, 'Persistence probe received no session cookie');
const get = async path => {
  const response = await fetch(base + '/api/v1' + path, { headers: { Cookie: cookie } });
  assert(response.ok, path + ':' + response.status);
  return response.json();
};
const audit = JSON.parse(await fs.readFile('docs/FEATURE_AUDIT_RESULTS.json', 'utf8'));
const probe = audit.persistenceProbe;
const { order } = await get('/orders/' + probe.orderId);
const { retailer } = await get('/retailers/' + probe.retailerId);
const { run } = await get('/runs/' + probe.runId);
const aliasText = audit.results.find(row => row.name.startsWith('Human review'))?.details.alias;
const { aliases } = await get('/aliases?status=approved');
const learned = aliases.find(alias => alias.text === aliasText);
const { syncs } = await get('/tally');
const tally = syncs.find(sync => sync.orderId === probe.orderId);
assert(learned?.status === 'approved', 'Learned alias missing before persistence snapshot');
const filmManifest = await fs.readFile('client/public/film.json');
const snapshot = {
  order: {
    id: order.id, status: order.status, totalPaise: order.totalPaise,
    lines: order.lines.map(line => ({ id: line.id, skuId: line.skuId, quantity: line.quantity, lineTotalPaise: line.lineTotalPaise })),
    eventCount: order.events.length,
  },
  retailer: { id: retailer.id, shopName: retailer.shopName, optedOutAt: retailer.optedOutAt },
  run: { id: run.id, status: run.status, stops: run.stops.map(stop => ({ id: stop.id, orderId: stop.orderId, status: stop.status, reason: stop.reason })) },
  learnedAlias: { id: learned.id, text: learned.text, status: learned.status, skuId: learned.skuId },
  tally: tally ? { id: tally.id, status: tally.status, attempts: tally.attempts } : null,
  filmMetadataSha256: createHash('sha256').update(filmManifest).digest('hex'),
};
if (process.argv.includes('before')) {
  await fs.writeFile('docs/PERSISTENCE_BEFORE.json', JSON.stringify(snapshot, null, 2) + '\n');
  console.log('Saved pre-restart snapshot');
} else {
  const before = JSON.parse(await fs.readFile('docs/PERSISTENCE_BEFORE.json', 'utf8'));
  assert.deepEqual(snapshot, before);
  const pdf = await fetch(base + '/api/v1/orders/' + probe.orderId + '/pdf', { headers: { Cookie: cookie } });
  assert.equal(pdf.status, 200);
  const buffer = Buffer.from(await pdf.arrayBuffer());
  assert.equal(buffer.subarray(0, 4).toString(), '%PDF');
  await fs.writeFile('docs/RESTART_PERSISTENCE.json', JSON.stringify({
    status: 'pass',
    scope: 'Selected API records survived a controlled managed development-server restart; not the complete every-mutation suite',
    filmMetadataStorage: 'client/public/film.json is a local file: its unchanged SHA does not establish database videos metadata or object-storage persistence',
    snapshot, pdfBytes: buffer.length,
  }, null, 2) + '\n');
  console.log('PASS: selected order/lines/events, consent, run, approved alias and simulated Tally records survived restart; local film manifest unchanged; PDF endpoint works');
}
