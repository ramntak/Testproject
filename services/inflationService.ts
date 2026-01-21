
import { CapitalItem, YearValue } from "../types";

/**
 * Calculates the cumulative inflation factors for a given project horizon.
 * Assumes Year 0 (or Year 1 beginning) is Base Date (Factor 1.0).
 * Rates are applied annually.
 * 
 * @param rates Record<Year, RatePercent>
 * @param horizon Number of years
 * @returns Record<Year, Multiplier>
 */
export const calculateCumulativeFactors = (
    rates: Record<number, number>, 
    horizon: number
): Record<number, number> => {
    const factors: Record<number, number> = {};
    let currentFactor = 1.0;
    
    // Year 1 cash flow is assumed to occur at end of Year 1? 
    // Or does Inflation Year 1 rate apply to Year 1?
    // Standard convention: 
    // Cost in Year 1 = BaseCost * (1 + Rate_1)
    // Cost in Year 2 = Cost Year 1 * (1 + Rate_2)
    
    for (let t = 1; t <= horizon; t++) {
        const rate = rates[t] || 0;
        currentFactor = currentFactor * (1 + rate / 100);
        factors[t] = currentFactor;
    }
    
    return factors;
};

/**
 * Creates a deep copy of items with inflated amount vectors.
 * Preserves the original structure but modifies amount, baseAmount, etc.
 */
export const inflateCapitalItems = (
    items: CapitalItem[],
    inflationSpecs: Record<string, Record<number, number>>,
    horizon: number
): CapitalItem[] => {
    // Safety check for undefined items
    if (!items || !Array.isArray(items)) return [];

    // 1. Pre-calculate factors for all indexes
    const factorsByIndex: Record<string, Record<number, number>> = {};
    
    // Get all unique indexes used or available
    const indexes = Object.keys(inflationSpecs || {});
    indexes.forEach(idx => {
        factorsByIndex[idx] = calculateCumulativeFactors(inflationSpecs[idx], horizon);
    });

    return items.map(item => {
        const indexName = item.inflationIndex || 'General';
        const factors = factorsByIndex[indexName];

        // If no factors found (e.g. index deleted but item still references it), fallback to 1.0 (no inflation)
        if (!factors) return item;

        const inflateVector = (vec: YearValue[]): YearValue[] => {
            return vec.map(v => {
                if (v.year <= 0) return v; // Year 0 is usually Base Date
                const f = factors[v.year] || 1.0;
                
                return {
                    ...v,
                    amount: v.amount * f,
                    baseAmount: v.baseAmount ? v.baseAmount * f : undefined,
                    floatAmount: v.floatAmount ? v.floatAmount * f : undefined,
                    contingencyAmount: v.contingencyAmount ? v.contingencyAmount * f : undefined,
                    taxableAmount: v.taxableAmount ? v.taxableAmount * f : undefined,
                    gstAmount: v.gstAmount ? v.gstAmount * f : undefined,
                };
            });
        };

        const newItem = { ...item };
        if (newItem.amountVector) {
            newItem.amountVector = inflateVector(newItem.amountVector);
        }
        if (newItem.replacementVector) {
            newItem.replacementVector = inflateVector(newItem.replacementVector);
        }

        return newItem;
    });
};
