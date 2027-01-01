"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import dynamic from "next/dynamic";
import {
  CheckCircleIcon,
  CalendarDaysIcon,
  MagnifyingGlassIcon,
  ClockIcon,
  XCircleIcon,
} from "@heroicons/react/24/solid";
import Link from "next/link";
import { ArrowLongLeftIcon } from "@heroicons/react/24/outline";
import type { Booking, BookingStatus, UnreadCount } from "@/types";
import {
  getMyBookings,
  getUnreadMessagesBatch,
  updateBookingStatus,
  cancelBooking,
} from "@/lib/api";
import { socket } from "@/lib/socket";
import { useAuth } from "@/app/context/AuthProvider";
import BookingCard from "@/components/BookingCard";
import LoadingScreen from "@/components/LoadingScreen";
import PageShapes from "@/components/PageShapes";
import { User } from "@/types";
import toast from "react-hot-toast";

const BookingChat = dynamic(() => import("@/components/BookingChat"), {
  ssr: false,
  loading: () => (
    <div className="absolute inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center z-50">
      <p className="text-white">Loading chat...</p>
    </div>
  ),
});

interface NoBookingsYetProps {
  user: User;
}

const ITEMS_PER_PAGE = 6;

type TabKey = "active" | "past" | "canceled";

const tabConfig: { key: TabKey; label: string; icon: React.ReactNode; statuses: BookingStatus[] }[] = [
  {
    key: "active",
    label: "Active",
    icon: <ClockIcon className="w-4 h-4" />,
    statuses: ["PENDING", "CONFIRMED"],
  },
  {
    key: "past",
    label: "Completed",
    icon: <CheckCircleIcon className="w-4 h-4" />,
    statuses: ["COMPLETED"],
  },
  {
    key: "canceled",
    label: "Canceled",
    icon: <XCircleIcon className="w-4 h-4" />,
    statuses: ["CANCELED"],
  },
];

const NoBookingsYet = ({ user }: NoBookingsYetProps) => (
  <motion.div
    className="max-w-xl mx-auto mt-24 p-10 bg-white/70 backdrop-blur-md rounded-3xl shadow-3xl border-4 border-dashed border-purple-300/50 text-center"
    initial={{ opacity: 0, scale: 0.9 }}
    animate={{ opacity: 1, scale: 1 }}
    transition={{ duration: 0.6, type: "spring", stiffness: 100 }}
  >
    <motion.div
      animate={{ rotate: [0, -5, 5, 0] }}
      transition={{ duration: 2, repeat: Infinity, repeatDelay: 5 }}
    >
      <CalendarDaysIcon className="w-20 h-20 mx-auto text-purple-500 mb-4" />
    </motion.div>
    <h2 className="text-3xl font-extrabold text-purple-900 mb-3">
      It&apos;s Quiet Here...
    </h2>
    {user.role === "RENTER" && (
      <p className="text-lg text-gray-700 mb-6">
        No bookings yet. Start exploring!
      </p>
    )}
    {user.role === "OWNER" && (
      <p className="text-lg text-gray-700 mb-6">
        No bookings received yet. List your properties to get started!
      </p>
    )}
    <Link href={user.role === "RENTER" ? "/#listings" : "/listing/my-listings"} passHref>
      <motion.button
        className="inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-full shadow-lg text-white bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 focus:outline-none focus:ring-4 focus:ring-purple-500/50 transition duration-300"
        whileHover={{ scale: 1.05, boxShadow: "0 15px 25px rgba(236, 72, 153, 0.4)" }}
        whileTap={{ scale: 0.95 }}
      >
        <MagnifyingGlassIcon className="w-5 h-5 mr-2" />
        {user.role === "RENTER" ? "Find Your First Listing" : "View My Listings"}
      </motion.button>
    </Link>
  </motion.div>
);

