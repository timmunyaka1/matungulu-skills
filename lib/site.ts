// Site-wide settings. Change the name and admin contact here.
export const site = {
  name: "Matungulu Skills",
  // Public address of the site, used for the sitemap and link previews.
  url: (process.env.NEXT_PUBLIC_SITE_URL || "https://matungulu-skills.vercel.app").replace(/\/$/, ""),
  tagline: "Find trusted fundis and skilled people in Matungulu Sub-County",
  // WhatsApp number of the admin team, shown on the About page for removals and questions.
  // Format: 2547XXXXXXXX (no +). Leave empty to hide.
  adminWhatsapp: "",
  // Link to the source code once it is on GitHub.
  repoUrl: "https://github.com/timmunyaka1/matungulu-skills",
};
