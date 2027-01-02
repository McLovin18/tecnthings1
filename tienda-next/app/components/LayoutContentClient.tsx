"use client";
import { useOnboarding } from "../context/OnboardingContext";
import { usePathname } from "next/navigation";
import { UserProvider, useUser } from "../context/UserContext";
import Navbar from "./Navbar";
import Footer from "./Footer";
import ToastContainer from "./ToastContainer";
import { useTrackPageView } from "../lib/useAnalytics";
import MiniCartDrawer from "./MiniCartDrawer";

export default function LayoutContentClient({ children }: { children: React.ReactNode }) {
  const { showWelcomeGlobal } = useOnboarding();
  const pathname = usePathname();

  // Track page views globally
  useTrackPageView();

  // Si estamos en /login y showWelcomeGlobal, solo renderiza children (el modal)
  if (pathname === "/login" && showWelcomeGlobal) {
    return <>{children}</>;
  }

  return (
    <UserProvider>
      <ToastContainer />
      <Navbar />
      {children}
      <Footer />
      <MiniCartDrawerWrapper />
    </UserProvider>
  );
}

// Wrapper component to access UserContext inside the provider
function MiniCartDrawerWrapper() {
  const { miniCartOpen, setMiniCartOpen, lastAddedProduct } = useUser();
  console.log("MiniCartDrawerWrapper render:", { miniCartOpen, lastAddedProduct });
  return (
    <MiniCartDrawer
      isOpen={miniCartOpen}
      onClose={() => setMiniCartOpen(false)}
      addedProduct={lastAddedProduct}
    />
  );
}