import type { Metadata, Viewport } from 'next';
import { Noto_Sans_Ethiopic, Noto_Serif_Ethiopic } from 'next/font/google';
import './globals.css';

const notoSansEthiopic = Noto_Sans_Ethiopic({
  subsets: ['ethiopic', 'latin'],
  weight: ['400', '500', '700', '900'],
  variable: '--font-noto-sans-ethiopic',
  display: 'swap',
});

const notoSerifEthiopic = Noto_Serif_Ethiopic({
  subsets: ['ethiopic', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-noto-serif-ethiopic',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'ሸማ ባርበር',
  description:
    'ሸማ ባርበር — ዘመናዊ የኢትዮጵያ ፀጉር ማስተካከያ ቤት። የስታይል ምርጫዎች፣ ቀጠሮ እና የመሸብለል ትዕይንት።',
  openGraph: {
    title: 'ሸማ ባርበር',
    description:
      'ሸማ ባርበር — ዘመናዊ የኢትዮጵያ ፀጉር ማስተካከያ ቤት። የስታይል ምርጫዎች፣ ቀጠሮ እና የመሸብለል ትዕይንት።',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ሸማ ባርበር',
    description:
      'ሸማ ባርበር — ዘመናዊ የኢትዮጵያ ፀጉር ማስተካከያ ቤት። የስታይል ምርጫዎች፣ ቀጠሮ እና የመሸብለል ትዕይንት።',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#ffffff',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="am"
      className={`${notoSansEthiopic.variable} ${notoSerifEthiopic.variable}`}
    >
      <body className="font-sans antialiased" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
