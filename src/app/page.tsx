"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import CartoonFriendsIllustration from "@/components/CartoonHero2D";

const CartoonHero3D = dynamic(() => import("@/components/CartoonHero3D"), {
  ssr: false,
  loading: () => <CartoonFriendsIllustration />,
});

export default function LandingPage() {
  const [use2D, setUse2D] = useState(false);

  return (
    <div className="bg-[#F5F6FD] text-[#161A3A]">
      {/* Hero */}
      <section className="mx-auto max-w-[1160px] px-6 pt-10 pb-16 sm:pb-20 flex flex-wrap items-center gap-12">
        <div className="flex-1 basis-[320px] w-full min-w-0 flex flex-col items-start gap-6">
          <h1 className="font-display text-4xl sm:text-[60px] font-bold leading-[1.08] tracking-tight text-[#161A3A]">
            Trip’s over. Now sort the money.
          </h1>
          <p className="text-lg sm:text-[20px] text-[#464B6B] leading-relaxed">
            Paste your messy notes in English or Hinglish. Check the details,
            then see exactly who pays whom and why.
          </p>
          <Link
            href="/app"
            className="rounded-full bg-[#3438B8] px-8 py-4 text-lg font-semibold text-white hover:bg-[#232680] transition-colors"
          >
            Try the Goa trip sample
          </Link>
          <p className="text-sm text-[#464B6B]">
            No login. No payments. No reminders sent to anyone.
          </p>
        </div>

        <div className="flex-1 basis-[320px] w-full min-w-0 space-y-2.5">
          {use2D ? <CartoonFriendsIllustration /> : <CartoonHero3D />}
          <div className="flex justify-end px-2">
            <button
              type="button"
              onClick={() => setUse2D((v) => !v)}
              className="text-xs font-medium text-[#464B6B] underline hover:text-[#161A3A] cursor-pointer"
            >
              {use2D ? "Switch to 3D scene" : "Use 2D illustration"}
            </button>
          </div>
        </div>
      </section>

      {/* Three steps */}
      <section className="bg-white py-16 sm:py-20 px-6">
        <div className="mx-auto max-w-[1112px] flex flex-col gap-8">
          <h2 className="font-display text-3xl sm:text-[40px] font-bold text-[#161A3A]">
            Three steps, no spreadsheet
          </h2>
          <div className="grid gap-6 md:grid-cols-3">
            <div className="rounded-[24px] bg-[#F5F6FD] p-8">
              <div className="font-display text-4xl font-bold text-[#3438B8]">
                1
              </div>
              <h3 className="mt-2 text-[22px] font-semibold text-[#161A3A]">
                Paste notes
              </h3>
              <p className="mt-2 text-[#464B6B]">
                Write it the way you’d text a friend.
              </p>
            </div>
            <div className="rounded-[24px] bg-[#F5F6FD] p-8">
              <div className="font-display text-4xl font-bold text-[#A84B0C]">
                2
              </div>
              <h3 className="mt-2 text-[22px] font-semibold text-[#161A3A]">
                Check the details
              </h3>
              <p className="mt-2 text-[#464B6B]">
                Fix any payer, amount or person before the maths.
              </p>
            </div>
            <div className="rounded-[24px] bg-[#F5F6FD] p-8">
              <div className="font-display text-4xl font-bold text-[#0C6B61]">
                3
              </div>
              <h3 className="mt-2 text-[22px] font-semibold text-[#161A3A]">
                Share the summary
              </h3>
              <p className="mt-2 text-[#464B6B]">
                Copy it and send it yourself, if you want to.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Before / After */}
      <section className="mx-auto max-w-[1112px] px-6 py-16 sm:py-20 grid gap-8 md:grid-cols-2">
        <div>
          <h2 className="font-display mb-4 text-3xl sm:text-[40px] font-bold text-[#161A3A]">
            From this…
          </h2>
          <div className="rounded-[24px] bg-white p-8 text-lg text-[#161A3A]">
            “Goa trip: Me paid 4200 hotel, Member A paid 1800 cab, Member B paid
            1500 dinner. Member A already sent 1000 on GPay to Me.”
          </div>
        </div>
        <div>
          <h2 className="font-display mb-4 text-3xl sm:text-[40px] font-bold text-[#161A3A]">
            …to this
          </h2>
          <div className="rounded-[24px] bg-[#161A3A] p-8 text-white flex flex-col gap-3">
            <div className="text-[22px] font-semibold">
              Member B pays Me ₹700
            </div>
            <div className="text-[22px] font-semibold">
              Member B pays Member A ₹300
            </div>
            <div className="text-[#C9CCEB]">
              ₹7,500 split equally is ₹2,500 each. Member A’s ₹1,000 is already
              counted.
            </div>
          </div>
        </div>
      </section>

      {/* Privacy Promise */}
      <section className="bg-[#3438B8] px-6 py-16 sm:py-20 text-center text-white">
        <h2 className="font-display mb-3 text-3xl sm:text-[40px] font-bold">
          Your money stays with you
        </h2>
        <p className="mx-auto mb-7 max-w-[640px] text-lg text-white/95">
          SettleLoop never moves money or contacts your group. Please leave out
          UPI IDs, phone numbers, bank details and real names.
        </p>
        <Link
          href="/app"
          className="inline-block rounded-full bg-white px-8 py-4 font-semibold text-[#232680] hover:bg-[#DFE1FB] transition-colors"
        >
          Try it free
        </Link>
      </section>
    </div>
  );
}
