
import { KnownCapitalSubNature, CapitalItem, KnownCapitalNature, CapitalPurpose } from "../types";

export const validateRegistryCombination = (item: Partial<CapitalItem>): boolean => {
  if (!item.registrySelectable) return true; // If not selectable, no registry restriction logic applies here

  // Plant & Machinery -> HEMM
  if (item.capitalNature === KnownCapitalNature.PlantMachinery && item.capitalSubNature === KnownCapitalSubNature.HEMM) {
    return true;
  }
  
  // Vehicle -> LMV or HMV or generic Vehicle
  if (item.capitalNature === KnownCapitalNature.Vehicle) {
      const sub = item.capitalSubNature;
      if (sub === KnownCapitalSubNature.Vehicle || sub === 'LMV' || sub === 'HMV') {
          return true;
      }
  }
  
  // Hard Fail
  return false;
};

export const validateReplacement = (parent: CapitalItem, replacement: Partial<CapitalItem>): string | null => {
  if (!parent.replacementAllowed) return "Parent does not allow replacement.";
  if (!parent.depreciable) return "Parent is not depreciable.";
  if (parent.capitalPurpose !== CapitalPurpose.Initial) return "Only Initial capital can be replaced.";
  
  // Check inheritance
  if (replacement.capitalNature !== parent.capitalNature) return "Nature mismatch (Must inherit).";
  if (replacement.costCentreId !== parent.costCentreId) return "Cost Centre mismatch (Must inherit).";

  return null;
};

export const validateREC = (item: CapitalItem): string | null => {
  if (item.capitalPurpose === CapitalPurpose.REC) {
     // Logic check: Ideally amountVector should not imply cash outflow, handled in engine.
     // Here we check static props
     if (item.replacementAllowed) return "REC Capital cannot allow replacement.";
     if (item.registrySelectable) return "REC Capital cannot use Registry.";
  }
  return null;
};
