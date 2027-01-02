"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Menu, LogIn, Music, Shield, User, X, Settings, AlertCircle, ShoppingCart, HelpCircle, LogOut, LayoutDashboard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useAdmin } from "@/hooks/useAdmin";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import CartButton from '@/components/cart/CartButton';
import HolidayModeBanner from '@/components/HolidayModeBanner';

const Header = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [isScrolled, setIsScrolled] = React.useState(false);
  const mobileMenuRef = React.useRef<HTMLDivElement>(null);
  const menuButtonRef = React.useRef<HTMLButtonElement>(null);
  const hasOpenedMenuRef = React.useRef(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { isAdmin, user } = useAdmin();

  const closeMobileMenu = React.useCallback(() => setMobileMenuOpen(false), []);

  // Handle scroll effect
  React.useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    // Sync on mount too: iOS can restore a scrolled page without a scroll event.
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Close the menu whenever the route changes (including browser back/forward).
  React.useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

  // Close if the viewport grows to desktop, otherwise the body stays locked
  // while the lg:hidden overlay disappears.
  React.useEffect(() => {
    const mql = window.matchMedia("(min-width: 1024px)");
    const onChange = () => {
      if (mql.matches) setMobileMenuOpen(false);
    };
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  // iOS-safe body scroll lock while the mobile menu is open.
  useBodyScrollLock(mobileMenuOpen);

  // Resync the header style after the scroll lock is released.
  React.useEffect(() => {
    if (!mobileMenuOpen) setIsScrolled(window.scrollY > 20);
  }, [mobileMenuOpen]);

  // Keep keyboard focus inside the open dialog and restore it to the trigger.
  React.useEffect(() => {
    if (mobileMenuOpen) {
      hasOpenedMenuRef.current = true;
      const closeButton = mobileMenuRef.current?.querySelector<HTMLElement>("[data-menu-close]");
      closeButton?.focus({ preventScroll: true });
      return;
    }
    if (hasOpenedMenuRef.current) {
      hasOpenedMenuRef.current = false;
      menuButtonRef.current?.focus({ preventScroll: true });
    }
  }, [mobileMenuOpen]);

  React.useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileMenuOpen(false);
        return;
      }
      if (e.key !== "Tab") return;
      const focusables = mobileMenuRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled])'
      );
      if (!focusables || focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [mobileMenuOpen]);

  const handleLogout = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      setMobileMenuOpen(false);
      toast({
        title: "Logged out",
        description: "You have been successfully logged out.",
      });
      navigate('/');
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to log out. Please try again.",
        variant: "destructive",
      });
    }
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <header 
      className={cn(
        "fixed top-0 left-0 right-0 z-50 transition-[padding,background-color,box-shadow] duration-300 ease-in-out",
        isScrolled 
          ? "bg-white/95 shadow-md py-2" 
          : "bg-accent py-4"
      )}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 md:h-16">
          {/* Logo */}
          <div className="flex-shrink-0 flex items-center">
            <Link to="/" className="flex items-center group">
              <img 
                loading="eager"
                decoding="async"
                // React 18 only passes the lowercase spelling through to the DOM.
                {...{ fetchpriority: "high" }}
                className={cn(
                  "h-10 md:h-14 w-auto rounded-xl shadow-md transition-all duration-500",
                  isScrolled ? "scale-90" : "scale-100"
                )} 
                src="/pasted-image-2025-09-19T05-15-20-729Z.png" 
                alt="Piano Backings By Daniele Logo"
              />
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center space-x-1">
            <Button
              asChild
              className={cn(
                "px-6 py-2.5 rounded-full text-sm font-black transition-all duration-300 shadow-lg hover:-translate-y-0.5 active:translate-y-0",
                isScrolled
                  ? "bg-primary text-white hover:bg-primary/90"
                  : "bg-white text-accent hover:bg-gray-100",
                isActive('/form-page') && "ring-2 ring-white ring-offset-2 ring-offset-accent"
              )}
            >
              <Link to="/form-page" aria-current={isActive("/form-page") ? "page" : undefined}>
                <Music className="mr-2 h-4 w-4" />
                Order Track
              </Link>
            </Button>

            <Button
              asChild
              variant="ghost"
              className={cn(
                "px-4 rounded-full font-bold transition-colors",
                isScrolled ? "text-primary hover:bg-primary/5" : "text-white hover:bg-white/20",
                isActive('/shop') && (isScrolled ? "bg-primary/10" : "bg-white/20")
              )}
            >
              <Link to="/shop" aria-current={isActive("/shop") ? "page" : undefined}>
                <ShoppingCart className="mr-2 h-4 w-4" />
                Shop
              </Link>
            </Button>

            <Button
              asChild
              variant="ghost"
              className={cn(
                "px-4 rounded-full font-bold transition-colors",
                isScrolled ? "text-primary hover:bg-primary/5" : "text-white hover:bg-white/20",
                isActive('/about') && (isScrolled ? "bg-primary/10" : "bg-white/20")
              )}
            >
              <Link to="/about" aria-current={isActive("/about") ? "page" : undefined}>
                <HelpCircle className="mr-2 h-4 w-4" />
                About
              </Link>
            </Button>

            {user && (
              <Button
                asChild
                variant="ghost"
                className={cn(
                  "px-4 rounded-full font-bold transition-colors",
                  isScrolled ? "text-primary hover:bg-primary/5" : "text-white hover:bg-white/20",
                  isActive('/user-dashboard') && (isScrolled ? "bg-primary/10" : "bg-white/20")
                )}
              >
                <Link to="/user-dashboard" aria-current={isActive("/user-dashboard") ? "page" : undefined}>
                  <User className="mr-2 h-4 w-4" />
                  My Tracks
                </Link>
              </Button>
            )}
            
            {isAdmin && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button 
                    variant="ghost" 
                    className={cn(
                      "px-4 rounded-full font-bold transition-colors",
                      isScrolled ? "text-primary hover:bg-primary/5" : "text-white hover:bg-white/20",
                      location.pathname.startsWith('/admin') && (isScrolled ? "bg-primary/10" : "bg-white/20")
                    )}
                  >
                    <Shield className="mr-2 h-4 w-4" />
                    Admin
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56 rounded-2xl shadow-2xl border-none p-2 mt-2">
                  <DropdownMenuLabel className="px-3 py-2 text-xs font-black uppercase tracking-widest text-gray-400">Management</DropdownMenuLabel>
                  <DropdownMenuSeparator className="bg-gray-100" />
                  <DropdownMenuItem asChild className="rounded-xl cursor-pointer">
                    <Link to="/admin" className="flex items-center w-full py-2">
                      <LayoutDashboard className="mr-3 h-4 w-4" /> Dashboard
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild className="rounded-xl cursor-pointer">
                    <Link to="/admin?tab=feedback" className="flex items-center w-full py-2">
                      <AlertCircle className="mr-3 h-4 w-4" /> Feedback
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild className="rounded-xl cursor-pointer">
                    <Link to="/admin?tab=operations" className="flex items-center w-full py-2">
                      <Settings className="mr-3 h-4 w-4" /> Settings
                    </Link>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            
            <CartButton className={isScrolled ? "text-primary hover:bg-primary/5" : "text-white hover:bg-white/20"} />

            <div className="pl-2 border-l border-white/20 ml-2">
              {user ? (
                <Button
                  onClick={handleLogout}
                  variant="ghost"
                  size="icon"
                  className={cn(
                    "rounded-full transition-colors",
                    isScrolled ? "text-primary hover:bg-primary/5" : "text-white hover:bg-white/20"
                  )}
                  title="Logout"
                  aria-label="Logout"
                >
                  <LogOut className="h-5 w-5" />
                </Button>
              ) : (
                <Button
                  asChild
                  variant="ghost"
                  className={cn(
                    "px-4 rounded-full font-bold transition-colors",
                    isScrolled ? "text-primary hover:bg-primary/5" : "text-white hover:bg-white/20"
                  )}
                >
                  <Link to="/login">
                    <LogIn className="mr-2 h-4 w-4" />
                    Login
                  </Link>
                </Button>
              )}
            </div>
          </nav>

          {/* Mobile menu button */}
          <div className="lg:hidden flex items-center gap-1">
            <CartButton className={cn("touch-manipulation", isScrolled ? "text-primary hover:bg-primary/5" : "text-white hover:bg-white/20")} />
            <Button
              ref={menuButtonRef}
              variant="ghost"
              size="icon"
              className={cn(
                "rounded-full transition-colors touch-manipulation",
                isScrolled ? "text-primary hover:bg-primary/5" : "text-white hover:bg-white/20"
              )}
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              aria-haspopup="dialog"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav"
            >
              <Menu className="h-6 w-6" />
            </Button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Overlay
          Rendered in a body portal so it is not trapped by the header's
          stacking context or clipped to the header box on iOS Safari. */}
      {mobileMenuOpen && typeof document !== "undefined" && createPortal(
        <div className="lg:hidden fixed inset-0 z-[100]">
          <div
            className="absolute inset-0 bg-black/60 transition-opacity duration-300"
            onClick={closeMobileMenu}
            aria-hidden="true"
          />

          <div
            ref={mobileMenuRef}
            id="mobile-nav"
            role="dialog"
            aria-modal="true"
            aria-label="Site navigation"
            className="fixed inset-y-0 right-0 h-[100dvh] max-h-[100dvh] w-full max-w-xs"
          >
            <div className="h-full flex flex-col bg-primary text-white shadow-2xl">
              <div className="px-6 py-8 flex items-center justify-between border-b border-white/10 shrink-0">
                <img loading="lazy" decoding="async" className="h-10 w-auto rounded-xl" src="/pasted-image-2025-09-19T05-15-20-729Z.png" alt="Piano Backings by Daniele" />
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-white hover:bg-white/10 rounded-full"
                  onClick={closeMobileMenu}
                  aria-label="Close menu"
                  data-menu-close
                >
                  <X className="h-6 w-6" />
                </Button>
              </div>
              
              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain py-8 px-6 [-webkit-overflow-scrolling:touch]">
                <nav className="space-y-4">
                  <Link
                    to="/form-page"
                    aria-current={isActive("/form-page") ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-4 p-4 rounded-2xl bg-accent text-white font-black text-lg shadow-xl active:scale-95 transition-all",
                      isActive('/form-page') && "ring-2 ring-white ring-offset-2 ring-offset-primary"
                    )}
                    onClick={closeMobileMenu}
                  >
                    <Music className="h-6 w-6" /> Order Track
                  </Link>

                  <Link 
                    to="/shop"
                    aria-current={isActive("/shop") ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-4 p-4 rounded-2xl font-bold text-lg transition-colors",
                      isActive('/shop') ? "bg-white/10" : "hover:bg-white/5"
                    )}
                    onClick={closeMobileMenu}
                  >
                    <ShoppingCart className="h-6 w-6" /> Shop
                  </Link>

                  <Link 
                    to="/about"
                    aria-current={isActive("/about") ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-4 p-4 rounded-2xl font-bold text-lg transition-colors",
                      isActive('/about') ? "bg-white/10" : "hover:bg-white/5"
                    )}
                    onClick={closeMobileMenu}
                  >
                    <HelpCircle className="h-6 w-6" /> About
                  </Link>
                  
                  {user && (
                    <Link 
                      to="/user-dashboard"
                      aria-current={isActive("/user-dashboard") ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-4 p-4 rounded-2xl font-bold text-lg transition-colors",
                        isActive('/user-dashboard') ? "bg-white/10" : "hover:bg-white/5"
                      )}
                      onClick={closeMobileMenu}
                    >
                      <User className="h-6 w-6" /> My Tracks
                    </Link>
                  )}

                  {isAdmin && (
                    <Link 
                      to="/admin"
                      className="flex items-center gap-4 p-4 rounded-2xl font-bold text-lg hover:bg-white/5"
                      onClick={closeMobileMenu}
                    >
                      <Shield className="h-6 w-6" /> Admin Dashboard
                    </Link>
                  )}
                </nav>
              </div>
              
              <div className="p-6 border-t border-white/10 shrink-0">
                {user ? (
                  <Button 
                    onClick={handleLogout}
                    variant="outline" 
                    className="w-full justify-center py-6 rounded-2xl border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white font-bold"
                  >
                    <LogOut className="mr-2 h-5 w-5" /> Logout
                  </Button>
                ) : (
                  <Button
                    asChild
                    className="w-full justify-center py-6 rounded-2xl bg-white text-primary hover:bg-gray-100 font-bold"
                  >
                    <Link to="/login" onClick={closeMobileMenu}>
                      <LogIn className="mr-2 h-5 w-5" /> Login
                    </Link>
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
      <HolidayModeBanner />
    </header>
  );
};

export default Header;
