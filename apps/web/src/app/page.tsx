import Link from "next/link";
import { ArrowRight, Layers, PenLine, Shield } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { Button } from "@/components/ui/button";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-6 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-display text-2xl font-semibold tracking-tight">
          <Logo className="h-7 w-7 text-primary" />
          <span>Draft<span className="text-primary">Rex</span></span>
        </Link>
        <div className="flex items-center gap-3">
          <Button variant="ghost" asChild>
            <Link href="/login">Log in</Link>
          </Button>
          <Button asChild>
            <Link href="/signup">Get started</Link>
          </Button>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-4 pb-20 pt-16 sm:px-6 sm:pt-24">
          <div className="max-w-2xl">
            <p className="text-sm font-medium uppercase tracking-widest text-primary">
              For freelance writers
            </p>
            <h1 className="mt-4 font-display text-4xl font-semibold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              One workspace. Every client&apos;s voice.
            </h1>
            <p className="mt-6 text-lg leading-relaxed text-muted-foreground">
              Upload writing samples per client. DraftRex builds a reusable voice profile—then
              rewrites your drafts to match, without mixing styles across accounts.
            </p>
            <div className="mt-10 flex flex-wrap gap-4">
              <Button size="lg" asChild>
                <Link href="/signup">
                  Start free
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href="/login">I have an account</Link>
              </Button>
            </div>
          </div>
        </section>

        <section className="border-t border-border bg-card/40 py-20">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:grid-cols-3 sm:px-6">
            <Feature
              icon={Layers}
              title="Multi-client profiles"
              description="Keep 5–10 distinct client voices organized. Switch with one click when rewriting."
            />
            <Feature
              icon={PenLine}
              title="Sample-based analysis"
              description="Paste 3–5 real pieces per client. We extract tone, pacing, CTAs, and banned phrases."
            />
            <Feature
              icon={Shield}
              title="Facts stay intact"
              description="Rewrites preserve meaning and details—no hallucinated stats or claims."
            />
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <div className="rounded-2xl border border-border bg-card p-10 text-center sm:p-14">
            <h2 className="font-display text-3xl font-semibold">Ready to match your clients?</h2>
            <p className="mx-auto mt-3 max-w-lg text-muted-foreground">
              Create your first client profile in under five minutes. No credit card required.
            </p>
            <Button className="mt-8" size="lg" asChild>
              <Link href="/signup">Create free account</Link>
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-8 text-center text-sm text-muted-foreground">
        DraftRex · Multi-client voice matching for writers
      </footer>
    </div>
  );
}

function Feature({
  icon: Icon,
  title,
  description,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="mt-4 font-display text-lg font-semibold">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
    </div>
  );
}
