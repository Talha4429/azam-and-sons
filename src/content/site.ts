export const heroImages = [
    { src: "/images/hero/hero-1.jpg" },
    { src: "/images/hero/hero-2.jpg" },
    { src: "/images/hero/hero-3.jpg" },
    { src: "/images/hero/hero-4.jpg" },
];

export const company = {
    name: "Azam & Sons",
    tagline: "Where Quality Materials Meet Trusted Expertise.",
    intro:
        "Your industrial partner from product selection to project support. We are ready to assist every step of the way.",
    quoteLine:
        "Send us your requirements and we will get back to you with a quotation.",
    founded: 1990,
    about: [
        "Founded in 1990 by Mr. Muhammad Azam (late), Azam & Sons delivers reliable, cost-effective supply solutions backed by dependable customer service. Whether you are a small business, a large corporation or a government organization, we tailor our offering to your needs, on time and within budget.",
        "We are importers, stockists, dealers, retailers and general order suppliers of industrial pipes, pipe fittings, valves, flanges and related industrial items. Our close relationships with local and overseas manufacturers give customers a level of availability and pricing that is rare in this industry.",
        "We keep extensive stock of carbon steel pipe in all wall thicknesses and grades, along with welding fittings, flanges, forged steel fittings, and valves in brass, iron and steel.",
    ],
    standards: ["ANSI", "DIN", "JIS", "BSS"],
};

export const industries = [
    "Textile",
    "Chemical",
    "Fertilizer",
    "Sugar",
    "Pharmaceutical",
    "Dairy and feed mills",
];

export const services = [
    { name: "Fabrication", description: "" },
    { name: "Installation", description: "" },
];

export const contact = {
    phone: "+92 42 3765 5966",
    phoneHref: "tel:+924237655966",
    whatsapp: "+92 300 4209589",
    whatsappHref: "https://wa.me/923004209589",
    email: "info@azamandsons.com.pk",
    address: "Umer Market, 99 Railway Road, Lahore, Pakistan",
    hours: "11:00 AM - 8:00 PM",
};

export const brands = [
    { name: "KITZ", logo: "/images/brands/kitz.png" },
    { name: "TLV", logo: "/images/brands/tlv.png" },
    { name: "Valen", logo: "/images/brands/valen.png" },
    { name: "Spirax", logo: "/images/brands/spirax.png" },
    { name: "MAW", logo: "/images/brands/maw.jpg" },
    { name: "Econosto", logo: "/images/brands/econosto.png" },
    { name: "Toyo", logo: "/images/brands/toyo.png" },
    { name: "Crane", logo: "/images/brands/crane.png" },
];

export type TeamMember = {
    name: string;
    role: string;
    phones: string[];
    email: string;
};

export const teamIntro =
    "We have professional staff with prompt action and decision-making skills. Please don't hesitate to contact us for any professional inquiry.";

export const team: TeamMember[] = [
    { name: "Irfan Azam", role: "Administrative Matters", phones: ["+92 300 4209589", "+92 323 4209589"], email: "email@example.com" },
    { name: "Hafiz Muhammad Gulsher", role: "Sales Staff", phones: ["+92 319 6027700"], email: "email@example.com" },
    { name: "Umar Rehman", role: "Sales Staff", phones: ["+92 326 5209043"], email: "email@example.com" },
    { name: "Mahnoor Naveed", role: "Sales Staff", phones: ["+92 326 8406750"], email: "email@example.com" },
    { name: "Fatima Rafique Butt", role: "Sales Staff", phones: ["+92 326 8406751"], email: "email@example.com" },
    { name: "Imran Azam", role: "Technical Expert", phones: ["+92 323 4241940"], email: "email@example.com" },
];

export const imageNote =
    "Images are for illustration only. Please contact us for exact specifications and availability.";