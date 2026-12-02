-- CODINGMEAL Demo Curriculum & Seed Data
-- Clearly labeled demonstration catalog for courses, lessons, quizzes, paths, projects, badges, quests, and events.
-- Does NOT create fake registered users or fake live user statistics.

-- 1. Badges
INSERT INTO public.badges (name, slug, description, icon, criteria_type, criteria_value, xp_bonus) VALUES
  ('First Steps', 'first-steps', 'Complete your very first coding lesson on CODINGMEAL.', 'Footprints', 'lessons_completed', '1', 25),
  ('HTML Hero', 'html-hero', 'Complete 100% of the HTML5 Foundations course.', 'FileCode2', 'course_subject_HTML', '1', 50),
  ('CSS Master', 'css-master', 'Complete 100% of the Modern CSS Mastery course.', 'Palette', 'course_subject_CSS', '1', 50),
  ('JavaScript Explorer', 'javascript-explorer', 'Complete 100% of the JavaScript Explorer course.', 'Terminal', 'course_subject_JavaScript', '1', 75),
  ('Quiz Champion', 'quiz-champion', 'Score 90% or higher on 3 lesson quizzes.', 'Trophy', 'quiz_excellence', '3', 60),
  ('Project Builder', 'project-builder', 'Have your first real-world project approved by a teacher.', 'Hammer', 'projects_approved', '1', 100),
  ('Seven Day Streak', 'seven-day-streak', 'Maintain a 7-day daily learning streak.', 'Flame', 'streak_days', '7', 120),
  ('Coding Legend', 'coding-legend', 'Reach 2,000 total XP and achieve Legend status.', 'Crown', 'total_xp', '2000', 150)
ON CONFLICT (slug) DO NOTHING;

-- 2. Daily Quests & Weekly Missions
INSERT INTO public.daily_quests (title, description, quest_type, target_count, xp_reward, period_type, active) VALUES
  ('Daily Lesson Sprint', 'Complete 1 lesson today to keep momentum.', 'complete_lesson', 1, 20, 'daily', TRUE),
  ('Sharp Mind', 'Score at least 80% on any lesson quiz today.', 'quiz_80', 1, 30, 'daily', TRUE),
  ('Weekly Deep Dive', 'Finish 5 lessons across any course this week.', 'complete_lesson', 5, 100, 'weekly', TRUE),
  ('Weekly XP Target', 'Earn 150 XP through lessons or challenges this week.', 'earn_xp', 150, 75, 'weekly', TRUE)
ON CONFLICT DO NOTHING;

-- 3. Beginner Starter Courses
INSERT INTO public.courses (id, title, slug, description, subject, level, thumbnail_url, duration, learning_outcomes, published, featured)
VALUES
  (
    '11111111-1111-4111-8111-111111111101',
    'HTML Basics for Beginners',
    'html5-semantic-foundations',
    'Start from zero. Learn how web pages work using simple headings, paragraphs, links, images, and forms.',
    'HTML',
    'Beginner',
    '/src/assets/images/course_html_foundations_1796197362888.jpg',
    '2 hours',
    ARRAY['Write your very first HTML page from scratch', 'Add headings, paragraphs, links, and images', 'Create clean, beginner-friendly web forms'],
    TRUE,
    TRUE
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    'CSS Basics: Styling & Layouts',
    'modern-css-layout-mastery',
    'Make websites look clean and modern using easy colors, fonts, spacing, and Flexbox alignment.',
    'CSS',
    'Beginner',
    '/src/assets/images/course_css_mastery_1796197362933.jpg',
    '2.5 hours',
    ARRAY['Style text, colors, borders, and rounded cards', 'Understand padding, margin, and the CSS Box Model', 'Align navigation bars easily with Flexbox'],
    TRUE,
    TRUE
  ),
  (
    '11111111-1111-4111-8111-111111111103',
    'JavaScript Basics: Step by Step',
    'javascript-explorer',
    'Learn variables, simple conditions, loops, and button clicks to make your pages interactive.',
    'JavaScript',
    'Beginner',
    '/src/assets/images/course_js_explorer_1796197363267.jpg',
    '3 hours',
    ARRAY['Store text and numbers using let and const', 'Write easy reusable functions', 'Respond to button clicks on a web page'],
    TRUE,
    TRUE
  ),
  (
    '11111111-1111-4111-8111-111111111104',
    'Python Basics: Your First Code',
    'python-programming-data-logic',
    'Gentle introduction to Python syntax, printing messages, lists, loops, and simple functions.',
    'Python',
    'Beginner',
    '/src/assets/images/course_python_data_1796197363883.jpg',
    '3 hours',
    ARRAY['Print output and work with strings and numbers', 'Store items cleanly in Python lists', 'Write simple loops and helper functions'],
    TRUE,
    TRUE
  ),
  (
    '11111111-1111-4111-8111-111111111105',
    'Git & GitHub Basics',
    'git-github-basics',
    'Save your code safely, track changes with commits, and publish your projects on GitHub.',
    'Git',
    'Beginner',
    '/src/assets/images/hero_codingmeal_studio_1796197362058.jpg',
    '1.5 hours',
    ARRAY['Initialize a Git repository and save commits', 'Push code to GitHub cleanly', 'Work with branches without breaking main'],
    TRUE,
    FALSE
  ),
  (
    '11111111-1111-4111-8111-111111111106',
    'SQL Basics: Reading Data',
    'sql-basics-reading-data',
    'Learn how databases store tables and how to query them using simple SELECT, WHERE, and ORDER BY.',
    'SQL',
    'Beginner',
    '/src/assets/images/course_python_data_1796197363883.jpg',
    '2 hours',
    ARRAY['Understand rows, columns, and database tables', 'Read records with SELECT and filter with WHERE', 'Sort results cleanly with ORDER BY'],
    TRUE,
    FALSE
  )
