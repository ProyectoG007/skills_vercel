/** @type {import('next').NextConfig} */
const nextConfig = {
  // Las imágenes de la cámara se procesan en memoria, no se optimizan estáticamente
  images: { unoptimized: true },
};

export default nextConfig;
