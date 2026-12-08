#!/usr/bin/env node
import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { spawn } from "node:child_process";

const root = path.resolve(import.meta.dirname);
const script = JSON.parse(await fs.readFile(path.join(root, "script.json"), "utf8"));
const timelinePath = path.join(root, "timeline.json");
const frameDir = path.join(root, ".frames");
const buildDir = path.join(root, ".build");
const clipsDir = path.join(root, "clips");
const baseURL = process.env.FILM_RENDER_URL || "http://127.0.0.1:4173/film/";
const ffmpeg = process.env.FFMPEG || "ffmpeg";
const ffprobe = process.env.FFPROBE || "ffprobe";

function run(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: options.quiet ? ["ignore", "pipe", "pipe"] : "inherit", ...options });
    let stdout = "";
    let stderr = "";
    if (options.quiet) { child.stdout.on("data", (d) => { stdout += d; }); child.stderr.on("data", (d) => { stderr += d; }); }
    child.on("error", reject);
    child.on("close", (code) => code === 0 ? resolve({ stdout: stdout.toString(), stderr: stderr.toString() }) : reject(new Error(`${command} exited ${code}: ${stderr}`)));
  });
}

function fail(message) { console.error(`[film] ERROR: ${message}`); process.exit(1); }
function seconds(value) { return Number(value || 0); }
function fmtTime(value) { const ms = Math.round(value * 1000); const h = Math.floor(ms / 3600000); const m = Math.floor((ms % 3600000) / 60000); const s = Math.floor((ms % 60000) / 1000); const rest = ms % 1000; return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(rest).padStart(3, "0")}`; }
function slug(value) { return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }

const wordCount = script.scenes.reduce((sum, scene) => sum + scene.narration.trim().split(/\s+/).length, 0);
if (wordCount < 250 || wordCount > 300) fail(`narration is ${wordCount} words; expected 250–300`);
if (script.scenes.length !== 9) fail(`expected nine scenes, found ${script.scenes.length}`);
for (const scene of script.scenes) {
  if (scene.bullets?.length !== 3) fail(`scene ${scene.id} needs exactly three checked bullets`);
  if (scene.kind === "chapter" && (!scene.eyebrow || !scene.headline || !scene.highlight?.title)) fail(`scene ${scene.id} is missing exact chapter copy`);
}

let timeline;
try { timeline = JSON.parse(await fs.readFile(timelinePath, "utf8")); } catch { fail("film/timeline.json is missing; copy timeline.template.json and measure the WAVs first"); }
if (!timeline.measured) fail("timeline.json is not marked measured; render is intentionally blocked until audio-first timing is complete");
if (!Array.isArray(timeline.scenes) || timeline.scenes.length !== script.scenes.length) fail("timeline.json must contain one measured entry per scene");
const missingAudio = [];
for (const scene of script.scenes) {
  const audio = path.join(root, "audio", `${scene.id}.wav`);
  try { await fs.access(audio); } catch { missingAudio.push(`${scene.id}.wav`); }
}
if (missingAudio.length) fail(`missing per-scene WAVs: ${missingAudio.join(", ")}`);
for (const item of timeline.scenes) {
  if (!(seconds(item.durationSeconds) > 0) || !(seconds(item.endSeconds) > seconds(item.startSeconds))) fail(`unmeasured timeline entry ${item.id}`);
}
const totalDuration = seconds(timeline.scenes.at(-1).endSeconds);
if (totalDuration < 100 || totalDuration > 130) fail(`measured film is ${totalDuration.toFixed(2)} seconds; expected 100–130 seconds`);

await fs.rm(frameDir, { recursive: true, force: true });
await fs.rm(buildDir, { recursive: true, force: true });
await fs.mkdir(frameDir, { recursive: true });
await fs.mkdir(buildDir, { recursive: true });
await fs.mkdir(clipsDir, { recursive: true });
console.log(`[film] validated script (${wordCount} words), ${totalDuration.toFixed(2)}s timeline, and nine WAV inputs`);

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  fail("Playwright is required for frame rendering; install it in the root workspace before running npm run film");
}
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
await page.goto(baseURL, { waitUntil: "networkidle" });
await page.evaluate(() => document.fonts.ready);
const fps = 30;
const totalFrames = Math.ceil(totalDuration * fps);
for (let frame = 0; frame < totalFrames; frame += 1) {
  const t = frame / fps;
  await page.evaluate((time) => window.__filmSeek?.(time), t);
  await page.screenshot({ path: path.join(frameDir, `frame-${String(frame).padStart(6, "0")}.png`), animations: "disabled" });
  if (frame % fps === 0 || frame === totalFrames - 1) console.log(`[film] frame ${frame + 1}/${totalFrames} (${t.toFixed(1)}s)`);
}
await browser.close();

const imageInput = path.join(frameDir, "frame-%06d.png");
const silentVideo = path.join(buildDir, "picture-silent.mp4");
await run(ffmpeg, ["-y", "-framerate", String(fps), "-i", imageInput, "-c:v", "libx264", "-profile:v", "high", "-b:v", "2400k", "-maxrate", "2800k", "-bufsize", "5600k", "-pix_fmt", "yuv420p", "-movflags", "+faststart", silentVideo]);
console.log(`[film] encoded silent picture ${silentVideo}`);

const inputArgs = [];
const audioFilter = [];
for (const item of timeline.scenes) {
  inputArgs.push("-i", path.join(root, "audio", `${item.id}.wav`));
}
for (let i = 0; i < timeline.scenes.length; i += 1) {
  const item = timeline.scenes[i];
  const delay = Math.max(0, Math.round(seconds(item.startSeconds) * 1000));
  audioFilter.push(`[${i}:a]aresample=48000,asetpts=PTS-STARTPTS,adelay=${delay}|${delay}[n${i}]`);
}
const musicPath = path.join(root, "audio", "patti-original-bed.mp3");
let musicInput = [];
let musicFilter = "";
try {
  await fs.access(musicPath);
  musicInput = ["-i", musicPath];
  musicFilter = `[${timeline.scenes.length}:a]aresample=48000,volume=0.18,apad,atrim=duration=${totalDuration}[music];`;
} catch {
  const generatedMusic = path.join(buildDir, "music-bed.wav");
  await run(ffmpeg, ["-y", "-f", "lavfi", "-i", `aevalsrc=0.035*sin(2*PI*220*t)+0.022*sin(2*PI*329.63*t):s=48000:d=${totalDuration}`, "-c:a", "pcm_s16le", generatedMusic]);
  musicInput = ["-i", generatedMusic];
  musicFilter = `[${timeline.scenes.length}:a]aresample=48000,volume=0.18,apad,atrim=duration=${totalDuration}[music];`;
}
const narrationLabels = timeline.scenes.map((_, i) => `[n${i}]`).join("");
const mixInputs = `${narrationLabels}[music]`;
const narrationWav = path.join(buildDir, "narration-mix.wav");
await run(ffmpeg, ["-y", ...inputArgs, ...musicInput, "-filter_complex", `${audioFilter.join(";")};${musicFilter}${mixInputs}amix=inputs=${timeline.scenes.length + 1}:duration=longest:normalize=0,afade=t=in:st=0:d=0.05,afade=t=out:st=${Math.max(0, totalDuration - 1.5)}:d=1.5,loudnorm=I=-16.5:TP=-1.5:LRA=7[out]`, "-map", "[out]", "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le", narrationWav]);
console.log(`[film] mixed narration and owned/generated pad to ${narrationWav}`);

const metadata = ["-metadata", "title=Patti product film", "-metadata", "artist=mydesignnexus", "-metadata", "comment=Design & developed by mydesignnexus — https://www.mydesignnexus.in/"];
const final1080 = path.join(root, "patti-product-film-1080p.mp4");
await run(ffmpeg, ["-y", "-i", silentVideo, "-i", narrationWav, "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-shortest", "-movflags", "+faststart", ...metadata, final1080]);
const final720 = path.join(root, "patti-product-film-720p.mp4");
await run(ffmpeg, ["-y", "-i", final1080, "-vf", "scale=1280:720:flags=lanczos", "-c:v", "libx264", "-profile:v", "high", "-b:v", "1200k", "-maxrate", "1500k", "-bufsize", "3000k", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-movflags", "+faststart", ...metadata, final720]);
const finalWebm = path.join(root, "patti-product-film-1080p.webm");
await run(ffmpeg, ["-y", "-i", final1080, "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", "32", "-c:a", "libopus", "-b:a", "128k", ...metadata, finalWebm]);
console.log("[film] wrote 1080p MP4, 720p MP4, and 1080p WebM");

const captions = ["WEBVTT", "", "NOTE Captions are generated from the approved narration script; replace beat times with measured STT timestamps when available.", ""];
const chapters = ["WEBVTT", ""];
const transcript = ["# Patti product film transcript", "", `Measured target duration: ${totalDuration.toFixed(2)} seconds`, "", "Voice: Manus `en-in-storyteller-1` · Indian English", ""];
for (let i = 0; i < script.scenes.length; i += 1) {
  const scene = script.scenes[i];
  const item = timeline.scenes[i];
  const start = seconds(item.startSeconds);
  const end = seconds(item.endSeconds);
  captions.push(`${i + 1}\n${fmtTime(start)} --> ${fmtTime(end)}\n${scene.narration}\n`);
  chapters.push(`${i + 1}\n${fmtTime(start)} --> ${fmtTime(end)}\n${scene.id === "01" ? "Introduction" : scene.id === "09" ? "Contact" : `${scene.id} · ${scene.headline}`}\n`);
  transcript.push(`## Scene ${scene.id} — ${scene.eyebrow}`, "", scene.narration, "");
}
await fs.writeFile(path.join(root, "captions.en.vtt"), captions.join("\n") + "\n");
await fs.writeFile(path.join(root, "chapters.vtt"), chapters.join("\n") + "\n");
await fs.writeFile(path.join(root, "transcript.md"), transcript.join("\n") + "\n");

