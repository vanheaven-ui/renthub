import { Response } from "express";
import { AuthRequest } from "../middleware/authMiddleware";
import { supabase, supabaseBucket } from "../config/supabase";
import { prisma } from "../lib/prisma";

// Accept Multer files array OR object
interface CreateListingRequest extends AuthRequest {
  files?:
    | Express.Multer.File[]
    | { [fieldname: string]: Express.Multer.File[] };
}

interface EditListingRequest extends AuthRequest {
  files?:
    | Express.Multer.File[]
    | { [fieldname: string]: Express.Multer.File[] };
}

/**
 * Create a new listing (Owner only)
 */
export const createListing = async (
  req: CreateListingRequest,
  res: Response
) => {
  try {
    const { title, description, pricePerDay, location, category } = req.body;

    const images: Express.Multer.File[] = Array.isArray(req.files)
      ? req.files
      : (Object.values(req.files || {}).flat() as Express.Multer.File[]);

    if (!req.user?.userId)
      return res.status(401).json({ message: "User not authenticated" });

    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
    });
    if (!user || user.role !== "OWNER")
      return res
        .status(403)
        .json({ message: "Only owners can create listings." });

    if (images.length === 0)
      return res
        .status(400)
        .json({ message: "At least one image is required." });

    const uploadedImages: string[] = [];

    for (const file of images) {
      const filePath = `${Date.now()}-${file.originalname}`;
      const { error: uploadError } = await supabase.storage
        .from(supabaseBucket)
        .upload(filePath, file.buffer, { contentType: file.mimetype });

      if (uploadError)
        return res
          .status(500)
          .json({ message: "Image upload failed", error: uploadError.message });

      uploadedImages.push(filePath);
    }

    const newListing = await prisma.listing.create({
      data: {
        title,
        description,
        pricePerDay: Number(pricePerDay),
        location,
        images: uploadedImages,
        ownerId: req.user.userId,
        category,
        status: "APPROVED", // Auto-approve; admin can suspend via admin panel
      },
      include: { owner: true, bookings: true },
    });

    res
      .status(201)
      .json({ message: "Listing created successfully", listing: newListing });
  } catch (error) {
    console.error("Error in createListing:", error);
    res
      .status(500)
      .json({
        message: "Internal server error",
        error: (error as Error).message,
      });
  }
};

/**
 * Construct deterministic public URLs without an API call.
 * Supabase public URLs follow a fixed pattern — no round-trip needed.
 */
const SUPABASE_PUBLIC_BASE = `${process.env.SUPABASE_URL}/storage/v1/object/public/${process.env.SUPABASE_BUCKET_NAME || "listings"}`;

const toPublicUrls = (filePaths: string[]): string[] =>
  filePaths.map((p) =>
    p.startsWith("http") ? p : `${SUPABASE_PUBLIC_BASE}/${p}`
  );

/**
 * Get all listings with optional filters and public URLs
 */
export const getListings = async (req: AuthRequest, res: Response) => {
  try {
    const { search, category, minPrice, maxPrice, location } = req.query;
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
    const skip = (page - 1) * limit;
    const userId = req.user?.userId;

    const where: any = { status: "APPROVED" };

    if (search)
      where.OR = [
        { title: { contains: String(search), mode: "insensitive" } },
        { description: { contains: String(search), mode: "insensitive" } },
      ];

    if (category) where.category = { equals: String(category), mode: "insensitive" };
    if (location)
      where.location = { contains: String(location), mode: "insensitive" };
    if (minPrice || maxPrice) {
      where.pricePerDay = {};
      if (minPrice) where.pricePerDay.gte = Number(minPrice);
      if (maxPrice) where.pricePerDay.lte = Number(maxPrice);
    }

    const [listings, total] = await Promise.all([
      prisma.listing.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
        include: {
          owner: { select: { id: true, name: true, profilePicture: true } },
          bookings: { select: { renterId: true, status: true } },
        },
      }),
      prisma.listing.count({ where }),
    ]);

    let bookedListingIds: string[] = [];
    if (userId) {
      const myBookings = await prisma.booking.findMany({
        where: { renterId: userId, status: { in: ["CONFIRMED", "PENDING"] } },
        select: { listingId: true },
      });
      bookedListingIds = myBookings.map((b) => b.listingId);
    }

    const listingsWithUrls = listings.map((listing) => ({
      ...listing,
      images: toPublicUrls(listing.images),
      alreadyBooked: bookedListingIds.includes(listing.id),
    }));

    res.status(200).json({
      listings: listingsWithUrls,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Error in getListings:", error);
    res.status(500).json({ message: "Internal server error", error: (error as Error).message });
  }
};

/**
 * Get listing by ID with public URLs
 */
export const getListingById = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user?.userId;

    if (!id) return res.status(400).json({ message: "Listing ID is required" });

    const listing = await prisma.listing.findUnique({
      where: { id },
      include: {
        owner: { select: { id: true, name: true, profilePicture: true } },
        bookings: { select: { renterId: true, status: true, startDate: true, endDate: true } },
      },
    });

    if (!listing) return res.status(404).json({ message: "Listing not found" });

    const alreadyBooked =
      userId &&
      listing.bookings.some(
        (b) =>
          b.renterId === userId &&
          ["CONFIRMED", "PENDING"].includes(b.status as string)
      );

    res
      .status(200)
      .json({
        ...listing,
        images: toPublicUrls(listing.images),
        alreadyBooked,
      });
  } catch (error) {
    console.error("Error in getListingById:", error);
    res
      .status(500)
      .json({
        message: "Internal server error",
        error: (error as Error).message,
      });
  }
};

