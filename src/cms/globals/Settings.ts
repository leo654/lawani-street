import type { GlobalConfig } from "payload";
import { seoGroup } from "../fields/seo";

/** Site-wide words and links: header notes, contact details and every page's search and sharing details. */
export const Settings: GlobalConfig = {
  slug: "settings",
  admin: { group: "Settings" },
  access: { read: () => true },
  fields: [
    {
      type: "tabs",
      tabs: [
        {
          label: "Header & links",
          fields: [
            {
              name: "headerNotes",
              type: "group",
              admin: { description: "The short line beside the logo on each page." },
              fields: [
                { type: "row", fields: [{ name: "home", type: "text", required: true }, { name: "work", type: "text", required: true }, { name: "caseStudies", type: "text", required: true }] },
                { type: "row", fields: [{ name: "contact", type: "text", required: true }, { name: "privacy", type: "text", required: true }, { name: "notFound", type: "text", required: true }] },
              ],
            },
            { name: "bookingUrl", type: "text", required: true, admin: { description: "“Schedule call” and “Get in touch” booking link." } },
            { name: "email", type: "email", required: true, admin: { description: "Where “Send direct mail”, the contact form and email links go." } },
            {
              type: "row",
              fields: [
                { name: "instagramUrl", type: "text", required: true },
                { name: "linkedinUrl", type: "text", required: true },
              ],
            },
          ],
        },
        {
          label: "Typography",
          fields: [
            {
              name: "globalTextSizeAdjustment",
              type: "select",
              defaultValue: "0",
              options: [
                { label: "−10 px", value: "-10" },
                { label: "−8 px", value: "-8" },
                { label: "−6 px", value: "-6" },
                { label: "−4 px", value: "-4" },
                { label: "−2 px", value: "-2" },
                { label: "0 px", value: "0" },
                { label: "+2 px", value: "2" },
                { label: "+4 px", value: "4" },
                { label: "+6 px", value: "6" },
                { label: "+8 px", value: "8" },
                { label: "+10 px", value: "10" },
              ],
              admin: { description: "Shift every text size across the public site by 2 px steps." },
            },
          ],
        },
        {
          label: "Footer",
          name: "footer",
          fields: [
            { name: "tagline", type: "text", required: true },
            { name: "heading", type: "text", required: true, admin: { description: "Big line on case study and work page footers." } },
            { name: "label", type: "text", required: true },
            { name: "copy", type: "textarea", required: true },
          ],
        },
        {
          label: "Page not found",
          name: "notFound",
          fields: [
            {
              type: "row",
              fields: [
                { name: "tickerA", type: "text", required: true, admin: { description: "First scrolling phrase, e.g. 404 / PAGE NOT FOUND /" } },
                { name: "tickerB", type: "text", required: true },
              ],
            },
            { name: "message", type: "text", required: true },
            { name: "buttonLabel", type: "text", required: true },
          ],
        },
        {
          label: "Search & sharing",
          name: "seo",
          fields: [
            seoGroup("home", "Home"),
            seoGroup("work", "Work"),
            seoGroup("contact", "Contact"),
            seoGroup("privacy", "Privacy"),
            seoGroup("notFound", "Page not found"),
            seoGroup("resume", "Résumé deck"),
          ],
        },
      ],
    },
  ],
};
