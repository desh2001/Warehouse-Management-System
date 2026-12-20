export interface PalletSearchResult {
  id: string;
  palletCode: string;
  erpPalletId: string | null;
  customerRef: string | null;
  orderRef: string | null;
  storageType: string;
  quantity: number;
  weight: number | null;
  volume: number | null;
  status: string;
  containerId: string | null;
  currentLocation: {
    warehouse: string;
    zone: string;
    slot: string;
  } | null;
}