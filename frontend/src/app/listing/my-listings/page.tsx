"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getMyListings, toggleListingStatus } from "@/lib/api";
import { Listing } from "@/types";
import Link from "next/link";
import Image from "next/image";
import {
  CurrencyDollarIcon,
  CalendarDaysIcon,
  HomeIcon,
  PencilSquareIcon,
  PauseCircleIcon,
  PlayCircleIcon,
} from "@heroicons/react/24/outline";
import { useAuth } from "@/app/context/AuthProvider";
import { useKeenSlider } from "keen-slider/react";
import "keen-slider/keen-slider.min.css";
import LoadingScreen from "@/components/LoadingScreen";
import PageShapes from "@/components/PageShapes";
import ErrorScreen from "@/components/ErrorScreen";
import toast from "react-hot-toast";
import { formatNumber } from "@/lib/formatNumbers";

const MyListingsPage = () => {
  useAuth();
  const queryClient = useQueryClient();

  const [sliderRef] = useKeenSlider<HTMLDivElement>({
    slides: { perView: 1.2, spacing: 16 },
    breakpoints: {
      "(min-width: 640px)": { slides: { perView: 1.5, spacing: 20 } },
      "(min-width: 768px)": { slides: { perView: 2, spacing: 20 } },
    },
  });

  const {
    data: listings = [],
    isLoading,
    error: myListingsError,
    refetch: refetchMyListings,
  } = useQuery<Listing[]>({
    queryKey: ["myListings"],
    queryFn: getMyListings,
  });

  const { mutate: doToggle, isPending: toggling } = useMutation({
    mutationFn: (id: string) => toggleListingStatus(id),
    onSuccess: (data, id) => {
      queryClient.setQueryData<Listing[]>(["myListings"], (old = []) =>
        old.map((l) => (l.id === id ? { ...l, status: data.listing.status as Listing["status"] } : l))
      );
      const newStatus = data.listing.status;
      toast.success(newStatus === "APPROVED" ? "Listing activated." : "Listing suspended.");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  if (isLoading) return <LoadingScreen message="Loading your listings..." />;
  if (myListingsError)
    return (
      <ErrorScreen
        error={myListingsError || undefined}
        retry={() => refetchMyListings()}
      />
    );

  // Dashboard-wide stats — use paymentStatus === "PAID" for accurate earnings
  const totalEarnings = listings.reduce(
    (sum, listing) =>
      sum +
      (listing.bookings || []).reduce(
        (s, booking) =>
          s + (booking.paymentStatus === "PAID" ? (booking.totalPrice || 0) : 0),
        0
      ),
    0
  );

  const now = new Date();
  const bookingsThisMonth = listings.reduce((sum, listing) => {
    const count = listing.bookings?.filter((b) => {
      const d = new Date(b.createdAt);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }).length || 0;
    return sum + count;
  }, 0);

  const activeListings = listings.filter((l) => l.status === "APPROVED").length;

  const getGridClasses = (count: number) => {
    if (count === 0) return "grid-cols-1";
    if (count === 1) return "grid-cols-1 md:grid-cols-1 max-w-3xl mx-auto";
    if (count === 2) return "grid-cols-1 md:grid-cols-2 max-w-5xl mx-auto";
    if (count === 3) return "grid-cols-1 md:grid-cols-2 lg:grid-cols-3 max-w-6xl mx-auto";
    return "grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 max-w-7xl mx-auto";
  };

  const ListingCardContent = ({ listing }: { listing: Listing }) => {
    const earned = (listing.bookings || []).reduce(
      (s, b) => s + (b.paymentStatus === "PAID" ? (b.totalPrice || 0) : 0),
      0
    );
    const isSuspended = listing.status === "SUSPENDED";

    return (
      <div className={`relative bg-white rounded-2xl shadow hover:shadow-xl overflow-hidden transition group ${isSuspended ? "opacity-70" : ""}`}>
        {isSuspended && (
          <div className="absolute top-2 left-2 z-10 bg-red-600 text-white text-xs font-bold px-2 py-1 rounded-full">
            Suspended
          </div>
        )}

        <div className="relative h-48 bg-gray-100">
          {listing.images?.[0] ? (
            <Image
              src={listing.images[0]}
              alt={listing.title}
              fill
              className="object-cover"
              sizes="(max-width: 640px) 100vw, 50vw"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-gray-500">No image</div>
          )}
        </div>

        <div className="p-4">
          <h3 className="text-lg font-bold text-purple-800">{listing.title}</h3>
          <p className="text-gray-600 line-clamp-2">{listing.description}</p>
          <p className="font-semibold mt-2 text-purple-900">
            UGX {formatNumber(listing.pricePerDay)} / night
          </p>
          <p className="text-sm text-gray-500">{listing.location}</p>

          {/* Per-listing earnings */}
          <div className="mt-3 flex items-center gap-2 p-2 bg-green-50 rounded-lg border border-green-100">
            <CurrencyDollarIcon className="w-4 h-4 text-green-600 flex-shrink-0" />
            <span className="text-sm font-medium text-green-700">
              Earned: UGX {formatNumber(earned)}
            </span>
          </div>
        </div>

        <div className="absolute top-3 right-3 flex gap-2 opacity-0 group-hover:opacity-100 transition">
          <Link
            href={`/listing/${listing.id}/edit`}
            className="px-3 py-1 bg-white text-purple-700 border rounded-md shadow hover:bg-gray-50 text-sm flex items-center gap-1"
            onClick={(e) => e.stopPropagation()}
          >
            <PencilSquareIcon className="w-4 h-4" /> Edit
          </Link>
          <button
            onClick={(e) => {
              e.stopPropagation();
              doToggle(listing.id);
            }}
            disabled={toggling}
            className={`px-3 py-1 border rounded-md shadow text-sm flex items-center gap-1 transition ${
              isSuspended
                ? "bg-green-50 text-green-700 hover:bg-green-100 border-green-200"
                : "bg-red-50 text-red-700 hover:bg-red-100 border-red-200"
            }`}
          >
            {isSuspended ? (
              <><PlayCircleIcon className="w-4 h-4" /> Activate</>
            ) : (
              <><PauseCircleIcon className="w-4 h-4" /> Suspend</>
            )}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="relative min-h-screen bg-gradient-to-tr from-slate-50 via-purple-50 to-blue-50 p-4 md:p-6 overflow-hidden">
      <PageShapes />
      <div className="relative z-10">
      <h1 className="text-3xl font-bold text-purple-900 mb-6">My Listings Dashboard</h1>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div className="p-4 bg-purple-100 rounded-xl flex items-center gap-3">
          <HomeIcon className="w-6 h-6 text-purple-700" />
          <div>
            <p className="font-semibold text-purple-800">{listings.length} Total Listings</p>
            <p className="text-xs text-purple-600">{activeListings} active</p>
          </div>
        </div>
        <div className="p-4 bg-pink-100 rounded-xl flex items-center gap-3">
          <CalendarDaysIcon className="w-6 h-6 text-pink-600" />
          <div>
            <p className="font-semibold">{bookingsThisMonth} Bookings</p>
            <p className="text-xs text-pink-600">This month</p>
          </div>
        </div>
        <div className="p-4 bg-green-100 rounded-xl flex items-center gap-3">
          <CurrencyDollarIcon className="w-6 h-6 text-green-700" />
          <div>
            <p className="font-semibold text-green-800">UGX {formatNumber(totalEarnings)}</p>
            <p className="text-xs text-green-600">Total earnings (paid)</p>
          </div>
        </div>
      </div>

      {/* Create button */}
      <div className="mb-8 flex justify-center sm:justify-end">
        <Link
          href="/listing/create"
          className="px-6 py-3 bg-purple-700 text-white rounded-full shadow hover:bg-purple-800 transition"
        >
          + New Listing
        </Link>
      </div>

      {listings.length === 0 ? (
        <div className="text-center py-20 text-gray-500">
          <HomeIcon className="w-12 h-12 mx-auto text-purple-300 mb-3" />
          <p className="text-lg font-medium text-purple-700">No listings yet.</p>
          <Link href="/listing/create" className="mt-4 inline-block px-6 py-3 bg-purple-700 text-white rounded-full">
            Create Your First Listing
          </Link>
        </div>
      ) : (
        <>
          {/* Mobile slider */}
          <div className="md:hidden">
            <div ref={sliderRef} className="keen-slider">
              {listings.map((listing) => (
                <div key={listing.id} className="keen-slider__slide flex justify-center">
                  <ListingCardContent listing={listing} />
                </div>
              ))}
            </div>
          </div>

          {/* Desktop grid */}
          <div className={`hidden md:grid gap-8 ${getGridClasses(listings.length)}`}>
            {listings.map((listing) => (
              <ListingCardContent key={listing.id} listing={listing} />
            ))}
          </div>
        </>
      )}
      </div>
    </div>
  );
};

export default MyListingsPage;
