import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { CheckCircle2, ExternalLink, FolderGit2, X } from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { SkeletonLoader } from '../../components/common/SkeletonLoader';
import { EmptyState } from '../../components/common/EmptyState';
import { useAuth } from '../../hooks/useAuth';
import { fetchProjectSubmissions, fetchProjects, submitProjectWork } from '../../services/api';
import { projectSubmissionSchema } from '../../schemas/validation';
import type { Project } from '../../types/database';
import { sanitizeExternalUrl } from '../../utils/gamification';

type SubmissionValues = z.infer<typeof projectSubmissionSchema>;

export default function ProjectsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [difficulty, setDifficulty] = useState('All');

  const { data: projects = [], isLoading } = useQuery({
    queryKey: ['projects'],
    queryFn: fetchProjects,
  });

  const { data: submissions = [] } = useQuery({
    queryKey: ['project-submissions', user?.id],
    queryFn: () => fetchProjectSubmissions(),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SubmissionValues>({
    resolver: zodResolver(projectSubmissionSchema),
    defaultValues: { submission_url: '', github_url: '', demo_url: '', notes: '' },
  });

  const submitMutation = useMutation({
    mutationFn: (values: SubmissionValues) =>
      submitProjectWork({
        project_id: selectedProject!.id,
        user_id: user!.id,
        submission_url: values.submission_url,
        github_url: values.github_url,
        demo_url: values.demo_url,
        notes: values.notes,
      }),
    onSuccess: () => {
      toast.success('Project submitted for teacher review!');
      queryClient.invalidateQueries({ queryKey: ['project-submissions'] });
      setSelectedProject(null);
      reset();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const filtered = projects.filter((p) => difficulty === 'All' || p.difficulty === difficulty);
  const approvedShowcase = submissions.filter((s) => s.status === 'approved').slice(0, 6);
  const mySubmissions = user ? submissions.filter((s) => s.user_id === user.id) : [];

  return (
    <PublicLayout>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Project Hub' }]} />

        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-6 dark:border-slate-800">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Project Hub
            </h1>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              Build real-world engineering projects, receive teacher feedback, and showcase approved work on your public profile.
            </p>
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
            {['All', 'Beginner', 'Intermediate', 'Advanced'].map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setDifficulty(lvl)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  difficulty === lvl
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8">
          {isLoading ? (
            <SkeletonLoader rows={4} />
          ) : filtered.length === 0 ? (
            <EmptyState
              title="No projects available"
              description="Check back soon for new project briefs."
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {filtered.map((project) => {
                const mySub = mySubmissions.find((s) => s.project_id === project.id);
                return (
                  <article
                    key={project.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]"
                  >
                    <div>
                      <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                        <span>{project.difficulty}</span>
                        <span className="font-mono font-semibold text-orange-600 tabular-nums dark:text-orange-400">
                          +{project.xp_reward} XP
                        </span>
                      </div>
                      <h2 className="mt-2 text-xl font-bold text-slate-900 dark:text-white">
                        {project.title}
                      </h2>
                      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                        {project.description}
                      </p>
                      <div className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                        Skills: {project.required_skills.join(' · ')}
                      </div>
                      <div className="mt-4 rounded-lg bg-slate-50 p-3.5 text-xs leading-relaxed whitespace-pre-line text-slate-700 dark:bg-slate-900/70 dark:text-slate-300">
                        {project.instructions}
                      </div>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
                      {mySub ? (
                        <div className="text-xs">
                          <span className="font-semibold capitalize text-slate-900 dark:text-slate-100">
                            Status: {mySub.status}
                          </span>
                          {mySub.status === 'approved' && (
                            <span className="ml-2 font-mono text-emerald-600 dark:text-emerald-400">
                              Score {mySub.score}/100
                            </span>
                          )}
                          {mySub.teacher_feedback && (
                            <p className="mt-1 text-slate-500 dark:text-slate-400">
                              Feedback: {mySub.teacher_feedback}
                            </p>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          Ready for submission
                        </span>
                      )}

                      {user ? (
                        <button
                          type="button"
                          onClick={() => setSelectedProject(project)}
                          className="rounded-lg bg-orange-500 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-600 whitespace-nowrap shrink-0"
                        >
                          {mySub ? 'Resubmit' : 'Submit Project'}
                        </button>
                      ) : (
                        <Link
                          to="/login"
                          className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0"
                        >
                          Sign in to Submit
                        </Link>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Approved Project Showcase */}
        {approvedShowcase.length > 0 && (
          <section className="mt-14">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              Approved Community Projects
            </h2>
            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
              {approvedShowcase.map((sub) => {
                const safeDemo = sanitizeExternalUrl(sub.demo_url || sub.submission_url);
                return (
                  <div
                    key={sub.id}
                    className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]"
                  >
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Approved · {sub.score}/100
                      </span>
                      {sub.profiles?.username && (
                        <Link to={`/profile/${sub.profiles.username}`} className="hover:underline">
                          @{sub.profiles.username}
                        </Link>
                      )}
                    </div>
                    <h3 className="mt-2 font-semibold text-slate-900 dark:text-white">
                      {sub.projects?.title}
                    </h3>
                    {safeDemo && (
                      <a
                        href={safeDemo}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-orange-600 hover:underline dark:text-orange-400"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        View Submission
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>

      {/* Submission Modal */}
      {selectedProject && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FolderGit2 className="h-5 w-5 text-orange-500" />
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                  Submit: {selectedProject.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                aria-label="Close modal"
                className="rounded-lg p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={handleSubmit((v) => submitMutation.mutate(v))}
              className="mt-5 space-y-4"
            >
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Primary Submission URL *
                </label>
                <input
                  type="url"
                  {...register('submission_url')}
                  placeholder="https://github.com/username/project"
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
                {errors.submission_url && (
                  <p className="mt-1 text-xs text-red-600">{errors.submission_url.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  GitHub Repository URL
                </label>
                <input
                  type="url"
                  {...register('github_url')}
                  placeholder="https://github.com/username/repo"
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
                {errors.github_url && (
                  <p className="mt-1 text-xs text-red-600">{errors.github_url.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Live Demo URL
                </label>
                <input
                  type="url"
                  {...register('demo_url')}
                  placeholder="https://my-project.pages.dev"
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
                {errors.demo_url && (
                  <p className="mt-1 text-xs text-red-600">{errors.demo_url.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Implementation Notes
                </label>
                <textarea
                  rows={3}
                  {...register('notes')}
                  placeholder="Describe architecture choices or challenges solved..."
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedProject(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium dark:border-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitMutation.isPending}
                  className="rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-60"
                >
                  {submitMutation.isPending ? 'Submitting...' : 'Submit for Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PublicLayout>
  );
}
