'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from 'framer-motion';
import { GraduationCap, Info, UserPlus, Loader, MapPin, RotateCcw, X } from 'lucide-react';
import { sameCampus } from '@/lib/campus';
import { goalInfo } from '@/lib/goals';
import Image from 'next/image';
import { toast } from 'sonner';
import api, { errorMessage } from '@/lib/api';
import { Suggestions, useDiscover } from '@/contexts/discover-context';
import MatchPopup, { MatchData } from '@/components/matchPopup';
import { getImageUrl } from '@/lib/utils';
import { useGlobal } from '@/contexts/globalcontext';

const SWIPE_DISTANCE = 110;

/** One profile card. The top card can be dragged; the one under it just waits. */
function ProfileCard({
  profile, myTags, myCampus, myGoals, top, onSwipe, onInfo, swipeRef,
}: {
  profile: Suggestions;
  myTags: Set<string>;
  myCampus?: string | null;
  myGoals?: string[];
  top: boolean;
  onSwipe: (dir: 'left' | 'right') => void;
  onInfo: () => void;
  swipeRef?: React.MutableRefObject<((dir: 'left' | 'right') => void) | null>;
}) {
  const [photo, setPhoto] = useState(0);
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-300, 0, 300], [-14, 0, 14]);
  const likeOpacity = useTransform(x, [20, SWIPE_DISTANCE], [0, 1]);
  const nopeOpacity = useTransform(x, [-SWIPE_DISTANCE, -20], [1, 0]);

  const flyOut = useCallback((dir: 'left' | 'right') => {
    animate(x, dir === 'right' ? 600 : -600, { duration: 0.28, ease: 'easeIn' });
    setTimeout(() => onSwipe(dir), 220);
  }, [x, onSwipe]);

  useEffect(() => {
    if (top && swipeRef) swipeRef.current = flyOut;
  }, [top, swipeRef, flyOut]);

  const shared = profile.tags.filter((t) => myTags.has(t.name));
  const others = profile.tags.filter((t) => !myTags.has(t.name));
  const photos = profile.photos.length ? profile.photos : [];
  const name = profile.first_name || profile.username;

  return (
    <motion.div
      className="absolute inset-0"
      style={top ? { x, rotate } : undefined}
      initial={top ? false : { scale: 0.95, y: 12 }}
      animate={top ? { scale: 1, y: 0 } : { scale: 0.95, y: 12 }}
      drag={top ? 'x' : false}
      dragElastic={0.9}
      dragConstraints={{ left: 0, right: 0 }}
      onDragEnd={(_, info) => {
        if (info.offset.x > SWIPE_DISTANCE || info.velocity.x > 600) flyOut('right');
        else if (info.offset.x < -SWIPE_DISTANCE || info.velocity.x < -600) flyOut('left');
      }}
    >
      <div className="relative h-full w-full rounded-3xl overflow-hidden bg-neutral-900 border border-white/10 shadow-2xl">
        {photos[photo] && (
          <Image
            src={getImageUrl(photos[photo].photo_url)}
            alt={name}
            fill
            priority={top}
            draggable={false}
            sizes="(max-width: 768px) 100vw, 448px"
            className="object-cover pointer-events-none"
          />
        )}

        {/* Photo bars, like stories */}
        {photos.length > 1 && (
          <div className="absolute top-2 left-3 right-3 flex gap-1 z-10">
            {photos.map((p, i) => (
              <span key={p.id} className={`h-1 flex-1 rounded-full ${i === photo ? 'bg-white' : 'bg-white/35'}`} />
            ))}
          </div>
        )}

        {/* Tap the left or right half to change photo */}
        {top && photos.length > 1 && (
          <div className="absolute inset-x-0 top-0 bottom-40 flex z-10">
            <button aria-label="Previous photo" className="flex-1" onClick={() => setPhoto((p) => Math.max(0, p - 1))} />
            <button aria-label="Next photo" className="flex-1" onClick={() => setPhoto((p) => Math.min(photos.length - 1, p + 1))} />
          </div>
        )}

        {top && (
          <>
            <motion.div style={{ opacity: likeOpacity }} className="absolute top-10 left-6 z-20 -rotate-12 border-4 border-emerald-400 text-emerald-400 font-black text-3xl px-3 rounded-lg">
              CONNECT
            </motion.div>
            <motion.div style={{ opacity: nopeOpacity }} className="absolute top-10 right-6 z-20 rotate-12 border-4 border-rose-500 text-rose-500 font-black text-3xl px-3 rounded-lg">
              SKIP
            </motion.div>
          </>
        )}

        <div className="absolute inset-x-0 bottom-0 z-10 p-5 pt-24 bg-gradient-to-t from-black via-black/70 to-transparent text-white">
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-3xl font-bold leading-tight truncate">
                {name} <span className="font-normal">{profile.age}</span>
              </h2>
              <p className="flex items-center gap-1.5 text-sm text-white/80 mt-1">
                {profile.is_online && <span className="w-2 h-2 rounded-full bg-emerald-400" />}
                {profile.is_online ? 'Online now · ' : ''}
                <MapPin className="w-3.5 h-3.5" /> {profile.distance} km away
              </p>
              {profile.campus && (
                <p className={`mt-1.5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${sameCampus(profile.campus, myCampus) ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white' : 'bg-white/15 text-white/90'}`}>
                  <GraduationCap className="w-3.5 h-3.5" />
                  {sameCampus(profile.campus, myCampus) ? `Same campus · ${profile.campus}` : profile.campus}
                </p>
              )}
            </div>
            <button
              onClick={onInfo}
              aria-label="See full profile"
              className="shrink-0 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center"
            >
              <Info className="w-5 h-5" />
            </button>
          </div>

          {(profile.goals?.length ?? 0) > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {profile.goals!.map((g) => {
                const info = goalInfo(g);
                if (!info) return null;
                const both = myGoals?.includes(g);
                return (
                  <span key={g} className={`px-2.5 py-1 rounded-full text-xs ${both ? 'bg-white text-black font-semibold' : 'bg-white/15 text-white/90'}`}>
                    {info.emoji} {info.label}{both ? ' · you too' : ''}
                  </span>
                );
              })}
            </div>
          )}

          {profile.biography && <p className="mt-2 text-sm text-white/85 line-clamp-2">{profile.biography}</p>}

          {profile.tags.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {shared.map((t) => (
                <span key={t.id} className="px-2.5 py-1 rounded-full text-xs font-semibold bg-purple-500 text-white">
                  {t.name} · you too
                </span>
              ))}
              {others.slice(0, Math.max(0, 4 - shared.length)).map((t) => (
                <span key={t.id} className="px-2.5 py-1 rounded-full text-xs bg-white/15 text-white/90">{t.name}</span>
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

export default function DiscoverPage() {
  const discover = useDiscover();
  const { user, setShowLocationModal } = useGlobal();
  const [matchData, setMatchData] = useState<MatchData | null>(null);
  const [details, setDetails] = useState<Suggestions | null>(null);
  const [passed, setPassed] = useState<Suggestions[]>([]);
  const swipeTop = useRef<((dir: 'left' | 'right') => void) | null>(null);
  const busy = useRef(false);

  useEffect(() => {
    if (user && (user.latitude === null || user.longitude === null)) {
      setShowLocationModal(true);
    } else if (user?.latitude && user?.longitude) {
      discover.fetchSuggestions();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.latitude, user?.longitude, setShowLocationModal]);

  const myTags = new Set((user?.tags || []).map((t) => t.name));
  const [current, next] = discover?.suggestions || [];

  const dropTop = () => {
    discover.setSuggestions((prev) => {
      const rest = prev.slice(1);
      if (rest.length <= 3 && discover.hasMore) discover.fetchMore();
      return rest;
    });
  };

  // Called once the card has flown off the screen.
  const onSwipe = async (dir: 'left' | 'right') => {
    if (!current || busy.current) return;
    busy.current = true;
    const profile = current;
    dropTop();
    try {
      if (dir === 'right') {
        const res = await api.post(`/like/${profile.username}`);
        if (res.data.isMatch) setMatchData(res.data.likedUser);
      } else {
        setPassed((p) => [profile, ...p].slice(0, 10));
      }
    } catch (err) {
      toast.error(errorMessage(err, 'Could not send your like. Please try again.'));
      discover.setSuggestions((prev) => [profile, ...prev]);
    } finally {
      busy.current = false;
    }
  };

  // Passing only happens on this screen, so bringing someone back is free.
  const rewind = () => {
    const [last, ...rest] = passed;
    if (!last) return;
    setPassed(rest);
    discover.setSuggestions((prev) => [last, ...prev]);
  };

  const press = (dir: 'left' | 'right') => {
    if (swipeTop.current) swipeTop.current(dir);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest('input, textarea')) return;
      if (e.key === 'ArrowLeft') press('left');
      if (e.key === 'ArrowRight') press('right');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (discover.loading) {
    return (
      <div className="w-full flex justify-center items-center h-40 text-white/70">
        <Loader className="animate-spin" />
      </div>
    );
  }

  if (discover.error) {
    return (
      <div className="w-full flex justify-center items-center h-40 text-white/70">
        Couldn&apos;t load people right now. Pull down or refresh to try again.
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col pb-2 md:pb-4">
      {matchData && <MatchPopup matchData={matchData} setMatchData={setMatchData} />}

      <div className="relative flex-1 min-h-0 w-full max-w-md mx-auto mt-2 select-none">
        {current ? (
          <>
            {next && <ProfileCard key={next.id} profile={next} myTags={myTags} myCampus={user?.campus} myGoals={user?.goals} top={false} onSwipe={() => undefined} onInfo={() => undefined} />}
            <ProfileCard key={current.id} profile={current} myTags={myTags} myCampus={user?.campus} myGoals={user?.goals} top onSwipe={onSwipe} onInfo={() => setDetails(current)} swipeRef={swipeTop} />
          </>
        ) : (
          <div className="h-full flex flex-col items-center justify-center rounded-3xl border border-white/10 bg-neutral-900 text-center px-8 gap-3">
            <p className="text-white text-lg font-semibold">You&apos;ve seen everyone nearby</p>
            <p className="text-white/60 text-sm">Widen your filters, or bring back someone you passed.</p>
          </div>
        )}
      </div>

      <div className="flex items-center justify-center gap-5 pt-3 md:pt-5">
        <motion.button
          aria-label="Bring back the last person you passed"
          onClick={rewind}
          disabled={!passed.length}
          whileTap={{ scale: 0.9 }}
          className="w-12 h-12 rounded-full bg-neutral-900 border border-white/15 flex items-center justify-center text-amber-400 disabled:opacity-30"
        >
          <RotateCcw className="w-5 h-5" />
        </motion.button>
        <motion.button
          aria-label="Pass"
          onClick={() => press('left')}
          disabled={!current}
          whileTap={{ scale: 0.9 }}
          className="w-16 h-16 rounded-full bg-neutral-900 border border-white/15 flex items-center justify-center text-rose-500 disabled:opacity-30"
        >
          <X className="w-8 h-8" strokeWidth={3} />
        </motion.button>
        <motion.button
          aria-label="Connect"
          onClick={() => press('right')}
          disabled={!current}
          whileTap={{ scale: 0.9 }}
          className="w-16 h-16 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white shadow-lg shadow-purple-500/30 disabled:opacity-30"
        >
          <UserPlus className="w-8 h-8" />
        </motion.button>
        <motion.button
          aria-label="See full profile"
          onClick={() => current && setDetails(current)}
          disabled={!current}
          whileTap={{ scale: 0.9 }}
          className="w-12 h-12 rounded-full bg-neutral-900 border border-white/15 flex items-center justify-center text-sky-400 disabled:opacity-30"
        >
          <Info className="w-5 h-5" />
        </motion.button>
      </div>

      {typeof document !== 'undefined' && createPortal(<AnimatePresence>
        {details && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/70 z-[60]" onClick={() => setDetails(null)} />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 260 }}
              className="fixed inset-x-0 bottom-0 z-[61] max-h-[85dvh] md:max-w-md md:mx-auto bg-neutral-950 border-t border-white/10 rounded-t-3xl overflow-y-auto no-scrollbar"
            >
              <div className="sticky top-0 bg-neutral-950/95 backdrop-blur px-5 pt-3 pb-3 flex items-center justify-between border-b border-white/5">
                <div>
                  <h2 className="text-xl font-bold text-white">{details.first_name || details.username}, {details.age}</h2>
                  <p className="text-sm text-white/60">@{details.username} · {[details.city, details.country].filter(Boolean).join(', ')} · {details.distance} km</p>
                  {details.campus && <p className="mt-0.5 flex items-center gap-1.5 text-sm text-white/75"><GraduationCap className="w-4 h-4" /> {details.campus}{sameCampus(details.campus, user?.campus) ? ' · same as you' : ''}</p>}
                </div>
                <button onClick={() => setDetails(null)} aria-label="Close" className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-5 space-y-5 text-white">
                {details.biography && <p className="text-white/85 leading-relaxed">{details.biography}</p>}
                {(details.goals?.length ?? 0) > 0 && (
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-white/45">Looking for</p>
                    <div className="flex flex-wrap gap-2">
                      {details.goals!.map((g) => goalInfo(g) && (
                        <span key={g} className="px-3 py-1.5 rounded-full text-sm bg-white/10 text-white/85">{goalInfo(g)!.emoji} {goalInfo(g)!.label}</span>
                      ))}
                    </div>
                  </div>
                )}
                {details.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {details.tags.map((t) => (
                      <span key={t.id} className={`px-3 py-1.5 rounded-full text-sm ${myTags.has(t.name) ? 'bg-purple-500 text-white font-semibold' : 'bg-white/10 text-white/85'}`}>
                        {t.name}
                      </span>
                    ))}
                  </div>
                )}
                <p className="text-sm text-white/60">
                  {details.is_online ? 'Online now' : details.last_seen ? `Last seen ${new Date(details.last_seen).toLocaleDateString()}` : ''}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {details.photos.map((p, i) => (
                    <div key={p.id} className="relative aspect-[3/4] rounded-xl overflow-hidden bg-neutral-900">
                      <Image src={getImageUrl(p.photo_url)} alt={`Photo ${i + 1}`} fill sizes="50vw" className="object-cover" />
                    </div>
                  ))}
                </div>
                <div className="flex gap-3 pb-4">
                  <button onClick={() => { setDetails(null); press('left'); }} className="flex-1 h-12 rounded-full border border-white/15 text-white font-semibold">Skip</button>
                  <button onClick={() => { setDetails(null); press('right'); }} className="flex-1 h-12 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold">Connect</button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>, document.body)}
    </div>
  );
}
