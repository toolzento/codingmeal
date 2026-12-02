import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  ChevronDown,
  Code2,
  Compass,
  FolderGit2,
  Trophy,
} from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { CourseCard } from '../../components/courses/CourseCard';
import { SafeImage } from '../../components/common/SafeImage';
import { SkeletonLoader } from '../../components/common/SkeletonLoader';
import {
  fetchEvents,
  fetchLeaderboard,
  fetchLearningPaths,
  fetchPublicPlatformStats,
  fetchPublishedCourses,
} from '../../services/api';
import { useAuth } from '../../hooks/useAuth';

const FAQS = [
  {
    q: 'Is CODINGMEAL free to start?',
    a: 'Yes. Core courses, career roadmaps, the interactive coding playground, and community discussions are accessible with a free learner account.',
  },
  {
    q: 'How are XP, levels, and streaks calculated?',
    a: 'Every completed lesson, quiz, project approval, and daily learning session is verified on the server and recorded in your XP ledger. Consecutive days of learning grow your streak.',
  },
  {
    q: 'Can I opt out of the public leaderboard?',
    a: 'Yes. Participation in CODINGMEAL rankings is completely voluntary and can be toggled anytime from the Leaderboard page or your Account Settings.',
  },
  {
    q: 'How do teachers review project submissions?',
    a: 'Submit your GitHub repository and live demo link in the Project Hub. Verified instructors review your implementation, score it out of 100, and leave actionable feedback.',
  },
];

