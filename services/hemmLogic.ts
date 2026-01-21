
import { HemmPlanningData, HEMMRegistryItem, HemmResults } from "../types";
import { PROJECT_END_YEAR } from "../constants";

// --- Resolution Helpers ---
const getValue = (record: Record<number, number>, year: number) => record[year] || 0;

export const calculateHemmDynamics = (
    planning: HemmPlanningData,
    registryItem: HEMMRegistryItem,
    modelLife: number = PROJECT_END_YEAR
): HemmResults => {
    const life = registryItem.life;
    const initial = planning.initialQuantities || {};
    
    // Result Vectors
    const initialAdditions: Record<number, number> = {};
    const replacements: Record<number, number> = {};
    const totalAdditions: Record<number, number> = {};
    const population: Record<number, number> = {};
    const initialOutflow: Record<number, number> = {}; 
    const replacementOutflow: Record<number, number> = {};
    const totalOutflow: Record<number, number> = {};
    
    // Tracks when specific cohorts (batches of machines) expire
    // Key: Year of Expiry, Value: Quantity Expiring
    const expiryLedger: Record<number, number> = {};

    // Tracks active fleet count (Derived)
    let currentActivePopulation = 0;

    // Use dynamic modelLife for the calculation loop
    for (let t = 1; t <= modelLife; t++) {
        // 1. New Initial Induction (User Input)
        const initQty = getValue(initial, t);
        initialAdditions[t] = initQty;

        // Schedule retirement for this initial batch
        if (initQty > 0) {
            const retireYear = t + life;
            expiryLedger[retireYear] = (expiryLedger[retireYear] || 0) + initQty;
        }

        // 2. Calculate Retirements occurring THIS year
        // (Machines bought 'life' years ago, or replacements bought 'life' years ago)
        const retiringQty = expiryLedger[t] || 0;

        // 3. Determine Replacement
        let repQty = 0;
        
        if (planning.replacementMode === 'MANUAL') {
            // User override
            repQty = getValue(planning.manualReplacements, t);
        } else {
            // Auto: Replace exactly what retired
            repQty = retiringQty;
        }

        // Schedule retirement for this REPLACEMENT batch
        // (Infinite replacement cycle)
        if (repQty > 0) {
            const nextRetireYear = t + life;
            expiryLedger[nextRetireYear] = (expiryLedger[nextRetireYear] || 0) + repQty;
        }
        
        replacements[t] = repQty;

        // 4. Total Additions (Physical)
        const totAdd = initQty + repQty;
        totalAdditions[t] = totAdd;

        // 5. Update Population Logic
        currentActivePopulation = currentActivePopulation + totAdd - retiringQty;

        // 6. Population Override
        if (planning.populationMode === 'MANUAL') {
            const manualPop = planning.manualPopulation[t];
            if (manualPop !== undefined && manualPop !== null) {
                population[t] = manualPop;
            } else {
                population[t] = Math.max(0, currentActivePopulation);
            }
        } else {
            population[t] = Math.max(0, currentActivePopulation);
        }

        // 7. Costs
        // Cost = Quantity * UnitPrice
        initialOutflow[t] = initQty * registryItem.totalUnitPrice;
        replacementOutflow[t] = repQty * registryItem.totalUnitPrice;
        totalOutflow[t] = totAdd * registryItem.totalUnitPrice;
    }

    return {
        population,
        initialAdditions,
        replacements,
        totalAdditions,
        initialOutflow,
        replacementOutflow,
        totalOutflow
    };
};
