import type { Course, LearningPath, LearningPathCourse, Lesson, Project } from '../types/database';

export const STARTER_COURSES: Course[] = [
  {
    id: '11111111-1111-4111-8111-111111111101',
    title: 'HTML Basics for Beginners',
    slug: 'html5-semantic-foundations',
    description:
      'Start from zero. Learn how web pages work using simple headings, paragraphs, links, images, and forms.',
    subject: 'HTML',
    level: 'Beginner',
    thumbnail_url: '/src/assets/images/course_html_foundations_1796197362888.jpg',
    duration: '2 hours',
    learning_outcomes: [
      'Write your very first HTML page from scratch',
      'Add headings, paragraphs, links, and images',
      'Create clean, beginner-friendly web forms',
    ],
    published: true,
    featured: true,
    created_by: null,
    created_at: '2026-01-10T10:00:00Z',
    updated_at: '2026-01-10T10:00:00Z',
  },
  {
    id: '11111111-1111-4111-8111-111111111102',
    title: 'CSS Basics: Styling & Layouts',
    slug: 'modern-css-layout-mastery',
    description:
      'Make websites look clean and modern using easy colors, fonts, spacing, and Flexbox alignment.',
    subject: 'CSS',
    level: 'Beginner',
    thumbnail_url: '/src/assets/images/course_css_mastery_1796197362933.jpg',
    duration: '2.5 hours',
    learning_outcomes: [
      'Style text, colors, borders, and rounded cards',
      'Understand padding, margin, and the CSS Box Model',
      'Align navigation bars easily with Flexbox',
    ],
    published: true,
    featured: true,
    created_by: null,
    created_at: '2026-01-12T10:00:00Z',
    updated_at: '2026-01-12T10:00:00Z',
  },
  {
    id: '11111111-1111-4111-8111-111111111103',
    title: 'JavaScript Basics: Step by Step',
    slug: 'javascript-explorer',
    description:
      'Learn variables, simple conditions, loops, and button clicks to make your pages interactive.',
    subject: 'JavaScript',
    level: 'Beginner',
    thumbnail_url: '/src/assets/images/course_js_explorer_1796197363267.jpg',
    duration: '3 hours',
    learning_outcomes: [
      'Store text and numbers using let and const',
      'Write easy reusable functions',
      'Respond to button clicks on a web page',
    ],
    published: true,
    featured: true,
    created_by: null,
    created_at: '2026-01-14T10:00:00Z',
    updated_at: '2026-01-14T10:00:00Z',
  },
  {
    id: '11111111-1111-4111-8111-111111111104',
    title: 'Python Basics: Your First Code',
    slug: 'python-programming-data-logic',
    description:
      'Gentle introduction to Python syntax, printing messages, lists, loops, and simple functions.',
    subject: 'Python',
    level: 'Beginner',
    thumbnail_url: '/src/assets/images/course_python_data_1796197363883.jpg',
    duration: '3 hours',
    learning_outcomes: [
      'Print output and work with strings and numbers',
      'Store items cleanly in Python lists',
      'Write simple loops and helper functions',
    ],
    published: true,
    featured: true,
    created_by: null,
    created_at: '2026-01-16T10:00:00Z',
    updated_at: '2026-01-16T10:00:00Z',
  },
  {
    id: '11111111-1111-4111-8111-111111111105',
    title: 'Git & GitHub Basics',
    slug: 'git-github-basics',
    description:
      'Save your code safely, track changes with commits, and publish your projects on GitHub.',
    subject: 'Git',
    level: 'Beginner',
    thumbnail_url: '/src/assets/images/hero_codingmeal_studio_1796197362058.jpg',
    duration: '1.5 hours',
    learning_outcomes: [
      'Initialize a Git repository and save commits',
      'Push code to GitHub cleanly',
      'Work with branches without breaking main',
    ],
    published: true,
    featured: false,
    created_by: null,
    created_at: '2026-01-18T10:00:00Z',
    updated_at: '2026-01-18T10:00:00Z',
  },
  {
    id: '11111111-1111-4111-8111-111111111106',
    title: 'SQL Basics: Reading Data',
    slug: 'sql-basics-reading-data',
    description:
      'Learn how databases store tables and how to query them using simple SELECT, WHERE, and ORDER BY.',
    subject: 'SQL',
    level: 'Beginner',
    thumbnail_url: '/src/assets/images/course_python_data_1796197363883.jpg',
    duration: '2 hours',
    learning_outcomes: [
      'Understand rows, columns, and database tables',
      'Read records with SELECT and filter with WHERE',
      'Sort results cleanly with ORDER BY',
    ],
    published: true,
    featured: false,
    created_by: null,
    created_at: '2026-01-20T10:00:00Z',
    updated_at: '2026-01-20T10:00:00Z',
  },
];

