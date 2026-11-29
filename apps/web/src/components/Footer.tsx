'use client';

import Link from 'next/link';
import {
  ArrowUpRight,
  GraduationCap,
  MessageSquare,
  ShieldCheck,
} from 'lucide-react';

import SplitTextReveal from './motion/SplitTextReveal';

const FOOTER_NAV_LINKS = [
  { label: 'Home', href: '/' },
  { label: 'Browse Students', href: '/students' },
  { label: 'My Requests', href: '/requests' },
  { label: 'My Profile', href: '/profile' },
  { label: 'Claim College ID', href: '/claim-account' },
] as const;

export default function Footer() {
  return (
    <footer
      id="footer"
      className="relative overflow-hidden border-t border-white/10 bg-[#0D101B] text-white"
    >
      {/* 1. Top CTA Section */}
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-10 border-b border-white/10 px-6 py-16 sm:px-8 md:flex-row md:items-center md:py-20 lg:px-10">
        <div>
          <div className="mb-4 flex items-center gap-x-3">
            <span className="relative flex size-3">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-indigo-400 opacity-75" />
              <span className="relative inline-flex size-3 rounded-full bg-indigo-500" />
            </span>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-400 sm:text-sm">
              Ready to learn &amp; teach on campus?
            </p>
          </div>
          <SplitTextReveal
            as="h2"
            mode="scroll"
            ariaLabel="Let's swap skills & grow together."
            className="max-w-2xl text-4xl font-bold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl"
          >
            Let&apos;s swap skills &amp; <br className="hidden sm:block" />
            <span
              data-no-split="true"
              className="bg-gradient-to-r from-indigo-400 via-violet-300 to-cyan-300 bg-clip-text italic text-transparent"
            >
              grow together.
            </span>
          </SplitTextReveal>
        </div>

        <Link
          href="/students"
          className="group inline-flex shrink-0 items-center gap-3 rounded-full bg-indigo-600 px-8 py-4 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-0.5 hover:bg-indigo-500 hover:shadow-[0_0_30px_rgba(99,102,241,0.45)] sm:text-base"
        >
          <span>Explore Campus Peers</span>
          <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </Link>
      </div>

      {/* 2. Navigation Pills & Quick Action Badges */}
      <div className="relative z-10 mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-6 pb-8 pt-12 sm:flex-row sm:px-8 lg:px-10">
        <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
          {FOOTER_NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-full border border-white/10 bg-white/5 px-4.5 py-2 text-sm font-semibold text-white/85 transition-all duration-200 hover:bg-white/10 hover:text-white"
            >
              {link.label}
            </Link>
          ))}
        </div>

        <div className="flex gap-3">
          <Link
            href="/students"
            aria-label="Browse Students Directory"
            title="Browse Students"
            className="flex size-11 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white/75 shadow-xs transition-all duration-200 hover:bg-indigo-600 hover:text-white"
          >
            <GraduationCap className="size-4" />
          </Link>
          <Link
            href="/requests"
            aria-label="My Exchange Requests"
            title="My Requests"
            className="flex size-11 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white/75 shadow-xs transition-all duration-200 hover:bg-indigo-600 hover:text-white"
          >
            <MessageSquare className="size-4" />
          </Link>
          <Link
            href="/claim-account"
            aria-label="Verify College Student ID"
            title="Claim College ID"
            className="flex size-11 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white/75 shadow-xs transition-all duration-200 hover:bg-indigo-600 hover:text-white"
          >
            <ShieldCheck className="size-4" />
          </Link>
        </div>
      </div>

      {/* 3. Signature Typographic Watermark */}
      <div className="pointer-events-none relative flex w-full select-none justify-center overflow-hidden py-2 sm:py-4">
        <div
          aria-hidden="true"
          role="presentation"
          className="select-none text-[13vw] font-black leading-none tracking-[0.06em] text-transparent sm:text-[10.5vw]"
          style={{
            backgroundImage:
              'linear-gradient(to bottom, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.015) 100%)',
            WebkitBackgroundClip: 'text',
            backgroundClip: 'text',
          }}
        >
          BRAINBRIDGE.
        </div>
      </div>

      {/* 4. Bottom Copyright */}
      <div className="relative z-10 border-t border-white/10">
        <div className="mx-auto flex max-w-7xl items-center justify-center px-6 py-6 sm:justify-start sm:px-8 lg:px-10">
          <div className="flex items-center gap-3">
            <div className="size-2.5 shrink-0 rounded-full bg-indigo-500" />
            <p className="text-sm font-medium text-white/75">
              © {new Date().getFullYear()} BrainBridge. Built for peer-to-peer
              student skill exchange.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
