import { prisma } from "@/lib/prisma";
import { userRepository } from "@/repositories/user.repository";
import { sessionRepository } from "@/repositories/session.repository";
import { refreshTokenRepository } from "@/repositories/refresh-token.repository";
import { activityRepository } from "@/repositories/activity.repository";
import {
  hashPassword,
  verifyPassword,
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  generateResetToken,
  verifyResetToken,
} from "@/lib/auth";
import type { JWTPayload } from "@/types";

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MINUTES = 15;

interface LoginResult {
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: string;
    tenantId: string;
  };
  accessToken: string;
  refreshToken: string;
}

export class AuthService {
  async login(
    email: string,
    password: string,
    ipAddress?: string,
    userAgent?: string,
    rememberMe?: boolean
  ): Promise<LoginResult> {
    const user = await userRepository.findByEmail(email);
    if (!user) {
      throw new Error("Invalid email or password");
    }

    if (user.status !== "ACTIVE") {
      throw new Error("Account is not active");
    }

    if (user.lockedUntil && new Date(user.lockedUntil) > new Date()) {
      const minutesLeft = Math.ceil(
        (new Date(user.lockedUntil).getTime() - Date.now()) / 60000
      );
      throw new Error(
        `Account is locked. Try again in ${minutesLeft} minute${minutesLeft !== 1 ? "s" : ""}.`
      );
    }

    if (user.lockedUntil && user.failedLoginAttempts > 0) {
      await userRepository.update(user.id, {
        failedLoginAttempts: 0,
        lockedUntil: null,
      });
    }

    const isValid = await verifyPassword(password, user.passwordHash);
    if (!isValid) {
      const newAttempts = user.failedLoginAttempts + 1;
      if (newAttempts >= MAX_FAILED_ATTEMPTS) {
        const lockedUntil = new Date();
        lockedUntil.setMinutes(lockedUntil.getMinutes() + LOCKOUT_DURATION_MINUTES);
        await userRepository.update(user.id, {
          failedLoginAttempts: newAttempts,
          lockedUntil,
        });
        throw new Error(
          `Account locked after ${MAX_FAILED_ATTEMPTS} failed attempts. Try again in ${LOCKOUT_DURATION_MINUTES} minutes.`
        );
      }
      await userRepository.update(user.id, {
        failedLoginAttempts: newAttempts,
      });
      throw new Error("Invalid email or password");
    }

    if (user.failedLoginAttempts > 0) {
      await userRepository.update(user.id, {
        failedLoginAttempts: 0,
        lockedUntil: null,
      });
    }

    const payload: JWTPayload = {
      userId: user.id,
      email: user.email,
      role: user.role.name,
      tenantId: user.tenantId,
    };

    const accessToken = await generateAccessToken(payload);
    const refreshToken = await generateRefreshToken(payload);

    const refreshExpiresAt = new Date();
    if (rememberMe) {
      refreshExpiresAt.setDate(refreshExpiresAt.getDate() + 30);
    } else {
      refreshExpiresAt.setDate(refreshExpiresAt.getDate() + 7);
    }

    await refreshTokenRepository.create({
      token: refreshToken,
      userId: user.id,
      expiresAt: refreshExpiresAt,
    });

    const sessionExpiresAt = new Date();
    sessionExpiresAt.setMinutes(sessionExpiresAt.getMinutes() + 30);

    await sessionRepository.create({
      token: accessToken,
      userId: user.id,
      ipAddress,
      userAgent,
      expiresAt: sessionExpiresAt,
    });

    await userRepository.updateLastLogin(user.id);

    await activityRepository.create({
      userId: user.id,
      action: "LOGIN",
      details: "User logged in",
      ipAddress,
    });

    import("@/services/gamification.service").then(({ gamificationService }) =>
      gamificationService.updateStreak(user.id).catch(() => {})
    ).catch(() => {});

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role.name,
        tenantId: user.tenantId,
      },
      accessToken,
      refreshToken,
    };
  }

  async refreshAccessToken(
    refreshToken: string
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const payload = await verifyRefreshToken(refreshToken);
    if (!payload) {
      throw new Error("Invalid refresh token");
    }

    const storedToken = await refreshTokenRepository.findByToken(refreshToken);
    if (!storedToken) {
      throw new Error("Refresh token not found");
    }

    if (new Date(storedToken.expiresAt) < new Date()) {
      throw new Error("Refresh token expired");
    }

    const user = await userRepository.findById(payload.userId);
    if (!user || user.status !== "ACTIVE") {
      throw new Error("User not found or inactive");
    }

    await refreshTokenRepository.deleteByToken(refreshToken);

    const newPayload: JWTPayload = {
      userId: user.id,
      email: user.email,
      role: user.role.name,
      tenantId: user.tenantId,
    };

    const newAccessToken = await generateAccessToken(newPayload);
    const newRefreshToken = await generateRefreshToken(newPayload);

    const refreshExpiresAt = new Date();
    refreshExpiresAt.setDate(refreshExpiresAt.getDate() + 7);

    await refreshTokenRepository.create({
      token: newRefreshToken,
      userId: user.id,
      expiresAt: refreshExpiresAt,
    });

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    };
  }

  async logout(refreshToken: string): Promise<void> {
    if (refreshToken) {
      await refreshTokenRepository.deleteByToken(refreshToken);
    }
  }

  async logoutAllDevices(userId: string): Promise<void> {
    await refreshTokenRepository.deleteByUserId(userId);
    await sessionRepository.deleteByUserId(userId);
    await activityRepository.create({
      userId,
      action: "LOGOUT_ALL",
      details: "Logged out from all devices",
    });
  }

  async forgotPassword(email: string): Promise<{ resetToken: string }> {
    const user = await userRepository.findByEmail(email);
    if (!user) {
      return { resetToken: "" };
    }

    const resetToken = await generateResetToken({
      userId: user.id,
      email: user.email,
      role: user.role.name,
      tenantId: user.tenantId,
    });

    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 1);

    await prisma.passwordReset.create({
      data: {
        token: resetToken,
        userId: user.id,
        expiresAt,
      },
    });

    return { resetToken };
  }

  async resetPassword(token: string, newPassword: string): Promise<void> {
    const payload = await verifyResetToken(token);
    if (!payload) {
      throw new Error("Invalid or expired reset token");
    }

    const resetRecord = await prisma.passwordReset.findUnique({
      where: { token },
    });

    if (!resetRecord || resetRecord.used) {
      throw new Error("Invalid or expired reset token");
    }

    if (new Date(resetRecord.expiresAt) < new Date()) {
      throw new Error("Reset token expired");
    }

    const hashedPassword = await hashPassword(newPassword);

    await userRepository.update(payload.userId, {
      passwordHash: hashedPassword,
      failedLoginAttempts: 0,
      lockedUntil: null,
    });

    await prisma.passwordReset.update({
      where: { id: resetRecord.id },
      data: { used: true },
    });

    await refreshTokenRepository.deleteByUserId(payload.userId);
    await sessionRepository.deleteByUserId(payload.userId);
  }

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string
  ): Promise<void> {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw new Error("User not found");
    }

    const isValid = await verifyPassword(currentPassword, user.passwordHash);
    if (!isValid) {
      throw new Error("Current password is incorrect");
    }

    const hashedPassword = await hashPassword(newPassword);
    await userRepository.update(userId, { passwordHash: hashedPassword });

    await activityRepository.create({
      userId,
      action: "PASSWORD_CHANGED",
      details: "Password changed",
    });
  }

  async cleanupExpiredTokens(): Promise<void> {
    await refreshTokenRepository.deleteExpired();
    await sessionRepository.deleteExpired();
  }
}

export const authService = new AuthService();
