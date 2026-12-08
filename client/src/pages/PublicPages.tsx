/*! Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import { Link, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  BookOpen,
  Mic,
  MessageCircle,
  ShieldCheck,
  Truck,
  ClipboardList,
  Play,
} from "lucide-react";
import { MarketingHeader, MarketingFooter, Trial } from "./Landing";
import { WhatsAppButton } from "@/components/Patti";
import { CREDIT, APP_NAME } from "@shared/credits";
export default function PublicPages() {
  const { pathname } = useLocation();
  const { data: film } = useQuery({
    queryKey: ["film-metadata"],
    queryFn: async () => {
      const r = await fetch("/film.json");
      return r.ok ? r.json() : null;
    },
    retry: false,
  });
  return (
    <>
      <MarketingHeader />
      <main className="public-page marketing-wrap">
        {pathname === "/try" ? (
          <>
            <span className="eyebrow">Demo catalogue · No real messages</span>
            <h1>Try a voice order.</h1>
            <Trial standalone />
          </>
        ) : pathname === "/privacy" ? (
          <>
            <span className="eyebrow">Your data, with care</span>
            <h1>Privacy policy</h1>
            <p>
              {APP_NAME} uses retailer contact details, messages and voice notes
              to help distributors understand, confirm and fulfil orders. Demo
              shops and brands are fictional. The simulator sends no real
              WhatsApp messages.
            </p>
            <h2>What we keep</h2>
            <p>
              Workspace account information, catalogue and price data, retailer
              consent, ordering conversations, transcripts, orders and delivery
              records are kept in the application’s managed database. Uploaded
              recordings are stored separately with access controlled by the
              distributor workspace.
            </p>
            <h2>Consent and choice</h2>
            <p>
              Shops must opt in before receiving messages. A STOP reply opts the
              shop out. Order data is used for the distributor’s ordering
              process, not third-party advertising. Contact the distributor to
              request access, corrections or deletion of your records.
            </p>
            <h2>Voice recordings</h2>
            <p>
              Recordings may be sent to the built-in transcription service to
              extract the order. Do not include unrelated personal or sensitive
              information. Audio retention and deletion must be configured and
              verified before use with live customer data.
            </p>
            <h2>Contact</h2>
            <p>
              Questions about the website can be sent to mydesignnexus on
              WhatsApp at {CREDIT.contact.whatsapp}.
            </p>
          </>
        ) : pathname === "/terms" ? (
          <>
            <span className="eyebrow">Clear expectations</span>
            <h1>Terms of use</h1>
            <p>
              {APP_NAME} helps distributors capture, review and fulfil retailer
              orders. The currently supplied demo workspace uses fictional
              catalogue and shop information, simulated WhatsApp delivery and
              simulated Tally sync.
            </p>
            <h2>Check every order</h2>
            <p>
              A retailer’s explicit confirmation is required before an order is
              treated as confirmed. Staff remain responsible for reviewing
              uncertain items, correct packs, applicable price lists and
              fulfilment availability.
            </p>
            <h2>No payments or financial advice</h2>
            <p>
              The demo plan has no billing. The app does not collect payments,
              provide credit or lending, or provide tax advice. Order totals are
              informational and collection stays in the distributor’s existing
              process.
            </p>
            <h2>Live integrations</h2>
            <p>
              Live WhatsApp and Tally require the distributor’s approved
              configuration. A simulated message or sync is not evidence of an
              external delivery or an entry in real accounting records.
            </p>
            <h2>Responsible use</h2>
            <p>
              Use only data you are authorised to process. Record opt-in
              accurately, respect opt-out requests and review role permissions
              before inviting staff.
            </p>
          </>
        ) : pathname === "/guides" ? (
          <>
            <span className="eyebrow">A quick tour of the order desk</span>
            <h1>See how {APP_NAME} works.</h1>
            <p>
              Follow an order from the shop’s voice note to the distributor’s
              review desk and delivery run. All demonstrations use the fictional
              demo workspace.
            </p>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))",
                gap: "var(--s-6)",
                marginTop: "var(--s-8)",
              }}
            >
              {[
                {
                  title: "Speak the order",
                  text: "Send text or a voice fixture through the shop simulator.",
                  icon: Mic,
                  route: "simulator",
                },
                {
                  title: "From voice to items",
                  text: "Check the transcript, matched packs and tier prices.",
                  icon: ClipboardList,
                  route: "",
                },
                {
                  title: "The shop confirms",
                  text: "Review the itemised reply and send an explicit confirmation.",
                  icon: MessageCircle,
                  route: "simulator",
                },
                {
                  title: "Your review desk",
                  text: "Choose a SKU for an unsure line and approve a local alias.",
                  icon: ShieldCheck,
                  route: "review",
                },
                {
                  title: "Catalogue and prices",
                  text: "Browse products, pack sizes and approved names.",
                  icon: BookOpen,
                  route: "catalog",
                },
                {
                  title: "Delivery runs",
                  text: "Plan confirmed orders into runs and update stops.",
                  icon: Truck,
                  route: "runs",
                },
                {
                  title: "Tally and insights",
                  text: "Inspect simulated accounting statuses, retries and daily reports.",
                  icon: ClipboardList,
                  route: "tally",
                },
              ].map((g, i) => (
                <article
                  key={g.title}
                  style={{
                    padding: "var(--s-6)",
                    border: "1px solid var(--line)",
                    borderRadius: "var(--r-md)",
                    background: "var(--surface)",
                  }}
                >
                  <g.icon
                    size={24}
                    style={{
                      color: "var(--primary)",
                      marginBottom: "var(--s-4)",
                    }}
                  />
                  <h2>{g.title}</h2>
                  <p>{g.text}</p>
                  {film?.clips?.[i] ? (
                    <video
                      controls
                      playsInline
                      preload="none"
                      crossOrigin="anonymous"
                      src={film.clips[i]}
                      style={{ width: "100%", aspectRatio: "16/9" }}
                    />
                  ) : (
                    <Link to="/login" className="btn btn-secondary btn-sm">
                      Explore in the demo <ArrowRight size={15} />
                    </Link>
                  )}
                </article>
              ))}
            </div>
            <a
              href="/#film"
              className="btn btn-primary"
              style={{ marginTop: "var(--s-8)" }}
            >
              <Play size={17} />
              Watch the full product film
            </a>
          </>
        ) : (
          <>
            <span className="eyebrow">A little off the beat</span>
            <h1>We couldn’t find that page.</h1>
            <p>
              The link may have changed. Your order desk is still right where
              you left it.
            </p>
            <Link to="/" className="btn btn-primary">
              Back to {APP_NAME} <ArrowRight size={16} />
            </Link>
          </>
        )}
      </main>
      <MarketingFooter />
      <WhatsAppButton floating />
    </>
  );
}
