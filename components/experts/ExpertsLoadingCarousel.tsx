"use client";

import Image from "next/image";

const CAROUSEL_IMAGES = [
  "/images/carousel1.png",
  "/images/carousel2.png",
  "/images/carousel3.png",
  "/images/carousel4.png",
] as const;

const TOTAL_ITEMS = 8; // duplicate set for seamless loop
const RADIUS_PX = 150;
const FACE_WIDTH = 80;
const FACE_HEIGHT = 100;

export default function ExpertsLoadingCarousel() {
  return (
    <div className="flex flex-col items-center justify-center gap-10 sm:gap-12 w-full">
      {/* 3D carousel: expert pictures moving right to left in a circular manner */}
      <div
        className="relative w-full flex justify-center items-center"
        style={{ perspective: "600px", height: "220px" }}
      >
        <div
          className="relative w-[240px] h-[220px]"
          style={{ transformStyle: "preserve-3d" }}
        >
          <div
            className="absolute inset-0 flex items-center justify-center animate-experts-carousel-spin"
            style={{ transformStyle: "preserve-3d" }}
          >
            {Array.from({ length: TOTAL_ITEMS }).map((_, i) => {
              const angleDeg = (360 / TOTAL_ITEMS) * i;
              const imgIndex = i % CAROUSEL_IMAGES.length;
              return (
                <div
                  key={i}
                  className="absolute rounded-2xl overflow-hidden bg-zinc-800/80 shadow-xl"
                  style={{
                    width: FACE_WIDTH,
                    height: FACE_HEIGHT,
                    left: "50%",
                    top: "50%",
                    marginLeft: -FACE_WIDTH / 2,
                    marginTop: -FACE_HEIGHT / 2,
                    transform: `rotateY(${angleDeg}deg) translateZ(${RADIUS_PX}px)`,
                    backfaceVisibility: "hidden",
                  }}
                >
                  <Image
                    src={CAROUSEL_IMAGES[imgIndex]}
                    alt=""
                    width={FACE_WIDTH}
                    height={FACE_HEIGHT}
                    className="object-cover w-full h-full"
                    unoptimized={CAROUSEL_IMAGES[imgIndex].startsWith("/images/")}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <p className="text-center text-white/90 text-sm sm:text-base font-medium">
        Finding the best experts for you...
      </p>
    </div>
  );
}
