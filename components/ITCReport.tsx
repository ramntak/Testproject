import React, { useMemo } from 'react';
import { CapitalItem, ProjectScalers } from '../types';
import { FileCheck, Printer } from 'lucide-react';

interface Props {
  items: CapitalItem[];
  project: ProjectScalers;
}

export const ITCReport: React.FC<Props> = ({ items, project }) => {
  const projectLife = project.modelVectorLife || 25;
  const years = Array.from({ length: projectLife }, (_, i) => i + 1);

  const reportData = useMemo(() => {
    const heads = Array.from(new Set(items.map(i => i.capitalHead))).sort();
    
    const rows = heads.map(head => {
        const headItems = items.filter(i => i.capitalHead === head);
        
        const itemRows = headItems.map(item => {
            const rowData: Record<number, number> = {};
            years.forEach(y => rowData[y] = 0);
            
            let initialITC = 0;
            let replacementITC = 0;

            // 1. Calculate ITC on Initial Capital
            item.amountVector.forEach(vec => {
                if (vec.year > 0 && vec.year <= projectLife) {
                     const itc = item.itcEligible ? (vec.gstAmount || 0) : 0;
                     rowData[vec.year] += itc;
                     initialITC += itc;
                }
            });

            // 2. Calculate ITC on Replacement Capital
            if (item.replacementVector) {
                item.replacementVector.forEach(vec => {
                    if (vec.year > 0 && vec.year <= projectLife) {
                        const itc = item.itcEligible ? (vec.gstAmount || 0) : 0;
                        rowData[vec.year] += itc;
                        replacementITC += itc;
                    }
                });
            }
            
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
                gstRate: item.gstRate,
                eligible: item.itcEligible,
                initialITC,
                replacementITC,
                totalITC: initialITC + replacementITC,
                values: rowData
            };
        });
        
        // Calculate Total for Head
        const headTotal: Record<number, number> = {};
        years.forEach(y => headTotal[y] = 0);
        let headInitialITC = 0;
        let headReplacementITC = 0;
        let headTotalITC = 0;

        itemRows.forEach(r => {
            years.forEach(y => headTotal[y] += r.values[y]);
            headInitialITC += r.initialITC;
            headReplacementITC += r.replacementITC;
            headTotalITC += r.totalITC;
        });
        
        return {
            head,
            items: itemRows,
            total: headTotal,
            initialITC: headInitialITC,
            replacementITC: headReplacementITC,
            totalITC: headTotalITC
        };
    });

    // Grand Total
    const grandTotal: Record<number, number> = {};
    years.forEach(y => grandTotal[y] = 0);
    let grandInitialITC = 0;
    let grandReplacementITC = 0;
    let grandTotalITC = 0;

    rows.forEach(r => {
        years.forEach(y => grandTotal[y] += r.total[y]);
        grandInitialITC += r.initialITC;
        grandReplacementITC += r.replacementITC;
        grandTotalITC += r.totalITC;
    });

    return { rows, grandTotal, grandInitialITC, grandReplacementITC, grandTotalITC };
  }, [items, projectLife]);

  const { rows, grandTotal, grandInitialITC, grandReplacementITC, grandTotalITC } = reportData;
  const fmt = (n: number) => n === 0 ? '-' : n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <div className="bg-white p-8 min-h-screen font-sans text-slate-900">
         <div className="flex justify-between items-start mb-6 print:hidden">
            <h2 className="text-xs font-bold text-slate-800 flex items-center gap-2">
                <FileCheck className="w-5 h-5 text-indigo-600" />
                ITC Schedule
            </h2>
             <button onClick={() => window.print()} className="flex items-center gap-2 bg-slate-800 text-white px-4 py-2 rounded">
                 <Printer className="w-4 h-4" /> Print
             </button>
        </div>

        <div className="text-center mb-6 uppercase leading-relaxed">
            <h2 className="text-base font-bold">SCHEDULE OF INPUT TAX CREDIT (ITC) AVAILABILITY</h2>
            <p className="text-xs italic lowercase text-right">(Amount in Rs. Lakh)</p>
        </div>

        <div className="overflow-x-auto">
            <table className="w-full text-[10px] md:text-xs border-collapse border border-black font-sans">
                <thead>
                    <tr className="bg-slate-100">
                        <th rowSpan={2} className="border border-black px-2 py-2 text-left min-w-[150px]">Particulars</th>
                        <th rowSpan={2} className="border border-black px-1 py-2 w-10 text-center">GST %</th>
                        <th rowSpan={2} className="border border-black px-1 py-2 w-10 text-center">Eligible?</th>
                        <th colSpan={3} className="border border-black px-2 py-1 text-center bg-blue-50/50">Total ITC Eligibility</th>
                        <th colSpan={years.length} className="border border-black px-1 py-1 text-center bg-slate-50">Year-wise Phasing of ITC Credit</th>
                    </tr>
                    <tr className="bg-slate-100">
                        <th className="border border-black px-2 py-1 text-right bg-blue-50/30 min-w-[70px]">Initial Cap</th>
                        <th className="border border-black px-2 py-1 text-right bg-blue-50/30 min-w-[70px]">Rep. Cap</th>
                        <th className="border border-black px-2 py-1 text-right bg-blue-50/60 min-w-[80px] font-bold">Total ITC</th>
                        {years.map(y => <th key={y} className="border border-black px-1 py-1 min-w-[60px]">Yr {y}</th>)}
                    </tr>
                </thead>
                <tbody>
                    {rows.map(group => (
                        <React.Fragment key={group.head}>
                            <tr className="bg-slate-200 font-bold border-b border-black">
                                <td colSpan={6} className="border border-black px-2 py-1 uppercase text-slate-800 font-bold">{group.head}</td>
                                {years.map(y => <td key={y} className="border border-black"></td>)}
                            </tr>
                            {group.items.map(item => (
                                <tr key={item.id} className={!item.eligible ? "opacity-50" : "hover:bg-slate-50"}>
                                    <td className="border border-black px-2 py-1 pl-6">
                                        {item.name} 
                                        {!item.eligible && <span className="ml-2 text-[9px] text-red-500 italic">(Ineligible)</span>}
                                    </td>
                                    <td className="border border-black px-1 py-1 text-center font-mono">{item.gstRate}%</td>
                                    <td className="border border-black px-1 py-1 text-center text-[9px] font-bold">{item.eligible ? 'YES' : 'NO'}</td>
                                    <td className="border border-black px-2 py-1 text-right font-mono bg-blue-50/10">{fmt(item.initialITC)}</td>
                                    <td className="border border-black px-2 py-1 text-right font-mono bg-blue-50/10">{fmt(item.replacementITC)}</td>
                                    <td className="border border-black px-2 py-1 text-right font-mono font-bold bg-blue-100/20">{fmt(item.totalITC)}</td>
                                    {years.map(y => (
                                        <td key={y} className="border border-black px-1 py-1 text-right font-mono text-slate-600">
                                            {fmt(item.values[y])}
                                        </td>
                                    ))}
                                </tr>
                            ))}
                            {/* Head Total */}
                            <tr className="bg-slate-100 font-bold border-t border-black">
                                <td colSpan={3} className="border border-black px-2 py-1 text-right font-bold uppercase">Total {group.head} ITC Credit</td>
                                <td className="border border-black px-2 py-1 text-right font-mono bg-blue-50/20">{fmt(group.initialITC)}</td>
                                <td className="border border-black px-2 py-1 text-right font-mono bg-blue-50/20">{fmt(group.replacementITC)}</td>
                                <td className="border border-black px-2 py-1 text-right font-mono font-bold bg-blue-100/30">{fmt(group.totalITC)}</td>
                                {years.map(y => (
                                    <td key={y} className="border border-black px-1 py-1 text-right font-mono">{fmt(group.total[y])}</td>
                                ))}
                            </tr>
                        </React.Fragment>
                    ))}

                    {/* Grand Total */}
                     <tr className="bg-slate-800 text-white font-bold border-t-2 border-black text-xs">
                        <td colSpan={3} className="border border-black px-2 py-3 text-right font-bold uppercase tracking-wider">PROJECT GRAND TOTAL ITC</td>
                        <td className="border border-black px-2 py-3 text-right font-mono bg-slate-700/50">{fmt(grandInitialITC)}</td>
                        <td className="border border-black px-2 py-3 text-right font-mono bg-slate-700/50">{fmt(grandReplacementITC)}</td>
                        <td className="border border-black px-2 py-3 text-right font-mono font-bold bg-emerald-700/30">{fmt(grandTotalITC)}</td>
                        {years.map(y => (
                            <td key={y} className="border border-black px-1 py-3 text-right font-mono">{fmt(grandTotal[y])}</td>
                        ))}
                    </tr>
                </tbody>
            </table>
        </div>
        
        <div className="mt-4 p-4 bg-slate-50 text-[11px] text-slate-500 rounded border border-slate-200 font-sans">
            <strong>Notes:</strong>
            <ul className="list-disc pl-4 mt-1 space-y-1">
                <li><strong>Initial Cap ITC:</strong> Total GST component associated with original machine inductions and initial capital outlays.</li>
                <li><strong>Rep. Cap ITC:</strong> Total GST component associated with planned machine replacements based on life-cycle dynamics.</li>
                <li>ITC is only calculated for items marked as "Eligible". Ineligible items (e.g. Passenger Vehicles, certain civil works) are capitalized inclusive of GST.</li>
            </ul>
        </div>
    </div>
  );
};