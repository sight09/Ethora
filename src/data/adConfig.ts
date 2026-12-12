export interface LandingAdSlide {
  id: string;
  title: string;
  studio: string;
  imageUrl: string;
  alt: string;
  href?: string;
}

/**
 * Front-page Auto-Sliding Advertisement Carousel.
 * Add, remove, or swap image files inside `public/images/ads/`
 * and update this list to feature sponsors and Ethiopian game titles.
 */
export const FEATURED_AD_SLIDES: LandingAdSlide[] = [
  {
    id: "ad-7kilo",
    title: "7Kilo",
    studio: "Tikus Games",
    imageUrl: "/images/ads/7kilo.jpg",
    alt: "7Kilo — An Ethiopian Open-World Action Adventure Game by Tikus Games",
  },
  {
    id: "ad-run-senzero",
    title: "Run Senzero",
    studio: "BinaryAbyssinia",
    imageUrl: "/images/ads/run-senzero.jpg",
    alt: "Run Senzero — 3D Ethiopian Endless Runner Game by BinaryAbyssinia",
  },
  {
    id: "ad-gebeta",
    title: "Gebeta",
    studio: "Qene Games • Carry1st",
    imageUrl: "/images/ads/gebeta.jpg",
    alt: "Gebeta — Modern African Board Game by Qene Games",
  },
  {
    id: "ad-enkokelesh",
    title: "Enkokelesh",
    studio: "BinaryAbyssinia",
    imageUrl: "/images/ads/enkokelesh.jpg",
    alt: "Enkokelesh — Traditional Ethiopian Riddle Game by BinaryAbyssinia",
  },
  {
    id: "ad-conquer",
    title: "Conquer (Karta Conquer)",
    studio: "Ethiopian Card Game",
    imageUrl: "/images/ads/conquer.jpg",
    alt: "Conquer — The Classic Ethiopian Card Game",
  },
  {
    id: "ad-kukulu",
    title: "Kukulu",
    studio: "Best African Mobile Game",
    imageUrl: "/images/ads/kukulu.jpg",
    alt: "Kukulu — The Ethiopian Runner Game",
  },
  {
    id: "ad-et-pool",
    title: "Et Pool",
    studio: "Ethiopian Independent Developer",
    imageUrl: "/images/ads/et-pool.jpg",
    alt: "Et Pool — Ethiopian Straight Pool",
  },
  {
    id: "ad-yegna-kelemoch",
    title: "Yegna Kelemoch",
    studio: "Dima Creative / Panada Games",
    imageUrl: "/images/ads/yegna-kelemoch.jpg",
    alt: "Yegna Kelemoch — A Culturally Inspired Puzzle Game",
  },
  {
    id: "ad-mamo",
    title: "Mamo",
    studio: "Enechawet Games",
    imageUrl: "/images/ads/mamo.jpg",
    alt: "Mamo — A Journey of Courage, An Adventure by Enechawet Games",
  },
];
