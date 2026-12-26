import Link from "next/link";
import Footer from "@/components/Footer";
import PageShapes from "@/components/PageShapes";

export const metadata = {
  title: "Sitemap | RentHub",
};

const sitemapGroups = [
  {
    title: "Main",
    links: [
      { label: "Home / Browse Listings", href: "/" },
      { label: "Login", href: "/login" },
      { label: "Register", href: "/register" },
    ],
  },
  {
    title: "Discover",
    links: [
      { label: "About Us", href: "/about" },
      { label: "Blog", href: "/blog" },
      { label: "Contact", href: "/contact" },
    ],
  },
  {
    title: "Hosting",
    links: [
      { label: "List Your Property", href: "/listing/create" },
      { label: "My Listings", href: "/listing/my-listings" },
      { label: "Hosting Guide", href: "/owner-guide" },
      { label: "Host FAQ", href: "/faq-host" },
    ],
  },
  {
    title: "Renting",
    links: [
      { label: "Browse All Listings", href: "/" },
      { label: "My Bookings", href: "/booking/my-bookings" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Terms of Service", href: "/terms" },
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Sitemap", href: "/sitemap" },
    ],
  },
];

export default function SitemapPage() {
  return (
    <div className="relative min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50 overflow-hidden">
      <PageShapes />

      {/* Hero */}
      <div className="relative overflow-hidden bg-purple-900 text-white py-24 px-6 text-center">
        <PageShapes />
        <div className="relative z-10 container mx-auto max-w-xl">
          <h1 className="text-5xl font-extrabold mb-4">Sitemap</h1>
          <p className="text-purple-300 text-lg">All pages on RentHub at a glance.</p>
        </div>
      </div>

      <div className="relative z-10 container mx-auto max-w-4xl px-6 py-16">
        <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-8">
          {sitemapGroups.map(({ title, links }) => (
            <div key={title} className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-sm border border-purple-100 p-6">
              <h2 className="text-sm font-bold text-purple-400 uppercase tracking-widest mb-4">
                {title}
              </h2>
              <ul className="space-y-2">
                {links.map(({ label, href }) => (
                  <li key={href}>
                    <Link
                      href={href}
                      className="text-sm text-gray-700 hover:text-pink-600 transition-colors flex items-center gap-1.5"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-purple-300 flex-shrink-0" />
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <Footer />
    </div>
  );
}
