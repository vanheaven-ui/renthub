import ListingClient from "./ListingClient";
import { getListingByIdSSR } from "@/lib/api";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  
  try {
    const listing = await getListingByIdSSR(id);
    
    return {
      title: `${listing.title} - RentHub`,
      description: listing.description?.substring(0, 160) || listing.title,
      openGraph: {
        title: listing.title,
        description: listing.description?.substring(0, 160) || listing.title,
        images: listing.images[0] ? [{ url: listing.images[0] }] : [],
        type: "website",
      },
    };
  } catch {
    return {
      title: "Listing - RentHub",
      description: "Find your perfect rental home in Uganda",
    };
  }
}

export default async function ListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  
  try {
    const listing = await getListingByIdSSR(id);
    
    // Generate structured data
    const structuredData = {
      "@context": "https://schema.org",
      "@type": "SingleFamilyResidence",
      name: listing.title,
      description: listing.description,
      image: listing.images[0],
      address: {
        "@type": "PostalAddress",
        addressLocality: listing.location,
        addressCountry: "UG",
      },
      priceSpecification: {
        "@type": "PriceSpecification",
        price: listing.pricePerDay,
        priceCurrency: "UGX",
        priceType: "per day",
      },
      url: `${process.env.NEXT_PUBLIC_FRONTEND_URL}/listing/${listing.id}`,
    };

    return (
      <>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
        <ListingClient initialListing={listing} />
      </>
    );
  } catch {
    return (
      <div className="flex items-center justify-center h-screen text-red-500">
        Error: Listing not found.
      </div>
    );
  }
}
