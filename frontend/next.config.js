/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  images: {
    domains: ['localhost'],
  },
  async rewrites() {
    return [
      // Proxy backend-only inventory paths
      { source: '/api/inventory/products/:path*', destination: 'http://localhost:5000/api/inventory/products/:path*' },
      { source: '/api/inventory/stats', destination: 'http://localhost:5000/api/inventory/stats' },
      { source: '/api/inventory/movements/:path*', destination: 'http://localhost:5000/api/inventory/movements/:path*' },
      { source: '/api/inventory/summary', destination: 'http://localhost:5000/api/inventory/summary' },
      { source: '/api/inventory/low-stock', destination: 'http://localhost:5000/api/inventory/low-stock' },
      // Proxy other backend-only API routes (backend handles these paths)
      { source: '/api/auth/:path*', destination: 'http://localhost:5000/api/auth/:path*' },
      { source: '/api/sales/:path*', destination: 'http://localhost:5000/api/sales/:path*' },
      { source: '/api/customers/:path*', destination: 'http://localhost:5000/api/customers/:path*' },
      { source: '/api/products/:path*', destination: 'http://localhost:5000/api/products/:path*' },
      { source: '/api/reports/:path*', destination: 'http://localhost:5000/api/reports/:path*' },
      { source: '/api/manufacturing/:path*', destination: 'http://localhost:5000/api/manufacturing/:path*' },
      { source: '/api/hr/:path*', destination: 'http://localhost:5000/api/hr/:path*' },
      { source: '/api/purchasing/:path*', destination: 'http://localhost:5000/api/purchasing/:path*' },
      { source: '/api/email/:path*', destination: 'http://localhost:5000/api/email/:path*' },
      { source: '/api/print/:path*', destination: 'http://localhost:5000/api/print/:path*' },
    ];
  },
};

module.exports = nextConfig;
