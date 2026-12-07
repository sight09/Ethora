/**
 * Client-side image upload and compression utility.
 * Compresses uploaded images using an HTML5 canvas to keep Base64 strings
 * lightweight (< 50KB) so they fit effortlessly within browser LocalStorage.
 */

export interface CompressImageOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number; // 0.1 to 1.0
  format?: "image/webp" | "image/jpeg";
}

export function compressAndEncodeImage(
  file: File,
  options: CompressImageOptions = {}
): Promise<string> {
  const {
    maxWidth = 400,
    maxHeight = 400,
    quality = 0.85,
    format = "image/webp",
  } = options;

  return new Promise((resolve, reject) => {
    // Basic file validation
    if (!file.type.startsWith("image/")) {
      return reject(new Error("Selected file must be an image."));
    }

    const reader = new FileReader();

    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        // Calculate aspect-ratio scale
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          return resolve(event.target?.result as string);
        }

        // Draw image onto canvas with smoothing
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, width, height);

        // Export compressed Base64 DataURL
        try {
          const compressedDataUrl = canvas.toDataURL(format, quality);
          resolve(compressedDataUrl);
        } catch {
          // Fallback to jpeg if format unsupported
          const fallbackDataUrl = canvas.toDataURL("image/jpeg", quality);
          resolve(fallbackDataUrl);
        }
      };

      img.onerror = () => reject(new Error("Failed to load and render image."));
      img.src = event.target?.result as string;
    };

    reader.onerror = () => reject(new Error("Failed to read image file."));
    reader.readAsDataURL(file);
  });
}

export const PRESET_AVATARS = [
  { id: "viper", name: "Viper Assassin", path: "/images/avatars/avatar-viper.jpg" },
  { id: "lion", name: "Cyber Lion", path: "/images/avatars/avatar-lion.jpg" },
  { id: "habesha", name: "Habesha Knight", path: "/images/avatars/avatar-habesha.jpg" },
  { id: "rift", name: "Rift Phantom", path: "/images/avatars/avatar-rift.jpg" },
  { id: "apex", name: "Apex Sniper", path: "/images/avatars/avatar-apex.svg" },
  { id: "zen", name: "Zen Tactician", path: "/images/avatars/avatar-zenmaster.svg" },
  { id: "luna", name: "Neon Valkyrie", path: "/images/avatars/avatar-luna.svg" },
  { id: "phoenix", name: "Abyssinia Phoenix", path: "/images/avatars/avatar-phoenix.svg" },
  { id: "crest", name: "Apex Crest", path: "/images/avatars/avatar-apex-crest.jpg" },
];

const LEGACY_AVATAR_MAP: Record<string, string> = {
  "/images/avatars/avatar-viper.svg": "/images/avatars/avatar-viper.jpg",
  "/images/avatars/avatar-lion.svg": "/images/avatars/avatar-lion.jpg",
  "/images/avatars/avatar-habesha.svg": "/images/avatars/avatar-habesha.jpg",
  "/images/avatars/avatar-rift.svg": "/images/avatars/avatar-rift.jpg",
  "/images/avatar-shadowking.png": "/images/avatars/avatar-apex-crest.jpg",
  "/images/avatar-gamerift.png": "/images/avatars/avatar-phoenix.svg",
  "/images/avatar-zenmaster.png": "/images/avatars/avatar-zenmaster.svg",
};

export function normalizeAvatarPath(avatar?: string): string {
  if (!avatar) return "/images/avatars/avatar-viper.jpg";
  return LEGACY_AVATAR_MAP[avatar] || avatar;
}

export const PRESET_BANNERS = [
  { id: "stadium", name: "Millennium Hall Arena", path: "/images/ethora-stadium-banner.jpg" },
  { id: "clean", name: "Vanguard Main Stage", path: "/images/login-arena-clean.jpg" },
  { id: "ranking", name: "National Apex Grid", path: "/images/ethora-ranking-bg.png" },
];
