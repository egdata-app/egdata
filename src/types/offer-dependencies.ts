export interface OfferDependencyItemRef {
  id: string;
  namespace: string;
  unsearchable?: boolean;
}

export interface OfferDependencyKeyImage {
  type: string;
  url: string;
  md5?: string;
}

export interface OfferDependencySummary {
  id: string;
  namespace: string | null;
  title: string | null;
  offerType: string | null;
  urlSlug: string | null;
  keyImages: OfferDependencyKeyImage[];
}

export interface OfferDependencies {
  offerId: string;
  namespace: string;
  partialItemPrerequisiteCheck: boolean;
  allowPurchaseForPartialOwned: boolean;
  upgradeMode: string | null;
  prerequisiteItems: OfferDependencyItemRef[];
  dependsOnDlcItems: OfferDependencyItemRef[];
  supersededByItems: OfferDependencyItemRef[];
  prerequisites: OfferDependencySummary[];
  dependsOnDlcs: OfferDependencySummary[];
  supersededBy: OfferDependencySummary[];
  dependents: OfferDependencySummary[];
  supersedes: OfferDependencySummary[];
  updatedAt: string | null;
}
