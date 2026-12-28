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

const SITE_TITLE = 'ሸማ ባርበር — ዘመናዊ የኢትዮጵያ ፀጉር ማስተካከያ ቤት';
const SITE_DESCRIPTION =
  'በሸማ ባርበር ስታይልዎን ይምረጡ እና ቀጠሮዎን በቀላሉ ይያዙ። ሎው ፌድ፣ ሚድ ፌድ፣ ስኪን ፌድ፣ አፍሮ፣ ዌቭስ እና ጢም ማስተካከል በአዲስ አበባ።';
const SITE_URL =
  process.env.APP_URL?.replace(/\/+$/, '') ||
  'https://ais-pre-xniulfmuvohs452jypeesm-1031207806566.europe-west2.run.app';
const OG_IMAGE_URL =
  'https://res.cloudinary.com/bfeayeay/video/upload/so_10.00,c_fill,w_1200,h_630,g_north,f_jpg,q_auto/v1798194335/barbershop_final.jpg';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  alternates: {
    canonical: SITE_URL,
  },
  openGraph: {
    type: 'website',
    url: SITE_URL,
    siteName: 'ሸማ ባርበር',
    locale: 'am_ET',
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [
      {
        url: OG_IMAGE_URL,
        width: 1200,
        height: 630,
        alt: SITE_TITLE,
        type: 'image/jpeg',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [OG_IMAGE_URL],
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
