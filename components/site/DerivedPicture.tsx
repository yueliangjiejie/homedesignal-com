import { imageDerivatives } from "@/lib/images";

/** The site's one image element: serves the derived AVIF/WebP variants from
 *  lib/image-manifest.json (written by scripts/optimize-images.mjs) as
 *  <source> sets, with the original as fallback, and always lazy-loads with
 *  async decoding and intrinsic width/height so the page never shifts. Used
 *  for every example/showcase photo; falls back to a plain <img> when the
 *  manifest has no entry for the source. */
type DerivedPictureProps = {
  src: string;
  alt: string;
  /** Intrinsic fallback dimensions, used only when the manifest lacks the src. */
  width?: number;
  height?: number;
  loading?: "lazy" | "eager";
  sizes?: string;
};

export function DerivedPicture({ src, alt, width, height, loading = "lazy", sizes }: DerivedPictureProps) {
  const derived = imageDerivatives(src);
  if (!derived) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt={alt} loading={loading} decoding="async" width={width} height={height} sizes={sizes} />
    );
  }
  return (
    <picture>
      {derived.sources.map((source) => (
        <source key={source.type} type={source.type} srcSet={source.srcSet} sizes={sizes} />
      ))}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        width={derived.width}
        height={derived.height}
        loading={loading}
        decoding="async"
        sizes={sizes}
      />
    </picture>
  );
}

export default DerivedPicture;
