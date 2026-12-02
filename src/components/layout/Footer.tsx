import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#0B0F17]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div>
            <Link
              to="/"
              className="font-display text-lg font-extrabold tracking-tight text-slate-900 dark:text-white"
            >
              CODING<span className="text-orange-500">MEAL</span>
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Learn. Practice. Earn. Grow. Structured coding courses, interactive labs, career paths, and developer projects.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Learn</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li><Link to="/courses" className="hover:text-orange-600 dark:hover:text-orange-400">Course Catalog</Link></li>
              <li><Link to="/paths" className="hover:text-orange-600 dark:hover:text-orange-400">Learning Paths</Link></li>
              <li><Link to="/playground" className="hover:text-orange-600 dark:hover:text-orange-400">Coding Playground</Link></li>
              <li><Link to="/projects" className="hover:text-orange-600 dark:hover:text-orange-400">Project Hub</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Community</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li><Link to="/events" className="hover:text-orange-600 dark:hover:text-orange-400">Events & Hackathons</Link></li>
              <li><Link to="/leaderboard" className="hover:text-orange-600 dark:hover:text-orange-400">Leaderboard</Link></li>
              <li><Link to="/community" className="hover:text-orange-600 dark:hover:text-orange-400">Discussions</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Account</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li><Link to="/dashboard" className="hover:text-orange-600 dark:hover:text-orange-400">Student Dashboard</Link></li>
              <li><Link to="/login" className="hover:text-orange-600 dark:hover:text-orange-400">Sign In</Link></li>
              <li><Link to="/register" className="hover:text-orange-600 dark:hover:text-orange-400">Create Account</Link></li>
              <li><Link to="/settings" className="hover:text-orange-600 dark:hover:text-orange-400">Account Settings</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row dark:border-slate-800 dark:text-slate-400">
          <p>&copy; {new Date().getFullYear()} CODINGMEAL. All rights reserved.</p>
          <p>Built for structured software engineering education.</p>
        </div>
      </div>
    </footer>
  );
}
