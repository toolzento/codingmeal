import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Award, CheckCircle2, Clock, Compass } from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { SkeletonLoader } from '../../components/common/SkeletonLoader';
import { ProgressBar } from '../../components/common/ProgressBar';
import { fetchLearningPaths, fetchUserEnrollments } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';

export default function PathsPage() {
  const { slug } = useParams<{ slug?: string }>();
  const { user } = useAuth();

  const { data: paths = [], isLoading } = useQuery({
    queryKey: ['learning-paths'],
    queryFn: fetchLearningPaths,
  });

  const { data: enrollments = [] } = useQuery({
    queryKey: ['enrollments', user?.id],
    queryFn: () => fetchUserEnrollments(user!.id),
    enabled: Boolean(user?.id),
  });

  const enrollMap = new Map(enrollments.map((e) => [e.course_id, e]));
  const selectedPath = slug ? paths.find((p) => p.slug === slug) : null;

  return (
    <PublicLayout>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <Breadcrumbs
          items={
            selectedPath
              ? [
                  { label: 'Home', to: '/' },
                  { label: 'Learning Paths', to: '/paths' },
                  { label: selectedPath.title },
                ]
              : [{ label: 'Home', to: '/' }, { label: 'Learning Paths' }]
          }
        />

        {isLoading ? (
          <SkeletonLoader rows={4} />
        ) : selectedPath ? (
          <div>
            <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-[#111827]">
              <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-orange-500" />
                  {selectedPath.estimated_duration}
                </span>
                <span aria-hidden="true">·</span>
                <span>{selectedPath.courses.length} Ordered Courses</span>
              </div>
              <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                {selectedPath.title}
              </h1>
              <p className="mt-3 max-w-3xl text-base text-slate-600 dark:text-slate-300">
                {selectedPath.introduction || selectedPath.description}
              </p>

              <div className="mt-6 flex flex-wrap gap-2">
                {selectedPath.skills_gained.map((skill) => (
                  <span
                    key={skill}
                    className="text-xs font-medium text-slate-600 dark:text-slate-300"
                  >
                    • {skill}
                  </span>
                ))}
              </div>
            </div>

            {/* Visual Roadmap Milestones */}
            <h2 className="mt-10 text-xl font-bold text-slate-900 dark:text-white">
              Career Roadmap Milestones
            </h2>
            <div className="mt-6 space-y-4">
              {selectedPath.courses.map((item, idx) => {
                const course = item.courses;
                if (!course) return null;
                const enrollment = enrollMap.get(course.id);
                const isDone = (enrollment?.completion_percentage || 0) >= 100;
                const isCurrent = Boolean(enrollment) && !isDone;

                return (
                  <div
                    key={item.id}
                    className={`rounded-xl border p-5 ${
                      isDone
                        ? 'border-emerald-200 bg-emerald-50/40 dark:border-emerald-900/50 dark:bg-emerald-950/10'
                        : isCurrent
                        ? 'border-orange-300 bg-orange-50/30 dark:border-orange-800/60 dark:bg-orange-950/10'
                        : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]'
                    }`}
                  >
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <div>
                        <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                          <span>Step {idx + 1}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {isDone ? 'Completed' : isCurrent ? 'In Progress' : 'Upcoming'}
                          </span>
                        </div>
                        <h3 className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">
                          {item.milestone_title || course.title}
                        </h3>
                        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                          {course.title} ({course.duration})
                        </p>
                      </div>

                      <Link
                        to={`/courses/${course.slug}`}
                        className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-orange-500 dark:hover:bg-orange-600 whitespace-nowrap shrink-0"
                      >
                        {isDone ? 'Review Course' : isCurrent ? 'Continue' : 'Open Course'}
                      </Link>
                    </div>
                    {enrollment && (
                      <div className="mt-4 max-w-sm">
                        <ProgressBar value={enrollment.completion_percentage} height="sm" />
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Project & Certificate Capstone */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-900/60">
                <div className="flex items-start gap-3">
                  <Award className="mt-0.5 h-5 w-5 text-orange-500 shrink-0" />
                  <div>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                      Capstone & Certificate: {selectedPath.certificate_title}
                    </h3>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                      {selectedPath.project_milestone}
                    </p>
                    <Link
                      to="/projects"
                      className="mt-3 inline-block text-xs font-semibold text-orange-600 hover:underline dark:text-orange-400"
                    >
                      Visit Project Hub →
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div>
            <div className="border-b border-slate-200 pb-6 dark:border-slate-800">
              <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                Career Learning Paths
              </h1>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                Follow curated sequences of courses, milestone projects, and verified mastery goals.
              </p>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {paths.map((path) => {
                const courseIds = path.courses.map((pc) => pc.course_id);
                const avgPct =
                  courseIds.length > 0
                    ? Math.round(
                        courseIds.reduce(
                          (acc, id) => acc + (enrollMap.get(id)?.completion_percentage || 0),
                          0
                        ) / courseIds.length
                      )
                    : 0;

                return (
                  <Link
                    key={path.id}
                    to={`/paths/${path.slug}`}
                    className="flex flex-col rounded-xl border border-slate-200 bg-white p-6 transition-colors hover:border-orange-400 dark:border-slate-800 dark:bg-[#111827] dark:hover:border-orange-500/60"
                  >
                    <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1.5">
                        <Compass className="h-3.5 w-3.5 text-orange-500" />
                        {path.estimated_duration}
                      </span>
                      <span>{path.courses.length} Courses</span>
                    </div>

                    <h2 className="mt-3 text-xl font-bold text-slate-900 dark:text-white">
                      {path.title}
                    </h2>
                    <p className="mt-2 flex-1 text-sm text-slate-600 dark:text-slate-400">
                      {path.description}
                    </p>

                    <div className="mt-4 space-y-1.5">
                      {path.skills_gained.slice(0, 3).map((s) => (
                        <div key={s} className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                          <span>{s}</span>
                        </div>
                      ))}
                    </div>

                    {user && avgPct > 0 && (
                      <div className="mt-4">
                        <ProgressBar value={avgPct} label="Path Progress" height="sm" />
                      </div>
                    )}

                    <div className="mt-5 border-t border-slate-100 pt-4 text-xs font-semibold text-orange-600 dark:border-slate-800 dark:text-orange-400">
                      Open Roadmap →
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
