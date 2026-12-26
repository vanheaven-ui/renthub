"use client";

import { useQuery } from "@tanstack/react-query";
import { getListingById, getListingReviews } from "@/lib/api";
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
import { use, useEffect, useState } from "react";
import LoadingScreen from "@/components/LoadingScreen";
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

const ListingPage = ({ params }: { params: Promise<{ id: string }> }) => {
  const { id } = use(params);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const {
    data: listing,
    isLoading,
    error,
  } = useQuery<Listing>({
    queryKey: ["listing", id],
    queryFn: () => getListingById(id),
  });

  // Fetch Reviews Hook
  const {
    data: reviews,
    isLoading: isLoadingReviews,
    error: reviewsError,
  } = useQuery<Review[]>({
    queryKey: ["listingReviews", id],
    queryFn: () => getListingReviews(id),
    enabled: !!listing,
  });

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
  }, [lightboxIndex, listing?.images.length]);

  if (isLoading) return <LoadingScreen message="Loading listing details..." />;
  if (error || !listing)
    return (
      <div className="flex items-center justify-center h-screen text-red-500">
        Error: Listing not found.
      </div>
    );

  // Use listing.alreadyBooked to determine if chat should be enabled (since it implies a booking exists for the current user)
  const hasActiveBooking = listing.alreadyBooked;

  const openLightbox = (index: number) => setLightboxIndex(index);
  const closeLightbox = () => setLightboxIndex(null);
  const prevImage = () =>
    setLightboxIndex((prev) =>
      prev !== null
        ? (prev - 1 + listing.images.length) % listing.images.length
        : 0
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
            className="fixed inset-0 z-[100] flex flex-col bg-black/90 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeLightbox}
          >
            {/* Top bar: counter + close */}
            <div
              className="flex items-center justify-between px-5 py-4 flex-shrink-0"
              onClick={(e) => e.stopPropagation()}
            >
              <span className="text-white/70 text-sm font-medium select-none">
                {lightboxIndex + 1} / {listing.images.length}
              </span>
              <button
                onClick={closeLightbox}
                className="text-white p-2 rounded-full bg-white/10 hover:bg-white/20 transition"
                aria-label="Close"
              >
                <XMarkIcon className="w-6 h-6" />
              </button>
            </div>

            {/* Middle: prev · image · next */}
            <div
              className="flex flex-1 items-center justify-center gap-3 px-2 min-h-0"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={prevImage}
                className="flex-shrink-0 text-white p-3 rounded-full bg-white/10 hover:bg-white/20 transition"
                aria-label="Previous image"
              >
                <ArrowLeftIcon className="w-6 h-6" />
              </button>

              <motion.img
                key={lightboxIndex}
                src={listing.images[lightboxIndex]}
                alt={`Image ${lightboxIndex + 1} of ${listing.images.length}`}
                className="min-w-0 max-h-full max-w-full object-contain rounded-lg shadow-2xl select-none cursor-grab active:cursor-grabbing"
                style={{ maxHeight: "calc(100vh - 160px)" }}
                initial={{ scale: 0.92, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.92, opacity: 0 }}
                transition={{ duration: 0.2 }}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.15}
                onDragEnd={(_, info) => {
                  if (info.offset.x < -60) nextImage();
                  else if (info.offset.x > 60) prevImage();
                }}
              />

              <button
                onClick={nextImage}
                className="flex-shrink-0 text-white p-3 rounded-full bg-white/10 hover:bg-white/20 transition"
                aria-label="Next image"
              >
                <ArrowRightIcon className="w-6 h-6" />
              </button>
            </div>

            {/* Bottom: thumbnail strip */}
            {listing.images.length > 1 && (
              <div
                className="flex-shrink-0 py-3 px-4"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-center gap-2 overflow-x-auto scrollbar-none pb-1">
                  {listing.images.map((img, idx) => (
                    <button
                      key={idx}
                      onClick={() => setLightboxIndex(idx)}
                      className={`flex-shrink-0 w-14 h-14 rounded-lg overflow-hidden border-2 transition-all duration-200 ${
                        idx === lightboxIndex
                          ? "border-white opacity-100 scale-105 shadow-lg"
                          : "border-transparent opacity-40 hover:opacity-75"
                      }`}
                    >
                      <img src={img} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      {/* 🌀 Animated Background Shapes */}
      <motion.div
        animate={{ y: [0, -20, 0], rotate: [0, 10, 0] }}
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -top-32 -left-32 w-96 h-96 bg-pink-300 rounded-full mix-blend-multiply filter blur-3xl opacity-40 pointer-events-none"
      />
      <motion.div
        animate={{ y: [0, 20, 0], rotate: [0, -10, 0] }}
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
                    className="object-cover"
                    containerClassName="relative w-full h-full"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* 🏠 Listing Details (omitted for brevity) */}
          <div className="mb-10">
            <h1 className="text-4xl sm:text-5xl font-extrabold text-purple-900 mb-2 drop-shadow-sm leading-tight">
              {listing.title}
            </h1>
            <div className="flex items-center gap-2 text-3xl font-bold text-pink-600 mb-4">
              <UgxBadge />
              <span>{formatNumber(listing.pricePerDay)} / night</span>
            </div>
            <div className="flex items-center text-gray-600 mb-6">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="w-5 h-5 mr-2 text-purple-600"
              >
                <path
                  fillRule="evenodd"
                  d="M11.54 22.351A8.287 8.287 0 0 0 16.5 21h4.002c.414 0 .764-.325.802-.73l.228-2.284a1.995 1.995 0 0 0 .11-.194l.024-.055a.99.99 0 0 0-.853-1.4L15 14.128v-.111c.403-1.127.61-2.24.61-3.344 0-2.887-2.31-5.2-5.187-5.2C7.31 5.473 5 7.786 5 10.673c0 1.104.207 2.217.61 3.344v.111L3.423 16.43a.99.99 0 0 0-.852 1.401l.023.055a2.001 2.001 0 0 0 .11.194l.228 2.284c.038.405.389.73.802.73H7.5c1.867 0 3.693.645 5.152 1.83.189.151.385.293.584.426ZM9 10.673a2.673 2.673 0 1 1 5.346 0 2.673 2.673 0 0 1-5.346 0Z"
                  clipRule="evenodd"
                />
              </svg>
              <span>{listing.location}</span>
            </div>
            <p className="text-gray-700 leading-relaxed mb-6">
              {listing.description}
            </p>
            {/* Booking Button (Existing Code) */}
            {!listing.alreadyBooked ? (
              <Link
                href={`/booking/create?listingId=${id}`}
                className="w-full block text-center px-8 py-4 bg-gradient-to-r from-purple-600 to-pink-500 text-white font-bold rounded-full shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
              >
                Book Your Dream Stay
              </Link>
            ) : (
              <button
                className="w-full text-center px-8 py-4 bg-gray-300 text-gray-600 font-bold rounded-full shadow cursor-not-allowed"
                disabled
              >
                Already Booked
              </button>
            )}
          </div>

          {/* Booked Date Ranges */}
          {(() => {
            const blockedRanges = (listing.bookings ?? []).filter(
              (b) => (b.status === "PENDING" || b.status === "CONFIRMED") &&
                     (b as any).startDate && (b as any).endDate
            );
            if (!blockedRanges.length) return null;
            return (
              <div className="mt-8 p-5 bg-amber-50 border border-amber-200 rounded-2xl">
                <h3 className="flex items-center gap-2 font-bold text-amber-800 mb-3">
                  <CalendarDaysIcon className="w-5 h-5" />
                  Unavailable Dates
                </h3>
                <ul className="space-y-1 text-sm text-amber-700">
                  {blockedRanges.map((b, i) => (
                    <li key={i} className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-amber-400 flex-shrink-0" />
                      {new Date((b as any).startDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                      {" — "}
                      {new Date((b as any).endDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })()}

          {/* ==============================================
            HOST & REVIEWS SECTION
            ==============================================
          */}
          <div className="mt-12 pt-10 border-t border-purple-200">
            <h2 className="text-3xl font-extrabold text-purple-900 mb-8">
              Host & Guest Feedback
            </h2>

            {/* Owner/Host Information */}
            <div className="mb-10">
              <OwnerInfoCard
                listingId={id}
                ownerName={listing?.owner?.name || "Unknown Host"}
                profileImageUrl={listing?.owner?.profilePicture}
                hasActiveBooking={hasActiveBooking || false}
              />
            </div>

            {/* Review Section (omitted for brevity) */}
            <h3 className="text-2xl font-bold text-purple-900 mb-6 flex items-center">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="w-6 h-6 mr-2 text-pink-500"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1.5 14H10v-5h1.5v5zm.5-9h-1v-1h1v1zM17 10h-2v5.5H12v-6h-1v6H9v-5.5H7V14h3v2h4v-6h2V10z" />
              </svg>
              Guest Reviews ({reviews?.length || 0})
            </h3>

            {/* Review Summary (Visual Rating Bar) */}
            {reviews && <ReviewSummary reviews={reviews} />}

            {/* Individual Review Cards */}
            <div className="mt-8 space-y-8">
              {reviews?.map((review) => (
                <ReviewCard key={review.id} review={review} />
              ))}
            </div>
          </div>
          {/* End of New Section */}
        </div>
      </div>
    </div>
  );
};

export default ListingPage;
