import { Link } from 'react-router-dom';
import { PublicLayout } from '../../components/layout/PublicLayout';

export default function NotFoundPage() {
  return (
    <PublicLayout>
      <div className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-24 text-center">
        <p className="font-mono text-sm font-semibold text-orange-600 dark:text-orange-400">404</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Page not found
        </h1>
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
          The page you requested does not exist or may have been moved.
        </p>
        <div className="mt-6 flex gap-3">
          <Link
            to="/"
            className="rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-600"
          >
            Back to Home
          </Link>
          <Link
            to="/courses"
            className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Browse Courses
          </Link>
        </div>
      </div>
    </PublicLayout>
  );
}
