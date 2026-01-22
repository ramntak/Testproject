import React, { useMemo } from 'react';
import { CapitalItem, ProjectScalers } from '../types';
import { Printer, RefreshCw } from 'lucide-react';

interface Props {
  items: CapitalItem[];
  project: ProjectScalers;
}

const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

export const AppendixEReport: React.FC<Props> = ({ items, project }) => {
  const projectLife = project.modelVectorLife || 25;
  const years = Array.from({ length: projectLife }, (_, i) => i + 1);

  const reportData = useMemo(() => {
    // 1. Filter Items: Must have Replacement Data AND be P&M or Vehicle or HEMM
    const repItems = items.filter(i => {
        // Check for replacement data existence
        if (!i.replacementVector) return false;
        const hasData = i.replacementVector.some(v => (v.quantity || 0) > 0 || v.amount > 0);
        if (!hasData) return false;

        const head = (i.capitalHead || '').toUpperCase();
        const nature = (i.capitalNature || '').toUpperCase();
        const type = (i.registrySnapshot?.type || '').toUpperCase();

        // Allow: HEMM, Plant & Machinery, Vehicles
        const isHemm = type === 'HEMM' || (i.capitalSubHead || '').toUpperCase().includes('HEMM');
        const isPM = head.includes('PLANT') || head.includes('MACHINERY') || nature.includes('PLANT');
        const isVehicle = head.includes('VEHICLE') || nature.includes('VEHICLE') || type === 'LMV' || type === 'HMV';

        return isHemm || isPM || isVehicle;
    });

    // 2. Identify Sub-Heads (e.g. HEMM, Washery, CHP)
    const subHeads = Array.from(new Set(repItems.map(i => i.capitalSubHead))).filter(Boolean);
    
    // Sort: HEMM first, then others alphabetically
    subHeads.sort((a, b) => {
        const aUp = a.toUpperCase();
        const bUp = b.toUpperCase();
        const aIsHemm = aUp.includes('HEMM') && !aUp.includes('OTHER');
        const bIsHemm = bUp.includes('HEMM') && !bUp.includes('OTHER');
        if (aIsHemm && !bIsHemm) return -1;
        if (!aIsHemm && bIsHemm) return 1;
        return a.localeCompare(b);
    });

    // 3. Build Group Hierarchy
    const groups = subHeads.map((subHead, idx) => {
        const sectionItems = repItems.filter(i => i.capitalSubHead === subHead);
        const subHeadUpper = subHead.toUpperCase();
        const isHemmType = subHeadUpper.includes('HEMM') && !subHeadUpper.includes('OTHER');

        // Level 2 Grouping: Cost Center (if HEMM) or Single 'Details' group
        const ccGroups: Record<string, any> = {};

        sectionItems.forEach(item => {
            let ccKey = isHemmType ? (item.costCentreId || 'Other') : 'General';
            let ccLabel = isHemmType ? ccKey : 'Details';

            if (!ccGroups[ccKey]) {
                const p = () => {
                    const r: Record<number, number> = {};
                    years.forEach(y => r[y] = 0);
                    return r;
                };

                ccGroups[ccKey] = {
                    key: ccKey,
                    label: ccLabel,
                    items: [],
                    totals: {
                        base: { amount: 0, phasing: p() },
                        float: { amount: 0, phasing: p() },
                        cont: { amount: 0, phasing: p() },
                        grand: { amount: 0, phasing: p() },
                    }
                };
            }

            ccGroups[ccKey].items.push(item);

            // Accumulate Item Values (GST Inclusive) using replacementVector
            if (item.replacementVector) {
                item.replacementVector.forEach(vec => {
                    if (vec.year > 0 && vec.year <= projectLife) {
                        const totalInclusive = vec.amount;
                        let baseRaw = vec.baseAmount || 0;
                        let floatRaw = vec.floatAmount || 0;
                        let contRaw = vec.contingencyAmount || 0;
                        
                        // If no breakdown exists (e.g. manual entry or legacy), treat Total as Base.
                        let taxable = vec.taxableAmount || (baseRaw + floatRaw + contRaw);
                        
                        if (taxable === 0 && totalInclusive > 0) {
                            baseRaw = totalInclusive;
                            taxable = totalInclusive;
                        }

                        // Calculate Scaler to distribute GST across components (Inclusive Logic)
                        const ratio = (taxable > 0) ? (totalInclusive / taxable) : 1.0;

                        const baseInc = baseRaw * ratio;
                        const floatInc = floatRaw * ratio;
                        const contInc = contRaw * ratio;

                        const t = ccGroups[ccKey].totals;
                        
                        // Accumulate Inclusive Values
                        t.base.amount += baseInc;
                        t.base.phasing[vec.year] += baseInc;

                        t.float.amount += floatInc;
                        t.float.phasing[vec.year] += floatInc;

                        t.cont.amount += contInc;
                        t.cont.phasing[vec.year] += contInc;

                        t.grand.amount += totalInclusive;
                        t.grand.phasing[vec.year] += totalInclusive;
                    }
                });
            }
        });

        // Convert Map to Array & Sort
        const sortedCCGroups = Object.values(ccGroups).sort((a: any, b: any) => {
             return a.label.localeCompare(b.label);
        });

        // Sub-Head Totals
        const subHeadTotal = { amount: 0, phasing: {} as Record<number, number> };
        years.forEach(y => subHeadTotal.phasing[y] = 0);

        sortedCCGroups.forEach((grp: any) => {
            subHeadTotal.amount += grp.totals.grand.amount;
            years.forEach(y => subHeadTotal.phasing[y] += grp.totals.grand.phasing[y]);
        });

        return {
            title: subHead,
            roman: ROMAN_NUMERALS[idx] || (idx + 1).toString(),
            isHemmType,
            costCenters: sortedCCGroups,
            total: subHeadTotal
        };
    });

    // 4. Grand Total
    const grandTotal = { amount: 0, phasing: {} as Record<number, number> };
    years.forEach(y => grandTotal.phasing[y] = 0);

    groups.forEach(g => {
        grandTotal.amount += g.total.amount;
        years.forEach(y => grandTotal.phasing[y] += g.total.phasing[y]);
    });

    return { groups, grandTotal };
  }, [items, projectLife]);

  const { groups, grandTotal } = reportData;
  
  const fmt = (n: number | undefined) => {
      const val = n || 0;
      return val === 0 ? '-' : val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  // Helper to extract Item Row values (Inclusive Base) for rendering
  const getItemValues = (item: CapitalItem) => {
      const vBase: Record<number, number> = {};
      let vBaseTotal = 0;
      
      if (item.replacementVector) {
          item.replacementVector.forEach(vec => {
              if(vec.year > 0 && vec.year <= projectLife) {
                  const totalInclusive = vec.amount;
                  let baseRaw = vec.baseAmount || 0;
                  let floatRaw = vec.floatAmount || 0;
                  let contRaw = vec.contingencyAmount || 0;
                  let taxable = vec.taxableAmount || (baseRaw + floatRaw + contRaw);
                  
                  if (taxable === 0 && totalInclusive > 0) { 
                      baseRaw = totalInclusive; 
                      taxable = totalInclusive; 
                  }
                  
                  const ratio = (taxable > 0) ? (totalInclusive / taxable) : 1.0;
                  const baseInc = baseRaw * ratio;
                  
                  vBase[vec.year] = baseInc;
                  vBaseTotal += baseInc;
              }
          });
      }
      return { vBase, vBaseTotal };
  };

  return (
    <div className="bg-white p-8 min-h-screen font-sans text-slate-900">
        <div className="flex justify-between items-start mb-6 print:hidden">
             <h2 className="text-xs font-bold text-slate-800 flex items-center gap-2">
                <RefreshCw className="w-5 h-5 text-indigo-600" />
                Appendix-E (Replacement)
            </h2>
             <button onClick={() => window.print()} className="flex items-center gap-2 bg-slate-800 text-white px-4 py-2 rounded">
                 <Printer className="w-4 h-4" /> Print
             </button>
        </div>

        <div className="text-center mb-6 uppercase leading-relaxed">
            <h1 className="text-sm font-bold text-right">APPENDIX-E</h1>
            <h2 className="text-base font-bold">STATEMENT SHOWING ESTIMATED CAPITAL INVESTMENT ON REPLACEMENT</h2>
            <h3 className="text-sm font-bold">PROJECT: {project.projectDisplayName}</h3>
            <p className="text-xs italic lowercase text-right">(Amount in Rs. Lakh, Inclusive of GST)</p>
        </div>

        <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse border border-black font-sans">
                <thead>
                    <tr className="bg-slate-100">
                        <th rowSpan={2} className="border border-black px-2 py-2 w-12">Sl. No.</th>
                        <th rowSpan={2} className="border border-black px-2 py-2 text-left min-w-[200px]">PARTICULARS</th>
                        <th rowSpan={2} className="border border-black px-2 py-2 w-24 text-right">TOTAL INVESTMENT</th>
                        <th colSpan={years.length} className="border border-black px-2 py-1 text-center">PHASING OF INVESTMENT</th>
                    </tr>
                    <tr className="bg-slate-100">
                        {years.map(y => <th key={y} className="border border-black px-2 py-1 min-w-[60px] text-right">{y}</th>)}
                    </tr>
                </thead>
                <tbody>
                    {groups.map((group, gIdx) => (
                        <React.Fragment key={group.title}>
                            {/* SECTION HEADER (e.g. HEMM) */}
                            <tr className="font-bold bg-indigo-50 border-t-2 border-black">
                                <td className="border border-black px-2 py-1 text-center">{String.fromCharCode(65 + gIdx)}</td>
                                <td colSpan={2 + years.length} className="border border-black px-2 py-1 uppercase">{group.title}</td>
                            </tr>

                            {/* COST CENTERS */}
                            {group.costCenters.map((cc: any, ccIdx: number) => (
                                <React.Fragment key={cc.key}>
                                    {/* Cost Center Header (Only if HEMM) */}
                                    {group.isHemmType && (
                                        <tr className="bg-slate-50 font-semibold text-slate-700">
                                            <td className="border border-black px-2 py-1 text-center">{ccIdx + 1}</td>
                                            <td colSpan={2 + years.length} className="border border-black px-2 py-1 uppercase underline">{cc.label}</td>
                                        </tr>
                                    )}

                                    {/* Items */}
                                    {cc.items.map((item: CapitalItem, iIdx: number) => {
                                        const { vBase, vBaseTotal } = getItemValues(item);
                                        // Presentation Settings: Use capitalGroup (Data: capitalGroup, UI Label: Capital Sub-Head)
                                        let displayName = item.capitalGroup || item.name || 'Unclassified Item';
                                        
                                        // For HEMM, typically we want the specific machine name, ignoring the grouping optional field
                                        if (group.isHemmType) {
                                             displayName = item.name || item.registrySnapshot?.name || item.capitalGroup || 'Unclassified HEMM';
                                        }
                                        
                                        return (
                                            <tr key={item.id} className="hover:bg-slate-50">
                                                <td className="border border-black px-2 py-1 text-center text-slate-400">
                                                    {group.isHemmType ? `${ccIdx+1}.${iIdx+1}` : iIdx + 1}
                                                </td>
                                                <td className="border border-black px-2 py-1 pl-4">
                                                    {displayName}
                                                </td>
                                                <td className="border border-black px-2 py-1 text-right text-slate-500">
                                                    {fmt(vBaseTotal)}
                                                </td>
                                                {years.map(y => (
                                                    <td key={y} className="border border-black px-2 py-1 text-right text-slate-500">
                                                        {fmt(vBase[y])}
                                                    </td>
                                                ))}
                                            </tr>
                                        );
                                    })}

                                    {/* Sub-Totals for Cost Center - ONLY IF HEMM */}
                                    {group.isHemmType && (
                                        <>
                                            <tr className="bg-slate-50 font-medium">
                                                <td className="border border-black px-2 py-1"></td>
                                                <td className="border border-black px-2 py-1 text-right italic"> Total Base Cost ({cc.label})</td>
                                                <td className="border border-black px-2 py-1 text-right">{fmt(cc.totals.base.amount)}</td>
                                                {years.map(y => <td key={y} className="border border-black px-2 py-1 text-right">{fmt(cc.totals.base.phasing[y])}</td>)}
                                            </tr>

                                            {cc.totals.float.amount > 0 && (
                                                <tr className="bg-slate-50">
                                                    <td className="border border-black px-2 py-1"></td>
                                                    <td className="border border-black px-2 py-1 text-right italic"> Float Engine </td>
                                                    <td className="border border-black px-2 py-1 text-right">{fmt(cc.totals.float.amount)}</td>
                                                    {years.map(y => <td key={y} className="border border-black px-2 py-1 text-right">{fmt(cc.totals.float.phasing[y])}</td>)}
                                                </tr>
                                            )}

                                            {cc.totals.cont.amount > 0 && (
                                                <tr className="bg-slate-50">
                                                    <td className="border border-black px-2 py-1"></td>
                                                    <td className="border border-black px-2 py-1 text-right italic">Contingency </td>
                                                    <td className="border border-black px-2 py-1 text-right">{fmt(cc.totals.cont.amount)}</td>
                                                    {years.map(y => <td key={y} className="border border-black px-2 py-1 text-right">{fmt(cc.totals.cont.phasing[y])}</td>)}
                                                </tr>
                                            )}

                                            {/* Cost Center Grand Total */}
                                            <tr className="font-bold border-t border-black bg-blue-50/50">
                                                <td className="border border-black px-2 py-1"></td>
                                                <td className="border border-black px-2 py-1 uppercase">TOTAL {cc.label} INVESTMENT</td>
                                                <td className="border border-black px-2 py-1 text-right">{fmt(cc.totals.grand.amount)}</td>
                                                {years.map(y => <td key={y} className="border border-black px-2 py-1 text-right">{fmt(cc.totals.grand.phasing[y])}</td>)}
                                            </tr>
                                            {/* Spacer between Cost Centers only for HEMM groups */}
                                            <tr><td colSpan={3 + years.length} className="h-1 bg-white border-l border-r border-black"></td></tr>
                                        </>
                                    )}
                                </React.Fragment>
                            ))}

                            {/* Group (Sub-Head) Total */}
                            <tr className="font-bold bg-indigo-100 border-t-2 border-black">
                                <td className="border border-black px-2 py-1"></td>
                                <td className="border border-black px-2 py-1 uppercase">TOTAL {group.title}</td>
                                <td className="border border-black px-2 py-1 text-right">{fmt(group.total.amount)}</td>
                                {years.map(y => (
                                    <td key={y} className="border border-black px-2 py-1 text-right">{fmt(group.total.phasing[y])}</td>
                                ))}
                            </tr>
                            <tr><td colSpan={3 + years.length} className="h-4 bg-white border-l border-r border-black"></td></tr>
                        </React.Fragment>
                    ))}

                    {/* GRAND TOTAL */}
                    <tr className="font-bold bg-slate-800 text-white border-t-2 border-black">
                        <td className="border border-black px-2 py-2"></td>
                        <td className="border border-black px-2 py-2 uppercase">Total Replacement Investment</td>
                        <td className="border border-black px-2 py-2 text-right">{fmt(grandTotal.amount)}</td>
                        {years.map(y => (
                            <td key={y} className="border border-black px-2 py-2 text-right">{fmt(grandTotal.phasing[y])}</td>
                        ))}
                    </tr>
                </tbody>
            </table>
        </div>
    </div>
  );
};