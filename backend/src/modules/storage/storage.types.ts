
export interface StorageLocation {
  warehouse: {
    id: string;
    code: string;
    name: string;
  };
  zone: {
    id: string;
    code: string;
    name: string;
  };
  slot: {
    id: string;
    code: string;
    name: string;
  };
}

export interface StorageListQuery {
  page: number;
  limit: number;
  search?: string;
  storageType?: "PALLET" | "BOX" | "GENERAL" | "MIXED" | "CUSTOM";
  status?: string;
}
