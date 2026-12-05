/**
 * Every photo on the site, in one place. Replace a file in public/images (or point
 * a value at another URL) to change it everywhere.
 *
 * All photos: Unsplash License (free for commercial use, no permission needed).
 * Credits are listed in README.md → "Photography".
 */
export const images = {
  hero: {
    /** Wide crop (about 16:7) for tablets and desktops. */
    src: '/images/hero-checkup-1600.webp',
    srcSet: '/images/hero-checkup-900.webp 900w, /images/hero-checkup-1600.webp 1600w',
    /** Taller crop for phones, where the notice block sits under the photo. */
    phoneSrc: '/images/hero-checkup-phone-900.webp',
    alt: 'Gloved hands gently checking the mouth of a calm black-and-tan dachshund on an exam table',
  },
  waitingDog: {
    src: '/images/waiting-dog-900.webp',
    srcSet: '/images/waiting-dog-480.webp 480w, /images/waiting-dog-900.webp 900w',
    alt: 'A white dog on a leash standing beside its owner, waiting calmly',
  },
  lapCat: {
    src: '/images/lap-cat-900.webp',
    srcSet: '/images/lap-cat-480.webp 480w, /images/lap-cat-900.webp 900w',
    alt: 'A silver tabby cat resting in its owner’s arms on a white chair',
  },
}
