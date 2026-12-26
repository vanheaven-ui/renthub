"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import PageShapes from "@/components/PageShapes";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const router = useRouter();

  useEffect(() => {
    console.error("[App Error]", error);
  }, [error]);

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50 p-6 overflow-hidden">
      <PageShapes />
      <div className="relative z-10 text-center max-w-md bg-white/80 backdrop-blur-sm rounded-3xl shadow-2xl p-10 border border-red-100">
        <div className="text-6xl mb-4">⚠️</div>
        <h1 className="text-3xl font-extrabold text-red-600 mb-3">Something went wrong</h1>
        <p className="text-gray-600 mb-6 text-sm">
          {error.message || "An unexpected error occurred. Our team has been notified."}
        </p>
        <div className="flex gap-3 justify-center">
          <button
            onClick={reset}
            className="px-6 py-2 bg-purple-600 text-white rounded-full font-semibold hover:bg-purple-700 transition"
          >
            Try Again
          </button>
          <button
            onClick={() => router.push("/")}
            className="px-6 py-2 bg-gray-100 text-gray-700 rounded-full font-semibold hover:bg-gray-200 transition"
          >
            Go Home
          </button>
        </div>
      </div>
    </div>
  );
}
