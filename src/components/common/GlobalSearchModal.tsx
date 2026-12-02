import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  BookOpen,
  Calendar,
  Code2,
  Compass,
  ExternalLink,
  FolderGit2,
  Globe,
  MessageSquare,
  Search,
  X,
} from 'lucide-react';
import {
  fetchDiscussions,
  fetchEvents,
  fetchLearningPaths,
  fetchProjects,
  fetchPublishedCourses,
} from '../../services/api';
import { STARTER_LESSONS } from '../../data/starterCatalog';
import { PLAYGROUND_CHALLENGES } from '../../utils/playgroundChallenges';

type SearchCategory =
  | 'All'
  | 'Course'
  | 'Lesson'
  | 'Path'
  | 'Project'
  | 'Playground'
  | 'Event'
  | 'Discussion';

interface SearchResult {
  id: string;
  type: Exclude<SearchCategory, 'All'>;
  title: string;
  subtitle: string;
  to: string;
}

const CATEGORIES: { value: SearchCategory; label: string }[] = [
  { value: 'All', label: 'All' },
  { value: 'Course', label: 'Courses' },
  { value: 'Lesson', label: 'Lessons' },
  { value: 'Path', label: 'Paths' },
  { value: 'Project', label: 'Projects' },
  { value: 'Playground', label: 'Playground' },
  { value: 'Event', label: 'Events' },
  { value: 'Discussion', label: 'Community' },
];

