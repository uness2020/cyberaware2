export type Difficulty = "BEGINNER" | "INTERMEDIATE" | "ADVANCED";

const TECH_DEPARTMENTS = [
  "IT Security",
  "Information Security",
  "Cybersecurity",
  "Software Development",
  "Engineering",
  "DevOps",
  "IT",
  "Technology",
  "Data Science",
  "Network Engineering",
  "Systems Administration",
  "Cloud Engineering",
];

const BUSINESS_DEPARTMENTS = [
  "Finance",
  "Accounting",
  "Human Resources",
  "Legal",
  "Compliance",
  "Marketing",
  "Sales",
  "Operations",
  "Customer Support",
  "Executive",
  "Administration",
];

export function getDifficultyForDepartment(department: string | null | undefined): Difficulty {
  if (!department) return "BEGINNER";

  const normalized = department.toLowerCase().trim();

  const isTech = TECH_DEPARTMENTS.some((d) =>
    normalized.includes(d.toLowerCase())
  );
  if (isTech) return "ADVANCED";

  const isBusiness = BUSINESS_DEPARTMENTS.some((d) =>
    normalized.includes(d.toLowerCase())
  );
  if (isBusiness) return "BEGINNER";

  return "INTERMEDIATE";
}

export function getDifficultyLabel(difficulty: string): string {
  switch (difficulty) {
    case "BEGINNER":
      return "Beginner";
    case "INTERMEDIATE":
      return "Intermediate";
    case "ADVANCED":
      return "Advanced";
    default:
      return "Beginner";
  }
}

export function getDifficultyColor(difficulty: string): string {
  switch (difficulty) {
    case "BEGINNER":
      return "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20";
    case "INTERMEDIATE":
      return "bg-amber-500/10 text-amber-400 border border-amber-500/20";
    case "ADVANCED":
      return "bg-red-500/10 text-red-400 border border-red-500/20";
    default:
      return "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20";
  }
}
