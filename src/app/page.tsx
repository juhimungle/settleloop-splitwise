"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Lock,
  Share2,
} from "lucide-react";
import CartoonHero2D from "@/components/CartoonHero2D";

const CartoonHero3D = dynamic(() => import("@/components/CartoonHero3D"), {
  ssr: false,
  loading: () => (
    <div className="h-72 sm:h-80 w-full rounded-2xl border border-[#E7E2D8] bg-[#FFFDF9] flex items-center justify-center text-sm text-slate-600">
      Loading 3D cartoon scene...
    </div>
  ),
});

const PROBLEM_SCENES = [
  {
    step: "01",
    title: "Everyone in the group can see who owes what.",
    body: "You come back from a weekend trip, or wrap up monthly rent and groceries. One person paid for the stay, another for the cab, a third for dinner. The app has done its job of keeping count.",
  },
  {
    step: "02",
    title: "Yet balances still stay open for weeks or months.",
    body: "People pay outside via UPI and forget to mark it, uneven bills feel tedious to verify, and nobody wants to feel awkward chasing friends over money.",
  },
  {
    step: "03",
    title: "Closure shouldn’t need a nudge.",
    body: "When a group can check the exact math together and credit what was already paid outside, squaring up happens naturally—without automated reminders or rewards.",
  },
];

const HOW_IT_WORKS = [
  {
    icon: FileText,
    title: "1. Paste notes",
    body: "Drop in messy trip or flatmate notes in English or Hinglish—or pick a quick sample.",
  },
  {
    icon: ClipboardCheck,
    title: "2. Check the split",
    body: "Review who paid, edit any amount, credit outside UPI payments, and answer one quick clarifying check.",
  },
  {
    icon: Share2,
    title: "3. Share the summary",
    body: "Copy a calm, auditable wrap-up note to your group chat whenever you are ready.",
  },
];

