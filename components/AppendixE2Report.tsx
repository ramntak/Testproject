import React, { useMemo } from 'react';
import { CapitalItem, ProjectScalers, CapitalPurpose } from '../types';
import { calculateDepreciation } from '../services/financialEngine';
import { Printer, Calculator } from 'lucide-react';

interface Props {
  items: CapitalItem[];
  structure: Record<string, string[]>;
  project: ProjectScalers;
}

export const AppendixE2Report: React.FC<Props> = ({ items, structure, project }) => {
  const modelLife = project.modelVectorLife || 25;

  const reportData = useMemo(() => {
    let slNo = 1;
    const rows: any[] = [];
    
    // Grand Totals
    const grandTotal = {
      existing: 0,
      initial: 0,
      replacement: 0,
      totalInvestment: 0,
      gstCredit: 0,
      depreciation: 0,
      residual: 0
    };

    Object.entries(structure).forEach(([head, val]) => {
      const subHeads = val as string[];
      const headItems = items.filter(i => i.capitalHead === head);
      
      const subRows = subHeads.map((subHead, sIdx) => {
        const subItems = headItems.filter(i => i.capitalSubHead === subHead);
        
        let existing = 0;
        let initial = 0;
        let replacement = 0;
        let gstCredit = 0;
        
        // Calculate raw values
        subItems.forEach(item => {
            // Existing (Year 0)
            const y0 = item.amountVector.find(v => v.year === 0);
            if (y0) existing += y0.amount;

            // Initial (Year > 0)
            item.amountVector.forEach(v => {
                if (v.year > 0 && v.year <= modelLife) {
                    initial += v.amount;
                    if (item.itcEligible) gstCredit += (v.gstAmount || 0);
                }
            });

            // Replacement
            if (item.replacementVector) {
                item.replacementVector.forEach(v => {
                    if (v.year > 0 && v.year <= modelLife) {
                        replacement += v.amount;
                        if (item.itcEligible) gstCredit += (v.gstAmount || 0);
                    }
                });
            }
        });

        // 1. Standard Depreciation (Initial + Replacement) from Service
        const standardDeprVector = calculateDepreciation(subItems, modelLife);
        let totalDepr = Object.values(standardDeprVector).reduce((a, b) => a + b, 0);

        // 2. Existing Asset Depreciation (Manual Calculation for Year 0)
        // Since the financial engine skips Year 0, we calculate its depreciation here
        // to ensure the "Residual Value" correctly accounts for the write-off of existing assets.
        subItems.forEach(item => {
            const y0 = item.amountVector.find(v => v.year === 0);
            if (y0 && y0.amount > 0 && item.depreciable && item.life > 0) {
                const base = y0.amount; // Net Block is assumed to be the depreciable base
                const annualDepr = base / item.life;
                
                // Depreciate over the project life, capped by asset life
                // Assuming existing assets start depreciating from Year 1
                let effectiveLife = Math.min(item.life, modelLife);
                if (item.depreciateToMineLife) {
                    effectiveLife = Math.min(effectiveLife, modelLife);
                }
                
                totalDepr += (annualDepr * effectiveLife);
            }
        });

        const totalInv = initial + replacement;
        // Formula derived from requirement: Residual = Total Capital Investment (New) - Total Depreciation (Old + New)
        // Note: This often results in a negative residual equal to the written-down existing assets if New Assets are fully depreciated.
        const residual = totalInv - totalDepr;

        // Presentation: Use capitalSubHead (group name in structure)
        // For individual item breakdown inside specific report engines, we'd use capitalGroup
        // But E2 sums up by SubHead.
        return {
            sl: `${slNo}.${sIdx + 1}`,
            name: subHead === 'General' ? head : subHead,
            existing,
            initial,
            replacement,
            totalInvestment: totalInv,
            gstCredit,
            depreciation: totalDepr,
            residual
        };
      });

      rows.push({
          type: 'HEAD',
          sl: slNo++,
          name: head,
          subRows
      });

      // Update Grand Total
      subRows.forEach(r => {
          grandTotal.existing += r.existing;
          grandTotal.initial += r.initial;
          grandTotal.replacement += r.replacement;
          grandTotal.totalInvestment += r.totalInvestment;
          grandTotal.gstCredit += r.gstCredit;
          grandTotal.depreciation += r.depreciation;
          grandTotal.residual += r.residual;
      });
    });

    return { rows, grandTotal };
  }, [items, structure, modelLife]);

  const { rows, grandTotal } = reportData;
  const fmt = (n: number) => n === 0 ? '-' : n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <div className="bg-white p-8 min-h-screen font-sans text-slate-900">
        <div className="flex justify-between items-start mb-6 print:hidden">
             <h2 className="text-xs font-bold text-slate-800 flex items-center gap-2">
                <Calculator className="w-5 h-5 text-indigo-600" />
                Appendix-E2 (Residual Value)
            </h2>
             <button onClick={() => window.print()} className="flex items-center gap-2 bg-slate-800 text-white px-4 py-2 rounded">
                 <Printer className="w-4 h-4" /> Print
             </button>
        </div>

        <div className="text-center mb-6 uppercase leading-relaxed">
            <h1 className="text-sm font-bold text-right">APPENDIX-E2</h1>
            <h2 className="text-base font-bold">REVISED PR FOR {project.projectDisplayName}</h2>
            <h3 className="text-sm font-bold">STATEMENT SHOWING ESTIMATED RESIDUAL VALUE</h3>
            <p className="text-xs italic lowercase text-right">(Amount in Rs. Lakh)</p>
        </div>

        <div className="overflow-x-auto">
            <table className="w-full text-[10px] md:text-xs border-collapse border border-black font-sans">
                <thead>
                    <tr className="bg-slate-100">
                        <th className="border border-black px-1 py-2 w-10">SR.NO</th>
                        <th className="border border-black px-2 py-2 text-left min-w-[200px]">PARTICULARS</th>
                        <th className="border border-black px-2 py-2 text-right">EXISTING CAPITAL<br/>(NET BLOCK)</th>
                        <th className="border border-black px-2 py-2 text-right">CAPITAL<br/>INVESTMENT</th>
                        <th className="border border-black px-2 py-2 text-right">REPLACEMENT<br/>CAPITAL</th>
                        <th className="border border-black px-2 py-2 text-right">TOTAL CAPITAL<br/>INVESTMENT</th>
                        <th className="border border-black px-2 py-2 text-right">TENTATIVE<br/>GST CREDIT</th>
                        <th className="border border-black px-2 py-2 text-right">TOTAL DEPRECIATION/<br/>AMORTIZATION</th>
                        <th className="border border-black px-2 py-2 text-right">BALANCE/<br/>RESIDUAL VALUE</th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map((headRow: any) => (
                        <React.Fragment key={headRow.name}>
                            {/* Head Row */}
                            <tr className="font-bold bg-slate-50">
                                <td className="border border-black px-1 py-1 text-center">{headRow.sl}</td>
                                <td className="border border-black px-2 py-1" colSpan={8}>{headRow.name}</td>
                            </tr>
                            
                            {/* Sub Rows */}
                            {headRow.subRows.map((sub: any) => (
                                <tr key={sub.name} className="hover:bg-slate-50">
                                    <td className="border border-black px-1 py-1 text-center text-slate-500">{sub.sl}</td>
                                    <td className="border border-black px-2 py-1 pl-4">{sub.name}</td>
                                    <td className="border border-black px-2 py-1 text-right font-mono">{fmt(sub.existing)}</td>
                                    <td className="border border-black px-2 py-1 text-right font-mono">{fmt(sub.initial)}</td>
                                    <td className="border border-black px-2 py-1 text-right font-mono">{fmt(sub.replacement)}</td>
                                    <td className="border border-black px-2 py-1 text-right font-bold font-mono">{fmt(sub.totalInvestment)}</td>
                                    <td className="border border-black px-2 py-1 text-right font-mono text-slate-600">{fmt(sub.gstCredit)}</td>
                                    <td className="border border-black px-2 py-1 text-right font-mono">{fmt(sub.depreciation)}</td>
                                    <td className="border border-black px-2 py-1 text-right font-bold font-mono">{fmt(sub.residual)}</td>
                                </tr>
                            ))}
                        </React.Fragment>
                    ))}

                    {/* Grand Total */}
                    <tr className="bg-slate-800 text-white font-bold border-t-2 border-black text-xs">
                        <td className="border border-black px-1 py-2"></td>
                        <td className="border border-black px-2 py-2 uppercase">TOTAL</td>
                        <td className="border border-black px-2 py-2 text-right font-mono">{fmt(grandTotal.existing)}</td>
                        <td className="border border-black px-2 py-2 text-right font-mono">{fmt(grandTotal.initial)}</td>
                        <td className="border border-black px-2 py-2 text-right font-mono">{fmt(grandTotal.replacement)}</td>
                        <td className="border border-black px-2 py-2 text-right font-mono">{fmt(grandTotal.totalInvestment)}</td>
                        <td className="border border-black px-2 py-2 text-right font-mono text-slate-300">{fmt(grandTotal.gstCredit)}</td>
                        <td className="border border-black px-2 py-2 text-right font-mono">{fmt(grandTotal.depreciation)}</td>
                        <td className="border border-black px-2 py-2 text-right font-mono">{fmt(grandTotal.residual)}</td>
                    </tr>
                </tbody>
            </table>
        </div>
    </div>
  );
};