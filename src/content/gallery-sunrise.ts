// The secret message in the gallery's sunrise easter egg (src/features/gallery).
// Scroll past the last photo in the gallery: the night ends, a new sun rises from behind the bridge, and it turns out to be a letter.
// Clicking it opens this message. Anyone can edit the text below; nothing else needs to change.

export const sunriseLetter = {
  /** Small label above the title. */
  eyebrow: "YOU WAITED FOR SUNRISE",
  /** Big title. */
  title: "A LETTER AT DAWN",
  /** The message, one paragraph per line. */
  paragraphs: [
    "Every HackNITR night looks the same from the inside: screens glowing, code half working, and someone saying \"just one more fix\" at 4 AM.",
    "Then the sky turns gold, the demo finally runs, and it all makes sense. You kept scrolling after the last photo, so you already know the feeling: the best part comes right after you think it's over.",
    "See you at sunrise.",
  ],
  /** Who it's from. */
  signoff: "Team HackNITR",
  /** The button that closes the message. */
  back: "← BACK TO THE GALLERY",
};