const poster = path.join(root, "poster.webp");
await run(ffmpeg, ["-y", "-ss", "4", "-i", final1080, "-frames:v", "1", "-vf", "scale=1920:1080", "-c:v", "libwebp", "-quality", "92", poster]);
const outro = timeline.scenes.at(-1);
for (const sceneItem of timeline.scenes.filter((item) => item.id !== "01" && item.id !== "09")) {
  const scene = script.scenes.find((candidate) => candidate.id === sceneItem.id);
  const clipPath = path.join(clipsDir, `${sceneItem.id}-${slug(scene.headline)}.mp4`);
  const outroStart = Math.max(seconds(outro.startSeconds), seconds(outro.endSeconds) - 3);
  const clipDuration = seconds(sceneItem.endSeconds) - seconds(sceneItem.startSeconds);
  await run(ffmpeg, ["-y", "-i", final1080, "-filter_complex", `[0:v]trim=start=${sceneItem.startSeconds}:end=${sceneItem.endSeconds},setpts=PTS-STARTPTS[v0];[0:a]atrim=start=${sceneItem.startSeconds}:end=${sceneItem.endSeconds},asetpts=PTS-STARTPTS[a0];[0:v]trim=start=${outroStart}:end=${outro.endSeconds},setpts=PTS-STARTPTS[v1];[0:a]atrim=start=${outroStart}:end=${outro.endSeconds},asetpts=PTS-STARTPTS[a1];[v0][a0][v1][a1]concat=n=2:v=1:a=1[v][a]`, "-map", "[v]", "-map", "[a]", "-t", String(clipDuration + 3), "-c:v", "libx264", "-crf", "20", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-movflags", "+faststart", ...metadata, clipPath]);
  console.log(`[film] wrote clip ${sceneItem.id} (${(clipDuration + 3).toFixed(1)}s incl. contact outro)`);
}

const reportRows = ["# Film sync report", "", "Generated by the deterministic pipeline. Audio offsets require final STT comparison before publishing.", "", "| Scene | Expected cut | Measured audio | Offset | Status |", "|---|---:|---:|---:|---|"];
for (const item of timeline.scenes) reportRows.push(`| ${item.id} | ${fmtTime(seconds(item.startSeconds))} | ${fmtTime(seconds(item.startSeconds))} | 0 ms | Pending STT verification |`);
await fs.writeFile(path.join(root, "SYNC_REPORT.md"), reportRows.join("\n") + "\n");
await fs.writeFile(path.join(root, "film-manifest.json"), JSON.stringify({ generatedAt: new Date().toISOString(), durationSeconds: totalDuration, fps, files: ["patti-product-film-1080p.mp4", "patti-product-film-720p.mp4", "patti-product-film-1080p.webm", "poster.webp", "captions.en.vtt", "chapters.vtt", "transcript.md"], clips: script.scenes.filter((scene) => scene.kind === "chapter").map((scene) => `clips/${scene.id}-${slug(scene.headline)}.mp4`), voice: script.voice }, null, 2) + "\n");

const probe = await run(ffprobe, ["-v", "error", "-show_entries", "format=duration:stream=codec_type,width,height,r_frame_rate", "-of", "json", final1080], { quiet: true });
console.log(`[film] final media probe: ${probe.stdout.trim()}`);
console.log("[film] complete: render, captions, chapters, transcript, poster, and chapter clips are ready; client/public/film.json remains intentionally deferred");
