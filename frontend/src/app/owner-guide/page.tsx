import Link from "next/link";
import Footer from "@/components/Footer";
import PageShapes from "@/components/PageShapes";

export const metadata = {
  title: "Hosting Guide | RentHub",
  description: "Everything you need to know about listing and managing your property on RentHub.",
};

const steps = [
  {
    step: "01",
    title: "Create Your Listing",
    body: "Sign up as an owner and add your property. Include clear photos, accurate pricing, and a detailed description. Your listing goes live immediately — no waiting for approval.",
  },
  {
    step: "02",
    title: "Receive Booking Requests",
    body: "Guests browse listings and send booking requests with their preferred dates. You'll receive an instant notification and can review the request before confirming.",
  },
  {
    step: "03",
    title: "Confirm & Communicate",
    body: "Accept the booking to confirm it. Use the built-in chat to answer guest questions, share check-in instructions, and coordinate arrival details.",
  },
  {
    step: "04",
    title: "Get Paid via Mobile Money",
    body: "Once the booking is confirmed and the guest completes payment, funds are settled via MTN or Airtel Mobile Money. Payouts are processed promptly after check-in.",
  },
  {
    step: "05",
    title: "Manage Your Calendar",
    body: "Keep your listing up to date. Mark unavailable dates, adjust pricing for peak seasons, and suspend your listing temporarily when needed — all from your dashboard.",
  },
  {
    step: "06",
    title: "Build Your Reputation",
    body: "After each completed stay, guests can leave reviews. Great reviews drive more bookings. Respond professionally to all feedback to build trust with future guests.",
  },
];

const tips = [
  { emoji: "📸", tip: "Use at least 5 high-quality photos — well-lit rooms from multiple angles convert best." },
  { emoji: "💬", tip: "Respond to booking requests within 1 hour. Fast responses rank higher in search results." },
  { emoji: "🏷️", tip: "Price competitively. Check similar listings in your area before setting your nightly rate." },
  { emoji: "🧹", tip: "Cleanliness is the #1 factor in 5-star reviews. Set clear checkout expectations." },
  { emoji: "📍", tip: "Be specific about your location. Include nearby landmarks guests will recognise." },
];

export default function OwnerGuidePage() {
  return (
    <div className="relative min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50 overflow-hidden">
      <PageShapes />

      {/* Hero */}
      <div className="relative overflow-hidden bg-purple-900 text-white py-24 px-6 text-center">
        <PageShapes />
        <div className="relative z-10 container mx-auto max-w-2xl">
          <h1 className="text-5xl font-extrabold mb-4">Hosting Guide</h1>
          <p className="text-purple-300 text-lg mb-8">
            Everything you need to know to list your property and earn on RentHub.
          </p>
          <Link
            href="/listing/create"
            className="inline-block px-8 py-3 bg-pink-500 hover:bg-pink-600 text-white font-bold rounded-full shadow-lg transition"
          >
            List Your Property
          </Link>
        </div>
      </div>

      <div className="relative z-10 container mx-auto max-w-4xl px-6 py-16 space-y-16">
        {/* How it works */}
        <section>
          <h2 className="text-3xl font-bold text-purple-800 mb-10 text-center">How It Works</h2>
          <div className="space-y-6">
            {steps.map(({ step, title, body }) => (
              <div key={step} className="flex gap-6 bg-white/80 backdrop-blur-sm rounded-2xl shadow-sm border border-purple-100 p-6">
                <div className="text-3xl font-extrabold text-purple-200 flex-shrink-0 w-12 text-center leading-none pt-1">
                  {step}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-purple-800 mb-1">{title}</h3>
                  <p className="text-gray-600 text-sm leading-relaxed">{body}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Pro Tips */}
        <section className="relative overflow-hidden bg-purple-900 text-white rounded-2xl p-8">
          <PageShapes />
          <div className="relative z-10">
            <h2 className="text-2xl font-bold mb-6">Pro Tips for Top-Rated Hosts</h2>
            <ul className="space-y-4">
              {tips.map(({ emoji, tip }) => (
                <li key={tip} className="flex items-start gap-3">
                  <span className="text-2xl flex-shrink-0">{emoji}</span>
                  <p className="text-purple-200 text-sm leading-relaxed">{tip}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* FAQ CTA */}
        <section className="text-center">
          <h2 className="text-2xl font-bold text-purple-800 mb-4">Still have questions?</h2>
          <div className="flex justify-center gap-4 flex-wrap">
            <Link
              href="/faq-host"
              className="px-8 py-3 bg-purple-600 text-white rounded-full font-bold shadow hover:bg-purple-700 transition"
            >
              Host FAQ
            </Link>
            <Link
              href="/contact"
              className="px-8 py-3 bg-white text-purple-700 border border-purple-300 rounded-full font-bold shadow hover:bg-purple-50 transition"
            >
              Contact Support
            </Link>
          </div>
        </section>
      </div>

      <Footer />
    </div>
  );
}
