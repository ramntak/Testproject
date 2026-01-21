
import React, { useMemo } from 'react';
import { CapitalItem, CapitalPurpose, ProjectScalers } from '../types';
import { FileText, Printer } from 'lucide-react';

interface Props {
  items: CapitalItem[];
  structure: Record<string, string[]>;
  project: ProjectScalers;
}

export const AppendixAReport: React.FC<Props> = ({ items, structure, project }) => {
  const reportHorizon = project.modelVectorLife || 25;
  const targetYear = project.targetYear || 4; // Dynamic

  // Years for the first table (1-10)
  const endT1 = Math.min(10, reportHorizon);
  const yearsT1 = Array.from({ length: endT1 }, (_, i) => i + 1);
  
  // Years for the second table (11+)
  const yearsT2 = reportHorizon > 10 
    ? Array.from({ length: reportHorizon - 10 }, (_, i) => i + 11)
    : [];

  // --- Aggregation Logic ---
  const reportData = useMemo(() => {
    let slNo = 1;
    const rows: any[] = [];
    const grandTotal = {
      existingGross: 0,
      existingNet: 0,
      additionalCapital: 0,
      totalCapital: 0,
      uptoTarget: 0,
      beyondTarget: 0,
      phasing: {} as Record<number, number>,
      phasing11Plus: 0, // Aggregate for Table 1 "11 & ONW"
      upto10: 0         // Aggregate for Table 2 "UPTO 10 TH YEAR"
    };

    // Initialize phasing vector for totals
    for (let i = 1; i <= reportHorizon; i++) grandTotal.phasing[i] = 0;

    // Iterate through configured structure to maintain hierarchy
    Object.entries(structure).forEach(([head, subHeads]: [string, string[]]) => {
      
      // 1. Calculate Head Totals (Init accumulators)
      const headStats = {
        existingGross: 0,
        existingNet: 0,
        additionalCapital: 0,
        totalCapital: 0,
        uptoTarget: 0,
        beyondTarget: 0,
        phasing: {} as Record<number, number>,
        phasing11Plus: 0,
        upto10: 0
      };
      for (let i = 1; i <= reportHorizon; i++) headStats.phasing[i] = 0;

      const headItems = items.filter(i => i.capitalHead === head);

      // Prepare Sub-Rows
      const subRows = subHeads.map(subHead => {
        const subItems = headItems.filter(i => i.capitalSubHead === subHead);
        
        const stats = {
          existingGross: 0,
          existingNet: 0,
          additionalCapital: 0,
          uptoTarget: 0,
          beyondTarget: 0,
          phasing: {} as Record<number, number>,
          phasing11Plus: 0,
          upto10: 0
        };
        for (let i = 1; i <= reportHorizon; i++) stats.phasing[i] = 0;

        subItems.forEach(item => {
           // 1. Existing Assets (Yr 0)
           if (item.capitalPurpose === CapitalPurpose.Existing) {
               stats.existingGross += item.grossValue || 0;
               // Net block is Year 0 amount
               const y0 = item.amountVector.find(v => v.year === 0);
               if (y0) stats.existingNet += y0.amount;
           }

           // 2. Additional Capital Phasing (Induction Only - Strictly Exclude Replacements)
           item.amountVector.forEach(vec => {
             if (vec.year === 0) return; 
             
             const val = vec.amount;
             stats.additionalCapital += val;
             
             // Target Split (Col 6 & 7 in Table 1)
             if (vec.year <= targetYear) {
               stats.uptoTarget += val;
             } else {
               stats.beyondTarget += val;
             }

             // Phasing Buckets
             if (vec.year <= reportHorizon) {
               stats.phasing[vec.year] += val;
             }

             // Aggregates for report breaks
             if (vec.year <= 10) {
                 stats.upto10 += val;
             } else {
                 stats.phasing11Plus += val;
             }
           });
        });

        // Add to Head Stats
        headStats.existingGross += stats.existingGross;
        headStats.existingNet += stats.existingNet;
        headStats.additionalCapital += stats.additionalCapital;
        headStats.uptoTarget += stats.uptoTarget;
        headStats.beyondTarget += stats.beyondTarget;
        headStats.phasing11Plus += stats.phasing11Plus;
        headStats.upto10 += stats.upto10;
        
        for (let i = 1; i <= reportHorizon; i++) headStats.phasing[i] += stats.phasing[i];

        return { name: subHead, ...stats, totalCapital: stats.existingNet + stats.additionalCapital };
      });

      headStats.totalCapital = headStats.existingNet + headStats.additionalCapital;
      
      // Filter out 'General' from display sub-rows, but their values are already in headStats
      const displaySubRows = subRows.filter(s => s.name !== 'General');

      // Add Head Row
      rows.push({
        type: 'HEAD',
        sl: slNo++,
        name: head,
        ...headStats,
        subRows: displaySubRows
      });

      // Add to Grand Total
      grandTotal.existingGross += headStats.existingGross;
      grandTotal.existingNet += headStats.existingNet;
      grandTotal.additionalCapital += headStats.additionalCapital;
      grandTotal.totalCapital += headStats.totalCapital;
      grandTotal.uptoTarget += headStats.uptoTarget;
      grandTotal.beyondTarget += headStats.beyondTarget;
      grandTotal.phasing11Plus += headStats.phasing11Plus;
      grandTotal.upto10 += headStats.upto10;
      
      for (let i = 1; i <= reportHorizon; i++) grandTotal.phasing[i] += headStats.phasing[i];
    });

    return { rows, grandTotal };
  }, [items, structure, reportHorizon, targetYear]);

  const { rows, grandTotal } = reportData;

  const formatNumber = (num: number) => {
     if (num === 0) return '-';
     return num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  return (
    <div className="bg-white p-8 min-h-screen font-sans">
       <div className="flex justify-between items-start mb-6 print:hidden">
          <h2 className="text-xs font-bold text-slate-800 flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-600" />
            Appendix-A
          </h2>
          <button 
            onClick={() => window.print()} 
            className="flex items-right gap-2 bg-slate-800 text-white px-4 py-2 rounded-lg hover:bg-slate-700"
          >
            <Printer className="w-4 h-4" /> Print Appendix-A
          </button>
       </div>

       {/* ================= TABLE 1: YEARS 1-10 ================= */}

       <div className="text-center mb-6 uppercase text-slate-900 space-y-1">
          <h1 className="text-xs uppercase text-right mt-2 font-bold">APPENDIX-A</h1>
          <h2 className="text-base font-bold">REVISED PR FOR {project.projectDisplayName || 'PROJECT'}, {project.internalJobNo || 'BCCL'}</h2>
          <h3 className="text-sm font-bold">STATEMENT SHOWING ESTIMATED INITIAL CAPITAL INVESTMENT</h3>
          <h4 className="text-sm font-bold decoration-slice">VARIANT - {project.uuid.slice(0,5)}</h4>
          <p className="text-xs italic lowercase text-right mt-2">(Amount in Rs. Lakhs, Induction Only)</p>
       </div>

       <div className="overflow-x-auto mb-12">
         <table className="w-full text-[10px] md:text-xs border-collapse border border-black font-sans">
            <thead>
               <tr className="bg-slate-100">
                  <th rowSpan={2} className="border border-black px-1 py-2 w-8">SL NO</th>
                  <th rowSpan={2} className="border border-black px-2 py-2 min-w-[150px] text-left">PARTICULARS</th>
                  <th colSpan={2} className="border border-black px-1 py-1">EXISTING CAPITAL (AS ON YR 0)</th>
                  <th rowSpan={2} className="border border-black px-1 py-1 w-20">ADDITIONAL CAPITAL (INDUCTION)</th>
                  <th rowSpan={2} className="border border-black px-1 py-1 w-20">TOTAL PROJECT CAPITAL (INCL. NET BLOCK)</th>
                  <th rowSpan={2} className="border border-black px-1 py-1 w-20">ADDL. INITIAL CAPITAL (UP TO YR {targetYear})</th>
                  <th rowSpan={2} className="border border-black px-1 py-1 w-20">ADDL. INITIAL CAPITAL (BEYOND YR {targetYear})</th>
                  <th colSpan={yearsT1.length + 1} className="border border-black px-1 py-1">PHASING OF INITIAL CAPITAL</th>
               </tr>
               <tr className="bg-slate-100">
                  <th className="border border-black px-1 py-1">GROSS BLOCK</th>
                  <th className="border border-black px-1 py-1">NET BLOCK</th>
                  {yearsT1.map(y => (
                      <th key={y} className="border border-black px-1 py-1 min-w-[50px]">{y}</th>
                  ))}
                  <th className="border border-black px-1 py-1 min-w-[60px]">11 & ONW</th>
               </tr>
            </thead>
            <tbody>
               {rows.map((headRow, idx) => {
                 const hasSubRows = headRow.subRows && headRow.subRows.length > 0;
                 return (
                 <React.Fragment key={`t1-${headRow.name}`}>
                    {/* Head Row */}
                    <tr className="bg-slate-50 font-bold">
                       <td className="border border-black px-1 py-2 text-center">{headRow.sl}</td>
                       <td className="border border-black px-2 py-2">{headRow.name}</td>
                       <td className="border border-black px-1 py-1 text-right">{!hasSubRows ? formatNumber(headRow.existingGross) : ''}</td>
                       <td className="border border-black px-1 py-1 text-right">{!hasSubRows ? formatNumber(headRow.existingNet) : ''}</td>
                       <td className="border border-black px-1 py-1 text-right">{!hasSubRows ? formatNumber(headRow.additionalCapital) : ''}</td>
                       <td className="border border-black px-1 py-1 text-right">{!hasSubRows ? formatNumber(headRow.totalCapital) : ''}</td>
                       <td className="border border-black px-1 py-1 text-right">{!hasSubRows ? formatNumber(headRow.uptoTarget) : ''}</td>
                       <td className="border border-black px-1 py-1 text-right">{!hasSubRows ? formatNumber(headRow.beyondTarget) : ''}</td>
                       {yearsT1.map(y => (
                          <td key={y} className="border border-black px-1 py-1 text-right">{!hasSubRows ? formatNumber(headRow.phasing[y]) : ''}</td>
                       ))}
                       <td className="border border-black px-1 py-1 text-right">{!hasSubRows ? formatNumber(headRow.phasing11Plus) : ''}</td>
                    </tr>
                    {/* Sub Rows */}
                    {headRow.subRows.map((sub: any, sIdx: number) => (
                       <tr key={`t1-${headRow.name}-${sub.name}`} className="hover:bg-yellow-50">
                           <td className="border border-black px-1 py-1 text-center border-t-0 border-b-0"></td>
                           <td className="border border-black px-2 py-1 pl-6 text-slate-600">{headRow.sl}.{sIdx+1} {sub.name}</td>
                           <td className="border border-black px-1 py-1 text-right text-slate-600">{formatNumber(sub.existingGross)}</td>
                           <td className="border border-black px-1 py-1 text-right text-slate-600">{formatNumber(sub.existingNet)}</td>
                           <td className="border border-black px-1 py-1 text-right text-slate-600">{formatNumber(sub.additionalCapital)}</td>
                           <td className="border border-black px-1 py-1 text-right text-slate-600">{formatNumber(sub.totalCapital)}</td>
                           <td className="border border-black px-1 py-1 text-right text-slate-600">{formatNumber(sub.uptoTarget)}</td>
                           <td className="border border-black px-1 py-1 text-right text-slate-600">{formatNumber(sub.beyondTarget)}</td>
                           {yearsT1.map(y => (
                              <td key={y} className="border border-black px-1 py-1 text-right text-slate-600">{formatNumber(sub.phasing[y])}</td>
                           ))}
                           <td className="border border-black px-1 py-1 text-right text-slate-600">{formatNumber(sub.phasing11Plus)}</td>
                       </tr>
                    ))}
                 </React.Fragment>
               )})}
               {/* Grand Total Row */}
               <tr className="bg-slate-200 font-bold border-t-2 border-black">
                   <td className="border border-black px-1 py-2 text-center"></td>
                   <td className="border border-black px-2 py-2">TOTAL</td>
                   <td className="border border-black px-1 py-1 text-right">{formatNumber(grandTotal.existingGross)}</td>
                   <td className="border border-black px-1 py-1 text-right">{formatNumber(grandTotal.existingNet)}</td>
                   <td className="border border-black px-1 py-1 text-right">{formatNumber(grandTotal.additionalCapital)}</td>
                   <td className="border border-black px-1 py-1 text-right">{formatNumber(grandTotal.totalCapital)}</td>
                   <td className="border border-black px-1 py-1 text-right">{formatNumber(grandTotal.uptoTarget)}</td>
                   <td className="border border-black px-1 py-1 text-right">{formatNumber(grandTotal.beyondTarget)}</td>
                   {yearsT1.map(y => (
                      <td key={y} className="border border-black px-1 py-1 text-right">{formatNumber(grandTotal.phasing[y])}</td>
                   ))}
                   <td className="border border-black px-1 py-1 text-right">{formatNumber(grandTotal.phasing11Plus)}</td>
               </tr>
            </tbody>
         </table>
       </div>

       {/* ================= TABLE 2: YEARS 11+ ================= */}
       
       {yearsT2.length > 0 && (
       <div className="break-before-page mt-8 print:mt-4 font-sans">
            <div className="text-center mb-6 uppercase text-slate-900 space-y-1">
                <h1 className="text-xs uppercase text-right mt-2 font-bold">APPENDIX-A(Contd…..)</h1>
                <h2 className="text-base font-bold">REVISED PR FOR {project.projectDisplayName}</h2>
                <h3 className="text-sm font-bold">PHASING OF INITIAL CAPITAL INVESTMENT</h3>
                <p className="text-xs italic lowercase text-right mt-2">(Amount in Rs. Lakhs)</p>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-[10px] md:text-xs border-collapse border border-black font-sans">
                    <thead>
                        <tr className="bg-slate-100">
                            <th rowSpan={2} className="border border-black px-1 py-2 w-8">SL NO</th>
                            <th rowSpan={2} className="border border-black px-2 py-2 min-w-[150px] text-left">PARTICULARS</th>
                            <th rowSpan={2} className="border border-black px-1 py-1 w-20">UPTO 10 TH YEAR</th>
                            <th colSpan={yearsT2.length} className="border border-black px-1 py-1">PHASING OF INITIAL CAPITAL</th>
                            <th rowSpan={2} className="border border-black px-1 py-1 w-20">TOTAL INITIAL CAPITAL</th>
                        </tr>
                        <tr className="bg-slate-100">
                            {yearsT2.map(y => (
                                <th key={y} className="border border-black px-1 py-1 min-w-[40px]">{y}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                         {rows.map((headRow, idx) => {
                            const hasSubRows = headRow.subRows && headRow.subRows.length > 0;
                            return (
                            <React.Fragment key={`t2-${headRow.name}`}>
                                {/* Head Row */}
                                <tr className="bg-slate-50 font-bold">
                                    <td className="border border-black px-1 py-2 text-center">{headRow.sl}</td>
                                    <td className="border border-black px-2 py-2">{headRow.name}</td>
                                    <td className="border border-black px-1 py-1 text-right">{!hasSubRows ? formatNumber(headRow.upto10) : ''}</td>
                                    {yearsT2.map(y => (
                                        <td key={y} className="border border-black px-1 py-1 text-right">{!hasSubRows ? formatNumber(headRow.phasing[y]) : ''}</td>
                                    ))}
                                    <td className="border border-black px-1 py-1 text-right">{!hasSubRows ? formatNumber(headRow.additionalCapital) : ''}</td>
                                </tr>
                                {/* Sub Rows */}
                                {headRow.subRows.map((sub: any, sIdx: number) => (
                                    <tr key={`t2-${headRow.name}-${sub.name}`} className="hover:bg-yellow-50">
                                        <td className="border border-black px-1 py-1 text-center border-t-0 border-b-0"></td>
                                        <td className="border border-black px-2 py-1 pl-6 text-slate-600">{headRow.sl}.{sIdx+1} {sub.name}</td>
                                        <td className="border border-black px-1 py-1 text-right text-slate-600">{formatNumber(sub.upto10)}</td>
                                        {yearsT2.map(y => (
                                            <td key={y} className="border border-black px-1 py-1 text-right text-slate-600">{formatNumber(sub.phasing[y])}</td>
                                        ))}
                                        <td className="border border-black px-1 py-1 text-right text-slate-600">{formatNumber(sub.additionalCapital)}</td>
                                    </tr>
                                ))}
                            </React.Fragment>
                        )})}
                        {/* Grand Total Row */}
                        <tr className="bg-slate-200 font-bold border-t-2 border-black">
                            <td className="border border-black px-1 py-2 text-center"></td>
                            <td className="border border-black px-2 py-2">TOTAL</td>
                            <td className="border border-black px-1 py-1 text-right">{formatNumber(grandTotal.upto10)}</td>
                            {yearsT2.map(y => (
                                <td key={y} className="border border-black px-1 py-1 text-right">{formatNumber(grandTotal.phasing[y])}</td>
                            ))}
                            <td className="border border-black px-1 py-1 text-right">{formatNumber(grandTotal.additionalCapital)}</td>
                        </tr>
                    </tbody>
                </table>
            </div>
       </div>
       )}
    </div>
  );
};
