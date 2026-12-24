/*
 * The words on the site's info pages, shared by the pages themselves (/terms, /privacy,
 * /developers, /contact, /careers, /blog, /faq) and the pop-ups the dial opens on the bubbles
 * page (DialPanels.tsx), so the two never drift apart.
 */

export const CONTACT_EMAIL = "hello@mazaagames.com";

export type Section = { heading: string; body: string[] };

export const TERMS_SECTIONS: Section[] = [
  {
    heading: "1. Acceptance of terms",
    body: [
      "By accessing or using Mazaa Games (\"we\", \"us\", \"our\"), you agree to be bound by these Terms of Service. If you do not agree, please do not use the site.",
    ],
  },
  {
    heading: "2. Using Mazaa Games",
    body: [
      "Mazaa Games provides free access to browser-playable games, many of which are embedded from third-party developers. Games are offered \"as is\" for personal, non-commercial entertainment use.",
      "You agree not to misuse the site — including attempting to disrupt service, scrape content at scale, reverse engineer embedded games, or use the platform for any unlawful purpose.",
      "We may add, remove, or modify games and features at any time without notice.",
    ],
  },
  {
    heading: "3. Accounts",
    body: [
      "Creating an account is optional but required for features like saving favorites and profile customization.",
      "You are responsible for maintaining the confidentiality of your login credentials and for all activity under your account.",
      "We reserve the right to suspend or terminate accounts that violate these terms or that we believe pose a risk to the platform or other users.",
    ],
  },
  {
    heading: "4. Third-party games & content",
    body: [
      "Games featured on Mazaa Games are the property of their respective owners and developers, as noted in our footer. We do not claim ownership of third-party game content, artwork, or code.",
      "We are not responsible for the content, functionality, or availability of embedded third-party games, and your use of them may be subject to the third party's own terms.",
      "If you believe content on Mazaa Games infringes your intellectual property rights, contact us at hello@mazaagames.com.",
    ],
  },
  {
    heading: "5. Intellectual property",
    body: [
      "The Mazaa Games name, logo, and site design are the property of Mazaa Games and may not be copied or used without permission.",
      "You may not reproduce, redistribute, or resell any part of the site outside of normal personal use of the platform.",
    ],
  },
  {
    heading: "6. Disclaimers",
    body: [
      "Mazaa Games is provided on an \"as is\" and \"as available\" basis without warranties of any kind, whether express or implied, including uninterrupted availability or fitness for a particular purpose.",
      "We do not guarantee that games will be free of bugs, downtime, or errors, since many are hosted or embedded from external providers outside our control.",
    ],
  },
  {
    heading: "7. Limitation of liability",
    body: [
      "To the fullest extent permitted by law, Mazaa Games and its team shall not be liable for any indirect, incidental, or consequential damages arising from your use of, or inability to use, the site or any embedded game.",
    ],
  },
  {
    heading: "8. Changes to these terms",
    body: [
      "We may revise these Terms of Service from time to time. Continued use of Mazaa Games after changes are posted constitutes your acceptance of the updated terms.",
    ],
  },
  {
    heading: "9. Contact",
    body: [
      "Questions about these terms can be sent to hello@mazaagames.com.",
    ],
  },
];

export const PRIVACY_SECTIONS: Section[] = [
  {
    heading: "1. Information we collect",
    body: [
      "Account information: if you create a Mazaa Games account, we collect the email address, username, and password (stored in hashed form) you provide.",
      "Usage data: we collect information about the games you play, your favorites, and general interactions with the site to improve recommendations and performance.",
      "Device & log data: like most websites, we automatically collect IP address, browser type, device type, and pages visited via standard server logs and analytics tools.",
      "Cookies: we use cookies and similar technologies to keep you signed in, remember your preferences, and understand how the site is used.",
    ],
  },
  {
    heading: "2. How we use your information",
    body: [
      "To operate and maintain your account, save your progress and favorites, and personalize game recommendations.",
      "To monitor and improve site performance, security, and the overall player experience.",
      "To communicate with you about your account, site updates, or in response to messages sent to hello@mazaagames.com.",
      "We do not sell your personal information to third parties.",
    ],
  },
  {
    heading: "3. Embedded games & third parties",
    body: [
      "Games on Mazaa Games are often loaded from third-party developers via embedded iframes. When you play a game, that game provider may independently collect data (such as gameplay analytics) under its own privacy practices, separate from this policy.",
      "We are not responsible for the privacy practices of third-party game developers or any external sites linked from Mazaa Games. We encourage you to review their policies where available.",
      "We may use third-party analytics and advertising providers who use cookies to help us understand site usage and, where applicable, serve relevant ads.",
    ],
  },
  {
    heading: "4. Data retention & security",
    body: [
      "We retain account data for as long as your account remains active, or as needed to provide the service and comply with legal obligations.",
      "We use reasonable technical and organizational measures to protect your information, but no method of transmission or storage is 100% secure.",
      "You may request deletion of your account and associated data at any time by contacting hello@mazaagames.com.",
    ],
  },
  {
    heading: "5. Children's privacy",
    body: [
      "Mazaa Games is intended for a general audience. We do not knowingly collect personal information from children under 13 without appropriate parental consent. If you believe a child has provided us personal information, contact us and we will remove it.",
    ],
  },
  {
    heading: "6. Your choices & rights",
    body: [
      "You can review and update your account details from your profile page at any time.",
      "You can disable cookies in your browser settings, though some features of Mazaa Games may not function properly as a result.",
      "Depending on your location, you may have additional rights to access, correct, or delete your personal data under applicable law — reach out to hello@mazaagames.com to make a request.",
    ],
  },
  {
    heading: "7. Changes to this policy",
    body: [
      "We may update this Privacy Policy from time to time. Material changes will be reflected by an updated date below, and continued use of Mazaa Games after changes take effect constitutes acceptance of the revised policy.",
    ],
  },
];

