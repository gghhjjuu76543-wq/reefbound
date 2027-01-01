import { Redirect } from "expo-router";

/** There is nowhere else to be: any unknown address is the home screen. */
export default function NotFoundScreen() {
  return <Redirect href="/" />;
}
