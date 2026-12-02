import { describe, expect, it } from 'vitest';
import { getLevelFromXp, getLevelProgress, sanitizeExternalUrl } from '../utils/gamification';
import { PLAYGROUND_CHALLENGES } from '../utils/playgroundChallenges';
import { registerSchema, projectSubmissionSchema } from '../schemas/validation';
import { STARTER_COURSES, STARTER_LESSONS } from '../data/starterCatalog';
import { normalizeCourse } from '../services/api';

describe('CODINGMEAL Gamification Engine', () => {
  it('assigns exact level tiers from XP', () => {
    expect(getLevelFromXp(0)).toMatchObject({ level: 1, title: 'Newbie' });
    expect(getLevelFromXp(100)).toMatchObject({ level: 2, title: 'Explorer' });
    expect(getLevelFromXp(300)).toMatchObject({ level: 3, title: 'Coder' });
    expect(getLevelFromXp(600)).toMatchObject({ level: 4, title: 'Developer' });
    expect(getLevelFromXp(1000)).toMatchObject({ level: 5, title: 'Master' });
    expect(getLevelFromXp(2000)).toMatchObject({ level: 6, title: 'Legend' });
  });

  it('computes accurate progress percentages within a level', () => {
    const p = getLevelProgress(200);
    expect(p.tier.level).toBe(2);
    expect(p.progressPercent).toBe(50);
    expect(p.xpForNextLevel).toBe(100);
  });
});

describe('Security & Validation Rules', () => {
  it('blocks javascript: and data: URLs in sanitizeExternalUrl', () => {
    expect(sanitizeExternalUrl('javascript:alert(1)')).toBeNull();
    expect(sanitizeExternalUrl('data:text/html,<script>alert(1)</script>')).toBeNull();
    expect(sanitizeExternalUrl('https://github.com/codingmeal/app')).toBe(
      'https://github.com/codingmeal/app'
    );
  });

  it('validates registration usernames and passwords', () => {
    const valid = registerSchema.safeParse({
      name: 'Ada Lovelace',
      username: 'ada_codes',
      email: 'ada@example.com',
      password: 'Password1',
    });
    expect(valid.success).toBe(true);

    const invalid = registerSchema.safeParse({
      name: 'Ada',
      username: 'INVALID NAME!',
      email: 'bad-email',
      password: 'weak',
    });
    expect(invalid.success).toBe(false);
  });

  it('validates project submission URLs', () => {
    const bad = projectSubmissionSchema.safeParse({
      submission_url: 'javascript:alert(1)',
      github_url: '',
      demo_url: '',
      notes: '',
    });
    expect(bad.success).toBe(false);
  });
});

describe('Playground Challenge Validators', () => {
  it('verifies HTML semantic profile card challenge', () => {
    const htmlChallenge = PLAYGROUND_CHALLENGES.find((c) => c.id === 'html-semantic-card')!;
    expect(htmlChallenge.validateClient(htmlChallenge.starterCode, []).passed).toBe(true);
    expect(htmlChallenge.validateClient('<div>Hello</div>', []).passed).toBe(false);
  });

  it('verifies JavaScript sumEven challenge console output', () => {
    const jsChallenge = PLAYGROUND_CHALLENGES.find((c) => c.id === 'js-sum-even')!;
    expect(jsChallenge.validateClient(jsChallenge.starterCode, ['Sum of evens: 12']).passed).toBe(
      true
    );
    expect(jsChallenge.validateClient(jsChallenge.starterCode, ['0']).passed).toBe(false);
  });
});

describe('Starter Catalog & Schema Normalization', () => {
  it('provides 6 beginner courses each with valid lessons and quiz questions', () => {
    expect(STARTER_COURSES.length).toBe(6);
    for (const course of STARTER_COURSES) {
      expect(course.level).toBe('Beginner');
      const courseLessons = STARTER_LESSONS.filter((l) => l.course_id === course.id);
      expect(courseLessons.length).toBeGreaterThan(0);
      for (const lesson of courseLessons) {
        expect((lesson.game_config?.questions || []).length).toBeGreaterThan(0);
      }
    }
  });

  it('normalizes legacy course records missing featured or duration columns', () => {
    const normalized = normalizeCourse({
      id: 'c-1',
      title: 'Legacy Course',
      slug: 'legacy-course',
    });
    expect(normalized.featured).toBe(false);
    expect(normalized.published).toBe(true);
    expect(normalized.duration).toBe('2 hours');
    expect(normalized.level).toBe('Beginner');
  });
});
