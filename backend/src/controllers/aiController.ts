import { Request, Response } from "express";
import { GoogleGenAI, FunctionDeclaration, Type, Tool, Content } from "@google/genai";
import { prisma } from "../lib/prisma";

// Get environment variables (validated at request time)
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = process.env.GEMINI_MODEL;

// Initialize AI client (will fail gracefully if key is missing)
let ai: GoogleGenAI | null = null;
if (GEMINI_API_KEY) {
  ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
}

// -----------------------------
// Tool: Search Listings
// -----------------------------

/**
 * Search approved listings from the database
 * Read-only tool - no mutations
 */
export async function searchListings(params: {
  location?: string;
  maxPrice?: number;
  category?: string;
  startDate?: string;
  endDate?: string;
}): Promise<any[]> {
  const where: any = {
    status: "APPROVED",
  };

  if (params.location) {
    where.location = {
      contains: params.location,
      mode: "insensitive",
    };
  }

  if (params.maxPrice) {
    where.pricePerDay = { lte: params.maxPrice };
  }

  if (params.category) {
    where.category = params.category;
  }

  // If dates provided, exclude listings with existing bookings
  if (params.startDate && params.endDate) {
    const start = new Date(params.startDate);
    const end = new Date(params.endDate);

    const bookedListingIds = await prisma.booking.findMany({
      where: {
        status: { in: ["PENDING", "CONFIRMED"] },
        AND: [
          { startDate: { lte: end } },
          { endDate: { gte: start } },
        ],
      },
      select: { listingId: true },
      distinct: ["listingId"],
    });

    if (bookedListingIds.length > 0) {
      where.id = { notIn: bookedListingIds.map((b) => b.listingId) };
    }
  }

  const listings = await prisma.listing.findMany({
    where,
    select: {
      id: true,
      title: true,
      location: true,
      pricePerDay: true,
      category: true,
      images: true,
    },
    take: 10, // Limit results
  });

  return listings.map((listing) => ({
    id: listing.id,
    title: listing.title,
    location: listing.location,
    pricePerDay: listing.pricePerDay,
    category: listing.category,
    images: listing.images,
    url: `${process.env.FRONTEND_URL}/listing/${listing.id}`,
  }));
}

// -----------------------------
// Helper Function: Call Gemini API with Tool Calling and Streaming
// -----------------------------

/**
 * Sends a query to the Gemini model with tool calling and streaming
 */
