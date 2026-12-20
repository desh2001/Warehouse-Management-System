export interface CreatePickingInput {
  containerId: string;
}

export interface PickItemInput {
  notes?: string;
}

export interface PickingListResult {
  id: string;
  pickingCode: string;
  containerId: string;
  status: string;
  items: unknown[];
}