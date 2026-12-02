import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, CheckCircle2, Clock, Layers } from 'lucide-react';
import { toast } from 'sonner';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { SafeImage } from '../../components/common/SafeImage';
import { LessonCard } from '../../components/lessons/LessonCard';
import { ProgressBar } from '../../components/common/ProgressBar';
import { SkeletonLoader } from '../../components/common/SkeletonLoader';
import { ErrorState } from '../../components/common/ErrorState';
import { useAuth } from '../../hooks/useAuth';
import {
  enrollInCourse,
  fetchCourseBySlug,
  fetchUserEnrollments,
  fetchUserProgress,
} from '../../services/api';

export default function CourseDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['course-detail', slug],
    queryFn: () => fetchCourseBySlug(slug!),
    enabled: Boolean(slug),
  });

  const { data: enrollments = [] } = useQuery({
    queryKey: ['enrollments', user?.id],
    queryFn: () => fetchUserEnrollments(user!.id),
    enabled: Boolean(user?.id),
  });

  const { data: progressList = [] } = useQuery({
    queryKey: ['user-progress', user?.id],
    queryFn: () => fetchUserProgress(user!.id),
    enabled: Boolean(user?.id),
  });

  const enrollMutation = useMutation({
    mutationFn: (courseId: string) => enrollInCourse(user!.id, courseId),
    onSuccess: () => {
      toast.success('Enrolled! Opening first lesson...');
      queryClient.invalidateQueries({ queryKey: ['enrollments', user?.id] });
      if (data?.lessons[0]) {
        navigate(`/learn/${data.course.slug}/${data.lessons[0].slug}`);
      }
    },
    onError: (err: Error) => toast.error(err.message),
  });

  if (isLoading) {
    return (
      <PublicLayout>
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <SkeletonLoader rows={5} />
        </div>
      </PublicLayout>
    );
  }

  if (isError || !data) {
    return (
      <PublicLayout>
        <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
          <ErrorState message={(error as Error)?.message || 'Course not found.'} onRetry={() => refetch()} />
        </div>
      </PublicLayout>
    );
  }

  const { course, lessons } = data;
  const enrollment = enrollments.find((e) => e.course_id === course.id);
  const completedMap = new Map(progressList.map((p) => [p.lesson_id, p]));
  const nextLesson =
    lessons.find((l) => !completedMap.get(l.id)?.completed) || lessons[0];

  return (
    <PublicLayout>
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <Breadcrumbs
          items={[
            { label: 'Home', to: '/' },
            { label: 'Courses', to: '/courses' },
            { label: course.title },
          ]}
        />

        <div className="grid grid-cols-1 gap-8 rounded-xl border border-slate-200 bg-white p-6 lg:grid-cols-12 lg:p-8 dark:border-slate-800 dark:bg-[#111827]">
          <div className="lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>{course.subject}</span>
              <span aria-hidden="true">·</span>
              <span>{course.level}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {course.duration}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Layers className="h-3.5 w-3.5" />
                {lessons.length} Lessons
              </span>
            </div>

            <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              {course.title}
            </h1>
            <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-300">
              {course.description}
            </p>

            {course.learning_outcomes && course.learning_outcomes.length > 0 && (
              <div className="mt-6">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  What you will learn
                </h2>
                <ul className="mt-2.5 space-y-2">
                  {course.learning_outcomes.map((outcome, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2.5 text-sm text-slate-600 dark:text-slate-300"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                      <span>{outcome}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-7 flex flex-wrap items-center gap-4">
              {enrollment && nextLesson ? (
                <Link
                  to={`/learn/${course.slug}/${nextLesson.slug}`}
                  className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-600"
                >
                  Continue Learning
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <button
                  type="button"
                  disabled={enrollMutation.isPending}
                  onClick={() => {
                    if (!user) {
                      navigate('/login');
                      return;
                    }
                    enrollMutation.mutate(course.id);
                  }}
                  className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-60"
                >
                  {enrollMutation.isPending ? 'Enrolling...' : 'Enroll & Start Learning'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>

            {enrollment && (
              <div className="mt-6 max-w-md">
                <ProgressBar value={enrollment.completion_percentage} label="Your Completion" />
              </div>
            )}
          </div>

          <div className="lg:col-span-5">
            <div className="aspect-[4/3] overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900">
              <SafeImage
                src={course.thumbnail_url}
                alt={course.title}
                fallbackTitle={course.title}
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Curriculum */}
        <section className="mt-10">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Course Curriculum</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {user
              ? 'Complete lessons sequentially to unlock XP and earn course mastery.'
              : 'Sign in and enroll for free to unlock interactive quizzes and save progress.'}
          </p>

          <div className="mt-5 space-y-3">
            {lessons.map((lesson, idx) => {
              const prog = completedMap.get(lesson.id);
              const isUnlocked =
                idx === 0 ||
                Boolean(enrollment) &&
                  (idx === 0 || Boolean(completedMap.get(lessons[idx - 1].id)?.completed) || Boolean(prog?.completed));

              return (
                <LessonCard
                  key={lesson.id}
                  courseSlug={course.slug}
                  lesson={lesson}
                  index={idx}
                  completed={Boolean(prog?.completed)}
                  score={prog?.score}
                  locked={!user ? idx > 0 : !isUnlocked}
                />
              );
            })}
          </div>
        </section>
      </div>
    </PublicLayout>
  );
}
