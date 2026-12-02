import Image from "next/image";

/** Tofu, the app's mascot: a white cat holding a calendar page (public/tofu.svg). */
export function Tofu({ size = 64, className }: { size?: number; className?: string }) {
  return (
    <Image
      src="/tofu.svg"
      alt="Tofu the cat"
      width={size}
      height={size}
      // SVGs aren't run through Next's image optimiser.
      unoptimized
      className={className}
    />
  );
}
