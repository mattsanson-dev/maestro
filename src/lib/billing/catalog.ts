export const BASE_STUDENT_CAPACITY = 50;
export const BASE_MONTHLY_PRICE_PHP = 299;
export const TRIAL_DAYS = 14;

export const CAPACITY_PACKAGES = {
  plus25: {
    id: "plus25",
    name: "+25 students",
    slots: 25,
    pricePhp: 99,
  },
  plus50: {
    id: "plus50",
    name: "+50 students",
    slots: 50,
    pricePhp: 179,
  },
  plus100: {
    id: "plus100",
    name: "+100 students",
    slots: 100,
    pricePhp: 299,
  },
} as const;

export type CapacityPackageId = keyof typeof CAPACITY_PACKAGES;

export const CAPACITY_PACKAGE_LIST = [
  CAPACITY_PACKAGES.plus25,
  CAPACITY_PACKAGES.plus50,
  CAPACITY_PACKAGES.plus100,
] as const;

export function isCapacityPackageId(value: string): value is CapacityPackageId {
  return value in CAPACITY_PACKAGES;
}

export function formatPhp(amount: number) {
  return `PHP ${amount}`;
}

export const CAPACITY_FULL_MESSAGE =
  "You have reached your current student enrollment limit. Upgrade your capacity to enroll more students.";
