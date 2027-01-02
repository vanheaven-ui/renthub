"use client";

import { useQuery } from "@tanstack/react-query";
import { getListingReviews } from "@/lib/api";
import { Listing, Review } from "@/types";
import {
  XMarkIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowLongLeftIcon,
  CalendarDaysIcon,
} from "@heroicons/react/24/outline";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import ImageWithLoader from "@/components/ImageWithLoader";
import { formatNumber } from "@/lib/formatNumbers";

// Import the reusable components
import OwnerInfoCard from "@/components/OwnerInfoCard";
import ReviewSummary from "@/components/ReviewSummary";
import ReviewCard from "@/components/ReviewCard";

// 💰 Styled UGX Badge
const UgxBadge = ({ className }: { className?: string }) => (
  <span
    className={`inline-flex items-center justify-center rounded bg-purple-600 text-white px-1.5 py-0.5 text-[10px] font-bold leading-none ${className}`}
  >
    UGX
  </span>
);

// ----------------- Main ListingPage Component -----------------

interface ListingClientProps {
  initialListing: Listing;
}

const ListingClient = ({ initialListing }: ListingClientProps) => {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  // Fetch Reviews Hook
  const { data: reviews } = useQuery<Review[]>({
    queryKey: ["listingReviews", initialListing.id],
    queryFn: () => getListingReviews(initialListing.id),
    enabled: !!initialListing,
  });

  const listing = initialListing;

  // Must be before any early returns — Rules of Hooks
  useEffect(() => {
    if (lightboxIndex === null || !listing) return;
    const count = listing.images.length;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft")
        setLightboxIndex((p) => (p !== null ? (p - 1 + count) % count : 0));
      else if (e.key === "ArrowRight")
        setLightboxIndex((p) => (p !== null ? (p + 1) % count : 0));
      else if (e.key === "Escape") setLightboxIndex(null);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [lightboxIndex, listing]);

  const openLightbox = (index: number) => setLightboxIndex(index);
  const closeLightbox = () => setLightboxIndex(null);
  const prevImage = () =>
    setLightboxIndex((prev) =>
      prev !== null ? (prev - 1 + listing.images.length) % listing.images.length : 0
    );
  const nextImage = () =>
    setLightboxIndex((prev) =>
      prev !== null ? (prev + 1) % listing.images.length : 0
    );

  return (
    <div className="relative min-h-screen bg-gradient-to-br from-purple-100 via-pink-50 to-blue-100 py-10 overflow-hidden">

      {/* ── Fullscreen Lightbox ── rendered at root so no overflow-hidden parent clips it */}
      <AnimatePresence>
        {lightboxIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeLightbox}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm cursor-pointer"
          >
            <button
              onClick={closeLightbox}
              className="absolute top-4 right-4 p-2 text-white hover:text-purple-400 transition"
              aria-label="Close lightbox"
            >
              <XMarkIcon className="w-8 h-8" />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); prevImage(); }}
              className="absolute left-4 p-2 text-white hover:text-purple-400 transition"
              aria-label="Previous image"
            >
              <ArrowLeftIcon className="w-10 h-10" />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); nextImage(); }}
              className="absolute right-4 p-2 text-white hover:text-purple-400 transition"
              aria-label="Next image"
            >
              <ArrowRightIcon className="w-10 h-10" />
            </button>
            <Image
              src={listing.images[lightboxIndex]}
              alt={`${listing.title} - Image ${lightboxIndex + 1}`}
              width={1920}
              height={1080}
              className="max-w-full max-h-full object-contain"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Background Animated Blobs */}
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
        className="absolute -top-32 -left-32 w-96 h-96 bg-purple-300 rounded-full mix-blend-multiply filter blur-3xl opacity-30 pointer-events-none"
      />
      <motion.div
        animate={{ rotate: -360 }}
        transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
        className="absolute top-1/2 -right-32 w-96 h-96 bg-pink-300 rounded-full mix-blend-multiply filter blur-3xl opacity-30 pointer-events-none"
      />
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -bottom-32 -right-32 w-96 h-96 bg-purple-400 rounded-full mix-blend-multiply filter blur-4xl opacity-30 pointer-events-none"
      />

      {/* Floating Back to Listings Button */}
      <Link href="/#listings" passHref>
        <motion.div
          className="fixed top-20 left-4 md:left-10 z-30 cursor-pointer p-2 rounded-full shadow-2xl bg-white/70 backdrop-blur-sm"
          initial={{ x: -100, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ type: "spring", stiffness: 100, delay: 0.2 }}
          whileHover={{
            scale: 1.05,
            boxShadow: "0 10px 30px rgba(168, 85, 247, 0.5)",
          }}
          whileTap={{ scale: 0.95 }}
        >
          <div className="flex items-center gap-1.5 p-2 pr-4 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full text-white font-semibold text-sm">
            <ArrowLongLeftIcon className="w-6 h-6" />
            <span className="hidden sm:inline">Back to Listings</span>
          </div>
        </motion.div>
      </Link>
      {/* --------------------------------------------- */}

      <div className="relative container mx-auto max-w-5xl z-10 px-4 sm:px-6 lg:px-8">
        <div className="bg-white/50 backdrop-blur-md shadow-2xl rounded-3xl overflow-hidden p-6 md:p-10">
          {/* 🖼️ Image Gallery (omitted for brevity) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
            <div
              className="relative w-full h-80 md:h-full rounded-2xl overflow-hidden shadow-lg cursor-pointer"
              onClick={() => openLightbox(0)}
            >
              <ImageWithLoader
                src={listing.images[0] || ""}
                alt={listing.title}
                fill
                className="object-cover transition-transform duration-500 hover:scale-105"
                containerClassName="relative h-80 md:h-full w-full"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              {listing.images.slice(1, 5).map((img, i) => (
                <div
                  key={i}
                  className="relative w-full h-36 md:h-40 rounded-2xl overflow-hidden shadow-md cursor-pointer"
                  onClick={() => openLightbox(i + 1)}
                >
                  <ImageWithLoader
                    src={img}
                    alt={`${listing.title}-${i + 1}`}
                    fill
                    className="object-cover transition-transform duration-500 hover:scale-105"
                    containerClassName="relative h-36 md:h-40 w-full"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* 📝 Listing Details */}
          <div className="space-y-8">
            <div>
              <h1 className="text-4xl md:text-5xl font-extrabold text-gray-900 mb-4">
                {listing.title}
              </h1>
              <p className="text-gray-600 text-lg leading-relaxed">
                {listing.description}
              </p>
            </div>

            {/* 💰 Price & Type */}
            <div className="flex flex-wrap items-center gap-4 text-sm md:text-base">
              <div className="flex items-center gap-2 bg-purple-100 px-4 py-2 rounded-full">
                <UgxBadge />
                <span className="font-bold text-purple-800">
                  {formatNumber(listing.pricePerDay)}
                </span>
                <span className="text-purple-600">/ day</span>
              </div>
              <div className="flex items-center gap-2 bg-pink-100 px-4 py-2 rounded-full">
                <span className="font-bold text-pink-800">{listing.category}</span>
              </div>
              <div className="flex items-center gap-2 bg-blue-100 px-4 py-2 rounded-full">
                <span className="font-bold text-blue-800">{listing.location}</span>
              </div>
            </div>

            {/* 🛏️ Amenities */}
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Amenities</h2>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {listing.description?.split(',').map((amenity, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-2 text-gray-700 bg-gray-50 px-3 py-2 rounded-lg"
                  >
                    <span className="text-purple-600">✓</span>
                    <span>{amenity.trim()}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* 🏠 Owner Info */}
            <OwnerInfoCard
              listingId={listing.id}
              ownerName={listing.owner?.name || "Unknown Host"}
              profileImageUrl={listing.owner?.profilePicture}
              hasActiveBooking={!!listing.alreadyBooked}
            />

            {/* 📅 Unavailable Dates */}
            {listing.bookings && listing.bookings.length > 0 && (() => {
              const blockedRanges = (listing.bookings ?? []).filter(
                (b) => (b.status === "PENDING" || b.status === "CONFIRMED") &&
                       b.startDate && b.endDate
              );
              if (!blockedRanges.length) return null;
              return (
                <div className="mt-8 p-5 bg-amber-50 border border-amber-200 rounded-2xl">
                  <h3 className="flex items-center gap-2 font-bold text-amber-800 mb-3">
                    <CalendarDaysIcon className="w-5 h-5" />
                    Unavailable Dates
                  </h3>
                  <ul className="space-y-2 text-sm text-amber-700">
                    {blockedRanges.map((b, i) => (
                      <li key={i}>
                        {new Date(b.startDate).toLocaleDateString()} - {new Date(b.endDate).toLocaleDateString()}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })()}

            {/* ⭐ Reviews */}
            {reviews && reviews.length > 0 && (
              <div className="mt-8">
                <ReviewSummary reviews={reviews} />
                <div className="mt-6 space-y-4">
                  {reviews.map((review) => (
                    <ReviewCard key={review.id} review={review} />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ListingClient;
