"use client";

import { useMemo } from "react";

interface PasswordStrengthMeterProps {
  password: string;
}

function calculateStrength(password: string): { score: number; label: string; color: string; feedback: string[] } {
  let score = 0;
  const feedback: string[] = [];

  if (password.length >= 8) score += 1;
  else feedback.push("Use at least 8 characters");

  if (password.length >= 12) score += 1;
  else if (password.length >= 8) feedback.push("Use 12+ characters for better security");

  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  else feedback.push("Mix uppercase and lowercase letters");

  if (/\d/.test(password)) score += 1;
  else feedback.push("Add numbers");

  if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) score += 1;
  else feedback.push("Add special characters");

  if (!/(.)\1{2,}/.test(password)) score += 1;
  else feedback.push("Avoid repeated characters");

  if (!/^(password|123456|qwerty|admin|letmein|welcome|monkey|dragon)/i.test(password)) score += 1;
  else feedback.push("Avoid common passwords");

  if (password.length >= 16) score += 1;

  const levels = [
    { min: 0, label: "Very Weak", color: "#EF4444" },
    { min: 2, label: "Weak", color: "#F97316" },
    { min: 4, label: "Fair", color: "#F59E0B" },
    { min: 6, label: "Strong", color: "#10B981" },
    { min: 7, label: "Very Strong", color: "#06B6D4" },
  ];

  const level = [...levels].reverse().find((l) => score >= l.min) || levels[0];

  return { score: Math.min(score, 8), label: level.label, color: level.color, feedback: feedback.slice(0, 3) };
}

export function PasswordStrengthMeter({ password }: PasswordStrengthMeterProps) {
  const strength = useMemo(() => calculateStrength(password), [password]);

  if (!password) return null;

  return (
    <div className="space-y-2 mt-2">
      <div className="flex gap-1">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="h-1.5 flex-1 rounded-full transition-all duration-300"
            style={{
              backgroundColor: i < strength.score ? strength.color : "rgba(255,255,255,0.06)",
            }}
          />
        ))}
      </div>
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium" style={{ color: strength.color }}>
          {strength.label}
        </span>
        <span className="text-xs text-zinc-500">{strength.score}/8</span>
      </div>
      {strength.feedback.length > 0 && (
        <ul className="space-y-0.5">
          {strength.feedback.map((tip, i) => (
            <li key={i} className="text-xs text-zinc-500">- {tip}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
