import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/login", "/messages", "/favorites", "/account", "/register", "/verify-otp",
    "/forgot-password", "/payments", "/ad/create", "/posts/create", "/ownerships/create", "/api/",
    "/sample-ad", "/qeydiyyat-nisani-sinaq", "/mobil-nomre-sinaq", "/*/edit"] }, sitemap: "https://axtar.az/sitemap.xml", host: "https://axtar.az" };
}
