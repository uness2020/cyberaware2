import { prisma } from "@/lib/prisma";

export class DeadlineReminderService {
  async checkAndSendReminders() {
    const now = new Date();
    const tenants = await prisma.tenant.findMany({ select: { id: true } });
    let totalSent = 0;

    for (const tenant of tenants) {
      const enrollments = await prisma.courseEnrollment.findMany({
        where: {
          course: { tenantId: tenant.id, deadlineDays: { not: null } },
          status: { not: "COMPLETED" },
        },
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              notifyDeadline: true,
            },
          },
          course: {
            select: {
              id: true,
              title: true,
              deadlineDays: true,
            },
          },
        },
      });

      for (const enrollment of enrollments) {
        if (!enrollment.user.notifyDeadline) continue;
        if (!enrollment.course.deadlineDays) continue;

        const deadline = new Date(enrollment.createdAt);
        deadline.setDate(deadline.getDate() + enrollment.course.deadlineDays);

        const diffMs = deadline.getTime() - now.getTime();
        const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

        let title = "";
        let message = "";
        let type = "DEADLINE";

        if (diffDays < 0) {
          title = `Overdue: ${enrollment.course.title}`;
          message = `You are ${Math.abs(diffDays)} day(s) past the deadline for "${enrollment.course.title}". Please complete it as soon as possible.`;
          type = "WARNING";
        } else if (diffDays <= 1) {
          title = `Due tomorrow: ${enrollment.course.title}`;
          message = `"${enrollment.course.title}" is due tomorrow. You currently have ${enrollment.progress}% progress.`;
        } else if (diffDays <= 3) {
          title = `Due in ${diffDays} days: ${enrollment.course.title}`;
          message = `"${enrollment.course.title}" is due in ${diffDays} days. You currently have ${enrollment.progress}% progress.`;
        } else if (diffDays <= 7) {
          title = `Upcoming deadline: ${enrollment.course.title}`;
          message = `"${enrollment.course.title}" is due in ${diffDays} days. You currently have ${enrollment.progress}% progress.`;
        } else {
          continue;
        }

        const existingNotif = await prisma.notification.findFirst({
          where: {
            userId: enrollment.user.id,
            title,
            createdAt: { gte: new Date(now.getTime() - 24 * 60 * 60 * 1000) },
          },
        });

        if (existingNotif) continue;

        await prisma.notification.create({
          data: {
            userId: enrollment.user.id,
            title,
            message,
            type,
          },
        });
        totalSent++;

        import("@/services/email.service").then(({ emailService }) => {
          const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
          const courseUrl = `${baseUrl}/dashboard/courses/${enrollment.course.id}`;
          return emailService.sendDeadlineReminderEmail(enrollment.user.email, enrollment.course.title, diffDays, courseUrl);
        }).catch(() => {});

        const teamMembership = await prisma.userTeam.findFirst({
          where: { userId: enrollment.user.id },
          include: { team: { select: { managerId: true } } },
        });

        if (teamMembership?.team.managerId) {
          const managerTitle = `Team deadline alert: ${enrollment.course.title}`;
          const managerMessage = `${enrollment.user.firstName} ${enrollment.user.lastName} is ${diffDays < 0 ? `${Math.abs(diffDays)} day(s) overdue` : `${diffDays} days remaining`} for "${enrollment.course.title}". Current progress: ${enrollment.progress}%`;

          const existingManagerNotif = await prisma.notification.findFirst({
            where: {
              userId: teamMembership.team.managerId,
              title: managerTitle,
              createdAt: { gte: new Date(now.getTime() - 24 * 60 * 60 * 1000) },
            },
          });

          if (!existingManagerNotif) {
            await prisma.notification.create({
              data: {
                userId: teamMembership.team.managerId,
                title: managerTitle,
                message: managerMessage,
                type,
              },
            });
            totalSent++;
          }
        }
      }
    }

    return { sent: totalSent };
  }
}

export const deadlineReminderService = new DeadlineReminderService();
