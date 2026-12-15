import { createS3Storage } from "./storage";

/** Best-effort removal of uploaded objects after their rows are gone. Never throws. */
export async function deleteStoredObjects(keys: string[]): Promise<void> {
  if (keys.length === 0 || !process.env.S3_BUCKET) return;
  try {
    const storage = createS3Storage();
    await Promise.allSettled(keys.map((key) => storage.delete(key)));
  } catch (err) {
    console.error("Could not remove stored images", err);
  }
}