ON CONFLICT (slug) DO NOTHING;

-- 4. Beginner Lessons & Quizzes
INSERT INTO public.lessons (course_id, title, slug, text_content, game_type, game_config, order_index, points, published) VALUES
  (
    '11111111-1111-4111-8111-111111111101',
    'Your First HTML Page',
    'your-first-html-page',
    E'### What is HTML?\n\nHTML stands for HyperText Markup Language. It gives every web page its structure using simple tags wrapped in angle brackets like `<h1>` and `<p>`.\n\n```html\n<h1>Hello, World!</h1>\n<p>This is my very first web page.</p>\n<button>Click Me</button>\n```',
    'quiz',
    '{"questions":[{"question":"Which HTML tag creates the largest main heading?","options":["<p>","<h1>","<h6>","<title>"],"correctIndex":1,"explanation":"<h1> defines the primary top-level heading visible on the page."},{"question":"Which tag is used for a regular paragraph of text?","options":["<para>","<text>","<p>","<div>"],"correctIndex":2,"explanation":"The <p> tag stands for paragraph."}]}'::jsonb,
    1,
    25,
    TRUE
  ),
  (
    '11111111-1111-4111-8111-111111111101',
    'Links, Images & Lists',
    'links-images-lists',
    E'### Connecting Pages and Media\n\nUse `<a href="...">` for links and `<img src="..." alt="..." />` for images.\n\n```html\n<a href="https://codingmeal.pages.dev">Visit CODINGMEAL</a>\n<ul>\n  <li>HTML</li>\n  <li>CSS</li>\n</ul>\n```',
    'quiz',
    '{"questions":[{"question":"Which attribute tells an <a> link where to go?","options":["src","href","alt","link"],"correctIndex":1,"explanation":"href specifies the destination URL of a link."}]}'::jsonb,
    2,
    25,
    TRUE
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    'Colors, Fonts & Basic Selectors',
    'colors-fonts-selectors',
    E'### Styling Elements with CSS\n\nCSS controls how HTML looks. Pick an element or class, then set properties like `color`, `background-color`, and `font-size`.',
    'quiz',
    '{"questions":[{"question":"Which CSS property changes the text color of an element?","options":["text-color","font-color","color","background-color"],"correctIndex":2,"explanation":"Use color to style foreground text."}]}'::jsonb,
    1,
    25,
    TRUE
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    'Easy Row Alignment with Flexbox',
    'flexbox-alignment-fundamentals',
    E'### Aligning Items in One Line\n\nAdd `display: flex` to line items up horizontally, then use `gap` and `align-items: center`.',
    'quiz',
    '{"questions":[{"question":"Which CSS declaration turns a container into a Flexbox layout?","options":["layout: flex","display: flex","position: flex","flex: true"],"correctIndex":1,"explanation":"display: flex enables Flexbox on the parent container."}]}'::jsonb,
    2,
    30,
    TRUE
  ),
  (
    '11111111-1111-4111-8111-111111111103',
    'Variables: let & const',
    'variables-let-const',
    E'### Storing Data in Memory\n\nUse `const` for values that stay the same, and `let` for values that change (like a score).',
    'quiz',
    '{"questions":[{"question":"Which keyword should you use when a variable value will NOT be reassigned?","options":["var","let","const","static"],"correctIndex":2,"explanation":"const prevents accidental reassignment and makes code clearer."}]}'::jsonb,
    1,
    25,
    TRUE
  ),
  (
    '11111111-1111-4111-8111-111111111104',
    'Printing & Variables in Python',
    'printing-variables-python',
    E'### Clean, Readable Syntax\n\nPython does not need semicolons or curly braces. Use `print()` to display output.',
    'quiz',
    '{"questions":[{"question":"Which built-in Python function displays text on the screen?","options":["echo()","console.log()","print()","write()"],"correctIndex":2,"explanation":"print() outputs values to the standard console."}]}'::jsonb,
    1,
    25,
    TRUE
  ),
  (
    '11111111-1111-4111-8111-111111111105',
    'First Commit & Push',
    'first-commit-and-push',
    E'### Saving Your Code History\n\nGit takes snapshots of your project called commits.\n\n```bash\ngit init\ngit add .\ngit commit -m "Initial project setup"\ngit push origin main\n```',
    'quiz',
    '{"questions":[{"question":"Which command saves staged changes into Git history?","options":["git save","git commit -m \"...\"","git upload","git store"],"correctIndex":1,"explanation":"git commit records your staged snapshot with a message."}]}'::jsonb,
    1,
    25,
    TRUE
  ),
  (
    '11111111-1111-4111-8111-111111111106',
    'SELECT & WHERE Basics',
    'select-where-basics',
    E'### Asking Questions to a Database\n\nUse `SELECT` to choose columns and `WHERE` to filter rows.\n\n```sql\nSELECT title, level FROM courses WHERE level = ''Beginner'';\n```',
    'quiz',
    '{"questions":[{"question":"Which SQL clause filters rows based on a condition?","options":["ORDER BY","WHERE","GROUP","FILTER"],"correctIndex":1,"explanation":"WHERE specifies the condition that rows must satisfy."}]}'::jsonb,
    1,
    25,
    TRUE
  )
