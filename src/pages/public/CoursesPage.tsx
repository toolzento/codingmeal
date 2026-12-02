import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { CourseCard } from '../../components/courses/CourseCard';
import { SearchBar } from '../../components/common/SearchBar';
import { SkeletonLoader } from '../../components/common/SkeletonLoader';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { useDebounce } from '../../hooks/useDebounce';
import { useAuth } from '../../hooks/useAuth';
import { enrollInCourse, fetchPublishedCourses, fetchUserEnrollments } from '../../services/api';

export default function CoursesPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [subject, setSubject] = useState('All');
  const [difficulty, setDifficulty] = useState('All');
  const [sortBy, setSortBy] = useState<'featured' | 'newest'>('featured');
  const debouncedSearch = useDebounce(search, 250);

  const {
    data: courses = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['courses'],
    queryFn: fetchPublishedCourses,
  });

  const { data: enrollments = [] } = useQuery({
    queryKey: ['enrollments', user?.id],
    queryFn: () => fetchUserEnrollments(user!.id),
    enabled: Boolean(user?.id),
  });

  const enrollMutation = useMutation({
    mutationFn: (courseId: string) => enrollInCourse(user!.id, courseId),
    onSuccess: () => {
      toast.success('Enrolled in course');
      queryClient.invalidateQueries({ queryKey: ['enrollments', user?.id] });
    },
    onError: (err: Error) => toast.error(err.message || 'Enrollment failed'),
  });

  const subjects = useMemo(() => {
    const unique = Array.from(new Set(courses.map((c) => c.subject)));
    return ['All', ...unique];
  }, [courses]);

  const filtered = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return courses
      .filter((c) => {
        if (subject !== 'All' && c.subject !== subject) return false;
        if (difficulty !== 'All' && c.level !== difficulty) return false;
        if (
          q &&
          !c.title.toLowerCase().includes(q) &&
          !c.description.toLowerCase().includes(q) &&
          !c.subject.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'newest') {
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        }
        return Number(b.featured) - Number(a.featured);
      });
  }, [courses, debouncedSearch, subject, difficulty, sortBy]);

  const handleEnroll = (courseId: string) => {
    if (!user) {
      navigate('/login');
      return;
    }
    enrollMutation.mutate(courseId);
  };

  return (
    <PublicLayout>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Courses' }]} />

        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end dark:border-slate-800">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Course Catalog
            </h1>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              Structured interactive coding courses designed for practical mastery.
            </p>
          </div>
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search courses by topic or title..."
            className="w-full md:w-80"
          />
        </div>

        {/* Filters */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
              {subjects.map((sub) => (
                <button
                  key={sub}
                  type="button"
                  onClick={() => setSubject(sub)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    subject === sub
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {sub}
                </button>
              ))}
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

          <select
            aria-label="Sort courses"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'featured' | 'newest')}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <option value="featured">Sort by Featured</option>
            <option value="newest">Sort by Newest</option>
          </select>
        </div>

        <div className="mt-8">
          {isLoading ? (
            <SkeletonLoader rows={4} />
          ) : isError ? (
            <ErrorState message={(error as Error)?.message || 'Failed to fetch courses.'} onRetry={() => refetch()} />
          ) : filtered.length === 0 ? (
            <EmptyState
              title="No matching courses"
              description="Try clearing your search or adjusting the difficulty filter."
              actionLabel="Reset Filters"
              onAction={() => {
                setSearch('');
                setSubject('All');
                setDifficulty('All');
              }}
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filtered.map((course) => (
                <CourseCard
                  key={course.id}
                  course={course}
                  enrollment={enrollments.find((e) => e.course_id === course.id)}
                  onEnroll={handleEnroll}
                  enrolling={enrollMutation.isPending}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </PublicLayout>
  );
}
