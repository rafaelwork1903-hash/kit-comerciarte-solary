import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { KitPricing, KitPricingConfig } from "./types";

/**
 * Subscribe to the current solar kit pricing configuration (montaje tiers by panel count + kit discount).
 */
export function useKitPricingSetting(): {
  setting: KitPricingConfig | undefined;
  isLoading: boolean;
} {
  const setting = useQuery(api.settings.getKitPricing, {});
  return {
    setting,
    isLoading: setting === undefined,
  };
}

/**
 * Update the solar kit pricing configuration (admin only).
 */
export function useUpdateKitPricingSetting(): (
  input: KitPricing,
) => Promise<unknown> {
  const updateKitPricing = useMutation(api.settings.updateKitPricing);
  return (input) => updateKitPricing(input);
}
