import { z } from 'zod';

const safeHttpUrl = z
  .string()
  .trim()
  .refine((val) => {
    if (!val) return true;
    try {
      const url = new URL(val);
      return url.protocol === 'http:' || url.protocol === 'https:';
    } catch {
      return false;
    }
  }, 'Must be a valid http:// or https:// URL');

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, 'Username must be at least 3 characters')
    .max(30, 'Username must be 30 characters or less')
    .regex(/^[a-z0-9_]+$/, 'Username can only contain lowercase letters, numbers, and underscores'),
  email: z.string().trim().email('Enter a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Include at least one uppercase letter')
    .regex(/[0-9]/, 'Include at least one number'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
});

export const resetPasswordSchema = z
  .object({
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, 'Username must be at least 3 characters')
    .max(30)
    .regex(/^[a-z0-9_]+$/, 'Only lowercase letters, numbers, and underscores allowed'),
  bio: z.string().max(400, 'Bio must be 400 characters or less'),
  skills: z.string().max(300),
  leaderboard_opt_in: z.boolean(),
  profile_public: z.boolean(),
});

export const projectSubmissionSchema = z.object({
  submission_url: safeHttpUrl.refine((v) => v.length > 0, 'Live or repository URL is required'),
  github_url: safeHttpUrl,
  demo_url: safeHttpUrl,
  notes: z.string().trim().max(1000, 'Notes cannot exceed 1000 characters'),
});

export const eventSubmissionSchema = z.object({
  submission_url: safeHttpUrl.refine((v) => v.length > 0, 'Submission URL is required'),
  notes: z.string().trim().max(1000),
});

export const courseSchema = z.object({
  title: z.string().trim().min(3, 'Title is required').max(120),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(3)
    .regex(/^[a-z0-9-]+$/, 'Slug must be lowercase letters, numbers, and hyphens'),
  description: z.string().trim().min(10, 'Description is required').max(800),
  subject: z.string().trim().min(2).max(40),
  level: z.enum(['Beginner', 'Intermediate', 'Advanced']),
  duration: z.string().trim().min(2).max(40),
  thumbnail_url: z.string().trim(),
  published: z.boolean(),
  featured: z.boolean(),
});

export const discussionSchema = z.object({
  title: z.string().trim().min(5, 'Title must be at least 5 characters').max(160),
  category: z.enum(['Question', 'Showcase', 'Study Group', 'Career']),
  content: z.string().trim().min(10, 'Provide enough detail for the community').max(3000),
  course_id: z.string().optional(),
});

export const feedbackSchema = z.object({
  category: z.enum(['general', 'bug', 'course_request', 'abuse_report']),
  subject: z.string().trim().min(4, 'Subject is required').max(120),
  message: z.string().trim().min(10, 'Please describe your feedback').max(2000),
});
