/* Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { gsap } from "gsap";
import script from "../script.json";
import timeline from "../timeline.json";
import "./styles.css";

type Scene = (typeof script.scenes)[number];
type FilmState = { sceneId: string; localSeconds: number; durationSeconds: number };
type FilmWindow = Window & {
  __filmSeek?: (seconds: number) => Promise<void>;
  __filmScene?: (sceneId: string) => Promise<void>;
  __filmState?: FilmState;
};

const filmWindow = window as FilmWindow;
const measuredScenes = timeline.scenes as Array<{ id: string; startSeconds: number; endSeconds: number; durationSeconds: number }>;
const starts = Object.fromEntries(measuredScenes.map((item) => [item.id, item.startSeconds]));
const ends = Object.fromEntries(measuredScenes.map((item) => [item.id, item.endSeconds]));
const totalDuration = measuredScenes.at(-1)?.endSeconds ?? 0;
const captureRoot = "/captures";

function sceneAt(seconds: number) {
  const bounded = Math.max(0, Math.min(totalDuration, seconds));
  let selected = measuredScenes[0];
  for (const item of measuredScenes) if (bounded >= item.startSeconds) selected = item;
  const scene = script.scenes.find((candidate) => candidate.id === selected.id) ?? script.scenes[0];
  return { scene, localSeconds: Math.max(0, Math.min(selected.durationSeconds, bounded - selected.startSeconds)) };
}

function Logo({ inverse = false, large = false }: { inverse?: boolean; large?: boolean }) {
  return <div className={`film-logo ${inverse ? "is-inverse" : ""} ${large ? "is-large" : ""}`}>
    <span className="logo-tile" aria-hidden="true"><i /><i /><i /></span><strong>Patti</strong>
  </div>;
}

function Badge({ inverse = false }: { inverse?: boolean }) {
  return <div className={`film-badge ${inverse ? "is-inverse" : ""}`}><strong>mydesignnexus</strong><small>mydesignnexus.in</small></div>;
}

function BrowserFrame({ scene, localSeconds }: { scene: Scene; localSeconds: number }) {
  const measured = measuredScenes.find((item) => item.id === scene.id);
  const progress = Math.max(0, Math.min(1, localSeconds / Math.max(0.01, measured?.durationSeconds ?? 1)));
  const route = scene.screenClip.route;
  return <div className="browser-frame" data-route={route} data-capture="playwright-real-app">
    <div className="browser-chrome">
      <span className="window-dot" /><span className="window-dot" /><span className="window-dot" />
      <span className="browser-url">patti.app{route}</span>
      <span className="browser-status">REAL APP CAPTURE</span>
    </div>
    <div className="browser-body">
      <img className="real-app-capture" src={`${captureRoot}/${scene.id}.png`} alt={`Playwright capture of the Patti ${route} screen`} style={{ "--capture-progress": progress } as React.CSSProperties} />
    </div>
    <div className="capture-caption"><span className="capture-dot" /> Real Patti workspace · {route}</div>
  </div>;
}

function IntroScene({ scene, localSeconds }: { scene: Scene; localSeconds: number }) {
  return <div className="intro-layout">
    <div className="intro-copy">
      <span className="eyebrow-pill">{scene.eyebrow}</span><h1>{scene.headline}</h1><p className="intro-subline">{scene.subline}</p>
      <div className="intro-chips">{scene.chips?.map((chip) => <span key={chip}>{chip}</span>)}</div>
      <div className="intro-checks">{scene.bullets.map((bullet) => <span key={bullet}><i>✓</i>{bullet}</span>)}</div>
    </div>
    <div className="intro-browser-wrap"><BrowserFrame scene={scene} localSeconds={localSeconds} /><div className="intro-callout"><b>{scene.highlight.title}</b><span>{scene.highlight.subtitle}</span></div></div>
  </div>;
}

function ChapterScene({ scene, localSeconds }: { scene: Scene; localSeconds: number }) {
  return <div className="chapter-layout">
    <div className="chapter-copy">
      <span className="eyebrow-pill">{scene.eyebrow}</span><h1>{scene.headline}</h1>
      <div className="chapter-bullets">{scene.bullets.map((bullet) => <span key={bullet}><i>✓</i>{bullet}</span>)}</div>
      <div className="chapter-highlight"><b>{scene.highlight.title}</b><span>{scene.highlight.subtitle}</span></div>
    </div>
    <div className="chapter-browser"><BrowserFrame scene={scene} localSeconds={localSeconds} /></div>
  </div>;
}

function OutroScene({ scene }: { scene: Scene }) {
  return <div className="outro-layout"><Logo inverse large /><h1>{scene.headline}</h1><p>{scene.subline}</p><div className="outro-contact">{scene.highlight.title}</div><div className="outro-credit">{scene.highlight.subtitle}</div><div className="outro-checks">{scene.bullets.map((bullet) => <span key={bullet}><i>✓</i>{bullet}</span>)}</div></div>;
}

function SceneView({ scene, localSeconds }: { scene: Scene; localSeconds: number }) {
  const isIntro = scene.kind === "intro";
  const isOutro = scene.kind === "outro";
  const measured = measuredScenes.find((item) => item.id === scene.id);
  const progress = Math.max(0, Math.min(1, localSeconds / Math.max(0.01, measured?.durationSeconds ?? 1)));
  return <main className={`film-canvas ${isIntro ? "is-intro" : ""} ${isOutro ? "is-outro" : ""}`} data-scene={scene.id} style={{ "--scene-progress": progress } as React.CSSProperties}>
    {!isOutro && <><div className="soft-circle circle-leaf" /><div className="soft-circle circle-turmeric" /></>}
    {isOutro && <><div className="dark-circle dark-circle-a" /><div className="dark-circle dark-circle-b" /></>}
    {!isOutro && <header className="film-header"><Logo /><span className="chapter-counter">{scene.chapterCounter}</span></header>}
    {isIntro ? <IntroScene scene={scene} localSeconds={localSeconds} /> : isOutro ? <OutroScene scene={scene} /> : <ChapterScene scene={scene} localSeconds={localSeconds} />}
    <Badge inverse={isOutro} />
  </main>;
}

function FilmApp() {
  const initial = sceneAt(Number(new URLSearchParams(window.location.search).get("t") ?? 0));
  const [state, setState] = useState({ sceneId: initial.scene.id, localSeconds: initial.localSeconds });
  const hostRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const active = useMemo(() => ({ scene: script.scenes.find((candidate) => candidate.id === state.sceneId) ?? script.scenes[0], localSeconds: state.localSeconds }), [state]);

  useLayoutEffect(() => {
    if (!hostRef.current) return;
    const ctx = gsap.context(() => {
      const sceneDuration = measuredScenes.find((item) => item.id === active.scene.id)?.durationSeconds ?? 1;
      const tl = gsap.timeline({ paused: true, defaults: { ease: "power3.out" } });
      tl.fromTo(".film-header", { y: -12, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.4 }, 0);
      tl.fromTo(".chapter-copy > *", { y: 12, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.4, stagger: 0.03 }, 0.05);
      tl.fromTo(".browser-frame", { scale: 0.98, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.5 }, 0.12);
      tl.fromTo(".chapter-bullets span", { x: -12, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 0.3, stagger: 0.18 }, 0.3);
      tl.fromTo(".chapter-highlight, .intro-callout", { y: 12, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.35 }, 0.9);
      tl.duration(Math.max(sceneDuration, 1));
      timelineRef.current = tl;
      tl.seek(Math.min(active.localSeconds, sceneDuration), false);
    }, hostRef.current);
    return () => { timelineRef.current = null; ctx.revert(); };
  }, [active.scene.id]);

  useEffect(() => { timelineRef.current?.seek(active.localSeconds, false); }, [active.localSeconds]);

  useEffect(() => {
    const seek = async (seconds: number) => {
      const next = sceneAt(seconds);
      setState({ sceneId: next.scene.id, localSeconds: next.localSeconds });
      await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
      await document.fonts.ready;
      filmWindow.__filmState = { sceneId: next.scene.id, localSeconds: next.localSeconds, durationSeconds: totalDuration };
    };
    filmWindow.__filmSeek = seek;
    filmWindow.__filmScene = (sceneId: string) => seek(starts[sceneId] ?? 0);
    return () => { delete filmWindow.__filmSeek; delete filmWindow.__filmScene; };
  }, []);

  useEffect(() => { filmWindow.__filmState = { sceneId: active.scene.id, localSeconds: active.localSeconds, durationSeconds: totalDuration }; }, [active]);
  return <div ref={hostRef} className="film-host"><SceneView scene={active.scene} localSeconds={active.localSeconds} /></div>;
}

createRoot(document.getElementById("film-root")!).render(<FilmApp />);
