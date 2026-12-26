import Link from "next/link";
import PageShapes from "@/components/PageShapes";

export default function NotFound() {
  return (
    <div className="relative min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50 p-6 overflow-hidden">
      <PageShapes />
      <div className="relative z-10 text-center max-w-md bg-white/80 backdrop-blur-sm rounded-3xl shadow-2xl p-10 border border-purple-100">
        <div className="text-8xl font-extrabold text-purple-200 mb-2">404</div>
        <h1 className="text-3xl font-extrabold text-purple-800 mb-3">Page Not Found</h1>
        <p className="text-gray-500 mb-8">
          The page you are looking for does not exist or has been moved.
        </p>
        <Link
          href="/"
          className="px-8 py-3 bg-purple-600 text-white rounded-full font-bold shadow-lg hover:bg-purple-700 transition inline-block"
        >
          Back to Home
        </Link>
      </div>
    </div>
  );
}
