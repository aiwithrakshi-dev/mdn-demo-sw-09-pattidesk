/*! Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
export function emailError(value: string): string {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
    ? ""
    : "Enter a valid team email address.";
}
export function passwordError(value: string): string {
  if (value.length < 10 || value.length > 128)
    return "Use 10–128 characters for your password.";
  if (!/[A-Za-z]/.test(value) || !/[0-9]/.test(value))
    return "Include at least one letter and one number.";
  if (
    ["password123", "password1234", "1234567890", "qwerty12345"].includes(
      value.toLowerCase()
    )
  )
    return "Choose a less common password.";
  return "";
}
export function safeAuthDestination(
  value: string | null,
  admin = true
): string {
  if (
    !value ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\")
  )
    return "/app";
  try {
    const url = new URL(value, "https://patti.invalid");
    const roots = admin ? ["/app", "/admin"] : ["/app"];
    return url.origin === "https://patti.invalid" &&
      roots.some(
        root => url.pathname === root || url.pathname.startsWith(root + "/")
      )
      ? url.pathname + url.search + url.hash
      : "/app";
  } catch {
    return "/app";
  }
}
export function invitationPath(value: string, origin: string): string | null {
  try {
    const url = new URL(value.trim(), origin);
    return url.origin === origin &&
      !url.username &&
      !url.password &&
      /^\/invite\/[A-Za-z0-9_-]{20,128}\/?$/.test(url.pathname)
      ? url.pathname.replace(/\/$/, "")
      : null;
  } catch {
    return null;
  }
}
