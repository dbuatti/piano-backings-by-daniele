"use client";

import * as React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Menu, LogIn, Music, Shield, User, X, Settings, AlertCircle, ShoppingCart, HelpCircle, LogOut, LayoutDashboard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useAdmin } from "@/hooks/useAdmin";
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
  const location = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { isAdmin, user } = useAdmin();

  // Handle scroll effect
  React.useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Lock body scroll + close on Escape when mobile menu is open
  React.useEffect(() => {
    if (!mobileMenuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [mobileMenuOpen]);

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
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
        "fixed top-0 left-0 right-0 z-50 transition-all duration-500 ease-in-out",
        isScrolled 
          ? "bg-white/80 backdrop-blur-lg shadow-md py-2" 
          : "bg-accent py-4"
      )}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 md:h-16">
          {/* Logo */}
          <div className="flex-shrink-0 flex items-center">
            <Link to="/" className="flex items-center group">
              <img 
                loading="eager" decoding="async" fetchPriority="high" className={cn(
                  "h-10 md:h-14 w-auto rounded-xl shadow-md transition-all duration-500",
                  isScrolled ? "scale-90" : "scale-100"
                )} 
                src="/pasted-image-2025-09-19T05-15-20-729Z.png" 
                alt="Piano Backings By Daniele Logo"
              />
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-1">
            <Link to="/form-page" aria-current={isActive("/form-page") ? "page" : undefined}>
              <Button
                className={cn(
                  "px-6 py-2.5 rounded-full text-sm font-black transition-all duration-300 shadow-lg hover:-translate-y-0.5 active:translate-y-0",
                  isScrolled
                    ? "bg-primary text-white hover:bg-primary/90"
                    : "bg-white text-accent hover:bg-gray-100",
                  isActive('/form-page') && "ring-2 ring-white ring-offset-2 ring-offset-accent"
                )}
              >
                <Music className="mr-2 h-4 w-4" />
                Order Track
              </Button>
            </Link>
            
            <Link to="/shop" aria-current={isActive("/shop") ? "page" : undefined}>
              <Button 
                variant="ghost" 
                className={cn(
                  "px-4 rounded-full font-bold transition-colors",
                  isScrolled ? "text-primary hover:bg-primary/5" : "text-white hover:bg-white/20",
                  isActive('/shop') && (isScrolled ? "bg-primary/10" : "bg-white/20")
                )}
              >
                <ShoppingCart className="mr-2 h-4 w-4" />
                Shop
              </Button>
            </Link>

            <Link to="/about" aria-current={isActive("/about") ? "page" : undefined}>
              <Button 
                variant="ghost" 
                className={cn(
                  "px-4 rounded-full font-bold transition-colors",
                  isScrolled ? "text-primary hover:bg-primary/5" : "text-white hover:bg-white/20",
                  isActive('/about') && (isScrolled ? "bg-primary/10" : "bg-white/20")
                )}
              >
                <HelpCircle className="mr-2 h-4 w-4" />
                About
              </Button>
            </Link>

            {user && (
              <Link to="/user-dashboard" aria-current={isActive("/user-dashboard") ? "page" : undefined}>
                <Button 
                  variant="ghost" 
                  className={cn(
                    "px-4 rounded-full font-bold transition-colors",
                    isScrolled ? "text-primary hover:bg-primary/5" : "text-white hover:bg-white/20",
                    isActive('/user-dashboard') && (isScrolled ? "bg-primary/10" : "bg-white/20")
                  )}
                >
                  <User className="mr-2 h-4 w-4" />
                  My Tracks
                </Button>
              </Link>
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
                <Link to="/login">
                  <Button 
                    variant="ghost" 
                    className={cn(
                      "px-4 rounded-full font-bold transition-colors",
                      isScrolled ? "text-primary hover:bg-primary/5" : "text-white hover:bg-white/20"
                    )}
                  >
                    <LogIn className="mr-2 h-4 w-4" />
                    Login
                  </Button>
                </Link>
              )}
            </div>
          </nav>

          {/* Mobile menu button */}
          <div className="md:hidden flex items-center gap-1">
            <CartButton className={isScrolled ? "text-primary hover:bg-primary/5" : "text-white hover:bg-white/20"} />
            <Button
              variant="ghost"
              size="icon"
              className={cn(
                "rounded-full transition-colors",
                isScrolled ? "text-primary hover:bg-primary/5" : "text-white hover:bg-white/20"
              )}
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav"
            >
              <Menu className="h-6 w-6" />
            </Button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Overlay */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-[100]">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />

          <div
            id="mobile-nav"
            role="dialog"
            aria-modal="true"
            aria-label="Site navigation"
            className="fixed inset-y-0 right-0 w-full max-w-xs transform transition-transform duration-300 ease-in-out"
          >
            <div className="h-full flex flex-col bg-primary text-white shadow-2xl">
              <div className="px-6 py-8 flex items-center justify-between border-b border-white/10">
                <img loading="lazy" decoding="async" className="h-10 w-auto rounded-xl" src="/pasted-image-2025-09-19T05-15-20-729Z.png" alt="Piano Backings by Daniele" />
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-white hover:bg-white/10 rounded-full"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close menu"
                  autoFocus
                >
                  <X className="h-6 w-6" />
                </Button>
              </div>
              
              <div className="flex-1 overflow-y-auto py-8 px-6">
                <nav className="space-y-4">
                  <Link
                    to="/form-page"
                    aria-current={isActive("/form-page") ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-4 p-4 rounded-2xl bg-accent text-white font-black text-lg shadow-xl active:scale-95 transition-all",
                      isActive('/form-page') && "ring-2 ring-white ring-offset-2 ring-offset-primary"
                    )}
                    onClick={() => setMobileMenuOpen(false)}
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
                    onClick={() => setMobileMenuOpen(false)}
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
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <HelpCircle className="h-6 w-6" /> About
                  </Link>
                  
                  {user && (
                    <Link 
                      to="/user-dashboard"
                      className={cn(
                        "flex items-center gap-4 p-4 rounded-2xl font-bold text-lg transition-colors",
                        isActive('/user-dashboard') ? "bg-white/10" : "hover:bg-white/5"
                      )}
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      <User className="h-6 w-6" /> My Tracks
                    </Link>
                  )}

                  {isAdmin && (
                    <Link 
                      to="/admin"
                      className="flex items-center gap-4 p-4 rounded-2xl font-bold text-lg hover:bg-white/5"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      <Shield className="h-6 w-6" /> Admin Dashboard
                    </Link>
                  )}
                </nav>
              </div>
              
              <div className="p-6 border-t border-white/10">
                {user ? (
                  <Button 
                    onClick={handleLogout}
                    variant="outline" 
                    className="w-full justify-center py-6 rounded-2xl border-white/20 text-white hover:bg-white/10 font-bold"
                  >
                    <LogOut className="mr-2 h-5 w-5" /> Logout
                  </Button>
                ) : (
                  <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                    <Button className="w-full justify-center py-6 rounded-2xl bg-white text-primary hover:bg-gray-100 font-bold">
                      <LogIn className="mr-2 h-5 w-5" /> Login
                    </Button>
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
      <HolidayModeBanner />
    </header>
  );
};

export default Header;