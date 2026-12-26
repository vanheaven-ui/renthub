import Link from "next/link";
import Footer from "@/components/Footer";
import PageShapes from "@/components/PageShapes";

export const metadata = {
  title: "About Us | RentHub",
  description: "Learn about RentHub — Uganda's premier short-term rental platform.",
};

export default function AboutPage() {
  return (
    <div className="relative min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50 overflow-hidden">
      {/* Full-page subtle shapes */}
      <PageShapes />

      {/* Hero */}
      <div className="relative overflow-hidden bg-purple-900 text-white py-24 px-6 text-center">
        <PageShapes />
        <div className="relative z-10 container mx-auto max-w-2xl">
          <h1 className="text-5xl font-extrabold mb-4">About RentHub</h1>
          <p className="text-purple-300 text-lg">
            Connecting Ugandans with quality short-term rentals — secured by Mobile Money and powered by AI.
          </p>
        </div>
      </div>

      <div className="relative z-10 container mx-auto max-w-4xl px-6 py-16 space-y-16">
        {/* Mission */}
        <section className="text-center">
          <h2 className="text-3xl font-bold text-purple-800 mb-4">Our Mission</h2>
          <p className="text-gray-600 leading-relaxed text-lg max-w-2xl mx-auto">
            RentHub was built to make renting in Uganda simple, safe, and transparent. We believe
            every traveller deserves a comfortable stay and every property owner deserves a reliable
            platform to grow their rental business.
          </p>
        </section>

        {/* Values */}
        <section>
          <h2 className="text-3xl font-bold text-purple-800 mb-8 text-center">What We Stand For</h2>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              { icon: "🔒", title: "Trust & Safety", body: "Verified listings, secure Mobile Money payments, and 24/7 support keep every booking protected." },
              { icon: "🤝", title: "Community First", body: "We invest in Ugandan hosts and guests — growing local economies one stay at a time." },
              { icon: "⚡", title: "Simplicity", body: "From searching to checking in, every step is designed to be frictionless for both renters and owners." },
            ].map(({ icon, title, body }) => (
              <div key={title} className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-md p-6 text-center border border-purple-100">
                <div className="text-4xl mb-3">{icon}</div>
                <h3 className="text-lg font-bold text-purple-800 mb-2">{title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Story */}
        <section className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-md p-8 border border-purple-100">
          <h2 className="text-2xl font-bold text-purple-800 mb-4">Our Story</h2>
          <p className="text-gray-600 leading-relaxed mb-4">
            RentHub started with a simple observation: finding quality short-term accommodation in Uganda
            was unnecessarily difficult. Listings were scattered across social media groups, payments
            were informal, and neither renters nor owners had any real protection.
          </p>
          <p className="text-gray-600 leading-relaxed">
            We built RentHub to solve exactly that — a centralised platform where listings are verified,
            payments are handled through trusted Mobile Money channels, and an AI assistant is always on
            hand to answer questions about renting in Uganda.
          </p>
        </section>

        {/* CTA */}
        <section className="text-center">
          <h2 className="text-2xl font-bold text-purple-800 mb-4">Ready to explore?</h2>
          <div className="flex justify-center gap-4 flex-wrap">
            <Link
              href="/"
              className="px-8 py-3 bg-purple-600 text-white rounded-full font-bold shadow hover:bg-purple-700 transition"
            >
              Browse Listings
            </Link>
            <Link
              href="/contact"
              className="px-8 py-3 bg-white text-purple-700 border border-purple-300 rounded-full font-bold shadow hover:bg-purple-50 transition"
            >
              Contact Us
            </Link>
          </div>
        </section>
      </div>

      <Footer />
    </div>
  );
}
