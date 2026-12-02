import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Upload } from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../contexts/ThemeContext';
import { supabase } from '../../lib/supabase';
import { feedbackSchema, profileUpdateSchema } from '../../schemas/validation';
import { fetchUserSettings, submitFeedback, updateUserSettings } from '../../services/api';

type ProfileFormValues = z.infer<typeof profileUpdateSchema>;
type FeedbackFormValues = z.infer<typeof feedbackSchema>;

export default function SettingsPage() {
  const { user, profile, refreshProfile } = useAuth();
  const { theme, setTheme } = useTheme();
  const [uploading, setUploading] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [studyTarget, setStudyTarget] = useState(30);
  const [learningGoal, setLearningGoal] = useState('Build full-stack web applications');
  const [emailNotifs, setEmailNotifs] = useState(true);
  const [questReminders, setQuestReminders] = useState(true);
  const [languagePref, setLanguagePref] = useState('en');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileUpdateSchema),
  });

  const feedbackForm = useForm<FeedbackFormValues>({
    resolver: zodResolver(feedbackSchema),
    defaultValues: { category: 'general', subject: '', message: '' },
  });

  useEffect(() => {
    if (profile) {
      reset({
        name: profile.name,
        username: profile.username,
        bio: profile.bio || '',
        skills: (profile.skills || []).join(', '),
        leaderboard_opt_in: profile.leaderboard_opt_in,
        profile_public: profile.profile_public,
      });
    }
  }, [profile, reset]);

  useEffect(() => {
    if (!user?.id) return;
    fetchUserSettings(user.id).then((s) => {
      if (s) {
        setStudyTarget(s.daily_study_target_minutes);
        setLearningGoal(s.learning_goal || '');
        setEmailNotifs(s.email_notifications);
        setQuestReminders(s.quest_reminders);
        setLanguagePref(s.language || 'en');
      }
    });
  }, [user?.id]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('Please upload a JPG, PNG, or WEBP image.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Avatar image must be smaller than 2MB.');
      return;
    }
    setUploading(true);
    try {
      const ext = file.name.split('.').pop() || 'png';
      const path = `avatars/${user.id}-${Date.now()}.${ext}`;
      const { error: uploadErr } = await supabase.storage
        .from('codingmeal-media')
        .upload(path, file, { upsert: true });
      if (uploadErr) {
        toast.error(uploadErr.message);
        return;
      }
      const { data: urlData } = supabase.storage.from('codingmeal-media').getPublicUrl(path);
      const { error: profErr } = await supabase
        .from('profiles')
        .update({ avatar_url: urlData.publicUrl })
        .eq('id', user.id);
      if (profErr) throw profErr;
      await refreshProfile();
      toast.success('Avatar updated');
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const onSaveProfile = async (values: ProfileFormValues) => {
    if (!user) return;
    const skillsArray = values.skills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const { error } = await supabase
      .from('profiles')
      .update({
        name: values.name,
        username: values.username,
        bio: values.bio,
        skills: skillsArray,
        leaderboard_opt_in: values.leaderboard_opt_in,
        profile_public: values.profile_public,
      })
      .eq('id', user.id);

    if (error) {
      toast.error(error.message);
      return;
    }
    await refreshProfile();
    toast.success('Profile saved');
  };

  const handleSavePreferences = async () => {
    if (!user) return;
    try {
      await updateUserSettings(user.id, {
        theme,
        language: languagePref,
        email_notifications: emailNotifs,
        quest_reminders: questReminders,
        daily_study_target_minutes: studyTarget,
        learning_goal: learningGoal,
      });
      toast.success('Learning & notification preferences saved');
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const handlePasswordChange = async () => {
    if (newPassword.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) toast.error(error.message);
    else {
      toast.success('Password changed');
      setNewPassword('');
    }
  };

  const onSendFeedback = async (values: FeedbackFormValues) => {
    if (!user) return;
    await submitFeedback({
      user_id: user.id,
      category: values.category,
      subject: values.subject,
      message: values.message,
    });
    toast.success('Feedback submitted to the platform team');
    feedbackForm.reset();
  };

  return (
    <DashboardLayout title="Account & Settings">
      <div className="mx-auto max-w-4xl space-y-8">
        {/* Profile Settings */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Public Profile & Account</h2>

          <div className="mt-4 flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-orange-500/15 text-lg font-bold text-orange-600 dark:border-slate-700">
              {profile?.avatar_url ? (
                <img src={profile.avatar_url} alt="Avatar" className="h-full w-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                (profile?.name || 'CM').slice(0, 2).toUpperCase()
              )}
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">
              <Upload className="h-4 w-4 text-orange-500" />
              <span>{uploading ? 'Uploading...' : 'Upload Avatar (max 2MB)'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarUpload}
                className="sr-only"
              />
            </label>
          </div>

          <form onSubmit={handleSubmit(onSaveProfile)} className="mt-6 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium">Display Name</label>
                <input
                  type="text"
                  {...register('name')}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
                {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium">Username</label>
                <input
                  type="text"
                  {...register('username')}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
                {errors.username && <p className="mt-1 text-xs text-red-600">{errors.username.message}</p>}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium">Bio</label>
              <textarea
                rows={3}
                {...register('bio')}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
            </div>

            <div>
              <label className="block text-sm font-medium">Skills (comma separated)</label>
              <input
                type="text"
                {...register('skills')}
                placeholder="HTML, CSS, JavaScript, Python"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
            </div>

            <div className="flex flex-wrap gap-6 pt-2 text-sm">
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" {...register('profile_public')} className="accent-orange-500" />
                <span>Public developer profile</span>
              </label>
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" {...register('leaderboard_opt_in')} className="accent-orange-500" />
                <span>Participate in public leaderboard</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-lg bg-orange-500 px-5 py-2 text-sm font-semibold text-white hover:bg-orange-600"
            >
              Save Profile
            </button>
          </form>
        </section>

        {/* Preferences & Learning Targets */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Preferences & Learning Goals</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium">Color Theme</label>
              <select
                value={theme}
                onChange={(e) => setTheme(e.target.value as 'light' | 'dark')}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="light">Light Mode</option>
                <option value="dark">Dark Mode</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium">Language</label>
              <select
                value={languagePref}
                onChange={(e) => setLanguagePref(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="en">English</option>
                <option value="es">Spanish</option>
                <option value="fr">French</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium">Daily Study Target (minutes)</label>
              <input
                type="number"
                min={10}
                max={240}
                value={studyTarget}
                onChange={(e) => setStudyTarget(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
            </div>

            <div>
              <label className="block text-sm font-medium">Primary Learning Goal</label>
              <input
                type="text"
                value={learningGoal}
                onChange={(e) => setLearningGoal(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-6 text-sm">
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={emailNotifs}
                onChange={(e) => setEmailNotifs(e.target.checked)}
                className="accent-orange-500"
              />
              <span>Email notifications</span>
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={questReminders}
                onChange={(e) => setQuestReminders(e.target.checked)}
                className="accent-orange-500"
              />
              <span>Daily quest reminders</span>
            </label>
          </div>

          <button
            type="button"
            onClick={handleSavePreferences}
            className="mt-5 rounded-lg bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-orange-500 dark:hover:bg-orange-600"
          >
            Save Preferences
          </button>
        </section>

        {/* Security / Password */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Change Password</h2>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password (min 8 chars)"
              className="flex-1 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
            <button
              type="button"
              onClick={handlePasswordChange}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              Update Password
            </button>
          </div>
        </section>

        {/* Submit Feedback */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Send Platform Feedback</h2>
          <form onSubmit={feedbackForm.handleSubmit(onSendFeedback)} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-sm font-medium">Category</label>
                <select
                  {...feedbackForm.register('category')}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="general">General</option>
                  <option value="bug">Bug Report</option>
                  <option value="course_request">Course Request</option>
                  <option value="abuse_report">Safety Report</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium">Subject</label>
                <input
                  type="text"
                  {...feedbackForm.register('subject')}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium">Message</label>
              <textarea
                rows={3}
                {...feedbackForm.register('message')}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-orange-500 px-5 py-2 text-sm font-semibold text-white hover:bg-orange-600"
            >
              Submit Feedback
            </button>
          </form>
        </section>
      </div>
    </DashboardLayout>
  );
}
