import { useReducedMotion } from "react-native-reanimated";

/** Whether the phone asks for less movement. */
export function useReduceMotion(): boolean {
  return useReducedMotion();
}
