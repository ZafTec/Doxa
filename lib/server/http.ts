import { NextResponse } from "next/server";
import { ZodError, type ZodType } from "zod";
import { ApiError, badRequest } from "./errors";

export * from "./errors";

const reasonByStatus: Record<number, string> = {
  400: "Bad Request",
  401: "Unauthorized",
  403: "Forbidden",
  404: "Not Found",
  409: "Conflict",
  410: "Gone",
  429: "Too Many Requests",
  500: "Internal Server Error",
};

/**
 * Error body shape kept from the old NestJS API (`{ statusCode, message,
 * error }`), so the admin forms' error handling reads it unchanged.
 */
export function errorResponse(err: unknown): NextResponse {
  if (err instanceof ZodError) {
    return NextResponse.json(
      {
        statusCode: 400,
        message: "Validation failed",
        error: reasonByStatus[400],
        errors: err.issues,
      },
      { status: 400 },
    );
  }
  if (err instanceof ApiError && err.status >= 400 && err.status < 600) {
    return NextResponse.json(
      { statusCode: err.status, message: err.message, error: reasonByStatus[err.status] },
      { status: err.status },
    );
  }
  console.error(err);
  return NextResponse.json(
    { statusCode: 500, message: "Internal server error", error: reasonByStatus[500] },
    { status: 500 },
  );
}

/** Wraps a route handler so thrown ApiErrors and ZodErrors become JSON responses. */
export function handler<Args extends unknown[]>(
  fn: (...args: Args) => Promise<Response>,
): (...args: Args) => Promise<Response> {
  return async (...args: Args) => {
    try {
      return await fn(...args);
    } catch (err) {
      return errorResponse(err);
    }
  };
}

export async function parseBody<T>(request: Request, schema: ZodType<T>): Promise<T> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw badRequest("Request body must be valid JSON");
  }
  return schema.parse(body);
}

export function parseQuery<T>(request: Request, schema: ZodType<T>): T {
  const params = Object.fromEntries(new URL(request.url).searchParams.entries());
  return schema.parse(params);
}