const MyBookingsPage = () => {
  const { user } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const highlightedRef = useRef<HTMLDivElement>(null);

  const [activeBookingId, setActiveBookingId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [highlightedBookingId, setHighlightedBookingId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>("active");

  const { data: bookingsData, isLoading } = useQuery({
    queryKey: ["myBookings", user?.id ?? ""],
    queryFn: async () => (user ? getMyBookings() : null),
    enabled: !!user,
  });

  const bookings = bookingsData?.bookings;

  const tabBookings = useMemo(() => {
    if (!bookings) return [];
    const statuses = tabConfig.find((t) => t.key === activeTab)?.statuses ?? [];
    return bookings.filter((b) => statuses.includes(b.status));
  }, [bookings, activeTab]);

  const tabCount = useCallback(
    (key: TabKey) => {
      if (!bookings) return 0;
      const statuses = tabConfig.find((t) => t.key === key)?.statuses ?? [];
      return bookings.filter((b) => statuses.includes(b.status)).length;
    },
    [bookings]
  );

  const bookingIds = useMemo(() => bookings?.map((b) => b.id) ?? [], [bookings]);

  const { data: unreadCounts } = useQuery<UnreadCount[]>({
    queryKey: ["unreadMessagesBatch"], // Remove bookingIds from key to avoid cache invalidation on tab switch
    queryFn: async () => (bookingIds.length > 0 ? getUnreadMessagesBatch(bookingIds) : []),
    enabled: bookingIds.length > 0,
  });

  const unreadMap = useMemo(
    () =>
      (unreadCounts ?? []).reduce((acc, item) => {
        acc[item.bookingId] = item.unreadCount;
        return acc;
      }, {} as Record<string, number>),
    [unreadCounts]
  );

  const handleUnreadUpdate = useCallback(
    (data: { bookingId: string; count: number }) => {
      queryClient.setQueryData<UnreadCount[]>(
        ["unreadMessagesBatch"],
        (old = []) =>
          old.map((item) =>
            item.bookingId === data.bookingId ? { ...item, unreadCount: data.count } : item
          )
      );
    },
    [queryClient]
  );

  const handleStatusUpdate = useCallback(
    (data: { bookingId: string; status: BookingStatus }) => {
      if (!user) return;
      queryClient.setQueryData<Booking[]>(["myBookings", user.id], (old = []) =>
        old.map((b) => (b.id === data.bookingId ? { ...b, status: data.status } : b))
      );
    },
    [queryClient, user]
  );

  const handleNewBooking = useCallback(() => {
    if (user) queryClient.invalidateQueries({ queryKey: ["myBookings", user.id] });
  }, [queryClient, user]);

  useEffect(() => {
    if (!user) return;
    if (socket) {
      socket.on("updateUnreadCount", handleUnreadUpdate);
      socket.on("bookingStatusUpdated", handleStatusUpdate);
      socket.on("newBooking", handleNewBooking);
    }
    return () => {
      if (socket) {
        socket.off("updateUnreadCount", handleUnreadUpdate);
        socket.off("bookingStatusUpdated", handleStatusUpdate);
        socket.off("newBooking", handleNewBooking);
      }
    };
  }, [user, handleUnreadUpdate, handleStatusUpdate, handleNewBooking]);

  const joinRooms = useCallback(() => {
    if (socket.connected) {
      bookingIds.forEach((id) => socket.emit("joinBookingRoom", id));
    }
  }, [bookingIds]);

  useEffect(() => {
    if (!user || bookingIds.length === 0) return;
    joinRooms();
    socket.on("connect", joinRooms);
    return () => { socket.off("connect", joinRooms); };
  }, [user, bookingIds, joinRooms]);

  const { mutate: changeStatus } = useMutation({
    mutationFn: (payload: { bookingId: string; status: BookingStatus }) =>
      updateBookingStatus(payload.bookingId, payload.status),
    onSuccess: (_, { bookingId, status }) => {
      queryClient.setQueryData<Booking[]>(
        ["myBookings", user?.id ?? ""],
        (old = []) => old.map((b) => (b.id === bookingId ? { ...b, status } : b))
      );
    },
  });

  const { mutate: doCancel } = useMutation({
    mutationFn: (bookingId: string) => cancelBooking(bookingId),
    onSuccess: (_, bookingId) => {
      queryClient.setQueryData<{ bookings: Booking[] }>(
        ["myBookings", user?.id ?? ""],
        (old) => {
          if (!old) return old;
          return {
            ...old,
            bookings: old.bookings.map((b) =>
              b.id === bookingId ? { ...b, status: "CANCELED" as BookingStatus } : b
            ),
          };
        }
      );
      toast.success("Booking canceled.");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const totalPages = Math.ceil(tabBookings.length / ITEMS_PER_PAGE);
  const paginatedBookings = useMemo(
    () => tabBookings.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE),
    [tabBookings, currentPage]
  );

  const bookingDetails = useMemo(() => {
    const activeBookingItem = bookings?.find((b) => b.id === activeBookingId);
    if (!activeBookingItem) return null;
    return {
      id: activeBookingItem.id,
      listingId: activeBookingItem.listingId,
      listingTitle: activeBookingItem.listing?.title ?? "Rental",
      renterId: activeBookingItem.renterId,
      renterName:
        user?.id === activeBookingItem.ownerId
          ? activeBookingItem.renter?.name ?? "Renter"
          : user?.name ?? "You",
      renterProfile:
        user?.id === activeBookingItem.ownerId
          ? activeBookingItem.renter?.profilePicture ?? null
          : user?.profilePicture ?? null,
      ownerId: activeBookingItem.ownerId,
      paymentStatus: activeBookingItem.paymentStatus,
      ownerName:
        user?.id === activeBookingItem.ownerId
          ? user.name ?? "You"
          : activeBookingItem.listing?.owner?.name ?? "Owner",
      ownerProfile:
        user?.id === activeBookingItem.ownerId
          ? user.profilePicture ?? null
          : activeBookingItem.listing?.owner?.profilePicture ?? null,
      startDate: activeBookingItem.startDate,
      endDate: activeBookingItem.endDate,
      status: activeBookingItem.status,
      totalPrice: activeBookingItem.totalPrice,
    };
  }, [activeBookingId, bookings, user]);

  const getThemeClass = (booking: Booking) => {
    if (booking.paymentStatus === "PENDING" && booking.status === "CONFIRMED")
      return "from-rose-50 via-orange-100 to-amber-50 border-rose-200 ring-rose-300";
    if (booking.paymentStatus === "PAID" && booking.status === "CONFIRMED")
      return "from-teal-50 via-emerald-100 to-green-50 border-emerald-300 ring-emerald-400";
    if (booking.paymentStatus === "PAID" && booking.status === "COMPLETED")
      return "from-indigo-50 via-fuchsia-100 to-cyan-50 border-indigo-200 ring-indigo-300";
    if (booking.status === "CANCELED")
      return "from-red-50 via-rose-50 to-red-50 border-red-200 ring-red-200";
    return "from-gray-50 via-slate-100 to-gray-50 border-gray-200 ring-gray-300";
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!bookings?.length) return;
    const listingId = searchParams.get("listingId");
    if (!listingId) return;
    const matchedBooking = bookings.find((b) => b.listingId === listingId);
    if (!matchedBooking) return;
    setHighlightedBookingId(matchedBooking.id);
    const targetTab = tabConfig.find((t) => t.statuses.includes(matchedBooking.status))?.key ?? "active";
    setActiveTab(targetTab);
    router.replace("/booking/my-bookings", { scroll: false });
  }, [bookings, searchParams, router]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (highlightedBookingId && highlightedRef.current) {
      requestAnimationFrame(() =>
        highlightedRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })
      );
      const timeout = setTimeout(() => setHighlightedBookingId(null), 5000);
      return () => clearTimeout(timeout);
    }
  }, [highlightedBookingId, paginatedBookings]);

  // Reset to page 1 when switching tabs
  useEffect(() => { setCurrentPage(1); }, [activeTab]);

  const openChat = (bookingId: string) => {
    setActiveBookingId(bookingId);
    queryClient.setQueryData<UnreadCount[]>(
      ["unreadMessagesBatch"],
      (old = []) =>
        old.map((i) => (i.bookingId === bookingId ? { ...i, unreadCount: 0 } : i))
    );
  };

  const handleCloseChat = () => setActiveBookingId(null);
  const handleStatusChange = (bookingId: string, status: BookingStatus) =>
    changeStatus({ bookingId, status });
  const handleCheckout = (booking: Booking) => router.push(`/booking/${booking.id}/checkout`);
  const handleCancel = (bookingId: string) => doCancel(bookingId);

  if (!user) return null;
  if (isLoading) return <LoadingScreen message="Loading your bookings..." />;

  if (!bookings || bookings.length === 0) {
    return (
      <div className="relative min-h-screen bg-gradient-to-br from-purple-100 via-pink-50 to-blue-100 p-6">
        <div className="container mx-auto">
          <h1 className="text-4xl font-bold mb-4 text-purple-900 text-center">My Bookings</h1>
          <NoBookingsYet user={user} />
        </div>
      </div>
    );
  }

  const gridClass =
    paginatedBookings.length === 1
      ? "grid-cols-1 max-w-lg mx-auto"
      : paginatedBookings.length === 2
      ? "grid-cols-1 md:grid-cols-2 max-w-4xl mx-auto"
      : paginatedBookings.length === 3
      ? "grid-cols-1 md:grid-cols-3 mx-auto"
      : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3";

  return (
    <div className="relative min-h-screen bg-gradient-to-br from-purple-100 via-pink-50 to-blue-100 p-6 overflow-hidden">
      <PageShapes />
      <div className="relative z-10 container mx-auto">
        <h1 className="text-4xl font-bold mb-6 text-purple-900 text-center">My Bookings</h1>

        {user?.role === "RENTER" && (
          <Link href="/#listings" passHref>
            <motion.div
              className="fixed top-20 left-4 md:left-10 z-30 cursor-pointer p-2 rounded-full shadow-2xl bg-white/70 backdrop-blur-sm"
              initial={{ x: -100, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ type: "spring", stiffness: 100, delay: 0.2 }}
              whileHover={{ scale: 1.05, boxShadow: "0 10px 30px rgba(168, 85, 247, 0.5)" }}
              whileTap={{ scale: 0.95 }}
            >
              <div className="flex items-center gap-1.5 p-2 pr-4 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full text-white font-semibold text-sm">
                <ArrowLongLeftIcon className="w-6 h-6" />
                <span className="hidden sm:inline">Back to Listings</span>
              </div>
            </motion.div>
          </Link>
        )}

        {/* Tabs */}
        <div className="flex gap-2 justify-center mb-8 flex-wrap">
          {tabConfig.map((tab) => {
            const count = tabCount(tab.key);
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold transition-all shadow-sm ${
                  isActive
                    ? "bg-purple-600 text-white shadow-md scale-105"
                    : "bg-white/70 text-gray-700 hover:bg-purple-50 hover:text-purple-700"
                }`}
              >
                {tab.icon}
                {tab.label}
                <span
                  className={`ml-1 px-2 py-0.5 rounded-full text-xs font-bold ${
                    isActive ? "bg-white/30 text-white" : "bg-purple-100 text-purple-700"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {tabBookings.length === 0 ? (
          <div className="text-center py-16 text-gray-500">
            <CalendarDaysIcon className="w-12 h-12 mx-auto text-purple-300 mb-3" />
            <p className="text-lg font-medium text-purple-700">
              No {activeTab === "active" ? "active" : activeTab === "past" ? "completed" : "canceled"} bookings.
            </p>
          </div>
        ) : (
          <div className={`grid gap-6 ${gridClass} pb-20`}>
            {paginatedBookings.map((booking) => (
              <motion.div
                key={booking.id}
                ref={booking.id === highlightedBookingId ? highlightedRef : null}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                whileHover={{ scale: 1.02 }}
                className={`relative rounded-3xl border-4 shadow-xl p-0.5 bg-gradient-to-br ${getThemeClass(
                  booking
                )} transition-transform duration-500 ${
                  booking.id === highlightedBookingId ? "ring-8 ring-pink-500/50 shadow-2xl scale-[1.05]" : ""
                }`}
              >
                {booking.paymentStatus === "PAID" && booking.status === "COMPLETED" && (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="absolute top-3 right-3 bg-indigo-600 text-white px-3 py-1 rounded-full text-sm font-semibold shadow-md flex items-center gap-1 z-20"
                  >
                    <CheckCircleIcon className="w-4 h-4" />
                    Completed
                  </motion.div>
                )}

                <BookingCard
                  booking={booking}
                  unreadCount={unreadMap[booking.id] ?? 0}
                  onChatClick={() => openChat(booking.id)}
                  onStatusChange={handleStatusChange}
                  onCheckoutClick={() => handleCheckout(booking)}
                  onCancelClick={handleCancel}
                />
              </motion.div>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex justify-center mt-8">
            <nav className="isolate inline-flex -space-x-px rounded-md shadow-sm">
              <button
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
                className="relative inline-flex items-center rounded-l-md px-4 py-2 text-sm font-semibold text-gray-900 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 disabled:opacity-50"
              >
                Previous
              </button>
              {[...Array(totalPages)].map((_, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentPage(index + 1)}
                  className={`relative inline-flex items-center px-4 py-2 text-sm font-semibold ${
                    currentPage === index + 1
                      ? "bg-purple-600 text-white focus:z-20"
                      : "text-gray-900 ring-1 ring-inset ring-gray-300 hover:bg-gray-50"
                  }`}
                >
                  {index + 1}
                </button>
              ))}
              <button
                onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages}
                className="relative inline-flex items-center rounded-r-md px-4 py-2 text-sm font-semibold text-gray-900 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 disabled:opacity-50"
              >
                Next
              </button>
            </nav>
          </div>
        )}
      </div>

      {activeBookingId && bookingDetails && (
        <BookingChat
          bookingId={activeBookingId}
          onClose={handleCloseChat}
          bookingDetails={bookingDetails}
        />
      )}
    </div>
  );
};

export default dynamic(() => Promise.resolve(MyBookingsPage), { ssr: false });
