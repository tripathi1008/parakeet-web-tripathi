import type { Metadata } from "next";
import { Bullets, LegalPage, Section } from "@/components/marketing/legal-page";

export const metadata: Metadata = {
  title: "Refund policy",
  description: "When you get your money back, and when you do not.",
};

export default function RefundPolicyPage() {
  return (
    <LegalPage
      title="Refund policy"
      updated="24 August 2026"
      intro={
        <p>
          Short version: if the product did not work, you get your money back. If it
          worked and you did not like the answers, you do not.
        </p>
      }
    >
      <Section title="Refunded">
        <Bullets
          items={[
            "The service was unavailable, or answers failed to generate, during a call you paid for. The credits for that call are returned.",
            "You were charged twice for the same purchase.",
            "You bought a subscription and cancelled within 48 hours without starting a call.",
            "Transcription never worked on your setup and support could not fix it.",
          ]}
        />
      </Section>

      <Section title="Not refunded">
        <Bullets
          items={[
            "Credits already spent on completed calls.",
            "Dissatisfaction with the content of a model's answer, which is inherently variable.",
            "An interview, assessment, or sales call that did not go the way you wanted.",
            "Accounts suspended for breaching the acceptable-use section of the terms.",
            "Subscription periods already elapsed. Cancelling stops the next renewal; it does not refund the current period.",
          ]}
        />
      </Section>

      <Section title="How to ask">
        <p>
          Email support with the account email address and, if it is about a specific
          call, the session name and roughly when it happened. Requests are answered
          within three working days. Approved refunds go back to the original payment
          method and usually take five to ten days to appear.
        </p>
      </Section>

      <Section title="Credits versus money">
        <p>
          Where a call failed through no fault of yours, credits are returned rather
          than cash — you keep the call time you paid for. If you would rather have
          the money, say so and it will be refunded instead.
        </p>
      </Section>
    </LegalPage>
  );
}
