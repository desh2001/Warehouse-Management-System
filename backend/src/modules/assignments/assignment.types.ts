
export interface SlotRecommendation {
  slotId: string;
  slotCode: string;
  slotName: string;
  warehouseName: string;
  zoneName: string;
  score: number;
  availableCapacity: {
    count?: number;
    weight?: number;
    volume?: number;
  };
  reason: string[];
}

export interface IncomingStorage {
  storageUnitId: string;
  storageType: string;
  quantity: number;
  weight: number;
  volume: number;
}