ON CONFLICT (course_id, slug) DO NOTHING;

-- 5. Learning Paths
INSERT INTO public.learning_paths (id, title, slug, description, introduction, estimated_duration, skills_gained, project_milestone, certificate_title, published, order_index) VALUES
  (
    '22222222-2222-4222-8222-222222222201',
    'Frontend Developer',
    'frontend-developer',
    'Go from zero markup knowledge to building interactive, responsive web applications.',
    'This structured roadmap walks you through semantic HTML, modern responsive CSS layouts, and interactive JavaScript.',
    '4 weeks',
    ARRAY['Semantic HTML5', 'Flexbox & CSS Grid', 'Modern ES6+ JavaScript', 'DOM & Async APIs'],
    'Build and submit a responsive Personal Portfolio & Interactive Weather Dashboard.',
    'CODINGMEAL Certified Frontend Developer',
    TRUE,
    1
  ),
  (
    '22222222-2222-4222-8222-222222222202',
    'Python Developer',
    'python-developer',
    'Build strong programming fundamentals, data manipulation skills, and problem-solving speed.',
    'Designed for aspiring software engineers and analysts who want clean, idiomatic Python mastery.',
    '3 weeks',
    ARRAY['Python Syntax', 'Data Structures', 'Algorithms', 'Modular Architecture'],
    'Complete the CLI Task Manager & Data Analysis script project.',
    'CODINGMEAL Certified Python Developer',
    TRUE,
    2
  ),
  (
    '22222222-2222-4222-8222-222222222203',
    'Full Stack Developer',
    'full-stack-developer',
    'Combine frontend UI craftsmanship with backend APIs, relational databases, and deployment.',
    'Master end-to-end product engineering across HTML, CSS, JavaScript, and Python systems.',
    '8 weeks',
    ARRAY['UI Engineering', 'State Architecture', 'PostgreSQL & RLS', 'Production Deployment'],
    'Launch a full-stack application with authentication and database persistence.',
    'CODINGMEAL Certified Full Stack Engineer',
    TRUE,
    3
  )
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.learning_path_courses (learning_path_id, course_id, order_index, milestone_title) VALUES
  ('22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111101', 1, 'Milestone 1: Semantic Document Architecture'),
  ('22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111102', 2, 'Milestone 2: Responsive Visual Systems'),
  ('22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111103', 3, 'Milestone 3: Interactive Application Logic'),
  ('22222222-2222-4222-8222-222222222202', '11111111-1111-4111-8111-111111111104', 1, 'Milestone 1: Python Core & Data Structures'),
  ('22222222-2222-4222-8222-222222222203', '11111111-1111-4111-8111-111111111101', 1, 'Milestone 1: Web Foundations'),
  ('22222222-2222-4222-8222-222222222203', '11111111-1111-4111-8111-111111111103', 2, 'Milestone 2: Client & Async Engineering'),
  ('22222222-2222-4222-8222-222222222203', '11111111-1111-4111-8111-111111111104', 3, 'Milestone 3: Backend Logic & Data')
