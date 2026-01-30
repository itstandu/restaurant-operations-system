import { config } from 'dotenv';
import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, '../../../.env') });

/** @type {import('next').NextConfig} */
const nextConfig = {
  allowedDevOrigins: [`http://localhost:${process.env.API_PORT || 8080}`],
};

export default nextConfig;
