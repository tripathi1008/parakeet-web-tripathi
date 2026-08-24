import type { Metadata } from "next";
import { Check } from "lucide-react";
import { Badge, Button, Card } from "@/components/ui";
import { PageBody, PageHeader } from "@/components/app/page-header";
import { SubmitButton } from "@/components/app/submit-button";
import { choosePlanAction, topUpAction } from "@/app/(app)/actions";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { CREDIT_PACKS, SUBSCRIPTION_PLANS, type Plan } from "@/lib/content";
import { secondsRemainingLabel } from "@/lib/billing";
import { cn, formatCredits, formatRelative } from "@/lib/utils";

export const metadata: Metadata = { title: "Credits & plans" };

export default async function UpgradePage() {
  const user = await requireUser();

  const [profile, ledger] = await Promise.all([
    db.user.findUnique({
      where: { id: user.id },
      select: { credits: true, plan: true, planExpiresAt: true },
    }),
    db.creditEntry.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        amount: true,
        reason: true,
        note: true,
        createdAt: true,
      },
    }),
  ]);

  const credits = profile?.credits ?? 0;

  return (
    <>
      <PageHeader
        title="Credits & plans"
        description="0.5 credit buys 30 minutes of call time. Calls under a minute are free."
      />

      <PageBody className="space-y-8">
        {/* --- balance ------------------------------------------------------- */}
        <Card className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <p className="text-[12.5px] tracking-wide text-muted-foreground uppercase">
              Balance
            </p>
            <p className="mt-1 font-display text-3xl leading-none font-semibold text-foreground">
              {formatCredits(credits)}
              <span className="ml-1.5 text-base font-normal text-muted-foreground">
                credits
              </span>
            </p>
            <p className="mt-1.5 text-[13px] text-muted-foreground">
              About {secondsRemainingLabel(credits)} of call time left.
            </p>
          </div>
          <div className="text-right">
            <p className="text-[12.5px] tracking-wide text-muted-foreground uppercase">
              Plan
            </p>
            <Badge tone={profile?.plan === "free" ? "muted" : "brand"} className="mt-1.5">
              {profile?.plan ?? "free"}
            </Badge>
            {profile?.planExpiresAt ? (
              <p className="mt-1.5 text-[12.5px] text-muted-foreground">
                Renews {formatRelative(profile.planExpiresAt)}
              </p>
            ) : null}
          </div>
        </Card>

        <p className="rounded-xl border border-promo-line bg-promo-surface px-4 py-2.5 text-[13px] text-promo-text dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          No payment provider is connected in this build. The buttons below grant
          credits straight away and write a ledger entry saying no money changed
          hands.
        </p>

        {/* --- packs -------------------------------------------------------- */}
        <section>
          <h2 className="mb-1 text-lg">Credit packs</h2>
          <p className="mb-4 text-[13.5px] text-muted-foreground">
            One-off, never expire. Best if you have a handful of interviews coming up.
          </p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {CREDIT_PACKS.map((pack) => (
              <PlanCard key={pack.id} plan={pack} action={topUpAction} field="pack" />
            ))}
          </div>
        </section>

        {/* --- plans -------------------------------------------------------- */}
        <section>
          <h2 className="mb-1 text-lg">Subscriptions</h2>
          <p className="mb-4 text-[13.5px] text-muted-foreground">
            Unmetered call time for the period, granted as a large credit balance.
          </p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SUBSCRIPTION_PLANS.map((plan) => (
              <PlanCard
                key={plan.id}
                plan={plan}
                action={choosePlanAction}
                field="plan"
                current={profile?.plan === plan.id}
              />
            ))}
          </div>
        </section>

        {/* --- ledger ------------------------------------------------------- */}
        <section>
          <h2 className="mb-4 text-lg">Recent activity</h2>
          {ledger.length === 0 ? (
            <p className="text-[13.5px] text-muted-foreground">Nothing yet.</p>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-landing-line dark:border-border">
              <table className="w-full text-left">
                <tbody className="divide-y divide-border">
                  {ledger.map((entry) => (
                    <tr key={entry.id} className="bg-landing-raised dark:bg-card">
                      <td className="px-4 py-2.5 text-[13px] text-foreground">
                        {REASON_LABEL[entry.reason] ?? entry.reason}
                        {entry.note ? (
                          <span className="block text-[12px] text-muted-foreground">
                            {entry.note}
                          </span>
                        ) : null}
                      </td>
                      <td className="px-4 py-2.5 text-right text-[12.5px] whitespace-nowrap text-muted-foreground">
                        {formatRelative(entry.createdAt)}
                      </td>
                      <td
                        className={cn(
                          "px-4 py-2.5 text-right font-mono text-[13px] tabular-nums whitespace-nowrap",
                          entry.amount < 0
                            ? "text-muted-foreground"
                            : "text-brand-700 dark:text-brand-400",
                        )}
                      >
                        {entry.amount > 0 ? "+" : ""}
                        {formatCredits(entry.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </PageBody>
    </>
  );
}

function PlanCard({
  plan,
  action,
  field,
  current = false,
}: {
  plan: Plan;
  action: (formData: FormData) => Promise<void>;
  field: "pack" | "plan";
  current?: boolean;
}) {
  return (
    <Card
      className={cn(
        "flex flex-col p-5",
        plan.featured && "border-brand-300 ring-1 ring-brand-300 dark:border-brand-700 dark:ring-brand-800",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-[15px] font-semibold text-foreground">{plan.name}</h3>
        {plan.badge ? <Badge tone="brand">{plan.badge}</Badge> : null}
      </div>

      <p className="mt-2">
        <span className="font-display text-2xl font-semibold text-foreground">
          {plan.price}
        </span>
        <span className="text-[13px] text-muted-foreground">{plan.period}</span>
      </p>
      {plan.note ? (
        <p className="mt-1 text-[12.5px] text-muted-foreground">{plan.note}</p>
      ) : null}

      <ul className="mt-4 flex-1 space-y-1.5">
        {plan.features.map((feature) => (
          <li key={feature} className="flex gap-2 text-[13px] text-foreground/85">
            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" />
            {feature}
          </li>
        ))}
      </ul>

      <form action={action} className="mt-5">
        <input type="hidden" name={field} value={plan.id} />
        {current ? (
          <Button variant="outline" size="sm" className="w-full" disabled>
            Current plan
          </Button>
        ) : (
          <SubmitButton
            variant={plan.featured ? "primary" : "outline"}
            size="sm"
            className="w-full"
            pendingLabel="Granting…"
          >
            {plan.cta}
          </SubmitButton>
        )}
      </form>
    </Card>
  );
}

const REASON_LABEL: Record<string, string> = {
  signup_grant: "Welcome credit",
  call_usage: "Call time",
  topup: "Credit pack",
  plan_grant: "Plan credit",
  refund: "Refund",
};
