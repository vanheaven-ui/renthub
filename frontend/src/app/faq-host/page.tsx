"use client";

import { useState } from "react";
import Link from "next/link";
import Footer from "@/components/Footer";
import PageShapes from "@/components/PageShapes";
import { ChevronDownIcon } from "@heroicons/react/24/outline";

const faqs = [
  {
    q: "How do I create a listing on RentHub?",
    a: "Register as an owner, then click 'List Your Property' from your dashboard. Fill in your property details, upload photos, and set your nightly rate. Your listing goes live immediately.",
  },
  {
    q: "Is there a fee to list my property?",
    a: "Listing your property on RentHub is free. We charge a small service fee on completed bookings, which is deducted from the payout before it reaches you.",
  },
  {
    q: "How do I receive payments?",
    a: "Payments are processed via MTN Mobile Money or Airtel Money. Once a booking is confirmed and the guest completes payment, funds are transferred to your registered Mobile Money number.",
  },
  {
    q: "Can I reject or cancel a booking?",
    a: "Yes. You can decline a pending booking request from your bookings dashboard. For confirmed bookings, contact support if you need to cancel — this may affect your host rating.",
  },
  {
    q: "What happens if a guest damages my property?",
    a: "Document any damage with photos immediately. Contact our support team within 48 hours of the guest's checkout. We will help facilitate resolution between both parties.",
  },
  {
    q: "How do I temporarily deactivate my listing?",
    a: "From 'My Listings', click the toggle on your listing card to suspend it. Suspended listings are hidden from search results but all your data is preserved. You can reactivate anytime.",
  },
  {
    q: "Can I set different prices for weekends or peak seasons?",
    a: "Currently, pricing is set as a fixed nightly rate. We are working on dynamic pricing and seasonal rate features — expected in a future update.",
  },
  {
    q: "How do guest reviews work?",
    a: "After a booking is marked as completed, guests can leave a star rating and written review. Reviews are public and contribute to your overall listing rating. Owners can respond to reviews from the dashboard.",
  },
  {
    q: "How do I update my listing photos or description?",
    a: "Go to 'My Listings', then click 'Edit' on the listing you want to update. You can add or remove photos, change your description, price, or location at any time.",
  },
  {
    q: "What if a guest doesn't check in?",
    a: "If a guest misses their check-in without communication, contact RentHub support. For confirmed and paid bookings, our support team will guide the cancellation and payout process.",
  },
];

function FAQItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-sm border border-purple-100 overflow-hidden">
      <button
        className="w-full flex items-center justify-between px-6 py-5 text-left gap-4"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <span className="font-semibold text-purple-900 text-sm md:text-base">{q}</span>
        <ChevronDownIcon
          className={`w-5 h-5 text-purple-400 flex-shrink-0 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <div className="px-6 pb-5 text-sm text-gray-600 leading-relaxed border-t border-purple-50 pt-4">
          {a}
        </div>
      )}
    </div>
  );
}

export default function HostFAQPage() {
  return (
    <div className="relative min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50 overflow-hidden">
      <PageShapes />

      {/* Hero */}
      <div className="relative overflow-hidden bg-purple-900 text-white py-24 px-6 text-center">
        <PageShapes />
        <div className="relative z-10 container mx-auto max-w-xl">
          <h1 className="text-5xl font-extrabold mb-4">Host FAQ</h1>
          <p className="text-purple-300 text-lg">
            Answers to the most common questions from RentHub property owners.
          </p>
        </div>
      </div>

      <div className="relative z-10 container mx-auto max-w-3xl px-6 py-16">
        <div className="space-y-3">
          {faqs.map(({ q, a }) => (
            <FAQItem key={q} q={q} a={a} />
          ))}
        </div>

        <div className="relative overflow-hidden mt-16 bg-purple-900 text-white rounded-2xl p-8 text-center">
          <PageShapes />
          <div className="relative z-10">
            <h2 className="text-xl font-bold mb-3">Didn&apos;t find your answer?</h2>
            <p className="text-purple-300 text-sm mb-6">
              Our support team is available Monday–Friday, 8am–6pm EAT.
            </p>
            <div className="flex justify-center gap-4 flex-wrap">
              <Link
                href="/contact"
                className="px-6 py-2.5 bg-pink-500 hover:bg-pink-600 text-white font-bold rounded-full transition"
              >
                Contact Support
              </Link>
              <Link
                href="/owner-guide"
                className="px-6 py-2.5 bg-white/10 hover:bg-white/20 text-white font-bold rounded-full transition"
              >
                Hosting Guide
              </Link>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
