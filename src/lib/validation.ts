import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
  rememberMe: z.boolean().optional(),
});

export const registerSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])[A-Za-z\d@$!%*?&#]/,
      "Password must contain uppercase, lowercase, number, and special character"
    ),
  firstName: z.string().min(1, "First name is required").max(50),
  lastName: z.string().min(1, "Last name is required").max(50),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email("Invalid email address"),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1, "Token is required"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])[A-Za-z\d@$!%*?&#]/,
      "Password must contain uppercase, lowercase, number, and special character"
    ),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])[A-Za-z\d@$!%*?&#]/,
      "Password must contain uppercase, lowercase, number, and special character"
    ),
});

export const createUserSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters"),
  firstName: z.string().min(1, "First name is required").max(50),
  lastName: z.string().min(1, "Last name is required").max(50),
  roleId: z.string().min(1, "Role is required"),
  phone: z.string().optional(),
  jobTitle: z.string().optional(),
  department: z.string().optional(),
});

export const updateUserSchema = z.object({
  firstName: z.string().min(1).max(50).optional(),
  lastName: z.string().min(1).max(50).optional(),
  phone: z.string().optional(),
  jobTitle: z.string().optional(),
  department: z.string().optional(),
  avatarUrl: z.string().optional(),
  roleId: z.string().optional(),
  status: z.enum(["ACTIVE", "INACTIVE", "SUSPENDED"]).optional(),
  trainingLevel: z.string().optional(),
});

export const profileSchema = z.object({
  firstName: z.string().min(1, "First name is required").max(50),
  lastName: z.string().min(1, "Last name is required").max(50),
  phone: z.string().optional(),
  jobTitle: z.string().optional(),
  department: z.string().optional(),
  avatarUrl: z.string().optional(),
});

export const createTeamSchema = z.object({
  name: z.string().min(1, "Team name is required").max(100),
  description: z.string().optional(),
  department: z.string().optional(),
  managerId: z.string().min(1, "Manager is required"),
});

export const updateTeamSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().optional(),
  department: z.string().optional(),
  managerId: z.string().optional(),
});

export const createCategorySchema = z.object({
  name: z.string().min(1, "Category name is required").max(100),
  description: z.string().optional(),
  color: z.string().optional(),
  sortOrder: z.number().int().min(0).optional(),
});

export const updateCategorySchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().optional(),
  color: z.string().optional(),
  sortOrder: z.number().int().min(0).optional(),
});

export const createCourseSchema = z.object({
  title: z.string().min(1, "Title is required").max(200),
  description: z.string().optional(),
  content: z.string().optional(),
  contentType: z.enum(["ARTICLE", "VIDEO", "PDF", "INTERACTIVE"]).optional(),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).optional(),
  difficulty: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]).optional(),
  required: z.boolean().optional(),
  sortOrder: z.number().int().min(0).optional(),
  thumbnailUrl: z.string().optional(),
  videoUrl: z.string().optional(),
  pdfUrl: z.string().optional(),
  estimatedMinutes: z.number().int().min(1).optional(),
  deadlineDays: z.number().int().min(1).nullable().optional(),
  categoryId: z.string().nullable().optional(),
});

export const updateCourseSchema = createCourseSchema;

export const createQuizSchema = z.object({
  title: z.string().min(1, "Title is required").max(200),
  description: z.string().optional(),
  passingScore: z.number().int().min(0).max(100).optional(),
  timeLimitMinutes: z.number().int().min(1).nullable().optional(),
  randomizeQuestions: z.boolean().optional(),
  maxAttempts: z.number().int().min(1).optional(),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).optional(),
  courseId: z.string().nullable().optional(),
});

export const updateQuizSchema = createQuizSchema;

export const createQuestionSchema = z.object({
  text: z.string().min(1, "Question text is required"),
  type: z.enum(["MULTIPLE_CHOICE", "TRUE_FALSE", "SHORT_ANSWER"]).optional(),
  options: z.array(z.string()).min(2, "At least 2 options required"),
  correctAnswer: z.string().min(1, "Correct answer is required"),
  explanation: z.string().optional(),
  points: z.number().int().min(1).optional(),
  sortOrder: z.number().int().min(0).optional(),
});

export const updateQuestionSchema = z.object({
  text: z.string().min(1).optional(),
  type: z.enum(["MULTIPLE_CHOICE", "TRUE_FALSE", "SHORT_ANSWER"]).optional(),
  options: z.array(z.string()).min(2).optional(),
  correctAnswer: z.string().min(1).optional(),
  explanation: z.string().optional(),
  points: z.number().int().min(1).optional(),
  sortOrder: z.number().int().min(0).optional(),
});

export const submitQuizSchema = z.object({
  answers: z.record(z.string(), z.string()),
  startedAt: z.number().optional(),
});

export const settingsSchema = z.object({
  companyName: z.string().min(1).optional(),
  brandName: z.string().optional(),
  brandColor: z.string().optional(),
  supportEmail: z.string().email().optional().or(z.literal("")),
  logoUrl: z.string().optional(),
  timezone: z.string().optional(),
  language: z.string().optional(),
  sessionDuration: z.number().int().min(5).max(1440).optional(),
  primaryColor: z.string().optional(),
  minPassingScore: z.number().int().min(0).max(100).optional(),
  logoUploadUrl: z.string().optional(),
});

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().optional(),
});

export function validateRequest<T>(schema: z.ZodSchema<T>, data: unknown) {
  return schema.safeParse(data);
}
