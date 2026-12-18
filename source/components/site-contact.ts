// Use the same support details wherever visitors can reach Axtar.az.
const phone = "+994 50 000 00 00";
const digits = phone.replace(/\D/g, "");

export const siteContact = {
  phone,
  telephone: `tel:+${digits}`,
  email: "support@axtar.az",
  address: "Bəşir Abbasquluzadə 46/2",
};

export const socialLinks = [
  { name: "Facebook", href: "https://www.facebook.com/axtar.az/" },
  { name: "Instagram", href: "https://www.instagram.com/axtar.az/" },
  { name: "LinkedIn", href: "https://www.linkedin.com/company/axtar-az/", image: "Linkedin" },
  { name: "WhatsApp", href: `https://wa.me/${digits}` },
];
