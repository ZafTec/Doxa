import axios from "axios";
import { put } from "@vercel/blob/client";
import { api } from "../client";
import type {
  Asset,
  CompleteAssetUploadPayload,
  ImportAssetFromUrlPayload,
  PresignAssetUploadPayload,
  PresignAssetUploadTicket,
} from "./types";

export const assetsClientApi = {
  presign: (payload: PresignAssetUploadPayload) =>
    api.post<PresignAssetUploadTicket>("/asset/uploads/presign", payload),

  complete: (payload: CompleteAssetUploadPayload) =>
    api.post<Asset>("/asset/uploads/complete", payload),

  /** Server fetches the URL, validates it, and writes the bytes to object storage. */
  importFromUrl: (payload: ImportAssetFromUrlPayload) =>
    api.post<Asset>("/asset/uploads/from-url", payload),

  remove: (assetId: string) => api.delete<{ message: string }>(`/asset/${assetId}`),
};

/** SHA-256 of a file as hex, used to refuse the same photo twice. */
export async function hashFile(file: Blob): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export type UploadProgress = {
  loaded: number;
  total: number;
  percent: number;
};

/**
 * Sends the file bytes straight to object storage, never through this app's
 * API: a presigned PUT for S3-compatible buckets, or a scoped client token for
 * Vercel Blob. Deliberately bypasses `apiClient` (no JSON content type, no
 * session cookie).
 */
export async function uploadAssetFile(
  ticket: PresignAssetUploadTicket,
  file: File,
  options: {
    signal?: AbortSignal;
    onProgress: (progress: UploadProgress) => void;
  },
): Promise<void> {
  const report = (loaded: number) => {
    const total = file.size;
    const percent = total === 0 ? 0 : Math.min(100, Math.round((loaded / total) * 100));
    options.onProgress({ loaded, total, percent });
  };

  if (ticket.provider === "vercel-blob" && ticket.clientToken) {
    await put(ticket.key, file, {
      access: "public",
      token: ticket.clientToken,
      contentType: file.type,
      abortSignal: options.signal,
      onUploadProgress: ({ loaded }) => report(loaded),
    });
    return;
  }

  await axios.put(ticket.uploadUrl, file, {
    headers: ticket.headers,
    signal: options.signal,
    withCredentials: false,
    onUploadProgress: ({ loaded }) => report(loaded),
  });
}
