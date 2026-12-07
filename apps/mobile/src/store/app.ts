import { create } from "zustand";
import type { ThemePreference } from "@/theme";

type State = {
  themePreference: ThemePreference;
  permissionsDone: boolean;
  activeArrivalId: string | null;
};

type Actions = {
  setThemePreference: (pref: ThemePreference) => void;
  finishPermissions: () => void;
  showArrival: (arrivalId: string) => void;
  dismissArrival: () => void;
  resetLocal: () => void;
};

export const useApp = create<State & Actions>()((set) => ({
  themePreference: "system",
  permissionsDone: false,
  activeArrivalId: null,

  setThemePreference: (themePreference) => set({ themePreference }),
  finishPermissions: () => set({ permissionsDone: true }),
  showArrival: (activeArrivalId) => set({ activeArrivalId }),
  dismissArrival: () => set({ activeArrivalId: null }),
  resetLocal: () => set({ permissionsDone: false, activeArrivalId: null }),
}));
