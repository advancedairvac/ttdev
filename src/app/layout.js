
import { Montserrat } from "next/font/google";
import "./globals.css";

const montserrat = Montserrat({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-montserrat",
});

export const metadata = {
  title: {
    default: "Tech Tracker | Advanced Air & Vacuum",
    template: "%s | Tech Tracker | Advanced Air & Vacuum",
  },
  description: "Tech Tracker | Advanced Air & Vacuum",
  icons: {
    icon: "/favicon.ico?v=20261203",
    shortcut: "/favicon.ico?v=20261203",
    apple: "/favicon.ico?v=20261203",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body
        className={`${montserrat.variable} antialiased min-h-screen`}
      >

        {children}
      </body>
    </html>
  );
}
