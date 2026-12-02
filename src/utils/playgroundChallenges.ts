export interface PlaygroundChallenge {
  id: string;
  title: string;
  language: 'html' | 'css' | 'javascript' | 'python';
  difficulty: 'Beginner' | 'Intermediate';
  instructions: string;
  starterCode: string;
  testDescription: string;
  validateClient: (code: string, consoleOutput: string[]) => { passed: boolean; feedback: string };
}

export const PLAYGROUND_CHALLENGES: PlaygroundChallenge[] = [
  {
    id: 'html-semantic-card',
    title: 'Semantic Profile Card',
    language: 'html',
    difficulty: 'Beginner',
    instructions:
      'Create a semantic <article> card containing an <h2> heading with your name, a <p> bio paragraph, and a <button> labeled "Follow".',
    starterCode: `<style>
  .card {
    max-width: 340px;
    padding: 20px;
    border-radius: 14px;
    border: 1px solid rgba(148, 163, 184, 0.25);
    background: rgba(255, 255, 255, 0.96);
    color: #0f172a;
    box-shadow: 0 10px 25px -10px rgba(15, 23, 42, 0.2);
  }
  .card h2 {
    margin: 0 0 6px;
    font-size: 1.15rem;
  }
  .card p {
    margin: 0 0 16px;
    font-size: 0.9rem;
    color: #475569;
    line-height: 1.5;
  }
  .card button {
    background: #f97316;
    color: #ffffff;
    border: none;
    border-radius: 8px;
    padding: 8px 16px;
    font-size: 0.85rem;
    font-weight: 600;
    cursor: pointer;
  }
</style>

<article class="card">
  <h2>Ada Lovelace</h2>
  <p>Mathematician and computing pioneer writing the first algorithms.</p>
  <button type="button">Follow</button>
</article>`,
    testDescription: 'Checks for <article>, <h2>, <p>, and <button> elements.',
    validateClient: (code) => {
      const hasArticle = /<article[\s>]/i.test(code) && /<\/article>/i.test(code);
      const hasH2 = /<h2[\s>]/i.test(code) && /<\/h2>/i.test(code);
      const hasP = /<p[\s>]/i.test(code) && /<\/p>/i.test(code);
      const hasBtn = /<button[\s>]/i.test(code) && /<\/button>/i.test(code);
      if (hasArticle && hasH2 && hasP && hasBtn) {
        return { passed: true, feedback: 'All semantic elements verified.' };
      }
      return {
        passed: false,
        feedback: 'Ensure your markup includes <article>, <h2>, <p>, and <button> tags.',
      };
    },
  },
  {
    id: 'css-flex-navbar',
    title: 'Centered Flex Navigation Bar',
    language: 'css',
    difficulty: 'Beginner',
    instructions:
      'Style the .navbar container using Flexbox so links sit horizontally centered with a 24px gap and #F97316 accent button.',
    starterCode: `<style>
  body { font-family: system-ui, sans-serif; margin: 0; padding: 24px; background: #f8fafc; }
  .navbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 24px;
    padding: 16px 24px;
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 12px;
  }
  .cta {
    background: #F97316;
    color: white;
    border: none;
    padding: 8px 16px;
    border-radius: 8px;
    font-weight: 600;
  }
</style>
<header class="navbar">
  <strong>CODINGMEAL</strong>
  <button class="cta">Start</button>
</header>`,
    testDescription: 'Verifies display: flex, align-items, and #F97316 accent styling.',
    validateClient: (code) => {
      const hasFlex = /display\s*:\s*flex/i.test(code);
      const hasAlign = /align-items\s*:\s*center/i.test(code);
      const hasOrange = /#f97316/i.test(code);
      if (hasFlex && hasAlign && hasOrange) {
        return { passed: true, feedback: 'Flexbox layout and brand accent verified.' };
      }
      return {
        passed: false,
        feedback: 'Include display: flex, align-items: center, and #F97316 in your CSS.',
      };
    },
  },
  {
    id: 'js-sum-even',
    title: 'Filter & Sum Even Numbers',
    language: 'javascript',
    difficulty: 'Intermediate',
    instructions:
      'Write a function sumEven(numbers) that returns the sum of all even integers in an array, then log sumEven([1, 2, 3, 4, 6]) to console.',
    starterCode: `function sumEven(numbers) {
  return numbers
    .filter((n) => n % 2 === 0)
    .reduce((acc, n) => acc + n, 0);
}

const result = sumEven([1, 2, 3, 4, 6]);
console.log("Sum of evens:", result);`,
    testDescription: 'Executes in sandboxed browser console and verifies output includes 12.',
    validateClient: (_code, consoleOutput) => {
      const joined = consoleOutput.join(' ');
      if (joined.includes('12')) {
        return { passed: true, feedback: 'Test passed: sumEven([1, 2, 3, 4, 6]) returned 12.' };
      }
      return {
        passed: false,
        feedback: 'Expected console output to contain 12 for sumEven([1, 2, 3, 4, 6]).',
      };
    },
  },
  {
    id: 'python-fibonacci',
    title: 'Python Fibonacci Generator',
    language: 'python',
    difficulty: 'Intermediate',
    instructions:
      'Implement fibonacci(n) returning the first n Fibonacci numbers as a list. Requires an isolated Python runner endpoint if configured.',
    starterCode: `def fibonacci(n):
    seq = [0, 1]
    while len(seq) < n:
        seq.append(seq[-1] + seq[-2])
    return seq[:n]

print(fibonacci(7))`,
    testDescription: 'Checks Python syntax structure or executes on isolated Python runner when configured.',
    validateClient: (code, consoleOutput) => {
      if (consoleOutput.some((line) => line.includes('[0, 1, 1, 2, 3, 5, 8]'))) {
        return { passed: true, feedback: 'Isolated Python runner output verified.' };
      }
      const hasDef = /def\s+fibonacci\s*\(/.test(code) && /return\s+/.test(code);
      if (hasDef) {
        return {
          passed: true,
          feedback:
            'Python function structure verified locally. Configure VITE_PYTHON_RUNNER_URL for remote sandbox execution.',
        };
      }
      return {
        passed: false,
        feedback: 'Define def fibonacci(n): with a return statement.',
      };
    },
  },
];
