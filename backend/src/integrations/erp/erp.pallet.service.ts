
import { erpRequest } from "./erp.client";
import {
  ErpPallet,
  ErpPalletResponse,
  ErpSinglePalletResponse
} from "./erp.types";
import { AppError } from "../../shared/errors/app-error";

export const erpPalletService = {
  async findAll(): Promise<ErpPallet[]> {
    const response =
      await erpRequest<ErpPalletResponse>("/api/pallets");

    if (!response || !Array.isArray(response.data)) {
      throw new AppError(502, "Invalid ERP pallet response");
    }

    return response.data;
  },

  async findById(id: string): Promise<ErpPallet> {
    const response =
      await erpRequest<ErpSinglePalletResponse>(
        `/api/pallets/${encodeURIComponent(id)}`
      );

    if (!response?.data) {
      throw new AppError(404, "ERP pallet not found");
    }

    return response.data;
  }
};
