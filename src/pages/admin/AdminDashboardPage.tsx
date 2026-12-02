import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Bar,
  BarChart,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { StatCard } from '../../components/common/StatCard';
import { SearchBar } from '../../components/common/SearchBar';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { CourseLessonManager } from '../../components/admin/CourseLessonManager';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../lib/supabase';
import {
  fetchAdminAnalytics,
  fetchAllBadges,
  fetchAllFeedbackAdmin,
  fetchAllProfilesAdmin,
  fetchAnnouncements,
  fetchAuditLogsAdmin,
  fetchEventSubmissions,
  fetchEvents,
  fetchProjectSubmissions,
  fetchProjects,
  fetchSiteSettings,
} from '../../services/api';
import type { Profile, UserRole } from '../../types/database';
import { sanitizeExternalUrl } from '../../utils/gamification';

type AdminTab =
  | 'overview'
  | 'courses'
  | 'users'
  | 'teachers'
  | 'events'
  | 'projects'
  | 'badges'
  | 'announcements'
  | 'feedback'
  | 'settings'
  | 'audit';

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [confirmBan, setConfirmBan] = useState<Profile | null>(null);
  const [xpAdjustUser, setXpAdjustUser] = useState<Profile | null>(null);
  const [xpAmount, setXpAmount] = useState(50);
  const [xpReason, setXpReason] = useState('Community bonus');

  // New project/badge/announcement/settings form states
  const [newBadgeName, setNewBadgeName] = useState('');
  const [newBadgeDesc, setNewBadgeDesc] = useState('');
  const [newBadgeXp, setNewBadgeXp] = useState(50);
  const [newProjectTitle, setNewProjectTitle] = useState('');
  const [newProjectDesc, setNewProjectDesc] = useState('');
  const [newProjectXp, setNewProjectXp] = useState(120);
  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');
  const [annRole, setAnnRole] = useState<'all' | 'student' | 'teacher'>('all');

  const { data: analytics } = useQuery({
    queryKey: ['admin-analytics'],
    queryFn: fetchAdminAnalytics,
  });

  const { data: users = [] } = useQuery({
    queryKey: ['admin-users'],
    queryFn: fetchAllProfilesAdmin,
  });

  const { data: events = [] } = useQuery({
    queryKey: ['events'],
    queryFn: fetchEvents,
  });

  const { data: eventSubs = [] } = useQuery({
    queryKey: ['admin-event-subs'],
    queryFn: () => fetchEventSubmissions(),
  });

  const { data: projects = [] } = useQuery({
    queryKey: ['projects'],
    queryFn: fetchProjects,
  });

  const { data: projectSubs = [] } = useQuery({
    queryKey: ['admin-project-subs'],
    queryFn: () => fetchProjectSubmissions(),
  });

  const { data: badges = [] } = useQuery({
    queryKey: ['badges'],
    queryFn: fetchAllBadges,
  });

  const { data: announcements = [] } = useQuery({
    queryKey: ['announcements'],
    queryFn: fetchAnnouncements,
  });

  const { data: feedbackList = [] } = useQuery({
    queryKey: ['admin-feedback'],
    queryFn: fetchAllFeedbackAdmin,
  });

  const { data: auditLogs = [] } = useQuery({
    queryKey: ['admin-audit-logs'],
    queryFn: fetchAuditLogsAdmin,
  });

  const { data: siteSettings } = useQuery({
    queryKey: ['site-settings'],
    queryFn: fetchSiteSettings,
  });

  const [siteName, setSiteName] = useState('');
  const [defaultLessonXp, setDefaultLessonXp] = useState<number | null>(null);
  const [dailyLoginXp, setDailyLoginXp] = useState<number | null>(null);
  const [maintenanceMode, setMaintenanceMode] = useState<boolean | null>(null);

  const updateUserMutation = useMutation({
    mutationFn: async ({
      userId,
      role,
      banned,
    }: {
      userId: string;
      role?: UserRole;
      banned?: boolean;
    }) => {
      const { error } = await supabase.rpc('admin_update_user', {
        p_user_id: userId,
        p_role: role ?? null,
        p_banned: banned ?? null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('User access updated');
      setConfirmBan(null);
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const adjustXpMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc('award_points', {
        p_target_user_id: xpAdjustUser!.id,
        p_points: xpAmount,
        p_activity: xpReason || 'admin_adjustment',
        p_reference_id: null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('XP adjusted');
      setXpAdjustUser(null);
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['admin-analytics'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const filteredUsers = users.filter((u) => {
    if (roleFilter !== 'all' && u.role !== roleFilter) return false;
    const q = userSearch.trim().toLowerCase();
    if (
      q &&
      !u.username.toLowerCase().includes(q) &&
      !u.email.toLowerCase().includes(q) &&
      !u.name.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });

  const teachers = users.filter((u) => u.role === 'teacher' || u.role === 'admin');

  const createBadge = async () => {
    if (!newBadgeName.trim()) return toast.error('Badge name required');
    const slug = newBadgeName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const { error } = await supabase.from('badges').insert({
      name: newBadgeName,
      slug,
      description: newBadgeDesc || 'Special achievement unlocked.',
      icon: 'Award',
      criteria_type: 'manual',
      criteria_value: '1',
      xp_bonus: newBadgeXp,
    });
    if (error) return toast.error(error.message);
    toast.success('Badge created');
    setNewBadgeName('');
    setNewBadgeDesc('');
    queryClient.invalidateQueries({ queryKey: ['badges'] });
  };

  const createProject = async () => {
    if (!newProjectTitle.trim()) return toast.error('Project title required');
    const slug = `${newProjectTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`;
    const { error } = await supabase.from('projects').insert({
      title: newProjectTitle,
      slug,
      description: newProjectDesc || 'Real-world coding project.',
      difficulty: 'Intermediate',
      required_skills: ['HTML', 'CSS', 'JavaScript'],
      instructions: 'Build cleanly and submit your GitHub and demo URLs.',
      xp_reward: newProjectXp,
      published: true,
      created_by: user?.id,
    });
    if (error) return toast.error(error.message);
    toast.success('Project created');
    setNewProjectTitle('');
    setNewProjectDesc('');
    queryClient.invalidateQueries({ queryKey: ['projects'] });
  };

  const saveSiteSettings = async () => {
    const { error } = await supabase
      .from('site_settings')
      .update({
        site_name: siteName || siteSettings?.site_name || 'CODINGMEAL',
        default_lesson_xp: defaultLessonXp ?? siteSettings?.default_lesson_xp ?? 25,
        daily_login_xp: dailyLoginXp ?? siteSettings?.daily_login_xp ?? 10,
        maintenance_mode: maintenanceMode ?? siteSettings?.maintenance_mode ?? false,
        updated_at: new Date().toISOString(),
      })
      .eq('id', 1);
    if (error) return toast.error(error.message);
    toast.success('Platform settings saved');
    queryClient.invalidateQueries({ queryKey: ['site-settings'] });
  };

  const overview = analytics?.overview;

  return (
    <DashboardLayout title="Admin Control Panel">
      <div className="space-y-6">
        {/* Admin Navigation Tabs */}
        <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
          {(
            [
              ['overview', 'Overview'],
              ['courses', 'Courses & Lessons'],
              ['users', 'Users'],
              ['teachers', 'Teachers'],
              ['events', 'Events'],
              ['projects', 'Projects'],
              ['badges', 'Badges'],
              ['announcements', 'Announcements'],
              ['feedback', 'Feedback'],
              ['settings', 'Site Settings'],
              ['audit', 'Audit Logs'],
            ] as [AdminTab, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                tab === key
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* OVERVIEW & ANALYTICS */}
        {tab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              <StatCard label="Total Users" value={overview?.total_users ?? 0} />
              <StatCard label="Active Students" value={overview?.active_students ?? 0} />
              <StatCard label="Total Courses" value={overview?.total_courses ?? 0} />
              <StatCard label="Published Lessons" value={overview?.published_lessons ?? 0} />
              <StatCard label="Enrollments" value={overview?.total_enrollments ?? 0} />
              <StatCard label="Avg Completion" value={`${overview?.avg_completion ?? 0}%`} />
              <StatCard
                label="Total XP Awarded"
                value={(overview?.total_xp_awarded ?? 0).toLocaleString()}
              />
              <StatCard label="Active Events" value={overview?.active_events ?? 0} />
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
                <h2 className="text-base font-bold">Monthly Registrations & Enrollments</h2>
                <div className="mt-4 h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={analytics?.monthly_trends || []}>
                      <XAxis dataKey="month" stroke="#94A3B8" fontSize={12} />
                      <YAxis stroke="#94A3B8" fontSize={12} />
                      <Tooltip />
                      <Line type="monotone" dataKey="registrations" stroke="#F97316" strokeWidth={2} />
                      <Line type="monotone" dataKey="enrollments" stroke="#0EA5E9" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
                <h2 className="text-base font-bold">Popular Courses by Enrollment</h2>
                <div className="mt-4 h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics?.popular_courses || []}>
                      <XAxis dataKey="subject" stroke="#94A3B8" fontSize={12} />
                      <YAxis stroke="#94A3B8" fontSize={12} />
                      <Tooltip />
                      <Bar dataKey="enrollments" fill="#F97316" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* COURSES & LESSONS */}
        {tab === 'courses' && user && <CourseLessonManager userId={user.id} isAdmin />}

        {/* MANAGE USERS */}
        {tab === 'users' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <SearchBar
                value={userSearch}
                onChange={setUserSearch}
                placeholder="Search by username, name, or email..."
                className="w-full sm:w-80"
              />
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value as 'all' | UserRole)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="all">All Roles</option>
                <option value="student">Students</option>
                <option value="teacher">Teachers</option>
                <option value="admin">Admins</option>
              </select>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800">
                    <th className="px-4 py-3">User</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3 text-right">XP</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredUsers.map((u) => (
                    <tr key={u.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold">{u.name || u.username}</p>
                        <p className="text-xs text-slate-500">
                          @{u.username} · {u.email}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          aria-label={`Role for ${u.username}`}
                          value={u.role}
                          onChange={(e) =>
                            updateUserMutation.mutate({
                              userId: u.id,
                              role: e.target.value as UserRole,
                            })
                          }
                          className="rounded border border-slate-200 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-900"
                        >
                          <option value="student">student</option>
                          <option value="teacher">teacher</option>
                          <option value="admin">admin</option>
                        </select>
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">
                        {Number(u.total_xp ?? u.points ?? 0).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {u.banned ? (
                          <span className="font-semibold text-red-600">Banned</span>
                        ) : (
                          <span className="text-emerald-600">Active</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => setXpAdjustUser(u)}
                          className="rounded border border-slate-200 px-2.5 py-1 text-xs font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                        >
                          Adjust XP
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmBan(u)}
                          className={`rounded px-2.5 py-1 text-xs font-semibold text-white ${
                            u.banned ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-red-600 hover:bg-red-700'
                          }`}
                        >
                          {u.banned ? 'Unban' : 'Ban'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TEACHERS */}
        {tab === 'teachers' && (
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
            <h2 className="text-base font-bold">Instructors & Staff ({teachers.length})</h2>
            <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
              {teachers.map((t) => (
                <div key={t.id} className="flex items-center justify-between py-3 text-sm">
                  <div>
                    <p className="font-semibold">{t.name || t.username}</p>
                    <p className="text-xs text-slate-500">
                      @{t.username} · {t.email} · Role: {t.role}
                    </p>
                  </div>
                  {t.role === 'teacher' && (
                    <button
                      type="button"
                      onClick={() => updateUserMutation.mutate({ userId: t.id, role: 'student' })}
                      className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                    >
                      Revoke Teacher Role
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* EVENTS & WINNERS */}
        {tab === 'events' && (
          <div className="space-y-6">
            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
              <h2 className="text-base font-bold">Published Events ({events.length})</h2>
              <div className="mt-3 space-y-2 text-sm">
                {events.map((e) => (
                  <div key={e.id} className="flex items-center justify-between border-b border-slate-100 py-2 dark:border-slate-800">
                    <span>{e.title} ({e.reward_points} XP)</span>
                    <button
                      type="button"
                      onClick={async () => {
                        await supabase.from('events').update({ published: !e.published }).eq('id', e.id);
                        queryClient.invalidateQueries({ queryKey: ['events'] });
                      }}
                      className="text-xs font-semibold text-orange-600"
                    >
                      {e.published ? 'Unpublish' : 'Publish'}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
              <h2 className="text-base font-bold">Event Submissions & Winners</h2>
              <div className="mt-3 space-y-3">
                {eventSubs.map((sub) => {
                  const safeUrl = sanitizeExternalUrl(sub.submission_url);
                  return (
                    <div key={sub.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-3 text-sm dark:border-slate-800">
                      <div>
                        <p className="font-semibold">
                          {sub.events?.title} — @{sub.profiles?.username}
                        </p>
                        {safeUrl && (
                          <a href={safeUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-orange-600 underline">
                            View Entry
                          </a>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await supabase.rpc('review_event_submission', {
                            p_submission_id: sub.id,
                            p_status: 'winner',
                            p_score: 98,
                            p_is_winner: true,
                          });
                          toast.success('Winner declared & XP awarded!');
                          queryClient.invalidateQueries({ queryKey: ['admin-event-subs'] });
                        }}
                        className="rounded-lg bg-orange-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-orange-600"
                      >
                        {sub.is_winner ? 'Winner Declared' : 'Declare Winner'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* PROJECTS */}
        {tab === 'projects' && (
          <div className="space-y-6">
            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
              <h2 className="text-base font-bold">Create Project Brief</h2>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  placeholder="Project title"
                  value={newProjectTitle}
                  onChange={(e) => setNewProjectTitle(e.target.value)}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
                <input
                  type="text"
                  placeholder="Short description"
                  value={newProjectDesc}
                  onChange={(e) => setNewProjectDesc(e.target.value)}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
                <input
                  type="number"
                  placeholder="XP Reward"
                  value={newProjectXp}
                  onChange={(e) => setNewProjectXp(Number(e.target.value))}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
              <button
                type="button"
                onClick={createProject}
                className="mt-3 rounded-lg bg-orange-500 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-600"
              >
                Create Project ({projects.length} total)
              </button>
            </div>

            <div className="space-y-3">
              {projectSubs.map((sub) => (
                <div key={sub.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 text-sm dark:border-slate-800 dark:bg-[#111827]">
                  <div>
                    <p className="font-semibold">
                      {sub.projects?.title} — @{sub.profiles?.username}
                    </p>
                    <p className="text-xs text-slate-500 capitalize">Status: {sub.status}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await supabase.rpc('review_project_submission', {
                          p_submission_id: sub.id,
                          p_status: 'approved',
                          p_score: 92,
                          p_feedback: 'Approved by Admin.',
                        });
                        toast.success('Project approved');
                        queryClient.invalidateQueries({ queryKey: ['admin-project-subs'] });
                      }}
                      className="rounded bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await supabase.rpc('review_project_submission', {
                          p_submission_id: sub.id,
                          p_status: 'rejected',
                          p_score: 40,
                          p_feedback: 'Needs revision.',
                        });
                        toast.info('Marked rejected');
                        queryClient.invalidateQueries({ queryKey: ['admin-project-subs'] });
                      }}
                      className="rounded bg-red-600 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* BADGES */}
        {tab === 'badges' && (
          <div className="space-y-6">
            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
              <h2 className="text-base font-bold">Create Badge</h2>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  placeholder="Badge name"
                  value={newBadgeName}
                  onChange={(e) => setNewBadgeName(e.target.value)}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
                <input
                  type="text"
                  placeholder="Description"
                  value={newBadgeDesc}
                  onChange={(e) => setNewBadgeDesc(e.target.value)}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
                <input
                  type="number"
                  placeholder="XP bonus"
                  value={newBadgeXp}
                  onChange={(e) => setNewBadgeXp(Number(e.target.value))}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
              <button
                type="button"
                onClick={createBadge}
                className="mt-3 rounded-lg bg-orange-500 px-4 py-2 text-xs font-semibold text-white"
              >
                Create Badge
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {badges.map((b) => (
                <div key={b.id} className="rounded-xl border border-slate-200 bg-white p-4 text-sm dark:border-slate-800 dark:bg-[#111827]">
                  <p className="font-semibold">{b.name}</p>
                  <p className="mt-1 text-xs text-slate-500">{b.description}</p>
                  <p className="mt-2 font-mono text-xs text-orange-600">+{b.xp_bonus} XP · {b.criteria_type}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ANNOUNCEMENTS */}
        {tab === 'announcements' && (
          <div className="space-y-6">
            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
              <h2 className="text-base font-bold">Broadcast Announcement</h2>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  placeholder="Title"
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  className="sm:col-span-2 rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
                <select
                  value={annRole}
                  onChange={(e) => setAnnRole(e.target.value as 'all' | 'student' | 'teacher')}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="all">Target: Everyone</option>
                  <option value="student">Target: Students</option>
                  <option value="teacher">Target: Teachers</option>
                </select>
              </div>
              <textarea
                rows={3}
                placeholder="Announcement body"
                value={annContent}
                onChange={(e) => setAnnContent(e.target.value)}
                className="mt-3 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
              <button
                type="button"
                onClick={async () => {
                  await supabase.from('announcements').insert({
                    title: annTitle,
                    content: annContent,
                    target_role: annRole,
                    author_id: user?.id,
                  });
                  toast.success('Announcement published');
                  setAnnTitle('');
                  setAnnContent('');
                  queryClient.invalidateQueries({ queryKey: ['announcements'] });
                }}
                className="mt-3 rounded-lg bg-orange-500 px-4 py-2 text-xs font-semibold text-white"
              >
                Publish
              </button>
            </div>
            <div className="space-y-2">
              {announcements.map((a) => (
                <div key={a.id} className="rounded-xl border border-slate-200 bg-white p-4 text-sm dark:border-slate-800 dark:bg-[#111827]">
                  <p className="font-semibold">{a.title} ({a.target_role})</p>
                  <p className="mt-1 text-slate-600 dark:text-slate-400">{a.content}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* FEEDBACK */}
        {tab === 'feedback' && (
          <div className="space-y-3">
            {feedbackList.map((f) => (
              <div key={f.id} className="rounded-xl border border-slate-200 bg-white p-5 text-sm dark:border-slate-800 dark:bg-[#111827]">
                <div className="flex items-center justify-between">
                  <p className="font-semibold">
                    {f.subject} — @{f.profiles?.username}
                  </p>
                  <select
                    value={f.status}
                    onChange={async (e) => {
                      await supabase
                        .from('feedback')
                        .update({ status: e.target.value })
                        .eq('id', f.id);
                      queryClient.invalidateQueries({ queryKey: ['admin-feedback'] });
                      toast.success('Feedback status updated');
                    }}
                    className="rounded border border-slate-200 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-900"
                  >
                    <option value="open">open</option>
                    <option value="in_review">in_review</option>
                    <option value="resolved">resolved</option>
                  </select>
                </div>
                <p className="mt-2 text-slate-600 dark:text-slate-300">{f.message}</p>
              </div>
            ))}
          </div>
        )}

        {/* SITE SETTINGS */}
        {tab === 'settings' && (
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4 max-w-2xl dark:border-slate-800 dark:bg-[#111827]">
            <h2 className="text-base font-bold">Platform Configuration</h2>
            <div>
              <label className="block text-sm font-medium">Site Name</label>
              <input
                type="text"
                value={siteName || siteSettings?.site_name || 'CODINGMEAL'}
                onChange={(e) => setSiteName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium">Default Lesson XP</label>
                <input
                  type="number"
                  value={defaultLessonXp ?? siteSettings?.default_lesson_xp ?? 25}
                  onChange={(e) => setDefaultLessonXp(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="block text-sm font-medium">Daily Login XP</label>
                <input
                  type="number"
                  value={dailyLoginXp ?? siteSettings?.daily_login_xp ?? 10}
                  onChange={(e) => setDailyLoginXp(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
            </div>
            <label className="inline-flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={maintenanceMode ?? siteSettings?.maintenance_mode ?? false}
                onChange={(e) => setMaintenanceMode(e.target.checked)}
                className="accent-orange-500"
              />
              <span>Maintenance Mode</span>
            </label>
            <div>
              <button
                type="button"
                onClick={saveSiteSettings}
                className="rounded-lg bg-orange-500 px-5 py-2 text-sm font-semibold text-white hover:bg-orange-600"
              >
                Save Platform Settings
              </button>
            </div>
          </div>
        )}

        {/* AUDIT LOGS */}
        {tab === 'audit' && (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Actor</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Target</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-4 py-3 font-mono tabular-nums">
                      {new Date(log.created_at).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">@{log.profiles?.username || 'system'}</td>
                    <td className="px-4 py-3 font-semibold">{log.action}</td>
                    <td className="px-4 py-3 font-mono">
                      {log.target_type}:{log.target_id.slice(0, 8)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Ban Confirmation */}
      <ConfirmDialog
        open={Boolean(confirmBan)}
        title={confirmBan?.banned ? 'Unban Account' : 'Suspend Account'}
        description={`Are you sure you want to ${confirmBan?.banned ? 'restore access for' : 'suspend'} @${confirmBan?.username}?`}
        confirmLabel={confirmBan?.banned ? 'Restore Account' : 'Suspend Account'}
        destructive={!confirmBan?.banned}
        loading={updateUserMutation.isPending}
        onConfirm={() =>
          confirmBan && updateUserMutation.mutate({ userId: confirmBan.id, banned: !confirmBan.banned })
        }
        onCancel={() => setConfirmBan(null)}
      />

      {/* Manual XP Adjustment Modal */}
      {xpAdjustUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
            <h3 className="text-base font-bold">Adjust XP for @{xpAdjustUser.username}</h3>
            <div className="mt-4 space-y-3">
              <input
                type="number"
                value={xpAmount}
                onChange={(e) => setXpAmount(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
              <input
                type="text"
                value={xpReason}
                onChange={(e) => setXpReason(e.target.value)}
                placeholder="Reason for adjustment"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setXpAdjustUser(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs dark:border-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => adjustXpMutation.mutate()}
                  className="rounded-lg bg-orange-500 px-4 py-2 text-xs font-semibold text-white"
                >
                  Apply XP Change
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
