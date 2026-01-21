
import React, { useMemo } from 'react';
import { CapitalItem, ProjectScalers } from '../types';
import { Printer, Factory } from 'lucide-react';

interface Props {
  items: CapitalItem[];
  project: ProjectScalers;
}

const COST_CENTER_LABELS: Record<string, string> = {
    'OB': 'Over Burden',
    'Coal': 'Coal',
    'Reclaim': 'Reclamation',
    'Common': 'Common Services',
    'Other': 'Other'
};

export const PMInvestmentReport: React.FC<Props> = ({ items, project }) => {
  const projectLife = project.modelVectorLife || 25;
  const years = Array.from({ length: projectLife }, (_, i) => i + 1);

  const reportData = useMemo(() => {
    // 1. Filter for P&M
    const pmItems = items.filter(i => i.capitalHead === 'Plant & Machinery');

    // 2. Split into HEMM and Other
    const hemmItems: CapitalItem[] = [];
    const otherItems: CapitalItem[] = [];

    pmItems.forEach(item => {
        const sub = (item.capitalSubHead || '').toUpperCase();
        const isHemm = sub === 'HEMM' || item.registrySnapshot?.type === 'HEMM';
        if (isHemm) {
            hemmItems.push(item);
        } else {
            otherItems.push(item);
        }
    });

    // 3. Process HEMM (Group by Cost Center)
    const hemmGroups: Record<string, { label: string, amount: number, phasing: Record<number, number> }> = {};
    
    hemmItems.forEach(item => {
        const ccKey = item.costCentreId || 'Other';
        const label = COST_CENTER_LABELS[ccKey] || ccKey;
        
        if (!hemmGroups[label]) {
            const p: Record<number, number> = {};
            years.forEach(y => p[y] = 0);
            hemmGroups[label] = { label, amount: 0, phasing: p };
        }

        item.amountVector.forEach(vec => {
            if (vec.year > 0 && vec.year <= projectLife) {
                // Use Amount (Inclusive of GST) as per A.3 standard usually
                const val = vec.amount;
                hemmGroups[label].amount += val;
                hemmGroups[label].phasing[vec.year] += val;
            }
        });
    });

    // 4. Process Other P&M (Group by Capital Sub-Head)
    const otherGroups: Record<string, { label: string, amount: number, phasing: Record<number, number> }> = {};

    otherItems.forEach(item => {
        const label = item.capitalSubHead || 'Unclassified';
        
        if (!otherGroups[label]) {
            const p: Record<number, number> = {};
            years.forEach(y => p[y] = 0);
            otherGroups[label] = { label, amount: 0, phasing: p };
        }

        item.amountVector.forEach(vec => {
            if (vec.year > 0 && vec.year <= projectLife) {
                const val = vec.amount;
                otherGroups[label].amount += val;
                otherGroups[label].phasing[vec.year] += val;
            }
        });
    });

    // 5. Sort Rows
    const hemmRows = Object.values(hemmGroups).sort((a, b) => a.label.localeCompare(b.label));
    const otherRows = Object.values(otherGroups).sort((a, b) => a.label.localeCompare(b.label));

    // 6. Grand Total
    const grandTotal = { amount: 0, phasing: {} as Record<number, number> };
    years.forEach(y => grandTotal.phasing[y] = 0);

    [...hemmRows, ...otherRows].forEach(r => {
        grandTotal.amount += r.amount;
        years.forEach(y => grandTotal.phasing[y] += r.phasing[y]);
    });

    return { hemmRows, otherRows, grandTotal };
  }, [items, projectLife]);

  const { hemmRows, otherRows, grandTotal } = reportData;
  const fmt = (n: number) => n === 0 ? '-' : n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <div className="bg-white p-8 min-h-screen font-sans text-slate-900">
        <div className="flex justify-between items-start mb-6 print:hidden">
             <h2 className="text-xs font-bold text-slate-800 flex items-center gap-2">
                <Factory className="w-5 h-5 text-indigo-600" />
                P&M Investment Report
            </h2>
             <button onClick={() => window.print()} className="flex items-center gap-2 bg-slate-800 text-white px-4 py-2 rounded">
                 <Printer className="w-4 h-4" /> Print
             </button>
        </div>

        <div className="text-center mb-6 uppercase leading-relaxed">
            <h2 className="text-base font-bold">STATEMENT SHOWING INVESTMENT ON PLANT & MACHINERY</h2>
            <h3 className="text-sm font-bold">PROJECT: {project.projectDisplayName}</h3>
            <p className="text-xs italic lowercase text-right">(Amount in Rs. Lakh, Inclusive of GST, Initial Only)</p>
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
                    {/* SECTION A: HEMM */}
                    <tr className="font-bold bg-indigo-50">
                        <td className="border border-black px-2 py-1 text-center">A</td>
                        <td colSpan={2 + years.length} className="border border-black px-2 py-1 uppercase">HEMM EQUIPMENT (Cost Center Wise)</td>
                    </tr>
                    {hemmRows.map((row, idx) => (
                        <tr key={row.label} className="hover:bg-slate-50">
                            <td className="border border-black px-2 py-1 text-center">{idx + 1}</td>
                            <td className="border border-black px-2 py-1">{row.label}</td>
                            <td className="border border-black px-2 py-1 text-right font-medium">{fmt(row.amount)}</td>
                            {years.map(y => (
                                <td key={y} className="border border-black px-2 py-1 text-right text-slate-600">{fmt(row.phasing[y])}</td>
                            ))}
                        </tr>
                    ))}
                    {hemmRows.length === 0 && (
                        <tr><td colSpan={3 + years.length} className="border border-black px-2 py-2 text-center text-slate-400 italic">No HEMM Items found</td></tr>
                    )}

                    {/* SECTION B: OTHER P&M */}
                    <tr className="font-bold bg-indigo-50">
                        <td className="border border-black px-2 py-1 text-center">B</td>
                        <td colSpan={2 + years.length} className="border border-black px-2 py-1 uppercase">OTHER PLANT & MACHINERY (Sub-Head Wise)</td>
                    </tr>
                    {otherRows.map((row, idx) => (
                        <tr key={row.label} className="hover:bg-slate-50">
                            <td className="border border-black px-2 py-1 text-center">{idx + 1}</td>
                            <td className="border border-black px-2 py-1">{row.label}</td>
                            <td className="border border-black px-2 py-1 text-right font-medium">{fmt(row.amount)}</td>
                            {years.map(y => (
                                <td key={y} className="border border-black px-2 py-1 text-right text-slate-600">{fmt(row.phasing[y])}</td>
                            ))}
                        </tr>
                    ))}
                    {otherRows.length === 0 && (
                        <tr><td colSpan={3 + years.length} className="border border-black px-2 py-2 text-center text-slate-400 italic">No Other P&M Items found</td></tr>
                    )}

                    {/* GRAND TOTAL */}
                    <tr className="font-bold bg-slate-800 text-white border-t-2 border-black">
                        <td className="border border-black px-2 py-2"></td>
                        <td className="border border-black px-2 py-2 uppercase">Total P&M Investment (A+B)</td>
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
