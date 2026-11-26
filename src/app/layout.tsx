import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'CacheMoney Mobile API',
  description: 'REST API gateway for CacheMoney Flutter mobile app',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          background: 'radial-gradient(circle at top, #182636 0%, #0c131d 45%, #070b12 100%)',
          color: '#f8fafc',
          fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif',
        }}
      >
        {children}
      </body>
    </html>
  );
}
