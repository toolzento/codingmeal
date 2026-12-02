import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { ArrowBigUp, CheckCircle2, Flag, Megaphone, MessageSquare } from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { SkeletonLoader } from '../../components/common/SkeletonLoader';
import { useAuth } from '../../hooks/useAuth';
import {
  createDiscussion,
  createDiscussionComment,
  fetchAnnouncements,
  fetchDiscussionComments,
  fetchDiscussions,
  toggleDiscussionUpvote,
} from '../../services/api';
import { discussionSchema } from '../../schemas/validation';
import { supabase } from '../../lib/supabase';
import { formatRelativeDate } from '../../utils/gamification';
import type { Discussion } from '../../types/database';

type DiscussionValues = z.infer<typeof discussionSchema>;

export default function CommunityPage() {
  const { user, profile } = useAuth();
  const queryClient = useQueryClient();
  const [category, setCategory] = useState('All');
  const [activeDiscussion, setActiveDiscussion] = useState<Discussion | null>(null);
  const [commentText, setCommentText] = useState('');
  const [showForm, setShowForm] = useState(false);

  const { data: discussions = [], isLoading } = useQuery({
    queryKey: ['discussions'],
    queryFn: fetchDiscussions,
  });

  const { data: announcements = [] } = useQuery({
    queryKey: ['announcements'],
    queryFn: fetchAnnouncements,
  });

  const { data: comments = [] } = useQuery({
    queryKey: ['discussion-comments', activeDiscussion?.id],
    queryFn: () => fetchDiscussionComments(activeDiscussion!.id),
    enabled: Boolean(activeDiscussion?.id),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<DiscussionValues>({
    resolver: zodResolver(discussionSchema),
    defaultValues: { category: 'Question' },
  });

  const createMutation = useMutation({
    mutationFn: (values: DiscussionValues) =>
      createDiscussion({
        author_id: user!.id,
        title: values.title,
        category: values.category,
        content: values.content,
      }),
    onSuccess: () => {
      toast.success('Discussion posted');
      queryClient.invalidateQueries({ queryKey: ['discussions'] });
      reset();
      setShowForm(false);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const upvoteMutation = useMutation({
    mutationFn: toggleDiscussionUpvote,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['discussions'] }),
    onError: (err: Error) => toast.error(err.message),
  });

  const commentMutation = useMutation({
    mutationFn: () =>
      createDiscussionComment({
        discussion_id: activeDiscussion!.id,
        author_id: user!.id,
        content: commentText.trim(),
      }),
    onSuccess: () => {
      setCommentText('');
      queryClient.invalidateQueries({ queryKey: ['discussion-comments', activeDiscussion?.id] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const markHelpful = async (commentId: string) => {
    const { error } = await supabase
      .from('discussion_comments')
      .update({ is_helpful: true })
      .eq('id', commentId);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success('Marked as helpful answer');
    queryClient.invalidateQueries({ queryKey: ['discussion-comments', activeDiscussion?.id] });
  };

  const flagDiscussion = async (id: string) => {
    const { error } = await supabase.from('discussions').update({ is_flagged: true }).eq('id', id);
    if (error) toast.error(error.message);
    else toast.success('Reported for moderator review');
  };

  const filtered = discussions.filter((d) => category === 'All' || d.category === category);

  return (
    <PublicLayout>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Community' }]} />

        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-6 dark:border-slate-800">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Learning Community
            </h1>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              Ask coding questions, share project showcases, and learn alongside peers.
            </p>
          </div>
          {user ? (
            <button
              type="button"
              onClick={() => setShowForm((v) => !v)}
              className="rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600 whitespace-nowrap shrink-0"
            >
              {showForm ? 'Close Form' : 'Ask a Question'}
            </button>
          ) : (
            <Link
              to="/login"
              className="rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600 whitespace-nowrap shrink-0"
            >
              Sign in to Post
            </Link>
          )}
        </div>

        {/* Announcements */}
        {announcements.length > 0 && (
          <div className="mt-6 rounded-xl border border-orange-200 bg-orange-50/40 p-4 dark:border-orange-900/50 dark:bg-orange-950/15">
            <div className="flex items-start gap-3">
              <Megaphone className="mt-0.5 h-5 w-5 text-orange-500 shrink-0" />
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  {announcements[0].title}
                </h2>
                <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">
                  {announcements[0].content}
                </p>
              </div>
            </div>
          </div>
        )}

        {showForm && (
          <form
            onSubmit={handleSubmit((v) => createMutation.mutate(v))}
            className="mt-6 space-y-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium">Title</label>
                <input
                  type="text"
                  {...register('title')}
                  placeholder="How does CSS Grid auto-fit behave with minmax?"
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
                {errors.title && <p className="mt-1 text-xs text-red-600">{errors.title.message}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium">Category</label>
                <select
                  {...register('category')}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="Question">Question</option>
                  <option value="Showcase">Showcase</option>
                  <option value="Study Group">Study Group</option>
                  <option value="Career">Career</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium">Details</label>
              <textarea
                rows={4}
                {...register('content')}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
              {errors.content && <p className="mt-1 text-xs text-red-600">{errors.content.message}</p>}
            </div>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="rounded-lg bg-orange-500 px-5 py-2 text-sm font-semibold text-white hover:bg-orange-600"
            >
              Publish Post
            </button>
          </form>
        )}

        {/* Categories */}
        <div className="mt-6 flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1 w-fit dark:bg-slate-900">
          {['All', 'Question', 'Showcase', 'Study Group', 'Career'].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                category === cat
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-7">
            {isLoading ? (
              <SkeletonLoader rows={4} />
            ) : filtered.length === 0 ? (
              <div className="rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500 dark:border-slate-800">
                No discussions yet in this category. Start the conversation!
              </div>
            ) : (
              filtered.map((d) => (
                <div
                  key={d.id}
                  onClick={() => setActiveDiscussion(d)}
                  className={`cursor-pointer rounded-xl border p-5 transition-colors ${
                    activeDiscussion?.id === d.id
                      ? 'border-orange-400 bg-orange-50/30 dark:border-orange-500/50 dark:bg-orange-950/10'
                      : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-[#111827]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-orange-600 dark:text-orange-400">
                          {d.category}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>@{d.profiles?.username || 'learner'}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatRelativeDate(d.created_at)}</span>
                      </div>
                      <h3 className="mt-1.5 text-base font-semibold text-slate-900 dark:text-white">
                        {d.title}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-sm text-slate-600 dark:text-slate-400">
                        {d.content}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!user) return toast.error('Sign in to upvote');
                        upvoteMutation.mutate(d.id);
                      }}
                      className="flex flex-col items-center rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-orange-400 dark:border-slate-700 dark:text-slate-300 shrink-0"
                    >
                      <ArrowBigUp className="h-4 w-4 text-orange-500" />
                      <span className="tabular-nums">{d.upvotes}</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Thread Panel */}
          <div className="lg:col-span-5">
            {activeDiscussion ? (
              <div className="sticky top-20 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>{activeDiscussion.category}</span>
                  {user && (
                    <button
                      type="button"
                      onClick={() => flagDiscussion(activeDiscussion.id)}
                      className="inline-flex items-center gap-1 hover:text-red-500"
                    >
                      <Flag className="h-3.5 w-3.5" />
                      Report
                    </button>
                  )}
                </div>
                <h2 className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
                  {activeDiscussion.title}
                </h2>
                <p className="mt-2 whitespace-pre-line text-sm text-slate-700 dark:text-slate-300">
                  {activeDiscussion.content}
                </p>

                <div className="mt-6 border-t border-slate-200 pt-4 dark:border-slate-800">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Replies ({comments.length})
                  </h3>

                  <div className="mt-3 max-h-64 space-y-3 overflow-y-auto">
                    {comments.map((c) => (
                      <div
                        key={c.id}
                        className={`rounded-lg border p-3 text-sm ${
                          c.is_helpful
                            ? 'border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/50 dark:bg-emerald-950/20'
                            : 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/50'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs text-slate-500">
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            @{c.profiles?.username || 'learner'}
                          </span>
                          <div className="flex items-center gap-2">
                            {c.is_helpful && (
                              <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Helpful
                              </span>
                            )}
                            {!c.is_helpful &&
                              (profile?.id === activeDiscussion.author_id ||
                                profile?.role === 'teacher' ||
                                profile?.role === 'admin') && (
                                <button
                                  type="button"
                                  onClick={() => markHelpful(c.id)}
                                  className="text-xs font-medium text-orange-600 hover:underline"
                                >
                                  Mark Helpful
                                </button>
                              )}
                          </div>
                        </div>
                        <p className="mt-1.5 text-slate-700 dark:text-slate-300">{c.content}</p>
                      </div>
                    ))}
                  </div>

                  {user && (
                    <div className="mt-4 flex gap-2">
                      <input
                        type="text"
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                        placeholder="Write a helpful reply..."
                        className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                      />
                      <button
                        type="button"
                        disabled={!commentText.trim() || commentMutation.isPending}
                        onClick={() => commentMutation.mutate()}
                        className="rounded-lg bg-orange-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-orange-600 disabled:opacity-60"
                      >
                        Reply
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-10 text-center dark:border-slate-800 dark:bg-slate-900/40">
                <MessageSquare className="h-6 w-6 text-slate-400" />
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                  Select a discussion thread to read replies and participate.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