export default function LandingPage() {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const [use2DFallback, setUse2DFallback] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion) setUse2DFallback(true);
  }, [prefersReducedMotion]);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-14 space-y-20 sm:space-y-28">
      {/* 1. HERO */}
      <section className="grid gap-10 lg:grid-cols-12 items-center">
        <div className="lg:col-span-6 space-y-6">
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12]">
            Settle group bills in days, not months.
          </h1>
          <p className="text-lg text-slate-600 leading-relaxed max-w-xl">
            Turn messy trip, flatmate, or lunch notes into clear, verified
            splits and a calm wrap-up summary—without awkward reminders.
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-1">
            <Link
              href="/app"
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-6 py-3.5 text-base font-semibold text-white shadow-sm hover:bg-teal-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 transition"
            >
              Try it free
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#how-it-works"
              className="text-sm font-semibold text-slate-700 hover:text-teal-800 underline underline-offset-4"
            >
              See how it works
            </a>
          </div>
        </div>

        <div className="lg:col-span-6 space-y-2.5">
          {use2DFallback ? (
            <CartoonHero2D reducedMotion={prefersReducedMotion} />
          ) : (
            <CartoonHero3D reducedMotion={prefersReducedMotion} />
          )}
          <div className="flex items-center justify-between text-xs text-slate-600 px-1">
            <span>Friends back from a trip sorting out shared bills</span>
            <button
              type="button"
              onClick={() => setUse2DFallback((v) => !v)}
              className="font-medium underline hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded"
            >
              {use2DFallback ? "Switch to 3D scene" : "Use 2D illustration"}
            </button>
          </div>
        </div>
      </section>

      {/* 2. THE PROBLEM: 3-SCENE SCROLL STORY */}
      <section aria-labelledby="problem-heading" className="space-y-8">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-800">
            Why expenses stay open
          </p>
          <h2
            id="problem-heading"
            className="text-2xl sm:text-3xl font-bold text-slate-900"
          >
            Keeping count is easy. Closing the loop is where groups stall.
          </h2>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {PROBLEM_SCENES.map((scene, idx) => (
            <motion.article
              key={scene.step}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.45, delay: idx * 0.08 }}
              className="rounded-2xl border border-[#E7E2D8] bg-white p-6 sm:p-7 shadow-sm space-y-3"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-xs font-bold text-amber-900">
                {scene.step}
              </span>
              <h3 className="text-lg font-bold text-slate-900 leading-snug">
                {scene.title}
              </h3>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                {scene.body}
              </p>
            </motion.article>
          ))}
        </div>
      </section>

      {/* 3. HOW IT WORKS */}
      <section id="how-it-works" aria-labelledby="how-heading" className="space-y-8">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-800">
            How it works
          </p>
          <h2
            id="how-heading"
            className="text-2xl sm:text-3xl font-bold text-slate-900"
          >
            Three calm steps from messy notes to settled balances
          </h2>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {HOW_IT_WORKS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-[#E7E2D8] bg-white p-6 sm:p-7 space-y-3"
              >
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-800 border border-teal-200">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">
                  {item.title}
                </h3>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  {item.body}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. SAMPLE BEFORE & AFTER */}
      <section aria-labelledby="sample-heading" className="space-y-8">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-800">
            Before &amp; After
          </p>
          <h2
            id="sample-heading"
            className="text-2xl sm:text-3xl font-bold text-slate-900"
          >
            See what changes in under 60 seconds
          </h2>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-[#E7E2D8] bg-white p-6 sm:p-8 space-y-4">
            <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
              Before: Messy trip notes
            </span>
            <p className="rounded-xl bg-[#FAF8F5] border border-[#E7E2D8] p-4 text-sm sm:text-base text-slate-700 leading-relaxed">
              &ldquo;Goa trip: Me paid 4200 hotel, Member A paid 1800 cab,
              Member B paid 1500 dinner. Member A already sent 1000 on GPay to
              Me.&rdquo;
            </p>
            <p className="text-xs text-slate-600">
              Hard to audit quickly, easy to miss the ₹1,000 already paid via
              UPI outside the app.
            </p>
          </div>

          <div className="rounded-2xl border border-teal-200 bg-[#F0FDFA] p-6 sm:p-8 space-y-4">
            <span className="inline-block rounded-full bg-teal-700 px-3 py-1 text-xs font-semibold text-white">
              After: Verified transfer plan
            </span>
            <div className="space-y-2.5 text-sm sm:text-base text-slate-800">
              <div className="flex items-center justify-between rounded-xl bg-white border border-teal-200 px-4 py-3 font-semibold">
                <span>Member B → Me</span>
                <span className="text-teal-800">₹700</span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-white border border-teal-200 px-4 py-3 font-semibold">
                <span>Member B → Member A</span>
                <span className="text-teal-800">₹300 (UPI credit applied)</span>
              </div>
            </div>
            <p className="text-xs text-teal-900 flex items-center gap-1.5 font-medium">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              All arithmetic computed in integer-paise code—never guessed by AI.
            </p>
          </div>
        </div>
      </section>

      {/* 5. PRIVACY PROMISE & FINAL CTA */}
      <section className="rounded-2xl border border-[#E7E2D8] bg-white p-8 sm:p-12 text-center space-y-5 shadow-sm">
        <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-800 border border-teal-200">
          <Lock className="h-6 w-6" />
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
          Private by design. You stay in control.
        </h2>
        <p className="mx-auto max-w-xl text-sm sm:text-base text-slate-600 leading-relaxed">
          UPI IDs, phone numbers, emails, and real names are masked before any
          AI call. SettleLoop never moves money, holds credentials, or sends
          messages to anyone in your group.
        </p>
        <div className="pt-2">
          <Link
            href="/app"
            className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-7 py-3.5 text-base font-semibold text-white shadow-sm hover:bg-teal-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 transition"
          >
            Try it free
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
