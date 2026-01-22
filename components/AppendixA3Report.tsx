import React, { useMemo } from 'react';
import { CapitalItem, ProjectScalers, VariantScalers } from '../types';
import { Printer } from 'lucide-react';

interface Props {
  items: CapitalItem[];
  project: ProjectScalers;
  variant: VariantScalers;
  pmHeads?: string[]; // Optional for backward compatibility, but expected to be passed
}

const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

export const AppendixA3Report: React.FC<Props> = ({ items, project, variant, pmHeads }) => {
  const projectLife = project.modelVectorLife || 25;
  const phasingYears = Array.from({ length: projectLife }, (_, i) => i + 1);
  const targetHeads = pmHeads || ['Plant & Machinery'];

  const reportData = useMemo(() => {
    // 1. Filter for items matching configured P&M Heads
    const pmItems = items.filter(i => targetHeads.includes(i.capitalHead));

    // 3. Identify and Sort Unique Sub-Heads
    const uniqueSubHeads = Array.from(new Set(pmItems.map(i => i.capitalSubHead))).filter((h): h is string => !!h);
    
    uniqueSubHeads.sort((a, b) => {
        const aUp = a.toUpperCase();
        const bUp = b.toUpperCase();
        const aIsHemm = aUp.includes('HEMM') && !aUp.includes('OTHER');
        const bIsHemm = bUp.includes('HEMM') && !bUp.includes('OTHER');

        if (aIsHemm && !bIsHemm) return -1;
        if (!aIsHemm && bIsHemm) return 1;
        return a.localeCompare(b);
    });

    // 4. Build Section Data
    const sections = uniqueSubHeads.map((subHead, index) => {
        const sectionItems = pmItems.filter(i => i.capitalSubHead === subHead);
        
        // Determine if this section gets HEMM-style treatment
        const subHeadUpper = subHead.toUpperCase();
        const isHemmStyle = subHeadUpper.includes('HEMM') && !subHeadUpper.includes('OTHER');

        // Grouping Logic
        const groups: Record<string, { label: string, amount: number, phasing: Record<number, number> }> = {};
        
        // Aggregation Containers for Breakdown
        const totals = {
            base: { amount: 0, phasing: {} as Record<number, number> },
            float: { amount: 0, phasing: {} as Record<number, number> },
            cont: { amount: 0, phasing: {} as Record<number, number> },
            gst: { amount: 0, phasing: {} as Record<number, number> },
            total: { amount: 0, phasing: {} as Record<number, number> }
        };

        // Initialize phasing vectors for totals
        phasingYears.forEach(y => {
            totals.base.phasing[y] = 0;
            totals.float.phasing[y] = 0;
            totals.cont.phasing[y] = 0;
            totals.gst.phasing[y] = 0;
            totals.total.phasing[y] = 0;
        });

        const getGroup = (label: string) => {
            if (!groups[label]) {
                const p: Record<number, number> = {};
                phasingYears.forEach(y => p[y] = 0);
                groups[label] = { label, amount: 0, phasing: p };
            }
            return groups[label];
        };

        sectionItems.forEach(item => {
            // Presentation Settings Priority: Capital Group > Name > Fallback
            // capitalGroup corresponds to "Capital Sub-Head" in the UI Form
            let label = item.capitalGroup || item.name || 'Unclassified';
            
            if (isHemmStyle) {
                // HEMM Special Grouping: Group by Cost Center still useful for consolidation in A3?
                // Actually, usually A3 consolidates strictly by item type or cost center.
                // Keeping Cost Center for HEMM as it aligns with typical reporting standards for HEMM.
                label = item.costCentreId || 'Unclassified';
            }

            const group = getGroup(label);
            
            // Only aggregate amountVector (Induction) for A.3 report
            item.amountVector.forEach(vec => {
                if (vec.year === 0) return;

                // Determine Scaler for GST Inclusion
                const ratio = vec.taxableAmount && vec.taxableAmount > 0 ? (vec.amount / vec.taxableAmount) : 1.0;

                const baseIncGST = (vec.baseAmount || 0) * ratio;
                const floatIncGST = (vec.floatAmount || 0) * ratio;
                const contIncGST = (vec.contingencyAmount || 0) * ratio;
                
                const finalBase = (vec.baseAmount !== undefined) ? baseIncGST : vec.amount;
                const finalFloat = (vec.floatAmount !== undefined) ? floatIncGST : 0;
                const finalCont = (vec.contingencyAmount !== undefined) ? contIncGST : 0;

                group.amount += finalBase;
                
                totals.base.amount += finalBase;
                totals.float.amount += finalFloat;
                totals.cont.amount += finalCont;
                totals.total.amount += vec.amount; 

                // Phasing
                if (vec.year <= projectLife && vec.year > 0) {
                    group.phasing[vec.year] += finalBase;
                    totals.base.phasing[vec.year] += finalBase;
                    totals.float.phasing[vec.year] += finalFloat;
                    totals.cont.phasing[vec.year] += finalCont;
                    totals.total.phasing[vec.year] += vec.amount;
                }
            });
        });

        const rows = Object.values(groups).sort((a, b) => a.label.localeCompare(b.label));

        return {
            title: subHead,
            roman: ROMAN_NUMERALS[index] || (index + 1).toString(),
            isHemmStyle,
            rows,
            totals
        };
    });

    // 5. Calculate Grand Total
    const grandTotal = { amount: 0, phasing: {} as Record<number, number> };
    phasingYears.forEach(y => grandTotal.phasing[y] = 0);

    sections.forEach(sec => {
        grandTotal.amount += sec.totals.total.amount;
        phasingYears.forEach(y => grandTotal.phasing[y] += sec.totals.total.phasing[y]);
    });

    return { sections, grandTotal };
  }, [items, projectLife, targetHeads]);

  const { sections, grandTotal } = reportData;

  const fmt = (n: number) => n === 0 ? '-' : n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <div className="bg-white p-8 min-h-screen font-sans text-slate-900">
        <div className="flex justify-end mb-6 print:hidden">
             <button onClick={() => window.print()} className="flex items-center gap-2 bg-slate-800 text-white px-4 py-2 rounded">
                 <Printer className="w-4 h-4" /> Print
             </button>
        </div>

        <div className="text-center mb-6 uppercase leading-relaxed">
            <h1 className="text-sm font-bold text-right">APPENDIX-A.3</h1>
            <h2 className="text-base font-bold">STATEMENT SHOWING INITIAL CAPITAL INVESTMENT FOR PLANT & MACHINERY</h2>
            <h3 className="text-sm font-bold">VARIANT - {variant.variantNo}</h3>
            <p className="text-xs italic lowercase text-right">(Amount in Rs. Lakh, Inclusive of GST, Induction Only)</p>
        </div>

        <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse border border-black font-sans">
                <thead>
                    <tr className="bg-slate-50">
                        <th rowSpan={2} className="border border-black px-2 py-2 w-12">Sl. No.</th>
                        <th rowSpan={2} className="border border-black px-2 py-2 text-left">PARTICULARS</th>
                        <th rowSpan={2} className="border border-black px-2 py-2 w-24">INITIAL CAPITAL INVESTMENT</th>
                        <th colSpan={phasingYears.length} className="border border-black px-2 py-1">Phasing of Initial Capital</th>
                    </tr>
                    <tr className="bg-slate-50">
                        {phasingYears.map(y => <th key={y} className="border border-black px-2 py-1 w-20">{y}</th>)}
                    </tr>
                </thead>
                <tbody>
                    {sections.length > 0 ? (
                        sections.map((section, secIdx) => (
                            <React.Fragment key={section.title}>
                                {/* SECTION HEADER */}
                                <tr className="font-bold bg-slate-100">
                                    <td className="border border-black px-2 py-1 text-center">({section.roman})</td>
                                    <td colSpan={3 + phasingYears.length} className="border border-black px-2 py-1 uppercase">{section.title}</td>
                                </tr>

                                {/* ROWS (BASE + GST Portion of Base) */}
                                {section.rows.map((row, rIdx) => (
                                    <tr key={row.label}>
                                        <td className="border border-black px-2 py-1 text-center">{section.isHemmStyle ? String.fromCharCode(65 + rIdx) : rIdx + 1}</td>
                                        <td className="border border-black px-2 py-1">{row.label}</td>
                                        <td className="border border-black px-2 py-1 text-right">{fmt(row.amount)}</td>
                                        {phasingYears.map(y => <td key={y} className="border border-black px-2 py-1 text-right">{fmt(row.phasing[y])}</td>)}
                                    </tr>
                                ))}
                                {section.rows.length === 0 && (
                                    <tr><td colSpan={3 + phasingYears.length} className="border border-black px-2 py-4 text-center italic text-slate-500">No items found</td></tr>
                                )}

                                {/* BREAKDOWN ROWS (Inclusive of GST) */}
                                {section.totals.float.amount > 0 && (
                                    <tr className="bg-slate-50/50">
                                        <td className="border border-black px-2 py-1"></td>
                                        <td className="border border-black px-2 py-1">Float Engine</td>
                                        <td className="border border-black px-2 py-1 text-right">{fmt(section.totals.float.amount)}</td>
                                        {phasingYears.map(y => <td key={y} className="border border-black px-2 py-1 text-right">{fmt(section.totals.float.phasing[y])}</td>)}
                                    </tr>
                                )}

                                {section.totals.cont.amount > 0 && (
                                    <tr className="bg-slate-50/50">
                                        <td className="border border-black px-2 py-1"></td>
                                        <td className="border border-black px-2 py-1">Contingency </td>
                                        <td className="border border-black px-2 py-1 text-right">{fmt(section.totals.cont.amount)}</td>
                                        {phasingYears.map(y => <td key={y} className="border border-black px-2 py-1 text-right">{fmt(section.totals.cont.phasing[y])}</td>)}
                                    </tr>
                                )}

                                {/* SECTION TOTAL */}
                                <tr className="font-bold bg-indigo-50 border-t-2 border-black">
                                    <td className="border border-black px-2 py-1"></td>
                                    <td className="border border-black px-2 py-1 uppercase">Total {section.title}</td>
                                    <td className="border border-black px-2 py-1 text-right">{fmt(section.totals.total.amount)}</td>
                                    {phasingYears.map(y => <td key={y} className="border border-black px-2 py-1 text-right">{fmt(section.totals.total.phasing[y])}</td>)}
                                </tr>
                                
                                {/* Spacer Row */}
                                <tr><td colSpan={3 + phasingYears.length} className="border-l border-r border-black h-4 bg-white"></td></tr>
                            </React.Fragment>
                        ))
                    ) : (
                        <tr><td colSpan={3 + phasingYears.length} className="border border-black px-2 py-8 text-center text-slate-500">No Plant & Machinery items found in this variant.</td></tr>
                    )}

                     {/* GRAND TOTAL */}
                     <tr className="font-bold bg-slate-800 text-white border-t-2 border-black text-sm">
                        <td className="border border-black px-2 py-2"></td>
                        <td className="border border-black px-2 py-2">GRAND TOTAL INITIAL</td>
                        <td className="border border-black px-2 py-2 text-right">{fmt(grandTotal.amount)}</td>
                        {phasingYears.map(y => <td key={y} className="border border-black px-2 py-2 text-right">{fmt(grandTotal.phasing[y])}</td>)}
                    </tr>

                </tbody>
            </table>
        </div>
    </div>
  );
};