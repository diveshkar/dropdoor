import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import "./globals.css";

// Headline and buttons: Bricolage Grotesque has slightly quirky, ink-trapped letterforms that read as drawn by a person.
const display = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
  axes: ["opsz"],
});

// Everything people read or type: Figtree is friendly, open and very legible at 15-17px.
const body = Figtree({
  subsets: ["latin"],
  variable: "--font-figtree",
});

export const metadata: Metadata = {
  title: "Trincomalee Blood Donors",
  description: "Register as a blood donor in Trincomalee. Coordinators message you only when your blood group is needed.",
};

export const viewport: Viewport = {
  themeColor: "#0b2d33",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} h-full`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
