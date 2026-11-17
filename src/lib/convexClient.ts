import { ConvexReactClient } from "convex/react";

const convexUrl =
  import.meta.env.VITE_CONVEX_URL?.trim() || "https://placeholder.invalid";

export const hasConfiguredConvexUrl = Boolean(
  import.meta.env.VITE_CONVEX_URL?.trim(),
);

export const convexClient = new ConvexReactClient(convexUrl);
