'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight, Check, GraduationCap, UserPlus, ChevronDown, Heart, MapPin, Mic, Phone, Search, Shield, Sparkles, Video, X, Eye, Coffee, Clock, MessageCircle,
} from 'lucide-react';
import Logo from '@/components/Logo';
import MoroccoFlag from '@/components/MoroccoFlag';

/* ------------------------------------------------------------------ */
/* Small building blocks                                               */
/* ------------------------------------------------------------------ */

const fadeUp = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
} as const;

function CTA({ children = 'Create my free profile', big = false }: { children?: React.ReactNode; big?: boolean }) {
  return (
    <Link
      href="/auth/registration"
      className={`group inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 font-semibold text-white shadow-[0_10px_40px_-10px_rgba(255,77,61,0.8)] transition hover:shadow-[0_14px_50px_-8px_rgba(255,120,40,0.9)] active:scale-[0.98] ${
        big ? 'h-14 px-8 text-[17px]' : 'h-12 px-6 text-[15px]'
      }`}
    >
      {children}
      <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
    </Link>
  );
}

/** A phone outline around a piece of the app. */
function Phone_({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`relative rounded-[2.6rem] border border-white/10 bg-neutral-950 p-2.5 shadow-[0_40px_120px_-30px_rgba(255,90,40,0.45)] ${className}`}>
      <div className="relative h-full w-full overflow-hidden rounded-[2.1rem] bg-black">
        <div className="absolute left-1/2 top-2 z-20 h-5 w-24 -translate-x-1/2 rounded-full bg-black" />
        {children}
      </div>
    </div>
  );
}

const PEOPLE = [
  { name: 'Lina', age: 24, img: '/demo/lina.svg', km: 3, campus: 'Same campus', tags: ['#coffee', '#hiking', '#books'] },
  { name: 'Adam', age: 23, img: '/demo/adam.svg', km: 6, campus: 'Engineering school', tags: ['#football', '#cooking', '#travel'] },
  { name: 'Salma', age: 21, img: '/demo/salma.svg', km: 2, campus: 'Same campus', tags: ['#music', '#art', '#beach'] },
  { name: 'Hugo', age: 24, img: '/demo/hugo.svg', km: 9, campus: 'Business school', tags: ['#cinema', '#gym', '#photo'] },
];

