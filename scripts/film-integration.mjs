/*! Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';

const film = JSON.parse(await fs.readFile('client/public/film.json', 'utf8'));
const storage = JSON.parse(await fs.readFile('film/STORAGE_MANIFEST.json', 'utf8'));
const browser = await chromium.launch({ headless: true });
const results = [];
try {
  for (const width of [390, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    // The direct development listener bypasses the platform storage gateway.
    // Mirror only actual uploaded media bytes; never intercept API/business data.
    for (const [localFile, objectPath] of Object.entries(storage.assets)) {
      const contentType = localFile.endsWith('.mp4') ? 'video/mp4' : localFile.endsWith('.webm') ? 'video/webm' : localFile.endsWith('.vtt') ? 'text/vtt' : localFile.endsWith('.webp') ? 'image/webp' : 'text/markdown';
      await context.route('**' + objectPath, async route => {
        const bytes = await fs.readFile(localFile);
        const range = route.request().headers().range?.match(/^bytes=(\d+)-(\d*)$/);
        if (!range) return route.fulfill({ body: bytes, contentType, headers: { 'accept-ranges': 'bytes' } });
        const start = Number(range[1]);
        const end = Math.min(range[2] ? Number(range[2]) : bytes.length - 1, bytes.length - 1);
        return route.fulfill({ status: 206, body: bytes.subarray(start, end + 1), contentType,
          headers: { 'accept-ranges': 'bytes', 'content-range': `bytes ${start}-${end}/${bytes.length}`, 'content-length': String(end - start + 1) } });
      });
    }
    await context.route('**/manus-storage/public/async-images/nA2tlB8JkrVCMN8mZ3j4im/image-1.webp', route => route.fulfill({ path: 'docs/screenshots/counter.webp', contentType: 'image/webp' }));
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(String(error)));
    await page.goto('http://127.0.0.1:3000/');
    await page.waitForSelector('#film-play');
    await page.waitForFunction(() => document.querySelector('#film img')?.complete);
    assert.equal(await page.locator('#film video').count(), 0, 'Video must not mount/autoplay before user interaction');
    assert(await page.locator('#film').innerText().then(text => text.includes('Demo film draft')));
    await page.locator('#film').screenshot({ path: `docs/screenshots/film-${width}-light.png` });
    await page.locator('#film-play').click();
    await page.waitForFunction(() => document.querySelector('#film video')?.readyState >= 1, {}, { timeout: 25000 });
    const media = await page.locator('#film video').evaluate(video => ({ duration: video.duration, sources: [...video.querySelectorAll('source')].map(source => source.getAttribute('src')), autoplay: video.autoplay, tracks: [...video.querySelectorAll('track')].map(track => ({ kind: track.kind, default: track.default })) }));
    assert(media.duration > 125 && media.duration < 126);
    assert.equal(media.autoplay, false);
    assert(media.tracks.some(track => track.kind === 'captions' && track.default));
    assert(media.tracks.some(track => track.kind === 'chapters'));
    if (width < 768) assert.deepEqual(media.sources, [film.mp4_720]);
    else assert.deepEqual(media.sources, [film.webm, film.mp4]);
    await page.locator('.chapter-chip').nth(7).click();
    await page.waitForFunction(start => document.querySelector('#film video')?.currentTime >= start, film.chapters[7].start, { timeout: 10000 });
    await page.locator('#film video').evaluate(video => video.pause());
    await page.getByRole('button', { name: 'Read the transcript', exact: true }).click();
    assert((await page.locator('.film-transcript').innerText()).includes('Welcome to Patti.'));
    await page.goto('http://127.0.0.1:3000/guides');
    await page.waitForSelector('video');
    assert.equal(await page.locator('video').count(), 7);
    assert.equal(errors.length, 0, errors.join('; '));
    results.push({ width, status: 'pass', ...media, chapterSeekStart: film.chapters[7].start, guideClips: 7, uncaughtErrors: errors });
    await context.close();
    console.log('Film integration PASS', width);
  }
  await fs.writeFile('docs/FILM_INTEGRATION_RESULTS.json', JSON.stringify({
    scope: 'Focused phone/desktop player controls, real media metadata, chapter seek, transcript and seven guide clips. Actual uploaded bytes mirrored locally for direct-development tests; this is NOT a deployed gateway, CORS or byte-range serving test.',
    draft: film.draft, results,
  }, null, 2) + '\n');
} finally {
  await browser.close();
}
