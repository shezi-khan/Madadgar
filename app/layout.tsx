import type { Metadata } from 'next';
import './globals.css';
import { Header } from '@/components/layout/header';
import { Footer } from '@/components/layout/footer';
import { MadadgarAssistant } from '@/components/ai-assistant/madadgar-assistant';

export const metadata: Metadata = {
  title: {
    default: 'Madadgar — Trusted Local Technical & Home Services',
    template: '%s | Madadgar',
  },
  description:
    'Discover verified local electricians, plumbers, AC mechanics, solar technicians, and handymen serving your locality with completed-job evidence and customer reviews.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
        <MadadgarAssistant />
      </body>
    </html>
  );
}
