'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type SyntheticEvent,
} from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowUpRight,
  Compass,
  RotateCcw,
  Send,
  Sparkles,
  UserRound,
  X,
} from 'lucide-react';

import {
  INITIAL_GUIDE_REPLY,
  getContextAreaLabel,
  getContextPrompts,
  resolveGuideQuery,
  type GuideReply,
} from '../utils/campusGuideKnowledge';
import { GUIDE_CLOSE_EVENT, GUIDE_OPEN_EVENT } from '../utils/motionConfig';

type GuideMessage =
  | { id: string; role: 'user'; text: string }
  | { id: string; role: 'bot'; reply: GuideReply };

const INITIAL_MESSAGES: readonly GuideMessage[] = [
  { id: 'guide-init', role: 'bot', reply: INITIAL_GUIDE_REPLY },
];

export default function SkillBot() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [messages, setMessages] =
    useState<readonly GuideMessage[]>(INITIAL_MESSAGES);
  const msgCounterRef = useRef(0);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const contextPrompts = useMemo(
    () => getContextPrompts(pathname),
    [pathname]
  );
  const areaLabel = useMemo(() => getContextAreaLabel(pathname), [pathname]);

  useEffect(() => {
    window.dispatchEvent(
      new Event(isOpen ? GUIDE_OPEN_EVENT : GUIDE_CLOSE_EVENT)
    );
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key === '/') {
        event.preventDefault();
        setIsOpen((prev) => !prev);
      } else if (event.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const rafId = window.requestAnimationFrame(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [isOpen, messages.length]);

  const submitQuery = useCallback((rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed) return;

    const seq = ++msgCounterRef.current;
    const userMsg: GuideMessage = {
      id: `user-${seq}`,
      role: 'user',
      text: trimmed,
    };
    const botMsg: GuideMessage = {
      id: `bot-${seq}`,
      role: 'bot',
      reply: resolveGuideQuery(trimmed),
    };

    setMessages((prev) => [...prev, userMsg, botMsg]);
    setInputValue('');
  }, []);

  function handleFormSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    submitQuery(inputValue);
  }

  function handleReset() {
    setMessages(INITIAL_MESSAGES);
    setInputValue('');
    inputRef.current?.focus();
  }

  return (
    <>
      {isOpen && (
        <div
          aria-hidden="true"
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 z-40 bg-black/30 backdrop-blur-[1px] lg:hidden"
        />
      )}

      <aside
        aria-label="BrainBridge Campus Guide"
        aria-hidden={!isOpen}
        className={`fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l border-gray-200/90 bg-white/95 shadow-2xl backdrop-blur-2xl transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none sm:w-[400px] dark:border-gray-800 dark:bg-gray-950/95 ${
          isOpen
            ? 'pointer-events-auto translate-x-0'
            : 'pointer-events-none translate-x-full'
        }`}
      >
        <header className="flex items-center justify-between border-b border-gray-200/80 bg-gradient-to-r from-indigo-600/10 via-violet-600/10 to-cyan-500/10 px-4 py-3.5 dark:border-gray-800 dark:from-indigo-500/15 dark:via-violet-500/15 dark:to-cyan-500/10">
          <div className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-full bg-gradient-to-tr from-indigo-600 via-violet-600 to-cyan-500 text-white shadow-sm">
              <Sparkles size={17} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-gray-900 dark:text-white">
                Campus Guide
              </h2>
              <p className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
                Feature &amp; docs navigator
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleReset}
              title="Reset conversation"
              aria-label="Reset conversation"
              tabIndex={isOpen ? 0 : -1}
              className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-200/70 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
            >
              <RotateCcw size={16} />
            </button>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              title="Close guide (Esc)"
              aria-label="Close Campus Guide"
              tabIndex={isOpen ? 0 : -1}
              className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-200/70 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
            >
              <X size={18} />
            </button>
          </div>
        </header>

        <div className="border-b border-gray-100 bg-gray-50/70 px-4 py-3 dark:border-gray-800/80 dark:bg-gray-900/50">
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            <Compass size={13} />
            <span>On: {areaLabel}</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {contextPrompts.map((prompt) => (
              <button
                key={prompt.id}
                type="button"
                tabIndex={isOpen ? 0 : -1}
                onClick={() => submitQuery(prompt.query)}
                className="cursor-pointer rounded-full border border-indigo-200/90 bg-white px-2.5 py-1 text-xs font-medium text-indigo-700 transition hover:border-indigo-400 hover:bg-indigo-50 dark:border-indigo-500/30 dark:bg-gray-900 dark:text-indigo-300 dark:hover:border-indigo-400 dark:hover:bg-indigo-950/60"
              >
                {prompt.label}
              </button>
            ))}
          </div>
        </div>

        <div
          data-lenis-prevent
          className="flex-1 space-y-4 overflow-y-auto p-4"
          aria-live="polite"
        >
          {messages.map((item) => {
            if (item.role === 'user') {
              return (
                <div key={item.id} className="flex items-start justify-end gap-2">
                  <p className="max-w-[82%] rounded-2xl rounded-br-sm bg-indigo-600 px-3.5 py-2.5 text-sm leading-relaxed text-white shadow-xs">
                    {item.text}
                  </p>
                  <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                    <UserRound size={14} />
                  </div>
                </div>
              );
            }

            return (
              <div key={item.id} className="flex items-start gap-2.5">
                <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                  <Sparkles size={14} />
                </div>

                <div className="min-w-0 flex-1 space-y-2.5 rounded-2xl rounded-tl-sm border border-gray-200/90 bg-gray-50/90 p-3.5 dark:border-gray-800 dark:bg-gray-900/90">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wide text-indigo-700 dark:text-indigo-300">
                      {item.reply.title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-gray-700 dark:text-gray-300">
                      {item.reply.summary}
                    </p>
                  </div>

                  {item.reply.steps.length > 0 && (
                    <ul className="space-y-1.5 border-t border-gray-200/70 pt-2.5 text-xs leading-relaxed text-gray-600 dark:border-gray-800 dark:text-gray-400">
                      {item.reply.steps.map((step) => (
                        <li key={step} className="flex items-start gap-2">
                          <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-indigo-500" />
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {item.reply.links.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {item.reply.links.map((link) => (
                        <Link
                          key={`${item.id}-${link.href}`}
                          href={link.href}
                          tabIndex={isOpen ? 0 : -1}
                          onClick={() => {
                            if (window.innerWidth < 1024) {
                              setIsOpen(false);
                            }
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                        >
                          <span>{link.label}</span>
                          <ArrowUpRight size={13} />
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        <form
          onSubmit={handleFormSubmit}
          className="flex items-center gap-2 border-t border-gray-200/90 bg-white/90 p-3 dark:border-gray-800 dark:bg-gray-950/90"
        >
          <input
            ref={inputRef}
            value={inputValue}
            onChange={(event) => setInputValue(event.target.value)}
            placeholder="Ask where a feature or note lives..."
            aria-label="Ask Campus Guide"
            tabIndex={isOpen ? 0 : -1}
            className="min-w-0 flex-1 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-indigo-500 focus:bg-white dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:focus:border-indigo-400 dark:focus:bg-gray-950"
          />

          <button
            type="submit"
            disabled={!inputValue.trim()}
            aria-label="Send question"
            tabIndex={isOpen ? 0 : -1}
            className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 text-white shadow-sm transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Send size={16} />
          </button>
        </form>
      </aside>

      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open Campus Guide (Ctrl+/)"
          aria-expanded={isOpen}
          title="Campus Guide (Ctrl+/)"
          className="group fixed bottom-5 right-4 z-40 flex size-12 cursor-pointer items-center justify-center rounded-full border border-indigo-200/80 bg-white/95 shadow-[0_8px_24px_rgba(79,70,229,0.22),0_3px_10px_rgba(15,23,42,0.08)] backdrop-blur-xl transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-400 hover:shadow-[0_12px_28px_rgba(79,70,229,0.32)] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 sm:right-6 dark:border-indigo-500/35 dark:bg-gray-900/95 dark:shadow-[0_8px_26px_rgba(0,0,0,0.5)] dark:hover:border-indigo-400"
        >
          <span className="flex size-9 items-center justify-center rounded-full bg-gradient-to-tr from-indigo-600 via-violet-600 to-cyan-500 text-white shadow-inner transition-transform duration-200 group-hover:scale-105">
            <Sparkles size={18} />
          </span>
        </button>
      )}
    </>
  );
}
