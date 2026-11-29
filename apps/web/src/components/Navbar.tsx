'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ArrowUpRight,
  GraduationCap,
  LogIn,
  LogOut,
  Menu,
  UserCircle2,
  X,
} from 'lucide-react';

import { useAuth } from '../hooks/useAuth';
import { useAuthActions } from '../hooks/useAuthActions';

interface NavLinkItem {
  label: string;
  href: string;
}

const NAV_LINKS: readonly NavLinkItem[] = [
  { label: 'Home', href: '/' },
  { label: 'Browse Students', href: '/students' },
  { label: 'My Requests', href: '/requests' },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAuthenticated, isPending, hasProfile, profileLoading } =
    useAuth();
  const { signOutUser } = useAuthActions();
  const needsProfile = isAuthenticated && !profileLoading && !hasProfile;

  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuPath, setMobileMenuPath] = useState<string | null>(null);
  const [pendingNav, setPendingNav] = useState<{
    href: string;
    fromPath: string;
  } | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const [pillStyle, setPillStyle] = useState<{
    left: number;
    width: number;
    opacity: number;
  }>({
    left: 0,
    width: 0,
    opacity: 0,
  });
  const [pillReady, setPillReady] = useState(false);

  const mobileMenuOpen = mobileMenuPath === pathname;
  const activeTarget =
    pendingNav?.fromPath === pathname ? pendingNav.href : pathname;

  const isLinkActive = useCallback(
    (href: string) => {
      if (href === '/') return activeTarget === '/';
      return activeTarget === href || activeTarget.startsWith(`${href}/`);
    },
    [activeTarget]
  );

  const updatePill = useCallback(() => {
    const activeIndex = NAV_LINKS.findIndex((item) => isLinkActive(item.href));
    const activeEl = activeIndex !== -1 ? tabRefs.current[activeIndex] : null;
    if (activeEl) {
      const nextLeft = activeEl.offsetLeft;
      const nextWidth = activeEl.offsetWidth;
      setPillStyle((prev) => {
        if (
          prev.left === nextLeft &&
          prev.width === nextWidth &&
          prev.opacity === 1
        ) {
          return prev;
        }
        return {
          left: nextLeft,
          width: nextWidth,
          opacity: 1,
        };
      });
      return;
    }

    setPillStyle((prev) =>
      prev.opacity === 0 ? prev : { ...prev, opacity: 0 }
    );
  }, [isLinkActive]);

  useEffect(() => {
    if (!pendingNav) return;
    const timer = window.setTimeout(() => setPendingNav(null), 2000);
    return () => window.clearTimeout(timer);
  }, [pendingNav]);

  useEffect(() => {
    if (pillStyle.opacity === 0 || pillReady) return;

    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => setPillReady(true));
    });
    return () => {
      window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
    };
  }, [pillStyle.opacity, pillReady]);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 24);
    const rafId = window.requestAnimationFrame(handleScroll);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  useEffect(() => {
    const rafId = window.requestAnimationFrame(updatePill);
    window.addEventListener('resize', updatePill);

    let resizeObserver: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined' && containerRef.current) {
      resizeObserver = new ResizeObserver(updatePill);
      resizeObserver.observe(containerRef.current);
    }

    void document.fonts.ready.then(updatePill, () => undefined);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', updatePill);
      resizeObserver?.disconnect();
    };
  }, [updatePill]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuPath(null);
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [mobileMenuOpen]);

  function handleTabClick(item: NavLinkItem, index: number) {
    setPendingNav(
      item.href === pathname ? null : { href: item.href, fromPath: pathname }
    );
    const el = tabRefs.current[index];
    if (el) {
      setPillStyle({
        left: el.offsetLeft,
        width: el.offsetWidth,
        opacity: 1,
      });
    }
  }

  async function handleSignOut() {
    await signOutUser();
    setMobileMenuPath(null);
    router.replace('/');
  }

  return (
    <header className="pointer-events-none fixed left-1/2 top-4 z-50 w-[calc(100vw-24px)] max-w-md -translate-x-1/2 select-none transform-gpu sm:top-5 md:w-max md:max-w-[calc(100vw-32px)]">
      {/* Floating Top Pill Capsule */}
      <nav
        aria-label="Primary Navigation"
        className={`pointer-events-auto flex h-14 items-center justify-between gap-2 rounded-full border px-3 py-1.5 backdrop-blur-md transition-[box-shadow,border-color] duration-200 sm:h-15 sm:px-3.5 md:justify-start md:gap-2.5 ${
          scrolled
            ? 'border-indigo-300/80 bg-white/95 shadow-[0_14px_34px_rgba(79,70,229,0.14),0_4px_14px_rgba(15,23,42,0.08)] dark:border-indigo-500/40 dark:bg-gray-900/95 dark:shadow-[0_14px_34px_rgba(0,0,0,0.55)]'
            : 'border-indigo-200/75 bg-white/95 shadow-[0_10px_28px_rgba(79,70,229,0.09),0_3px_10px_rgba(15,23,42,0.05)] dark:border-indigo-500/25 dark:bg-gray-900/95 dark:shadow-[0_10px_28px_rgba(0,0,0,0.45)]'
        }`}
      >
        {/* Left Brand Logo & Wordmark */}
        <Link
          href="/"
          onClick={() => {
            setPendingNav(
              pathname === '/' ? null : { href: '/', fromPath: pathname }
            );
            setMobileMenuPath(null);
          }}
          className="inline-flex shrink-0 items-center gap-2 px-1.5 text-xl font-bold text-indigo-600 transition-opacity hover:opacity-90 dark:text-indigo-400"
          aria-label="BrainBridge Home"
        >
          <GraduationCap size={28} />
          <span className="whitespace-nowrap">BrainBridge</span>
        </Link>

        {/* Hairline Divider */}
        <div
          className="hidden h-5 w-px shrink-0 bg-gray-900/12 dark:bg-white/15 md:block"
          aria-hidden="true"
        />

        {/* Desktop Nav Track with Smooth GPU Sliding Pill */}
        <div
          ref={containerRef}
          className="relative hidden items-center gap-0.5 md:flex"
        >
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute bottom-0 left-0 top-0 rounded-full border border-indigo-400/70 bg-indigo-100 shadow-2xs motion-reduce:transition-none dark:border-indigo-400/55 dark:bg-indigo-500/25 ${
              pillReady && pillStyle.opacity === 1
                ? 'transition-[transform,width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform'
                : ''
            }`}
            style={{
              transform: `translate3d(${pillStyle.left}px, 0, 0)`,
              width: `${pillStyle.width}px`,
              opacity: pillStyle.opacity,
            }}
          />

          {NAV_LINKS.map((link, idx) => {
            const active = isLinkActive(link.href);
            return (
              <Link
                key={link.label}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                href={link.href}
                onClick={() => handleTabClick(link, idx)}
                className={`relative z-10 flex h-9 items-center whitespace-nowrap rounded-full px-3.5 text-sm font-semibold transition-colors duration-200 sm:px-4 ${
                  active
                    ? 'font-bold text-indigo-900 dark:text-indigo-100'
                    : 'text-gray-600 hover:text-indigo-600 dark:text-gray-300 dark:hover:text-indigo-300'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </div>

        {/* Hairline Divider */}
        <div
          className="hidden h-5 w-px shrink-0 bg-gray-900/12 dark:bg-white/15 md:block"
          aria-hidden="true"
        />

        {/* Right Action Cluster */}
        <div className="flex shrink-0 items-center gap-1.5">

          {!isPending &&
            (isAuthenticated ? (
              <div className="hidden items-center gap-1.5 md:flex">
                <Link
                  id="navbar-profile-link"
                  href="/profile"
                  title={needsProfile ? 'Complete your profile' : 'Edit profile'}
                  className="inline-flex h-9 items-center gap-2 rounded-full border border-indigo-200/80 bg-indigo-50/70 px-3 text-sm font-semibold text-indigo-800 transition hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-950/60 dark:text-indigo-200 dark:hover:bg-indigo-950"
                >
                  <UserCircle2
                    size={17}
                    className="shrink-0 text-indigo-600 dark:text-indigo-400"
                  />
                  <span className="max-w-[110px] truncate">
                    {user?.name ?? user?.email}
                  </span>
                  {needsProfile && (
                    <span
                      className="size-2 shrink-0 rounded-full bg-amber-500"
                      title="Complete your profile"
                    />
                  )}
                </Link>
                <button
                  id="navbar-signout-btn"
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full bg-gray-950 px-3.5 text-xs font-bold text-white shadow-2xs transition hover:bg-rose-600 dark:bg-gray-800 dark:hover:bg-rose-600"
                >
                  <LogOut size={14} />
                  <span>Sign out</span>
                </button>
              </div>
            ) : (
              <div className="hidden items-center gap-1.5 sm:flex">
                <Link
                  href="/sign-in"
                  className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-100 hover:text-indigo-600 dark:text-gray-200 dark:hover:bg-gray-800 dark:hover:text-indigo-300"
                >
                  <LogIn size={15} />
                  <span>Sign in</span>
                </Link>
                <Link
                  href="/sign-up"
                  className="inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-full bg-gray-950 px-4 text-sm font-bold text-white shadow-2xs transition hover:bg-indigo-600 dark:bg-indigo-600 dark:hover:bg-indigo-500"
                >
                  <span>Get Started</span>
                  <ArrowUpRight size={14} />
                </Link>
              </div>
            ))}

          <button
            type="button"
            onClick={() =>
              setMobileMenuPath((prev) => (prev === pathname ? null : pathname))
            }
            className="flex size-9 cursor-pointer items-center justify-center rounded-full bg-gray-900/6 text-gray-800 transition-colors hover:bg-indigo-50 hover:text-indigo-600 dark:bg-white/10 dark:text-gray-200 dark:hover:bg-indigo-950/70 dark:hover:text-indigo-300 md:hidden"
            aria-label={
              mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'
            }
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </nav>

      {/* Mobile Floating Capsule Drawer */}
      {mobileMenuOpen && (
        <div className="pointer-events-auto mt-2.5 rounded-3xl border border-indigo-200/75 bg-white/95 p-4 shadow-[0_18px_40px_rgba(15,23,42,0.14)] backdrop-blur-2xl dark:border-indigo-500/30 dark:bg-gray-900/95 dark:shadow-[0_18px_40px_rgba(0,0,0,0.6)] md:hidden">
          <div className="flex flex-col gap-1.5">
            {NAV_LINKS.map((link) => {
              const active = isLinkActive(link.href);
              return (
                <Link
                  key={link.label}
                  href={link.href}
                  onClick={() => setMobileMenuPath(null)}
                  className={`rounded-full px-4 py-2.5 text-base transition-colors ${
                    active
                      ? 'border border-indigo-400/70 bg-indigo-100 font-bold text-indigo-900 dark:border-indigo-400/55 dark:bg-indigo-500/25 dark:text-indigo-100'
                      : 'font-medium text-gray-700 hover:bg-gray-100 hover:text-indigo-600 dark:text-gray-200 dark:hover:bg-gray-800 dark:hover:text-indigo-300'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}

            {!isPending && (
              <div className="mt-1 flex flex-col gap-2 border-t border-gray-200/80 pt-3 dark:border-gray-800">
                {isAuthenticated ? (
                  <>
                    <Link
                      href="/profile"
                      onClick={() => setMobileMenuPath(null)}
                      className="flex items-center justify-between rounded-full border border-indigo-200/80 bg-indigo-50/70 px-4 py-2.5 text-sm font-semibold text-indigo-800 dark:border-indigo-500/30 dark:bg-indigo-950/60 dark:text-indigo-200"
                    >
                      <span className="flex items-center gap-2 truncate">
                        <UserCircle2 size={18} className="shrink-0" />
                        <span className="truncate">
                          {user?.name ?? user?.email}
                        </span>
                      </span>
                      {needsProfile && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                          Complete
                        </span>
                      )}
                    </Link>
                    <button
                      type="button"
                      onClick={() => void handleSignOut()}
                      className="flex items-center justify-center gap-2 rounded-full bg-gray-950 py-2.5 text-sm font-bold text-white transition hover:bg-rose-600 dark:bg-gray-800 dark:hover:bg-rose-600"
                    >
                      <LogOut size={16} />
                      Sign out
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      href="/sign-in"
                      onClick={() => setMobileMenuPath(null)}
                      className="flex items-center justify-center gap-2 rounded-full border border-gray-200 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-100 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                    >
                      <LogIn size={16} />
                      Sign in
                    </Link>
                    <Link
                      href="/sign-up"
                      onClick={() => setMobileMenuPath(null)}
                      className="flex items-center justify-center gap-1.5 rounded-full bg-indigo-600 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-500"
                    >
                      <span>Get Started</span>
                      <ArrowUpRight size={15} />
                    </Link>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
