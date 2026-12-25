import { mailboxes } from "@/content/contact";

// Text of /privacy and /terms. Google checks the privacy policy against what sign-in really does, so change it together with the code:
// src/app/api, src/lib/server and supabase/migrations.
export const legalEmail = mailboxes[0].address;
export const legalUpdated = "25 December 2026";

export type LegalText = { title: string; intro: string; sections: { heading: string; body: string[]; list?: string[] }[] };

export const privacyPolicy: LegalText = {
  title: "Privacy policy",
  intro: "What the HackNITR website collects, why, and how to have it deleted. You can look around the site without signing in.",
  sections: [
    {
      heading: "Who we are",
      body: ["This website is run by the HackNITR 8.0 team: OpenCode and DSC NIT Rourkela, at the National Institute of Technology Rourkela, Odisha, India."],
    },
    {
      heading: "What we receive from Google",
      body: ["Signing in with Google is optional. It is only used for the egg hunt, the game hidden in this website. When you sign in, Google sends us:"],
      list: ["your name", "your email address", "your profile picture", "the ID of your Google account"],
    },
    {
      heading: "What we store",
      body: [
        "Those Google account details are kept in our sign-in database. We never receive your Google password, and we cannot see your Gmail, Drive, contacts or anything else in your Google account.",
        "For the egg hunt we also store:",
      ],
      list: [
        "a short version of your name: your first name and last initial, such as \"Asha R.\"",
        "the eggs you found and when",
        "which riddles you were given and how many guesses you made in the last minute",
        "a scrambled code for each device you are signed in on, so the site can recognise you",
      ],
    },
    {
      heading: "How we use it",
      body: ["We use it to sign you in, save your points, run the leaderboard and prevent cheating. We do not use Google user data for advertising, and we do not sell it."],
    },
    {
      heading: "What other people can see",
      body: ["If you find all eight eggs, the public leaderboard shows your short name, your place and when you finished. It never shows your email address, full name or picture."],
    },
    {
      heading: "Cookies and browser storage",
      body: ["We do not use advertising or analytics cookies. We use:"],
      list: [
        "a sign-in cookie that lasts up to 30 days, or until you sign out",
        "a security cookie that protects the Google sign-in and lasts up to one hour",
        "temporary storage in your browser tab that remembers small things, such as whether you closed the Xori mascot",
      ],
    },
    {
      heading: "Services that help us run the site",
      body: ["We share data only with the services needed to run the site. They may process it outside India, and they receive technical details such as your IP address when they handle a request."],
      list: [
        "Google, for sign-in",
        "Supabase, for the sign-in and egg hunt database. It receives your IP address when you sign in, to limit repeated attempts",
        "Vercel, for hosting the website",
        "Cloudinary, for delivering images",
      ],
    },
    {
      heading: "Links to other websites",
      body: ["Registration for HackNITR 8.0 takes place on Unstop. What you enter there is covered by Unstop's own privacy policy. Other websites we link to have their own policies too."],
    },
    {
      heading: "How long we keep it, and how to delete it",
      body: [
        "We keep your sign-in details and egg hunt progress until you ask us to delete them, or until we no longer need them.",
        "To see, correct or delete your data, email us from the address you signed in with. Deleting it also removes your points and your place on the leaderboard. You can also remove this site's access in your Google account settings.",
      ],
    },
    {
      heading: "Changes to this policy",
      body: ["If this policy changes, we will update this page and the date on it."],
    },
  ],
};

export const terms: LegalText = {
  title: "Terms of service",
  intro: "The rules for using the HackNITR website and playing its egg hunt. By using the site, you agree to them.",
  sections: [
    {
      heading: "About this website",
      body: ["This website is run by the HackNITR 8.0 team: OpenCode and DSC NIT Rourkela. It gives information about the HackNITR 8.0 hackathon and includes an optional game, the egg hunt."],
    },
    {
      heading: "Taking part in the hackathon",
      body: ["These terms cover this website only. Registration takes place on Unstop, under Unstop's terms and the rules published there. Playing the egg hunt does not register you for the hackathon or affect your selection."],
    },
    {
      heading: "Signing in and playing",
      body: ["You need a Google account to save your egg hunt points. Please play fairly. You must not:"],
      list: [
        "use scripts, bots or several accounts to collect points",
        "sign in with an account that is not yours",
        "try to break, overload or get around the security of the website",
      ],
    },
    {
      heading: "The leaderboard",
      body: ["If you find all eight eggs, your first name and last initial appear on the public leaderboard. We may remove points or entries that were not earned fairly, or names that are offensive. Any rewards, and who gets them, are decided and announced by the HackNITR team. We may check how points were earned before giving a reward."],
    },
    {
      heading: "Content on this website",
      body: ["The HackNITR name, artwork and text belong to the HackNITR team or to the people who let us use them. Please ask before reusing them. Map data comes from OpenStreetMap contributors."],
    },
    {
      heading: "Changes and availability",
      body: ["We try to keep the website correct and online, but we cannot promise that it will always be available or free of mistakes. Event details may change. We may also change or end the egg hunt."],
    },
    {
      heading: "Links to other websites",
      body: ["We link to websites run by others, such as Unstop and social networks. We are not responsible for what they contain."],
    },
    {
      heading: "Changes to these terms",
      body: ["If these terms change, we will update this page and the date on it. Using the website after that means you accept the new terms."],
    },
  ],
};
