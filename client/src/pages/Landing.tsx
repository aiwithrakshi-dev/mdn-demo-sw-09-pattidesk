/*! Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Mic,
  ArrowRight,
  Play,
  Check,
  CheckCheck,
  MessageCircle,
  Truck,
  FileCheck2,
  ShieldCheck,
  Languages,
  PackageCheck,
  CircleHelp,
  Plus,
  Menu,
  X,
  Clock3,
  ClipboardList,
  Volume2,
  AudioLines,
  ArrowUpRight,
  ChevronRight,
  Sun,
  Moon,
  Loader2,
  Square,
  Keyboard,
  LockKeyhole,
  Headphones,
  BookOpen,
  CornerDownRight,
} from "lucide-react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";
import {
  Logo,
  Credit,
  WhatsAppButton,
  OrderSlip,
  Waveform,
  Money,
  StatusPill,
  type SlipData,
} from "@/components/Patti";
import { APP_NAME, CREDIT } from "@shared/credits";
import { motion } from "@/motion/tokens";
gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);
const counterUrl =
  "/manus-storage/public/async-images/nA2tlB8JkrVCMN8mZ3j4im/image-1.webp";
async function getJSON(path: string, body?: unknown) {
  const response = await fetch(path, {
    credentials: "include",
    ...(body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {}),
  });
  const data = await response.json();
  if (!response.ok)
    throw new Error(
      data.error?.message || "Something went wrong. Please try again."
    );
  return data;
}
export function MarketingHeader() {
  const [menu, setMenu] = useState(false);
  const [dark, setDark] = useState(
    document.documentElement.classList.contains("dark")
  );
  return (
    <header className="marketing-header">
      <div className="marketing-wrap nav-wrap">
        <Logo />
        <nav className="marketing-nav" aria-label="Main navigation">
          <a href="/#how-it-works">How it works</a>
          <a href="/#languages">Languages</a>
          <a href="/#for-the-godown">For distributors</a>
          <a href="/#faq">FAQs</a>
        </nav>
        <div className="nav-actions">
          <button
            className="icon-button"
            aria-label={dark ? "Use light theme" : "Use dark theme"}
            onClick={() => {
              document.documentElement.classList.toggle("dark");
              setDark(!dark);
              localStorage.setItem("patti-theme", dark ? "light" : "dark");
            }}
          >
            {dark ? <Sun size={17} /> : <Moon size={17} />}
          </button>
          <Link to="/login" className="plain-link">
            Sign in
          </Link>
          <Link to="/login" className="btn btn-primary btn-sm">
            Open demo <ArrowUpRight size={16} />
          </Link>
          <button
            className="icon-button nav-mobile-toggle"
            aria-label="Toggle navigation"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>
      {menu && (
        <nav className="mobile-marketing-nav" aria-label="Mobile navigation">
          <a href="/#how-it-works" onClick={() => setMenu(false)}>
            How it works
          </a>
          <a href="/#languages" onClick={() => setMenu(false)}>
            Languages
          </a>
          <a href="/#for-the-godown" onClick={() => setMenu(false)}>
            For distributors
          </a>
          <Link to="/login">Sign in</Link>
        </nav>
      )}
    </header>
  );
}
export function MarketingFooter() {
  return (
    <footer className="marketing-footer">
      <div className="marketing-wrap">
        <div className="footer-top">
          <Logo small />
          <div className="footer-links">
            <Link to="/guides">Product guides</Link>
            <Link to="/privacy">Privacy policy</Link>
            <Link to="/terms">Terms of use</Link>
            <a href={CREDIT.url} target="_blank" rel="noopener noreferrer">
              mydesignnexus <ArrowUpRight size={13} />
            </a>
          </div>
        </div>
        <div className="footer-bottom">
          <Credit />
          <span>
            Speak the list. We’ll do the rest.
            <br />© {new Date().getFullYear()} {APP_NAME}. All rights reserved.
          </span>
        </div>
      </div>
    </footer>
  );
}
function SlipSkeleton() {
  return (
    <div className="loading-slip" aria-label="Loading sample order">
      <div className="skeleton skeleton-line short" />
      {Array.from({ length: 4 }, (_, i) => (
        <div className="skeleton skeleton-line" key={i} />
      ))}
    </div>
  );
}
function useSample() {
  return useQuery({
    queryKey: ["public-sample"],
    queryFn: () => getJSON("/api/v1/public/sample"),
  });
}
function normalizeOrder(raw: any): SlipData {
  const o = raw?.order || raw;
  return {
    id: o?.id,
    shopName: o?.shopName || o?.retailer?.shopName,
    status: o?.status,
    totalPaise: o?.totalPaise || o?.total_paise,
    lines: o?.lines?.map((l: any) => ({
      ...l,
      skuName: l.skuName || l.name || l.sku?.name,
      packSize: l.packSize || l.sku?.packSize,
      lineTotalPaise: l.lineTotalPaise ?? l.totalPaise ?? l.line_total_paise,
    })),
  };
}
export function Trial({ standalone = false }: { standalone?: boolean }) {
  const [language, setLanguage] = useState("Kannada");
  const examples: Record<string, string> = {
    Kannada:
      "eradu case Surya Gold ondu litre, aidu kg sakkare, ondu case Nandi biscuit",
    Hindi:
      "do case Surya Gold ek litre, paanch kg cheeni, ek case Nandi biscuit",
    English: "2 case Surya Gold 1 litre, 5 kg sugar, 1 case Nandi biscuit",
  };
  const [text, setText] = useState(examples.Kannada);
  const [result, setResult] = useState<SlipData | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [recording, setRecording] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  useEffect(
    () => () => {
      stream.current?.getTracks().forEach(t => t.stop());
    },
    []
  );
  async function submit(body: unknown) {
    setBusy(true);
    setError("");
    try {
      const data = await getJSON("/api/v1/try", body);
      setResult(normalizeOrder(data));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function record() {
    if (recording) {
      recorder.current?.stop();
      setRecording(false);
      return;
    }
    try {
      const media = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.current = media;
      const r = new MediaRecorder(media);
      recorder.current = r;
      const chunks: BlobPart[] = [];
      r.ondataavailable = e => chunks.push(e.data);
      r.onstop = () => {
        media.getTracks().forEach(t => t.stop());
        const blob = new Blob(chunks, { type: r.mimeType });
        const reader = new FileReader();
        reader.onload = () =>
          submit({
            audioBase64: (reader.result as string).split(",")[1],
            mimeType: r.mimeType,
          });
        reader.readAsDataURL(blob);
      };
      r.start();
      setRecording(true);
      setError("");
    } catch {
      setError(
        "Microphone access is unavailable. You can type your order instead."
      );
    }
  }
  return (
    <div className="trial-layout">
      <div className="trial-copy">
        {!standalone && (
          <>
            <span className="eyebrow">Your voice. Your language.</span>
            <h2 className="marketing-title">
              Don’t take our word for it.
              <br />
              Try your own.
            </h2>
          </>
        )}
        <p>
          Say it the way you say it at the counter. {APP_NAME} turns your list
          into an itemised order from the demo catalogue.
        </p>
        <div
          className="language-tabs"
          role="tablist"
          aria-label="Sample language"
        >
          {Object.keys(examples).map(l => (
            <button
              key={l}
              role="tab"
              aria-selected={language === l}
              className={language === l ? "active" : ""}
              onClick={() => {
                setLanguage(l);
                setText(examples[l]);
              }}
            >
              {l}
            </button>
          ))}
        </div>
        <label htmlFor="trial-order" className="eyebrow">
          Your order
        </label>
        <textarea
          id="trial-order"
          className="trial-input"
          value={text}
          onChange={e => setText(e.target.value)}
          aria-describedby="trial-note"
        />
        <div className="trial-actions">
          <button
            className="btn btn-primary"
            disabled={busy || !text.trim()}
            onClick={() => submit({ text })}
          >
            {busy ? (
              <Loader2 className="animate-spin" size={18} />
            ) : (
              <AudioLines size={18} />
            )}
            Understand my order <ArrowRight size={16} />
          </button>
          <button
            className="btn btn-secondary"
            disabled={busy}
            onClick={record}
          >
            {recording ? <Square size={16} /> : <Mic size={16} />}{" "}
            {recording ? "Stop recording" : "Record"}
          </button>
        </div>
        {error && (
          <p role="alert" className="error-message">
            {error}
          </p>
        )}
        <p id="trial-note" className="trial-note">
          Demo catalogue only · No real WhatsApp messages · No account needed
        </p>
      </div>
      <div className="trial-result" aria-live="polite">
        <span className="eyebrow">
          {result ? "Your order, understood" : "The list, without the retyping"}
        </span>
        {busy ? (
          <SlipSkeleton />
        ) : result ? (
          <>
            <OrderSlip order={result} />
            <p className="trial-note">
              This is a draft. The shop must confirm before fulfilment.
            </p>
            <Link
              to="/login"
              className="btn btn-ghost"
              style={{ marginTop: "var(--s-4)" }}
            >
              Explore the full order desk <ArrowRight size={16} />
            </Link>
          </>
        ) : (
          <div className="trial-placeholder">
            <ClipboardList size={36} strokeWidth={1.5} />
            <h3>A clear list starts here.</h3>
            <p>
              Type or record an order and your matched items will appear here.
            </p>
            <CornerDownRight size={20} />
          </div>
        )}
      </div>
    </div>
  );
}
const chapterLabels = [
  "Introduction",
  "Voice orders",
  "Understanding",
  "Confirmation",
  "Review desk",
  "Catalogue",
  "Delivery runs",
  "Tally & insights",
];
function FilmSection({ sample }: { sample: any }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [chapter, setChapter] = useState(0);
  const [transcriptOpen, setTranscriptOpen] = useState(false);
  const { data: film } = useQuery({
    queryKey: ["film-metadata"],
    queryFn: async () => {
      const r = await fetch("/film.json");
      return r.ok ? r.json() : null;
    },
    retry: false,
  });
  function play(at = 0) {
    setPlaying(true);
    setChapter(Math.min(7, Math.floor(at / 14)));
    requestAnimationFrame(() => {
      if (videoRef.current) {
        videoRef.current.currentTime = at;
        videoRef.current.play().catch(() => {});
      }
    });
  }
  return (
    <section id="film" className="film-section">
      <div className="marketing-wrap">
        <div className="section-topline">
          <div>
            <span className="eyebrow">
              From the first voice note to the last delivery
            </span>
            <h2 className="marketing-title">See {APP_NAME} in 2 minutes.</h2>
          </div>
          <p>
            The whole order desk. One simple flow.
            <br />
            Made for the way your shops already work.
          </p>
        </div>
        <div className="film-player">
          {playing && film?.mp4 ? (
            <video
              ref={videoRef}
              controls
              playsInline
              preload="none"
              crossOrigin="anonymous"
              poster={film.poster}
              onTimeUpdate={() => {
                const t = videoRef.current?.currentTime || 0;
                setChapter(
                  (film.chapters || []).reduce(
                    (a: number, c: any, i: number) => (t >= c.start ? i : a),
                    0
                  )
                );
              }}
            >
              {film.webm && window.innerWidth >= 768 && <source src={film.webm} type="video/webm" />}
              <source
                src={
                  window.innerWidth < 768 ? film.mp4_720 || film.mp4 : film.mp4
                }
                type="video/mp4"
              />
              {film.captions && (
                <track
                  kind="captions"
                  src={film.captions}
                  srcLang="en"
                  label="English"
                  default
                />
              )}
              {film.chapterTrack && (
                <track
                  kind="chapters"
                  src={film.chapterTrack}
                  srcLang="en"
                  label="Chapters"
                />
              )}
            </video>
          ) : (
            <>
              {film?.poster ? (
                <img src={film.poster} width={1920} height={1080} loading="lazy" alt="Patti narrated demo film: Shops speak. Orders appear." style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              ) : <div className="film-poster-layout">
                <div className="film-poster-copy">
                  <Logo />
                  <h3>
                    Shops speak.
                    <br />
                    <span style={{ color: "var(--primary)" }}>
                      Orders appear.
                    </span>
                  </h3>
                  <p>
                    From a familiar voice note to a confirmed, priced order.
                  </p>
                  <div className="pill-row">
                    <span className="pill">Kannada · Hindi · English</span>
                    <span className="pill">Nothing guessed</span>
                  </div>
                </div>
                <div className="mini-browser">
                  <div className="browser-bar">
                    <span />
                    <span />
                    <span />
                    <div className="url">
                      <LockKeyhole size={10} />
                      patti.app/app
                    </div>
                  </div>
                  <div className="browser-body">
                    <h3>Your order desk, in order.</h3>
                    {sample?.stats && (
                      <div className="mini-kpis">
                        <div>
                          Orders<strong>{sample.stats.orders}</strong>
                        </div>
                        <div>
                          For review<strong>{sample.stats.review}</strong>
                        </div>
                        <div>
                          Confirmed<strong>{sample.stats.confirmed}</strong>
                        </div>
                      </div>
                    )}
                    {sample ? (
                      <OrderSlip order={normalizeOrder(sample)} compact />
                    ) : (
                      <SlipSkeleton />
                    )}
                  </div>
                </div>
              </div>}
              {film?.mp4 ? (
                <button
                  id="film-play"
                  className="film-play-overlay"
                  onClick={() => play()}
                >
                  <Play size={20} fill="currentColor" />
                  Watch the product film{" "}
                  <span>· {film.durationLabel || "2:00"}</span>
                </button>
              ) : (
                <Link id="film-play" to="/guides" className="film-play-overlay">
                  <Play size={20} fill="currentColor" />
                  Explore the product walkthrough
                </Link>
              )}
              {!film?.poster && <div className="film-badge">
                {CREDIT.watermark}
                <small>{CREDIT.watermarkSub}</small>
              </div>}
            </>
          )}
        </div>
        <div className="film-caption">
          <span>
            <Volume2 size={15} />
            {film?.draft ? "Demo film draft · Full sync acceptance pending · " : ""}Voiceover generated with AI · English captions
          </span>
          <div style={{ display: "flex", gap: "var(--s-6)" }}>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => setTranscriptOpen(!transcriptOpen)}
            >
              <BookOpen size={15} />
              {transcriptOpen ? "Hide transcript" : "Read the transcript"}
            </button>
            <a
              href={CREDIT.contact.link}
              target="_blank"
              rel="noopener noreferrer"
            >
              Questions? Chat on WhatsApp <ArrowUpRight size={15} />
            </a>
          </div>
        </div>
        <div className="chapter-chips">
          {chapterLabels.map((label, i) => (
            <button
              className={`chapter-chip ${playing && chapter === i ? "active" : ""}`}
              key={label}
              onClick={() =>
                film?.mp4
                  ? play(film.chapters?.[i]?.start ?? i * 14)
                  : document
                      .getElementById("how-it-works")
                      ?.scrollIntoView({ behavior: "smooth" })
              }
            >
              {label}
            </button>
          ))}
        </div>
        {transcriptOpen && (
          <div
            className="film-transcript"
            style={{
              maxWidth: 1120,
              margin: "var(--s-6) auto 0",
              background: "var(--surface)",
              border: "1px solid var(--line)",
              padding: "var(--s-6)",
              borderRadius: "var(--r-md)",
            }}
          >
            <h3>Product film transcript</h3>
            <p className="muted" style={{ marginTop: "var(--s-3)" }}>
              {film?.transcript ||
                "Welcome to Patti. Your shops just speak their order, and it lands in your system, priced and confirmed. Shops send a voice note or text. Patti matches local names to the distributor’s catalogue. Every order is confirmed by the shop. Unsure items go to the review desk. Your products, pack sizes and price tiers stay in your control. Confirmed orders can be grouped into delivery runs and synced through the simulated Tally connection. Design & developed by mydesignnexus. Contact us on WhatsApp at +91 8861 241984."}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
function Workflow({ sample }: { sample: any }) {
  const [step, setStep] = useState(0);
  const steps = [
    {
      icon: Mic,
      title: "They speak. In their language.",
      text: "A voice note or a text. No new app to learn.",
    },
    {
      icon: ClipboardList,
      title: "Patti makes sense of the list.",
      text: "Local names, right packs, your price list.",
    },
    {
      icon: CheckCheck,
      title: "The shop gets the final say.",
      text: "An itemised order. One reply to confirm.",
    },
    {
      icon: Truck,
      title: "Your order desk takes it from here.",
      text: "Review, pack, plan a run and sync to Tally.",
    },
  ];
  return (
    <section id="how-it-works" className="how-section">
      <div className="marketing-wrap">
        <span className="eyebrow">From “saamaan patti” to a proper order</span>
        <h2 className="marketing-title">
          One voice note.
          <br />
          Everything falls into place.
        </h2>
        <div className="workflow-grid">
          <div className="workflow-steps">
            {steps.map((s, i) => (
              <button
                key={s.title}
                className={`workflow-step ${step === i ? "active" : ""}`}
                onClick={() => setStep(i)}
                aria-pressed={step === i}
              >
                <span className="step-icon">
                  <s.icon size={20} strokeWidth={1.5} />
                </span>
                <div>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </div>
                <ChevronRight size={20} />
              </button>
            ))}
          </div>
          <div className="workflow-preview">
            <span className="preview-label">
              Sample workflow ·{" "}
              {
                [
                  "Voice received",
                  "Items matched",
                  "Ready to confirm",
                  "Ready for the godown",
                ][step]
              }
            </span>
            {step === 0 ? (
              <>
                <div className="preview-chat">
                  <div className="voice-body">
                    <span className="voice-play">
                      <Play size={14} fill="currentColor" />
                    </span>
                    <Waveform />
                    <span className="duration">0:12</span>
                  </div>
                  “eradu case Surya Gold ondu litre,
                  <br />
                  aidu kg sakkare…”
                </div>
                <div className="preview-translation">
                  Two cases of Surya Gold 1 litre, five kilos of sugar.
                  <br />
                  The same way you’d tell someone at the counter.
                </div>
              </>
            ) : step === 3 ? (
              <>
                <div className="preview-confirm">
                  <PackageCheck size={22} />
                  Confirmed orders are ready for fulfilment.
                </div>
                <div className="check-list">
                  <span>
                    <Check size={16} />
                    Group orders by beat
                  </span>
                  <span>
                    <Check size={16} />
                    Print the pick list
                  </span>
                  <span>
                    <Check size={16} />
                    Track each delivery stop
                  </span>
                  <span>
                    <Check size={16} />
                    Review the simulated Tally sync
                  </span>
                </div>
                <Link to="/login" className="btn btn-primary">
                  Open the demo workspace <ArrowRight size={16} />
                </Link>
              </>
            ) : sample ? (
              <>
                <OrderSlip
                  order={{
                    ...normalizeOrder(sample),
                    status: step === 2 ? "Awaiting confirmation" : "Understood",
                  }}
                />
                {step === 2 && (
                  <div className="preview-confirm">
                    <MessageCircle size={17} />
                    The shop can confirm, change or cancel.
                  </div>
                )}
                {step === 1 && (
                  <div className="preview-confirm">
                    <ShieldCheck size={17} />
                    An unsure match goes to a person. Never a guess.
                  </div>
                )}
              </>
            ) : (
              <SlipSkeleton />
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
const faqs = [
  [
    "Do my retailers need to install an app?",
    "No. Retailers place orders through WhatsApp voice notes or text, in the language they already use. Only your team signs into the order desk. The demo uses a built-in simulator and sends no real messages.",
  ],
  [
    "What happens when Patti isn’t sure about an item?",
    "Patti asks the shop to choose between possible matches, or sends the line to your review desk. Your team can check the transcript, choose the right pack and approve a new local alias. No missing quantity is silently replaced with one.",
  ],
  [
    "Can shops mix Kannada, Hindi and English?",
    "Yes. The demo parser handles local number words and product aliases in Kannada, Hindi, English and mixed orders. A shop can say “eradu case Surya Gold” just as naturally as “two cases of oil”. Ambiguous lines still need review.",
  ],
  [
    "Does Patti connect to Tally?",
    "The demo records simulated Tally sales-order syncs, including failures that can be retried. A live bridge requires configuration on the computer running TallyPrime. No credentials are needed to explore the simulated flow.",
  ],
  [
    "Will it use my catalogue and my prices?",
    "Yes. Products, pack sizes, aliases and retailer price tiers live in your distributor workspace. The trial on this page uses a fictional demo catalogue, not your business data.",
  ],
  [
    "Is there a payment or subscription checkout?",
    "No. The workspace is labelled “Demo plan, no billing”. Patti shows order amounts but does not collect payments, offer credit or change your existing collection process.",
  ],
];
export default function Landing() {
  const root = useRef<HTMLDivElement>(null);
  const { data: sample } = useSample();
  const [voicePlaying, setVoicePlaying] = useState(false);
  const voiceAudio = useRef<HTMLAudioElement | null>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const headline = root.current?.querySelector(".hero h1");
        if (headline) {
          const split = new SplitText(headline, {
            type: "lines",
            linesClass: "hero-line",
          });
          gsap.from(split.lines, {
            y: motion.offset,
            opacity: 0,
            duration: motion.hero,
            ease: motion.enter,
            stagger: motion.stagger,
          });
        }
        gsap.from(
          ".hero-kicker,.hero-description,.hero-buttons,.hero-reassurance",
          {
            y: motion.offset,
            opacity: 0,
            duration: motion.lg,
            stagger: motion.stagger,
            ease: motion.enter,
          }
        );
        gsap.from(".hero-voice,.hero-slip", {
          y: motion.offset,
          opacity: 0,
          duration: motion.hero,
          stagger: motion.stagger,
          ease: motion.enter,
        });
      });
      return () => mm.revert();
    },
    { scope: root }
  );
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ duration: 1, anchors: true });
    lenis.on("scroll", ScrollTrigger.update);
    const update = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(update);
    return () => {
      gsap.ticker.remove(update);
      lenis.destroy();
    };
  }, []);
  function watchFilm() {
    const section = document.getElementById("film");
    section?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
    setTimeout(
      () =>
        document.getElementById("film-play")?.focus({ preventScroll: true }),
      500
    );
  }
  function playVoice() {
    if (voiceAudio.current) {
      voiceAudio.current.pause();
      voiceAudio.current = null;
      setVoicePlaying(false);
      return;
    }
    const audio = new Audio("/voice-sample.wav");
    voiceAudio.current = audio;
    audio.onended = () => {
      setVoicePlaying(false);
      voiceAudio.current = null;
    };
    audio
      .play()
      .then(() => setVoicePlaying(true))
      .catch(() => {
        document
          .getElementById("try-order")
          ?.scrollIntoView({ behavior: "smooth" });
      });
  }
  return (
    <div ref={root}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <MarketingHeader />
      <main id="main">
        <section className="hero">
          <div className="marketing-wrap">
            <div className="hero-main">
              <div className="hero-copy">
                <span className="hero-kicker">
                  <span className="live-dot" />
                  The voice ordering desk for FMCG distributors
                </span>
                <h1>
                  Shops speak.
                  <br />
                  <span className="green">Orders appear.</span>
                </h1>
                <p className="hero-description">
                  Your shops send a voice note. {APP_NAME} turns it into the
                  right items, at your prices — confirmed on WhatsApp and ready
                  for your godown.
                </p>
                <div className="hero-buttons">
                  <a href="#try-order" className="btn btn-primary">
                    <Mic size={18} strokeWidth={1.5} />
                    Try a voice order <ArrowRight size={17} />
                  </a>
                  <button className="btn btn-ghost" onClick={watchFilm}>
                    <Play size={16} strokeWidth={1.5} />
                    Watch the product film
                  </button>
                </div>
                <div className="hero-reassurance">
                  <span>
                    <Check size={13} />
                    No new app for shops
                  </span>
                  <span>
                    <Check size={13} />
                    No API keys to try
                  </span>
                </div>
              </div>
              <div className="hero-scene">
                <img
                  className="counter-image"
                  src={counterUrl}
                  alt="A miniature kirana counter with grain sacks, a phone and a green delivery tempo"
                  width="800"
                  height="600"
                  fetchPriority="high"
                />
                <div className="hero-voice">
                  <div className="voice-header">
                    <span className="avatar">SK</span>
                    <span>
                      {sample?.order?.shopName ||
                        "A shop’s familiar voice note"}
                    </span>
                    <span style={{ marginLeft: "auto" }}>Kannada</span>
                  </div>
                  <div className="voice-body">
                    <button
                      className="voice-play"
                      onClick={playVoice}
                      aria-label={
                        voicePlaying
                          ? "Pause sample voice note"
                          : "Play sample voice note"
                      }
                    >
                      {voicePlaying ? (
                        <Square size={12} fill="currentColor" />
                      ) : (
                        <Play size={13} fill="currentColor" />
                      )}
                    </button>
                    <Waveform compact />
                    <span className="duration">0:12</span>
                  </div>
                  <p className="voice-words">
                    “eradu case Surya Gold ondu litre,
                    <br />
                    aidu kg sakkare…”
                  </p>
                </div>
                <ArrowRight
                  className="hero-handoff"
                  size={36}
                  strokeWidth={1.5}
                />
                <div className="hero-slip">
                  {sample ? (
                    <OrderSlip order={normalizeOrder(sample)} compact />
                  ) : (
                    <SlipSkeleton />
                  )}
                </div>
              </div>
            </div>
            <div className="hero-process">
              <span className="process-label">
                A familiar voice. A better workflow.
              </span>
              <span>
                <Mic size={17} />
                Voice note
              </span>
              <ArrowRight size={14} />
              <span>
                <ClipboardList size={17} />
                Matched items
              </span>
              <ArrowRight size={14} />
              <span>
                <MessageCircle size={17} />
                Shop confirms
              </span>
              <ArrowRight size={14} />
              <span>
                <Truck size={17} />
                Delivery + Tally
              </span>
            </div>
          </div>
        </section>
        <FilmSection sample={sample} />
        <section className="marketing-section problem-section">
          <div className="marketing-wrap">
            <span className="eyebrow">Sound familiar?</span>
            <h2 className="marketing-title">
              The orders are there.
              <br />
              The retyping shouldn’t be.
            </h2>
            <div className="problem-grid">
              <div className="problem-item">
                <Headphones size={26} strokeWidth={1.5} />
                <h3>A hundred voice notes.</h3>
                <p>
                  A busy order desk, a ringing phone and a long night of
                  listening and retyping.
                </p>
              </div>
              <div className="problem-item">
                <PackageCheck size={26} strokeWidth={1.5} />
                <h3>One word. The wrong pack.</h3>
                <p>
                  “Surya one litre” becomes the five-litre can. A case becomes a
                  single packet.
                </p>
              </div>
              <div className="problem-item">
                <Clock3 size={26} strokeWidth={1.5} />
                <h3>A shop that slipped through.</h3>
                <p>
                  The usual Monday order goes missing in the chat. Nobody
                  notices until the route leaves.
                </p>
              </div>
            </div>
          </div>
        </section>
        <Workflow sample={sample} />
        <section className="marketing-section" id="try-order">
          <div className="marketing-wrap">
            <Trial />
          </div>
        </section>
        <section id="languages" className="marketing-section language-section">
          <div className="marketing-wrap language-grid">
            <div className="language-copy">
              <span className="eyebrow">Local names. Proper matches.</span>
              <h2 className="marketing-title">
                “Sakkare”. “Cheeni”.
                <br />
                The same sugar.
              </h2>
              <p>
                Shops don’t speak in SKU codes. {APP_NAME} understands the names
                they actually use — and learns the right ones when your team
                approves a correction.
              </p>
              <div className="pill-row">
                <span className="pill">ಕನ್ನಡ</span>
                <span className="pill">हिन्दी</span>
                <span className="pill">English</span>
                <span className="pill">A bit of everything</span>
              </div>
              <a
                href="#try-order"
                className="btn btn-ghost"
                style={{ paddingLeft: 0, marginTop: "var(--s-6)" }}
              >
                Try a mixed-language order <ArrowRight size={16} />
              </a>
            </div>
            <div className="alias-list">
              <span className="eyebrow">
                The shop says → Your catalogue says
              </span>
              <div className="alias-row">
                <div>
                  <strong>ಸಕ್ಕರೆ · sakkare · चीनी</strong>
                  <span>Kannada, Latin and Hindi aliases</span>
                </div>
                <span className="alias-result">
                  Sugar
                  <Check
                    size={14}
                    style={{ display: "inline", marginLeft: 8 }}
                  />
                </span>
              </div>
              <div className="alias-row">
                <div>
                  <strong>“Surya ondu litre”</strong>
                  <span>Brand + pack size</span>
                </div>
                <span className="alias-result">
                  Surya Gold
                  <br />
                  Sunflower oil · 1 L
                </span>
              </div>
              <div className="alias-row">
                <div>
                  <strong>“Nandi peti”</strong>
                  <span>Local case name</span>
                </div>
                <span className="alias-result">
                  Nandi biscuits
                  <br />
                  Case, not a packet
                </span>
              </div>
              <div
                className="preview-confirm"
                style={{ marginTop: "var(--s-5)" }}
              >
                <ShieldCheck size={16} />
                An unsure name always goes to review.
              </div>
            </div>
          </div>
        </section>
        <section id="for-the-godown" className="marketing-section">
          <div className="marketing-wrap delivery-layout">
            <div className="delivery-board">
              <div className="delivery-board-head">
                <h3>From the desk to the tempo</h3>
                <span>
                  <Truck size={22} />
                </span>
              </div>
              <p className="board-sub">
                Every confirmed order has a place in the run.
              </p>
              <div className="check-list">
                <span>
                  <Check size={16} />
                  Group shops by beat
                </span>
                <span>
                  <Check size={16} />
                  Check vehicle capacity
                </span>
                <span>
                  <Check size={16} />
                  Combine quantities into one pick list
                </span>
                <span>
                  <Check size={16} />
                  Record delivery at every stop
                </span>
              </div>
              <div
                style={{
                  borderTop: "1px dashed var(--line)",
                  paddingTop: "var(--s-5)",
                  display: "flex",
                  gap: "var(--s-3)",
                  alignItems: "center",
                }}
              >
                <FileCheck2 size={22} style={{ color: "var(--primary)" }} />
                <div>
                  <h3>A loading sheet. Not a guessing game.</h3>
                  <p className="board-sub">
                    Right packs, in reverse stop order.
                  </p>
                </div>
              </div>
            </div>
            <div className="delivery-copy">
              <span className="eyebrow">Built for the godown, too</span>
              <h2 className="marketing-title">
                A clear desk.
                <br />A well-loaded tempo.
              </h2>
              <p>
                Understanding the order is just the start. Put confirmed orders
                into delivery runs, give the team a pick list and let drivers
                update stops from their phones.
              </p>
              <div className="check-list">
                <span>
                  <Check size={17} />
                  Beat-wise delivery planning
                </span>
                <span>
                  <Check size={17} />
                  Pack-specific pick lists and loading sheets
                </span>
                <span>
                  <Check size={17} />
                  Delivered, partly delivered or returned
                </span>
                <span>
                  <Check size={17} />A clear Tally sync log, with retries
                </span>
              </div>
              <Link to="/login" className="btn btn-secondary">
                See the distributor demo <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </section>
        <section className="marketing-section trust-section">
          <div className="marketing-wrap">
            <span className="eyebrow">Fast doesn’t mean careless</span>
            <h2 className="marketing-title">
              The shop’s order.
              <br />
              Always the shop’s decision.
            </h2>
            <div className="trust-grid">
              <div className="trust-item">
                <CheckCheck size={28} strokeWidth={1.5} />
                <h3>Confirmed. Not assumed.</h3>
                <p>
                  Every item, pack and price goes back to the shop. Nothing
                  counts until they say yes.
                </p>
              </div>
              <div className="trust-item">
                <CircleHelp size={28} strokeWidth={1.5} />
                <h3>A person when it matters.</h3>
                <p>
                  Unclear quantities and low-confidence matches land on your
                  review desk, not in the truck.
                </p>
              </div>
              <div className="trust-item">
                <ShieldCheck size={28} strokeWidth={1.5} />
                <h3>Consent comes first.</h3>
                <p>
                  Only opted-in shops receive messages. They can say STOP and
                  opt out at any time.
                </p>
              </div>
            </div>
          </div>
        </section>
        <section id="faq" className="marketing-section">
          <div className="marketing-wrap faq-layout">
            <div>
              <span className="eyebrow">A few things you might ask</span>
              <h2 className="marketing-title">
                Good questions.
                <br />
                Straight answers.
              </h2>
              <p>
                Have something else in mind?
                <br />
                <a
                  href={CREDIT.contact.link}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Talk to us on WhatsApp.
                </a>
              </p>
            </div>
            <div>
              {faqs.map(([q, a]) => (
                <details className="faq-item" key={q}>
                  <summary>
                    {q}
                    <Plus size={18} />
                  </summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
        <section className="final-cta">
          <div className="marketing-wrap">
            <div>
              <h2>
                Speak the list.
                <br />
                We’ll do the rest.
              </h2>
              <p>A simpler order desk starts with one voice note.</p>
            </div>
            <Link to="/login" className="btn">
              Try the demo workspace <ArrowRight size={18} />
            </Link>
          </div>
        </section>
        <section id="contact" className="contact-section">
          <div className="marketing-wrap contact-layout">
            <div className="contact-copy">
              <span className="eyebrow">Let’s talk about your order desk</span>
              <h2>Made for your business.</h2>
              <p>
                Questions, a walkthrough or your next step. We’re a message
                away.
              </p>
            </div>
            <div className="contact-actions">
              <a href="tel:+918861241984" className="contact-number">
                <span>{CREDIT.contact.label}</span>
                {CREDIT.contact.whatsapp}
              </a>
              <WhatsAppButton>
                Talk to mydesignnexus <ArrowUpRight size={16} />
              </WhatsAppButton>
            </div>
          </div>
        </section>
      </main>
      <MarketingFooter />
      <WhatsAppButton floating />
    </div>
  );
}
