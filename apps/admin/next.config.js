import { config } from 'dotenv';
import { resolve } from 'path';

// Load .env from root directory
config({ path: resolve(__dirname, '../../../.env') });

/** @type {import('next').NextConfig} */
const nextConfig = {
  allowedDevOrigins: [`http://localhost:${process.env.API_PORT || 8080}`],
};

export default nextConfig;
