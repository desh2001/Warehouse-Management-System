
export interface ErpPallet {
  id: string;
  palletNumber: string;
  itemId: string;
  itemCode: string;
  itemName: string;
  orderRef?: string | null;
  customerRef?: string | null;
  quantity: number;
  weight: number;
  volume: number;
}

export interface ErpPalletResponse {
  success: boolean;
  data: ErpPallet[];
}

export interface ErpSinglePalletResponse {
  success: boolean;
  data: ErpPallet;
}
