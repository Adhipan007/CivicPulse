import { Link } from 'react-router-dom';
import {
  ArrowRight, Briefcase, Camera, ClipboardCheck, Construction, Droplets, Lightbulb,
  ShieldCheck, Trash2, Trees, User, Waves, Wrench,
} from 'lucide-react';
import { Logo } from '../components/Logo';
import { useAuth } from '../context/AuthContext';
import { Geometry, LaptopArt } from '../components/CivicArt';

const LABELS = [
  { icon: Construction, text: 'Pothole', color: 'text-[#B93A17]', pos: 'lg:top-16 lg:left-6 -rotate-6', delay: '0s' },
  { icon: Lightbulb, text: 'Broken streetlight', color: 'text-[#1E2A44]', pos: 'lg:top-5 lg:left-[40%] rotate-3', delay: '-1.2s' },
  { icon: Trash2, text: 'Garbage overflow', color: 'text-[#0A7C74]', pos: 'lg:bottom-16 lg:left-6 rotate-3', delay: '-2.4s' },
  { icon: Droplets, text: 'Water leak', color: 'text-[#156d76]', pos: 'lg:bottom-16 lg:right-6 -rotate-3', delay: '-3.6s' },
  { icon: Waves, text: 'Blocked drain', color: 'text-[#C92C4A]', pos: 'lg:bottom-5 lg:left-[38%] -rotate-2', delay: '-4.8s' },
  { icon: Trees, text: 'Fallen tree', color: 'text-[#177A4C]', pos: 'lg:top-16 lg:right-6 rotate-6', delay: '-0.6s' },
];

const CATEGORIES = [
  'Roads & Pavements', 'Water & Drainage', 'Street Lighting',
  'Waste Management', 'Parks & Greenery', 'Public Works',
];
const RIBBON_DOTS = ['bg-[#63D2DC]', 'bg-[#F04E23]', 'bg-[#C92C4A]'];

const STEPS = [
  { icon: Camera, title: 'Report', text: 'A resident describes the problem, marks the place and adds a photo.', card: 'bg-[#FDE9E3]', chip: 'bg-[#F04E23]', tilt: 'motion-safe:hover:-rotate-3' },
  { icon: ClipboardCheck, title: 'Assign', text: 'A department manager triages the report and picks a field officer.', card: 'bg-[#E6E9F1]', chip: 'bg-[#1E2A44]', tilt: 'motion-safe:hover:rotate-3' },
  { icon: Wrench, title: 'Fix', text: 'The officer starts the task, does the work on site and marks it resolved.', card: 'bg-[#F8E5E9]', chip: 'bg-[#C92C4A]', tilt: 'motion-safe:hover:-rotate-3' },
  { icon: ShieldCheck, title: 'Verify', text: 'The manager checks the work, then verifies it or reopens it with a reason.', card: 'bg-[#DFF3F4]', chip: 'bg-[#0A7C74]', tilt: 'motion-safe:hover:rotate-3' },
];

const ROLES = [
  { icon: User, title: 'Resident', text: 'Report a problem in your area and follow its progress.', bar: 'border-t-[#0F9F76]', ink: 'text-[#064E3B]' },
  { icon: Briefcase, title: 'Department Manager', text: 'Triage, assign, verify and reopen issues.', bar: 'border-t-[#1D6FD8]', ink: 'text-[#132A4A]' },
  { icon: Wrench, title: 'Field Officer', text: 'Start and resolve the tasks assigned to you.', bar: 'border-t-[#E4702E]', ink: 'text-[#4A2510]' },
  { icon: ShieldCheck, title: 'Administrator', text: 'Look after organisations, departments and user accounts.', bar: 'border-t-[#7C5CE0]', ink: 'text-[#1E2A44]' },
];

const primary = 'inline-flex items-center justify-center gap-2 rounded-[10px] bg-[#111] px-8 py-4 text-lg font-bold text-white transition hover:bg-[#1E2A44] hover:text-white';
const secondary = 'inline-flex items-center justify-center gap-2 rounded-[10px] border-2 border-[#1E2A44] bg-[#FDFCFA] px-8 py-3.5 text-lg font-bold text-[#1E2A44] transition hover:bg-[#2BB3C0] hover:text-[#1E2A44]';
const footLink = 'text-base text-white/75 hover:text-[#63D2DC]';
const STATUSES = ['Submitted', 'Triaged', 'Assigned', 'In Progress', 'Resolved', 'Verified'];

