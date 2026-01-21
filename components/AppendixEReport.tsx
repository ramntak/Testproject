
import React, { useMemo } from 'react';
import { CapitalItem, ProjectScalers } from '../types';
import { Printer, RefreshCw } from 'lucide-react';

interface Props {
  items: CapitalItem[];
  project: ProjectScalers;
}

const CC_LABELS: Record<string, string> = {
    'OB': 'OVER BURDEN',
    'Coal': 'COAL',
    'Common': 'COMMON SERVICES',
    'Reclaim': 'RECLAMATION',
    'Other': 'OTHERS'
};

export const AppendixEReport: React.FC<Props> = ({ items, project }) => {
  const projectLife = project.modelVectorLife || 25;
  const years = Array.from({ length: projectLife }, (_, i) => i + 1);

  const reportData = useMemo(() => {
    // 1. Filter Items: Must have Replacement Data AND be P&M or Vehicle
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

    // 2. Group Items Dynamically
    const groups: Record<string, any> = {};

    repItems.forEach(item => {
        const sub = (item.capitalSubHead || '').toUpperCase();
        const type = (item.registrySnapshot?.type || '').toUpperCase();
        const head = (item.capitalHead || '').toUpperCase();
        const isHemm = sub.includes('HEMM') || type === 'HEMM';
        
        let key = '';
        let label = '';
        let sortPriority = 0; 

        if (isHemm) {
            // HEMM -> Group by Cost Center
            const cc = item.costCentreId || 'Other';
            key = `HEMM-${cc}`;
            label = `HEMM - ${CC_LABELS[cc] || cc.toUpperCase()}`;
            sortPriority = 0;
        } else if (head.includes('PLANT') && head.includes('MACHINERY')) {
            // Non-HEMM P&M -> Group by Capital Sub-Head (Detailed)
            const subHead = item.capitalSubHead || 'Unclassified';
            key = `PM-${subHead}`;
            // If SubHead is General, label it as PLANT & MACHINERY to indicate direct Head classification
            label = subHead === 'General' ? 'PLANT & MACHINERY' : subHead.toUpperCase();
            sortPriority = 1;
        } else {
            // Vehicles (and others that passed filter) -> Group by Capital Head
            key = `HEAD-${item.capitalHead}`;
            label = item.capitalHead.toUpperCase();
            sortPriority = 2;
        }

        if (!groups[key]) {
            const g = {
                id: key,
                label: label,
                sortPriority,
                rows: [] as any[],
                totals: {
                    float: {} as Record<number, number>,
                    cont: {} as Record<number, number>,
                    grand: {} as Record<number, number>,
                    totalFloat: 0,
                    totalCont: 0,
                    totalGrand: 0
                }
            };
            years.forEach(y => {
                g.totals.float[y] = 0;
                g.totals.cont[y] = 0;
                g.totals.grand[y] = 0;
            });
            groups[key] = g;
        }

        groups[key].rows.push(item);
    });

    // 3. Process each group
    const processedGroups = Object.values(groups).sort((a, b) => {
        if (a.sortPriority !== b.sortPriority) return a.sortPriority - b.sortPriority;
        return a.label.localeCompare(b.label);
    }).map(g => {
        
        const rows = g.rows.map((item: CapitalItem) => {
            const rowPhasing: Record<number, number> = {}; 
            let totalQty = 0;
            let totalBaseAmt = 0;

            item.replacementVector?.forEach(vec => {
                if (vec.year > 0 && vec.year <= projectLife) {
                    const qty = vec.quantity || 0;
                    rowPhasing[vec.year] = qty;
                    totalQty += qty;
                    
                    totalBaseAmt += (vec.baseAmount || 0);

                    // Aggregate Financials for Group Footer
                    g.totals.float[vec.year] += (vec.floatAmount || 0);
                    g.totals.cont[vec.year] += (vec.contingencyAmount || 0);
                    g.totals.grand[vec.year] += vec.amount; // Total Inclusive

                    g.totals.totalFloat += (vec.floatAmount || 0);
                    g.totals.totalCont += (vec.contingencyAmount || 0);
                    g.totals.totalGrand += vec.amount;
                }
            });

            // Unit Price (Base)
            // If registry exists, use base price. If manual, use derived average.
            const unitPrice = item.registrySnapshot 
                ? (item.registrySnapshot.basePrice / 100000) 
                : (totalQty > 0 ? (totalBaseAmt / totalQty) : 0);

            return {
                id: item.id,
                name: item.name || item.capitalSubNature,
                capacity: item.registrySnapshot?.capacity || '-',
                life: item.life,
                unitPrice,
                totalQty,
                totalBaseAmt,
                phasing: rowPhasing
            };
        });

        return { ...g, rows };
    });

    // 4. Global Replacement Population
    const populationPhasing: Record<number, number> = {};
    years.forEach(y => populationPhasing[y] = 0);
    let totalPopulation = 0;

    processedGroups.forEach(g => {
        g.rows.forEach(r => {
            totalPopulation += r.totalQty;
            years.forEach(y => populationPhasing[y] += (r.phasing[y] || 0));
        });
    });

    // 5. Global Grand Total Investment
    const globalTotalInvestment: Record<number, number> = {};
    let globalTotalAmount = 0;
    years.forEach(y => globalTotalInvestment[y] = 0);

    processedGroups.forEach(g => {
        globalTotalAmount += g.totals.totalGrand;
        years.forEach(y => globalTotalInvestment[y] += g.totals.grand[y]);
    });

    return { processedGroups, populationPhasing, totalPopulation, globalTotalInvestment, globalTotalAmount };
  }, [items, projectLife]);

  const { processedGroups, populationPhasing, totalPopulation, globalTotalInvestment, globalTotalAmount } = reportData;
  const fmt = (n: number) => n === 0 ? '-' : n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmtNo = (n: number) => n === 0 ? '-' : n;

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
            <h2 className="text-base font-bold">REVISED PR FOR {project.projectDisplayName}</h2>
            <h3 className="text-sm font-bold">STATEMENT SHOWING ESTIMATED CAPITAL INVESTMENT ON REPLACEMENT</h3>
            <p className="text-xs italic lowercase text-right">(Amount in Rs. Lakh)</p>
        </div>

        <div className="overflow-x-auto">
            <table className="w-full text-[9px] border-collapse border border-black font-sans whitespace-nowrap">
                <thead>
                    <tr className="bg-slate-100">
                        <th rowSpan={2} className="border border-black px-1 py-1 w-8">SR.NO</th>
                        <th rowSpan={2} className="border border-black px-2 py-1 text-left min-w-[150px]">DETAILS OF HEMM / ASSET</th>
                        <th rowSpan={2} className="border border-black px-1 py-1">CAPACITY</th>
                        <th rowSpan={2} className="border border-black px-1 py-1">LIFE (YRS)</th>
                        <th rowSpan={2} className="border border-black px-2 py-1">TOTAL AMOUNT<br/>(BASE)</th>
                        <th rowSpan={2} className="border border-black px-2 py-1">PRICE<br/>(UNIT)</th>
                        <th rowSpan={2} className="border border-black px-1 py-1">TOTAL<br/>QTY</th>
                        <th colSpan={years.length} className="border border-black px-2 py-1 bg-slate-200">PHASING OF REPLACEMENT CAPITAL (QUANTITY)</th>
                    </tr>
                    <tr className="bg-slate-100">
                        {years.map(y => <th key={y} className="border border-black px-1 py-1 min-w-[25px]">{y}</th>)}
                    </tr>
                </thead>
                <tbody>
                    {processedGroups.map((group, gIdx) => (
                        <React.Fragment key={group.id}>
                            {/* GROUP HEADER */}
                            <tr className="font-bold bg-slate-100">
                                <td className="border border-black px-1 py-1 text-center">{String.fromCharCode(65 + gIdx)}</td>
                                <td colSpan={6 + years.length} className="border border-black px-2 py-1">{group.label}</td>
                            </tr>

                            {/* ITEM ROWS (QUANTITY) */}
                            {group.rows.map((row: any, rIdx: number) => (
                                <tr key={row.id} className="hover:bg-slate-50">
                                    <td className="border border-black px-1 py-1 text-center">{rIdx + 1}</td>
                                    <td className="border border-black px-2 py-1">{row.name}</td>
                                    <td className="border border-black px-1 py-1 text-center">{row.capacity}</td>
                                    <td className="border border-black px-1 py-1 text-center">{row.life}</td>
                                    <td className="border border-black px-2 py-1 text-right">{fmt(row.totalBaseAmt)}</td>
                                    <td className="border border-black px-2 py-1 text-right">{fmt(row.unitPrice)}</td>
                                    <td className="border border-black px-1 py-1 text-center font-bold">{row.totalQty}</td>
                                    {years.map(y => (
                                        <td key={y} className={`border border-black px-1 py-1 text-center ${row.phasing[y] > 0 ? 'font-bold text-slate-800' : 'text-slate-300'}`}>
                                            {fmtNo(row.phasing[y])}
                                        </td>
                                    ))}
                                </tr>
                            ))}

                            {/* FINANCIAL SUMMARY FOR GROUP (AMOUNT) */}
                            {/* Float Engines */}
                            {group.totals.totalFloat > 0 && (
                                <tr className="bg-slate-50">
                                    <td className="border border-black px-1 py-1"></td>
                                    <td className="border border-black px-2 py-1 text-slate-600">FLOAT ENGINES (Cost)</td>
                                    <td colSpan={2} className="border border-black bg-slate-100"></td>
                                    <td className="border border-black px-2 py-1 text-right text-slate-600">{fmt(group.totals.totalFloat)}</td>
                                    <td colSpan={2} className="border border-black bg-slate-100"></td>
                                    {years.map(y => (
                                        <td key={y} className="border border-black px-1 py-1 text-right text-slate-500 text-[8px]">
                                            {fmt(group.totals.float[y])}
                                        </td>
                                    ))}
                                </tr>
                            )}

                            {/* Contingency */}
                            {group.totals.totalCont > 0 && (
                                <tr className="bg-slate-50">
                                    <td className="border border-black px-1 py-1"></td>
                                    <td className="border border-black px-2 py-1 text-slate-600">CONTINGENCY (Cost)</td>
                                    <td colSpan={2} className="border border-black bg-slate-100"></td>
                                    <td className="border border-black px-2 py-1 text-right text-slate-600">{fmt(group.totals.totalCont)}</td>
                                    <td colSpan={2} className="border border-black bg-slate-100"></td>
                                    {years.map(y => (
                                        <td key={y} className="border border-black px-1 py-1 text-right text-slate-500 text-[8px]">
                                            {fmt(group.totals.cont[y])}
                                        </td>
                                    ))}
                                </tr>
                            )}

                            {/* Group Total Investment */}
                            <tr className="font-bold bg-indigo-50 border-t border-b border-black">
                                <td className="border border-black px-1 py-1"></td>
                                <td className="border border-black px-2 py-1 uppercase" colSpan={3}>TOTAL {group.label} REPLACEMENT INVESTMENT</td>
                                <td className="border border-black px-2 py-1 text-right">{fmt(group.totals.totalGrand)}</td>
                                <td colSpan={2} className="border border-black bg-slate-100"></td>
                                {years.map(y => (
                                    <td key={y} className="border border-black px-1 py-1 text-right text-[8px]">
                                        {fmt(group.totals.grand[y])}
                                    </td>
                                ))}
                            </tr>
                            
                            {/* Spacer */}
                            <tr><td colSpan={7 + years.length} className="h-2 bg-white border-l border-r border-black"></td></tr>
                        </React.Fragment>
                    ))}

                    {/* GLOBAL TOTAL INVESTMENT ROW */}
                    <tr className="bg-slate-800 text-white font-bold border-t-2 border-black">
                        <td className="border border-black px-1 py-1"></td>
                        <td className="border border-black px-2 py-1 uppercase" colSpan={3}>TOTAL REPLACEMENT CAPITAL (Rs. Lakhs)</td>
                        <td className="border border-black px-2 py-1 text-right">{fmt(globalTotalAmount)}</td>
                        <td colSpan={2} className="border border-black bg-slate-700"></td>
                        {years.map(y => (
                            <td key={y} className="border border-black px-1 py-1 text-right text-[8px]">
                                {fmt(globalTotalInvestment[y])}
                            </td>
                        ))}
                    </tr>

                    {/* POPULATION ROW */}
                    <tr className="bg-slate-200 font-bold border-t-2 border-black">
                        <td className="border border-black px-1 py-1"></td>
                        <td className="border border-black px-2 py-1 uppercase" colSpan={5}>TOTAL REPLACEMENT POPULATION (Nos.)</td>
                        <td className="border border-black px-1 py-1 text-center">{totalPopulation}</td>
                        {years.map(y => (
                            <td key={y} className="border border-black px-1 py-1 text-center">
                                {fmtNo(populationPhasing[y])}
                            </td>
                        ))}
                    </tr>

                </tbody>
            </table>
        </div>
    </div>
  );
};
