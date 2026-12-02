# CODINGMEAL — Learn. Practice. Earn. Grow.

A full-stack coding education platform built with **React, TypeScript, Vite, Tailwind CSS, TanStack Query, and Supabase (PostgreSQL, Auth, Storage, Realtime, RLS, and RPCs)**.

## Features

- **Role-Based Authentication & Security**: Student, Teacher, and Admin roles enforced via Supabase Row Level Security (`RLS`) and `SECURITY DEFINER` PostgreSQL RPCs. Initial admin role is automatically assigned to `sahil.hussain.div@gmail.com` on registration.
- **Structured Courses & Interactive Learning Player**: Syllabus progression, Markdown + video lessons, server-graded MCQ quizzes with explanations, bookmarks, and automated course completion calculation.
- **Career Learning Paths**: Visual roadmaps linking ordered courses, project capstones, and certification milestones.
- **Interactive Coding Playground**: Sandboxed browser execution for HTML, CSS, and JavaScript, plus isolated Python runner integration (`VITE_PYTHON_RUNNER_URL`).
- **Project Hub & Coding Competitions**: Submit GitHub/demo URLs for teacher evaluation, earn XP, and showcase approved work on GitHub-inspired public developer profiles.
- **Gamification & Voluntary Leaderboards**: 6-tier XP leveling system, daily streaks, daily quests, weekly missions, automatic badge unlocks, and Weekly / Monthly / All-Time leaderboards with opt-in control.
- **Teacher Studio & Admin Panel**: Course/lesson/quiz builders, project/event grading, user & role management, manual XP adjustments, platform settings, feedback triage, and immutable audit logs.

## Setup & Local Development

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure Supabase Database**
   Open your Supabase project's **SQL Editor** and run the SQL scripts in order:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_rls_and_rpcs.sql`
   - `supabase/seed.sql` (adds clearly labeled demo courses, lessons, quizzes, paths, projects, badges, quests, and events)

3. **Configure Environment Variables**
   Copy `.env.example` to `.env` and confirm values:
   ```env
   VITE_SUPABASE_URL="https://gumrigyvattnbpojgazf.supabase.co"
   VITE_SUPABASE_ANON_KEY="sb_publishable_1rXIiNQG5Xkg2bcw0hbJzw_qJdLe1xe"
   VITE_INITIAL_ADMIN_EMAIL="sahil.hussain.div@gmail.com"
   ```

4. **Run Locally**
   ```bash
   npm run dev
   ```

## Testing & Verification

Run TypeScript typechecking, unit tests, and production build:
```bash
npm run lint
npm test
npm run build
```

## Cloudflare Pages Deployment

1. Push the repository to GitHub.
2. Connect the repository in **Cloudflare Pages**.
3. Set Build Command to `npm run build` and Build Output Directory to `dist`.
4. Add environment variables (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_INITIAL_ADMIN_EMAIL`) in Cloudflare Pages Settings.
5. `public/_redirects` (`/* /index.html 200`) automatically handles SPA client-side routing fallback.
