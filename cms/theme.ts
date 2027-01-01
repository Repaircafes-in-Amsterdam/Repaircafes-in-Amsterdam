import type { Plugin } from "payload";
import { payloadTheme } from "payload-theme";
import { colors } from "../colors.mjs";

/** Gives the admin the look of the website. */
export const theme = payloadTheme({
  accent: colors.blue.DEFAULT,
  // Square, like everything on the website
  radius: "none",
  // Loaded in app/(payload)/layout.tsx. The theme's own "inter" option gets it from Google Fonts,
  // which would share the IP address of everyone who uses the admin.
  font: "var(--font-inter), ui-sans-serif, system-ui, sans-serif",
  // The website's logo (app/Logo.svg), with blue instead of white letters in light mode
  logo: { light: "/admin/logo-light.svg", dark: "/admin/logo-dark.svg" },
  logoHeight: 40,
  // Everyone sees the look configured here
  customizer: false,
  // By collection slug, from lucide.dev. Add one when adding a collection.
  nav: {
    icons: {
      cafes: "wrench",
      donations: "hand-coins",
      festivals: "calendar-days",
      pages: "file-text",
      redirects: "signpost",
      users: "users",
    },
  },
  // The parts of a page, see cms/blocks
  blocks: {
    icons: {
      text: "text",
      video: "square-play",
      faq: "circle-question-mark",
      contact: "mail",
    },
  },
});

/** Goes after the theme, which always sets its own start page. */
export const startPage: Plugin = (config) => ({
  ...config,
  admin: {
    ...config.admin,
    components: {
      ...config.admin?.components,
      views: {
        ...config.admin?.components?.views,
        dashboard: { Component: "/cms/components/StartPage" },
      },
    },
  },
});