export const STARTER_LESSONS: Lesson[] = [
  // HTML Basics
  {
    id: 'aaaa1111-0001-4000-8000-000000000001',
    course_id: '11111111-1111-4111-8111-111111111101',
    title: 'Your First HTML Page',
    slug: 'your-first-html-page',
    text_content: `### What is HTML?

HTML stands for HyperText Markup Language. It gives every web page its structure using simple tags wrapped in angle brackets like \`<h1>\` and \`<p>\`.

- \`<h1>\` creates a main page heading
- \`<p>\` creates a normal text paragraph
- \`<button>\` creates a clickable button

\`\`\`html
<h1>Hello, World!</h1>
<p>This is my very first web page.</p>
<button>Click Me</button>
\`\`\``,
    video_url: '',
    game_type: 'quiz',
    game_config: {
      questions: [
        {
          question: 'Which HTML tag creates the largest main heading?',
          options: ['<p>', '<h1>', '<h6>', '<title>'],
          correctIndex: 1,
          explanation: '<h1> defines the primary top-level heading visible on the page.',
        },
        {
          question: 'Which tag is used for a regular paragraph of text?',
          options: ['<para>', '<text>', '<p>', '<div>'],
          correctIndex: 2,
          explanation: 'The <p> tag stands for paragraph.',
        },
      ],
    },
    order_index: 1,
    points: 25,
    published: true,
    created_at: '2026-01-10T10:00:00Z',
  },
  {
    id: 'aaaa1111-0001-4000-8000-000000000002',
    course_id: '11111111-1111-4111-8111-111111111101',
    title: 'Links, Images & Lists',
    slug: 'links-images-lists',
    text_content: `### Connecting Pages and Media

Use \`<a href="...">\` for links and \`<img src="..." alt="..." />\` for images. Always include descriptive \`alt\` text so everyone understands the image.

\`\`\`html
<a href="https://codingmeal.pages.dev">Visit CODINGMEAL</a>
<ul>
  <li>HTML</li>
  <li>CSS</li>
  <li>JavaScript</li>
</ul>
\`\`\``,
    video_url: '',
    game_type: 'quiz',
    game_config: {
      questions: [
        {
          question: 'Which attribute tells an <a> link where to go?',
          options: ['src', 'href', 'alt', 'link'],
          correctIndex: 1,
          explanation: 'href specifies the destination URL of a link.',
        },
      ],
    },
    order_index: 2,
    points: 25,
    published: true,
    created_at: '2026-01-10T10:00:00Z',
  },
  {
    id: 'aaaa1111-0001-4000-8000-000000000003',
    course_id: '11111111-1111-4111-8111-111111111101',
    title: 'Simple Forms & Inputs',
    slug: 'simple-forms-inputs',
    text_content: `### Collecting User Input

Forms let learners sign up, search, or send messages. Pair every \`<input>\` with a clear \`<label>\`.

\`\`\`html
<form>
  <label for="name">Your Name</label>
  <input id="name" type="text" placeholder="Ada" required />
  <button type="submit">Save</button>
</form>
\`\`\``,
    video_url: '',
    game_type: 'quiz',
    game_config: {
      questions: [
        {
          question: 'Which attribute makes an input field mandatory before submitting?',
          options: ['needed', 'required', 'must', 'validate'],
          correctIndex: 1,
          explanation: 'Adding required prevents empty form submission.',
        },
      ],
    },
    order_index: 3,
    points: 30,
    published: true,
    created_at: '2026-01-10T10:00:00Z',
  },

  // CSS Basics
  {
    id: 'aaaa1111-0002-4000-8000-000000000001',
    course_id: '11111111-1111-4111-8111-111111111102',
    title: 'Colors, Fonts & Basic Selectors',
    slug: 'colors-fonts-selectors',
    text_content: `### Styling Elements with CSS

CSS controls how HTML looks. Pick an element or class, then set properties like \`color\`, \`background-color\`, and \`font-size\`.

\`\`\`css
.card {
  background-color: #ffffff;
  color: #0f172a;
  font-size: 16px;
}
\`\`\``,
    video_url: '',
    game_type: 'quiz',
    game_config: {
      questions: [
        {
          question: 'Which CSS property changes the text color of an element?',
          options: ['text-color', 'font-color', 'color', 'background-color'],
          correctIndex: 2,
          explanation: 'Use color to style foreground text.',
        },
      ],
    },
    order_index: 1,
    points: 25,
    published: true,
    created_at: '2026-01-12T10:00:00Z',
  },
  {
    id: 'aaaa1111-0002-4000-8000-000000000002',
    course_id: '11111111-1111-4111-8111-111111111102',
    title: 'Spacing: Padding & Margin',
    slug: 'padding-and-margin',
    text_content: `### Inside vs Outside Space

- \`padding\` adds breathing room **inside** a card border.
- \`margin\` adds space **outside** between separate cards.

\`\`\`css
.box {
  padding: 20px;
  margin-bottom: 16px;
  border-radius: 12px;
}
\`\`\``,
    video_url: '',
    game_type: 'quiz',
    game_config: {
      questions: [
        {
          question: 'Which property adds space INSIDE an element around its text?',
          options: ['margin', 'padding', 'gap', 'border'],
          correctIndex: 1,
          explanation: 'Padding sits between the content and the element border.',
        },
      ],
    },
    order_index: 2,
    points: 25,
    published: true,
    created_at: '2026-01-12T10:00:00Z',
  },
  {
    id: 'aaaa1111-0002-4000-8000-000000000003',
    course_id: '11111111-1111-4111-8111-111111111102',
    title: 'Easy Row Alignment with Flexbox',
    slug: 'flexbox-alignment-fundamentals',
    text_content: `### Aligning Items in One Line

Add \`display: flex\` to line items up horizontally, then use \`gap\` and \`align-items: center\`.

\`\`\`css
.nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}
\`\`\``,
    video_url: '',
    game_type: 'quiz',
    game_config: {
      questions: [
        {
          question: 'Which CSS declaration turns a container into a Flexbox layout?',
          options: ['layout: flex', 'display: flex', 'position: flex', 'flex: true'],
          correctIndex: 1,
          explanation: 'display: flex enables Flexbox on the parent container.',
        },
      ],
    },
    order_index: 3,
    points: 30,
    published: true,
    created_at: '2026-01-12T10:00:00Z',
  },

  // JavaScript Basics
  {
    id: 'aaaa1111-0003-4000-8000-000000000001',
    course_id: '11111111-1111-4111-8111-111111111103',
    title: 'Variables: let & const',
    slug: 'variables-let-const',
    text_content: `### Storing Data in Memory

Use \`const\` for values that stay the same, and \`let\` for values that change (like a score).

\`\`\`js
const siteName = "CODINGMEAL";
let xp = 0;
xp = xp + 25;
console.log(siteName, xp);
\`\`\``,
    video_url: '',
    game_type: 'quiz',
    game_config: {
      questions: [
        {
          question: 'Which keyword should you use when a variable value will NOT be reassigned?',
          options: ['var', 'let', 'const', 'static'],
          correctIndex: 2,
          explanation: 'const prevents accidental reassignment and makes code clearer.',
        },
      ],
    },
    order_index: 1,
    points: 25,
    published: true,
    created_at: '2026-01-14T10:00:00Z',
  },
  {
    id: 'aaaa1111-0003-4000-8000-000000000002',
    course_id: '11111111-1111-4111-8111-111111111103',
    title: 'Writing Simple Functions',
    slug: 'writing-simple-functions',
    text_content: `### Reusable Blocks of Code

Functions take inputs (parameters), run logic, and return a result.

\`\`\`js
function greet(name) {
  return "Welcome, " + name + "!";
}

console.log(greet("Sara"));
\`\`\``,
    video_url: '',
    game_type: 'quiz',
    game_config: {
      questions: [
        {
          question: 'What keyword sends a value back from a function?',
          options: ['send', 'output', 'return', 'break'],
          correctIndex: 2,
          explanation: 'return outputs a value from the function call.',
        },
      ],
    },
    order_index: 2,
    points: 30,
    published: true,
    created_at: '2026-01-14T10:00:00Z',
  },

  // Python Basics
  {
    id: 'aaaa1111-0004-4000-8000-000000000001',
    course_id: '11111111-1111-4111-8111-111111111104',
    title: 'Printing & Variables in Python',
    slug: 'printing-variables-python',
    text_content: `### Clean, Readable Syntax

Python does not need semicolons or curly braces. Use \`print()\` to display output.

\`\`\`python
learner = "Ali"
lessons_done = 3
print("Keep going,", learner)
print("Total XP:", lessons_done * 25)
\`\`\``,
    video_url: '',
    game_type: 'quiz',
    game_config: {
      questions: [
        {
          question: 'Which built-in Python function displays text on the screen?',
          options: ['echo()', 'console.log()', 'print()', 'write()'],
          correctIndex: 2,
          explanation: 'print() outputs values to the standard console.',
        },
      ],
    },
    order_index: 1,
    points: 25,
    published: true,
    created_at: '2026-01-16T10:00:00Z',
  },
  {
    id: 'aaaa1111-0004-4000-8000-000000000002',
    course_id: '11111111-1111-4111-8111-111111111104',
    title: 'Lists & Simple Loops',
    slug: 'python-lists-dicts-comprehensions',
    text_content: `### Repeating Tasks Easily

Store multiple items inside square brackets \`[]\` and loop through them with \`for\`.

\`\`\`python
languages = ["HTML", "CSS", "Python"]
for lang in languages:
    print("Learning:", lang)
\`\`\``,
    video_url: '',
    game_type: 'quiz',
    game_config: {
      questions: [
        {
          question: 'How do you create a list in Python?',
          options: ['With curly braces {}', 'With square brackets []', 'With parentheses ()', 'With angle brackets <>'],
          correctIndex: 1,
          explanation: 'Square brackets [] create a mutable Python list.',
        },
      ],
    },
    order_index: 2,
    points: 30,
    published: true,
    created_at: '2026-01-16T10:00:00Z',
  },

  // Git & GitHub Basics
  {
    id: 'aaaa1111-0005-4000-8000-000000000001',
    course_id: '11111111-1111-4111-8111-111111111105',
    title: 'First Commit & Push',
    slug: 'first-commit-and-push',
    text_content: `### Saving Your Code History

Git takes snapshots of your project called commits.

\`\`\`bash
git init
git add .
git commit -m "Initial project setup"
git push origin main
\`\`\``,
    video_url: '',
    game_type: 'quiz',
    game_config: {
      questions: [
        {
          question: 'Which command saves staged changes into Git history?',
          options: ['git save', 'git commit -m "..."', 'git upload', 'git store'],
          correctIndex: 1,
          explanation: 'git commit records your staged snapshot with a message.',
        },
      ],
    },
    order_index: 1,
    points: 25,
    published: true,
    created_at: '2026-01-18T10:00:00Z',
  },

  // SQL Basics
  {
    id: 'aaaa1111-0006-4000-8000-000000000001',
    course_id: '11111111-1111-4111-8111-111111111106',
    title: 'SELECT & WHERE Basics',
    slug: 'select-where-basics',
    text_content: `### Asking Questions to a Database

Use \`SELECT\` to choose columns and \`WHERE\` to filter rows.

\`\`\`sql
SELECT title, level
FROM courses
WHERE level = 'Beginner'
ORDER BY title ASC;
\`\`\``,
    video_url: '',
    game_type: 'quiz',
    game_config: {
      questions: [
        {
          question: 'Which SQL clause filters rows based on a condition?',
          options: ['ORDER BY', 'WHERE', 'GROUP', 'FILTER'],
          correctIndex: 1,
          explanation: 'WHERE specifies the condition that rows must satisfy.',
        },
      ],
    },
    order_index: 1,
    points: 25,
    published: true,
    created_at: '2026-01-20T10:00:00Z',
  },
];

