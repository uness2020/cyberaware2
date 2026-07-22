import { PrismaClient } from "@prisma/client";
import bcryptjs from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  const defaultTenant = await prisma.tenant.upsert({
    where: { slug: "cyberaware-demo" },
    update: {},
    create: {
      name: "CyberAware Demo",
      slug: "cyberaware-demo",
    },
  });

  const tenantId = defaultTenant.id;

  console.log(`Created tenant: ${defaultTenant.name} (${tenantId})`);

  const permissions = [
    "users:read",
    "users:write",
    "users:delete",
    "teams:read",
    "teams:write",
    "teams:delete",
    "settings:read",
    "settings:write",
    "reports:read",
    "reports:write",
    "courses:read",
    "courses:write",
    "courses:delete",
    "quizzes:read",
    "quizzes:write",
    "quizzes:delete",
    "categories:read",
    "categories:write",
    "categories:delete",
    "notifications:send",
  ];

  const createdPermissions = await Promise.all(
    permissions.map((name) =>
      prisma.permission.upsert({
        where: { name },
        update: {},
        create: { name },
      })
    )
  );

  console.log(`Created ${createdPermissions.length} permissions`);

  const adminRole = await prisma.role.upsert({
    where: { name: "ADMIN" },
    update: {},
    create: {
      name: "ADMIN",
      description: "Full system access",
    },
  });

  const managerRole = await prisma.role.upsert({
    where: { name: "MANAGER" },
    update: {},
    create: {
      name: "MANAGER",
      description: "Team management access",
    },
  });

  const userRole = await prisma.role.upsert({
    where: { name: "USER" },
    update: {},
    create: {
      name: "USER",
      description: "Basic user access",
    },
  });

  console.log("Created roles");

  await prisma.rolePermission.deleteMany();

  const allPermissions = createdPermissions;
  const adminPermissions = allPermissions.map((p) => ({
    roleId: adminRole.id,
    permissionId: p.id,
  }));

  const managerPermissions = allPermissions
    .filter((p) => {
      if (p.name.includes("delete") && p.name !== "teams:delete" && p.name !== "courses:delete" && p.name !== "categories:delete") return false;
      if (p.name === "courses:write" || p.name === "quizzes:write") return false;
      return true;
    })
    .map((p) => ({
      roleId: managerRole.id,
      permissionId: p.id,
    }));

  const userPermissions = allPermissions
    .filter((p) => p.name.endsWith(":read"))
    .map((p) => ({
      roleId: userRole.id,
      permissionId: p.id,
    }));

  await prisma.rolePermission.createMany({
    data: [...adminPermissions, ...managerPermissions, ...userPermissions],
  });

  console.log("Assigned permissions to roles");

  const adminPassword = await bcryptjs.hash("Admin123!", 12);
  const managerPassword = await bcryptjs.hash("Manager123!", 12);
  const userPassword = await bcryptjs.hash("User123!", 12);

  const admin = await prisma.user.upsert({
    where: { email: "admin@cyberaware.com" },
    update: {},
    create: {
      email: "admin@cyberaware.com",
      passwordHash: adminPassword,
      firstName: "Admin",
      lastName: "User",
      department: "IT Security",
      trainingLevel: "ADVANCED",
      roleId: adminRole.id,
      status: "ACTIVE",
      emailVerified: true,
      tenantId,
    },
  });

  const manager = await prisma.user.upsert({
    where: { email: "manager@cyberaware.com" },
    update: {},
    create: {
      email: "manager@cyberaware.com",
      passwordHash: managerPassword,
      firstName: "Manager",
      lastName: "User",
      department: "IT Security",
      trainingLevel: "ADVANCED",
      roleId: managerRole.id,
      status: "ACTIVE",
      emailVerified: true,
      tenantId,
    },
  });

  const regularUser = await prisma.user.upsert({
    where: { email: "user@cyberaware.com" },
    update: {},
    create: {
      email: "user@cyberaware.com",
      passwordHash: userPassword,
      firstName: "Regular",
      lastName: "User",
      department: "Finance",
      trainingLevel: "BEGINNER",
      roleId: userRole.id,
      status: "ACTIVE",
      emailVerified: true,
      tenantId,
    },
  });

  console.log("Created users");

  const team = await prisma.team.create({
    data: {
      name: "Security Operations",
      description: "Core security operations team",
      department: "IT Security",
      managerId: manager.id,
      tenantId,
    },
  });

  await prisma.userTeam.create({
    data: {
      userId: regularUser.id,
      teamId: team.id,
    },
  });

  console.log("Created team and assigned members");

  await prisma.activity.createMany({
    data: [
      {
        userId: admin.id,
        action: "SYSTEM_SETUP",
        details: "System initialized",
      },
      {
        userId: manager.id,
        action: "LOGIN",
        details: "Manager logged in",
      },
      {
        userId: regularUser.id,
        action: "LOGIN",
        details: "User logged in",
      },
    ],
  });

  console.log("Created activities");

  await prisma.companySettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      companyName: "CyberAware",
      primaryColor: "#4F46E5",
      timezone: "UTC",
      language: "en",
      sessionDuration: 30,
      tenantId,
    },
  });

  console.log("Created company settings");

  const phishingCategory = await prisma.category.upsert({
    where: { tenantId_name: { tenantId, name: "Phishing Awareness" } },
    update: {},
    create: {
      name: "Phishing Awareness",
      description: "Learn to identify and prevent phishing attacks",
      color: "#EF4444",
      sortOrder: 1,
      tenantId,
    },
  });

  const passwordCategory = await prisma.category.upsert({
    where: { tenantId_name: { tenantId, name: "Password Security" } },
    update: {},
    create: {
      name: "Password Security",
      description: "Best practices for password management",
      color: "#F59E0B",
      sortOrder: 2,
      tenantId,
    },
  });

  const dataCategory = await prisma.category.upsert({
    where: { tenantId_name: { tenantId, name: "Data Protection" } },
    update: {},
    create: {
      name: "Data Protection",
      description: "Protecting sensitive data and privacy",
      color: "#10B981",
      sortOrder: 3,
      tenantId,
    },
  });

  const networkCategory = await prisma.category.upsert({
    where: { tenantId_name: { tenantId, name: "Network Security" } },
    update: {},
    create: {
      name: "Network Security",
      description: "Securing networks and connections",
      color: "#6366F1",
      sortOrder: 4,
      tenantId,
    },
  });

  console.log("Created categories");

  const course1 = await prisma.course.upsert({
    where: { id: "course-phishing-101" },
    update: {},
    create: {
      id: "course-phishing-101",
      title: "Phishing 101: Recognizing Email Threats",
      description: "Learn the fundamentals of identifying phishing emails and social engineering tactics used by cybercriminals.",
      content: "Phishing is a type of social engineering attack where criminals impersonate legitimate organizations to trick you into revealing sensitive information. Common signs include: urgency in language, suspicious sender addresses, unexpected attachments, and requests for personal information. Always verify the sender, hover over links before clicking, and report suspicious emails to your security team.",
      contentType: "ARTICLE",
      status: "PUBLISHED",
      difficulty: "BEGINNER",
      required: true,
      sortOrder: 1,
      estimatedMinutes: 15,
      deadlineDays: 7,
      categoryId: phishingCategory.id,
      tenantId,
    },
  });

  const course2 = await prisma.course.upsert({
    where: { id: "course-password-best" },
    update: {},
    create: {
      id: "course-password-best",
      title: "Password Best Practices",
      description: "Master the art of creating and managing strong passwords to protect your accounts.",
      content: "Strong passwords are your first line of defense. Use at least 12 characters with a mix of uppercase, lowercase, numbers, and symbols. Never reuse passwords across accounts. Use a password manager to keep track of complex passwords. Enable multi-factor authentication wherever possible. Never share your passwords with anyone.",
      contentType: "ARTICLE",
      status: "PUBLISHED",
      difficulty: "BEGINNER",
      required: true,
      sortOrder: 2,
      estimatedMinutes: 10,
      deadlineDays: 14,
      categoryId: passwordCategory.id,
      tenantId,
    },
  });

  const course3 = await prisma.course.upsert({
    where: { id: "course-data-class" },
    update: {},
    create: {
      id: "course-data-class",
      title: "Data Classification & Handling",
      description: "Understanding data sensitivity levels and proper handling procedures.",
      content: "Data classification helps organizations protect their most valuable information assets. Data is typically classified into levels: Public, Internal, Confidential, and Restricted. Each level has specific handling requirements for storage, transmission, and disposal. Always check the classification label before sharing or storing data. When in doubt, treat data as Confidential.",
      contentType: "ARTICLE",
      status: "PUBLISHED",
      difficulty: "INTERMEDIATE",
      required: false,
      sortOrder: 3,
      estimatedMinutes: 20,
      deadlineDays: null,
      categoryId: dataCategory.id,
      tenantId,
    },
  });

  const course4 = await prisma.course.upsert({
    where: { id: "course-wifi-security" },
    update: {},
    create: {
      id: "course-wifi-security",
      title: "Secure Wi-Fi Usage",
      description: "How to safely use Wi-Fi networks in public and workplace environments.",
      content: "Public Wi-Fi networks are a common attack vector for cybercriminals. Always use a VPN when connecting to public networks. Verify the network name with the establishment before connecting. Avoid accessing sensitive accounts on public Wi-Fi. Keep your device's Wi-Fi settings set to 'ask before connecting'. Disable auto-connect to open networks.",
      contentType: "ARTICLE",
      status: "DRAFT",
      difficulty: "INTERMEDIATE",
      required: false,
      sortOrder: 4,
      estimatedMinutes: 12,
      deadlineDays: null,
      categoryId: networkCategory.id,
      tenantId,
    },
  });

  console.log("Created courses");

  const quiz1 = await prisma.quiz.create({
    data: {
      title: "Phishing Awareness Quiz",
      description: "Test your knowledge of phishing prevention",
      passingScore: 70,
      randomizeQuestions: true,
      maxAttempts: 3,
      status: "PUBLISHED",
      courseId: course1.id,
    },
  });

  const quiz2 = await prisma.quiz.create({
    data: {
      title: "Password Security Quiz",
      description: "Verify your understanding of password best practices",
      passingScore: 80,
      randomizeQuestions: false,
      maxAttempts: 5,
      status: "PUBLISHED",
      courseId: course2.id,
    },
  });

  await prisma.question.createMany({
    data: [
      {
        quizId: quiz1.id,
        text: "What is the most common indicator of a phishing email?",
        type: "MULTIPLE_CHOICE",
        options: JSON.stringify(["Professional design", "Urgency and threats", "Company logo", "Correct spelling"]),
        correctAnswer: "Urgency and threats",
        explanation: "Phishing emails often create a sense of urgency to pressure victims into acting quickly without thinking.",
        points: 1,
        sortOrder: 1,
      },
      {
        quizId: quiz1.id,
        text: "You receive an email asking you to verify your account. What should you do?",
        type: "MULTIPLE_CHOICE",
        options: JSON.stringify(["Click the link immediately", "Reply with your credentials", "Forward it to IT security", "Ignore and delete it"]),
        correctAnswer: "Forward it to IT security",
        explanation: "Never click links in suspicious emails. Forward them to your IT security team for investigation.",
        points: 1,
        sortOrder: 2,
      },
      {
        quizId: quiz1.id,
        text: "What does URL hovering reveal about a phishing link?",
        type: "MULTIPLE_CHOICE",
        options: JSON.stringify(["The email sender's location", "The actual destination URL", "Whether the email is encrypted", "The sender's real name"]),
        correctAnswer: "The actual destination URL",
        explanation: "Hovering over a link shows the real URL, which may differ from the displayed text.",
        points: 1,
        sortOrder: 3,
      },
      {
        quizId: quiz1.id,
        text: "Which of the following is safe to do when receiving a suspicious email?",
        type: "MULTIPLE_CHOICE",
        options: JSON.stringify(["Open any attachments to check them", "Reply asking for verification", "Report it to your security team", "Forward it to all colleagues"]),
        correctAnswer: "Report it to your security team",
        explanation: "The safest action is to report suspicious emails to your security team without interacting with the content.",
        points: 1,
        sortOrder: 4,
      },
      {
        quizId: quiz1.id,
        text: "True or False: A legitimate company will never ask for your password via email.",
        type: "TRUE_FALSE",
        options: JSON.stringify(["True", "False"]),
        correctAnswer: "True",
        explanation: "Legitimate organizations will never ask for passwords or sensitive information via email.",
        points: 1,
        sortOrder: 5,
      },
    ],
  });

  await prisma.question.createMany({
    data: [
      {
        quizId: quiz2.id,
        text: "What is the recommended minimum password length?",
        type: "MULTIPLE_CHOICE",
        options: JSON.stringify(["6 characters", "8 characters", "12 characters", "16 characters"]),
        correctAnswer: "12 characters",
        explanation: "A minimum of 12 characters is recommended for strong passwords, though 16+ is even better.",
        points: 1,
        sortOrder: 1,
      },
      {
        quizId: quiz2.id,
        text: "Which of the following is the strongest password?",
        type: "MULTIPLE_CHOICE",
        options: JSON.stringify(["Password123!", "Tr0ub4dor&3", "correct-horse-battery-staple", "qwerty2024"]),
        correctAnswer: "correct-horse-battery-staple",
        explanation: "Passphrases with random words are typically stronger and easier to remember than complex short passwords.",
        points: 1,
        sortOrder: 2,
      },
      {
        quizId: quiz2.id,
        text: "What should you do if you suspect your password has been compromised?",
        type: "MULTIPLE_CHOICE",
        options: JSON.stringify(["Change it next week", "Change it immediately and enable MFA", "Nothing, it's probably fine", "Only change it if you get locked out"]),
        correctAnswer: "Change it immediately and enable MFA",
        explanation: "Immediately change compromised passwords and enable multi-factor authentication for added security.",
        points: 1,
        sortOrder: 3,
      },
      {
        quizId: quiz2.id,
        text: "True or False: It's safe to use the same password for your work and personal accounts.",
        type: "TRUE_FALSE",
        options: JSON.stringify(["True", "False"]),
        correctAnswer: "False",
        explanation: "Never reuse passwords across accounts. If one is compromised, all your accounts become vulnerable.",
        points: 1,
        sortOrder: 4,
      },
    ],
  });

  console.log("Created quizzes and questions");

  await prisma.courseEnrollment.upsert({
    where: { userId_courseId: { userId: regularUser.id, courseId: course1.id } },
    update: {},
    create: {
      userId: regularUser.id,
      courseId: course1.id,
      status: "IN_PROGRESS",
      progress: 50,
      startedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
      lastAccessedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
    },
  });

  await prisma.courseEnrollment.upsert({
    where: { userId_courseId: { userId: regularUser.id, courseId: course2.id } },
    update: {},
    create: {
      userId: regularUser.id,
      courseId: course2.id,
      status: "COMPLETED",
      progress: 100,
      startedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
      completedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
      lastAccessedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
    },
  });

  console.log("Created course enrollments");

  console.log("Creating gamification badges...");

  const badges = [
    { name: "First Steps", description: "Complete your first course", icon: "Footprints", color: "#10B981", xpReward: 100, category: "ACHIEVEMENT", criteria: JSON.stringify({ type: "courses_completed", target: 1 }) },
    { name: "Quiz Master", description: "Pass your first quiz", icon: "Brain", color: "#3B82F6", xpReward: 50, category: "ACHIEVEMENT", criteria: JSON.stringify({ type: "quizzes_passed", target: 1 }) },
    { name: "Knowledge Seeker", description: "Complete 5 courses", icon: "BookOpen", color: "#8B5CF6", xpReward: 250, category: "ACHIEVEMENT", criteria: JSON.stringify({ type: "courses_completed", target: 5 }) },
    { name: "Security Champion", description: "Complete 10 courses", icon: "Shield", color: "#F59E0B", xpReward: 500, category: "ACHIEVEMENT", criteria: JSON.stringify({ type: "courses_completed", target: 10 }) },
    { name: "XP Hunter", description: "Earn 500 XP", icon: "Zap", color: "#EAB308", xpReward: 50, category: "MILESTONE", criteria: JSON.stringify({ type: "xp_total", target: 500 }) },
    { name: "XP Legend", description: "Earn 2000 XP", icon: "Flame", color: "#EF4444", xpReward: 200, category: "MILESTONE", criteria: JSON.stringify({ type: "xp_total", target: 2000 }) },
    { name: "Rising Star", description: "Reach Level 5", icon: "Star", color: "#06B6D4", xpReward: 150, category: "MILESTONE", criteria: JSON.stringify({ type: "level_reached", target: 5 }) },
    { name: "AI Explorer", description: "Ask 10 questions to AI", icon: "Bot", color: "#EC4899", xpReward: 75, category: "ENGAGEMENT", criteria: JSON.stringify({ type: "ai_chats", target: 10 }) },
    { name: "Quiz Expert", description: "Pass 5 quizzes", icon: "ClipboardCheck", color: "#14B8A6", xpReward: 200, category: "ACHIEVEMENT", criteria: JSON.stringify({ type: "quizzes_passed", target: 5 }) },
    { name: "Phishing Survivor", description: "Complete all phishing courses", icon: "Mail", color: "#F97316", xpReward: 300, category: "SPECIAL", criteria: JSON.stringify({ type: "courses_completed", target: 3 }) },
  ];

  for (const badge of badges) {
    await prisma.badge.upsert({ where: { name: badge.name }, update: {}, create: badge });
  }

  console.log("Created badges");

  console.log("Database seeded successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
