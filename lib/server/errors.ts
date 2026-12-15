import { ApiError } from "@/lib/api/errors";

export { ApiError };

export const badRequest = (message: string) => new ApiError(message, 400);
export const unauthorized = (message = "Unauthorized") => new ApiError(message, 401);
export const forbidden = (message = "Forbidden") => new ApiError(message, 403);
export const notFound = (message = "Not found") => new ApiError(message, 404);
export const conflict = (message: string) => new ApiError(message, 409);
export const tooManyRequests = (message: string) => new ApiError(message, 429);
export const gone = (message: string) => new ApiError(message, 410);
