import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Mail libraries that only run on the server and should not be bundled.
  serverExternalPackages: ["imapflow", "mailparser", "nodemailer"],
};

export default nextConfig;
