import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen } from 'lucide-react';
import type { Course, Enrollment } from '../../types/database';
import { SafeImage } from '../common/SafeImage';
import { ProgressBar } from '../common/ProgressBar';

interface CourseCardProps {
  course: Course;
  enrollment?: Enrollment;
  onEnroll?: (courseId: string) => void;
  enrolling?: boolean;
}

export function CourseCard({ course, enrollment, onEnroll, enrolling }: CourseCardProps) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-[#111827] dark:hover:border-slate-700">
      <Link to={`/courses/${course.slug}`} className="relative block aspect-[4/3] overflow-hidden bg-slate-100 dark:bg-slate-900">
        <SafeImage
          src={course.thumbnail_url}
          alt={course.title}
          fallbackTitle={course.title}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
          <span>{course.subject}</span>
          <span aria-hidden="true">·</span>
          <span>{course.level}</span>
          <span aria-hidden="true">·</span>
          <span>{course.duration}</span>
        </div>

        <Link to={`/courses/${course.slug}`} className="mt-2 block">
          <h3 className="text-lg font-semibold leading-snug text-slate-900 transition-colors group-hover:text-orange-600 dark:text-slate-100 dark:group-hover:text-orange-400">
            {course.title}
          </h3>
        </Link>

        <p className="mt-2 line-clamp-2 flex-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          {course.description}
        </p>

        {enrollment && (
          <div className="mt-4">
            <ProgressBar value={enrollment.completion_percentage} label="Course Progress" height="sm" />
          </div>
        )}

        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800/80">
          <Link
            to={`/courses/${course.slug}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700 hover:text-orange-600 dark:text-slate-300 dark:hover:text-orange-400 whitespace-nowrap shrink-0"
          >
            <BookOpen className="h-4 w-4" />
            View Syllabus
          </Link>

          {enrollment ? (
            <Link
              to={`/courses/${course.slug}`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-orange-600 whitespace-nowrap shrink-0"
            >
              Continue
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : onEnroll ? (
            <button
              type="button"
              disabled={enrolling}
              onClick={() => onEnroll(course.id)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60 dark:bg-orange-500 dark:hover:bg-orange-600 whitespace-nowrap shrink-0"
            >
              {enrolling ? 'Enrolling...' : 'Enroll Free'}
            </button>
          ) : (
            <Link
              to={`/courses/${course.slug}`}
              className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:text-orange-700 dark:text-orange-400 whitespace-nowrap shrink-0"
            >
              Start Course
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
