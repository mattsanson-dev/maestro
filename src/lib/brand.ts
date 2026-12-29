export const BRAND = {
  name: "MAESTRO.ONLINE",
  shortName: "Maestro",
  tagline: "Teach Smarter. Achieve More.",
  description:
    "Maestro.Online is an all-in-one personal digital workspace designed for individual teachers.",
  philosophy: "SIMPLE BY DESIGN.",
} as const;

export const BRAND_COLORS = {
  navy: "#101C32",
  mint: "#56D6C2",
  background: "#F3F6FA",
  white: "#FFFFFF",
  text: "#26364D",
  secondaryText: "#778397",
} as const;

export const SUBSCRIPTION_PLANS = {
  trial: {
    id: "trial",
    name: "14-Day Free Trial",
    pricePhp: 0,
    period: "14 days",
  },
  basic: {
    id: "basic",
    name: "Basic",
    pricePhp: 199,
    period: "month",
  },
  plus: {
    id: "plus",
    name: "Plus",
    pricePhp: 299,
    period: "month",
  },
} as const;
