import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { Sky } from './sky';
import { Music } from './music';
import { Gift, Heart, Sparks, Tree } from './icons';

type Stage = 'closed' | 'opening' | 'card';

// Ім'я в одному місці: «Для …» і звертання
const NAME_FOR = 'Андріяни';
const NAME = 'Андріяна';
const NAME_CALL = 'Андріяно';

const PARAGRAPHS = [
  'Нехай це Різдво принесе тобі багато тепла, щирих усмішок та справжнього затишку.',
  'Бажаю, щоб у новому році здійснювалися найзаповітніші мрії, поруч були люди, які дарують щастя, а кожен день приносив щось хороше та особливе.',
  'Нехай у твоєму житті буде більше приємних несподіванок, яскравих моментів, любові та приводів посміхатися.',
  'Бережи свою посмішку, адже вона робить світ трішки красивішим',
];

const ease = [0.22, 1, 0.36, 1] as const;

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function App() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const sky = useRef<Sky | null>(null);
  const music = useRef<Music | null>(null);
  const [stage, setStage] = useState<Stage>('closed');
  const [sound, setSound] = useState(false);
  const [opened, setOpened] = useState(false);
  // front — частинки поверх конверта й листівки (іскри з печатки, конфеті)
  const [front, setFront] = useState(false);
  // шоу: небо темнішає, листівка з'їжджає вниз
  const [show, setShow] = useState(false);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    sky.current = new Sky(canvas.current!);
    music.current = new Music();
    // згорнули вкладку чи заблокували телефон — музика стихає, повернулися — грає далі
    let resume = false;
    const onVis = () => {
      const m = music.current;
      if (!m) return;
      if (document.hidden) { resume = m.playing; if (resume) m.pause(); }
      else if (resume) { resume = false; m.play(); }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => { document.removeEventListener('visibilitychange', onVis); sky.current?.destroy(); music.current?.destroy(); timers.current.forEach(clearTimeout); };
  }, []);

  const later = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));

  const open = useCallback(() => {
    if (stage !== 'closed') return;
    setStage('opening');
    setOpened(true);
    setFront(true);
    // відкриття завжди з музикою, навіть якщо перед тим її вимкнули
    music.current?.play(true);
    setSound(true);
    try { navigator.vibrate?.(18); } catch { /* немає вібрації */ }
    const at = (sel: string) => {
      const r = document.querySelector(sel)?.getBoundingClientRect();
      return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: innerWidth / 2, y: innerHeight / 2 };
    };
    const seal = at('.seal');
    later(120, () => sky.current?.glitter(seal.x, seal.y, 34));
    later(900, () => { const l = document.querySelector('.envelope')!.getBoundingClientRect(); sky.current?.swirl(l.left + l.width / 2, l.top + l.height * 0.75, l.width, l.height * 1.7); });
    later(1150, () => { const l = at('.letter'); sky.current?.confetti(l.x, l.y, 90); });
    later(2050, () => setStage('card'));
    later(2500, () => { sky.current?.launch('peony', innerWidth * 0.25); sky.current?.setAuto(true); });
    later(2900, () => sky.current?.launch('ring', innerWidth * 0.75));
    later(3100, () => setFront(false)); // далі салюти — вже за листівкою, щоб не заважали читати
  }, [stage]);

  const toggleSound = () => {
    if (!music.current) return;
    if (music.current.playing) { music.current.pause(); setSound(false); }
    else { music.current.play(); setSound(true); }
  };

  const startShow = () => {
    setShow(true);
    const year = String(new Date(Date.now() + 45 * 864e5).getFullYear()); // рік, що надходить
    sky.current?.startShow(NAME, year, () => setShow(false));
  };
  const endShow = () => { sky.current?.stopShow(); setShow(false); };

  const replay = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    sky.current?.setAuto(false);
    setFront(false);
    setStage('closed');
  };

  // дотик до неба лишає золоті іскри
  const touchSky = (e: React.PointerEvent) => {
    if (!(e.target as Element).closest('.card, button, .envelope')) sky.current?.glitter(e.clientX, e.clientY, 14);
  };

  return (
    <main className={`scene stage-${stage} ${show ? 'show' : ''}`} onPointerDown={touchSky}>
      <div className="aurora" aria-hidden />
      <div className="night" aria-hidden />
      <canvas ref={canvas} className={`sky ${front ? 'front' : ''}`} aria-hidden />
      <div className="vignette" aria-hidden />
      {stage !== 'closed' && <div className="flash" aria-hidden />}

      {opened && (
        <button className="sound" onClick={toggleSound} aria-label={sound ? 'Вимкнути музику' : 'Увімкнути музику'} title={sound ? 'Вимкнути музику' : 'Увімкнути музику'}>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden>
            <path d="M9 18V6l10-2v12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="6.5" cy="18" r="2.5" fill="currentColor" />
            <circle cx="16.5" cy="16" r="2.5" fill="currentColor" />
            {!sound && <path d="M3 3l18 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />}
          </svg>
        </button>
      )}

      <AnimatePresence>
        {stage !== 'card' && (
          <motion.section
            key="intro"
            className="intro"
            exit={{ opacity: 0, y: 160, transition: { duration: 0.6, ease: [0.5, 0, 0.8, 0.4] } }}
          >
            <motion.div initial={{ opacity: 0, y: -90, rotate: -5, scale: 0.85 }} animate={{ opacity: 1, y: 0, rotate: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 70, damping: 12, delay: 0.15 }}>
              <Envelope opening={stage === 'opening'} onOpen={open} />
            </motion.div>
            <motion.div
              className="hint"
              initial={{ opacity: 0, y: 22 }}
              animate={stage === 'closed' ? { opacity: 1, y: 0 } : { opacity: 0, y: 40 }}
              transition={stage === 'closed' ? { delay: 0.8, duration: 0.9, ease } : { duration: 0.35 }}
            >
              <p className="tease">У тебе є маленьке святкове диво...</p>
              <button className="open-btn" onClick={open} disabled={stage !== 'closed'}>
                <i className="sheen" />
                <Gift />
                <span>Відкрити подарунок</span>
              </button>
            </motion.div>
          </motion.section>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {stage === 'card' && (
          <motion.section key="card" className="card-wrap" exit={{ opacity: 0, y: 60, scale: 0.8, transition: { duration: 0.45 } }}>
            <Floaters />
            <Card away={show} onMagic={startShow} onReturn={endShow} onReplay={replay} />
          </motion.section>
        )}
      </AnimatePresence>
    </main>
  );
}

/** Листівка. Народжується рівно на місці листа з конверта й виростає з нього одним рухом. */
function Card({ away, onMagic, onReturn, onReplay }: { away: boolean; onMagic: () => void; onReturn: () => void; onReplay: () => void }) {
  const frame = useRef<HTMLDivElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const born = useRef(performance.now());
  const [more, setMore] = useState(false);

  useLayoutEffect(() => {
    const el = frame.current!;
    const letter = document.querySelector<HTMLElement>('.letter');
    if (!letter || calm()) return;
    const from = letter.getBoundingClientRect();
    const to = el.getBoundingClientRect();
    letter.style.visibility = 'hidden';
    const k = from.width / to.width;
    const cut = Math.max(0, to.height - from.height / k);
    const anim = el.animate(
      [
        { transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${k})`, clipPath: `inset(0px 0px ${cut}px 0px round 14px)` },
        { transform: 'translate(0px, 0px) scale(1)', clipPath: 'inset(-90px -90px -90px -90px round 18px)' },
      ],
      { duration: 1050, easing: 'cubic-bezier(0.3, 0.9, 0.25, 1)' },
    );
    return () => { anim.cancel(); };
  }, []);

  // стрілочка «нижче є ще», поки не дочитано до кінця
  useEffect(() => {
    const el = scroll.current!;
    const check = () => setMore(performance.now() - born.current > 3600 && el.scrollHeight - el.clientHeight - el.scrollTop > 60);
    el.addEventListener('scroll', check, { passive: true });
    const t = window.setTimeout(check, 3700);
    return () => { el.removeEventListener('scroll', check); clearTimeout(t); };
  }, []);

  const magic = () => {
    const el = frame.current!;
    el.style.setProperty('--down', `${innerHeight - el.getBoundingClientRect().top - 74}px`);
    onMagic();
    try { navigator.vibrate?.([12, 60, 12]); } catch { /* немає вібрації */ }
  };

  const rv = { root: scroll, born: born.current };
  return (
    <div ref={frame} className={`card-frame ${away ? 'away' : ''}`} onClick={() => away && onReturn()}>
      <Sparkles />
      <article className="card">
        <div className="cover" aria-hidden><LetterFace /></div>
        <Garland />
        <div className="card-scroll" ref={scroll}>
          <div className="card-inner">
            <Reveal {...rv} order={0} className="ornament">
              <svg viewBox="0 0 220 24" width="180" height="20" aria-hidden><path d="M2 12h86M132 12h86" stroke="currentColor" strokeWidth="1" /><path d="M110 2l4 10-4 10-4-10z" fill="currentColor" /><circle cx="96" cy="12" r="2" fill="currentColor" /><circle cx="124" cy="12" r="2" fill="currentColor" /></svg>
            </Reveal>
            <h1>
              <Reveal {...rv} order={0.4}>З Різдвом Христовим та прийдешнім Новим роком,</Reveal>
              <span className="name">
                <Reveal {...rv} order={1.5} className="gild" kind="write">{NAME_CALL}!</Reveal>{' '}
                <Reveal {...rv} order={3.6} className="emo" kind="pop"><Tree /><Sparks /></Reveal>
              </span>
            </h1>
            {PARAGRAPHS.map((p, i) => (
              <Reveal key={p} {...rv} order={3.4 + i * 1.1} className="wish">{p}{i === PARAGRAPHS.length - 1 && <>{'\u00a0'}<Heart /></>}</Reveal>
            ))}
            <Reveal {...rv} order={7.6} className="sign" kind="write">З найкращими побажаннями{'\u00a0'}<Heart /></Reveal>
            <Reveal {...rv} order={8.8} className="actions">
              <button className="magic" onClick={(e) => { e.stopPropagation(); magic(); }}><span>Ще трохи магії</span><Sparks /></button>
              <button className="again" onClick={onReplay}>Відкрити конверт ще раз</button>
            </Reveal>
          </div>
        </div>
        <button className={`more ${more ? 'on' : ''}`} tabIndex={more ? 0 : -1} aria-label="Читати далі" onClick={() => scroll.current?.scrollBy({ top: scroll.current.clientHeight * 0.6, behavior: 'smooth' })}>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden><path d="M5 9l7 7 7-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
      </article>
    </div>
  );
}

/**
 * Рядок з'являється, коли його видно: спершу по черзі (order), а те, що нижче екрана, —
 * у мить, коли до нього догортали. Рухається внутрішній span: сам спостережуваний
 * елемент не обрізаємо, інакше IntersectionObserver вважав би його невидимим.
 * write — ім'я ніби виводять пером, pop — вистрибує.
 */
function Reveal({ root, born, order, className = '', kind = 'rise', children }: {
  root: RefObject<HTMLElement>; born: number; order: number; className?: string; kind?: 'rise' | 'write' | 'pop'; children: ReactNode;
}) {
  const el = useRef<HTMLSpanElement>(null);
  const [wait, setWait] = useState<number | null>(null);
  useEffect(() => {
    const io = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      io.disconnect();
      setWait(Math.max(0, 550 + order * 330 - (performance.now() - born)));
    }, { root: root.current, rootMargin: '0px 0px -46px 0px', threshold: 0.15 });
    io.observe(el.current!);
    return () => io.disconnect();
  }, [root, born, order]);
  return (
    <span ref={el} className={`rv ${kind} ${wait !== null ? 'in' : ''} ${className}`} style={{ '--wait': `${wait ?? 0}ms` } as CSSProperties}>
      <span className="rv-in">{children}</span>
    </span>
  );
}

function LetterFace() {
  return (
    <>
      <span className="letter-line">З Різдвом</span>
      <span className="letter-line small">та Новим роком</span>
      <span className="letter-heart"><Heart /></span>
    </>
  );
}

/** Конверт: легкий 3D-нахил за пальцем чи мишею, печатка, стрічка, клапан, що відкривається */
function Envelope({ opening, onOpen }: { opening: boolean; onOpen: () => void }) {
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rx = useSpring(useTransform(my, [-1, 1], [10, -10]), { stiffness: 120, damping: 14 });
  const ry = useSpring(useTransform(mx, [-1, 1], [-14, 14]), { stiffness: 120, damping: 14 });

  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    if (opening || e.pointerType === 'touch') return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set(((e.clientX - r.left) / r.width) * 2 - 1);
    my.set(((e.clientY - r.top) / r.height) * 2 - 1);
  };
  const leave = () => { mx.set(0); my.set(0); };

  useEffect(() => { if (opening) leave(); }, [opening]);

  return (
    <div className="env-stage" onPointerMove={move} onPointerLeave={leave}>
      <motion.div
        className={`envelope ${opening ? 'is-open' : ''}`}
        style={{ rotateX: rx, rotateY: ry }}
        animate={opening ? { y: ['0%', '-3%', '44%'], rotate: 0, scale: [1, 1.05, 1] } : { y: ['0%', '-4%', '0%'], rotate: [0, -1.2, 0] }}
        transition={opening ? { duration: 1.7, times: [0, 0.22, 1], ease: 'easeInOut' } : { duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
        whileTap={{ scale: 0.96 }}
        onClick={onOpen}
        role="button"
        tabIndex={0}
        aria-label="Відкрити конверт"
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onOpen()}
      >
        <div className="env-glow" />
        <div className="env-back" />
        <motion.div
          className="letter"
          animate={opening ? { y: '-106%' } : { y: '0%' }}
          transition={{ delay: opening ? 0.95 : 0, duration: 1.05, ease: [0.34, 1.25, 0.5, 1] }}
        >
          <LetterFace />
        </motion.div>
        <div className="env-front">
          <span className="to">Для {NAME_FOR} <Heart className="beat" /></span>
        </div>
        <motion.div
          className="ribbon"
          animate={opening ? { scaleX: 0, opacity: 0 } : { scaleX: 1, opacity: 1 }}
          transition={{ duration: 0.45, ease }}
        />
        <motion.div
          className="flap"
          style={{ transformPerspective: 900 }}
          animate={opening ? { rotateX: 180 } : { rotateX: 0 }}
          transition={{ delay: opening ? 0.35 : 0, duration: 0.75, ease: [0.65, 0, 0.35, 1] }}
        >
          <div className="flap-face" />
        </motion.div>
        <div className="seal">
          {/* печатка тріскає навпіл */}
          {(['l', 'r'] as const).map((side) => (
            <motion.div
              key={side}
              className={`half ${side}`}
              animate={opening ? { x: side === 'l' ? '-70%' : '70%', y: '120%', rotate: side === 'l' ? -55 : 55, opacity: 0 } : { x: '0%', y: '0%', rotate: 0, opacity: 1 }}
              transition={{ duration: 0.75, ease: [0.4, 0, 0.7, 0.6], opacity: { duration: 0.35, delay: opening ? 0.4 : 0 } }}
            >
              <Seal />
            </motion.div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}

function Seal() {
  return (
    <svg viewBox="0 0 80 80" aria-hidden>
      <defs>
        <radialGradient id="wax" cx="38%" cy="32%" r="70%">
          <stop offset="0" stopColor="#b52a45" />
          <stop offset="0.6" stopColor="#7a1730" />
          <stop offset="1" stopColor="#4e0d1e" />
        </radialGradient>
      </defs>
      <path d="M40 4c6 0 8 4 13 5s9 0 12 5 1 9 4 13 6 7 5 13-6 7-7 12 2 10-3 14-9 2-14 4-8 6-13 6-8-4-13-6-10 1-14-4-1-9-3-14-7-6-7-12 4-9 5-13-1-9 4-13 8-4 12-5S34 4 40 4z" fill="url(#wax)" />
      <circle cx="40" cy="40" r="22" fill="none" stroke="#e7b9c3" strokeOpacity=".35" strokeWidth="1.5" />
      <text x="40" y="50" textAnchor="middle" fontFamily="'Marck Script', cursive" fontSize="30" fill="#f3d3db" fillOpacity=".85">А</text>
    </svg>
  );
}

/**
 * Гірлянда провисає між золотими намистинами на рамці. Малюється в справжніх пікселях
 * за шириною листівки, а лампочки стоять на тій самій кривій, що й дріт.
 */
function Garland() {
  const ref = useRef<SVGSVGElement>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current!;
    const measure = () => setW(el.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const colors = ['#f0b93a', '#c8213f', '#3fae78', '#ef7f95'];
  const EDGE = 10; // лінія рамки
  const swags = w < 480 ? 2 : 3;
  const per = w < 480 ? 5 : 6;
  const span = (w - EDGE * 2) / swags;
  const sag = Math.min(21, span * 0.13);
  const pegs = Array.from({ length: swags + 1 }, (_, i) => EDGE + i * span);
  const wire = pegs.slice(0, -1).map((x) => `M${x} ${EDGE}Q${x + span / 2} ${EDGE + sag * 2} ${x + span} ${EDGE}`).join('');
  const bulbs = pegs.slice(0, -1).flatMap((x, i) =>
    Array.from({ length: per }, (_, j) => {
      const t = (j + 0.5) / per;
      return { x: x + span * t, y: EDGE + 4 * sag * t * (1 - t), n: i * per + j };
    }),
  );
  return (
    <svg ref={ref} className="garland" aria-hidden>
      <defs>
        {colors.map((c, i) => (
          <radialGradient key={c} id={`h${i}`}><stop offset="0" stopColor={c} stopOpacity=".85" /><stop offset="1" stopColor={c} stopOpacity="0" /></radialGradient>
        ))}
        <radialGradient id="bead" cx="35%" cy="30%" r="75%"><stop offset="0" stopColor="#fff3cf" /><stop offset=".55" stopColor="#dcae50" /><stop offset="1" stopColor="#a87722" /></radialGradient>
      </defs>
      {w > 0 && (
        <>
          <path d={wire} fill="none" stroke="#1d4a35" strokeWidth="1.8" strokeLinecap="round" />
          {bulbs.map(({ x, y, n }) => {
            const i = n % colors.length;
            return (
              <g key={n} transform={`translate(${x} ${y})`}>
                <g className="sway" style={{ animationDelay: `${-(n * 0.7) % 4}s` }}>
                  <circle cy="12" r="15" fill={`url(#h${i})`} className="halo" style={{ animationDelay: `${(n % 5) * 0.35}s` }} />
                  <path d="M0 5C3.600 7 5 10 5 13C5 16.500 2.600 19.500 0 21C-2.600 19.500 -5 16.500 -5 13C-5 10 -3.600 7 0 5Z" fill={colors[i]} />
                  <path d="M-2.300 9.500C-3.200 11.500 -3.200 13.500 -2.500 15.200" fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="1.300" strokeLinecap="round" />
                  <rect x="-2.700" y="-1" width="5.400" height="7" rx="1.600" fill="#1d4a35" />
                </g>
              </g>
            );
          })}
          {pegs.map((x) => <circle key={x} cx={x} cy={EDGE} r="4.200" fill="url(#bead)" stroke="#8f6419" strokeOpacity=".5" strokeWidth=".6" />)}
        </>
      )}
    </svg>
  );
}