export const STARTER_PATHS: (LearningPath & { courses: LearningPathCourse[] })[] = [
  {
    id: '22222222-2222-4222-8222-222222222201',
    title: 'Web Basics Roadmap',
    slug: 'frontend-developer',
    description: 'Start from zero with HTML Basics, CSS Basics, and JavaScript Basics.',
    introduction:
      'A gentle beginner roadmap taking you from your first HTML tag to styled responsive layouts and basic interactivity.',
    estimated_duration: '3 weeks',
    skills_gained: ['HTML Basics', 'CSS Flexbox', 'JavaScript Variables & Functions'],
    project_milestone: 'Build a simple Personal Portfolio card page.',
    certificate_title: 'CODINGMEAL Web Foundations Certificate',
    published: true,
    order_index: 1,
    created_at: '2026-01-10T10:00:00Z',
    courses: [
      {
        id: 'pc-1',
        learning_path_id: '22222222-2222-4222-8222-222222222201',
        course_id: STARTER_COURSES[0].id,
        order_index: 1,
        milestone_title: 'Step 1: HTML Basics',
        courses: STARTER_COURSES[0],
      },
      {
        id: 'pc-2',
        learning_path_id: '22222222-2222-4222-8222-222222222201',
        course_id: STARTER_COURSES[1].id,
        order_index: 2,
        milestone_title: 'Step 2: CSS Basics',
        courses: STARTER_COURSES[1],
      },
      {
        id: 'pc-3',
        learning_path_id: '22222222-2222-4222-8222-222222222201',
        course_id: STARTER_COURSES[2].id,
        order_index: 3,
        milestone_title: 'Step 3: JavaScript Basics',
        courses: STARTER_COURSES[2],
      },
    ],
  },
  {
    id: '22222222-2222-4222-8222-222222222202',
    title: 'Python & Data Basics',
    slug: 'python-developer',
    description: 'Learn beginner Python programming and basic SQL queries step by step.',
    introduction:
      'Ideal for first-time programmers exploring Python logic, lists, and database basics.',
    estimated_duration: '2 weeks',
    skills_gained: ['Python Syntax', 'Lists & Loops', 'Basic SQL Queries'],
    project_milestone: 'Write a simple Python study tracker script.',
    certificate_title: 'CODINGMEAL Python Foundations Certificate',
    published: true,
    order_index: 2,
    created_at: '2026-01-10T10:00:00Z',
    courses: [
      {
        id: 'pc-4',
        learning_path_id: '22222222-2222-4222-8222-222222222202',
        course_id: STARTER_COURSES[3].id,
        order_index: 1,
        milestone_title: 'Step 1: Python Basics',
        courses: STARTER_COURSES[3],
      },
      {
        id: 'pc-5',
        learning_path_id: '22222222-2222-4222-8222-222222222202',
        course_id: STARTER_COURSES[5].id,
        order_index: 2,
        milestone_title: 'Step 2: SQL Basics',
        courses: STARTER_COURSES[5],
      },
    ],
  },
];

export const STARTER_PROJECTS: Project[] = [
  {
    id: '33333333-3333-4333-8333-333333333301',
    title: 'Simple Personal Bio Page',
    slug: 'personal-portfolio',
    description: 'Create a clean one-page bio with your name, short introduction, and favorite links.',
    difficulty: 'Beginner',
    required_skills: ['HTML', 'CSS'],
    instructions:
      '1. Add a heading with your name.\n2. Write a short bio paragraph.\n3. Style it with padding and a soft border.',
    starter_url: '',
    xp_reward: 100,
    published: true,
    created_by: null,
    created_at: '2026-01-10T10:00:00Z',
  },
  {
    id: '33333333-3333-4333-8333-333333333302',
    title: 'Basic Tip & Sum Calculator',
    slug: 'interactive-calculator',
    description: 'Build a simple calculator page using HTML inputs and basic JavaScript functions.',
    difficulty: 'Beginner',
    required_skills: ['HTML', 'CSS', 'JavaScript'],
    instructions:
      '1. Add two number inputs.\n2. Add a button to compute the sum.\n3. Show the result cleanly on screen.',
    starter_url: '',
    xp_reward: 120,
    published: true,
    created_by: null,
    created_at: '2026-01-12T10:00:00Z',
  },
];