/**
 * Get listings owned by the currently logged-in user
 */
export const getMyListings = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.userId;
    if (!userId)
      return res.status(401).json({ message: "User not authenticated" });

    const myListings = await prisma.listing.findMany({
      where: { ownerId: userId },
      orderBy: { createdAt: "desc" },
      include: {
        owner: { select: { id: true, name: true, profilePicture: true } },
        bookings: { select: { renterId: true, status: true, createdAt: true, paymentStatus: true, totalPrice: true } },
      },
    });

    const listingsWithUrls = myListings.map((listing) => ({
      ...listing,
      images: toPublicUrls(listing.images),
    }));

    res.status(200).json(listingsWithUrls);
  } catch (error) {
    console.error("Error in getMyListings:", error);
    res
      .status(500)
      .json({
        message: "Internal server error",
        error: (error as Error).message,
      });
  }
};

/**
 * Edit a listing (Owner only)
 */
export const editListing = async (req: EditListingRequest, res: Response) => {
  try {
    const { id } = req.params;
    const {
      title,
      description,
      pricePerDay,
      location,
      category,
      removeImages,
    } = req.body;

    if (!req.user?.userId)
      return res.status(401).json({ message: "User not authenticated" });

    const listing = await prisma.listing.findUnique({ where: { id } });
    if (!listing) return res.status(404).json({ message: "Listing not found" });
    if (listing.ownerId !== req.user.userId)
      return res.status(403).json({ message: "Unauthorized: Not the owner" });

    const images: Express.Multer.File[] = Array.isArray(req.files)
      ? req.files
      : (Object.values(req.files || {}).flat() as Express.Multer.File[]);

    let updatedImages: string[] = [...listing.images];

    // Remove images if requested
    if (removeImages) {
      const imagesToRemove = Array.isArray(removeImages)
        ? removeImages
        : JSON.parse(removeImages);
      for (const imgPath of imagesToRemove) {
        await supabase.storage.from(supabaseBucket).remove([imgPath]);
        updatedImages = updatedImages.filter((img) => img !== imgPath);
      }
    }

    // Upload new images
    if (images.length > 0) {
      for (const file of images) {
        const filePath = `${Date.now()}-${file.originalname}`;
        const { error: uploadError } = await supabase.storage
          .from(supabaseBucket)
          .upload(filePath, file.buffer, { contentType: file.mimetype });

        if (uploadError)
          return res
            .status(500)
            .json({
              message: "Image upload failed",
              error: uploadError.message,
            });

        updatedImages.push(filePath);
      }
    }

    const updatedListing = await prisma.listing.update({
      where: { id },
      data: {
        title: title ?? listing.title,
        description: description ?? listing.description,
        pricePerDay: pricePerDay ? Number(pricePerDay) : listing.pricePerDay,
        location: location ?? listing.location,
        category: category ?? listing.category,
        images: updatedImages,
      },
    });

    res
      .status(200)
      .json({
        message: "Listing updated successfully",
        listing: updatedListing,
      });
  } catch (error) {
    console.error("Error in editListing:", error);
    res.status(500).json({ message: "Internal server error", error: (error as Error).message });
  }
};

/**
 * Toggle listing status between APPROVED and SUSPENDED (Owner only)
 */
export const toggleListingStatus = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    if (!req.user?.userId)
      return res.status(401).json({ message: "User not authenticated" });

    const listing = await prisma.listing.findUnique({ where: { id } });
    if (!listing) return res.status(404).json({ message: "Listing not found" });
    if (listing.ownerId !== req.user.userId)
      return res.status(403).json({ message: "Unauthorized: Not the owner" });

    const newStatus = listing.status === "APPROVED" ? "SUSPENDED" : "APPROVED";
    const updated = await prisma.listing.update({
      where: { id },
      data: { status: newStatus },
    });

    res.status(200).json({ message: `Listing ${newStatus.toLowerCase()}`, listing: updated });
  } catch (error) {
    console.error("Error in toggleListingStatus:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

/**
 * Delete a listing (Owner only)
 */
export const deleteListing = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    if (!req.user?.userId)
      return res.status(401).json({ message: "User not authenticated" });

    const listing = await prisma.listing.findUnique({ where: { id } });
    if (!listing) return res.status(404).json({ message: "Listing not found" });
    if (listing.ownerId !== req.user.userId)
      return res.status(403).json({ message: "Unauthorized: Not the owner" });

    // Remove images from Supabase
    if (listing.images.length > 0) {
      await supabase.storage.from(supabaseBucket).remove(listing.images);
    }

    await prisma.listing.delete({ where: { id } });

    res.status(200).json({ message: "Listing deleted successfully" });
  } catch (error) {
    console.error("Error in deleteListing:", error);
    res.status(500).json({ message: "Internal server error", error: (error as Error).message });
  }
};