export const FAQ: { question: string; answer: string }[] = [
  {
    question: "Are the games free?",
    answer: "Yes. Every game on Mazaa Games is free to play. Some games show ads from the company that provides them.",
  },
  {
    question: "Do I need to download or install anything?",
    answer: "No. The games run in your browser. Open a game's page and press Play Now.",
  },
  {
    question: "Do I need an account?",
    answer: "No, you can play without one. With a free account you can save your favourite games and see the games you played on your other devices.",
  },
  {
    question: "Can I play on my phone or tablet?",
    answer: "Most games work on phones and tablets as well as computers. Each game's page shows which mobile devices it supports.",
  },
  {
    question: "A game doesn't load. What can I do?",
    answer: "Reload the page first. If that doesn't help, update your browser, try another one, or turn off browser extensions that block parts of a page. If it still doesn't work, email hello@mazaagames.com with the name of the game and the device you use.",
  },
  {
    question: "How do I delete my account?",
    answer: "Email hello@mazaagames.com and ask us to delete your account and its data. The Privacy Policy explains what we store.",
  },
  {
    question: "I made a game. Can I publish it here?",
    answer: "Yes. Open For Developers at the bottom of the page to see the requirements and how to send us your game. We review every game before it goes live.",
  },
  {
    question: "A game here uses my work without permission. What should I do?",
    answer: "Email hello@mazaagames.com with a link to the game and tell us what belongs to you. We will look into it.",
  },
];

export const DEV_STEPS = [
  {
    heading: "1. Upload your game",
    body: "Create a free developer account, add your game's details and upload a ZIP with index.html at the root. Automated build checks run instantly.",
  },
  {
    heading: "2. Test it in our QA tool",
    body: "Play your build on desktop, tablet and phone sizes. The tool captures JavaScript errors, failed requests, FPS, memory and Playgama Bridge events.",
  },
  {
    heading: "3. Review & go live",
    body: "Confirm the self-check and submit. A moderator reviews it, replies in the built-in chat, and approved games go live under your studio name.",
  },
];

export const DEV_REQUIREMENTS = [
  "ZIP up to 300 MB with index.html at the root and relative asset paths",
  "All assets bundled in the ZIP: no external servers except a game SDK such as Playgama Bridge",
  "Runs in an iframe in current Chrome, Firefox, Safari and Edge, on desktop and mobile where supported",
  "Pauses and mutes when the tab is hidden; ads only at natural pauses",
  "No third-party ad networks or analytics, no executables, no crypto miners or malicious code",
  "No adult, hateful, gambling or illegal content",
  "You own the rights to the game or have permission to distribute it",
];

export const CONTACT_CARDS = [
  {
    heading: "Need help quick?",
    label: "Check out our FAQ",
    href: "/faq",
  },
  {
    heading: "Get in the game.",
    label: "Explore Mazaa Games for Developers",
    href: "/developers",
  },
  {
    heading: "Level up.",
    label: "Join our team",
    href: "/careers",
  },
  {
    heading: "Spread the word.",
    label: "Reach our press team",
    href: `mailto:${CONTACT_EMAIL}?subject=Press`,
  },
];

/** Fill in `href` to show an icon (footer, contact page and pop-up). */
const ALL_SOCIALS = [
  {
    label: "TikTok",
    href: "",
    path: "M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 00-.79-.05 6.34 6.34 0 00-6.34 6.34 6.34 6.34 0 006.34 6.34 6.34 6.34 0 006.33-6.34V8.5a8.27 8.27 0 004.83 1.56V6.62a4.85 4.85 0 01-1.06.07z",
  },
  {
    label: "Instagram",
    href: "",
    path: "M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z",
  },
  {
    label: "YouTube",
    href: "",
    path: "M23 7s-.3-1.9-1.2-2.7c-1.1-1.2-2.4-1.2-3-1.3C16.4 3 12 3 12 3s-4.4 0-6.8.1c-.6 0-1.9.1-3 1.3C1.3 5.1 1 7 1 7S.7 9.1.7 11.2v2c0 2.1.3 4.2.3 4.2s.3 1.9 1.2 2.7c1.1 1.2 2.6 1.1 3.3 1.2C7.2 21.4 12 21.4 12 21.4s4.4 0 6.8-.2c.6-.1 1.9-.1 3-1.3.9-.8 1.2-2.7 1.2-2.7s.3-2.1.3-4.2v-2C23.3 9.1 23 7 23 7zM9.7 15.5V8.4l6.6 3.6-6.6 3.5z",
  },
];
export const SOCIALS = ALL_SOCIALS.filter((s) => s.href);

export const CAREERS_TEXT =
  "We're a small team building a big library of free games. There are no open positions right now, but we're always happy to hear from people who love games and the web — send us your resume and we'll keep you in mind for future openings.";

export const BLOG_TEXT =
  "We're working on news, updates, and stories from the Mazaa Games team. Want to be notified when it launches?";