/** The discover screen, swiping by itself. */
function SwipeDemo() {
  const [i, setI] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  useEffect(() => {
    const t = setInterval(() => {
      setDir((d) => (d === 1 ? -1 : 1));
      setI((n) => (n + 1) % PEOPLE.length);
    }, 2600);
    return () => clearInterval(t);
  }, []);
  const p = PEOPLE[i];
  const next = PEOPLE[(i + 1) % PEOPLE.length];
  return (
    <div className="absolute inset-0 flex flex-col px-3 pb-4 pt-10">
      <div className="mb-2 flex items-center justify-between px-1">
        <span className="text-[15px] font-bold text-white">Discover</span>
        <span className="flex items-center gap-1 text-[10px] text-white/50"><MapPin className="h-3 w-3" /> Near you</span>
      </div>
      <div className="relative flex-1">
        <div className="absolute inset-0 scale-[0.95] overflow-hidden rounded-3xl opacity-60">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={next.img} alt="" className="h-full w-full object-cover" />
        </div>
        <AnimatePresence initial={false} custom={dir}>
          <motion.div
            key={p.name}
            custom={dir}
            className="absolute inset-0 overflow-hidden rounded-3xl"
            initial={{ scale: 0.95, opacity: 0.6 }}
            animate={{ scale: 1, opacity: 1, x: 0, rotate: 0 }}
            exit={{ x: dir * 320, rotate: dir * 18, opacity: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.img} alt={`Demo profile ${p.name}`} className="h-full w-full object-cover" />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent p-4 pt-16">
              <p className="text-[19px] font-bold text-white">{p.name}, {p.age}</p>
              <p className="mb-1 flex items-center gap-1 text-[11px] text-white/70"><MapPin className="h-3 w-3" /> {p.km} km away</p>
              <p className={`mb-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${p.campus === 'Same campus' ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white' : 'bg-white/15 text-white/85'}`}><GraduationCap className="h-3 w-3" /> {p.campus}</p>
              <div className="flex flex-wrap gap-1">
                {p.tags.map((t) => <span key={t} className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] text-white backdrop-blur">{t}</span>)}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="mt-3 flex items-center justify-center gap-5">
        <span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white/80"><X className="h-5 w-5" /></span>
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-purple-500 to-pink-500 text-white shadow-lg"><UserPlus className="h-6 w-6" /></span>
      </div>
    </div>
  );
}

function ChatDemo() {
  return (
    <div className="absolute inset-0 flex flex-col bg-[radial-gradient(circle_at_30%_20%,rgba(255,90,40,0.22),transparent_55%),radial-gradient(circle_at_80%_90%,rgba(255,150,30,0.15),transparent_50%)]">
      <div className="flex items-center gap-2 border-b border-white/5 bg-black/40 px-3 pb-2 pt-9 backdrop-blur">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/demo/salma.svg" alt="" className="h-8 w-8 rounded-full object-cover" />
        <div className="flex-1">
          <p className="text-[12px] font-semibold text-white">Salma</p>
          <p className="text-[9px] text-emerald-400">online</p>
        </div>
        <Video className="h-4 w-4 text-white/80" />
        <Phone className="h-4 w-4 text-white/80" />
      </div>
      <div className="flex flex-1 flex-col justify-end gap-1.5 p-3 text-[11px]">
        <span className="self-center rounded-full bg-white/10 px-2 py-0.5 text-[9px] text-white/60">You&apos;re connected with Salma</span>
        <span className="max-w-[78%] self-start rounded-2xl rounded-bl-md bg-neutral-800 px-3 py-1.5 text-white">You&apos;re in the algorithms class too? 😄</span>
        <span className="max-w-[78%] self-end rounded-2xl rounded-br-md bg-gradient-to-br from-purple-500 to-pink-500 px-3 py-1.5 text-white">Yes! The exam is next week 😅</span>
        <span className="flex items-center gap-2 self-end rounded-2xl rounded-br-md bg-gradient-to-br from-purple-500 to-pink-500 px-3 py-2 text-white">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/25">▶</span>
          <span className="flex h-3 items-end gap-[2px]">{[5, 9, 6, 11, 7, 10, 4, 8, 12, 6, 9, 5].map((h, k) => <span key={k} className="w-[2px] rounded bg-white/80" style={{ height: h }} />)}</span>
          <span className="text-[9px]">0:07</span>
        </span>
        <span className="max-w-[78%] self-start rounded-2xl rounded-bl-md bg-neutral-800 px-3 py-1.5 text-white">Library on Saturday? We can revise together 📚</span>
      </div>
      <div className="flex items-center gap-2 p-2.5">
        <span className="flex-1 rounded-full bg-white/10 px-3 py-2 text-[11px] text-white/40">Message</span>
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-purple-500 to-pink-500"><Mic className="h-4 w-4 text-white" /></span>
      </div>
    </div>
  );
}

function CallDemo() {
  return (
    <div className="absolute inset-0">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/demo/adam.svg" alt="" className="h-full w-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/70" />
      <div className="absolute inset-x-0 top-9 text-center">
        <p className="text-[13px] font-semibold text-white">Adam</p>
        <p className="text-[10px] text-white/70">4:12</p>
      </div>
      <div className="absolute right-3 top-16 h-24 w-16 overflow-hidden rounded-xl border border-white/20">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/demo/lina.svg" alt="" className="h-full w-full object-cover" />
      </div>
      <div className="absolute inset-x-0 bottom-5 flex justify-center gap-3">
        {[Video, Mic].map((I, k) => <span key={k} className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 backdrop-blur"><I className="h-4 w-4 text-white" /></span>)}
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-red-500"><Phone className="h-4 w-4 rotate-[135deg] text-white" /></span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* "Which one are you?" — a reason for every kind of person            */
/* ------------------------------------------------------------------ */

const TYPES = [
  {
    key: 'study',
    label: 'Study partner',
    emoji: '📚',
    title: 'Revise with someone who takes the same exams.',
    body: 'Find students in your field or on your campus who want to study, quiz each other or share notes before exams. Working with someone keeps you going.',
    points: ['"Same campus" badge on cards', 'Filter by interests like #math or #code', 'Plan a session in chat or on a video call'],
  },
  {
    key: 'project',
    label: 'Project teammate',
    emoji: '💻',
    title: 'Build your team for the next project or hackathon.',
    body: 'Show what you are good at, see what others work on, and team up with people who want to ship something, not just talk about it.',
    points: ['Your skills and interests on your card', 'See who wants to team up near you', 'Voice notes and calls to plan fast'],
  },
  {
    key: 'new',
    label: 'New on campus',
    emoji: '🎓',
    title: 'First year, new city, nobody you know yet?',
    body: 'Add your school and people from the same campus get a badge on your card. Start with a coffee between classes. Your exact location is never shown, only the distance.',
    points: ['Meet students from your campus', 'Only the distance is shown, never your address', 'Works for any school or university'],
  },
  {
    key: 'sport',
    label: 'Sport & hobbies',
    emoji: '⚽',
    title: 'Find people for a match, a run or a jam session.',
    body: 'Football on Sunday, gym before class, chess, music, photography: find students nearby who are into the same things.',
    points: ['Shared interests shown up front', 'People near you come first', 'Free, no paywall'],
  },
  {
    key: 'language',
    label: 'Language exchange',
    emoji: '🗣️',
    title: 'Practise English, French or Spanish for real.',
    body: 'Swap languages with another student: you help with yours, they help with theirs. Voice notes make it easy to practise without pressure.',
    points: ['Voice notes to practise speaking', 'Video calls when you are ready', 'Your number stays private'],
  },
] as const;

function WhoAreYou() {
  const [k, setK] = useState(0);
  const t = TYPES[k];
  return (
    <section id="for-you" className="mx-auto max-w-6xl px-5 py-20 md:py-28">
      <motion.div {...fadeUp} className="mx-auto mb-10 max-w-2xl text-center">
        <p className="mb-3 text-[13px] font-semibold uppercase tracking-[0.18em] text-[#ff8a3d]">Every kind of student</p>
        <h2 className="text-[34px] font-bold leading-[1.1] text-white md:text-5xl">Which one sounds like you?</h2>
      </motion.div>

      <div className="-mx-5 mb-8 flex gap-2 overflow-x-auto px-5 pb-2 [scrollbar-width:none] md:mx-0 md:flex-wrap md:justify-center md:px-0">
        {TYPES.map((x, n) => (
          <button
            key={x.key}
            onClick={() => setK(n)}
            className={`shrink-0 rounded-full border px-4 py-2.5 text-[14px] font-medium transition ${
              n === k ? 'border-transparent bg-white text-black' : 'border-white/15 text-white/75 hover:border-white/30 hover:text-white'
            }`}
          >
            <span className="mr-1.5">{x.emoji}</span>{x.label}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={t.key}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.3 }}
          className="mx-auto grid max-w-4xl items-center gap-8 rounded-[2rem] border border-white/10 bg-gradient-to-br from-white/[0.06] to-white/[0.02] p-7 md:grid-cols-[1.2fr_1fr] md:p-10"
        >
          <div>
            <h3 className="mb-3 text-2xl font-bold leading-snug text-white md:text-3xl">{t.title}</h3>
            <p className="mb-6 text-[16px] leading-relaxed text-white/65">{t.body}</p>
            <CTA>Try it free</CTA>
          </div>
          <ul className="space-y-3">
            {t.points.map((p) => (
              <li key={p} className="flex items-start gap-3 rounded-2xl bg-black/40 p-4 text-[15px] text-white/85">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-purple-500 to-pink-500"><Check className="h-3 w-3 text-white" /></span>
                {p}
              </li>
            ))}
          </ul>
        </motion.div>
      </AnimatePresence>
    </section>
  );
}

/* ------------------------------------------------------------------ */

const FAQ = [
  { q: 'Is it really free?', a: 'Yes. Likes, chat, voice notes, voice and video calls are all free. There is no paid plan and nothing hidden behind one. We are students too.' },
  { q: 'Is it only for students?', a: 'It is made for students, but anyone 18 or older can join. You must be 18+ to sign up. Adding your school is optional.' },
  { q: 'Is this a dating app?', a: 'No. Sahbi is for finding study partners, project teammates and friends. You choose what you are looking for on your profile.' },
  { q: 'Who can send me messages?', a: 'Only people you are connected with, which means you both tapped Connect. If someone bothers you, block or report them from their profile or the chat.' },
  { q: 'Can people see where I live?', a: 'No. Others only see roughly how far away you are, never your address or exact position.' },
  { q: 'Do I need to share my phone number?', a: 'No. You sign up with just your email, and calls happen inside Sahbi.' },
  { q: 'Who made Sahbi?', a: 'Sahbi (formerly Velora) started as Matcha, a project at 1337 Coding School (part of the 42 network), built by Ali Benhenia and Nourdine, and grew into a full app. The profiles in the pictures on this page are drawings, not real people.' },
];

function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="faq" className="mx-auto max-w-3xl px-5 py-20">
      <motion.h2 {...fadeUp} className="mb-8 text-center text-[32px] font-bold text-white md:text-4xl">Questions people ask first</motion.h2>
      <div className="divide-y divide-white/10 rounded-3xl border border-white/10 bg-white/[0.03]">
        {FAQ.map((f, n) => (
          <div key={f.q}>
            <button onClick={() => setOpen(open === n ? null : n)} className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left text-[16px] font-semibold text-white">
              {f.q}
              <ChevronDown className={`h-5 w-5 shrink-0 text-white/50 transition ${open === n ? 'rotate-180' : ''}`} />
            </button>
            <AnimatePresence initial={false}>
              {open === n && (
                <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden px-6 text-[15px] leading-relaxed text-white/65">
                  <span className="block pb-5">{f.a}</span>
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>
    </section>
  );
}


/* ------------------------------------------------------------------ */
/* The people behind it                                                */
/* ------------------------------------------------------------------ */

const FOUNDERS = [
  {
    name: 'Ali Benhenia',
    role: 'Co-founder',
    photo: 'https://ali-benhenia.vercel.app/me.jpg',
    initials: 'AB',
    note: 'Turned our school project into the app you see here: the chat, calls and the student features.',
    links: [
      { label: 'LinkedIn', href: 'https://www.linkedin.com/in/ali-benhenia/' },
      { label: 'GitHub', href: 'https://github.com/aliBenhenia' },
    ],
  },
  {
    name: 'Nourdine',
    role: 'Co-founder',
    photo: 'https://avatars.githubusercontent.com/u/88409152?s=400&v=4',
    initials: 'N',
    note: 'Built Matcha with Ali at 1337, the project Sahbi grew out of.',
    links: [{ label: 'GitHub', href: 'https://github.com/noureddine-ake' }],
  },
];

function FounderPhoto({ photo, initials, name }: { photo: string; initials: string; name: string }) {
  const [broken, setBroken] = useState(false);
  // An image that failed before the page woke up never fires onError, so check it once here too.
  const check = (el: HTMLImageElement | null) => {
    if (el && el.complete && el.naturalWidth === 0) setBroken(true);
  };
  return (
    <span className="block h-24 w-24 shrink-0 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 p-[3px]">
      {photo && !broken ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img ref={check} src={photo} alt={name} onError={() => setBroken(true)} className="h-full w-full rounded-full object-cover ring-4 ring-black" />
      ) : (
        <span className="flex h-full w-full items-center justify-center rounded-full bg-neutral-900 text-2xl font-bold text-white ring-4 ring-black">{initials}</span>
      )}
    </span>
  );
}

function Founders() {
  return (
    <section id="team" className="mx-auto max-w-5xl px-5 py-20">
      <motion.div {...fadeUp} className="mx-auto mb-10 max-w-2xl text-center">
        <p className="mb-3 text-[13px] font-semibold uppercase tracking-[0.18em] text-[#ff8a3d]">Who made Sahbi</p>
        <h2 className="mb-4 text-[32px] font-bold leading-[1.1] md:text-4xl">Two friends from 1337 who wanted an easier way to find their people</h2>
        <p className="text-[16px] text-white/60">It started as our Matcha project at 1337 Coding School. We kept going because finding teammates and study partners on a big campus is harder than it should be.</p>
      </motion.div>
      <div className="grid gap-5 md:grid-cols-2">
        {FOUNDERS.map((f, n) => (
          <motion.div key={f.name} {...fadeUp} transition={{ ...fadeUp.transition, delay: n * 0.1 }}
            className="flex flex-col items-center gap-4 rounded-[2rem] border border-white/10 bg-gradient-to-br from-white/[0.06] to-white/[0.02] p-7 text-center sm:flex-row sm:items-start sm:text-left">
            <FounderPhoto photo={f.photo} initials={f.initials} name={f.name} />
            <div>
              <h3 className="text-xl font-bold">{f.name}</h3>
              <p className="mb-2 text-[14px] font-medium text-[#ff8a3d]">{f.role}</p>
              <p className="mb-4 text-[15px] leading-relaxed text-white/65">{f.note}</p>
              <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
                {f.links.map((l) => (
                  <a key={l.href} href={l.href} target="_blank" rel="noreferrer"
                    className="rounded-full border border-white/15 px-3.5 py-1.5 text-[13px] text-white/80 hover:border-white/35 hover:text-white">{l.label}</a>
                ))}
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */

export default function Home() {
  const [scrolled, setScrolled] = useState(false);
  const [showBar, setShowBar] = useState(false);
  useEffect(() => {
    const on = () => {
      setScrolled(window.scrollY > 10);
      setShowBar(window.scrollY > 640 && window.innerHeight + window.scrollY < document.documentElement.scrollHeight - 260);
    };
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-black text-white">
      {/* warm glow */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[900px] bg-[radial-gradient(ellipse_70%_50%_at_70%_10%,rgba(255,77,61,0.28),transparent),radial-gradient(ellipse_50%_40%_at_10%_30%,rgba(255,143,26,0.14),transparent)]" />

      {/* Nav */}
      <nav className={`fixed inset-x-0 top-0 z-50 transition ${scrolled ? 'border-b border-white/10 bg-black/70 backdrop-blur-xl' : ''}`}>
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Link href="/" className="flex items-center gap-2">
            <Logo width={28} height={28} color="white" />
            <span className="text-[19px] font-bold">Sahbi</span>
          </Link>
          <div className="hidden items-center gap-8 text-[14px] text-white/70 md:flex">
            <a href="#for-you" className="hover:text-white">Who it&apos;s for</a>
            <a href="#inside" className="hover:text-white">Inside the app</a>
            <a href="#team" className="hover:text-white">Who we are</a>
            <a href="#faq" className="hover:text-white">Questions</a>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/auth/login" className="h-10 rounded-full px-4 text-[14px] font-medium leading-10 text-white/80 hover:text-white">Log in</Link>
            <Link href="/auth/registration" className="h-10 rounded-full bg-white px-4 text-[14px] font-semibold leading-10 text-black hover:bg-white/90">Join free</Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <header className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 pb-16 pt-28 md:grid-cols-[1.1fr_0.9fr] md:pb-24 md:pt-36">
        <div>
          <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
            className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[13px] text-white/75">
            <MoroccoFlag className="h-4 w-6 rounded-[3px]" /> Made in Morocco, by students · 100% free
          </motion.p>
          <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.05 }}
            className="mb-5 text-[44px] font-bold leading-[1.02] tracking-tight sm:text-6xl md:text-[68px]">
            Meet students<br />
            <span className="bg-gradient-to-r from-[#ff4d3d] to-[#ff8f1a] bg-clip-text text-transparent">near your campus.</span>
          </motion.h1>
          <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.12 }}
            className="mb-8 max-w-lg text-[18px] leading-relaxed text-white/70">
            Find study partners, project teammates and new friends near your campus. See what you have in common, connect when it&apos;s mutual, then chat, send a voice note or jump on a video call. Free, always.
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.2 }}
            className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <CTA big />
            <a href="#inside" className="inline-flex h-14 items-center justify-center rounded-full border border-white/15 px-7 text-[16px] font-medium text-white/85 hover:border-white/30 hover:text-white">
              See the app first
            </a>
          </motion.div>
          <motion.ul initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }}
            className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[14px] text-white/60">
            {['For students 18+', 'Same campus badge', 'Only connections can message you'].map((x) => (
              <li key={x} className="flex items-center gap-1.5"><Check className="h-4 w-4 text-[#ff8a3d]" />{x}</li>
            ))}
          </motion.ul>
        </div>

        <motion.div initial={{ opacity: 0, y: 30, rotate: 2 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ duration: 0.8, delay: 0.15 }}
          className="relative mx-auto w-[280px] sm:w-[300px]">
          <Phone_ className="h-[560px] sm:h-[600px]"><SwipeDemo /></Phone_>
          <motion.div animate={{ y: [0, -8, 0] }} transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -left-14 top-24 hidden items-center gap-2 rounded-2xl border border-white/10 bg-neutral-900/90 px-3 py-2.5 text-[13px] shadow-xl backdrop-blur sm:flex">
            <UserPlus className="h-4 w-4 text-[#ff8a3d]" /> You&apos;re connected!
          </motion.div>
          <motion.div animate={{ y: [0, 8, 0] }} transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -right-12 bottom-32 hidden items-center gap-2 rounded-2xl border border-white/10 bg-neutral-900/90 px-3 py-2.5 text-[13px] shadow-xl backdrop-blur sm:flex">
            <Mic className="h-4 w-4 text-[#ff8a3d]" /> Voice note · 0:07
          </motion.div>
        </motion.div>
      </header>

      {/* The honest pitch */}
      <section className="border-y border-white/10 bg-white/[0.02]">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-14 md:grid-cols-3">
          {[
            { i: Coffee, t: 'Real people, real goals', d: 'Every card shows what someone is looking for: a study partner, a teammate, a friend.' },
            { i: Shield, t: 'You stay in control', d: 'Only people you both chose can message. Block, report or disconnect whenever you want.' },
            { i: Clock, t: 'Fits a student life', d: 'Filters do the sorting, so a few minutes between classes is plenty.' },
          ].map(({ i: I, t, d }) => (
            <motion.div key={t} {...fadeUp} className="flex gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-500/20 to-pink-500/20 text-[#ff8a3d]"><I className="h-5 w-5" /></span>
              <div>
                <h3 className="mb-1 text-[17px] font-semibold">{t}</h3>
                <p className="text-[15px] leading-relaxed text-white/60">{d}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      <WhoAreYou />

      {/* Inside the app */}
      <section id="inside" className="relative mx-auto max-w-6xl px-5 py-20 md:py-28">
        <motion.div {...fadeUp} className="mx-auto mb-14 max-w-2xl text-center">
          <p className="mb-3 text-[13px] font-semibold uppercase tracking-[0.18em] text-[#ff8a3d]">Inside the app</p>
          <h2 className="mb-4 text-[34px] font-bold leading-[1.1] md:text-5xl">From &ldquo;hi&rdquo; to &ldquo;see you at the library&rdquo;</h2>
          <p className="text-[17px] text-white/60">Everything you need to find your people on campus, in one app.</p>
        </motion.div>

        <div className="grid gap-12 md:grid-cols-3 md:gap-8">
          {[
            { el: <SwipeDemo />, icon: Search, t: '1. Find students', d: 'Swipe through students near you, or search by distance, campus and interests.' },
            { el: <ChatDemo />, icon: MessageCircle, t: '2. Talk', d: 'Text, emojis and voice notes. Set a chat wallpaper, even your own photo.' },
            { el: <CallDemo />, icon: Video, t: '3. Call or meet up', d: 'Plan a study session or a project call, then meet on campus.' },
          ].map(({ el, icon: I, t, d }, n) => (
            <motion.div key={t} {...fadeUp} transition={{ ...fadeUp.transition, delay: n * 0.1 }} className="flex flex-col items-center text-center">
              <Phone_ className="mb-7 h-[440px] w-[230px]">{el}</Phone_>
              <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/5 text-[#ff8a3d]"><I className="h-5 w-5" /></span>
              <h3 className="mb-2 text-xl font-semibold">{t}</h3>
              <p className="max-w-xs text-[15px] leading-relaxed text-white/60">{d}</p>
            </motion.div>
          ))}
        </div>

        <motion.div {...fadeUp} className="mt-16 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { i: Eye, t: 'See who viewed you' },
            { i: UserPlus, t: 'See who wants to connect' },
            { i: Phone, t: 'Voice and video calls' },
            { i: MapPin, t: 'Distance only, never your address' },
          ].map(({ i: I, t }) => (
            <div key={t} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-4 text-[15px] text-white/80">
              <I className="h-5 w-5 shrink-0 text-[#ff8a3d]" /> {t}
            </div>
          ))}
        </motion.div>
      </section>

      <Founders />

      <Faq />

      {/* Final call */}
      <section className="px-5 pb-24 pt-6">
        <motion.div {...fadeUp}
          className="relative mx-auto max-w-4xl overflow-hidden rounded-[2.2rem] bg-gradient-to-br from-[#ff4d3d] to-[#ff8f1a] px-7 py-14 text-center md:py-20">
          <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-white/15 blur-3xl" />
          <h2 className="relative mb-4 text-[34px] font-bold leading-[1.1] text-white md:text-5xl">Your study partner might be<br className="hidden sm:block" /> one building away.</h2>
          <p className="relative mx-auto mb-8 max-w-md text-[17px] text-white/90">Make your profile, add your campus and what you&apos;re looking for, and say hi. It&apos;s free and takes about two minutes.</p>
          <Link href="/auth/registration"
            className="relative inline-flex h-14 items-center gap-2 rounded-full bg-black px-8 text-[17px] font-semibold text-white transition hover:bg-neutral-900 active:scale-[0.98]">
            Create my free profile <ArrowRight className="h-4 w-4" />
          </Link>
          <p className="relative mt-4 text-[14px] text-white/85">
            Already a member? <Link href="/auth/login" className="font-semibold underline underline-offset-4">Log in</Link>
          </p>
        </motion.div>
      </section>

      <footer className="border-t border-white/10 px-5 py-8 text-center text-[13px] text-white/45">
        <p>Made by Ali Benhenia and Nourdine. Sahbi (formerly Velora) began as Matcha, a project at 1337 Coding School (42 network). <a href="https://github.com/aliBenhenia/velora-app" className="text-white/70 hover:text-white" target="_blank" rel="noreferrer">Source on GitHub</a></p>
        <p className="mt-1 inline-flex items-center gap-1.5">© 2026 Sahbi · Made in Morocco <MoroccoFlag className="h-3 w-[18px] rounded-[2px]" /></p>
      </footer>

      {/* Sticky join bar on phones */}
      <AnimatePresence>
        {showBar && (
          <motion.div initial={{ y: 100 }} animate={{ y: 0 }} exit={{ y: 100 }}
            className="fixed inset-x-0 bottom-0 z-50 border-t border-white/10 bg-black/85 px-4 pt-3 backdrop-blur-xl md:hidden"
            style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}>
            <Link href="/auth/registration" className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 text-[16px] font-semibold text-white">
              Create my free profile <ArrowRight className="h-4 w-4" />
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
