import Footer from "@/components/Footer";
import PageShapes from "@/components/PageShapes";

export const metadata = {
  title: "Privacy Policy | RentHub",
};

const sections = [
  {
    title: "1. Information We Collect",
    body: `We collect information you provide directly: name, email address, phone number, and profile picture when you register. We also collect booking details, messages sent through the platform, and payment transaction references (we do not store full Mobile Money credentials). Automatically collected data includes IP addresses, browser type, device identifiers, and pages visited.`,
  },
  {
    title: "2. How We Use Your Information",
    body: `We use your information to: (a) create and manage your account; (b) process bookings and payments; (c) send booking confirmations, reminders, and support messages; (d) improve our platform and personalise your experience; (e) detect and prevent fraud or abuse; and (f) comply with legal obligations.`,
  },
  {
    title: "3. Information Sharing",
    body: `We share your information only when necessary. Hosts receive limited Renter details (name, contact) to facilitate a booking. Renters see Host profiles and listing details. We do not sell your personal data. We may share data with trusted service providers (payment processors, cloud storage) strictly to operate the platform, and with law enforcement when required by Ugandan law.`,
  },
  {
    title: "4. Data Storage and Security",
    body: `Your data is stored on secure cloud infrastructure. We use industry-standard encryption (TLS in transit, AES-256 at rest), HTTP-only authentication cookies, and regular security audits. Despite our efforts, no system is 100% secure — please use a strong, unique password.`,
  },
  {
    title: "5. Cookies",
    body: `We use essential cookies for authentication and session management. We do not currently use advertising or third-party tracking cookies. You may disable cookies in your browser settings, but this will affect login functionality.`,
  },
  {
    title: "6. Your Rights",
    body: `Under applicable Ugandan data protection law, you have the right to: access the personal data we hold about you; request correction of inaccurate data; request deletion of your account and associated data; and withdraw consent where processing is based on consent. Contact us at privacy@renthub.ug to exercise these rights.`,
  },
  {
    title: "7. Data Retention",
    body: `We retain account data for as long as your account is active. Booking records are retained for 7 years for financial and legal compliance. You may request deletion of your account at any time; residual records required by law will be retained in accordance with applicable retention schedules.`,
  },
  {
    title: "8. Children's Privacy",
    body: `RentHub is not directed at children under 18. We do not knowingly collect personal data from minors. If you believe a minor has registered, contact us and we will promptly delete the account.`,
  },
  {
    title: "9. Changes to This Policy",
    body: `We may update this policy periodically. Significant changes will be communicated via email or an in-app notification. Continued use of RentHub after changes constitutes acceptance of the revised policy.`,
  },
  {
    title: "10. Contact",
    body: `For privacy-related queries or to exercise your data rights, contact our Data Protection Officer at privacy@renthub.ug or write to RentHub, Kampala, Uganda.`,
  },
];

export default function PrivacyPage() {
  return (
    <div className="relative min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50 overflow-hidden">
      <PageShapes />

      {/* Hero */}
      <div className="relative overflow-hidden bg-purple-900 text-white py-24 px-6 text-center">
        <PageShapes />
        <div className="relative z-10 container mx-auto max-w-xl">
          <h1 className="text-5xl font-extrabold mb-4">Privacy Policy</h1>
          <p className="text-purple-300 text-sm">Effective date: 1 June 2026</p>
        </div>
      </div>

      <div className="relative z-10 container mx-auto max-w-3xl px-6 py-16">
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-md border border-purple-100 p-8 md:p-12 space-y-8">
          <p className="text-gray-600 text-sm leading-relaxed">
            RentHub (&quot;we&quot;, &quot;our&quot;, &quot;us&quot;) is committed to protecting your personal information. This policy
            explains what data we collect, why we collect it, and how we use it when you use our platform.
          </p>
          {sections.map(({ title, body }) => (
            <section key={title}>
              <h2 className="text-lg font-bold text-purple-800 mb-2">{title}</h2>
              <p className="text-gray-600 text-sm leading-relaxed">{body}</p>
            </section>
          ))}
          <p className="text-gray-400 text-xs pt-4 border-t border-gray-100">
            For privacy inquiries:{" "}
            <a href="mailto:privacy@renthub.ug" className="text-purple-600 hover:underline">
              privacy@renthub.ug
            </a>
          </p>
        </div>
      </div>

      <Footer />
    </div>
  );
}
