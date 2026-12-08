/*! Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { Toaster } from "sonner";
import ErrorBoundary from "./components/ErrorBoundary";
import Landing from "./pages/Landing";
import PublicPages from "./pages/PublicPages";
const Login = lazy(() => import("./pages/Login"));
const AuthPages = lazy(() => import("./pages/AuthPages"));
const Workspace = lazy(() => import("./pages/Workspace"));
function Loading() {
  return (
    <main className="public-page marketing-wrap" aria-label="Loading page">
      <div className="skeleton skeleton-line short" />
      <div className="skeleton skeleton-line" />
    </main>
  );
}
function ScrollRestore() {
  const location = useLocation();
  useEffect(() => {
    if (!location.hash) window.scrollTo(0, 0);
  }, [location.pathname]);
  return null;
}
export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Suspense fallback={<Loading />}>
          <ScrollRestore />
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<AuthPages />} />
            <Route path="/forgot-password" element={<AuthPages />} />
            <Route path="/reset-password/:token" element={<AuthPages />} />
            <Route path="/invite/:token" element={<AuthPages />} />
            <Route path="/app/*" element={<Workspace />} />
            <Route path="/admin/*" element={<Workspace />} />
            <Route path="*" element={<PublicPages />} />
          </Routes>
        </Suspense>
        <Toaster richColors position="bottom-right" />
      </BrowserRouter>
    </ErrorBoundary>
  );
}
