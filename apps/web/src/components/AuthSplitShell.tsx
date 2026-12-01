'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  CalendarCheck2,
  CheckCircle2,
  GraduationCap,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

import MosaicMiniEmblem from './motion/MosaicMiniEmblem';
import ScrollReveal from './motion/ScrollReveal';
import SplitTextReveal from './motion/SplitTextReveal';

export interface AuthSplitShellProps {
  children: ReactNode;
  alternateHref: string;
  alternateLabel: string;
}

export interface AuthSuccessCardProps {
  title: string;
  subtitle: string;
}

/**
 * Animated confirmation card displayed briefly before redirecting after
 * successful authentication or account activation.
 */
export function AuthSuccessCard({ title, subtitle }: AuthSuccessCardProps) {
  return (
    <div className="space-y-4 rounded-2xl border border-gray-200/90 bg-white p-8 text-center shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <div className="mx-auto flex size-14 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50 text-emerald-600 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-400">
        <CheckCircle2 className="size-7" />
      </div>
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
          {title}
        </h2>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          {subtitle}
        </p>
      </div>
      <div className="pt-2">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
          <div className="animate-auth-progress h-full bg-indigo-600 dark:bg-indigo-400" />
        </div>
      </div>
    </div>
  );
}

function CampusGridWatermark() {
  return (
    <svg
      className="pointer-events-none absolute inset-0 size-full select-none opacity-10"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 800 800"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
    >
      <g strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="400" cy="400" r="290" strokeDasharray="5 9" />
        <circle cx="400" cy="400" r="190" strokeDasharray="3 7" />
        <path d="M120 400 C 260 220, 540 220, 680 400" />
        <path d="M120 400 C 260 580, 540 580, 680 400" />
        <path d="M400 110 L 400 690" />
        <path d="M110 400 L 690 400" />
      </g>
    </svg>
  );
}

/**
 * Full-viewport Leaflet-inspired two-column auth page shell using BrainBridge's
 * hero gradient for the right-hand showcase column.
 */
