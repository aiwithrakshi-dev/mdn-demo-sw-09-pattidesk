/*! Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import { ArrowRight, Loader2, LockKeyhole } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AuthError, AuthLayout, PasswordField } from "@/components/AuthLayout";
import { emailError, safeAuthDestination } from "@/lib/auth-validation";

const DEMO_PASSWORD = "Demo@12345";
const DEMO_ACCOUNTS = [
  { email: "owner@manjunatha.demo", role: "Owner" },
  { email: "desk@manjunatha.demo", role: "Order desk" },
  { email: "delivery@manjunatha.demo", role: "Delivery manager" },
  { email: "sales@manjunatha.demo", role: "Salesman" },
  { email: "accounts@manjunatha.demo", role: "Accounts" },
  { email: "owner@mysurufresh.demo", role: "Owner · Mysuru Fresh" },
  { email: "admin@patti.demo", role: "Platform admin" },
];

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [touched, setTouched] = useState({ email: false, password: false });
  const emailRef = useRef<HTMLInputElement>(null);
  const emailIssue = touched.email ? emailError(email) : "";
  const passwordIssue =
    touched.password && !password ? "Enter your password." : "";
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    setError("");
    setTouched({ email: true, password: true });
    if (emailError(email) || !password) {
      if (emailError(email)) emailRef.current?.focus();
      else document.getElementById("login-password")?.focus();
      return;
    }
    setPending(true);
    try {
      const response = await fetch("/api/v1/auth/login", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok)
        throw new Error(
          body?.error?.message ||
            "Unable to log in. Try again or reset your password."
        );
      navigate(
        safeAuthDestination(
          new URLSearchParams(location.search).get("next"),
          body.user?.role === "platform_admin"
        ),
        { replace: true }
      );
    } catch (caught) {
      setError(
        caught instanceof TypeError
          ? "We couldn’t reach the workspace. Check your connection and try again."
          : caught instanceof Error
            ? caught.message
            : "Unable to log in. Please try again."
      );
    } finally {
      setPending(false);
    }
  }
  function chooseDemo(account: (typeof DEMO_ACCOUNTS)[number]) {
    setEmail(account.email);
    setPassword(DEMO_PASSWORD);
    setError("");
    setTouched({ email: false, password: false });
    emailRef.current?.focus();
  }
  return (
    <AuthLayout
      title="Log in to your workspace"
      description={
        <p>Use your distributor account to pick up where the desk left off.</p>
      }
    >
      <form
        className="auth-form"
        onSubmit={submit}
        noValidate
        aria-busy={pending}
      >
        <div className="auth-field">
          <label htmlFor="login-email">Email address</label>
          <input
            ref={emailRef}
            id="login-email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            required
            maxLength={254}
            value={email}
            onChange={e => {
              setEmail(e.target.value);
              setError("");
            }}
            onBlur={() => setTouched(t => ({ ...t, email: true }))}
            placeholder="you@distributor.com"
            aria-invalid={Boolean(emailIssue)}
            aria-describedby={emailIssue ? "login-email-error" : undefined}
          />
          {emailIssue && (
            <p className="auth-field-error" id="login-email-error">
              {emailIssue}
            </p>
          )}
        </div>
        <PasswordField
          id="login-password"
          name="password"
          label="Password"
          autoComplete="current-password"
          required
          maxLength={200}
          value={password}
          onChange={e => {
            setPassword(e.target.value);
            setError("");
          }}
          onBlur={() => setTouched(t => ({ ...t, password: true }))}
          error={passwordIssue}
        />
        <Link className="auth-forgot" to="/forgot-password">
          Forgot password?
        </Link>
        <AuthError message={error} />
        <button className="auth-primary" type="submit" disabled={pending}>
          {pending ? "Checking workspace…" : "Log in"}
          {pending ? (
            <Loader2 size={18} className="auth-spinner" aria-hidden="true" />
          ) : (
            <ArrowRight size={18} aria-hidden="true" />
          )}
        </button>
        <p className="auth-session">
          <LockKeyhole size={16} aria-hidden="true" /> Protected session · 12
          hours
        </p>
      </form>
      <Link className="auth-secondary" to="/signup">
        New to your team? Join with an invitation
      </Link>
      <details className="auth-demo">
        <summary>Try a demo account</summary>
        <p>
          Demo only · No live messages. Choose a role to fill the form, then log
          in. Password: <code>{DEMO_PASSWORD}</code>.
        </p>
        <div className="auth-demo-grid">
          {DEMO_ACCOUNTS.map(account => (
            <button
              type="button"
              className="auth-demo-account"
              key={account.email}
              onClick={() => chooseDemo(account)}
              disabled={pending}
              aria-pressed={email === account.email}
            >
              <span>
                <strong>{account.role}</strong>
                <small>{account.email}</small>
              </span>
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          ))}
        </div>
      </details>
    </AuthLayout>
  );
}
