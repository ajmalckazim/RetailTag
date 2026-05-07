export type LabelSize = {
  id: string;
  name: string;
  width: number; // mm
  height: number; // mm
};

export const LABEL_PRESETS: LabelSize[] = [
  { id: 'small', name: '2" x 1" (50x25mm)', width: 50, height: 25 },
  { id: 'standard', name: '3" x 2" (76x50mm)', width: 76, height: 50 },
  { id: 'large', name: '4" x 3" (100x76mm)', width: 100, height: 76 },
];

export const WEIGHT_UNITS = [
  { label: 'Kilogram (kg)', value: 'kg' },
  { label: 'Gram (g)', value: 'g' },
  { label: 'Packet (pkt)', value: 'pkt' },
  { label: 'Box (box)', value: 'box' },
] as const;

export interface LabelData {
  storeName: string;
  logoUrl?: string;
  productNameEn: string;
  productNameAr: string;
  productNameFontSize: number;
  weight: number;
  weightUnit: string;
  packedOn: string;
  expiry: string;
  rate: number;
  amount: number;
  size: LabelSize;
}

export interface Product {
  id: string;
  nameEn: string;
  nameAr: string;
  rate: number;
  category?: string;
  storeId: string;
  storeMembers: Record<string, string>;
}

export interface LabelInstance extends LabelData {
  id: string;
  storeId: string;
  createdAt: number;
  storeMembers: Record<string, string>;
}
