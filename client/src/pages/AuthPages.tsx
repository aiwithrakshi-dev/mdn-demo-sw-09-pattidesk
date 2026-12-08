/*! Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import { useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowRight, Loader2 } from "lucide-react";
import { AuthError, AuthLayout, PasswordField } from "@/components/AuthLayout";
import {
  emailError,
  invitationPath,
  passwordError,
} from "@/lib/auth-validation";

type AuthResult = { message: string; demoLink?: string };
function AuthPage() {
  const { pathname } = useLocation();
  const { token = "" } = useParams();
  const navigate = useNavigate();
  const authPath = pathname.replace(/\/+$/, "").toLowerCase();
  const isSignup = authPath === "/signup";
  const isReset = authPath.startsWith("/reset-password");
  const isInvite = authPath.startsWith("/invite");
  const newPassword = isReset || isInvite;
  const [value, setValue] = useState("");
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState("");
  const [invalidToken, setInvalidToken] = useState(false);
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<AuthResult | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const fieldId = isSignup
    ? "invitation-link"
    : newPassword
      ? "new-password"
      : "recovery-email";
  const title = isSignup
    ? "Join your team’s workspace"
    : isReset
      ? "Set a new password"
      : isInvite
        ? "Accept your invitation"
        : "Forgot your password?";
  const description = isSignup
    ? "Team access is invitation-only. Open the link your workspace owner shared, or paste it below."
    : isReset
      ? "Choose a new password for your distributor account."
      : isInvite
        ? "Set a password to activate the account your workspace owner created for you."
        : "Enter your team email to request a password reset.";
  function validate() {
    if (isSignup)
      return invitationPath(value, window.location.origin)
        ? ""
        : "Paste a complete invitation link for this Patti website.";
    return newPassword ? passwordError(value) : emailError(value);
  }
  const issue = touched ? validate() : "";
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    setTouched(true);
    setError("");
    if (validate()) {
      document.getElementById(fieldId)?.focus();
      return;
    }
    if (isSignup) {
      navigate(invitationPath(value, window.location.origin)!);
      return;
    }
    setPending(true);
    try {
      const response = await fetch(
        `/api/v1/auth/${isReset ? "reset-password" : isInvite ? "accept-invite" : "forgot-password"}`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            newPassword ? { token, password: value } : { email: value.trim() }
          ),
        }
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (data.error?.code === "INVALID_TOKEN") setInvalidToken(true);
        throw new Error(
          data.error?.message ||
            "Unable to complete your request. Please try again."
        );
      }
      const link =
        typeof data.demoLink === "string" &&
        /^\/reset-password\/[A-Za-z0-9_-]+$/.test(data.demoLink)
          ? data.demoLink
          : undefined;
      setResult({
        message: data.message || "Your request was received.",
        demoLink: link,
      });
      setValue("");
      requestAnimationFrame(() => resultRef.current?.focus());
    } catch (caught) {
      setError(
        caught instanceof TypeError
          ? "We couldn’t reach the workspace. Check your connection and try again."
          : caught instanceof Error
            ? caught.message
            : "Unable to complete your request."
      );
    } finally {
      setPending(false);
    }
  }
  return (
    <AuthLayout title={title} description={<p>{description}</p>}>
      {result ? (
        <div className="auth-form">
          <div
            className="auth-notice"
            role="status"
            tabIndex={-1}
            ref={resultRef}
          >
            <p>{result.message}</p>
            {result.demoLink && (
              <p>
                <Link to={result.demoLink}>Open demo password reset</Link>
              </p>
            )}
          </div>
          <Link to="/login" className="auth-primary">
            Back to log in <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <form
          className="auth-form"
          onSubmit={submit}
          noValidate
          aria-busy={pending}
        >
          {newPassword ? (
            <PasswordField
              id={fieldId}
              name="password"
              label="New password"
              autoComplete="new-password"
              required
              minLength={10}
              maxLength={128}
              value={value}
              onChange={e => setValue(e.target.value)}
              onBlur={() => setTouched(true)}
              error={issue}
              hint="Use 10–128 characters, including a letter and a number. Avoid common passwords."
            />
          ) : (
            <div className="auth-field">
              <label htmlFor={fieldId}>
                {isSignup ? "Invitation link" : "Email address"}
              </label>
              <input
                id={fieldId}
                name={isSignup ? "invitation" : "email"}
                type={isSignup ? "text" : "email"}
                inputMode={isSignup ? "url" : "email"}
                autoComplete={isSignup ? "off" : "email"}
                autoCapitalize="none"
                spellCheck={false}
                required
                maxLength={isSignup ? 2048 : 254}
                value={value}
                onChange={e => setValue(e.target.value)}
                onBlur={() => setTouched(true)}
                placeholder={
                  isSignup
                    ? "Paste your invitation link"
                    : "you@distributor.com"
                }
                aria-invalid={Boolean(issue)}
                aria-describedby={issue ? `${fieldId}-error` : undefined}
              />
              {issue && (
                <p className="auth-field-error" id={`${fieldId}-error`}>
                  {issue}
                </p>
              )}
            </div>
          )}
          <AuthError message={error} />
          {invalidToken && (
            <p className="auth-hint">
              {isInvite ? (
                "Ask your workspace owner for a fresh invitation. Invitations last 7 days and work once."
              ) : (
                <Link to="/forgot-password">
                  Request a new password reset link
                </Link>
              )}
            </p>
          )}
          <button type="submit" className="auth-primary" disabled={pending}>
            {pending
              ? "Please wait…"
              : isSignup
                ? "Continue with invitation"
                : isInvite
                  ? "Join workspace"
                  : isReset
                    ? "Save new password"
                    : "Request reset link"}
            {pending ? (
              <Loader2 className="auth-spinner" size={18} aria-hidden="true" />
            ) : (
              <ArrowRight size={18} aria-hidden="true" />
            )}
          </button>
          {!newPassword && !isSignup && (
            <p className="auth-hint">
              Demo mode: if the account exists, its reset link appears here
              instead of being emailed. The link is valid for 30 minutes.
            </p>
          )}
          {isSignup && (
            <div className="auth-notice">
              <p>
                No invitation yet? Ask your distributor’s workspace owner to
                invite your team email from Team settings.
              </p>
            </div>
          )}
          <Link to="/login" className="auth-secondary">
            {isSignup ? "Already have an account? Log in" : "Back to log in"}
          </Link>
        </form>
      )}
    </AuthLayout>
  );
}

export default function AuthPages() {
  const { pathname } = useLocation();
  return <AuthPage key={pathname} />;
}
