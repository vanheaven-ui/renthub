"use client";

import { useState } from "react";
import Footer from "@/components/Footer";
import PageShapes from "@/components/PageShapes";
import { EnvelopeIcon, PhoneIcon, MapPinIcon } from "@heroicons/react/24/outline";

export default function ContactPage() {
  const [sent, setSent] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Placeholder — wire up to a real email service (SendGrid, Resend, etc.)
    setSent(true);
  };

  return (
    <div className="relative min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50 overflow-hidden">
      <PageShapes />

      {/* Hero */}
      <div className="relative overflow-hidden bg-purple-900 text-white py-24 px-6 text-center">
        <PageShapes />
        <div className="relative z-10 container mx-auto max-w-xl">
          <h1 className="text-5xl font-extrabold mb-4">Get in Touch</h1>
          <p className="text-purple-300 text-lg">
            Questions, feedback, or partnership inquiries — we&apos;d love to hear from you.
          </p>
        </div>
      </div>

      <div className="relative z-10 container mx-auto max-w-5xl px-6 py-16">
        <div className="grid md:grid-cols-2 gap-12">
          {/* Contact info */}
          <div className="space-y-8">
            <h2 className="text-2xl font-bold text-purple-800">Contact Information</h2>
            <div className="space-y-6">
              {[
                { icon: <EnvelopeIcon className="w-6 h-6" />, label: "Email", value: "hello@renthub.ug" },
                { icon: <PhoneIcon className="w-6 h-6" />, label: "Phone", value: "+256 700 000 000" },
                { icon: <MapPinIcon className="w-6 h-6" />, label: "Location", value: "Kampala, Uganda" },
              ].map(({ icon, label, value }) => (
                <div key={label} className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center flex-shrink-0">
                    {icon}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-500 uppercase tracking-wide">{label}</p>
                    <p className="text-gray-800 font-medium">{value}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="relative overflow-hidden bg-purple-900 text-white rounded-2xl p-6">
              <PageShapes />
              <div className="relative z-10">
                <h3 className="font-bold text-lg mb-2">Support Hours</h3>
                <p className="text-purple-300 text-sm">Monday – Friday: 8am – 6pm EAT</p>
                <p className="text-purple-300 text-sm">Saturday: 9am – 2pm EAT</p>
                <p className="text-purple-400 text-xs mt-3">AI assistant available 24/7 on the main site.</p>
              </div>
            </div>
          </div>

          {/* Form */}
          <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-md border border-purple-100 p-8">
            {sent ? (
              <div className="text-center py-12">
                <div className="text-6xl mb-4">✅</div>
                <h3 className="text-2xl font-bold text-purple-800 mb-2">Message Sent!</h3>
                <p className="text-gray-500">We&apos;ll get back to you within 24 hours.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <h2 className="text-xl font-bold text-purple-800 mb-2">Send a Message</h2>
                {[
                  { id: "name", label: "Full Name", type: "text", placeholder: "John Doe" },
                  { id: "email", label: "Email Address", type: "email", placeholder: "you@example.com" },
                  { id: "subject", label: "Subject", type: "text", placeholder: "How can we help?" },
                ].map(({ id, label, type, placeholder }) => (
                  <div key={id}>
                    <label htmlFor={id} className="block text-sm font-semibold text-gray-700 mb-1">
                      {label}
                    </label>
                    <input
                      id={id}
                      type={type}
                      required
                      placeholder={placeholder}
                      value={form[id as keyof typeof form]}
                      onChange={(e) => setForm((f) => ({ ...f, [id]: e.target.value }))}
                      className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
                    />
                  </div>
                ))}
                <div>
                  <label htmlFor="message" className="block text-sm font-semibold text-gray-700 mb-1">
                    Message
                  </label>
                  <textarea
                    id="message"
                    required
                    rows={4}
                    placeholder="Tell us more..."
                    value={form.message}
                    onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 resize-none"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-3 bg-gradient-to-r from-purple-600 to-pink-500 text-white font-bold rounded-full shadow hover:shadow-lg transition"
                >
                  Send Message
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
