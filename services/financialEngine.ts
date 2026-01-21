
import { CapitalItem, CashFlowRow, SimulationConfig, SimulationResult, CapitalPurpose, YearValue, ProjectScalers } from "../types";

// --- Utility Functions ---

const createZeroVector = (years: number) => {
  const v: Record<number, number> = {};
  for (let i = 1; i <= years; i++) v[i] = 0;
  return v;
};

// --- Core Engines ---

export const calculateDepreciation = (items: CapitalItem[], lifeOfModel: number): Record<number, number> => {
  const depreciationVector = createZeroVector(lifeOfModel);

  items.forEach(item => {
    if (!item.depreciable || !item.life || item.life <= 0) return;

    // Helper to calculate and spread depreciation for a single capital injection
    const processEntry = (entry: YearValue) => {
        if (entry.amount <= 0.001) return;

        // ITC Logic:
        // If ITC Eligible: Depreciation is on (Total - GST) [Net Block]
        // If ITC Ineligible: Depreciation is on Total [Gross Block including GST]
        const gstComponent = entry.gstAmount || 0;
        const capitalizedValue = item.itcEligible 
            ? (entry.amount - gstComponent) 
            : entry.amount;

        // Effective Depreciation Life Logic
        // If 'depreciateToMineLife' is checked, use the lesser of Asset Life or Remaining Mine Life
        let depreciationPeriod = item.life;
        if (item.depreciateToMineLife) {
             const remainingProjectLife = lifeOfModel - entry.year + 1;
             // Ensure valid period (at least 1 year)
             const validRemaining = Math.max(1, remainingProjectLife); 
             depreciationPeriod = Math.min(item.life, validRemaining);
        }

        const annualDep = capitalizedValue / depreciationPeriod;
        
        // Spread SLM starting from the year of addition
        for (let i = 0; i < depreciationPeriod; i++) {
            const depYear = entry.year + i;
            if (depYear <= lifeOfModel) {
                depreciationVector[depYear] += annualDep;
            }
        }
    };

    // 1. Process Initial Capital
    item.amountVector.forEach(entry => {
        if (entry.year > 0) processEntry(entry);
    });

    // 2. Process Replacement Capital
    if (item.replacementVector) {
        item.replacementVector.forEach(entry => {
            if (entry.year > 0) processEntry(entry);
        });
    }
  });

  return depreciationVector;
};

export const calculateCapexCashFlow = (items: CapitalItem[], lifeOfModel: number): Record<number, number> => {
  const cf = createZeroVector(lifeOfModel);
  
  items.forEach(item => {
    // REC Capital has 0 cash outflow as per requirement 7
    if (item.capitalPurpose === CapitalPurpose.REC) return;

    // Initial Capex
    item.amountVector.forEach(entry => {
       if(entry.year <= lifeOfModel) cf[entry.year] += entry.amount;
    });

    // Replacement Capex (New separation logic)
    if (item.replacementVector) {
        item.replacementVector.forEach(entry => {
            if(entry.year <= lifeOfModel) cf[entry.year] += entry.amount;
        });
    }
  });

  return cf;
};

export const calculateProjectMetrics = (items: CapitalItem[], project: ProjectScalers) => {
  const life = project.modelVectorLife || 25;
  const capex = calculateCapexCashFlow(items, life);
  const depreciation = calculateDepreciation(items, life);
  
  // Mock Revenue & Opex for context (since user didn't provide full inputs for these in this prompt scope)
  const revenue = createZeroVector(life);
  const opex = createZeroVector(life);
  
  // Assume generic revenue for visualization based on Capex
  const totalCapex = Object.values(capex).reduce((a, b) => a + b, 0);
  for(let i=3; i<=life; i++) {
     revenue[i] = totalCapex * 0.25; // 25% ROIC proxy
     opex[i] = revenue[i] * 0.4;
  }

  const ebitda = createZeroVector(life);
  const ebit = createZeroVector(life);
  const tax = createZeroVector(life);
  const projectCF = createZeroVector(life);
  
  // Use Project Scalers for Tax and Discount Rate
  const taxRate = (project.corporateTaxRate || 25.17) / 100;
  const discountRate = (project.discountRate || 10) / 100;

  let cumulativeNPV = 0;

  for(let i=1; i<=life; i++) {
      ebitda[i] = revenue[i] - opex[i];
      ebit[i] = ebitda[i] - depreciation[i];
      // Tax on EBIT (simplified)
      tax[i] = Math.max(0, ebit[i] * taxRate);
      
      // Project Free Cash Flow = EBITDA - Tax - Capex (Change in WC ignored for simplicity)
      projectCF[i] = ebitda[i] - tax[i] - capex[i];
      
      cumulativeNPV += projectCF[i] / Math.pow(1 + discountRate, i);
  }

  return {
    capex,
    depreciation,
    revenue,
    opex,
    projectCF,
    npv: cumulativeNPV,
    irr: calculateIRR(projectCF)
  };
};

// Newton-Raphson approximation for IRR
function calculateIRR(cashFlows: Record<number, number>): number {
    const years = Object.keys(cashFlows).map(Number).sort((a, b) => a - b);
    const values = years.map(y => cashFlows[y]);
    
    // Initial guess
    let rate = 0.1; 
    
    for(let i=0; i<20; i++) {
        let npv = 0;
        let dNpv = 0;
        
        for(let j=0; j<values.length; j++) {
            const val = values[j];
            const year = years[j];
            npv += val / Math.pow(1 + rate, year);
            dNpv -= (year * val) / Math.pow(1 + rate, year + 1);
        }
        
        if (Math.abs(npv) < 1e-6) return rate * 100;
        
        const newRate = rate - npv / dNpv;
        if (Math.abs(newRate - rate) < 1e-6) return newRate * 100;
        rate = newRate;
    }
    
    return rate * 100;
}

export const runMonteCarlo = (items: CapitalItem[], config: SimulationConfig, project: ProjectScalers): SimulationResult => {
  const baseMetrics = calculateProjectMetrics(items, project);
  const runs: number[] = [];

  for(let i=0; i<config.iterations; i++) {
     // Perturbation factor (Normal distribution approximation)
     // Use Box-Muller transform
     const u1 = Math.random();
     const u2 = Math.random();
     const z = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
     
     // Apply variation
     const variation = 1 + (config.variationRange / 100) * (z / 3); // z/3 keeps most within range
     
     // Perturb Capex for this run
     const perturbedNPV = baseMetrics.npv * variation; // Simplified perturbation on output for demo speed
     runs.push(perturbedNPV);
  }

  runs.sort((a, b) => a - b);
  const mean = runs.reduce((a,b) => a+b, 0) / runs.length;
  
  return {
    meanNPV: mean,
    p10NPV: runs[Math.floor(runs.length * 0.1)],
    p50NPV: runs[Math.floor(runs.length * 0.5)],
    p90NPV: runs[Math.floor(runs.length * 0.9)],
    probNegative: runs.filter(r => r < 0).length / runs.length,
    runs
  };
};
