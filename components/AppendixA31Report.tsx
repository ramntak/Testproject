import React, { useMemo } from 'react';
import { CapitalItem, ProjectScalers, SavedVariant } from '../types';
import { Printer, FileBarChart } from 'lucide-react';

interface Props {
  items: CapitalItem[];
  project: ProjectScalers;
  variant: SavedVariant;
}

const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV'];

export const AppendixA31Report: React.FC<Props> = ({ items, project, variant }) => {
  const projectLife = project.modelVectorLife || 25;
  const targetYear = project.targetYear || 8; 
  const constYear = project.constructionYear || 3;
  const targetHeads = variant.config.plantMachineryHeads || ['Plant & Machinery'];

  const years = Array.from({ length: projectLife }, (_, i) => i + 1);
  const constYears = years.filter(y => y <= constYear);
  const prodYears = years.filter(y => y > constYear && y <= targetYear);
  const beyondYears = years.filter(y => y > targetYear);

  const reportData = useMemo(() => {
    // 1. Filter for P&M Items based on configured heads
    const reportItems = items.filter(i => targetHeads.includes(i.capitalHead));

    // 2. Initialize Groups Dynamically
    const groups: Record<string, any> = {};

    // Helper to get or create group
    const getGroup = (key: string, label: string) => {
        if (!groups[key]) {
            const g = {
                id: key,
                label: label,
                roman: '',
                rows: [] as any[],
                // Aggregates
                totalBase: { no: 0, amt: 0, phasing: {} as Record<number, {no: number, amt: number}> },
                float: { amt: 0, phasing: {} as Record<number, number> },
                cont: { amt: 0, phasing: {} as Record<number, number> },
                grandTotal: { amt: 0, phasing: {} as Record<number, number> },
                uptoTarget: { baseNo: 0, baseAmt: 0, floatAmt: 0, contAmt: 0, grandAmt: 0 }
            };
            years.forEach(y => {
                g.totalBase.phasing[y] = { no: 0, amt: 0 };
                g.float.phasing[y] = 0;
                g.cont.phasing[y] = 0;
                g.grandTotal.phasing[y] = 0;
            });
            groups[key] = g;
        }
        return groups[key];
    };

    // 3. Process Items
    reportItems.forEach(item => {
        const sub = (item.capitalSubHead || '').toUpperCase();
        const type = (item.registrySnapshot?.type || '').toUpperCase();
        // Strict HEMM Check: Must be type HEMM or SubHead 'HEMM' but NOT 'Other Than HEMM'
        const isHemm = type === 'HEMM' || (sub.includes('HEMM') && !sub.includes('OTHER'));

        let groupKey = '';
        let groupLabel = '';

        if (isHemm) {
            // HEMM -> Group by Cost Center
            const cc = item.costCentreId || 'Other';
            groupKey = `HEMM-${cc}`;
            groupLabel = `HEMM - ${cc.toUpperCase()}`;
        } else {
            // Other P&M -> Group by Capital Sub-Head ONLY (Level 2)
            // This aligns with "Capital Head wise" listing for the detailed report sections.
            const subHead = item.capitalSubHead || 'Unclassified';
            
            groupKey = `OTHER-${subHead}`;
            groupLabel = subHead.toUpperCase();
        }
        
        const group = getGroup(groupKey, groupLabel);

        // Extract Unit Price (Total Inclusive of GST)
        const unitPriceInclusive = (item.registrySnapshot?.totalUnitPrice || 0) / 100000;
        const capacity = item.registrySnapshot?.capacity || '-';
        
        // Calculate scaler for GST inclusion on components (Gross up)
        const gstRate = item.registrySnapshot?.gst ?? (item.gstRate || 0);
        const scaler = 1 + (gstRate / 100);

        // Phasing Data
        const phasing: Record<number, { no: number, amt: number }> = {};
        years.forEach(y => phasing[y] = { no: 0, amt: 0 });
        
        let totalNo = 0;
        let totalBaseAmt = 0;
        let itemUptoTargetNo = 0;
        let itemUptoTargetAmt = 0;

        item.amountVector.forEach(vec => {
            if (vec.year > 0 && vec.year <= projectLife) {
                // Quantity
                const qty = vec.quantity || 0;
                totalNo += qty;
                
                // Base Amount (Inclusive of GST for this report)
                const baseRaw = vec.baseAmount || 0;
                const baseInc = baseRaw * scaler;
                
                totalBaseAmt += baseInc;
                phasing[vec.year] = { no: qty, amt: baseInc };

                // Add to Group Base Total
                group.totalBase.no += qty;
                group.totalBase.amt += baseInc;
                group.totalBase.phasing[vec.year].no += qty;
                group.totalBase.phasing[vec.year].amt += baseInc;

                // Add to Group Float/Cont
                const floatInc = (vec.floatAmount || 0) * scaler;
                const contInc = (vec.contingencyAmount || 0) * scaler;

                group.float.amt += floatInc;
                group.float.phasing[vec.year] += floatInc;
                group.cont.amt += contInc;
                group.cont.phasing[vec.year] += contInc;

                // Total for Row
                const totalForRow = baseInc + floatInc + contInc;
                group.grandTotal.amt += totalForRow;
                group.grandTotal.phasing[vec.year] += totalForRow;

                // Upto Target
                if (vec.year <= targetYear) {
                    itemUptoTargetNo += qty;
                    itemUptoTargetAmt += baseInc;
                    group.uptoTarget.baseNo += qty;
                    group.uptoTarget.baseAmt += baseInc;
                    group.uptoTarget.floatAmt += floatInc;
                    group.uptoTarget.contAmt += contInc;
                    group.uptoTarget.grandAmt += totalForRow;
                }
            }
        });

        // Presentation Name Logic:
        // For HEMM: Prioritize explicit Item Name (to show machine type).
        // For Others: Prioritize Capital Group (to allow grouping of miscellaneous items).
        let displayName = item.capitalGroup || item.name || 'Unclassified Item';
        if (isHemm) {
             displayName = item.name || item.registrySnapshot?.name || item.capitalGroup || 'Unclassified HEMM';
        }

        // Add Item Row
        group.rows.push({
            id: item.id,
            name: displayName,
            capacity,
            unitPrice: unitPriceInclusive,
            totalNo,
            totalBaseAmt,
            phasing,
            uptoTargetNo: itemUptoTargetNo,
            uptoTargetAmt: itemUptoTargetAmt
        });
    });

    // 4. Sort and Active Groups
    // Logic: HEMM groups first (by CC), then Others (Alphabetical)
    const sortedKeys = Object.keys(groups).sort((a, b) => {
        const aIsHemm = a.startsWith('HEMM');
        const bIsHemm = b.startsWith('HEMM');
        if (aIsHemm && !bIsHemm) return -1;
        if (!aIsHemm && bIsHemm) return 1;
        return groups[a].label.localeCompare(groups[b].label);
    });

    const activeGroups = sortedKeys.map((k, idx) => {
        const g = groups[k];
        g.roman = ROMAN_NUMERALS[idx] || (idx + 1).toString();
        // Sort items within group alphabetically
        g.rows.sort((a: any, b: any) => a.name.localeCompare(b.name));
        return g;
    });

    // 5. Global Totals
    const globalTotal = {
        baseAmt: 0, floatAmt: 0, contAmt: 0, grandAmt: 0,
        phasing: {} as Record<number, {base: number, float: number, cont: number, grand: number}>,
        uptoTarget: { baseNo: 0, baseAmt: 0, floatAmt: 0, contAmt: 0, grandAmt: 0 }
    };
    years.forEach(y => globalTotal.phasing[y] = { base: 0, float: 0, cont: 0, grand: 0 });

    activeGroups.forEach(g => {
        globalTotal.baseAmt += g.totalBase.amt;
        globalTotal.floatAmt += g.float.amt;
        globalTotal.contAmt += g.cont.amt;
        globalTotal.grandAmt += g.grandTotal.amt;

        globalTotal.uptoTarget.baseNo += g.uptoTarget.baseNo;
        globalTotal.uptoTarget.baseAmt += g.uptoTarget.baseAmt;
        globalTotal.uptoTarget.floatAmt += g.uptoTarget.floatAmt;
        globalTotal.uptoTarget.contAmt += g.uptoTarget.contAmt;
        globalTotal.uptoTarget.grandAmt += g.uptoTarget.grandAmt;

        years.forEach(y => {
            const b = g.totalBase.phasing[y].amt;
            const f = g.float.phasing[y];
            const c = g.cont.phasing[y];
            globalTotal.phasing[y].base += b;
            globalTotal.phasing[y].float += f;
            globalTotal.phasing[y].cont += c;
            globalTotal.phasing[y].grand += (b + f + c);
        });
    });

    return { activeGroups, globalTotal };
  }, [items, projectLife, targetYear, targetHeads]);

  const { activeGroups, globalTotal } = reportData;
  const fmt = (n: number) => n === 0 ? '-' : n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmtNo = (n: number) => n === 0 ? '-' : n;

  // Header Helper to render dynamic year columns
  const renderYearCells = (rowPhasing: Record<number, {no: number, amt: number}>) => (
      <>
        {constYears.map(y => (
            <React.Fragment key={y}>
                <td className="border border-black px-1 py-1 text-center text-slate-500 bg-slate-50/50">{fmtNo(rowPhasing[y].no)}</td>
                <td className="border border-black px-1 py-1 text-right text-slate-500 bg-slate-50/50">{fmt(rowPhasing[y].amt)}</td>
            </React.Fragment>
        ))}
        {prodYears.map(y => (
            <React.Fragment key={y}>
                <td className="border border-black px-1 py-1 text-center text-slate-500">{fmtNo(rowPhasing[y].no)}</td>
                <td className="border border-black px-1 py-1 text-right text-slate-500">{fmt(rowPhasing[y].amt)}</td>
            </React.Fragment>
        ))}
        {beyondYears.map(y => (
            <React.Fragment key={y}>
                <td className="border border-black px-1 py-1 text-center text-slate-500 bg-slate-50/50">{fmtNo(rowPhasing[y].no)}</td>
                <td className="border border-black px-1 py-1 text-right text-slate-500 bg-slate-50/50">{fmt(rowPhasing[y].amt)}</td>
            </React.Fragment>
        ))}
      </>
  );

  const renderSingleValueCells = (values: Record<number, number>) => (
      <>
        {constYears.map(y => (
            <React.Fragment key={y}>
                <td className="border border-black px-1 py-1 bg-slate-100"></td>
                <td className="border border-black px-1 py-1 text-right text-slate-600 bg-slate-50/50">{fmt(values[y])}</td>
            </React.Fragment>
        ))}
        {prodYears.map(y => (
            <React.Fragment key={y}>
                <td className="border border-black px-1 py-1 bg-slate-100"></td>
                <td className="border border-black px-1 py-1 text-right text-slate-600">{fmt(values[y])}</td>
            </React.Fragment>
        ))}
        {beyondYears.map(y => (
            <React.Fragment key={y}>
                <td className="border border-black px-1 py-1 bg-slate-100"></td>
                <td className="border border-black px-1 py-1 text-right text-slate-600 bg-slate-50/50">{fmt(values[y])}</td>
            </React.Fragment>
        ))}
      </>
  );

  return (
    <div className="bg-white p-8 min-h-screen font-sans text-slate-900">
        <div className="flex justify-between items-start mb-6 print:hidden">
             <h2 className="text-xs font-bold text-slate-800 flex items-center gap-2">
                <FileBarChart className="w-5 h-5 text-indigo-600" />
                Appendix A.3.1 (Detailed)
            </h2>
             <button onClick={() => window.print()} className="flex items-center gap-2 bg-slate-800 text-white px-4 py-2 rounded">
                 <Printer className="w-4 h-4" /> Print
             </button>
        </div>

        <div className="text-center mb-6 uppercase leading-relaxed">
            <h1 className="text-sm font-bold text-right">APPENDIX - A.3.1</h1>
            <h2 className="text-base font-bold">STATEMENT SHOWING ESTIMATED INITIAL CAPITAL INVESTMENT ON P & M</h2>
            <p className="text-xs italic lowercase text-right">(Amount in Rs. Lakh, Inclusive of GST)</p>
        </div>

        <div className="overflow-x-auto">
            <table className="w-full text-[10px] border-collapse border border-black font-sans whitespace-nowrap">
                <thead>
                    <tr className="bg-slate-100">
                        <th rowSpan={3} className="border border-black px-2 py-1 w-8">Sl.</th>
                        <th rowSpan={3} className="border border-black px-2 py-1 text-left min-w-[150px]">PARTICULARS</th>
                        <th rowSpan={3} className="border border-black px-2 py-1">CAPACITY</th>
                        <th rowSpan={3} className="border border-black px-2 py-1">UNIT PRICE</th>
                        
                        <th colSpan={2} rowSpan={2} className="border border-black px-2 py-1 bg-slate-200">TOTAL PROVISION</th>
                        <th colSpan={2} rowSpan={2} className="border border-black px-2 py-1 bg-slate-200">PROVISION UPTO TARGET YEAR ({targetYear})</th>
                        
                        {constYears.length > 0 && <th colSpan={constYears.length * 2} className="border border-black px-1 py-1 text-center bg-blue-50">Const. Yr upto {constYear}</th>}
                        {prodYears.length > 0 && <th colSpan={prodYears.length * 2} className="border border-black px-1 py-1 text-center bg-green-50">Up to Target Yr {targetYear}</th>}
                        {beyondYears.length > 0 && <th colSpan={beyondYears.length * 2} className="border border-black px-1 py-1 text-center bg-yellow-50">Beyond Target Year</th>}
                    </tr>
                    
                    <tr className="bg-slate-100">
                        {constYears.map(y => <th key={`cy-${y}`} colSpan={2} className="border border-black px-1 py-1 text-center bg-blue-50">{y}</th>)}
                        {prodYears.map(y => <th key={`py-${y}`} colSpan={2} className="border border-black px-1 py-1 text-center bg-green-50">{y}</th>)}
                        {beyondYears.map(y => <th key={`by-${y}`} colSpan={2} className="border border-black px-1 py-1 text-center bg-yellow-50">{y}</th>)}
                    </tr>

                    <tr className="bg-slate-100">
                        <th className="border border-black px-1 py-1 min-w-[30px] bg-slate-200">No</th>
                        <th className="border border-black px-1 py-1 min-w-[60px] bg-slate-200">Amount</th>
                        <th className="border border-black px-1 py-1 min-w-[30px] bg-slate-200">No</th>
                        <th className="border border-black px-1 py-1 min-w-[60px] bg-slate-200">Amount</th>
                        {years.map(y => (
                            <React.Fragment key={y}>
                                <th className="border border-black px-1 py-1 min-w-[25px]">No</th>
                                <th className="border border-black px-1 py-1 min-w-[50px]">Amt</th>
                            </React.Fragment>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {activeGroups.map(group => (
                        <React.Fragment key={group.id}>
                            <tr className="font-bold bg-indigo-50 border-b border-black">
                                <td className="border border-black px-2 py-1 text-center">{group.roman}</td>
                                <td colSpan={7 + (years.length * 2)} className="border border-black px-2 py-1 uppercase">{group.label}</td>
                            </tr>
                            {group.rows.map((row: any) => (
                                <tr key={row.id} className="hover:bg-slate-50">
                                    <td className="border border-black px-2 py-1"></td>
                                    <td className="border border-black px-2 py-1">{row.name}</td>
                                    <td className="border border-black px-2 py-1 text-center">{row.capacity}</td>
                                    <td className="border border-black px-2 py-1 text-right">{fmt(row.unitPrice)}</td>
                                    <td className="border border-black px-1 py-1 text-center font-bold">{row.totalNo}</td>
                                    <td className="border border-black px-1 py-1 text-right font-bold">{fmt(row.totalBaseAmt)}</td>
                                    <td className="border border-black px-1 py-1 text-center text-slate-700 bg-slate-50">{fmtNo(row.uptoTargetNo)}</td>
                                    <td className="border border-black px-1 py-1 text-right text-slate-700 bg-slate-50">{fmt(row.uptoTargetAmt)}</td>
                                    {renderYearCells(row.phasing)}
                                </tr>
                            ))}

                            <tr className="bg-slate-50 font-bold border-t border-black">
                                <td className="border border-black px-2 py-1"></td>
                                <td className="border border-black px-2 py-1 text-right" colSpan={3}>Total {group.label} (Base)</td>
                                <td className="border border-black px-1 py-1 text-center">{group.totalBase.no}</td>
                                <td className="border border-black px-1 py-1 text-right">{fmt(group.totalBase.amt)}</td>
                                <td className="border border-black px-1 py-1 text-center bg-slate-100">{fmtNo(group.uptoTarget.baseNo)}</td>
                                <td className="border border-black px-1 py-1 text-right bg-slate-100">{fmt(group.uptoTarget.baseAmt)}</td>
                                {renderYearCells(group.totalBase.phasing)}
                            </tr>

                            {group.float.amt > 0 && (
                                <tr>
                                    <td className="border border-black px-2 py-1"></td>
                                    <td className="border border-black px-2 py-1 text-right font-medium text-slate-600" colSpan={3}>FLOAT ENGINE</td>
                                    <td className="border border-black px-1 py-1 bg-slate-100"></td>
                                    <td className="border border-black px-1 py-1 text-right text-slate-600">{fmt(group.float.amt)}</td>
                                    <td className="border border-black px-1 py-1 bg-slate-100"></td>
                                    <td className="border border-black px-1 py-1 text-right text-slate-600 bg-slate-50">{fmt(group.uptoTarget.floatAmt)}</td>
                                    {renderSingleValueCells(group.float.phasing)}
                                </tr>
                            )}
                            {group.cont.amt > 0 && (
                                <tr>
                                    <td className="border border-black px-2 py-1"></td>
                                    <td className="border border-black px-2 py-1 text-right font-medium text-slate-600" colSpan={3}>CONTINGENCY</td>
                                    <td className="border border-black px-1 py-1 bg-slate-100"></td>
                                    <td className="border border-black px-1 py-1 text-right text-slate-600">{fmt(group.cont.amt)}</td>
                                    <td className="border border-black px-1 py-1 bg-slate-100"></td>
                                    <td className="border border-black px-1 py-1 text-right text-slate-600 bg-slate-50">{fmt(group.uptoTarget.contAmt)}</td>
                                    {renderSingleValueCells(group.cont.phasing)}
                                </tr>
                            )}

                            <tr className="bg-indigo-100 font-bold border-t-2 border-black">
                                <td className="border border-black px-2 py-1"></td>
                                <td className="border border-black px-2 py-1 text-right uppercase" colSpan={3}>Total {group.label} Investment</td>
                                <td className="border border-black px-1 py-1 text-center">{group.totalBase.no}</td>
                                <td className="border border-black px-1 py-1 text-right">{fmt(group.grandTotal.amt)}</td>
                                <td className="border border-black px-1 py-1 text-center text-indigo-700 bg-indigo-50">{fmtNo(group.uptoTarget.baseNo)}</td>
                                <td className="border border-black px-1 py-1 text-right text-indigo-700 bg-indigo-50">{fmt(group.uptoTarget.grandAmt)}</td>
                                {constYears.map(y => (
                                    <React.Fragment key={y}>
                                        <td className="border border-black px-1 py-1 text-center text-indigo-700">{fmtNo(group.totalBase.phasing[y].no)}</td>
                                        <td className="border border-black px-1 py-1 text-right text-indigo-700">{fmt(group.grandTotal.phasing[y])}</td>
                                    </React.Fragment>
                                ))}
                                {prodYears.map(y => (
                                    <React.Fragment key={y}>
                                        <td className="border border-black px-1 py-1 text-center text-indigo-700">{fmtNo(group.totalBase.phasing[y].no)}</td>
                                        <td className="border border-black px-1 py-1 text-right text-indigo-700">{fmt(group.grandTotal.phasing[y])}</td>
                                    </React.Fragment>
                                ))}
                                {beyondYears.map(y => (
                                    <React.Fragment key={y}>
                                        <td className="border border-black px-1 py-1 text-center text-indigo-700">{fmtNo(group.totalBase.phasing[y].no)}</td>
                                        <td className="border border-black px-1 py-1 text-right text-indigo-700">{fmt(group.grandTotal.phasing[y])}</td>
                                    </React.Fragment>
                                ))}
                            </tr>
                            <tr><td colSpan={8 + (years.length*2)} className="h-4 border-l border-r border-black"></td></tr>
                        </React.Fragment>
                    ))}

                    <tr className="bg-slate-800 text-white font-bold border-t-2 border-black">
                        <td className="border border-black px-2 py-2"></td>
                        <td className="border border-black px-2 py-2 text-right uppercase" colSpan={3}>GRAND TOTAL P&M</td>
                        <td className="border border-black px-1 py-2 text-center">-</td>
                        <td className="border border-black px-1 py-2 text-right">{fmt(globalTotal.grandAmt)}</td>
                        <td className="border border-black px-1 py-2 text-center text-slate-300 bg-slate-700">-</td>
                        <td className="border border-black px-1 py-2 text-right text-slate-300 bg-slate-700">{fmt(globalTotal.uptoTarget.grandAmt)}</td>
                        {years.map(y => (
                            <React.Fragment key={y}>
                                <td className="border border-black px-1 py-2 text-center text-slate-400">{fmtNo(globalTotal.phasing[y].base)}</td>
                                <td className="border border-black px-1 py-2 text-right text-white">{fmt(globalTotal.phasing[y].grand)}</td>
                            </React.Fragment>
                        ))}
                    </tr>
                </tbody>
            </table>
        </div>
    </div>
  );
};