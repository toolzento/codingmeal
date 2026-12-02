import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import confetti from 'canvas-confetti';
import { toast } from 'sonner';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  List,
  X,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import {
  fetchBookmarks,
  fetchCourseBySlug,
  fetchUserProgress,
  submitLessonCompletion,
  toggleBookmark,
} from '../../services/api';
import { SkeletonLoader } from '../../components/common/SkeletonLoader';
import { ErrorState } from '../../components/common/ErrorState';
import { sanitizeExternalUrl } from '../../utils/gamification';

export default function LessonPlayerPage() {
  const { courseSlug, lessonSlug } = useParams<{ courseSlug: string; lessonSlug: string }>();
  const { user, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [quizFeedback, setQuizFeedback] = useState<{
    passed: boolean;
    score: number;
    xp_earned: number;
    new_badges: string[];
  } | null>(null);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['course-detail', courseSlug],
    queryFn: () => fetchCourseBySlug(courseSlug!),
    enabled: Boolean(courseSlug),
  });

  const { data: progressList = [] } = useQuery({
    queryKey: ['user-progress', user?.id],
    queryFn: () => fetchUserProgress(user!.id),
    enabled: Boolean(user?.id),
  });

  const { data: bookmarks = [], refetch: refetchBookmarks } = useQuery({
    queryKey: ['bookmarks', user?.id],
    queryFn: () => fetchBookmarks(user!.id),
    enabled: Boolean(user?.id),
  });

  const lessons = data?.lessons || [];
  const currentIdx = lessons.findIndex((l) => l.slug === lessonSlug);
  const currentLesson = lessons[currentIdx] || lessons[0];
  const prevLesson = currentIdx > 0 ? lessons[currentIdx - 1] : null;
  const nextLesson = currentIdx >= 0 && currentIdx < lessons.length - 1 ? lessons[currentIdx + 1] : null;

  useEffect(() => {
    setSelectedAnswers({});
    setQuizFeedback(null);
  }, [currentLesson?.id]);

  const submitMutation = useMutation({
    mutationFn: () => {
      const questions = currentLesson?.game_config?.questions || [];
      const answersArray = questions.map((_, idx) => selectedAnswers[idx] ?? -1);
      return submitLessonCompletion(currentLesson!.id, answersArray);
    },
    onSuccess: async (res) => {
      setQuizFeedback(res);
      queryClient.invalidateQueries({ queryKey: ['user-progress', user?.id] });
      queryClient.invalidateQueries({ queryKey: ['enrollments', user?.id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats', user?.id] });
      await refreshProfile();

      if (res.passed) {
        if (res.xp_earned > 0 || (res.new_badges && res.new_badges.length > 0)) {
          confetti({ particleCount: 70, spread: 60, origin: { y: 0.7 } });
        }
        toast.success(
          res.xp_earned > 0
            ? `Lesson completed! +${res.xp_earned} XP`
            : `Passed with ${res.score}%!`
        );
        if (res.new_badges?.length) {
          toast.success(`Badge unlocked: ${res.new_badges.join(', ')}`);
        }
      } else {
        toast.error(`Scored ${res.score}%. Review explanations and retry (60% needed).`);
      }
    },
    onError: (err: Error) => toast.error(err.message),
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl p-8">
        <SkeletonLoader rows={6} />
      </div>
    );
  }

  if (isError || !data || !currentLesson) {
    return (
      <div className="mx-auto max-w-3xl p-8">
        <ErrorState message={(error as Error)?.message || 'Lesson not found.'} />
      </div>
    );
  }

  const questions = currentLesson.game_config?.questions || [];
  const isCompleted = progressList.some((p) => p.lesson_id === currentLesson.id && p.completed);
  const isBookmarked = bookmarks.includes(currentLesson.id);
  const safeVideo = sanitizeExternalUrl(currentLesson.video_url);

  const handleBookmark = async () => {
    if (!user) return;
    const next = await toggleBookmark(user.id, currentLesson.id, isBookmarked);
    await refetchBookmarks();
    toast.success(next ? 'Lesson bookmarked' : 'Bookmark removed');
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-[#0B0F17] dark:text-slate-100">
      {/* Top Workspace Header */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 dark:border-slate-800 dark:bg-[#111827]">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            aria-label="Toggle curriculum sidebar"
            className="rounded-lg border border-slate-200 p-1.5 lg:hidden dark:border-slate-700"
          >
            <List className="h-4 w-4" />
          </button>
          <Link
            to={`/courses/${data.course.slug}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {data.course.title}
          </Link>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleBookmark}
            aria-label="Bookmark lesson"
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium ${
              isBookmarked
                ? 'border-orange-300 bg-orange-50 text-orange-700 dark:border-orange-800 dark:bg-orange-950/30 dark:text-orange-300'
                : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{isBookmarked ? 'Saved' : 'Bookmark'}</span>
          </button>
          <Link
            to="/dashboard"
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            Dashboard
          </Link>
        </div>
      </header>

      <div className="flex flex-1">
        {/* Left Sidebar: Curriculum */}
        <aside
          className={`${
            sidebarOpen ? 'fixed inset-y-0 left-0 z-40 flex' : 'hidden'
          } w-72 shrink-0 flex-col border-r border-slate-200 bg-white lg:static lg:flex dark:border-slate-800 dark:bg-[#111827]`}
        >
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 lg:hidden dark:border-slate-800">
            <span className="text-sm font-semibold">Course Lessons</span>
            <button type="button" onClick={() => setSidebarOpen(false)}>
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="flex-1 space-y-1 overflow-y-auto p-3">
            {lessons.map((l, idx) => {
              const done = progressList.some((p) => p.lesson_id === l.id && p.completed);
              const active = l.id === currentLesson.id;
              return (
                <Link
                  key={l.id}
                  to={`/learn/${data.course.slug}/${l.slug}`}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-orange-500/10 text-orange-600 dark:text-orange-400'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <span className="truncate">
                    {idx + 1}. {l.title}
                  </span>
                  {done && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />}
                </Link>
              );
            })}
          </div>
        </aside>

        {/* Main Content + Right Quiz Panel */}
        <div className="grid flex-1 grid-cols-1 gap-6 p-4 sm:p-6 xl:grid-cols-12">
          {/* Main Lesson Content */}
          <main className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 xl:col-span-7 dark:border-slate-800 dark:bg-[#111827]">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>
                Lesson {currentIdx + 1} of {lessons.length}
              </span>
              <span className="font-mono text-orange-600 tabular-nums dark:text-orange-400">
                +{currentLesson.points} XP
              </span>
            </div>

            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              {currentLesson.title}
            </h1>

            {safeVideo && (
              <div className="mt-5 aspect-video overflow-hidden rounded-xl border border-slate-200 bg-black dark:border-slate-800">
                <iframe
                  title={currentLesson.title}
                  src={safeVideo}
                  className="h-full w-full"
                  allowFullScreen
                />
              </div>
            )}

            <div className="mt-6 space-y-4 text-sm leading-7 text-slate-700 dark:text-slate-300">
              {currentLesson.text_content.split('\n\n').map((block, i) => {
                if (block.startsWith('### ')) {
                  return (
                    <h2 key={i} className="pt-2 text-lg font-bold text-slate-900 dark:text-white">
                      {block.replace('### ', '')}
                    </h2>
                  );
                }
                if (block.startsWith('```')) {
                  const code = block.replace(/^```\w*\n?/, '').replace(/```$/, '');
                  return (
                    <pre
                      key={i}
                      className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100"
                    >
                      <code>{code}</code>
                    </pre>
                  );
                }
                return (
                  <p key={i} className="whitespace-pre-line">
                    {block}
                  </p>
                );
              })}
            </div>

            {/* Bottom Prev / Next Navigation */}
            <div className="mt-10 flex items-center justify-between border-t border-slate-200 pt-5 dark:border-slate-800">
              {prevLesson ? (
                <button
                  type="button"
                  onClick={() => navigate(`/learn/${data.course.slug}/${prevLesson.slug}`)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Previous Lesson
                </button>
              ) : (
                <div />
              )}

              {nextLesson && (
                <button
                  type="button"
                  onClick={() => navigate(`/learn/${data.course.slug}/${nextLesson.slug}`)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-orange-500 dark:hover:bg-orange-600"
                >
                  Next Lesson
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </main>

          {/* Right Panel: Quiz & Completion */}
          <aside className="xl:col-span-5">
            <div className="sticky top-20 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Knowledge Check
                </h2>
                {isCompleted && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="h-4 w-4" />
                    Completed
                  </span>
                )}
              </div>

              {questions.length === 0 ? (
                <div className="mt-4">
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Mark this reading lesson complete to claim your +{currentLesson.points} XP.
                  </p>
                  <button
                    type="button"
                    disabled={submitMutation.isPending}
                    onClick={() => submitMutation.mutate()}
                    className="mt-4 w-full rounded-lg bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-600"
                  >
                    {submitMutation.isPending ? 'Saving...' : 'Complete Lesson'}
                  </button>
                </div>
              ) : (
                <div className="mt-4 space-y-5">
                  {questions.map((q, qIdx) => (
                    <div key={qIdx} className="space-y-2">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {qIdx + 1}. {q.question}
                      </p>
                      <div className="space-y-2">
                        {q.options.map((opt, optIdx) => {
                          const chosen = selectedAnswers[qIdx] === optIdx;
                          const isCorrectOption = optIdx === q.correctIndex;
                          return (
                            <button
                              key={optIdx}
                              type="button"
                              onClick={() =>
                                setSelectedAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))
                              }
                              className={`w-full rounded-lg border px-3.5 py-2.5 text-left text-xs font-medium transition-colors ${
                                chosen
                                  ? 'border-orange-500 bg-orange-50 text-orange-900 dark:border-orange-500 dark:bg-orange-950/30 dark:text-orange-200'
                                  : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                              }`}
                            >
                              {opt}
                              {quizFeedback && chosen && (
                                <span className="ml-2 inline-block">
                                  {isCorrectOption ? '✓' : '✗'}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                      {quizFeedback && q.explanation && (
                        <p className="rounded-lg bg-slate-50 p-2.5 text-xs text-slate-600 dark:bg-slate-900 dark:text-slate-400">
                          {q.explanation}
                        </p>
                      )}
                    </div>
                  ))}

                  {quizFeedback && (
                    <div
                      className={`flex items-center gap-2.5 rounded-lg border p-3 text-xs font-semibold ${
                        quizFeedback.passed
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300'
                          : 'border-red-200 bg-red-50 text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300'
                      }`}
                    >
                      {quizFeedback.passed ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                      ) : (
                        <XCircle className="h-4 w-4 shrink-0" />
                      )}
                      <span>
                        Score: {quizFeedback.score}%{' '}
                        {quizFeedback.passed
                          ? quizFeedback.xp_earned > 0
                            ? `· +${quizFeedback.xp_earned} XP awarded`
                            : '· Passed'
                          : '· Minimum 60% required, try again'}
                      </span>
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={
                      submitMutation.isPending ||
                      Object.keys(selectedAnswers).length < questions.length
                    }
                    onClick={() => submitMutation.mutate()}
                    className="w-full rounded-lg bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-orange-600 disabled:opacity-50"
                  >
                    {submitMutation.isPending ? 'Grading...' : 'Submit Answers'}
                  </button>
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
