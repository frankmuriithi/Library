import { createFileRoute } from "@tanstack/react-router";
import { EntranceDoor } from "@/components/EntranceDoor";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "The Library of Thoughts — Enter the Ancient Archive" },
      {
        name: "description",
        content:
          "Open the ancient doors and step into a personal digital library of scrolls — thoughts, philosophy, reflections and stories, preserved in candlelight.",
      },
      { property: "og:title", content: "The Library of Thoughts — Enter the Ancient Archive" },
      {
        property: "og:description",
        content:
          "Open the ancient doors and step into a personal digital library of scrolls, preserved in candlelight.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: EntranceDoor,
});