function Actions({ signedIn }: { signedIn: boolean }) {
  if (signedIn) {
    return <Link to="/dashboard" className={primary}>Open dashboard <ArrowRight size={16} aria-hidden="true" /></Link>;
  }
  return (
    <>
      <Link to="/register" className={primary}>Register <ArrowRight size={16} aria-hidden="true" /></Link>
      <Link to="/login" className={secondary}>Sign in</Link>
    </>
  );
}

export function LandingPage() {
  const { user } = useAuth() as unknown as { user: unknown };
  const signedIn = Boolean(user);

  return (
    <div className="min-h-screen overflow-x-clip bg-[#EFECE6]">
      <main>
        <div className="w-full">
          <div className="grid w-full overflow-hidden bg-[#FDFCFA] lg:min-h-screen lg:grid-cols-2">
            <div className="flex flex-col gap-10 p-6 sm:p-10 lg:px-14 xl:px-20">
              <header className="flex flex-wrap items-center justify-between gap-3">
                <Logo size={44} />
                <nav aria-label="Account" className="flex gap-6 text-base font-bold lg:text-lg">
                  <a href="#how">How it works</a>
                  <a href="#roles">Roles</a>
                </nav>
              </header>
              <div className="motion-safe:animate-rise my-auto flex flex-col items-start gap-6">
                <span className="rounded-full bg-[#2BB3C0]/15 px-5 py-2 text-sm font-bold lg:text-base text-[#156d76]">Civic issue reporting and resolution</span>
                <h1 className="text-5xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl xl:text-7xl 2xl:text-8xl">
                  <span className="block">See it. Report it.</span><span className="text-[#F04E23]">Watch it</span> <span className="text-[#1E929E]">get fixed.</span>
                </h1>
                <p className="max-w-2xl text-lg text-slate-600 sm:text-xl 2xl:text-2xl">
                  CivicPulse connects residents with civic teams, so a problem on your street can be followed from first report to checked repair.
                </p>
                <div className="flex flex-wrap gap-3">
                  <Actions signedIn={signedIn} />
                </div>
              </div>
              <p className="text-sm text-slate-500">Role-based access · Organisation-wise data · Audit trail</p>
            </div>

            <div className="relative flex flex-col items-center justify-center gap-6 overflow-hidden bg-[#2BB3C0] px-6 py-16 lg:py-28">
              <Geometry />
              <div className="flex w-full justify-center [&_.laptop-wrap]:max-w-[560px] 2xl:[&_.laptop-wrap]:max-w-[760px]">
                <LaptopArt />
              </div>
              <ul aria-label="Examples of issues you can report" className="relative z-10 m-0 flex list-none flex-wrap justify-center gap-3 p-0 lg:pointer-events-none lg:absolute lg:inset-0">
                {LABELS.map(({ icon: Icon, text, color, pos, delay }) => (
                  <li key={text} style={{ animationDelay: delay }} className={`motion-safe:animate-float inline-flex items-center gap-2 rounded-full bg-[#FDFCFA] px-5 py-2.5 text-base font-bold shadow-lg lg:absolute ${color} ${pos}`}>
                    <Icon size={16} aria-hidden="true" />{text}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <section aria-label="Issue categories" className="overflow-hidden bg-[#1E2A44] py-4">
          <div className="flex w-max motion-safe:animate-marquee motion-safe:hover:[animation-play-state:paused] motion-reduce:w-auto">
            {[0, 1].map((copy) => (
              <ul key={copy} aria-hidden={copy === 1} className={`m-0 flex list-none p-0 ${copy === 1 ? 'motion-reduce:hidden' : 'motion-reduce:w-full motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-y-2'}`}>
                {[...CATEGORIES, ...CATEGORIES].map((name, i) => (
                  <li key={`${name}-${i}`} aria-hidden={i >= CATEGORIES.length} className={`flex items-center gap-3 px-7 text-lg font-bold whitespace-nowrap text-white ${i >= CATEGORIES.length ? 'motion-reduce:hidden' : ''}`}>
                    <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${RIBBON_DOTS[i % RIBBON_DOTS.length]}`} />{name}
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </section>

        <section id="how" aria-labelledby="how-title" className="w-full px-5 sm:px-10 xl:px-20 py-16 sm:py-20">
          <h2 id="how-title" className="mb-10 text-center text-4xl font-extrabold text-[#1E2A44] sm:text-5xl 2xl:text-6xl">From street problem to verified fix</h2>
          <ol className="m-0 grid list-none grid-cols-1 gap-5 p-0 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(({ icon: Icon, title, text, card, chip, tilt }) => (
              <li key={title} className={`rounded-3xl p-8 shadow-sm transition duration-300 motion-safe:hover:-translate-y-2 hover:shadow-xl ${card} ${tilt}`}>
                <span className={`mb-4 flex h-14 w-14 items-center justify-center rounded-2xl text-white ${chip}`}><Icon size={26} aria-hidden="true" /></span>
                <h3 className="mb-3 text-2xl font-extrabold lg:text-3xl">{title}</h3>
                <p className="text-base text-slate-700 lg:text-lg">{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="track-title" className="w-full px-5 sm:px-10 xl:px-20 pb-16">
          <div className="relative overflow-hidden rounded-3xl bg-[#1E2A44] p-7 sm:p-10">
            <span aria-hidden="true" className="absolute -top-10 -right-10 h-36 w-36 rounded-full border-[26px] border-[#F04E23]" />
            <h2 id="track-title" className="relative text-3xl font-extrabold text-white lg:text-4xl">Every report shows where it stands</h2>
            <p className="relative mt-3 text-base text-white/75 lg:text-lg">If the repair is not good enough, the manager reopens it with a reason.</p>
            <ol className="relative m-0 mt-6 flex list-none flex-wrap items-center gap-2 p-0">
              {STATUSES.map((status, i) => (
                <li key={status} className="flex items-center gap-2 text-base font-bold text-white">
                  <span className="rounded-full bg-white/10 px-5 py-3 transition hover:bg-[#2BB3C0]">{status}</span>
                  {i < STATUSES.length - 1 && <ArrowRight size={14} aria-hidden="true" className="text-[#63D2DC]" />}
                </li>
              ))}
              <li className="rounded-full bg-[#C92C4A] px-5 py-3 text-base font-bold text-white">or Reopened</li>
            </ol>
          </div>
        </section>

        <section id="roles" aria-labelledby="roles-title" className="relative overflow-hidden bg-[#2BB3C0] px-5 py-16 sm:px-10 sm:py-24 xl:px-20">
          <span aria-hidden="true" className="geo-arc-navy" />
          <span aria-hidden="true" className="geo-triangle-orange" />
          <div className="relative w-full">
            <h2 id="roles-title" className="mb-10 text-center text-4xl font-extrabold text-[#1E2A44] sm:text-5xl 2xl:text-6xl">One platform, four roles</h2>
            <ul className="m-0 grid list-none grid-cols-1 gap-5 p-0 sm:grid-cols-2 lg:grid-cols-4">
              {ROLES.map(({ icon: Icon, title, text, bar, ink }) => (
                <li key={title} className={`rounded-2xl border-t-8 bg-white p-6 shadow-md ${bar}`}>
                  <Icon size={28} aria-hidden="true" className={ink} />
                  <h3 className={`mt-4 mb-2 text-2xl font-extrabold ${ink}`}>{title}</h3>
                  <p className="text-base text-slate-600 lg:text-lg">{text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
        <section className="flex w-full flex-col items-center gap-5 px-5 py-16 text-center">
          <h2 className="text-4xl font-extrabold sm:text-5xl">Something broken on your street?</h2>
          <div className="flex flex-wrap justify-center gap-3"><Actions signedIn={signedIn} /></div>
        </section>
      </main>

      <footer className="bg-[#1E2A44] px-5 py-12 sm:px-10 xl:px-20">
        <div className="flex w-full flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-2">
            <span className="self-start rounded-xl bg-[#FDFCFA] px-3 py-2"><Logo size={28} /></span>
            <p className="text-sm text-white/70">Urban issue reporting and resolution.</p>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap gap-5">
            <a href="#how" className={footLink}>How it works</a>
            <a href="#roles" className={footLink}>Roles</a>
            {signedIn ? (
              <Link to="/dashboard" className={footLink}>Dashboard</Link>
            ) : (
              <>
                <Link to="/login" className={footLink}>Sign in</Link>
                <Link to="/register" className={footLink}>Register</Link>
              </>
            )}
          </nav>
        </div>
      </footer>
    </div>
  );
}
