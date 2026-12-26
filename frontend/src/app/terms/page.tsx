import Footer from "@/components/Footer";
import PageShapes from "@/components/PageShapes";

export const metadata = {
  title: "Terms of Service | RentHub",
};

const sections = [
  {
    title: "1. Acceptance of Terms",
    body: `By accessing or using RentHub, you agree to be bound by these Terms of Service and all applicable laws and regulations. If you do not agree with any of these terms, you are prohibited from using or accessing this platform.`,
  },
  {
    title: "2. Use of the Platform",
    body: `RentHub provides a marketplace connecting property owners ("Hosts") with guests ("Renters") for short-term accommodation in Uganda. You must be at least 18 years old to use this platform. You are responsible for maintaining the confidentiality of your account credentials and for all activities that occur under your account.`,
  },
  {
    title: "3. Listings and Bookings",
    body: `Hosts are solely responsible for the accuracy of their listings, including descriptions, photos, and pricing. RentHub does not own, manage, or control any listed properties. Bookings are contracts directly between Host and Renter. RentHub facilitates the transaction but is not a party to the rental agreement.`,
  },
  {
    title: "4. Payments",
    body: `All payments are processed via Mobile Money (MTN or Airtel). By initiating a payment you authorise the corresponding Mobile Money transaction. RentHub charges a service fee on completed bookings. Refunds are subject to the cancellation policy agreed at the time of booking.`,
  },
  {
    title: "5. Cancellations and Refunds",
    body: `Cancellation policies are defined per listing. Renters who cancel a confirmed, paid booking must contact the Host directly. RentHub support can facilitate disputes but does not guarantee refunds unless the listing was materially misrepresented.`,
  },
  {
    title: "6. Prohibited Conduct",
    body: `You may not use RentHub to: (a) post false or misleading listings; (b) harass, threaten, or defraud other users; (c) violate any applicable laws or regulations; (d) attempt to circumvent the platform's payment system; or (e) engage in any activity that disrupts or damages the platform.`,
  },
  {
    title: "7. Intellectual Property",
    body: `All content on RentHub — including text, graphics, logos, and software — is the property of RentHub or its content suppliers and is protected by Ugandan and international copyright laws. You may not reproduce or distribute any content without prior written consent.`,
  },
  {
    title: "8. Limitation of Liability",
    body: `RentHub is provided "as is". We make no warranties, express or implied, regarding the platform's availability, accuracy, or fitness for a particular purpose. To the fullest extent permitted by law, RentHub shall not be liable for any indirect, incidental, or consequential damages arising from your use of the platform.`,
  },
  {
    title: "9. Changes to Terms",
    body: `RentHub reserves the right to modify these terms at any time. Changes will be posted on this page with an updated effective date. Continued use of the platform after changes constitutes acceptance of the new terms.`,
  },
  {
    title: "10. Governing Law",
    body: `These terms shall be governed by and construed in accordance with the laws of the Republic of Uganda. Any disputes shall be subject to the exclusive jurisdiction of the courts of Uganda.`,
  },
];

export default function TermsPage() {
  return (
    <div className="relative min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50 overflow-hidden">
      <PageShapes />

      {/* Hero */}
      <div className="relative overflow-hidden bg-purple-900 text-white py-24 px-6 text-center">
        <PageShapes />
        <div className="relative z-10 container mx-auto max-w-xl">
          <h1 className="text-5xl font-extrabold mb-4">Terms of Service</h1>
          <p className="text-purple-300 text-sm">Effective date: 1 June 2026</p>
        </div>
      </div>

      <div className="relative z-10 container mx-auto max-w-3xl px-6 py-16">
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-md border border-purple-100 p-8 md:p-12 space-y-8">
          <p className="text-gray-600 text-sm leading-relaxed">
            Please read these Terms of Service carefully before using the RentHub platform. These terms
            govern your access to and use of RentHub&apos;s website and services.
          </p>
          {sections.map(({ title, body }) => (
            <section key={title}>
              <h2 className="text-lg font-bold text-purple-800 mb-2">{title}</h2>
              <p className="text-gray-600 text-sm leading-relaxed">{body}</p>
            </section>
          ))}
          <p className="text-gray-400 text-xs pt-4 border-t border-gray-100">
            For questions about these terms, contact us at{" "}
            <a href="mailto:legal@renthub.ug" className="text-purple-600 hover:underline">
              legal@renthub.ug
            </a>
            .
          </p>
        </div>
      </div>

      <Footer />
    </div>
  );
}
