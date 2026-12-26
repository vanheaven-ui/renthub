import Link from "next/link";
import Footer from "@/components/Footer";
import PageShapes from "@/components/PageShapes";

export const metadata = {
  title: "Blog | RentHub",
  description: "Tips, guides, and insights for renters and property owners in Uganda.",
};

const posts = [
  {
    slug: "#",
    category: "Renter Tips",
    title: "How to Find the Perfect Short-Term Rental in Kampala",
    excerpt:
      "From Kololo to Ntinda, we break down the best neighbourhoods for short stays and what to look for in a quality listing.",
    date: "May 20, 2026",
    readTime: "4 min read",
    emoji: "🏙️",
  },
  {
    slug: "#",
    category: "Hosting",
    title: "5 Ways to Make Your Listing Stand Out on RentHub",
    excerpt:
      "Great photos, accurate descriptions, and fast responses are just the start. Learn what top-rated hosts do differently.",
    date: "Apr 30, 2026",
    readTime: "6 min read",
    emoji: "⭐",
  },
  {
    slug: "#",
    category: "Payments",
    title: "Mobile Money for Rentals: A Complete Guide",
    excerpt:
      "Everything you need to know about paying and receiving rent via MTN Mobile Money and Airtel Money on RentHub.",
    date: "Apr 12, 2026",
    readTime: "5 min read",
    emoji: "📱",
  },
  {
    slug: "#",
    category: "Safety",
    title: "Renting Safely in Uganda: Red Flags to Watch Out For",
    excerpt:
      "Know the warning signs of fraudulent listings and how RentHub's verification process keeps you protected.",
    date: "Mar 28, 2026",
    readTime: "7 min read",
    emoji: "🔒",
  },
  {
    slug: "#",
    category: "Hosting",
    title: "Pricing Your Property: A Data-Driven Approach",
    excerpt:
      "Learn how to set competitive nightly rates by analysing demand, seasonality, and comparable listings in your area.",
    date: "Mar 10, 2026",
    readTime: "5 min read",
    emoji: "💰",
  },
  {
    slug: "#",
    category: "Travel",
    title: "Weekend Escapes: Top Getaways Near Kampala",
    excerpt:
      "Entebbe, Jinja, and beyond — the best short-trip destinations and where to stay when you get there.",
    date: "Feb 22, 2026",
    readTime: "4 min read",
    emoji: "🌿",
  },
];

const categoryColors: Record<string, string> = {
  "Renter Tips": "bg-blue-100 text-blue-700",
  Hosting: "bg-purple-100 text-purple-700",
  Payments: "bg-green-100 text-green-700",
  Safety: "bg-red-100 text-red-700",
  Travel: "bg-amber-100 text-amber-700",
};

export default function BlogPage() {
  return (
    <div className="relative min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50 overflow-hidden">
      <PageShapes />

      {/* Hero */}
      <div className="relative overflow-hidden bg-purple-900 text-white py-24 px-6 text-center">
        <PageShapes />
        <div className="relative z-10 container mx-auto max-w-xl">
          <h1 className="text-5xl font-extrabold mb-4">RentHub Blog</h1>
          <p className="text-purple-300 text-lg">
            Tips, guides, and stories for Uganda&apos;s rental community.
          </p>
        </div>
      </div>

      <div className="relative z-10 container mx-auto max-w-5xl px-6 py-16">
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {posts.map((post) => (
            <Link
              key={post.title}
              href={post.slug}
              className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-md border border-purple-100 overflow-hidden hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col"
            >
              <div className="h-36 bg-gradient-to-br from-purple-100 to-pink-100 flex items-center justify-center text-6xl">
                {post.emoji}
              </div>
              <div className="p-5 flex flex-col flex-1">
                <span
                  className={`text-xs font-bold px-2.5 py-1 rounded-full w-fit mb-3 ${
                    categoryColors[post.category] ?? "bg-gray-100 text-gray-600"
                  }`}
                >
                  {post.category}
                </span>
                <h2 className="text-base font-bold text-purple-900 mb-2 leading-snug flex-1">
                  {post.title}
                </h2>
                <p className="text-gray-500 text-sm leading-relaxed mb-4 line-clamp-3">
                  {post.excerpt}
                </p>
                <div className="flex items-center justify-between text-xs text-gray-400 mt-auto pt-3 border-t border-gray-100">
                  <span>{post.date}</span>
                  <span>{post.readTime}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>

        <div className="text-center mt-16">
          <p className="text-gray-400 text-sm">More articles coming soon. Check back regularly!</p>
        </div>
      </div>

      <Footer />
    </div>
  );
}