export function GlobalSearchModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<SearchCategory>('All');

  const { data: courses = [] } = useQuery({
    queryKey: ['courses'],
    queryFn: fetchPublishedCourses,
    enabled: open,
    retry: false,
  });

  const { data: paths = [] } = useQuery({
    queryKey: ['learning-paths'],
    queryFn: fetchLearningPaths,
    enabled: open,
    retry: false,
  });

  const { data: projects = [] } = useQuery({
    queryKey: ['projects'],
    queryFn: fetchProjects,
    enabled: open,
    retry: false,
  });

  const { data: events = [] } = useQuery({
    queryKey: ['events'],
    queryFn: fetchEvents,
    enabled: open,
    retry: false,
  });

  const { data: discussions = [] } = useQuery({
    queryKey: ['global-search-discussions'],
    queryFn: async () => {
      try {
        return await fetchDiscussions();
      } catch {
        return [];
      }
    },
    enabled: open,
    retry: false,
  });

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const allItems = useMemo<SearchResult[]>(() => {
    const courseById = new Map(courses.map((c) => [c.id, c]));
    return [
      ...courses.map((c) => ({
        id: `course-${c.id}`,
        type: 'Course' as const,
        title: c.title,
        subtitle: `${c.subject} · ${c.level} · ${c.duration}`,
        to: `/courses/${c.slug}`,
      })),
      ...STARTER_LESSONS.map((l) => {
        const parent = courseById.get(l.course_id);
        return {
          id: `lesson-${l.id}`,
          type: 'Lesson' as const,
          title: l.title,
          subtitle: `${parent?.title || 'Beginner Course'} · +${l.points} XP`,
          to: parent ? `/learn/${parent.slug}/${l.slug}` : '/courses',
        };
      }),
      ...paths.map((p) => ({
        id: `path-${p.id}`,
        type: 'Path' as const,
        title: p.title,
        subtitle: `Learning Path · ${p.estimated_duration}`,
        to: `/paths/${p.slug}`,
      })),
      ...projects.map((p) => ({
        id: `proj-${p.id}`,
        type: 'Project' as const,
        title: p.title,
        subtitle: `Project Hub · ${p.difficulty} · +${p.xp_reward} XP`,
        to: '/projects',
      })),
      ...PLAYGROUND_CHALLENGES.map((ch) => ({
        id: `pg-${ch.id}`,
        type: 'Playground' as const,
        title: ch.title,
        subtitle: `Interactive ${ch.language.toUpperCase()} Challenge`,
        to: '/playground',
      })),
      ...events.map((e) => ({
        id: `evt-${e.id}`,
        type: 'Event' as const,
        title: e.title,
        subtitle: `${e.type} · ${e.mode}`,
        to: '/events',
      })),
      ...discussions.map((d) => ({
        id: `disc-${d.id}`,
        type: 'Discussion' as const,
        title: d.title,
        subtitle: `Community · ${d.category}`,
        to: '/community',
      })),
    ];
  }, [courses, paths, projects, events, discussions]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const scoped =
      category === 'All' ? allItems : allItems.filter((item) => item.type === category);

    if (!q) return scoped.slice(0, 8);
    return scoped
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.type.toLowerCase().includes(q)
      )
      .slice(0, 15);
  }, [allItems, query, category]);

  if (!open) return null;

  const trimmed = query.trim();
  const encodedQuery = encodeURIComponent(trimmed);

  const iconFor = (type: SearchResult['type']) => {
    switch (type) {
      case 'Course':
      case 'Lesson':
        return <BookOpen className="h-4 w-4 text-orange-500" />;
      case 'Path':
        return <Compass className="h-4 w-4 text-sky-500" />;
      case 'Project':
        return <FolderGit2 className="h-4 w-4 text-emerald-500" />;
      case 'Event':
        return <Calendar className="h-4 w-4 text-amber-500" />;
      case 'Playground':
        return <Code2 className="h-4 w-4 text-orange-500" />;
      case 'Discussion':
        return <MessageSquare className="h-4 w-4 text-slate-500" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/60 px-4 pt-16 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Global platform and developer search"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#111827]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (results[0]) {
              navigate(results[0].to);
              onClose();
            }
          }}
          className="flex items-center gap-3 border-b border-slate-200 px-4 py-3.5 dark:border-slate-800"
        >
          <Search className="h-4 w-4 text-orange-500 shrink-0" />
          <input
            autoFocus
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search courses, lessons, paths, projects, challenges, or global docs..."
            className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </form>

        {/* Scope Filters */}
        <div className="flex items-center gap-1.5 overflow-x-auto border-b border-slate-100 bg-slate-50/70 px-4 py-2 dark:border-slate-800 dark:bg-slate-900/40">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.value}
              type="button"
              onClick={() => setCategory(cat.value)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                category === cat.value
                  ? 'bg-orange-500 text-white'
                  : 'text-slate-600 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-slate-800'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Platform Results */}
        <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800/80">
          {results.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No matches found in CODINGMEAL for &ldquo;{query}&rdquo;. Try HTML, CSS, JavaScript, Python, Git, or SQL, or search developer docs below.
            </div>
          ) : (
            results.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  navigate(item.to);
                  onClose();
                }}
                className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800">
                    {iconFor(item.type)}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {item.title}
                    </p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {item.subtitle}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-medium text-slate-400 shrink-0">{item.type}</span>
              </button>
            ))
          )}
        </div>

        {/* Worldwide Developer Search Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Globe className="h-3.5 w-3.5 text-orange-500" />
            {trimmed ? `Search "${trimmed}" worldwide:` : 'Worldwide documentation & code search:'}
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <a
              href={
                trimmed
                  ? `https://developer.mozilla.org/en-US/search?q=${encodedQuery}`
                  : 'https://developer.mozilla.org/en-US/'
              }
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-orange-600 hover:underline dark:text-orange-400"
            >
              MDN Docs
              <ExternalLink className="h-3 w-3" />
            </a>
            <a
              href={
                trimmed
                  ? `https://docs.python.org/3/search.html?q=${encodedQuery}`
                  : 'https://docs.python.org/3/'
              }
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-slate-700 hover:text-orange-600 hover:underline dark:text-slate-300 dark:hover:text-orange-400"
            >
              Python Docs
              <ExternalLink className="h-3 w-3" />
            </a>
            <a
              href={
                trimmed
                  ? `https://github.com/search?q=${encodedQuery}&type=repositories`
                  : 'https://github.com/explore'
              }
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-slate-700 hover:text-orange-600 hover:underline dark:text-slate-300 dark:hover:text-orange-400"
            >
              GitHub
              <ExternalLink className="h-3 w-3" />
            </a>
            <a
              href={
                trimmed
                  ? `https://stackoverflow.com/search?q=${encodedQuery}`
                  : 'https://stackoverflow.com/questions'
              }
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-slate-700 hover:text-orange-600 hover:underline dark:text-slate-300 dark:hover:text-orange-400"
            >
              Stack Overflow
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
