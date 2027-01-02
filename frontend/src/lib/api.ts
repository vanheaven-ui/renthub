import axios, { AxiosResponse, AxiosError, AxiosRequestConfig } from "axios";
import { toast } from "react-hot-toast";
import {
  ApiResponse,
  LoginPayload,
  RegisterPayload,
  AuthResponse,
  Listing,
  BookingPayload,
  Booking,
  User,
  BookingStatus,
  Review,
  InitiatePaymentPayload,
  PaymentResponse,
  OnlineStatus,
  SendMessagePayload,
  PaginatedMessages,
  AskExpertPayload,
  AskExpertResponse,
  UnreadCount,
  VerifyOtpResponse,
  VerifyOtpPayload,
  GenerateOtpApiResponse,
} from "../types";

// ----------------- Types -----------------
export interface CustomAxiosRequestConfig extends AxiosRequestConfig {
  silenceToast?: boolean;
}

interface BackendErrorResponse {
  message?: string;
}

// ----------------- Axios Instance -----------------
const API_BASE = process.env.NEXT_PUBLIC_BACKEND_URL;
if (!API_BASE && typeof window !== "undefined") {
  console.error("NEXT_PUBLIC_BACKEND_URL is not set. API calls will fail.");
}

const api = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
  headers: {
    'X-Requested-With': 'XMLHttpRequest',
  },
});

// Dedup toasts: same message won't fire twice within 4 seconds
const activeToastMessages = new Set<string>();
const showErrorToastOnce = (message: string) => {
  if (activeToastMessages.has(message)) return;
  activeToastMessages.add(message);
  toast.error(message, { id: message });
  setTimeout(() => activeToastMessages.delete(message), 4000);
};

// ----------------- Centralized Error Handling -----------------
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<BackendErrorResponse>) => {
    const config = error.config as CustomAxiosRequestConfig;
    const shouldShowToast = !config?.silenceToast;

    let errorMessage = "An unexpected error occurred. Please try again.";

    if (error.code === "ERR_NETWORK") {
      errorMessage = "Network error. Please check your internet connection.";
      if (shouldShowToast) showErrorToastOnce(errorMessage);
    } else if (error.response) {
      const status = error.response.status;
      const backendErrorMsg = error.response.data?.message;

      switch (status) {
        case 400:
          errorMessage = backendErrorMsg || "Bad Request. Please check your input.";
          break;
        case 401:
          errorMessage = "Your session has expired. Please log in again.";
          if (shouldShowToast) showErrorToastOnce(errorMessage);
          // Fire event so AuthProvider can redirect — skip on auth pages to avoid
          // treating a wrong-password attempt as a session expiry.
          if (
            typeof window !== "undefined" &&
            !window.location.pathname.startsWith("/login") &&
            !window.location.pathname.startsWith("/register")
          ) {
            window.dispatchEvent(new CustomEvent("sessionExpired"));
          }
          break;
        case 404:
          errorMessage = backendErrorMsg || "Resource not found.";
          break;
        case 409:
          errorMessage = backendErrorMsg || "Conflict. The resource is already in use.";
          break;
        case 429:
          // Rate limit exceeded - show friendly message but don't block
          errorMessage = backendErrorMsg || "Please slow down. You're sending too many requests.";
          // Don't show toast for 429 to avoid blocking chat
          console.warn("Rate limit exceeded:", errorMessage);
          break;
        case 500:
          errorMessage = backendErrorMsg || "Server error. Please try again later.";
          break;
        default:
          errorMessage = backendErrorMsg || `Error: ${error.message}`;
      }

      if (shouldShowToast && status !== 401 && status !== 404) {
        showErrorToastOnce(errorMessage);
      }
    }

    console.error("API call failed:", errorMessage);
    return Promise.reject(new Error(errorMessage));
  }
);

// ----------------- AUTH API -----------------
export const getMe = async (): Promise<User> => {
  const res: AxiosResponse<ApiResponse<User>> = await api.get("/api/auth/me", {
    silenceToast: true,
  } as CustomAxiosRequestConfig);
  return res.data.data;
};

export const loginUser = async (
  payload: LoginPayload
): Promise<AuthResponse> => {
  const res: AxiosResponse<ApiResponse<AuthResponse>> = await api.post(
    "/api/auth/login",
    payload
  );
  return res.data.data;
};

