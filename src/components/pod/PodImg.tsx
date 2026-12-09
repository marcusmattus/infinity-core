import type { ImgHTMLAttributes } from "react";
import { podImage, type PodShot } from "./assets";

/**
 * One Pod render in a fixed-ratio frame, so nothing shifts while it loads.
 * Shows a labelled placeholder if the render isn't in the build yet.
 */
export function PodImg({
  shot,
  fallback,
  alt,
  ratio,
  sizes = "100vw",
  priority = false,
  fit = "cover",
  className = "",
  imgClassName = "",
  ...rest
}: {
  shot: PodShot;
  /** Used while `shot` has no render in the build yet. */
  fallback?: PodShot;
  alt: string;
  /** width / height, e.g. 16 / 9 */
  ratio: number;
  sizes?: string;
  priority?: boolean;
  fit?: "cover" | "contain";
  className?: string;
  imgClassName?: string;
} & Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "srcSet" | "alt" | "sizes">) {
  const image = podImage(shot) ?? (fallback ? podImage(fallback) : null);
  const width = 1600;
  const height = Math.round(width / ratio);

  return (
    <div
      className={`relative overflow-hidden bg-carbon ${className}`}
      style={{ aspectRatio: `${ratio}` }}
    >
      {image ? (
        <img
          src={image.src}
          srcSet={image.srcSet}
          sizes={sizes}
          alt={alt}
          width={width}
          height={height}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          {...(priority ? { fetchPriority: "high" as const } : {})}
          className={`absolute inset-0 h-full w-full ${fit === "cover" ? "object-cover" : "object-contain"} ${imgClassName}`}
          {...rest}
        />
      ) : (
        <div
          role="img"
          aria-label={alt}
          className="absolute inset-0 flex items-center justify-center"
        >
          <span className="label-mono text-ash">Render · {shot}</span>
        </div>
      )}
    </div>
  );
}
