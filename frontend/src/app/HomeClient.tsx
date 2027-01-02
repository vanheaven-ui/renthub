"use client";

import { useRef, useState, useCallback, useEffect } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";

import { getListings, getMyListings } from "@/lib/api";
import { useAuth } from "./context/AuthProvider";
import FilterPanel, { FilterOptions } from "@/components/FilterPanel";
import LoadingScreen from "@/components/LoadingScreen";
import ErrorScreen from "@/components/ErrorScreen";

import OwnerDashboard from "@/components/OwnerDashboard";
import ListingCard from "@/components/ListingCard";
import OwnerCallToAction from "@/components/OwnerCallToAction";
import Footer from "@/components/Footer";
import ServicesSection from "@/components/ServicesSection";

import { Listing } from "@/types";

interface HomeClientProps {
  initialData: { listings: Listing[]; pagination: { total: number; pages: number } };
}

export default function HomeClient({ initialData }: HomeClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();

  const listingsRef = useRef<HTMLDivElement>(null);
  const [hoveredListing, setHoveredListing] = useState<string | null>(null);

  const categories = [
    "Apartment",
    "House",
    "Villa",
    "Guesthouse",
    "Cabin",
    "Mansion",
    "Studio",
    "Hostel",
    "Cottage",
    "Penthouse",
  ];

  const ListingCardSkeleton = () => (
    <div className="flex-none snap-start" style={{ minWidth: "20rem", maxWidth: "24rem" }}>
      <div className="bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden animate-pulse">
        <div className="w-full h-56 bg-gray-200" />
        <div className="p-4 space-y-3">
          <div className="h-5 bg-gray-200 rounded-full w-3/4" />
          <div className="h-4 bg-gray-200 rounded-full w-1/2" />
          <div className="h-6 bg-gray-200 rounded-full w-2/3" />
        </div>
      </div>
    </div>
  );

  // Initialize filters from URL search params for shareable/bookmarkable URLs
  const [filters, setFilters] = useState<FilterOptions>(() => ({
    category: searchParams.get("category"),
    minPrice: searchParams.get("minPrice") ? Number(searchParams.get("minPrice")) : null,
    maxPrice: searchParams.get("maxPrice") ? Number(searchParams.get("maxPrice")) : null,
    search: searchParams.get("search"),
    location: searchParams.get("location"),
  }));
  const [activeCategory, setActiveCategory] = useState<string | null>(
    searchParams.get("category")
  );
  const [page, setPage] = useState(() => {
    const pageParam = searchParams.get("page");
    return pageParam ? Math.max(1, Number(pageParam)) : 1;
  });

  // Sync filters and page to URL without triggering Next.js navigation (no page reload)
  useEffect(() => {
    const params = new URLSearchParams();
    if (filters.category) params.set("category", filters.category);
    if (filters.minPrice != null) params.set("minPrice", String(filters.minPrice));
    if (filters.maxPrice != null) params.set("maxPrice", String(filters.maxPrice));
    if (filters.search) params.set("search", filters.search);
    if (filters.location) params.set("location", filters.location);
    if (page > 1) params.set("page", String(page));
    const qs = params.toString();
    window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
  }, [filters, page]);

  const handleCategorySelect = (category: string | null) => {
    setActiveCategory(category);
    setFilters((prev) => ({
      ...prev,
      category: prev.category === category ? null : category,
    }));
    setPage(1); // Reset to page 1 when category changes
    scrollToListings();
  };

  const activeFilterCount = [
    filters.search,
    filters.location,
    filters.minPrice != null ? filters.minPrice : null,
    filters.maxPrice != null ? filters.maxPrice : null,
  ].filter(Boolean).length;

  const {
    data: listingsData,
    isLoading: listingsLoading,
    isFetching: listingsFetching,
    error: listingsError,
    refetch: refetchListings,
  } = useQuery<{ listings: Listing[]; pagination: { total: number; pages: number } }>({
    queryKey: ["listings", filters, page],
    queryFn: () => getListings(filters, page),
    placeholderData: keepPreviousData,
    initialData: initialData,
  });

  const listings = listingsData?.listings ?? [];

  const {
    data: myListings = [],
    isLoading: myListingsLoading,
    error: myListingsError,
    refetch: refetchMyListings,
  } = useQuery<Listing[]>({
    queryKey: ["myListings", user?.id],
    queryFn: getMyListings,
    enabled: user?.role === "OWNER",
  });

  const activeListings = myListings.length;
  const totalEarnings = myListings.reduce((sum, listing) => {
    const paid = listing.bookings?.filter((b) => b.paymentStatus === "PAID") || [];
    return sum + paid.reduce((sub, b) => sub + (b.totalPrice || 0), 0);
  }, 0);

  const bookingsThisMonth = myListings.reduce((sum, listing) => {
    const now = new Date();
    const count =
      listing.bookings?.filter((b) => {
        const date = new Date(b.createdAt);
        return (
          b.status === "CONFIRMED" &&
          date.getMonth() === now.getMonth() &&
          date.getFullYear() === now.getFullYear()
        );
      }).length || 0;
    return sum + count;
  }, 0);

  // Backend handles all filtering — use results directly
  const filteredListings = listings;

  const scrollToListings = useCallback(() => {
    if (listingsRef.current) {
      const yOffset = -100;
      const y =
        listingsRef.current.getBoundingClientRect().top +
        window.scrollY +
        yOffset;
      window.scrollTo({ top: y, behavior: "smooth" });
    }
  }, []);

  useEffect(() => {
    if (window.location.hash === "#listings") {
      const timer = setTimeout(() => scrollToListings(), 50);
      if (window.history.replaceState) {
        window.history.replaceState(
          null,
          document.title,
          window.location.pathname + window.location.search
        );
      }
      return () => clearTimeout(timer);
    }
  }, [scrollToListings]);

  // Only full-page load for owner dashboard initial fetch
  if (myListingsLoading)
    return <LoadingScreen message="Loading the RentHub experience..." />;
  if (listingsError || myListingsError)
    return (
      <ErrorScreen
        error={listingsError || myListingsError || undefined}
        retry={() => {
          if (listingsError) refetchListings();
          if (myListingsError) refetchMyListings();
        }}
      />
    );

  if (user?.role === "OWNER") {
    return (
      <div className="min-h-screen p-6 bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50">
        <OwnerDashboard
          userName={user?.name ?? "Property Owner"}
          totalEarnings={totalEarnings}
          bookingsThisMonth={bookingsThisMonth}
          activeListings={activeListings}
        />
        <div className="text-center mt-16 text-gray-600">
          <p className="text-lg">
            You currently have <strong>{activeListings}</strong> active listings
            and <strong>{bookingsThisMonth}</strong> bookings this month.
          </p>
          <p className="mt-2 text-sm italic">
            Manage your listings efficiently with our dashboard tools.
          </p>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-white overflow-hidden">
      {/* Hero section */}
      <div className="relative overflow-hidden hero-gradient">
        <div className="absolute inset-0 pointer-events-none">
          <div className="shape shape-1"></div>
          <div className="shape shape-2"></div>
          <div className="shape shape-3"></div>
          <div className="glass-orb orb-1"></div>
          <div className="glass-orb orb-2"></div>
          <div className="motion-trail"></div>
        </div>

        <div className="container mx-auto px-6 py-28 text-center relative z-10">
          <h1 className="text-6xl font-extrabold text-purple-900 mb-4 tracking-tighter leading-tight drop-shadow-md">
            Find Your{" "}
            <span className="text-pink-600 underline decoration-wavy">
              Ugandan
            </span>{" "}
            Home Away From Home 🏠
          </h1>
          <p className="text-2xl text-gray-700 font-light max-w-3xl mx-auto mb-10">
            Curated short-term rentals, secured with local Mobile Money and
            supported by 24/7 AI.
          </p>
          <div className="max-w-4xl mx-auto">
            <FilterPanel
              filters={filters}
              setFilters={setFilters}
              onFilterApply={scrollToListings}
              onFilterChange={() => setPage(1)}
              isCompact={false}
            />
          </div>
        </div>
      </div>

      {/* Services Section */}
      <ServicesSection />

      {/* Category Pills */}
      <div className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm shadow-md py-3 overflow-x-auto border-b border-gray-200">
        <div className="flex space-x-3 px-6 container mx-auto w-fit">
          <button
            onClick={() => handleCategorySelect(null)}
            className={`flex-shrink-0 px-4 py-2 text-sm font-semibold rounded-full transition-all flex items-center gap-1.5 ${
              activeCategory === null
                ? "bg-purple-600 text-white shadow-lg"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            All Listings
            {activeFilterCount > 0 && (
              <span className={`inline-flex items-center justify-center w-5 h-5 rounded-full text-xs font-bold ${
                activeCategory === null ? "bg-white text-purple-700" : "bg-purple-600 text-white"
              }`}>
                {activeFilterCount}
              </span>
            )}
          </button>
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => handleCategorySelect(category)}
              className={`flex-shrink-0 px-4 py-2 text-sm font-semibold rounded-full transition-all ${
                activeCategory === category
                  ? "bg-pink-600 text-white shadow-lg"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      {/* Listings */}
      <div
        ref={listingsRef}
        className="container mx-auto p-6 relative z-10"
        id="listings"
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-3xl font-bold text-purple-800">
            {activeCategory
              ? `Explore ${activeCategory}s`
              : "All Featured Rentals"}
          </h2>
          {listingsFetching && !listingsLoading && (
            <div className="flex items-center gap-2 text-sm text-purple-600 font-medium">
              <svg
                className="animate-spin w-4 h-4"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                />
              </svg>
              Updating...
            </div>
          )}
        </div>
        <div
          className={`flex space-x-6 overflow-x-auto scroll-smooth px-2 py-4 snap-x snap-mandatory scrollbar-thin scrollbar-thumb-purple-400 scrollbar-track-gray-100 transition-opacity duration-300 ${
            listingsFetching && !listingsLoading ? "opacity-50 pointer-events-none" : "opacity-100"
          }`}
        >
          {listingsLoading ? (
            Array.from({ length: 6 }).map((_, i) => <ListingCardSkeleton key={i} />)
          ) : filteredListings.length === 0 ? (
            <p className="text-center text-gray-500 py-10 text-xl flex-shrink-0 w-full bg-white rounded-xl shadow-inner">
              😔 No listings match your current filters. Try broadening your
              search!
            </p>
          ) : (
            filteredListings.map((listing) => (
              <div
                key={listing.id}
                className="flex-none snap-start transition-transform hover:scale-105 hover:shadow-2xl cursor-pointer"
                style={{ minWidth: "20rem", maxWidth: "24rem" }}
                onClick={() => router.push(`/listing/${listing.id}`)}
              >
                <ListingCard
                  listing={listing}
                  hoveredListing={hoveredListing}
                  setHoveredListing={setHoveredListing}
                  onClick={() => router.push(`/listing/${listing.id}`)}
                />
              </div>
            ))
          )}
        </div>
      </div>

      {/* Pagination */}
      {listingsData?.pagination && listingsData.pagination.pages > 1 && (
        <div className="container mx-auto p-6 flex justify-center items-center gap-4">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg disabled:bg-gray-300 disabled:cursor-not-allowed hover:bg-purple-700 transition"
          >
            Previous
          </button>
          <span className="text-gray-700">
            Page {page} of {listingsData.pagination.pages} ({listingsData.pagination.total} total)
          </span>
          <button
            onClick={() => setPage((p) => Math.min(listingsData.pagination.pages, p + 1))}
            disabled={page === listingsData.pagination.pages}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg disabled:bg-gray-300 disabled:cursor-not-allowed hover:bg-purple-700 transition"
          >
            Next
          </button>
        </div>
      )}

      <OwnerCallToAction />
      <Footer />
    </div>
  );
}
