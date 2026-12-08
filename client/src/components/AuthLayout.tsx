/*! Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import {
  useEffect,
  useState,
  type ReactNode,
  type InputHTMLAttributes,
} from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Eye, EyeOff, Moon, Sun, ShieldCheck } from "lucide-react";
import { Logo, Credit } from "./Patti";
import "../styles/auth.css";

export function AuthLayout({
  title,
  description,
  children,
}: {
  title: string;
  description: ReactNode;
  children: ReactNode;
}) {
  const [dark, setDark] = useState(() =>
    document.documentElement.classList.contains("dark")
  );
  useEffect(() => {
    const previous = document.title;
    document.title = `${title} — Patti`;
    return () => {
      document.title = previous;
    };
  }, [title]);
  function toggleTheme() {
    const next = !dark;
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("patti-theme", next ? "dark" : "light");
    } catch {
      /* Theme still works without storage. */
    }
    setDark(next);
  }
  return (
    <main className="auth-page">
      <aside className="auth-story" aria-label="About Patti">
        <div className="auth-story-inner">
          <Logo light />
          <div className="auth-story-copy">
            <p className="auth-kicker">The distributor’s order desk</p>
            <p className="auth-story-title">
              Every shop order,
              <br />
              properly listed.
            </p>
            <p>
              Voice notes and texts become clear, itemised orders. Your team
              stays in control, and the shop always confirms.
            </p>
          </div>
          <ol className="auth-slip" aria-label="How orders work">
            <li>
              <span>01</span>
              <div>
                <strong>Shops speak.</strong>
                <p>Kannada, Hindi, English — or a mix.</p>
              </div>
            </li>
            <li>
              <span>02</span>
              <div>
                <strong>Your desk reviews.</strong>
                <p>Check the items, packs and quantities.</p>
              </div>
            </li>
            <li>
              <span>03</span>
              <div>
                <strong>The shop confirms.</strong>
                <p>A clear list, ready for delivery.</p>
              </div>
            </li>
          </ol>
          <p className="auth-story-note">
            <ShieldCheck size={16} aria-hidden="true" /> Demo workspace · No
            live messages
          </p>
        </div>
      </aside>
      <section className="auth-main" aria-labelledby="auth-title">
        <div className="auth-column">
          <nav className="auth-nav" aria-label="Authentication navigation">
            <Link to="/" className="auth-home">
              <ArrowLeft size={16} aria-hidden="true" /> Back to Patti
            </Link>
            <button
              type="button"
              className="auth-theme"
              onClick={toggleTheme}
              aria-label={`Switch to ${dark ? "light" : "dark"} theme`}
            >
              {dark ? (
                <Sun size={20} aria-hidden="true" />
              ) : (
                <Moon size={20} aria-hidden="true" />
              )}
            </button>
          </nav>
          <header className="auth-heading">
            <p className="auth-kicker">Your order desk</p>
            <h1 id="auth-title">{title}</h1>
            <div className="auth-description">{description}</div>
          </header>
          {children}
          <footer className="auth-footer">
            <Credit />
            <div className="auth-legal">
              <Link to="/privacy">Privacy policy</Link>
              <Link to="/terms">Terms of use</Link>
            </div>
          </footer>
        </div>
      </section>
    </main>
  );
}

export function PasswordField({
  id,
  label,
  error,
  hint,
  ...input
}: InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  error?: string;
  hint?: ReactNode;
}) {
  const [visible, setVisible] = useState(false);
  const describedBy =
    [hint ? `${id}-hint` : "", error ? `${id}-error` : ""]
      .filter(Boolean)
      .join(" ") || undefined;
  return (
    <div className="auth-field">
      <label htmlFor={id}>{label}</label>
      <div className="auth-password">
        <input
          {...input}
          id={id}
          type={visible ? "text" : "password"}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
        />
        <button
          type="button"
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          onClick={() => setVisible(!visible)}
        >
          {visible ? (
            <EyeOff size={20} aria-hidden="true" />
          ) : (
            <Eye size={20} aria-hidden="true" />
          )}
        </button>
      </div>
      {hint && (
        <div className="auth-hint" id={`${id}-hint`}>
          {hint}
        </div>
      )}
      {error && (
        <p className="auth-field-error" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}

export function AuthError({ message }: { message: string }) {
  return message ? (
    <div className="auth-notice auth-notice-error" role="alert">
      {message}
    </div>
  ) : null;
}
