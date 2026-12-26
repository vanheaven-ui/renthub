"use client";

import Link from "next/link";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html>
      <body className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50 p-6 font-sans">
        <div className="text-center max-w-md bg-white rounded-3xl shadow-2xl p-10 border border-red-100">
          <div className="text-6xl mb-4">💥</div>
          <h1 className="text-3xl font-extrabold text-red-600 mb-3">Critical Error</h1>
          <p className="text-gray-600 mb-2 text-sm">
            {error.message || "A critical application error occurred."}
          </p>
          {error.digest && (
            <p className="text-gray-400 text-xs mb-6 font-mono">Error ID: {error.digest}</p>
          )}
          <div className="flex gap-3 justify-center">
            <button
              onClick={reset}
              className="px-6 py-2 bg-purple-600 text-white rounded-full font-semibold hover:bg-purple-700 transition text-sm"
            >
              Try Again
            </button>
            <Link
              href="/"
              className="px-6 py-2 bg-gray-100 text-gray-700 rounded-full font-semibold hover:bg-gray-200 transition text-sm"
            >
              Go Home
            </Link>
          </div>
        </div>
      </body>
    </html>
  );
}
