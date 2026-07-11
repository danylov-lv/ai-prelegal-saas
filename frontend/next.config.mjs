/** @type {import('next').NextConfig} */
const nextConfig = {
  // Build the frontend as a static export (`out/`) so FastAPI can serve it.
  output: "export",
  // Static hosts serve /login as /login/index.html.
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
