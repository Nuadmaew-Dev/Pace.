import type { Metadata } from "next";
import "@fontsource-variable/manrope";
import "@fontsource-variable/noto-sans-thai";
import "./globals.css";
import { productName } from "@/package.json";

export const metadata: Metadata = {
  title: productName,
  description: "Workout interval timer and stopwatch",
  icons: { icon: "/nuadmaew-pace.png" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
