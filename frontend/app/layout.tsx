import type { Metadata } from "next";
import type { ReactNode } from "react";
import {
  Bebas_Neue,
  Cormorant_Garamond,
  DM_Sans,
  Fraunces,
  Great_Vibes,
  Josefin_Sans,
  Libre_Baskerville,
  Lora,
  Merriweather,
  Montserrat,
  Outfit,
  Playfair_Display,
  Roboto_Slab,
  Source_Sans_3,
  Space_Grotesk,
} from "next/font/google";
import "./globals.css";

const bodySans = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-body",
});

const displaySerif = Fraunces({
  subsets: ["latin"],
  variable: "--font-display",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
});

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
});

const montserrat = Montserrat({
  subsets: ["latin"],
  variable: "--font-montserrat",
});

const josefin = Josefin_Sans({
  subsets: ["latin"],
  variable: "--font-josefin",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
});

const lora = Lora({
  subsets: ["latin"],
  variable: "--font-lora",
});

const merriweather = Merriweather({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-merriweather",
});

const libre = Libre_Baskerville({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-libre",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-cormorant",
});

const robotoSlab = Roboto_Slab({
  subsets: ["latin"],
  variable: "--font-roboto-slab",
});

const bebas = Bebas_Neue({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-bebas",
});

const greatVibes = Great_Vibes({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-great-vibes",
});

export const metadata: Metadata = {
  title: "SiteCraft",
  description: "Describe your business and generate a one-page website.",
};

const fontVariables = [
  bodySans.variable,
  displaySerif.variable,
  dmSans.variable,
  outfit.variable,
  montserrat.variable,
  josefin.variable,
  spaceGrotesk.variable,
  playfair.variable,
  lora.variable,
  merriweather.variable,
  libre.variable,
  cormorant.variable,
  robotoSlab.variable,
  bebas.variable,
  greatVibes.variable,
].join(" ");

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className={`${fontVariables} antialiased`}>{children}</body>
    </html>
  );
}
