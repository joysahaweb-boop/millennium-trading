import './globals.css';
import '../components/common/site-design.css';
import SiteFavicon from '../components/SiteFavicon';

export const metadata = {
  title: 'Millennium Blog - Expert Insights & Articles',
  description: 'Explore expert articles on technology, financial markets, trading, and personal growth.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="antialiased">
        <SiteFavicon />
        {children}
      </body>
    </html>
  );
}
