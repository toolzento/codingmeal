import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ArrowDown, ArrowUp, Edit3, Plus, Trash2, Upload } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { fetchAllCoursesForStaff, fetchLessonsForCourse } from '../../services/api';
import { ConfirmDialog } from '../common/ConfirmDialog';
import type { Course, Lesson, QuizQuestion } from '../../types/database';

interface CourseLessonManagerProps {
  userId: string;
  isAdmin: boolean;
}

export function CourseLessonManager({ userId, isAdmin }: CourseLessonManagerProps) {
  const queryClient = useQueryClient();
  const [selectedCourseId, setSelectedCourseId] = useState<string>('');
  const [editingCourse, setEditingCourse] = useState<Partial<Course> | null>(null);
  const [editingLesson, setEditingLesson] = useState<Partial<Lesson> | null>(null);
  const [quizJson, setQuizJson] = useState<QuizQuestion[]>([]);
  const [deleteCourseTarget, setDeleteCourseTarget] = useState<Course | null>(null);

  const { data: courses = [] } = useQuery({
    queryKey: ['staff-courses'],
    queryFn: fetchAllCoursesForStaff,
  });

  const visibleCourses = isAdmin
    ? courses
    : courses.filter((c) => c.created_by === userId || c.created_by === null);

  const activeCourseId = selectedCourseId || visibleCourses[0]?.id || '';

  const { data: lessons = [] } = useQuery({
    queryKey: ['staff-lessons', activeCourseId],
    queryFn: () => fetchLessonsForCourse(activeCourseId),
    enabled: Boolean(activeCourseId),
  });

  const saveCourseMutation = useMutation({
    mutationFn: async (course: Partial<Course>) => {
      const slug =
        course.slug ||
        (course.title || 'course')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '');
      const payload = {
        title: course.title || 'Untitled Course',
        slug,
        description: course.description || '',
        subject: course.subject || 'General',
        level: course.level || 'Beginner',
        duration: course.duration || '2 hours',
        thumbnail_url: course.thumbnail_url || '',
        published: Boolean(course.published),
        featured: isAdmin ? Boolean(course.featured) : false,
        created_by: course.created_by || userId,
      };
      if (course.id) {
        const { error } = await supabase.from('courses').update(payload).eq('id', course.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('courses').insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success('Course saved');
      setEditingCourse(null);
      queryClient.invalidateQueries({ queryKey: ['staff-courses'] });
      queryClient.invalidateQueries({ queryKey: ['courses'] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteCourseMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('courses').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Course deleted');
      setDeleteCourseTarget(null);
      queryClient.invalidateQueries({ queryKey: ['staff-courses'] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const saveLessonMutation = useMutation({
    mutationFn: async (lesson: Partial<Lesson>) => {
      const slug =
        lesson.slug ||
        (lesson.title || 'lesson')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '');
      const payload = {
        course_id: activeCourseId,
        title: lesson.title || 'Untitled Lesson',
        slug,
        text_content: lesson.text_content || '',
        video_url: lesson.video_url || '',
        game_type: lesson.game_type || 'quiz',
        game_config: { questions: quizJson },
        order_index: lesson.order_index || lessons.length + 1,
        points: Number(lesson.points ?? 25),
        published: lesson.published ?? true,
      };
      if (lesson.id) {
        const { error } = await supabase.from('lessons').update(payload).eq('id', lesson.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('lessons').insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success('Lesson saved');
      setEditingLesson(null);
      queryClient.invalidateQueries({ queryKey: ['staff-lessons', activeCourseId] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const handleUploadThumbnail = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingCourse) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 3 * 1024 * 1024) {
      toast.error('Upload a JPG, PNG, or WEBP image under 3MB.');
      return;
    }
    const path = `courses/${Date.now()}-${file.name}`;
    const { error } = await supabase.storage.from('codingmeal-media').upload(path, file, { upsert: true });
    if (error) {
      toast.error(error.message);
      return;
    }
    const { data } = supabase.storage.from('codingmeal-media').getPublicUrl(path);
    setEditingCourse({ ...editingCourse, thumbnail_url: data.publicUrl });
    toast.success('Thumbnail uploaded');
  };

  const reorderLesson = async (lesson: Lesson, delta: number) => {
    const targetIdx = lessons.findIndex((l) => l.id === lesson.id) + delta;
    if (targetIdx < 0 || targetIdx >= lessons.length) return;
    const swap = lessons[targetIdx];
    await supabase.from('lessons').update({ order_index: swap.order_index }).eq('id', lesson.id);
    await supabase.from('lessons').update({ order_index: lesson.order_index }).eq('id', swap.id);
    queryClient.invalidateQueries({ queryKey: ['staff-lessons', activeCourseId] });
  };

  return (
    <div className="space-y-8">
      {/* Courses List */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Courses</h2>
          <button
            type="button"
            onClick={() =>
              setEditingCourse({
                title: '',
                slug: '',
                description: '',
                subject: 'JavaScript',
                level: 'Beginner',
                duration: '3 hours',
                published: true,
                featured: false,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-orange-600"
          >
            <Plus className="h-4 w-4" />
            New Course
          </button>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800">
                <th className="py-2.5 pr-4">Course</th>
                <th className="py-2.5 pr-4">Subject · Level</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {visibleCourses.map((c) => (
                <tr key={c.id} className={activeCourseId === c.id ? 'bg-orange-50/40 dark:bg-orange-950/15' : ''}>
                  <td className="py-3 pr-4 font-semibold">
                    <button
                      type="button"
                      onClick={() => setSelectedCourseId(c.id)}
                      className="text-left hover:text-orange-600"
                    >
                      {c.title}
                    </button>
                  </td>
                  <td className="py-3 pr-4 text-xs text-slate-500">
                    {c.subject} · {c.level}
                  </td>
                  <td className="py-3 pr-4 text-xs">
                    {c.published ? 'Published' : 'Draft'}
                    {c.featured && ' · Featured'}
                  </td>
                  <td className="py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingCourse(c)}
                        aria-label={`Edit ${c.title}`}
                        className="rounded p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteCourseTarget(c)}
                        aria-label={`Delete ${c.title}`}
                        className="rounded p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {editingCourse && (
          <div className="mt-6 space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-700 dark:bg-slate-900/60">
            <h3 className="text-sm font-bold">
              {editingCourse.id ? 'Edit Course' : 'Create Course'}
            </h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <input
                type="text"
                placeholder="Course Title"
                value={editingCourse.title || ''}
                onChange={(e) => setEditingCourse({ ...editingCourse, title: e.target.value })}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
              <input
                type="text"
                placeholder="Slug (optional auto-generated)"
                value={editingCourse.slug || ''}
                onChange={(e) => setEditingCourse({ ...editingCourse, slug: e.target.value })}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
              <input
                type="text"
                placeholder="Subject (e.g. HTML, Python)"
                value={editingCourse.subject || ''}
                onChange={(e) => setEditingCourse({ ...editingCourse, subject: e.target.value })}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
              <select
                value={editingCourse.level || 'Beginner'}
                onChange={(e) =>
                  setEditingCourse({
                    ...editingCourse,
                    level: e.target.value as Course['level'],
                  })
                }
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
              <input
                type="text"
                placeholder="Duration (e.g. 4 hours)"
                value={editingCourse.duration || ''}
                onChange={(e) => setEditingCourse({ ...editingCourse, duration: e.target.value })}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Thumbnail URL"
                  value={editingCourse.thumbnail_url || ''}
                  onChange={(e) =>
                    setEditingCourse({ ...editingCourse, thumbnail_url: e.target.value })
                  }
                  className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
                <label className="cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-800">
                  <Upload className="h-4 w-4" />
                  <input type="file" accept="image/*" onChange={handleUploadThumbnail} className="sr-only" />
                </label>
              </div>
            </div>
            <textarea
              rows={3}
              placeholder="Course description"
              value={editingCourse.description || ''}
              onChange={(e) => setEditingCourse({ ...editingCourse, description: e.target.value })}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
            <div className="flex flex-wrap items-center gap-6 text-sm">
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={Boolean(editingCourse.published)}
                  onChange={(e) =>
                    setEditingCourse({ ...editingCourse, published: e.target.checked })
                  }
                  className="accent-orange-500"
                />
                <span>Published</span>
              </label>
              {isAdmin && (
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={Boolean(editingCourse.featured)}
                    onChange={(e) =>
                      setEditingCourse({ ...editingCourse, featured: e.target.checked })
                    }
                    className="accent-orange-500"
                  />
                  <span>Featured on Home</span>
                </label>
              )}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => saveCourseMutation.mutate(editingCourse)}
                className="rounded-lg bg-orange-500 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-600"
              >
                Save Course
              </button>
              <button
                type="button"
                onClick={() => setEditingCourse(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium dark:border-slate-700"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Lessons & Quiz Builder for Selected Course */}
      {activeCourseId && (
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Lessons & Quizzes
              </h2>
              <p className="text-xs text-slate-500">
                Managing lessons for:{' '}
                <strong>{visibleCourses.find((c) => c.id === activeCourseId)?.title}</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingLesson({
                  title: '',
                  slug: '',
                  text_content: '### Lesson Introduction\n\nExplain the core concept clearly.',
                  video_url: '',
                  game_type: 'quiz',
                  points: 25,
                  published: true,
                });
                setQuizJson([
                  {
                    question: 'Sample check question?',
                    options: ['Option A', 'Option B', 'Option C'],
                    correctIndex: 0,
                    explanation: 'Explain why Option A is right.',
                  },
                ]);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-orange-500 dark:hover:bg-orange-600"
            >
              <Plus className="h-4 w-4" />
              Add Lesson
            </button>
          </div>

          <div className="mt-4 space-y-2">
            {lessons.map((l, idx) => (
              <div
                key={l.id}
                className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3 text-sm dark:border-slate-800"
              >
                <div>
                  <span className="font-mono text-xs text-slate-400 mr-2">#{idx + 1}</span>
                  <span className="font-semibold">{l.title}</span>
                  <span className="ml-2 text-xs text-slate-500 tabular-nums">
                    · {l.points} XP · {l.published ? 'Published' : 'Draft'}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => reorderLesson(l, -1)}
                    aria-label="Move lesson up"
                    className="rounded p-1 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => reorderLesson(l, 1)}
                    aria-label="Move lesson down"
                    className="rounded p-1 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingLesson(l);
                      setQuizJson(l.game_config?.questions || []);
                    }}
                    className="rounded p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {editingLesson && (
            <div className="mt-6 space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-700 dark:bg-slate-900/60">
              <h3 className="text-sm font-bold">
                {editingLesson.id ? 'Edit Lesson' : 'New Lesson'}
              </h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <input
                  type="text"
                  placeholder="Lesson Title"
                  value={editingLesson.title || ''}
                  onChange={(e) => setEditingLesson({ ...editingLesson, title: e.target.value })}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
                <input
                  type="number"
                  placeholder="XP Points"
                  value={editingLesson.points ?? 25}
                  onChange={(e) =>
                    setEditingLesson({ ...editingLesson, points: Number(e.target.value) })
                  }
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
                <input
                  type="url"
                  placeholder="Embed Video URL (optional)"
                  value={editingLesson.video_url || ''}
                  onChange={(e) => setEditingLesson({ ...editingLesson, video_url: e.target.value })}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>

              <textarea
                rows={5}
                placeholder="Lesson markdown content (supports ### Headings and ```code``` blocks)"
                value={editingLesson.text_content || ''}
                onChange={(e) => setEditingLesson({ ...editingLesson, text_content: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-900"
              />

              {/* Quiz Question Builder */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
                    Quiz Questions ({quizJson.length})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setQuizJson((q) => [
                        ...q,
                        { question: '', options: ['', '', ''], correctIndex: 0, explanation: '' },
                      ])
                    }
                    className="text-xs font-semibold text-orange-600 hover:underline"
                  >
                    + Add Question
                  </button>
                </div>
                {quizJson.map((q, qIdx) => (
                  <div key={qIdx} className="space-y-2 rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
                    <input
                      type="text"
                      placeholder={`Question ${qIdx + 1}`}
                      value={q.question}
                      onChange={(e) => {
                        const copy = [...quizJson];
                        copy[qIdx] = { ...q, question: e.target.value };
                        setQuizJson(copy);
                      }}
                      className="w-full rounded border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                    />
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      {q.options.map((opt, optIdx) => (
                        <input
                          key={optIdx}
                          type="text"
                          placeholder={`Option ${optIdx + 1}`}
                          value={opt}
                          onChange={(e) => {
                            const copy = [...quizJson];
                            const opts = [...q.options];
                            opts[optIdx] = e.target.value;
                            copy[qIdx] = { ...q, options: opts };
                            setQuizJson(copy);
                          }}
                          className="rounded border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                        />
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs">
                      <label className="flex items-center gap-1.5">
                        Correct index:
                        <select
                          value={q.correctIndex}
                          onChange={(e) => {
                            const copy = [...quizJson];
                            copy[qIdx] = { ...q, correctIndex: Number(e.target.value) };
                            setQuizJson(copy);
                          }}
                          className="rounded border border-slate-200 px-2 py-1 dark:border-slate-700 dark:bg-slate-950"
                        >
                          {q.options.map((_, i) => (
                            <option key={i} value={i}>
                              Option {i + 1}
                            </option>
                          ))}
                        </select>
                      </label>
                      <input
                        type="text"
                        placeholder="Explanation"
                        value={q.explanation || ''}
                        onChange={(e) => {
                          const copy = [...quizJson];
                          copy[qIdx] = { ...q, explanation: e.target.value };
                          setQuizJson(copy);
                        }}
                        className="flex-1 rounded border border-slate-200 px-2.5 py-1 dark:border-slate-700 dark:bg-slate-950"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => saveLessonMutation.mutate(editingLesson)}
                  className="rounded-lg bg-orange-500 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-600"
                >
                  Save Lesson
                </button>
                <button
                  type="button"
                  onClick={() => setEditingLesson(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium dark:border-slate-700"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      <ConfirmDialog
        open={Boolean(deleteCourseTarget)}
        title="Delete Course"
        description={`Are you sure you want to delete "${deleteCourseTarget?.title}" and all of its lessons? This cannot be undone.`}
        confirmLabel="Delete Course"
        destructive
        loading={deleteCourseMutation.isPending}
        onConfirm={() => deleteCourseTarget && deleteCourseMutation.mutate(deleteCourseTarget.id)}
        onCancel={() => setDeleteCourseTarget(null)}
      />
    </div>
  );
}
