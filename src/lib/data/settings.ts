import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { MontajeConfig, MontajeSetting } from "./types";

/**
 * Subscribe to the current montaje pricing configuration.
 */
export function useMontajeSetting(): {
  setting: MontajeConfig | undefined;
  isLoading: boolean;
} {
  const setting = useQuery(api.settings.getMontaje, {});
  return {
    setting,
    isLoading: setting === undefined,
  };
}

/**
 * Update the montaje pricing mode and value (admin only).
 */
export function useUpdateMontajeSetting(): (
  input: MontajeSetting,
) => Promise<{
  _id: string;
  key: string;
  mode: MontajeSetting["mode"];
  value: number;
} | null> {
  const updateMontaje = useMutation(api.settings.updateMontaje);
  return (input) => updateMontaje(input);
}