/** Золоті блискітки навколо листівки */
function Sparkles() {
  const dots = Array.from({ length: 22 }, (_, i) => {
    const side = i % 4;
    const p = ((i * 37) % 100) / 100;
    const pos =
      side === 0 ? { left: `${p * 100}%`, top: '-10px' } :
      side === 1 ? { right: '-10px', top: `${p * 100}%` } :
      side === 2 ? { left: `${p * 100}%`, bottom: '-10px' } :
      { left: '-10px', top: `${p * 100}%` };
    return <span key={i} className="sparkle" style={{ ...pos, animationDelay: `${(i * 0.37) % 3}s`, scale: `${0.6 + ((i * 13) % 10) / 12}` }} />;
  });
  return <div className="sparkles" aria-hidden>{dots}</div>;
}

/** Маленькі сердечка та зірочки, що спливають угору */
function Floaters() {
  const items = Array.from({ length: 12 }, (_, i) => ({
    left: `${(i * 83) % 100}%`,
    delay: `${(i * 1.3) % 9}s`,
    dur: `${9 + (i % 4) * 2}s`,
    kind: i % 3 === 0 ? 'star' : 'heart',
    size: 10 + (i % 4) * 4,
  }));
  return (
    <div className="floaters" aria-hidden>
      {items.map((f, i) => (
        <span key={i} className={`floater ${f.kind}`} style={{ left: f.left, animationDelay: f.delay, animationDuration: f.dur, width: f.size, height: f.size }}>
          {f.kind === 'heart' ? (
            <svg viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" fill="currentColor" /></svg>
          ) : (
            <svg viewBox="0 0 24 24"><path d="M12 2l2.6 6.9L22 9.3l-5.8 4.6L18.2 21 12 17l-6.2 4 2-7.1L2 9.3l7.4-.4z" fill="currentColor" /></svg>
          )}
        </span>
      ))}
    </div>
  );
}
