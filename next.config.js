/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    domains: ['firebasestorage.googleapis.com'],
  },
  // Enable standalone output for production
  output: 'standalone',
}

module.exports = nextConfig

