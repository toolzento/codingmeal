import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Calendar, Trophy, X } from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { SafeImage } from '../../components/common/SafeImage';
import { SkeletonLoader } from '../../components/common/SkeletonLoader';
import { useAuth } from '../../hooks/useAuth';
import {
  fetchEventSubmissions,
  fetchEvents,
  fetchUserEventRegistrations,
  registerForEvent,
  submitEventWork,
} from '../../services/api';
import { eventSubmissionSchema } from '../../schemas/validation';
import type { CodingEvent } from '../../types/database';

type EventSubmitValues = z.infer<typeof eventSubmissionSchema>;

export default function EventsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<'all' | 'active' | 'upcoming' | 'past'>('all');
  const [submittingEvent, setSubmittingEvent] = useState<CodingEvent | null>(null);

  const { data: events = [], isLoading } = useQuery({
    queryKey: ['events'],
    queryFn: fetchEvents,
  });

  const { data: registrations = [] } = useQuery({
    queryKey: ['event-registrations', user?.id],
    queryFn: () => fetchUserEventRegistrations(user!.id),
    enabled: Boolean(user?.id),
  });

  const { data: submissions = [] } = useQuery({
    queryKey: ['event-submissions'],
    queryFn: () => fetchEventSubmissions(),
  });

  const registerMutation = useMutation({
    mutationFn: (eventId: string) => registerForEvent(eventId, user!.id),
    onSuccess: () => {
      toast.success('Registered for event!');
      queryClient.invalidateQueries({ queryKey: ['event-registrations', user?.id] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EventSubmitValues>({
    resolver: zodResolver(eventSubmissionSchema),
  });

  const submitMutation = useMutation({
    mutationFn: (values: EventSubmitValues) =>
      submitEventWork({
        event_id: submittingEvent!.id,
        user_id: user!.id,
        submission_url: values.submission_url,
        notes: values.notes || '',
      }),
    onSuccess: () => {
      toast.success('Event entry submitted!');
      queryClient.invalidateQueries({ queryKey: ['event-submissions'] });
      setSubmittingEvent(null);
      reset();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const now = Date.now();
  const classify = (e: CodingEvent) => {
    const start = new Date(e.start_date).getTime();
    const end = new Date(e.end_date).getTime();
    if (now < start) return 'upcoming';
    if (now > end) return 'past';
    return 'active';
  };

  const filtered = events.filter((e) => filter === 'all' || classify(e) === filter);

  return (
    <PublicLayout>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Events' }]} />

        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-6 dark:border-slate-800">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Coding Competitions & Events
            </h1>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              Compete in sprints, design challenges, and algorithm cups to earn reward XP.
            </p>
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
            {(['all', 'active', 'upcoming', 'past'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors whitespace-nowrap shrink-0 ${
                  filter === tab
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 space-y-6">
          {isLoading ? (
            <SkeletonLoader rows={3} />
          ) : (
            filtered.map((evt) => {
              const status = classify(evt);
              const isReg = registrations.includes(evt.id);
              const winners = submissions.filter((s) => s.event_id === evt.id && s.is_winner);

              return (
                <article
                  key={evt.id}
                  className="grid grid-cols-1 overflow-hidden rounded-xl border border-slate-200 bg-white lg:grid-cols-12 dark:border-slate-800 dark:bg-[#111827]"
                >
                  <div className="lg:col-span-4 bg-slate-100 dark:bg-slate-900">
                    <SafeImage
                      src={evt.banner_url}
                      alt={evt.title}
                      fallbackTitle={evt.title}
                      className="h-full min-h-[200px] w-full object-cover"
                    />
                  </div>
                  <div className="flex flex-col justify-between p-6 lg:col-span-8">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                        <span className="capitalize font-semibold text-orange-600 dark:text-orange-400">
                          {status}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="capitalize">{evt.type}</span>
                        <span aria-hidden="true">·</span>
                        <span className="capitalize">{evt.mode}</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          {new Date(evt.start_date).toLocaleDateString()} –{' '}
                          {new Date(evt.end_date).toLocaleDateString()}
                        </span>
                      </div>

                      <h2 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
                        {evt.title}
                      </h2>
                      <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                        {evt.description}
                      </p>

                      {winners.length > 0 && (
                        <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50/60 p-3 dark:border-amber-900/50 dark:bg-amber-950/20">
                          <div className="flex items-center gap-2 text-xs font-semibold text-amber-800 dark:text-amber-300">
                            <Trophy className="h-4 w-4" />
                            <span>
                              Winners:{' '}
                              {winners
                                .map((w) => `@${w.profiles?.username || 'learner'} (${w.score} pts)`)
                                .join(', ')}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4 dark:border-slate-800">
                      <span className="font-mono text-sm font-semibold text-orange-600 tabular-nums dark:text-orange-400">
                        Prize Pool: {evt.reward_points} XP
                      </span>

                      <div className="flex items-center gap-3">
                        {!user ? (
                          <Link
                            to="/login"
                            className="rounded-lg bg-orange-500 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-600"
                          >
                            Sign in to Register
                          </Link>
                        ) : status === 'past' ? (
                          <span className="text-xs font-medium text-slate-500">Event Concluded</span>
                        ) : (
                          <>
                            {!isReg ? (
                              <button
                                type="button"
                                disabled={registerMutation.isPending}
                                onClick={() => registerMutation.mutate(evt.id)}
                                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-orange-500 dark:hover:bg-orange-600"
                              >
                                Register
                              </button>
                            ) : (
                              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                                Registered
                              </span>
                            )}
                            {status === 'active' && (
                              <button
                                type="button"
                                onClick={() => setSubmittingEvent(evt)}
                                className="rounded-lg bg-orange-500 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-600"
                              >
                                Submit Entry
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>

      {submittingEvent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                Submit Entry: {submittingEvent.title}
              </h2>
              <button type="button" onClick={() => setSubmittingEvent(null)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleSubmit((v) => submitMutation.mutate(v))} className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Submission URL *
                </label>
                <input
                  type="url"
                  {...register('submission_url')}
                  placeholder="https://github.com/..."
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
                {errors.submission_url && (
                  <p className="mt-1 text-xs text-red-600">{errors.submission_url.message}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Notes
                </label>
                <textarea
                  rows={3}
                  {...register('notes')}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSubmittingEvent(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm dark:border-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitMutation.isPending}
                  className="rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600"
                >
                  Submit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PublicLayout>
  );
}
