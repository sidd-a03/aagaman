import { toast as sonner } from "sonner-native";

export const toast = Object.assign((message: string) => sonner(message), {
  success: (message: string) => sonner.success(message),
  error: (message: string) => sonner.error(message),
});
