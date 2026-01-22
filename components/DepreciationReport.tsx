import React, { useMemo } from 'react';
import { CapitalItem, YearValue, ProjectScalers } from '../types';
import { Calculator, Printer } from 'lucide-react';

interface Props {
  items: CapitalItem[];
  project: ProjectScalers;
}

export const DepreciationReport: React.FC<Props> = ({ items, project }) => {
  const projectLife = project.modelVectorLife || 15;
  const years = Array.from({ length: projectLife }, (_, i) => i + 1);

  const reportData = useMemo(() => {
    // 1. Filter Depreciable Items
    const depItems = items.filter(i => i.depreciable && i.life > 0);
    const heads = Array.from(new Set(depItems.map(i => i.capitalHead))).sort();

    // Group items by Head
    const rows = heads.map(head => {
        const headItems = depItems.filter(i => i.capitalHead === head);

        const itemRows = headItems.map(item => {
            const phasing: Record<number, number> = {};
            years.forEach(y => phasing[y] = 0);
            
            let initialCapValue = 0;
            let replacementCapValue = 0;

            const processVector = (vector: YearValue[], isReplacement: boolean) => {
                vector.forEach(vec => {
                    if (vec.year === 0 || vec.amount <= 0.001) return;
                    
                    // --- DEPRECIATION LOGIC ---
                    // ITC Eligible -> Exclude GST from Capitalized Cost
                    // ITC Ineligible -> Include GST in Capitalized Cost
                    const gst = vec.gstAmount || 0;
                    const capValue = item.itcEligible ? (vec.amount - gst) : vec.amount;
                    
                    if (isReplacement) {
                        replacementCapValue += capValue;
                    } else {
                        initialCapValue += capValue;
                    }

                    const annualDep = capValue / item.life;
                    
                    for (let i = 0; i < item.life; i++) {
                        const y = vec.year + i;
                        if (y <= projectLife) {
                            phasing[y] += annualDep;
                        }
                    }
                });
            };

            if (item.amountVector) processVector(item.amountVector, false);
            if (item.replacementVector) processVector(item.replacementVector, true);

            const totalCapitalizedValue = initialCapValue + replacementCapValue;

            // Calculate WDV at end of Project Horizon
            const totalDepreciationCharged = years.reduce((sum, y) => sum + phasing[y], 0);
            const wdv = Math.max(0, totalCapitalizedValue - totalDepreciationCharged);

            // Check if HEMM (similar logic to other reports)
            const sub = (item.capitalSubHead || '').toUpperCase();
            const type = (item.registrySnapshot?.type || '').toUpperCase();
            const isHemm = type === 'HEMM' || (sub.includes('HEMM') && !sub.includes('OTHER'));

            // Use Presentation Settings:
            // Default: Capital Group (Sub-Head Optional) > Name > Sub-Nature
            // HEMM: Name > Registry Name > Capital Group > Sub-Nature
            let displayName = item.capitalGroup || item.name || item.capitalSubNature;
            if (isHemm) {
                displayName = item.name || item.registrySnapshot?.name || item.capitalGroup || item.capitalSubNature;
            }

            return {
                id: item.id,
                name: displayName,
                subHead: item.capitalSubHead,
                life: item.life,
                itc: item.itcEligible,
                initialCapValue,
                replacementCapValue,
                capitalizedValue: totalCapitalizedValue,
                phasing,
                wdv
            };
        });

        // Head Subtotals
        const subTotalPhasing: Record<number, number> = {};
        years.forEach(y => subTotalPhasing[y] = 0);
        
        let subTotalInitial = 0;
        let subTotalReplacement = 0;
        let subTotalCapValue = 0;
        let subTotalWdv = 0;

        itemRows.forEach(r => {
            subTotalInitial += r.initialCapValue;
            subTotalReplacement += r.replacementCapValue;
            subTotalCapValue += r.capitalizedValue;
            subTotalWdv += r.wdv;
            years.forEach(y => subTotalPhasing[y] += r.phasing[y]);
        });

        return {
            head,
            items: itemRows,
            subTotalInitial,
            subTotalReplacement,
            subTotalCapValue,
            subTotalPhasing,
            subTotalWdv
        };
    });

    // Grand Totals
    const grandTotalPhasing: Record<number, number> = {};
    years.forEach(y => grandTotalPhasing[y] = 0);
    
    let grandTotalInitial = 0;
    let grandTotalReplacement = 0;
    let grandTotalCapValue = 0;
    let grandTotalWdv = 0;

    rows.forEach(r => {
        grandTotalInitial += r.subTotalInitial;
        grandTotalReplacement += r.subTotalReplacement;
        grandTotalCapValue += r.subTotalCapValue;
        grandTotalWdv += r.subTotalWdv;
        years.forEach(y => grandTotalPhasing[y] += r.subTotalPhasing[y]);
    });

    return { rows, grandTotalInitial, grandTotalReplacement, grandTotalCapValue, grandTotalPhasing, grandTotalWdv };
  }, [items, projectLife]);

  const { rows, grandTotalInitial, grandTotalReplacement, grandTotalCapValue, grandTotalPhasing, grandTotalWdv } = reportData;
  const fmt = (n: number) => n === 0 ? '-' : n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <div className="bg-white p-8 min-h-screen font-sans text-slate-900">
        <div className="flex justify-between items-start mb-6 print:hidden">
            <h2 className="text-xs font-bold text-slate-800 flex items-center gap-2">
                <Calculator className="w-5 h-5 text-indigo-600" />
                Depreciation Engine Report
            </h2>
             <button onClick={() => window.print()} className="flex items-center gap-2 bg-slate-800 text-white px-4 py-2 rounded">
                 <Printer className="w-4 h-4" /> Print
             </button>
        </div>

        <div className="text-center mb-6 uppercase leading-relaxed">
            <h2 className="text-base font-bold">PROJECT DEPRECIATION SCHEDULE (SLM)</h2>
            <h3 className="text-sm text-slate-500">Includes Initial & Replacement Capital Breakdown</h3>
            <p className="text-xs italic lowercase text-right mt-2">(Amount in Rs. Lakh)</p>
        </div>

        <div className="overflow-x-auto">
            <table className="w-full text-[10px] md:text-xs border-collapse border border-black font-sans">
                <thead>
                    <tr className="bg-slate-100">
                        <th rowSpan={2} className="border border-black px-2 py-2 text-left min-w-[150px]">Asset Particulars</th>
                        <th rowSpan={2} className="border border-black px-1 py-2 w-10 text-center">Life (Yrs)</th>
                        <th rowSpan={2} className="border border-black px-1 py-2 w-10 text-center">ITC?</th>
                        <th rowSpan={2} className="border border-black px-2 py-2 text-right bg-blue-50 min-w-[70px]">Initial<br/>Capital</th>
                        <th rowSpan={2} className="border border-black px-2 py-2 text-right bg-blue-50 min-w-[70px]">Replacement<br/>Capital</th>
                        <th rowSpan={2} className="border border-black px-2 py-2 text-right bg-indigo-100 min-w-[80px]">Total Capitalized<br/>(Gross Block)</th>
                        <th colSpan={years.length} className="border border-black px-1 py-1 text-center">Depreciation Schedule</th>
                        <th rowSpan={2} className="border border-black px-2 py-2 text-right min-w-[70px]">WDV<br/>(End Yr {projectLife})</th>
                    </tr>
                    <tr className="bg-slate-100">
                        {years.map(y => <th key={y} className="border border-black px-1 py-1 min-w-[50px]">{y}</th>)}
                    </tr>
                </thead>
                <tbody>
                    {rows.map(group => (
                        <React.Fragment key={group.head}>
                             <tr className="bg-slate-200 font-bold border-b border-black">
                                <td colSpan={6} className="border border-black px-2 py-1 uppercase text-slate-800 font-bold">{group.head}</td>
                                {years.map(y => <td key={y} className="border border-black"></td>)}
                                <td className="border border-black"></td>
                            </tr>
                            {group.items.map(item => (
                                <tr key={item.id} className="hover:bg-slate-50">
                                    <td className="border border-black px-2 py-1 pl-6">
                                        {item.name}
                                        <div className="text-[9px] text-slate-400">{item.subHead}</div>
                                    </td>
                                    <td className="border border-black px-1 py-1 text-center">{item.life}</td>
                                    <td className="border border-black px-1 py-1 text-center">{item.itc ? 'YES' : 'NO'}</td>
                                    <td className="border border-black px-2 py-1 text-right text-slate-600 bg-blue-50/20 font-mono">{fmt(item.initialCapValue)}</td>
                                    <td className="border border-black px-2 py-1 text-right text-slate-600 bg-blue-50/20 font-mono">{fmt(item.replacementCapValue)}</td>
                                    <td className="border border-black px-2 py-1 text-right font-bold bg-indigo-50/50 font-mono">
                                        {fmt(item.capitalizedValue)}
                                    </td>
                                    {years.map(y => (
                                        <td key={y} className="border border-black px-1 py-1 text-right font-mono text-slate-600">
                                            {fmt(item.phasing[y])}
                                        </td>
                                    ))}
                                    <td className="border border-black px-2 py-1 text-right font-bold bg-slate-50 font-mono">
                                        {fmt(item.wdv)}
                                    </td>
                                </tr>
                            ))}
                            <tr className="bg-slate-100 font-bold">
                                <td colSpan={3} className="border border-black px-2 py-1 text-right font-bold">Total {group.head}</td>
                                <td className="border border-black px-2 py-1 text-right font-mono">{fmt(group.subTotalInitial)}</td>
                                <td className="border border-black px-2 py-1 text-right font-mono">{fmt(group.subTotalReplacement)}</td>
                                <td className="border border-black px-2 py-1 text-right font-mono">{fmt(group.subTotalCapValue)}</td>
                                {years.map(y => (
                                    <td key={y} className="border border-black px-1 py-1 text-right font-mono">{fmt(group.subTotalPhasing[y])}</td>
                                ))}
                                <td className="border border-black px-2 py-1 text-right font-mono">{fmt(group.subTotalWdv)}</td>
                            </tr>
                        </React.Fragment>
                    ))}
                    
                    {/* GRAND TOTAL */}
                    <tr className="bg-slate-800 text-white font-bold border-t-2 border-black">
                        <td colSpan={3} className="border border-black px-2 py-2 text-right font-bold">PROJECT DEPRECIATION TOTAL</td>
                        <td className="border border-black px-2 py-2 text-right font-mono">{fmt(grandTotalInitial)}</td>
                        <td className="border border-black px-2 py-2 text-right font-mono">{fmt(grandTotalReplacement)}</td>
                        <td className="border border-black px-2 py-2 text-right font-mono">{fmt(grandTotalCapValue)}</td>
                        {years.map(y => (
                            <td key={y} className="border border-black px-1 py-2 text-right font-mono">{fmt(grandTotalPhasing[y])}</td>
                        ))}
                        <td className="border border-black px-2 py-2 text-right font-mono">{fmt(grandTotalWdv)}</td>
                    </tr>
                </tbody>
            </table>
        </div>
        
        <div className="mt-4 p-4 bg-slate-50 text-[11px] text-slate-500 rounded border border-slate-200 font-sans">
            <strong>Calculation Note:</strong> Depreciation is calculated using the Straight Line Method (SLM) over the life of the asset.
            <ul>
                <li>If ITC is Eligible: Capitalized Value = Base Amount + Float + Contingency (Excluding GST).</li>
                <li>If ITC is Ineligible: Capitalized Value = Total Amount (Including GST).</li>
                <li>Initial and Replacement Capital columns reflect the capitalized amount (net of ITC where eligible).</li>
                <li>WDV = Gross Block - Accumulated Depreciation (up to Year {projectLife}).</li>
            </ul>
        </div>
    </div>
  );
};