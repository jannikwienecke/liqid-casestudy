export interface DataxProductRaw {
  id: string;
  profit: number;
  currentAmount: number;
  investedAmount: number;
  productType?: string;
}

export interface DataxAllocationSecurityRaw {
  isin: string;
  count: number;
}

export interface DataxAllocationRegionRaw {
  name: string;
  security: DataxAllocationSecurityRaw;
}

export interface DataxAllocationAssetClassRaw {
  name: string;
  region: DataxAllocationRegionRaw[];
}

export interface DataxAllocationRaw {
  id: string;
  allocation: {
    name: string;
    assetClass: DataxAllocationAssetClassRaw[];
  };
}

export type SyncResultStats = {
  processed: number;
  stored: number;
  skipped: number;
  errors: Array<{ id?: string; reason: string }>;
};

export type NormalizedAllocationItem = {
  assetClass: string;
  region: string;
  securityIsin: string;
  securityCount: number;
};

export type ProductData = {
  id: string;
  profit: number;
  currentAmount: number;
  investedAmount: number;
  productType: string;
  allocations: NormalizedAllocationItem[];
};