export const registerUser = async (
  payload: RegisterPayload
): Promise<AuthResponse> => {
  const res: AxiosResponse<ApiResponse<AuthResponse>> = await api.post(
    "/api/auth/register",
    payload
  );
  return res.data.data;
};

export const logoutUser = async (): Promise<void> => {
  await api.post("/api/auth/logout");
};

// ----------------- Listings -----------------
export interface PaginatedListings {
  listings: Listing[];
  pagination: { page: number; limit: number; total: number; pages: number };
}

export const getListings = async (
  filters?: {
    search?: string | null;
    category?: string | null;
    minPrice?: number | null;
    maxPrice?: number | null;
    location?: string | null;
  },
  page = 1,
  limit = 20
): Promise<PaginatedListings> => {
  const params: Record<string, string | number> = { page, limit };

  if (filters) {
    if (filters.search) params.search = filters.search;
    if (filters.category) params.category = filters.category;
    if (filters.minPrice != null) params.minPrice = filters.minPrice;
    if (filters.maxPrice != null) params.maxPrice = filters.maxPrice;
    if (filters.location) params.location = filters.location;
  }

  const res: AxiosResponse<PaginatedListings> = await api.get("/api/listings", { params });
  return res.data;
};

export const getMyListings = async (): Promise<Listing[]> => {
  const res: AxiosResponse<Listing[]> = await api.get(
    "/api/listings/my-listings"
  );
  return res.data;
};

export const getListingById = async (id: string): Promise<Listing> => {
  const res: AxiosResponse<Listing> = await api.get(`/api/listings/${id}`);
  return res.data;
};

// Server-side friendly version for SSR (no cookies, public endpoint)
export const getListingByIdSSR = async (id: string): Promise<Listing> => {
  const API_BASE = process.env.NEXT_PUBLIC_BACKEND_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
  const res = await fetch(`${API_BASE}/api/listings/${id}`, {
    cache: "no-store",
  });
  
  if (!res.ok) {
    throw new Error(`Failed to fetch listing: ${res.status}`);
  }
  
  return res.json();
};

export const createListing = async (formData: FormData): Promise<Listing> => {
  const { data } = await api.post<{ data: Listing }>(
    "/api/listings",
    formData,
    { headers: { "Content-Type": "multipart/form-data" } }
  );
  return data.data;
};

export const updateListing = async (
  id: string,
  formData: FormData
): Promise<Listing> => {
  const { data } = await api.patch<{ data: Listing }>(
    `/api/listings/${id}`,
    formData,
    { headers: { "Content-Type": "multipart/form-data" } }
  );
  return data.data;
};

export const deleteListing = async (id: string): Promise<void> => {
  await api.delete(`/api/listings/${id}`);
};

export const toggleListingStatus = async (id: string): Promise<{ listing: Listing }> => {
  const res = await api.patch<{ message: string; listing: Listing }>(`/api/listings/${id}/toggle-status`);
  return res.data;
};

// ----------------- Bookings -----------------
export const createBooking = async (
  payload: BookingPayload
): Promise<Booking> => {
  const res: AxiosResponse<ApiResponse<Booking>> = await api.post(
    "/api/bookings",
    payload
  );
  return res.data.data;
};

export const getBookingById = async (bookingId: string): Promise<Booking> => {
  const res: AxiosResponse<Booking> = await api.get(
    `/api/bookings/${bookingId}`
  );
  return res.data;
};

export interface PaginatedBookings {
  bookings: Booking[];
  pagination: { page: number; limit: number; total: number; pages: number };
}

export const getMyBookings = async (page = 1, limit = 50): Promise<PaginatedBookings> => {
  const res: AxiosResponse<PaginatedBookings> = await api.get(
    "/api/bookings/my-bookings",
    { params: { page, limit } }
  );
  return res.data;
};

export const updateBookingStatus = async (
  bookingId: string,
  status: BookingStatus
): Promise<Booking> => {
  const res: AxiosResponse<Booking> = await api.patch(
    `/api/bookings/${bookingId}/status`,
    { status }
  );
  return res.data;
};

