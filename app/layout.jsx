import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import ClientSessionProvider from '@/components/SessionProvider'
import { UserDataProvider } from '@/lib/context/UserDataContext'

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "Learning Portal",
  description: "Learning Portal",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <ClientSessionProvider>
          <UserDataProvider>
            {children}
          </UserDataProvider>
        </ClientSessionProvider>
      </body>
    </html>
  );
}
