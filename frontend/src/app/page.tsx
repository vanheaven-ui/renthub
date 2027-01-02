import { Suspense } from "react";
import HomeClient from "./HomeClient";
import { getListings } from "@/lib/api";

async function getInitialListings() {
  try {
    const data = await getListings({}, 1);
    return data;
  } catch (error) {
    console.error("Failed to fetch initial listings:", error);
    return { listings: [], pagination: { total: 0, pages: 0 } };
  }
}

export default async function HomePage() {
  const initialData = await getInitialListings();

  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
      <HomeClient initialData={initialData} />
    </Suspense>
  );
}
