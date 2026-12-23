export const FILE_TYPES = ["HTML", "ZIP", "FIG", "PSD", "AI", "PNG", "SVG", "PDF", "PPTX"];
export const IMAGE_EXTENSIONS = ["jpg", "jpeg", "png", "webp"];

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_FILE_BYTES = 50 * 1024 * 1024;

export const formatBytes = (bytes: number): string => {
  if (bytes < 1024 * 1024) return `${Math.max(Math.round(bytes / 1024), 1)} KB`;
  if (bytes < 1024 * 1024 * 1024) {
    return `${Number((bytes / 1024 / 1024).toFixed(1))} MB`;
  }
  return `${Number((bytes / 1024 / 1024 / 1024).toFixed(1))} GB`;
};