import { Manrope } from "next/font/google";
import "./globals.css";
import styles from "./layout.module.css";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${manrope.variable} ${styles.html}`}>
      <body className={styles.body}>{children}</body>
    </html>
  );
}