export default function HomePage() {
  const { user } = useAuth();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const { data: stats } = useQuery({
    queryKey: ['public-stats'],
    queryFn: fetchPublicPlatformStats,
    retry: false,
  });

  const { data: courses = [], isLoading: loadingCourses } = useQuery({
    queryKey: ['public-courses'],
    queryFn: fetchPublishedCourses,
    retry: false,
  });

  const { data: paths = [] } = useQuery({
    queryKey: ['public-paths'],
    queryFn: fetchLearningPaths,
    retry: false,
  });

  const { data: events = [] } = useQuery({
    queryKey: ['public-events'],
    queryFn: fetchEvents,
    retry: false,
  });

  const { data: topLearners = [] } = useQuery({
    queryKey: ['public-leaderboard-top'],
    queryFn: () => fetchLeaderboard('all_time', 5),
    retry: false,
  });

  const featuredCourses = courses.filter((c) => c.featured).slice(0, 3);
  const displayCourses = featuredCourses.length > 0 ? featuredCourses : courses.slice(0, 3);

  return (
    <PublicLayout>
      {/* Hero Section */}
      <section className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0B0F17]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-20">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-xs font-semibold tracking-wide text-orange-600 dark:text-orange-400">
                CODINGMEAL · Learn. Practice. Earn. Grow.
              </p>
              <h1 className="mt-3 text-balance text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl dark:text-white">
                Master software engineering through structured practice.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
                Follow guided career roadmaps, write live code in the browser playground, build real portfolio projects, and track verified mastery every single day.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  to={user ? '/dashboard' : '/register'}
                  className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-orange-600 whitespace-nowrap shrink-0"
                >
                  {user ? 'Go to Dashboard' : 'Start Learning'}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/courses"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  Explore Courses
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900">
                <SafeImage
                  src="/src/assets/images/hero_codingmeal_studio_1796197362058.jpg"
                  alt="Software engineer practicing code in a modern studio workspace"
                  fallbackTitle="CODINGMEAL Learning Studio"
                  className="h-full min-h-[280px] w-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Live Platform Telemetry Strip */}
          <div className="mt-12 grid grid-cols-1 gap-4 border-t border-slate-200 pt-8 sm:grid-cols-3 dark:border-slate-800">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Active Learners</p>
              <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
                {stats ? Number(stats.student_count ?? 0).toLocaleString() : '—'}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Published Courses</p>
              <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
                {stats ? Number(stats.course_count ?? 0).toLocaleString() : '—'}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Completed Lessons</p>
              <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
                {stats ? Number(stats.completed_lessons_count ?? 0).toLocaleString() : '—'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Courses */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              Featured Courses
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              Hands-on modules paired with interactive quizzes and immediate XP feedback.
            </p>
          </div>
          <Link
            to="/courses"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-orange-600 hover:text-orange-700 dark:text-orange-400"
          >
            Browse all courses
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8">
          {loadingCourses ? (
            <SkeletonLoader rows={3} />
          ) : displayCourses.length > 0 ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {displayCourses.map((course) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-400">
              Published courses will appear here once database migrations and seeds are applied in Supabase.
            </div>
          )}
        </div>
      </section>

      {/* Popular Learning Paths & How It Works */}
      <section className="border-y border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-[#111827]/60">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                Structured Learning Paths
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                Step-by-step career roadmaps from fundamentals to verified project portfolios.
              </p>
            </div>
            <Link
              to="/paths"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-orange-600 hover:text-orange-700 dark:text-orange-400"
            >
              Explore roadmaps
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {paths.slice(0, 3).map((path) => (
              <Link
                key={path.id}
                to={`/paths/${path.slug}`}
                className="flex flex-col rounded-xl border border-slate-200 bg-white p-6 transition-colors hover:border-orange-400 dark:border-slate-800 dark:bg-[#0B0F17] dark:hover:border-orange-500/60"
              >
                <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                  <span>{path.estimated_duration}</span>
                  <span>{path.courses.length} Courses</span>
                </div>
                <h3 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">
                  {path.title}
                </h3>
                <p className="mt-2 flex-1 text-sm text-slate-600 dark:text-slate-400">
                  {path.description}
                </p>
                <p className="mt-4 text-xs font-semibold text-orange-600 dark:text-orange-400">
                  View roadmap →
                </p>
              </Link>
            ))}
          </div>

          {/* Why CODINGMEAL / How It Works */}
          <div className="mt-16 grid grid-cols-1 gap-6 md:grid-cols-4">
            {[
              {
                icon: BookOpen,
                title: '01. Learn Concepts',
                desc: 'Concise lessons with practical code blocks and structured checkpoints.',
              },
              {
                icon: Code2,
                title: '02. Practice Live',
                desc: 'Test HTML, CSS, JavaScript, and Python directly in the playground.',
              },
              {
                icon: FolderGit2,
                title: '03. Ship Projects',
                desc: 'Build real applications reviewed by instructors for portfolio credit.',
              },
              {
                icon: Award,
                title: '04. Earn Mastery',
                desc: 'Unlock verified badges, build daily streaks, and climb voluntary leagues.',
              },
            ].map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.title}
                  className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B0F17]"
                >
                  <Icon className="h-5 w-5 text-orange-500" />
                  <h3 className="mt-3 text-base font-semibold text-slate-900 dark:text-white">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {step.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Latest Events & Top Learners */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Latest Coding Events
              </h2>
              <Link
                to="/events"
                className="text-sm font-semibold text-orange-600 hover:underline dark:text-orange-400"
              >
                All events
              </Link>
            </div>
            <div className="mt-6 space-y-4">
              {events.slice(0, 3).map((evt) => (
                <Link
                  key={evt.id}
                  to="/events"
                  className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-[#111827]"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                      <Calendar className="h-3.5 w-3.5 text-orange-500" />
                      <span className="capitalize">{evt.type}</span>
                      <span aria-hidden="true">·</span>
                      <span className="capitalize">{evt.mode}</span>
                      <span aria-hidden="true">·</span>
                      <span>{new Date(evt.start_date).toLocaleDateString()}</span>
                    </div>
                    <h3 className="mt-1.5 text-base font-semibold text-slate-900 dark:text-white">
                      {evt.title}
                    </h3>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 line-clamp-1">
                      {evt.description}
                    </p>
                  </div>
                  <div className="text-sm font-semibold text-orange-600 tabular-nums dark:text-orange-400 whitespace-nowrap shrink-0">
                    +{evt.reward_points} XP
                  </div>
                </Link>
              ))}
              {events.length === 0 && (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Upcoming coding challenges and hackathons will appear here.
                </p>
              )}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Top-Ranked Learners
              </h2>
              <Link
                to="/leaderboard"
                className="text-sm font-semibold text-orange-600 hover:underline dark:text-orange-400"
              >
                Full leaderboard
              </Link>
            </div>
            <div className="mt-6 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-[#111827]">
              {topLearners.map((learner) => (
                <Link
                  key={learner.user_id}
                  to={`/profile/${learner.username}`}
                  className="flex items-center justify-between px-4 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 font-mono text-sm font-semibold text-slate-500 tabular-nums">
                      #{learner.rank}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {learner.name || learner.username}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        @{learner.username} · Lv.{learner.level}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-sm font-semibold text-orange-600 tabular-nums dark:text-orange-400">
                    {Number(learner.xp).toLocaleString()} XP
                  </span>
                </Link>
              ))}
              {topLearners.length === 0 && (
                <div className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">
                  <Trophy className="mx-auto mb-2 h-5 w-5 text-slate-400" />
                  Opt in to rankings after creating your account to appear on the leaderboard.
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Student Stories & FAQ */}
      <section className="border-t border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-[#111827]/50">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Learner Outcomes
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Real workflow stories from learners using structured roadmaps and project reviews.
              </p>
              <div className="mt-6 space-y-4">
                <blockquote className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B0F17]">
                  <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                    "Switching from scattered video tutorials to CODINGMEAL's Frontend path helped me finish three reviewed portfolio projects in six weeks."
                  </p>
                  <footer className="mt-3 text-xs font-medium text-slate-500 dark:text-slate-400">
                    Nadia Rahman · Frontend Track Graduate
                  </footer>
                </blockquote>
                <blockquote className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B0F17]">
                  <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                    "The daily quests and public profile activity graph kept me consistent every evening without feeling overwhelmed."
                  </p>
                  <footer className="mt-3 text-xs font-medium text-slate-500 dark:text-slate-400">
                    Daniel Okafor · Python & Algorithms Learner
                  </footer>
                </blockquote>
              </div>
            </div>

            <div className="lg:col-span-7">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Frequently Asked Questions
              </h2>
              <div className="mt-6 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-[#0B0F17]">
                {FAQS.map((item, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={idx} className="p-5">
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        aria-expanded={isOpen}
                        className="flex w-full items-center justify-between gap-4 text-left text-sm font-semibold text-slate-900 dark:text-white"
                      >
                        <span>{item.q}</span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                          {item.a}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B0F17]">
                <div className="flex items-center gap-3">
                  <Compass className="h-5 w-5 text-orange-500 shrink-0" />
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                    Ready to start your first learning path?
                  </p>
                </div>
                <Link
                  to={user ? '/dashboard' : '/register'}
                  className="rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600 whitespace-nowrap shrink-0"
                >
                  Create Free Account
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