export default function AuthSplitShell({
  children,
  alternateHref,
  alternateLabel,
}: AuthSplitShellProps) {
  return (
    <div className="flex min-h-screen w-full flex-col bg-gray-50 text-gray-900 dark:bg-gray-950 dark:text-white lg:flex-row">
      {/* Left Column: Clean Auth Form Canvas */}
      <div className="z-10 flex min-h-screen w-full flex-col justify-between bg-gray-50 px-6 py-4 sm:px-10 lg:w-[48%] lg:px-14 lg:py-5 xl:w-[45%] xl:px-16 dark:bg-gray-950">
        <header className="flex w-full items-center justify-between pb-3 lg:pb-4">
          <Link
            href="/"
            className="group inline-flex items-center gap-2.5 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            aria-label="BrainBridge Home"
          >
            <div className="flex size-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs transition-transform duration-200 group-hover:scale-105">
              <GraduationCap size={20} />
            </div>
            <span className="text-xl font-bold tracking-tight text-indigo-600 transition-colors group-hover:text-indigo-700 dark:text-indigo-400 dark:group-hover:text-indigo-300">
              BrainBridge
            </span>
          </Link>

          <div className="flex items-center gap-3 lg:hidden">
            <Link
              href="/students"
              className="px-1 py-1 text-xs font-medium text-gray-600 transition-colors hover:text-indigo-600 dark:text-gray-300 dark:hover:text-indigo-400"
            >
              Browse Peers
            </Link>
            <Link
              href={alternateHref}
              className="inline-flex items-center justify-center rounded-xl border border-indigo-500/35 px-3.5 py-1.5 text-xs font-semibold text-indigo-600 shadow-2xs transition hover:border-indigo-500 hover:bg-indigo-50 dark:border-indigo-400/35 dark:text-indigo-300 dark:hover:bg-indigo-950/60"
            >
              {alternateLabel}
            </Link>
          </div>
        </header>

        <main className="mx-auto my-auto w-full max-w-md py-2">
          {children}
        </main>

        <footer className="w-full pt-3 text-center text-xs text-gray-400 sm:text-left dark:text-gray-500">
          <p>
            © {new Date().getFullYear()} BrainBridge · Peer-to-peer student skill
            exchange.
          </p>
        </footer>
      </div>

      {/* Right Column: Hero-Gradient Editorial Showcase */}
      <aside className="relative hidden min-h-screen select-none flex-col justify-between overflow-hidden bg-gradient-to-br from-indigo-700 via-indigo-600 to-violet-700 p-6 text-white lg:flex lg:w-[52%] lg:px-10 lg:py-6 xl:w-[55%] xl:px-14 xl:py-8">
        <div
          className="pointer-events-none absolute -right-32 -top-32 size-[520px] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0) 70%)',
          }}
        />
        <div
          className="pointer-events-none absolute -bottom-24 -left-24 size-[440px] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(196,181,253,0.16) 0%, rgba(196,181,253,0) 70%)',
          }}
        />
        <CampusGridWatermark />

        <header className="relative z-10 flex w-full items-center justify-end">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-100/90 transition-colors hover:text-white"
          >
            <ArrowLeft size={14} />
            Back to Home
          </Link>
        </header>

        <section className="relative z-10 mx-auto my-auto w-full max-w-lg space-y-4 py-2">
          <div className="space-y-1.5">
            <ScrollReveal mode="intro">
              <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-widest text-indigo-200">
                <MosaicMiniEmblem size="sm" tone="onGradient" />
                CAMPUS EXCHANGE HIGHLIGHTS
              </span>
            </ScrollReveal>
            <SplitTextReveal
              as="h2"
              mode="intro"
              maxDelayMs={260}
              ariaLabel="Where campus skills connect"
              className="text-2xl font-bold leading-tight tracking-tight text-white xl:text-3xl"
            >
              Where campus skills connect
            </SplitTextReveal>
            <ScrollReveal mode="intro" delayMs={80}>
              <p className="text-sm leading-relaxed text-indigo-100/85">
                Connect with verified peers across campus to teach, learn, and
                schedule focused study sessions.
              </p>
            </ScrollReveal>
          </div>

          {/* Glass Showcase Card */}
          <ScrollReveal mode="intro" delayMs={130}>
            <div className="rounded-2xl border border-white/20 bg-white/10 p-5 shadow-xl backdrop-blur-md transition duration-300 hover:border-white/30 hover:bg-white/15">
              <div className="mb-2.5 flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2">
                  <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 font-mono font-medium text-indigo-100">
                    CS-204 · Mutual Match
                  </span>
                  <span className="text-white/50">•</span>
                  <span className="text-indigo-100/80">Campus Verified</span>
                </div>
                <span className="inline-flex items-center gap-1 font-medium text-emerald-300">
                  <Sparkles className="size-3.5 text-emerald-300" />
                  94% Match Score
                </span>
              </div>

              <h3 className="mb-1.5 text-base font-bold leading-snug tracking-tight text-white">
                React Architecture ⟷ Data Structures &amp; Algorithms
              </h3>

              <p className="mb-3 text-xs leading-relaxed text-indigo-100/85 sm:text-sm">
                Matched by complementary skills and overlapping study windows —
                scheduled at Campus Library with automatic .ics calendar sync.
              </p>

              <div className="flex flex-wrap items-center gap-2 border-t border-white/15 pt-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-xs font-medium text-white">
                  <ShieldCheck className="size-3.5 text-emerald-300" />
                  Roster Verified
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-xs font-medium text-white">
                  <CalendarCheck2 className="size-3.5 text-indigo-200" />
                  Calendar Synced
                </span>
              </div>
            </div>
          </ScrollReveal>

          {/* Testimonial Card */}
          <ScrollReveal mode="intro" delayMs={190}>
            <div className="rounded-2xl border border-white/15 bg-white/8 p-4 shadow-lg backdrop-blur-md">
              <p className="mb-3 text-sm italic leading-relaxed text-white/95">
                &ldquo;BrainBridge makes it effortless to find trustworthy peers
                in my department and turn quick questions into structured study
                sessions.&rdquo;
              </p>
              <div className="flex items-center gap-3">
                <div className="flex size-8 items-center justify-center rounded-full border border-white/20 bg-indigo-800/80 text-xs font-bold text-white shadow-2xs">
                  PS
                </div>
                <div>
                  <p className="text-xs font-semibold tracking-wide text-white">
                    Priya Subramanian
                  </p>
                  <p className="text-xs font-medium text-indigo-200">
                    Computer Science Mentor • Verified Campus Member
                  </p>
                </div>
              </div>
            </div>
          </ScrollReveal>
        </section>

        <footer className="relative z-10 flex items-center justify-between border-t border-white/15 pt-4 text-xs text-indigo-100/75">
          <div className="flex items-center gap-2">
            <span className="size-2 animate-pulse rounded-full bg-emerald-400" />
            <span className="tracking-wide text-white/85">
              Verified Student Roster &amp; Campus Access
            </span>
          </div>
          <span className="font-mono text-indigo-200/75">BrainBridge Campus</span>
        </footer>
      </aside>
    </div>
  );
}
