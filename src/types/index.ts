export type { User, Role, Permission, Team, UserTeam, Session, RefreshToken, Activity, CompanySettings, Category, Course, CourseEnrollment, Quiz, Question, QuizAttempt, Notification, Tenant, ChatConversation, ChatMessage, Badge, UserBadge, UserXP, DailyChallenge, UserDailyChallenge, UserWeeklyGoal, LearningGoal, LearningPath, LearningPathItem, LearningAnalytics, Certificate, CourseVersion, ScheduledNotification, ReportJob, SearchIndex, TwoFactorSecret, LoginHistory, DeviceSession } from "@prisma/client";

export type UserRoleName = "USER" | "MANAGER" | "ADMIN";

export interface JWTPayload {
  userId: string;
  email: string;
  role: string;
  tenantId: string;
}

export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
  tenantId: string;
  trainingLevel: string;
  role: {
    id: string;
    name: string;
    permissions: Array<{
      permission: {
        name: string;
      };
    }>;
  };
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface UserWithRole {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
  phone: string | null;
  jobTitle: string | null;
  department: string | null;
  status: string;
  trainingLevel: string;
  createdAt: Date;
  lastLoginAt: Date | null;
  role: {
    id: string;
    name: string;
  };
}

export interface TeamWithMembers {
  id: string;
  name: string;
  description: string | null;
  department: string | null;
  createdAt: Date;
  manager: {
    id: string;
    firstName: string;
    lastName: string;
    avatarUrl: string | null;
  };
  members: Array<{
    user: {
      id: string;
      firstName: string;
      lastName: string;
      avatarUrl: string | null;
    };
  }>;
  _count?: {
    members: number;
  };
}

export interface DashboardStats {
  totalUsers: number;
  totalTeams: number;
  activeUsers: number;
  totalCourses: number;
  totalQuizzes: number;
  recentActivities: Array<{
    id: string;
    action: string;
    details: string | null;
    createdAt: Date;
    user: {
      firstName: string;
      lastName: string;
    };
  }>;
}
