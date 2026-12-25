const path = require('path');

module.exports = {
  turbopack: {
    root: path.resolve(__dirname),
  },
  async redirects() {
    return [
      {
        source: '/product/:slug*',
        destination: '/:slug*',
        permanent: true,
      },
      {
        source: '/category/:path*',
        destination: '/:path*',
        permanent: true,
      },
    ];
  },
};