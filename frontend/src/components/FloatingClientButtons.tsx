"use client";

import { useAuth } from "@/app/context/AuthProvider";
import Link from "next/link";
import {
  HomeModernIcon,
  ListBulletIcon,
  PlusIcon,
  BuildingOfficeIcon,
  Squares2X2Icon,
  UserPlusIcon,
  ArrowRightOnRectangleIcon,
  ArrowRightEndOnRectangleIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { useState, useCallback } from "react";
import HubScoutWidget from "./HubScoutWidget";

const FloatingClientButtons = () => {
  const { user, logout } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const close = useCallback(() => setIsOpen(false), []);
  const toggle = useCallback(() => setIsOpen((prev) => !prev), []);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    close();
    try {
      await logout();
    } catch (err) {
      console.error("Logout failed:", err);
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <>
      <HubScoutWidget />

      {/* Backdrop — closes menu when tapping outside on any device */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/20 backdrop-blur-[1px]"
          onClick={close}
          aria-hidden="true"
        />
      )}

      {/* Floating nav container */}
      <div className="fixed top-6 right-6 z-50">
        {/* Toggle button with tooltip */}
        <div className="relative group/toggle">
          <button
            onClick={toggle}
            aria-label={isOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={isOpen}
            className="w-14 h-14 flex items-center justify-center bg-gradient-to-r from-purple-600 to-blue-500 rounded-full shadow-lg transition-transform duration-200 hover:scale-105 active:scale-95"
          >
            {isOpen ? (
              <XMarkIcon className="w-7 h-7 text-white" />
            ) : (
              <Squares2X2Icon className="w-7 h-7 text-white" />
            )}
          </button>

          {/* Tooltip — only visible when menu is closed */}
          {!isOpen && (
            <div
              className="absolute right-16 top-1/2 -translate-y-1/2 pointer-events-none
                opacity-0 group-hover/toggle:opacity-100
                transition-opacity duration-150 ease-out"
            >
              <div className="relative whitespace-nowrap bg-gray-900 text-white text-xs font-medium px-3 py-1.5 rounded-lg shadow-lg">
                Open menu
                {/* Arrow pointing right */}
                <span className="absolute right-0 top-1/2 translate-x-full -translate-y-1/2 border-4 border-transparent border-l-gray-900" />
              </div>
            </div>
          )}
        </div>

        {/* Menu items */}
        <div
          className={`absolute top-16 right-0 flex flex-col gap-2 origin-top-right
            transition-[opacity,transform] duration-200 ease-out
            ${isOpen
              ? "opacity-100 scale-100 translate-y-0 pointer-events-auto"
              : "opacity-0 scale-95 -translate-y-1 pointer-events-none"
            }`}
        >
          {user ? (
            <>
              <NavLink href="/" onClick={close} color="bg-green-500">
                <HomeModernIcon className="w-5 h-5" />
                Home
              </NavLink>

              <NavLink href="/booking/my-bookings" onClick={close} color="bg-purple-600">
                <ListBulletIcon className="w-5 h-5" />
                My Bookings
              </NavLink>

              {user.role === "OWNER" && (
                <>
                  <NavLink href="/listing/my-listings" onClick={close} color="bg-blue-500">
                    <BuildingOfficeIcon className="w-5 h-5" />
                    My Listings
                  </NavLink>

                  <NavLink href="/listing/create" onClick={close} color="bg-pink-500">
                    <PlusIcon className="w-5 h-5" />
                    Create Listing
                  </NavLink>
                </>
              )}

              {/* Logout absorbed into menu — no more conflicting fixed button */}
              <button
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="flex items-center gap-2 px-5 py-3 bg-red-500 text-white text-sm font-semibold rounded-full shadow-lg transition-all duration-200 hover:bg-red-600 hover:scale-105 active:scale-95 disabled:opacity-60 whitespace-nowrap"
              >
                <ArrowRightEndOnRectangleIcon className="w-5 h-5" />
                {isLoggingOut ? "Logging out..." : "Logout"}
              </button>
            </>
          ) : (
            <>
              <NavLink href="/" onClick={close} color="bg-green-500">
                <HomeModernIcon className="w-5 h-5" />
                Home
              </NavLink>

              <NavLink href="/login" onClick={close} color="bg-purple-600">
                <ArrowRightOnRectangleIcon className="w-5 h-5" />
                Log In
              </NavLink>

              <NavLink href="/register" onClick={close} color="bg-blue-500">
                <UserPlusIcon className="w-5 h-5" />
                Register
              </NavLink>
            </>
          )}
        </div>
      </div>
    </>
  );
};

// Reusable nav link pill
const NavLink = ({
  href,
  onClick,
  color,
  children,
}: {
  href: string;
  onClick: () => void;
  color: string;
  children: React.ReactNode;
}) => (
  <Link
    href={href}
    onClick={onClick}
    className={`flex items-center gap-2 px-5 py-3 ${color} text-white text-sm font-semibold rounded-full shadow-lg transition-all duration-200 hover:opacity-90 hover:scale-105 active:scale-95 whitespace-nowrap`}
  >
    {children}
  </Link>
);

export default FloatingClientButtons;
