import type { Metadata } from "next";
import { Bullets, LegalPage, Section } from "@/components/marketing/legal-page";

export const metadata: Metadata = {
  title: "Terms & conditions",
  description: "The rules for using this application.",
};

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms & conditions"
      updated="24 August 2026"
      intro={
        <p>
          By creating an account you agree to what follows. If you do not, do not use
          the service.
        </p>
      }
    >
      <Section title="What the service is">
        <p>
          A real-time transcription and answer-suggestion tool. It listens to a
          conversation you are part of, detects questions, and suggests answers using
          a large language model grounded in documents you upload.
        </p>
        <p>
          It suggests. It does not verify. Model output can be confidently wrong, and
          anything you repeat aloud is your statement, not the model&rsquo;s.
        </p>
      </Section>

      <Section title="Acceptable use">
        <p>You must not use the service:</p>
        <Bullets
          items={[
            "To record or transcribe a conversation without the consent every participant is entitled to under the law that applies to you.",
            "In an examination, certification, or assessment whose rules forbid outside assistance.",
            "To misrepresent your identity, qualifications, or authorship to an employer or a client.",
            "To process other people's personal data that you have no lawful basis to process.",
            "To generate content that is unlawful, harassing, or designed to deceive someone to their detriment.",
          ]}
        />
        <p>
          Interview assistance sits close to some of these lines. Where an interviewer
          has told you what help is permitted, that instruction governs — the
          existence of this tool does not change it.
        </p>
      </Section>

      <Section title="Your account">
        <p>
          One person per account. You are responsible for what happens under yours,
          including anything done by someone you shared your password with. Tell us
          promptly if you think it has been compromised.
        </p>
      </Section>

      <Section title="Credits and billing">
        <p>
          Call time is billed in credits: 0.5 credit per started 30-minute block.
          Calls shorter than one minute are free. Credits are consumed as a call runs,
          and a call ends automatically when the balance reaches zero.
        </p>
        <p>
          Credits bought as a pack do not expire. Subscription credit grants last for
          the billing period.
        </p>
      </Section>

      <Section title="No warranty">
        <p>
          The service is provided as is. Transcription accuracy depends on audio
          quality, accent, and background noise. Answer quality depends on the model
          and on the documents you supply. Neither is guaranteed, and neither is fit
          for any purpose you have not tested yourself.
        </p>
      </Section>

      <Section title="Limitation of liability">
        <p>
          To the extent the law allows, liability is limited to the amount you paid in
          the three months before the claim arose. Nothing here excludes liability
          that cannot lawfully be excluded.
        </p>
        <p>
          Specifically excluded: any loss arising from a decision someone made because
          of something a model generated, including an interview outcome, a hiring
          decision, or a commitment made on a call.
        </p>
      </Section>

      <Section title="Termination">
        <p>
          You can delete your account at any time. We may suspend an account that
          breaches the acceptable-use section above, and will say why when we do.
        </p>
      </Section>

      <Section title="Changes">
        <p>
          These terms can change. Material changes will be announced before they take
          effect; continuing to use the service afterwards is acceptance of them.
        </p>
      </Section>
    </LegalPage>
  );
}
