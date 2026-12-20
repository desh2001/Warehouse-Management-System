
import { ErpPallet } from "./erp.types";

export function mapErpPallet(pallet: ErpPallet) {
  return {
    externalRef: pallet.palletNumber,
    erpPalletId: pallet.id,
    erpItemId: pallet.itemId,
    erpOrderRef: pallet.orderRef ?? null,
    customerRef: pallet.customerRef ?? null,
    storageType: "PALLET" as const,
    quantity: pallet.quantity,
    weight: pallet.weight,
    volume: pallet.volume
  };
}
