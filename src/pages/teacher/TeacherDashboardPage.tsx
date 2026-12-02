import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { CourseLessonManager } from '../../components/admin/CourseLessonManager';
import { StatCard } from '../../components/common/StatCard';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../lib/supabase';
import {
  fetchAnnouncements,
  fetchEvents,
  fetchProjectSubmissions,
} from '../../services/api';
import { sanitizeExternalUrl } from '../../utils/gamification';

export default function TeacherDashboardPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'courses' | 'reviews' | 'events' | 'announcements'>('courses');

  // Review state
  const [reviewScores, setReviewScores] = useState<Record<string, number>>({});
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});

  // Event form state
  const [evtTitle, setEvtTitle] = useState('');
  const [evtDesc, setEvtDesc] = useState('');
  const [evtType, setEvtType] = useState<'hackathon' | 'challenge' | 'workshop' | 'contest'>('challenge');
  const [evtPoints, setEvtPoints] = useState(150);

  // Announcement form state
  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');

  const { data: submissions = [] } = useQuery({
    queryKey: ['teacher-project-submissions'],
    queryFn: () => fetchProjectSubmissions(),
  });

  const { data: events = [] } = useQuery({
    queryKey: ['events'],
    queryFn: fetchEvents,
  });

  const { data: announcements = [] } = useQuery({
    queryKey: ['announcements'],
    queryFn: fetchAnnouncements,
  });

  const { data: studentStats } = useQuery({
    queryKey: ['teacher-student-progress'],
    queryFn: async () => {
      const { data } = await supabase
        .from('enrollments')
        .select('completion_percentage, course:courses(title)');
      const rows = data || [];
      const avg =
        rows.length > 0
          ? Math.round(rows.reduce((a, b) => a + b.completion_percentage, 0) / rows.length)
          : 0;
      return { totalEnrollments: rows.length, avgCompletion: avg };
    },
  });

  const reviewProjectMutation = useMutation({
    mutationFn: async ({
      submissionId,
      status,
    }: {
      submissionId: string;
      status: 'approved' | 'rejected';
    }) => {
      const { error } = await supabase.rpc('review_project_submission', {
        p_submission_id: submissionId,
        p_status: status,
        p_score: reviewScores[submissionId] ?? 85,
        p_feedback: reviewNotes[submissionId] ?? 'Reviewed by instructor.',
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Project submission reviewed');
      queryClient.invalidateQueries({ queryKey: ['teacher-project-submissions'] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const createEvent = async () => {
    if (!evtTitle.trim()) return toast.error('Event title is required');
    const slug = `${evtTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`;
    const { error } = await supabase.from('events').insert({
      title: evtTitle,
      slug,
      description: evtDesc,
      type: evtType,
      mode: 'online',
      start_date: new Date().toISOString(),
      end_date: new Date(Date.now() + 14 * 86400000).toISOString(),
      reward_points: evtPoints,
      published: true,
      created_by: user?.id,
    });
    if (error) return toast.error(error.message);
    toast.success('Coding event created');
    setEvtTitle('');
    setEvtDesc('');
    queryClient.invalidateQueries({ queryKey: ['events'] });
  };

  const postAnnouncement = async () => {
    if (!annTitle.trim() || !annContent.trim()) return toast.error('Title and message required');
    const { error } = await supabase.from('announcements').insert({
      title: annTitle,
      content: annContent,
      target_role: 'student',
      author_id: user?.id,
    });
    if (error) return toast.error(error.message);
    toast.success('Announcement posted');
    setAnnTitle('');
    setAnnContent('');
    queryClient.invalidateQueries({ queryKey: ['announcements'] });
  };

  return (
    <DashboardLayout title="Teacher Studio">
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard label="Total Student Enrollments" value={studentStats?.totalEnrollments ?? 0} />
          <StatCard label="Average Course Completion" value={`${studentStats?.avgCompletion ?? 0}%`} />
          <StatCard
            label="Pending Project Reviews"
            value={submissions.filter((s) => s.status === 'pending').length}
          />
        </div>

        <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1 w-fit dark:bg-slate-900">
          {[
            { key: 'courses', label: 'Courses & Lessons' },
            { key: 'reviews', label: 'Project Reviews' },
            { key: 'events', label: 'Coding Events' },
            { key: 'announcements', label: 'Announcements' },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key as typeof tab)}
              className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                tab === item.key
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {tab === 'courses' && user && <CourseLessonManager userId={user.id} isAdmin={false} />}

        {tab === 'reviews' && (
          <div className="space-y-4">
            {submissions.map((sub) => {
              const safeUrl = sanitizeExternalUrl(sub.submission_url);
              return (
                <div
                  key={sub.id}
                  className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white">
                        {sub.projects?.title} — @{sub.profiles?.username}
                      </h3>
                      <p className="text-xs text-slate-500 capitalize">
                        Status: {sub.status} · Current score: {sub.score}/100
                      </p>
                    </div>
                    {safeUrl && (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-semibold text-orange-600 hover:underline"
                      >
                        Inspect Submission →
                      </a>
                    )}
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-4">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      placeholder="Score (0-100)"
                      value={reviewScores[sub.id] ?? sub.score ?? 85}
                      onChange={(e) =>
                        setReviewScores({ ...reviewScores, [sub.id]: Number(e.target.value) })
                      }
                      className="rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                    />
                    <input
                      type="text"
                      placeholder="Teacher feedback"
                      value={reviewNotes[sub.id] ?? sub.teacher_feedback ?? ''}
                      onChange={(e) =>
                        setReviewNotes({ ...reviewNotes, [sub.id]: e.target.value })
                      }
                      className="sm:col-span-2 rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          reviewProjectMutation.mutate({ submissionId: sub.id, status: 'approved' })
                        }
                        className="flex-1 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          reviewProjectMutation.mutate({ submissionId: sub.id, status: 'rejected' })
                        }
                        className="flex-1 rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'events' && (
          <div className="space-y-6">
            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
              <h2 className="text-base font-bold">Create Coding Event</h2>
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  placeholder="Event title"
                  value={evtTitle}
                  onChange={(e) => setEvtTitle(e.target.value)}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
                <select
                  value={evtType}
                  onChange={(e) => setEvtType(e.target.value as typeof evtType)}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="challenge">Challenge</option>
                  <option value="hackathon">Hackathon</option>
                  <option value="workshop">Workshop</option>
                  <option value="contest">Contest</option>
                </select>
                <input
                  type="number"
                  placeholder="Reward XP"
                  value={evtPoints}
                  onChange={(e) => setEvtPoints(Number(e.target.value))}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
              <textarea
                rows={3}
                placeholder="Event description"
                value={evtDesc}
                onChange={(e) => setEvtDesc(e.target.value)}
                className="mt-3 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
              <button
                type="button"
                onClick={createEvent}
                className="mt-3 rounded-lg bg-orange-500 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-600"
              >
                Publish Event
              </button>
            </div>

            <div className="space-y-3">
              {events.map((e) => (
                <div
                  key={e.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 text-sm dark:border-slate-800 dark:bg-[#111827]"
                >
                  <div>
                    <p className="font-semibold">{e.title}</p>
                    <p className="text-xs text-slate-500 capitalize">
                      {e.type} · {e.reward_points} XP
                    </p>
                  </div>
                  <span className="text-xs text-slate-500">
                    Ends {new Date(e.end_date).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'announcements' && (
          <div className="space-y-6">
            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
              <h2 className="text-base font-bold">Post Student Announcement</h2>
              <input
                type="text"
                placeholder="Announcement headline"
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
                className="mt-3 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
              <textarea
                rows={3}
                placeholder="Announcement message"
                value={annContent}
                onChange={(e) => setAnnContent(e.target.value)}
                className="mt-3 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
              <button
                type="button"
                onClick={postAnnouncement}
                className="mt-3 rounded-lg bg-orange-500 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-600"
              >
                Publish Announcement
              </button>
            </div>

            <div className="space-y-3">
              {announcements.map((a) => (
                <div
                  key={a.id}
                  className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111827]"
                >
                  <h3 className="font-semibold text-sm">{a.title}</h3>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{a.content}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