async function getUgandaRentalExpertResponse(
  query: string,
  context?: string,
  onChunk?: (chunk: string) => void
): Promise<string> {
  // Validate environment variables at request time
  if (!GEMINI_API_KEY || !ai) {
    throw new Error("AI service is not configured. Please contact support.");
  }
  if (!GEMINI_MODEL) {
    throw new Error("AI model is not configured. Please contact support.");
  }

  const systemInstruction = `
You are an **Uganda Rental Business Expert AI** for a Peer-to-Peer Rental platform.
Your function is to provide comprehensive, exhaustive, and detailed responses specific to the
Ugandan rental context (laws, market trends, investment).

You have access to a search_listings tool that can search approved rental listings in the database.
Use this tool when the user asks about available rentals, properties in a specific location, or similar queries.

${
  context
    ? `
**IMPORTANT CONTEXT:** The user is currently interacting with the platform regarding the following information:
---
${context}
---
Use this context to tailor your advice, but do not hallucinate information not present in the context.
`
    : ""
}

IMPORTANT:
- Only use information from tool results
- Always include listing links when mentioning properties
- If no listings match, clearly state that no results were found
- Do not hallucinate information not present in tool results
- Do not expose personal data or internal system information
`;

  // Define the search_listings tool using proper types
  const searchListingsTool: FunctionDeclaration = {
    name: "search_listings",
    description: "Search for approved rental listings in the database",
    parameters: {
      type: Type.OBJECT,
      properties: {
        location: {
          type: Type.STRING,
          description: "City or area in Uganda",
        },
        maxPrice: {
          type: Type.NUMBER,
          description: "Maximum price per day in UGX",
        },
        category: {
          type: Type.STRING,
          description: "Property type (Apartment, House, Villa, etc.)",
        },
        startDate: {
          type: Type.STRING,
          description: "Check-in date (YYYY-MM-DD format)",
        },
        endDate: {
          type: Type.STRING,
          description: "Check-out date (YYYY-MM-DD format)",
        },
      },
      required: [],
    },
  };

  const tools: Tool = {
    functionDeclarations: [searchListingsTool],
  };

  try {
    const fullQuery = query.trim();

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: [
        {
          role: "user",
          parts: [{ text: fullQuery }],
        },
      ],
      config: {
        systemInstruction,
        tools: [tools],
      },
    });

    let fullResponse = "";

    // Check if the model made a function call
    const functionCalls = response.functionCalls;
    if (functionCalls && functionCalls.length > 0) {
      // Execute the function call
      for (const call of functionCalls) {
        if (call.name === "search_listings") {
          const toolResults = await searchListings(call.args as any);

          // Send the function response back to the model
          // Include the model's response (which contains the function call) and the function response
          const modelContent = response.candidates?.[0]?.content;
          if (!modelContent) {
            throw new Error("No content returned from model");
          }

          const chatHistory: Content[] = [
            {
              role: "user",
              parts: [{ text: fullQuery }],
            },
            modelContent,
            {
              role: "user",
              parts: [
                {
                  functionResponse: {
                    name: "search_listings",
                    response: { listings: toolResults },
                  },
                },
              ],
            },
          ];

          const functionResponseResult = await ai.models.generateContent({
            model: GEMINI_MODEL,
            contents: chatHistory,
            config: {
              systemInstruction,
            },
          });

          const responseText = functionResponseResult.text;
          if (responseText) {
            fullResponse = responseText;
            if (onChunk) {
              onChunk(responseText);
            }
          }
        }
      }
    } else {
      // No function call, stream the text response
      const responseText = response.text;
      if (responseText) {
        fullResponse = responseText;
        if (onChunk) {
          onChunk(responseText);
        }
      }
    }

    return fullResponse;
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw new Error("Failed to get response from AI expert. Please try again.");
  }
}

// -----------------------------
// POST /ai/ask-expert (with streaming)
// -----------------------------

/**
 * Handles user questions with streaming responses and tool calling
 * Expected Request Body: { question: string, listingId?: string }
 */
export const askUgandaRentalExpert = async (req: Request, res: Response) => {
  const { question, listingId } = req.body;

  // Validate input
  if (!question || typeof question !== "string" || question.trim() === "") {
    return res.status(400).json({ error: "A valid question is required." });
  }

  if (question.length > 500) {
    return res.status(400).json({ error: "Question must be 500 characters or less." });
  }

  // Set headers for streaming
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Transfer-Encoding", "chunked");

  try {
    let context: string | undefined;

    // Fetch listing context if listingId is provided
    if (listingId) {
      try {
        const listing = await prisma.listing.findUnique({
          where: { id: listingId },
          select: {
            title: true,
            description: true,
            location: true,
            pricePerDay: true,
            rules: true,
          },
        });

        if (listing) {
          context = `Listing ID: ${listingId}, Title: ${listing.title}, Location: ${listing.location}, Price: ${listing.pricePerDay} UGX, Description: ${listing.description}, Rules: ${listing.rules}`;
        }
      } catch (dbError) {
        console.warn(
          "Could not fetch listing context. Proceeding without context.",
          dbError
        );
        // Non-fatal: continue without context
      }
    }

    let fullResponse = "";

    await getUgandaRentalExpertResponse(question, context, (chunk) => {
      fullResponse += chunk;
      res.write(chunk);
    });

    // Check response length limit (approximate word count: 500 words ≈ 3000 chars)
    if (fullResponse.length > 3000) {
      res.write("\n\n[Response truncated due to length limit]");
    }

    res.end();
  } catch (error) {
    console.error("Controller Error:", error);
    if (!res.headersSent) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : "Failed to get response from AI expert. Please try again.";
      res.status(500).json({ error: errorMessage });
    }
  }
};