ON CONFLICT (learning_path_id, course_id) DO NOTHING;

-- 6. Demo Projects
INSERT INTO public.projects (title, slug, description, difficulty, required_skills, instructions, xp_reward, published) VALUES
  (
    '[Demo] Responsive Personal Portfolio',
    'personal-portfolio',
    'Design and deploy a clean developer portfolio showcasing your bio, skills, and project cards.',
    'Beginner',
    ARRAY['HTML5', 'CSS Grid', 'Responsive Design'],
    E'1. Create semantic header, about, projects, and contact sections.\n2. Use CSS Grid for the project showcase.\n3. Ensure mobile responsiveness and keyboard focus visibility.\n4. Submit your GitHub repository and live preview link.',
    100,
    TRUE
  ),
  (
    '[Demo] Interactive Scientific Calculator',
    'interactive-calculator',
    'Build a keyboard-accessible calculator supporting chained operations and calculation history.',
    'Beginner',
    ARRAY['HTML5', 'CSS Flexbox', 'JavaScript'],
    E'1. Implement addition, subtraction, multiplication, division, and clear.\n2. Support keyboard input (0-9, +, -, *, /, Enter, Escape).\n3. Display clean tabular numerals.',
    120,
    TRUE
  ),
  (
    '[Demo] Persistent Task & Habit Tracker',
    'todo-habit-app',
    'Create a clean task manager with filtering, completion streaks, and local persistence.',
    'Intermediate',
    ARRAY['JavaScript', 'DOM', 'LocalStorage'],
    E'1. Add, edit, toggle, and delete tasks.\n2. Filter by All, Active, and Completed.\n3. Persist state cleanly across reloads.',
    150,
    TRUE
  ),
  (
    '[Demo] Live Weather & Air Quality Dashboard',
    'weather-dashboard',
    'Fetch live meteorological forecasts and visualize hourly trends cleanly.',
    'Intermediate',
    ARRAY['JavaScript', 'Async/Await', 'REST APIs'],
    E'1. Integrate a public weather API.\n2. Show current conditions, 5-day outlook, and city search.\n3. Include loading and error states.',
    180,
    TRUE
  )
ON CONFLICT (slug) DO NOTHING;

-- 7. Demo Events
INSERT INTO public.events (title, slug, description, type, mode, banner_url, start_date, end_date, reward_points, published) VALUES
  (
    '[Demo] Winter Web Sprint 2026',
    'winter-web-sprint-2026',
    'Build an accessible micro-learning tool in 48 hours using HTML, CSS, and JavaScript.',
    'hackathon',
    'online',
    '/src/assets/images/event_hackathon_banner_1796197363734.jpg',
    NOW() - INTERVAL '2 days',
    NOW() + INTERVAL '12 days',
    250,
    TRUE
  ),
  (
    '[Demo] CSS Grid Architecture Challenge',
    'css-grid-architecture-challenge',
    'Recreate an editorial magazine layout using pure CSS Grid with zero JavaScript.',
    'challenge',
    'online',
    '/src/assets/images/course_css_mastery_1796197362933.jpg',
    NOW() + INTERVAL '5 days',
    NOW() + INTERVAL '19 days',
    150,
    TRUE
  ),
  (
    '[Demo] Autumn Python Algorithm Cup',
    'autumn-python-cup',
    'Timed algorithmic problem-solving contest covering graphs, strings, and dynamic programming.',
    'contest',
    'hybrid',
    '/src/assets/images/course_python_data_1796197363883.jpg',
    NOW() - INTERVAL '30 days',
    NOW() - INTERVAL '20 days',
    300,
    TRUE
  )
ON CONFLICT (slug) DO NOTHING;

-- 8. Demo Announcement
INSERT INTO public.announcements (title, content, target_role, pinned)
SELECT
  'Welcome to the CODINGMEAL Learning Platform',
  'Explore structured courses, earn daily streak XP, complete weekly missions, and share your projects in the Hub.',
  'all',
  TRUE
WHERE NOT EXISTS (SELECT 1 FROM public.announcements);
