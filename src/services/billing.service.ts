import { prisma } from "@/lib/prisma";
import { getStripe, isStripeConfigured, getPriceId } from "@/lib/stripe";
import type Stripe from "stripe";
import type { Prisma } from "@prisma/client";

export interface BillingStatus {
  configured: boolean;
  customerId: string | null;
  subscriptionId: string | null;
  priceId: string | null;
  status: string;
  currentPeriodEnd: string | null;
  mau: number;
  seatsLimit: number;
  overLimit: boolean;
}

export class BillingService {
  async computeMAU(tenantId: string): Promise<number> {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 30);

    const [{ total }] = await prisma.$queryRawUnsafe<{ total: bigint }[]>(
      `SELECT COUNT(DISTINCT u.id) AS total
       FROM "User" u
       WHERE u."tenantId" = $1
         AND u."createdAt" >= $2
       `,
      tenantId,
      cutoff
    );
    const createdSince = Number(total || 0);

    const recentLogins = await prisma.$queryRawUnsafe<{ cnt: bigint }[]>(
      `SELECT COUNT(DISTINCT a."userId") AS cnt
       FROM "Activity" a
       JOIN "User" u ON u.id = a."userId"
       WHERE u."tenantId" = $1 AND a."createdAt" >= $2`,
      tenantId,
      cutoff
    );

    const recentLoginsCount = Number(recentLogins[0]?.cnt || 0);

    const sessions = await prisma.$queryRawUnsafe<{ cnt: bigint }[]>(
      `SELECT COUNT(DISTINCT s."userId") AS cnt
       FROM "Session" s
       JOIN "User" u ON u.id = s."userId"
       WHERE u."tenantId" = $1 AND s."createdAt" >= $2`,
      tenantId,
      cutoff
    );
    const sessionsCount = Number(sessions[0]?.cnt || 0);

    const mau = Math.max(createdSince, recentLoginsCount, sessionsCount);
    return Math.max(1, mau);
  }

  async getStatus(tenantId: string): Promise<BillingStatus> {
    const sub = await prisma.stripeSubscription.findFirst({
      where: { tenantId },
      orderBy: { createdAt: "desc" },
    });

    const mau = await this.computeMAU(tenantId);

    return {
      configured: isStripeConfigured(),
      customerId: sub?.stripeCustomerId || null,
      subscriptionId: null,
      priceId: sub?.stripePriceId || null,
      status: sub?.status || "INCOMPLETE",
      currentPeriodEnd: sub?.currentPeriodEnd?.toISOString() || null,
      mau,
      seatsLimit: sub?.seatsLimit || 10,
      overLimit: mau > (sub?.seatsLimit || 10),
    };
  }

  async createCheckoutSession(tenantId: string, successUrl: string): Promise<string> {
    const stripe = getStripe();
    if (!stripe) throw new Error("Stripe is not configured");
    const priceId = getPriceId();
    if (!priceId) throw new Error("STRIPE_PRICE_ID is not set");

    const mau = await this.computeMAU(tenantId);

    let sub = await prisma.stripeSubscription.findFirst({
      where: { tenantId },
      orderBy: { createdAt: "desc" },
    });

    if (!sub) {
      sub = await prisma.stripeSubscription.create({
        data: {
          tenantId,
          stripeCustomerId: `pending_${tenantId}`,
          seatsLimit: Math.max(10, mau),
          seatsUsed: mau,
        },
      });
    }

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      payment_method_types: ["card"],
      customer_email: undefined,
      line_items: [{ price: priceId, quantity: Math.max(1, mau) }],
      subscription_data: {
        metadata: { tenantId },
      },
      metadata: { tenantId, stripeSubscriptionId: sub.id },
      success_url: successUrl,
      cancel_url: process.env.NEXT_PUBLIC_APP_URL + "/dashboard/settings",
    });

    return session.url || "";
  }

  async createPortalSession(tenantId: string, returnUrl: string): Promise<string> {
    const stripe = getStripe();
    if (!stripe) throw new Error("Stripe is not configured");

    const sub = await prisma.stripeSubscription.findFirst({
      where: { tenantId },
      orderBy: { createdAt: "desc" },
    });
    if (!sub?.stripeCustomerId) throw new Error("No Stripe customer linked to this tenant");

    const session = await stripe.billingPortal.sessions.create({
      customer: sub.stripeCustomerId,
      return_url: returnUrl,
    });

    return session.url;
  }

  async recordUsage(tenantId: string): Promise<void> {
    const stripe = getStripe();
    if (!stripe) return;

    const sub = await prisma.stripeSubscription.findFirst({
      where: { tenantId, status: "ACTIVE" },
      orderBy: { createdAt: "desc" },
    });
    if (!sub) return;

    const mau = await this.computeMAU(tenantId);

    await prisma.stripeSubscription.update({
      where: { id: sub.id },
      data: { seatsUsed: mau },
    });

    if (sub.stripeCustomerId && !sub.stripeCustomerId.startsWith("pending_")) {
      try {
        const subscriptions = await stripe.subscriptions.list({
          customer: sub.stripeCustomerId,
          limit: 1,
        });
        const active = subscriptions.data[0];
        const itemId = active?.items?.data?.[0]?.id;
        if (itemId) {
          await stripe.subscriptionItems.update(itemId, {
            quantity: mau,
          });
        }
      } catch {
        // usage reporting is best-effort
      }
    }
  }

  async handleWebhookEvent(event: Stripe.Event): Promise<void> {
    const stripe = getStripe();
    if (!stripe) return;

    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const tenantId = session.metadata?.tenantId;
        const internalSubId = session.metadata?.stripeSubscriptionId;
        if (!tenantId || !session.customer) break;

        const customerId = typeof session.customer === "string" ? session.customer : session.customer.id;
        const customer = await stripe.customers.retrieve(customerId).catch(() => null);
        const quantity = session.line_items?.data?.[0]?.quantity;

        const data: Prisma.StripeSubscriptionUpdateInput = {
          stripeCustomerId: customerId,
          status: "ACTIVE",
          currentPeriodEnd: session.subscription
            ? new Date(Date.now() + 30 * 24 * 3600 * 1000)
            : null,
        };
        if (quantity) data.seatsLimit = quantity;

        if (internalSubId) {
          await prisma.stripeSubscription.update({ where: { id: internalSubId }, data });
        } else {
          const existing = await prisma.stripeSubscription.findFirst({ where: { tenantId } });
          if (existing) {
            await prisma.stripeSubscription.update({ where: { id: existing.id }, data });
          } else {
            await prisma.stripeSubscription.create({
              data: { tenantId, ...data } as Prisma.StripeSubscriptionUncheckedCreateInput,
            });
          }
        }
        void customer;
        break;
      }
      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        if (!sub?.customer) break;
        const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
        await prisma.stripeSubscription.updateMany({
          where: { stripeCustomerId: customerId },
          data: { status: "CANCELLED", currentPeriodEnd: null },
        });
        break;
      }
      case "customer.subscription.updated": {
        const sub = event.data.object as Stripe.Subscription;
        if (!sub?.customer) break;
        const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
        const periodEnd = sub.items?.data?.[0]?.current_period_end
          ? new Date(sub.items.data[0].current_period_end * 1000)
          : null;
        await prisma.stripeSubscription.updateMany({
          where: { stripeCustomerId: customerId },
          data: {
            status: sub.status === "active" ? "ACTIVE" : sub.status.toUpperCase(),
            currentPeriodEnd: periodEnd,
          },
        });
        break;
      }
      default:
        break;
    }
  }
}

export const billingService = new BillingService();
