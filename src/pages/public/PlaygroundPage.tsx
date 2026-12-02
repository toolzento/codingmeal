import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Eye,
  Moon,
  Play,
  RotateCcw,
  Sun,
  Terminal,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { PLAYGROUND_CHALLENGES } from '../../utils/playgroundChallenges';
import { PYTHON_RUNNER_URL } from '../../lib/supabase';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../contexts/ThemeContext';
import { submitPlaygroundChallenge } from '../../services/api';

function buildSandboxedHtmlDoc(code: string, darkSurface: boolean): string {
  const bg = darkSurface ? '#0f172a' : '#f8fafc';
  const fg = darkSurface ? '#e2e8f0' : '#0f172a';
  const subtleBorder = darkSurface ? 'rgba(148,163,184,0.22)' : 'rgba(15,23,42,0.12)';
  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <style>
      *, *::before, *::after { box-sizing: border-box; }
      html, body {
        margin: 0;
        min-height: 100%;
        padding: 24px;
        font-family: 'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif;
        background: ${bg};
        color: ${fg};
        display: flex;
        align-items: center;
        justify-content: center;
      }
      body > * {
        width: 100%;
        max-width: 100%;
      }
      button {
        font-family: inherit;
        border: 1px solid ${subtleBorder};
        border-radius: 8px;
        padding: 8px 14px;
        cursor: pointer;
      }
    </style>
  </head>
  <body>${code}</body>
</html>`;
}

export default function PlaygroundPage() {
  const { user, refreshProfile } = useAuth();
  const { theme } = useTheme();
  const [selectedId, setSelectedId] = useState(PLAYGROUND_CHALLENGES[0].id);
  const challenge =
    PLAYGROUND_CHALLENGES.find((c) => c.id === selectedId) || PLAYGROUND_CHALLENGES[0];

  const [code, setCode] = useState(challenge.starterCode);
  const [previewDoc, setPreviewDoc] = useState('');
  const [previewDark, setPreviewDark] = useState(theme === 'dark');
  const [consoleLogs, setConsoleLogs] = useState<string[]>([]);
  const [testResult, setTestResult] = useState<{ passed: boolean; feedback: string } | null>(null);
  const [running, setRunning] = useState(false);
  const gutterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setPreviewDark(theme === 'dark');
  }, [theme]);

  useEffect(() => {
    setCode(challenge.starterCode);
    setConsoleLogs([]);
    setTestResult(null);
    if (challenge.language === 'html' || challenge.language === 'css') {
      setPreviewDoc(buildSandboxedHtmlDoc(challenge.starterCode, theme === 'dark'));
    } else {
      setPreviewDoc('');
    }
  }, [challenge, theme]);

  // Live debounced preview update for HTML & CSS
  useEffect(() => {
    if (challenge.language !== 'html' && challenge.language !== 'css') return;
    const timer = window.setTimeout(() => {
      setPreviewDoc(buildSandboxedHtmlDoc(code, previewDark));
    }, 180);
    return () => window.clearTimeout(timer);
  }, [code, previewDark, challenge.language]);

  useEffect(() => {
    const handleMsg = (event: MessageEvent) => {
      if (event.data && event.data.source === 'codingmeal-sandbox') {
        setConsoleLogs((prev) => [...prev, String(event.data.payload)]);
      }
    };
    window.addEventListener('message', handleMsg);
    return () => window.removeEventListener('message', handleMsg);
  }, []);

  const lineNumbers = useMemo(() => {
    const count = Math.max(code.split('\n').length, 14);
    return Array.from({ length: count }, (_, idx) => idx + 1);
  }, [code]);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success('Code copied to clipboard');
    } catch {
      toast.error('Unable to copy code');
    }
  };

  const runCode = async () => {
    setRunning(true);
    setConsoleLogs([]);
    setTestResult(null);

    try {
      if (challenge.language === 'html' || challenge.language === 'css') {
        const doc = buildSandboxedHtmlDoc(code, previewDark);
        setPreviewDoc(doc);
        const result = challenge.validateClient(code, []);
        setTestResult(result);
        setConsoleLogs([
          result.passed
            ? `✓ Preview updated · ${result.feedback}`
            : `⚠ ${result.feedback}`,
        ]);
        if (user && result.passed) {
          const res = await submitPlaygroundChallenge(challenge.id, challenge.language, code, true);
          if (res.xp_earned > 0) {
            toast.success(`Challenge solved! +${res.xp_earned} XP`);
            refreshProfile();
          } else {
            toast.success('Challenge verified and saved.');
          }
        }
      } else if (challenge.language === 'javascript') {
        const logs: string[] = [];
        const doc = `<!doctype html><html><body><script>
          const send = (msg) => parent.postMessage({ source: 'codingmeal-sandbox', payload: msg }, '*');
          console.log = (...args) => send(args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' '));
          console.error = (...args) => send('ERROR: ' + args.join(' '));
          try {
            ${code.replace(/<\/script>/gi, '<\\/script>')}
          } catch (err) {
            send('RuntimeError: ' + err.message);
          }
        <\/script></body></html>`;
        setPreviewDoc(doc);

        setTimeout(() => {
          setConsoleLogs((currentLogs) => {
            const evalRes = challenge.validateClient(code, currentLogs.length ? currentLogs : logs);
            setTestResult(evalRes);
            if (user && evalRes.passed) {
              submitPlaygroundChallenge(challenge.id, challenge.language, code, true).then((res) => {
                if (res.xp_earned > 0) {
                  toast.success(`Challenge solved! +${res.xp_earned} XP`);
                  refreshProfile();
                }
              });
            }
            return currentLogs;
          });
        }, 250);
      } else if (challenge.language === 'python') {
        let runnerLogs: string[] = [];
        if (PYTHON_RUNNER_URL) {
          try {
            const resp = await fetch(PYTHON_RUNNER_URL, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ language: 'python', code }),
            });
            if (resp.ok) {
              const json = await resp.json();
              runnerLogs = [json.stdout || json.output || ''];
            }
          } catch {
            runnerLogs = ['Remote isolated Python runner unreachable; ran structural validation.'];
          }
        } else {
          runnerLogs = [
            'Remote isolated Python runner not configured (VITE_PYTHON_RUNNER_URL). Untrusted Python is never executed on the app server; running client syntax & structure check.',
          ];
        }
        setConsoleLogs(runnerLogs);
        const result = challenge.validateClient(code, runnerLogs);
        setTestResult(result);
        if (user && result.passed) {
          const res = await submitPlaygroundChallenge(challenge.id, challenge.language, code, true);
          if (res.xp_earned > 0) {
            toast.success(`Challenge verified! +${res.xp_earned} XP`);
            refreshProfile();
          }
        }
      }
    } finally {
      setRunning(false);
    }
  };

  const fileName =
    challenge.language === 'javascript'
      ? 'main.js'
      : challenge.language === 'python'
      ? 'main.py'
      : challenge.language === 'css'
      ? 'styles.html'
      : 'index.html';

  return (
    <PublicLayout>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Coding Playground' }]} />

        {/* Header + Challenge Language Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              Interactive Coding Playground
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Edit live code, preview output instantly in a safe sandbox, and earn XP.
            </p>
          </div>

          <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-[#111827]">
            {PLAYGROUND_CHALLENGES.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold uppercase transition-colors whitespace-nowrap shrink-0 ${
                  selectedId === item.id
                    ? 'bg-orange-500 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {item.language}
              </button>
            ))}
          </div>
        </div>

        {/* Challenge Prompt Bar */}
        <div className="mt-5 flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-[#111827]">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-orange-600 dark:text-orange-400">
              <span>{challenge.language}</span>
              <span aria-hidden="true" className="text-slate-400">·</span>
              <span className="text-slate-500 dark:text-slate-400">{challenge.difficulty}</span>
            </div>
            <h2 className="mt-0.5 text-base font-bold text-slate-900 dark:text-white">
              {challenge.title}
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              {challenge.instructions}
            </p>
          </div>
          <div className="shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300">
            <span className="font-semibold text-slate-900 dark:text-white">Check: </span>
            {challenge.testDescription}
          </div>
        </div>

        {/* IDE Workbench Split View */}
        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Code Editor Panel */}
          <div className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-[#0b1120] shadow-xs lg:col-span-7 dark:border-slate-800">
            <div className="flex items-center justify-between border-b border-slate-800 bg-[#0f172a] px-4 py-2.5">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/80" />
                </div>
                <span className="font-mono text-xs font-medium text-slate-300">{fileName}</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyCode}
                  aria-label="Copy code"
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800"
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Copy</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCode(challenge.starterCode);
                    setTestResult(null);
                    setConsoleLogs([]);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset</span>
                </button>
                <button
                  type="button"
                  onClick={runCode}
                  disabled={running}
                  className="inline-flex items-center gap-1.5 rounded-md bg-orange-500 px-3 py-1 text-xs font-semibold text-white transition-colors hover:bg-orange-600 disabled:opacity-60"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>Run & Verify</span>
                </button>
              </div>
            </div>

            <div className="flex flex-1 min-h-[380px] max-h-[540px] overflow-hidden">
              <div
                ref={gutterRef}
                aria-hidden="true"
                className="select-none overflow-hidden border-r border-slate-800/80 bg-[#090e1a] px-3 py-4 text-right font-mono text-xs leading-6 text-slate-600"
              >
                {lineNumbers.map((n) => (
                  <div key={n}>{n}</div>
                ))}
              </div>
              <textarea
                aria-label="Code editor"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                onScroll={(e) => {
                  if (gutterRef.current) {
                    gutterRef.current.scrollTop = e.currentTarget.scrollTop;
                  }
                }}
                spellCheck={false}
                className="w-full flex-1 resize-none bg-[#0b1120] p-4 font-mono text-[13px] leading-6 text-slate-100 focus:outline-none"
              />
            </div>
          </div>

          {/* Right Column: Live Browser Preview + Console + Verification */}
          <div className="flex flex-col gap-4 lg:col-span-5">
            {testResult && (
              <div
                role="status"
                className={`flex items-start gap-3 rounded-xl border p-3.5 ${
                  testResult.passed
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200'
                    : 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200'
                }`}
              >
                {testResult.passed ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                )}
                <div>
                  <p className="text-xs font-bold">
                    {testResult.passed ? 'All Checks Passed' : 'Needs Adjustment'}
                  </p>
                  <p className="mt-0.5 text-xs opacity-90">{testResult.feedback}</p>
                </div>
              </div>
            )}

            {(challenge.language === 'html' || challenge.language === 'css') && (
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-[#111827]">
                <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-3.5 py-2 dark:border-slate-800 dark:bg-slate-900/80">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                    <Eye className="h-3.5 w-3.5 text-orange-500" />
                    <span>Live Sandboxed Preview</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="hidden sm:inline rounded border border-slate-200 bg-white px-2 py-0.5 font-mono text-[10px] text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
                      sandbox://preview
                    </span>
                    <button
                      type="button"
                      onClick={() => setPreviewDark((v) => !v)}
                      aria-label="Toggle preview surface theme"
                      className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                    >
                      {previewDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </div>
                <iframe
                  title="Sandboxed HTML/CSS output"
                  sandbox=""
                  srcDoc={previewDoc || buildSandboxedHtmlDoc(challenge.starterCode, previewDark)}
                  className="h-72 w-full border-0"
                />
              </div>
            )}

            {challenge.language === 'javascript' && (
              <iframe
                title="Sandboxed JS runner"
                sandbox="allow-scripts"
                srcDoc={previewDoc}
                className="hidden"
              />
            )}

            <div className="flex flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-[#0b1120] dark:border-slate-800">
              <div className="flex items-center justify-between border-b border-slate-800 bg-[#0f172a] px-4 py-2.5 text-xs font-semibold text-slate-300">
                <span className="inline-flex items-center gap-2">
                  <Terminal className="h-3.5 w-3.5 text-orange-500" />
                  Console Output
                </span>
                {consoleLogs.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setConsoleLogs([])}
                    className="text-[11px] font-medium text-slate-400 hover:text-slate-200"
                  >
                    Clear
                  </button>
                )}
              </div>
              <div className="min-h-[160px] flex-1 space-y-1.5 p-4 font-mono text-xs text-slate-200">
                {consoleLogs.length === 0 ? (
                  <p className="text-slate-500">
                    Click &ldquo;Run &amp; Verify&rdquo; to execute checks and inspect output.
                  </p>
                ) : (
                  consoleLogs.map((line, i) => (
                    <div key={i} className="leading-relaxed">
                      <span className="mr-2 text-slate-600">&gt;</span>
                      {line}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
