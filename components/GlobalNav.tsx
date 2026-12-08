"use client";
import BrandMark from "@/components/BrandMark";

import { BRAND } from "@/lib/brand";
import { DEMO_ACCOUNTS, DEMO_ROLES, isDemoModeEnabled } from "@/lib/demo";
import React, { useState, useEffect, useMemo, useRef } from "react";
import { usePathname, useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import {
  CaretDown,
  List,
  Sparkle,
  Target,
  ShieldCheck,
  Compass,
  UsersThree,
  Buildings,
  Cpu,
  Briefcase,
  UserCircle,
  Crown,
  X as XIcon,
} from "@phosphor-icons/react";
import { motion, AnimatePresence } from "framer-motion";

type MegaCard = {
  title: string;
  description: string;
  href: string;
  icon: React.ReactNode;
  image: string;
};

type MegaMenuPayload = {
  label: string;
  cards: MegaCard[];
  gridClass?: string;
};

function NavDropdown({
  label,
  cards,
  textClass,
  gridClass,
  isActive,
  onActivate,
  onScheduleClose,
}: {
  label: string;
  cards: MegaCard[];
  textClass?: string;
  gridClass?: string;
  isActive: boolean;
  onActivate: (payload: MegaMenuPayload) => void;
  onScheduleClose: () => void;
}) {
  return (
    <button
      onMouseEnter={() => onActivate({ label, cards, gridClass })}
      onFocus={() => onActivate({ label, cards, gridClass })}
      onBlur={onScheduleClose}
      onClick={() => onActivate({ label, cards, gridClass })}
      className={`nav-dropdown-trigger font-light text-sm xl:text-base focus:outline-none flex items-center gap-1 transition-all duration-200 whitespace-nowrap ${textClass ?? ""}`}
      aria-expanded={isActive}
      aria-haspopup="true"
      type="button"
    >
      {label}
      <CaretDown
        className={`w-4 h-4 ml-1 transition-all duration-200 ${
          isActive ? "rotate-180 scale-110" : "hover:scale-110"
        }`}
      />
    </button>
  );
}

export default function GlobalNav() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isOverHero, setIsOverHero] = useState(true);
  const [activeNavTheme, setActiveNavTheme] = useState<{ mode: "dark" | "light"; color?: string } | null>(null);
  const [activeMenu, setActiveMenu] = useState<MegaMenuPayload | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const closeTimer = useRef<NodeJS.Timeout | null>(null);
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const isHome = pathname === "/";
  // Default to dark nav so it stays visible on light-background sections; sections can override with data-nav-theme="light"
  const navMode = isHome ? "dark" : (activeNavTheme?.mode ?? "dark");
  const navTextClass =
    navMode === "dark"
      ? "text-white/90 hover:text-white font-light"
      : "text-gray-800 hover:text-black font-light";

  // Pages that should always have black navbar
  const fullBlackPages = ['/how-we-vet', '/why-us', '/help-center', '/finding-experts', '/experts', '/consult-now', '/crew-connect', '/re-crew', '/ai-matchmaking'];

  // List of all protected/authenticated routes where navbar should be hidden
  const hideNavPatterns = [
    /^\/login/,
    /^\/signup/,
    /^\/(auth)/,
    /^\/select-role/,
    /^\/consumer-dashboard(\/|$)/,
    /^\/provider-dashboard(\/|$)/,
    /^\/admin-dashboard(\/|$)/,

    /^\/vetting(\/|$)/,
    /^\/expert-vetting(\/|$)/,
    /^\/profile-approval(\/|$)/,
    /^\/register(\/|$)/,
    /^\/interview(\/|$)/,
    /^\/demo(\/|$)/,
  ];

  // Check if current path matches any of the protected patterns
  const shouldHideNav = pathname && hideNavPatterns.some((pattern) => pattern.test(pathname));

  // Add scroll event listener to detect when we're over dark sections
  useEffect(() => {
    const handleScroll = () => {
      // For pages with full black backgrounds, always keep navbar black
      if (pathname && fullBlackPages.includes(pathname)) {
        setIsOverHero(true);
        return;
      }

      // Check if we're on homepage
      if (pathname === '/') {
        const heroSection = document.querySelector('section');
        if (heroSection) {
          const rect = heroSection.getBoundingClientRect();
          setIsOverHero(rect.bottom > 0);
        }
      } else if (pathname) {
        // For other pages, check if we're over any dark section
        const darkSections = document.querySelectorAll('section.bg-black, section[class*="bg-black"], section[class*="bg-gray-900"]');
        let isOverDarkSection = false;
        
        darkSections.forEach(section => {
          const rect = section.getBoundingClientRect();
          // Check if the section is visible and we're over it
          if (rect.top <= 100 && rect.bottom > 100) {
            isOverDarkSection = true;
          }
        });
        
        setIsOverHero(isOverDarkSection);
      }
    };

    window.addEventListener('scroll', handleScroll);
    handleScroll(); // Check initial position
    return () => window.removeEventListener('scroll', handleScroll);
  }, [pathname]);

  // Observe sections that request a nav theme change
  useEffect(() => {
    if (pathname === "/") return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
            const target = entry.target as HTMLElement;
            const mode = target.dataset.navTheme as "dark" | "light" | undefined;
            const color = target.dataset.navColor;
            if (mode) {
              setActiveNavTheme({ mode, color });
            }
          }
        });
      },
      { threshold: [0.5, 0.75] }
    );

    const themedSections = document.querySelectorAll("[data-nav-theme]");
    themedSections.forEach((section) => observer.observe(section));

    return () => observer.disconnect();
  }, [pathname]);

  // Automatically close mobile menu on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Check if we're on select-role page with signup mode
  const isSelectRoleSignup = pathname === '/select-role' && searchParams?.get('mode') === 'signup';

  const clearCloseTimer = () => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  };

  const scheduleClose = () => {
    clearCloseTimer();
    closeTimer.current = setTimeout(() => {
      setMenuOpen(false);
      setActiveMenu(null);
    }, 120);
  };

  const handleMenuActivate = (payload: MegaMenuPayload) => {
    clearCloseTimer();
    setActiveMenu(payload);
    setMenuOpen(true);
  };

  const serviceCards = useMemo<MegaCard[]>(
    () => [
      {
        title: "Client Jobs",
        description: "Curated openings from active client engagements.",
        href: "/client-jobs",
        icon: <Buildings className="h-4 w-4" weight="duotone" />,
        image: "/images/jobs.png",
      },
      {
        title: "AI matchmaking",
        description: "See how we rank experts to your brief, try a free interactive demo.",
        href: "/ai-matchmaking",
        icon: <Cpu className="h-4 w-4" weight="duotone" />,
        image: "/images/ai.png",
      },
    ],
    []
  );

  const discoverCards = useMemo<MegaCard[]>(
    () => [
      {
        title: "How We Vet",
        description: "Deep screening across skills, outcomes, and signals.",
        href: "/how-we-vet",
        icon: <ShieldCheck className="h-4 w-4" weight="duotone" />,
        image: "/images/person1.png",
      },
      {
        title: "Why us",
        description: "See why teams trust us with critical work. Proof points, outcomes, and speed you can depend on.",
        href: "/why-us",
        icon: <Compass className="h-4 w-4" weight="duotone" />,
        image: "/images/person2.png",
      },
      {
        title: "How It Works",
        description: "From intake to delivery, built for speed.",
        href: "/how-it-works",
        icon: <Sparkle className="h-4 w-4" weight="duotone" />,
        image: "/images/Talentsignup.png",
      },
      {
        title: "About Us",
        description: "Meet the team behind the experts.",
        href: "/about-us",
        icon: <UsersThree className="h-4 w-4" weight="duotone" />,
        image: "/images/aboutus.png",
      },
    ],
    []
  );

  // One-click demo accounts (see lib/demo.ts). Hidden when demo mode is off.
  const demoEnabled = isDemoModeEnabled();
  const demoIcons = {
    client: <Briefcase className="h-4 w-4" weight="duotone" />,
    expert: <UserCircle className="h-4 w-4" weight="duotone" />,
    admin: <Crown className="h-4 w-4" weight="duotone" />,
  } as const;
  const demoCards = useMemo<MegaCard[]>(
    () =>
      DEMO_ROLES.map((role) => ({
        title: `${DEMO_ACCOUNTS[role].label} demo`,
        description: DEMO_ACCOUNTS[role].description,
        href: `/demo/${role}`,
        icon: demoIcons[role],
        image: "",
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  // Don't render on protected/auth pages or after login/signup
  if (shouldHideNav || isSelectRoleSignup) {
    return null;
  }

  // Custom handler for domain anchor links
  function handleDomainNav(e: React.MouseEvent<HTMLAnchorElement>, hash: string) {
    e.preventDefault();
    if (window.location.pathname !== "/") {
      router.push(`/#${hash}`);
    } else {
      window.location.hash = `#${hash}`;
    }
    // Fire a custom event for the homepage to listen
    window.dispatchEvent(new CustomEvent('select-domain', { detail: { hash } }));
  }

  return (
    <nav
      className={`w-full sticky top-0 z-[120] transition-all duration-300 relative ${
        navMode === "dark"
          ? "bg-black text-white"
          : "bg-white text-foreground border-b shadow-sm"
      }`}
      style={!isHome && activeNavTheme?.color ? { backgroundColor: activeNavTheme.color } : undefined}
    >
      <div
        className="container mx-auto px-3 sm:px-4 py-3 sm:py-4 flex items-center gap-3 sm:gap-4"
        onMouseLeave={scheduleClose}
        onMouseEnter={clearCloseTimer}
      >
        {/* Left cluster: Logo + Nav */}
        <div className="flex items-center gap-4 lg:gap-5 flex-1 min-w-0">
          <Link
            href="/"
            aria-label={`${BRAND.name} home`}
            className="flex items-center gap-2 whitespace-nowrap flex-shrink-0 min-w-0 ml-1 sm:ml-2"
          >
            <BrandMark className="h-6 w-6 shrink-0" />
            <span className="hidden sm:inline text-[15px] font-medium tracking-tight leading-none">{BRAND.name}</span>
          </Link>

          {/* Nav Links (hidden on mobile, shown on lg screens) */}
          <div className="hidden lg:flex items-center gap-3 xl:gap-4 2xl:gap-5 ml-10">
            <NavDropdown
              label="Services"
              cards={serviceCards}
              textClass={navTextClass}
              gridClass="sm:grid-cols-2 lg:grid-cols-2"
              isActive={activeMenu?.label === "Services" && menuOpen}
              onActivate={handleMenuActivate}
              onScheduleClose={scheduleClose}
            />
            <NavDropdown
              label="Discover"
              cards={discoverCards}
              textClass={navTextClass}
              gridClass="sm:grid-cols-3 lg:grid-cols-3 lg:grid-rows-2"
              isActive={activeMenu?.label === "Discover" && menuOpen}
              onActivate={handleMenuActivate}
              onScheduleClose={scheduleClose}
            />
            {demoEnabled && (
              <NavDropdown
                label="Live demo"
                cards={demoCards}
                textClass={navTextClass}
                isActive={activeMenu?.label === "Live demo" && menuOpen}
                onActivate={handleMenuActivate}
                onScheduleClose={scheduleClose}
              />
            )}
            <Link href="/signup/provider" className={`font-light tracking-tight text-sm xl:text-base hover:underline flex items-center whitespace-nowrap ${navTextClass}`}>Join as Expert</Link>
          </div>
        </div>
        
        {/* Mobile Hamburger (shown on screens smaller than lg) */}
        <button
          className="lg:hidden p-2 flex-shrink-0"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle menu"
        >
          {mobileOpen ? <XIcon size={24} weight="bold" /> : <List size={24} weight="bold" />}
        </button>
        
        {/* Right: Auth Buttons (hidden on mobile, shown on lg screens) */}
        <div className="hidden lg:flex gap-3 items-center flex-shrink-0 mr-1">
          <Link
            href="/login"
            className={`text-sm xl:text-base font-light tracking-tight ${navTextClass}`}
          >
            Login
          </Link>
          <Button 
            asChild 
            size="sm"
            className="text-sm xl:text-base px-4 xl:px-5 tracking-tight rounded-full bg-white text-black hover:bg-white/90 shadow-sm"
          >
            <Link href="/select-role?mode=signup">Sign Up</Link>
          </Button>
        </div>
      </div>

      {/* Desktop mega menu (single fixed area) */}
      <AnimatePresence>
        {menuOpen && activeMenu && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.99 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            onMouseEnter={clearCloseTimer}
            onMouseLeave={scheduleClose}
            className="hidden lg:block absolute inset-x-0 z-40 top-full pointer-events-none"
          >
            <div className="w-full flex justify-center">
              <div className={`pointer-events-auto w-[min(1100px,calc(100vw-64px))] mx-auto mt-2 rounded-2xl border backdrop-blur-xl shadow-2xl p-5 ${
                navMode === "dark"
                  ? "border-white/20 bg-black/95 text-white"
                  : "border-gray-300/50 bg-white/80"
              }`}>
                {activeMenu.label === "Services" ? (
                  <div className="grid gap-3 lg:grid-cols-2 items-stretch">
                    {(() => {
                      const orderedCards = [
                        ...activeMenu.cards.filter((card) => card.href === "/ai-matchmaking"),
                        ...activeMenu.cards.filter((card) => card.href !== "/ai-matchmaking"),
                      ].slice(0, 2);

                      return orderedCards.map((card) => (
                        <Link
                          key={card.title}
                          href={card.href}
                          className={`group/card relative overflow-hidden rounded-2xl border shadow-sm hover:shadow-md transition-all duration-200 min-h-[240px] ${
                            navMode === "dark"
                              ? "border-white/20 bg-white/5"
                              : "border-gray-200 bg-white/50"
                          }`}
                          onClick={() => {
                            setMenuOpen(false);
                            setActiveMenu(null);
                          }}
                        >
                          <div className="absolute inset-0 opacity-30 group-hover/card:opacity-85 transition-opacity duration-200">
                            <Image
                              src={card.image}
                              alt={card.title}
                              fill
                              sizes="(min-width: 1024px) 420px, 50vw"
                              className="object-cover"
                            />
                            <div className={`absolute inset-0 bg-gradient-to-b ${
                              navMode === "dark"
                                ? "from-black via-black/85 to-transparent"
                                : "from-white via-white/85 to-transparent"
                            }`} />
                          </div>
                          <div className="relative flex h-full flex-col justify-between gap-4 p-5">
                            <div className="flex items-center gap-2">
                              <div className={`flex h-10 w-10 items-center justify-center rounded-full ${
                                navMode === "dark"
                                  ? "bg-white/10 text-white/90"
                                  : "bg-gray-100 text-gray-700"
                              }`}>
                                {card.icon}
                              </div>
                              <div className={`text-lg font-semibold ${
                                navMode === "dark" ? "text-white" : "text-gray-900"
                              }`}>
                                {card.title}
                              </div>
                            </div>
                            <p className={`text-sm leading-relaxed max-w-[36ch] ${
                              navMode === "dark" ? "text-white/75" : "text-gray-600"
                            }`}>
                              {card.description}
                            </p>
                          </div>
                        </Link>
                      ));
                    })()}
                  </div>
                ) : activeMenu.label === "Discover" ? (
                  <div className="grid gap-3 lg:grid-cols-3 items-stretch">
                    {/* Column 1: two stacked rectangular options, no images */}
                    <div className="flex flex-col gap-3 h-full">
                      {activeMenu.cards.slice(0, 2).map((card) => (
                        <Link
                          key={card.title}
                          href={card.href}
                          className={`flex flex-col gap-2 rounded-2xl border px-4 py-3 hover:shadow-sm transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                            navMode === "dark"
                              ? "border-white/20 bg-white/5 hover:border-white/30"
                              : "border-gray-200 bg-white/50 hover:border-gray-300"
                          }`}
                          onClick={() => {
                            setMenuOpen(false);
                            setActiveMenu(null);
                          }}
                        >
                          <div className="flex items-center gap-2">
                            <div className={`flex h-8 w-8 items-center justify-center rounded-full border ${
                              navMode === "dark"
                                ? "bg-white/10 text-white/90 border-white/20"
                                : "bg-gray-100 text-gray-700 border-gray-200"
                            }`}>
                              {card.icon}
                            </div>
                            <div className={`text-base font-semibold ${
                              navMode === "dark" ? "text-white" : "text-gray-900"
                            }`}>
                              {card.title}
                            </div>
                          </div>
                          <p className={`text-sm leading-snug ${
                            navMode === "dark" ? "text-white/70" : "text-gray-600"
                          }`}>
                            {card.description}
                          </p>
                        </Link>
                      ))}
                    </div>

                    {/* Column 2 */}
                    {activeMenu.cards[2] && (
                      <Link
                        href={activeMenu.cards[2].href}
                        className={`group/card relative overflow-hidden rounded-2xl border shadow-sm hover:shadow-md transition-all duration-200 h-full ${
                          navMode === "dark"
                            ? "border-white/20 bg-white/5"
                            : "border-gray-200 bg-white/50"
                        }`}
                        onClick={() => {
                          setMenuOpen(false);
                          setActiveMenu(null);
                        }}
                      >
                        <div className="absolute inset-0 opacity-30 group-hover/card:opacity-80 transition-opacity duration-200">
                          <Image
                            src={activeMenu.cards[2].image}
                            alt={activeMenu.cards[2].title}
                            fill
                            sizes="(min-width: 1024px) 240px, 50vw"
                            className="object-cover"
                          />
                          <div className={`absolute inset-0 bg-gradient-to-b ${
                            navMode === "dark"
                              ? "from-black via-black/80 to-transparent"
                              : "from-white via-white/80 to-transparent"
                          }`} />
                        </div>
                        <div className="relative flex h-full flex-col gap-3 p-4">
                          <div className="flex items-center gap-2">
                            <div className={`flex h-9 w-9 items-center justify-center rounded-full ${
                              navMode === "dark"
                                ? "bg-white/10 text-white/90"
                                : "bg-gray-100 text-gray-700"
                            }`}>
                              {activeMenu.cards[2].icon}
                            </div>
                            <div className={`text-base font-semibold ${
                              navMode === "dark" ? "text-white" : "text-gray-900"
                            }`}>
                              {activeMenu.cards[2].title}
                            </div>
                          </div>
                          <p className={`text-sm leading-snug min-h-[40px] ${
                            navMode === "dark" ? "text-white/70" : "text-gray-600"
                          }`}>
                            {activeMenu.cards[2].description}
                          </p>
                        </div>
                      </Link>
                    )}

                    {/* Column 3 */}
                    {activeMenu.cards[3] && (
                      <Link
                        href={activeMenu.cards[3].href}
                        className={`group/card relative overflow-hidden rounded-2xl border shadow-sm hover:shadow-md transition-all duration-200 h-full ${
                          navMode === "dark"
                            ? "border-white/20 bg-white/5"
                            : "border-gray-200 bg-white/50"
                        }`}
                        onClick={() => {
                          setMenuOpen(false);
                          setActiveMenu(null);
                        }}
                      >
                        <div className="absolute inset-0 opacity-30 group-hover/card:opacity-80 transition-opacity duration-200">
                          <Image
                            src={activeMenu.cards[3].image}
                            alt={activeMenu.cards[3].title}
                            fill
                            sizes="(min-width: 1024px) 240px, 50vw"
                            className="object-cover"
                          />
                          <div className={`absolute inset-0 bg-gradient-to-b ${
                            navMode === "dark"
                              ? "from-black via-black/80 to-transparent"
                              : "from-white via-white/80 to-transparent"
                          }`} />
                        </div>
                        <div className="relative flex h-full flex-col gap-3 p-4">
                          <div className="flex items-center gap-2">
                            <div className={`flex h-9 w-9 items-center justify-center rounded-full ${
                              navMode === "dark"
                                ? "bg-white/10 text-white/90"
                                : "bg-gray-100 text-gray-700"
                            }`}>
                              {activeMenu.cards[3].icon}
                            </div>
                            <div className={`text-base font-semibold ${
                              navMode === "dark" ? "text-white" : "text-gray-900"
                            }`}>
                              {activeMenu.cards[3].title}
                            </div>
                          </div>
                          <p className={`text-sm leading-snug min-h-[40px] ${
                            navMode === "dark" ? "text-white/70" : "text-gray-600"
                          }`}>
                            {activeMenu.cards[3].description}
                          </p>
                        </div>
                      </Link>
                    )}
                  </div>
                ) : activeMenu.label === "Live demo" ? (
                  <div>
                    <div className="mb-4 flex items-baseline justify-between gap-4 px-1">
                      <p className="text-sm text-white/70">
                        Explore the full product with sample data. No sign-up needed.
                      </p>
                      <span className="text-[11px] uppercase tracking-[0.24em] text-white/40">One-click sign in</span>
                    </div>
                    <div className="grid gap-3 lg:grid-cols-3">
                      {activeMenu.cards.map((card) => (
                        <Link
                          key={card.title}
                          href={card.href}
                          className="group/card relative flex flex-col gap-3 overflow-hidden rounded-2xl border border-white/15 bg-white/[0.04] p-5 transition-all duration-200 hover:border-[#E76F51]/50 hover:bg-white/[0.07]"
                          onClick={() => {
                            setMenuOpen(false);
                            setActiveMenu(null);
                          }}
                        >
                          <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-[radial-gradient(circle,rgba(231,111,81,0.22),transparent_65%)] opacity-0 transition-opacity duration-300 group-hover/card:opacity-100" />
                          <div className="flex items-center gap-2">
                            <div className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white/90">
                              {card.icon}
                            </div>
                            <div className="text-base font-semibold text-white">{card.title}</div>
                          </div>
                          <p className="text-sm leading-snug text-white/65">{card.description}</p>
                          <span className="mt-auto text-sm text-[#E76F51] transition-transform duration-200 group-hover/card:translate-x-0.5">
                            Enter workspace →
                          </span>
                        </Link>
                      ))}
                    </div>
                  </div>
                ) : (
                  <motion.div
                    initial="hidden"
                    animate="visible"
                    variants={{
                      hidden: { transition: { staggerChildren: 0.02, staggerDirection: -1 } },
                      visible: { transition: { staggerChildren: 0.04 } },
                    }}
                    className={
                      activeMenu.label === "Jobs"
                        ? "grid gap-4 grid-cols-1 sm:grid-cols-2"
                        : `grid gap-3 sm:grid-cols-2 lg:grid-cols-3 ${activeMenu.gridClass ?? ""}`
                    }
                  >
                    {activeMenu.cards.map((card) => {
                      const isServices = activeMenu.label === "Services";
                      const isCareers = activeMenu.label === "Jobs";
                      return (
                        <motion.div
                          key={card.title}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className={`group/card relative overflow-hidden rounded-2xl border shadow-sm hover:shadow-md transition-all duration-200 min-h-[240px] ${
                            navMode === "dark"
                              ? "border-white/20 bg-white/5"
                              : "border-gray-200 bg-white/50"
                          }`}
                        >
                          {isServices ? (
                            <Link
                              href={card.href}
                              className="relative flex h-full flex-col justify-between gap-3 p-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                              onClick={() => {
                                setMenuOpen(false);
                                setActiveMenu(null);
                              }}
                            >
                              <div className="absolute inset-0 opacity-25 group-hover/card:opacity-80 transition-opacity duration-200">
                                <Image
                                  src={card.image}
                                  alt={card.title}
                                  fill
                                  sizes="(min-width: 1024px) 240px, 50vw"
                                  className="object-cover"
                                />
                                <div className={`absolute inset-0 bg-gradient-to-b ${
                                  navMode === "dark"
                                    ? "from-black via-black/90 to-transparent"
                                    : "from-white via-white/90 to-transparent"
                                }`} />
                              </div>
                              <div className="relative flex flex-col gap-3">
                                <div className="flex items-center gap-2">
                                  <div className={`flex h-9 w-9 items-center justify-center rounded-full ${
                                    navMode === "dark"
                                      ? "bg-white/10 text-white/90"
                                      : "bg-gray-100 text-gray-700"
                                  }`}>
                                    {card.icon}
                                  </div>
                                  <div className={`text-base font-semibold ${
                                    navMode === "dark" ? "text-white" : "text-gray-900"
                                  }`}>
                                    {card.title}
                                  </div>
                                </div>
                                <p className={`text-sm leading-snug min-h-[40px] ${
                                  navMode === "dark" ? "text-white/70" : "text-gray-600"
                                }`}>
                                  {card.description}
                                </p>
                              </div>
                            </Link>
                          ) : isCareers ? (
                            <Link
                              href={card.href}
                              className="relative flex h-full flex-col justify-between gap-3 p-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                              onClick={() => {
                                setMenuOpen(false);
                                setActiveMenu(null);
                              }}
                            >
                              <div className="absolute inset-0 opacity-30 group-hover/card:opacity-80 transition-opacity duration-200">
                                <Image
                                  src={card.image}
                                  alt={card.title}
                                  fill
                                  sizes="(min-width: 1024px) 240px, 50vw"
                                  className="object-cover"
                                />
                                <div className={`absolute inset-0 bg-gradient-to-b ${
                                  navMode === "dark"
                                    ? "from-black via-black/85 to-transparent"
                                    : "from-white via-white/85 to-transparent"
                                }`} />
                              </div>
                              <div className="relative flex flex-col gap-3">
                                <div className="flex items-center gap-2">
                                  <div className={`flex h-9 w-9 items-center justify-center rounded-full ${
                                    navMode === "dark"
                                      ? "bg-white/10 text-white/90"
                                      : "bg-gray-100 text-gray-700"
                                  }`}>
                                    {card.icon}
                                  </div>
                                  <div className={`text-base font-semibold ${
                                    navMode === "dark" ? "text-white" : "text-gray-900"
                                  }`}>
                                    {card.title}
                                  </div>
                                </div>
                                <p className={`text-sm leading-snug min-h-[40px] ${
                                  navMode === "dark" ? "text-white/70" : "text-gray-600"
                                }`}>
                                  {card.description}
                                </p>
                              </div>
                            </Link>
                          ) : (
                            <>
                              <div className="absolute inset-y-0 right-0 w-[45%] min-w-[180px] opacity-30 group-hover/card:opacity-80 transition-opacity duration-200">
                                <Image
                                  src={card.image}
                                  alt={card.title}
                                  fill
                                  sizes="(min-width: 1024px) 240px, 50vw"
                                  className="object-cover"
                                />
                                <div className={`absolute inset-0 bg-gradient-to-l ${
                                  navMode === "dark"
                                    ? "from-black via-black/60 to-transparent"
                                    : "from-white via-white/60 to-transparent"
                                }`} />
                              </div>
                              <Link
                                href={card.href}
                                className="relative flex h-full flex-col gap-3 p-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                                onClick={() => {
                                  setMenuOpen(false);
                                  setActiveMenu(null);
                                }}
                              >
                                <div className="flex items-center gap-2">
                                  <div className={`flex h-9 w-9 items-center justify-center rounded-full ${
                                    navMode === "dark"
                                      ? "bg-white/10 text-white/90"
                                      : "bg-gray-100 text-gray-700"
                                  }`}>
                                    {card.icon}
                                  </div>
                                  <div className={`text-base font-semibold ${
                                    navMode === "dark" ? "text-white" : "text-gray-900"
                                  }`}>
                                    {card.title}
                                  </div>
                                </div>
                                <p className={`text-sm leading-snug min-h-[40px] ${
                                  navMode === "dark" ? "text-white/70" : "text-gray-600"
                                }`}>
                                  {card.description}
                                </p>
                              </Link>
                            </>
                          )}
                        </motion.div>
                      );
                    })}
                  </motion.div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* Mobile Nav Overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
              onClick={() => setMobileOpen(false)}
            />
            
            {/* Slide-up Menu */}
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ 
                type: "spring", 
                damping: 25, 
                stiffness: 200,
                duration: 0.4 
              }}
              className={`fixed bottom-0 left-0 right-0 z-50 lg:hidden ${
                navMode === "dark" 
                  ? "bg-gradient-to-b from-black via-[#0a0a0a] to-black text-white" 
                  : "bg-white text-foreground"
              } rounded-t-3xl shadow-2xl max-h-[90vh] border-t ${
                navMode === "dark" ? "border-white/10" : "border-gray-200"
              }`}
            >
              {/* Handle bar */}
              <div className="flex justify-center pt-3 pb-1">
                <div className={`w-12 h-1 rounded-full ${
                  navMode === "dark" ? "bg-white/30" : "bg-gray-300"
                }`}></div>
              </div>
              
              {/* Close button */}
              <button 
                onClick={() => setMobileOpen(false)}
                className={`absolute top-3 right-3 p-2.5 rounded-xl transition-all ${
                  navMode === "dark" 
                    ? "hover:bg-white/10 text-white/80 hover:text-white" 
                    : "hover:bg-gray-100 text-gray-600 hover:text-gray-900"
                }`}
                aria-label="Close menu"
              >
                <XIcon size={20} weight="bold" />
              </button>
              
              {/* Menu content */}
              <div className={`px-4 sm:px-6 py-4 sm:py-6 space-y-5 sm:space-y-6 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-400/30 scrollbar-track-transparent`} style={{ maxHeight: 'calc(90vh - 50px)' }}>
                {/* Navigation Links */}
                <div className="space-y-5">
                  <Link 
                    href="/" 
                    className={`block text-base font-semibold py-2 transition-colors ${
                      navMode === "dark" 
                        ? "text-white/90 hover:text-white" 
                        : "text-gray-900 hover:text-black"
                    }`}
                    onClick={() => setMobileOpen(false)}
                  >
                    Home
                  </Link>
                  
                  {/* Services Section */}
                  <div className="space-y-3">
                    <p className={`text-xs font-semibold uppercase tracking-wider ${
                      navMode === "dark" ? "text-white/60" : "text-gray-500"
                    }`}>Services</p>
                    <div className="grid grid-cols-1 gap-3">
                      {serviceCards.map((card) => (
                        <Link
                          key={card.title}
                          href={card.href}
                          onClick={() => setMobileOpen(false)}
                          className={`group flex gap-3 rounded-2xl border p-4 transition-all duration-200 ${
                            navMode === "dark"
                              ? "border-white/10 bg-white/5 hover:bg-white/10 hover:border-white/20"
                              : "border-gray-200 bg-gray-50/80 hover:bg-white hover:border-gray-300 hover:shadow-md"
                          }`}
                        >
                          <div className={`flex h-12 w-12 items-center justify-center rounded-xl flex-shrink-0 transition-colors ${
                            navMode === "dark"
                              ? "bg-white/10 text-white/90 group-hover:bg-white/15"
                              : "bg-white text-gray-700 group-hover:bg-gray-100 shadow-sm"
                          }`}>
                            {card.icon}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className={`font-semibold text-base mb-1 ${
                              navMode === "dark" ? "text-white" : "text-gray-900"
                            }`}>{card.title}</div>
                            <p className={`text-sm leading-relaxed line-clamp-2 ${
                              navMode === "dark" ? "text-white/70" : "text-gray-600"
                            }`}>{card.description}</p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                  
                  {/* Discover section */}
                  <div className="space-y-3">
                    <p className={`text-xs font-semibold uppercase tracking-wider ${
                      navMode === "dark" ? "text-white/60" : "text-gray-500"
                    }`}>Discover</p>
                    <div className="grid grid-cols-1 gap-3">
                      {discoverCards.map((card) => (
                        <Link
                          key={card.title}
                          href={card.href}
                          onClick={() => setMobileOpen(false)}
                          className={`group flex gap-3 rounded-2xl border p-4 transition-all duration-200 ${
                            navMode === "dark"
                              ? "border-white/10 bg-white/5 hover:bg-white/10 hover:border-white/20"
                              : "border-gray-200 bg-gray-50/80 hover:bg-white hover:border-gray-300 hover:shadow-md"
                          }`}
                        >
                          <div className={`flex h-12 w-12 items-center justify-center rounded-xl flex-shrink-0 transition-colors ${
                            navMode === "dark"
                              ? "bg-white/10 text-white/90 group-hover:bg-white/15"
                              : "bg-white text-gray-700 group-hover:bg-gray-100 shadow-sm"
                          }`}>
                            {card.icon}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className={`font-semibold text-base mb-1 ${
                              navMode === "dark" ? "text-white" : "text-gray-900"
                            }`}>{card.title}</div>
                            <p className={`text-sm leading-relaxed line-clamp-2 ${
                              navMode === "dark" ? "text-white/70" : "text-gray-600"
                            }`}>{card.description}</p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>

                  {demoEnabled && (
                    <div className="space-y-3">
                      <p className={`text-xs font-semibold uppercase tracking-wider ${
                        navMode === "dark" ? "text-white/60" : "text-gray-500"
                      }`}>Live demo</p>
                      <div className="grid grid-cols-3 gap-2">
                        {demoCards.map((card) => (
                          <Link
                            key={card.title}
                            href={card.href}
                            onClick={() => setMobileOpen(false)}
                            className={`flex flex-col items-center gap-2 rounded-2xl border p-3 text-center text-sm font-medium transition-all ${
                              navMode === "dark"
                                ? "border-white/10 bg-white/5 text-white hover:border-[#E76F51]/50"
                                : "border-gray-200 bg-gray-50 text-gray-900 hover:border-gray-300"
                            }`}
                          >
                            {card.icon}
                            {card.title.replace(" demo", "")}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  <Link 
                    href="/signup/provider" 
                    className={`block text-base font-semibold py-2 transition-colors ${
                      navMode === "dark" 
                        ? "text-white/90 hover:text-white" 
                        : "text-gray-900 hover:text-black"
                    }`}
                    onClick={() => setMobileOpen(false)}
                  >
                    Join as Expert
                  </Link>
                </div>
                
                {/* Auth Buttons */}
                <div className={`space-y-3 pt-6 border-t ${
                  navMode === "dark" ? "border-white/10" : "border-gray-200"
                }`}>
                  <Button
                    variant={navMode === "dark" ? "outline" : "ghost"}
                    asChild
                    className={`w-full h-12 text-base font-medium rounded-xl transition-all ${
                      navMode === "dark"
                        ? "border-white/20 bg-transparent hover:bg-white/10 hover:border-white/30 text-white"
                        : "bg-gray-100 text-gray-900 hover:bg-gray-200 border-0"
                    }`}
                  >
                    <Link href="/login" onClick={() => setMobileOpen(false)}>Login</Link>
                  </Button>
                  <Button
                    asChild
                    className={`w-full h-12 text-base font-semibold rounded-xl transition-all ${
                      navMode === "dark" 
                        ? "bg-white text-black hover:bg-white/90 shadow-lg shadow-white/10" 
                        : "bg-black text-white hover:bg-gray-900 shadow-lg"
                    }`}
                  >
                    <Link href="/select-role?mode=signup" onClick={() => setMobileOpen(false)}>Sign Up</Link>
                  </Button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </nav>
  );
} 