export const cancelBooking = async (bookingId: string): Promise<void> => {
  await api.delete(`/api/bookings/${bookingId}`);
};

export const updateBookingDates = async (params: {
  bookingId: string;
  startDate: string;
  endDate: string;
}): Promise<Booking> => {
  const res: AxiosResponse<Booking> = await api.patch(
    `/api/bookings/${params.bookingId}/dates`,
    {
      startDate: params.startDate,
      endDate: params.endDate,
    }
  );
  return res.data;
};

// ----------------- Reviews -----------------
export const createReview = async (
  listingId: string,
  payload: { rating: number; comment?: string }
): Promise<Review> => {
  const data = { ...payload, listingId };
  const res: AxiosResponse<Review> = await api.post(`/api/reviews`, data);
  return res.data;
};

export const getListingReviews = async (
  listingId: string
): Promise<Review[]> => {
  const res: AxiosResponse<Review[]> = await api.get(
    `/api/reviews/${listingId}`
  );

  return res.data;
};

// ----------------- PAYMENTS / OTP -----------------
export const initiatePayment = async (
  payload: InitiatePaymentPayload
): Promise<PaymentResponse> => {
  const { data } = await api.post<PaymentResponse>(
    "/api/payments/initiate",
    payload
  );
  return data;
};

export const verifyOtp = async (
  payload: VerifyOtpPayload
): Promise<VerifyOtpResponse> => {
  const { data } = await api.post<VerifyOtpResponse>(
    `/api/payments/verify-otp`,
    payload
  );
  return data;
};

export const generatePaymentOtp = async (
  bookingId: string
): Promise<{ otp: string }> => {
  const response = await api.post<GenerateOtpApiResponse>(
    "/api/payments/generate-otp",
    { bookingId }
  );
  return response.data.data;
};

// ----------------- Users -----------------
export const getUserProfile = async (userId: string): Promise<User> => {
  const res: AxiosResponse<ApiResponse<User>> = await api.get(
    `/api/users/${userId}`
  );
  return res.data.data;
};

export const getUserOnlineStatus = async (
  userId: string
): Promise<OnlineStatus> => {
  const res: AxiosResponse<OnlineStatus> = await api.get(
    `/api/bookings/online-status/${userId}`
  );
  return res.data;
};

// ----------------- Messaging -----------------
export const getBookingMessages = async (
  bookingId: string,
  page = 1,
  limit = 20
): Promise<PaginatedMessages> => {
  const res: AxiosResponse<PaginatedMessages> = await api.get(
    `/api/bookings/${bookingId}/messages`,
    {
      params: { page, limit },
    } as CustomAxiosRequestConfig
  );
  return res.data;
};

export const sendMessageHttp = async (
  payload: SendMessagePayload & { tempId: string }
): Promise<{ success: boolean; tempId: string }> => {
  const res: AxiosResponse<{ success: boolean; tempId: string }> =
    await api.post(`/api/bookings/${payload.bookingId}/messages`, payload);
  return res.data;
};

export const getUnreadMessages = async (
  bookingId: string
): Promise<{ bookingId: string; unreadCount: number }> => {
  const res: AxiosResponse<{ bookingId: string; unreadCount: number }> =
    await api.get(`/api/bookings/${bookingId}/messages/unread`);
  return res.data;
};

export const getUnreadMessagesBatch = async (
  bookingIds: string[]
): Promise<UnreadCount[]> => {
  const res: AxiosResponse<UnreadCount[]> = await api.post(
    `/api/bookings/unread/batch`,
    { bookingIds },
    { withCredentials: true }
  );
  return res.data;
};

export const markMessagesAsRead = async (
  bookingId: string
): Promise<{ success: boolean }> => {
  const res: AxiosResponse<{ success: boolean }> = await api.patch(
    `/api/bookings/${bookingId}/messages/read`
  );
  return res.data;
};

// ----------------- AI / Generative -----------------
export const askUgandaRentalExpert = async (
  payload: AskExpertPayload
): Promise<AskExpertResponse> => {
  const res: AxiosResponse<AskExpertResponse> = await api.post(
    "/api/ai/ask-expert",
    payload,
    {
      silenceToast: true,
    } as CustomAxiosRequestConfig
  );
  return res.data;
};
