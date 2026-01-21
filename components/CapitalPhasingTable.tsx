import React, { useMemo } from 'react';
import { CapitalItem } from '../types';
import { PROJECT_END_YEAR } from '../constants';
import { Layers } from 'lucide-react';

interface Props {
  items: CapitalItem[];
}

export const CapitalPhasingTable: React.FC<Props> = ({ items }) => {
  const years = Array.from({ length: PROJECT_END_YEAR }, (_, i) => i + 1);

  // Group by Head and Aggregate
  const groupedData = useMemo(() => {
    const map = new Map<string, Record<number, number>>();
    const grandTotal: Record<number, number> = {};

    // Initialize grand total vector
    years.forEach(y => grandTotal[y] = 0);

    items.forEach(item => {
      // Initialize Head row if not exists
      if (!map.has(item.capitalHead)) {
        const initYears: Record<number, number> = {};
        years.forEach(y => initYears[y] = 0);
        map.set(item.capitalHead, initYears);
      }
      
      const headRow = map.get(item.capitalHead)!;
      
      // Sum vectors
      item.amountVector.forEach(vec => {
        if (vec.year <= PROJECT_END_YEAR) {
          headRow[vec.year] += vec.amount;
          grandTotal[vec.year] += vec.amount;
        }
      });
    });

    return { 
      rows: Array.from(map.entries()).sort((a,b) => a[0].localeCompare(b[0])), 
      grandTotal 
    };
  }, [items]);

  const { rows, grandTotal } = groupedData;

  const getRowTotal = (rowValues: Record<number, number>) => {
    return Object.values(rowValues).reduce((a, b) => a + b, 0);
  };

  const grandRowTotal = getRowTotal(grandTotal);

  // If no data, show nothing or a placeholder? showing nothing is cleaner for "dashboard" feel until data exists
  if (items.length === 0) return null;

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-lg overflow-hidden mt-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="bg-slate-800 text-white px-6 py-4 border-b border-slate-700 flex items-center gap-3">
        <Layers className="w-5 h-5 text-indigo-400" />
        <div>
          <h3 className="font-bold text-lg">Consolidated Capital Phasing Matrix</h3>
          <p className="text-xs text-slate-400 uppercase tracking-wider">Head-wise Annual Summary</p>
        </div>
      </div>
      
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-right border-collapse">
          <thead className="bg-slate-100 text-slate-700 font-bold uppercase text-[11px] tracking-tight">
            <tr>
              <th className="px-6 py-4 text-left min-w-[220px] sticky left-0 bg-slate-100 border-r border-slate-200 z-10 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]">
                Capital Head Group
              </th>
              {years.map(y => (
                <th key={y} className="px-3 py-4 min-w-[100px] border-r border-slate-200/50">
                  Year {y}
                </th>
              ))}
              <th className="px-4 py-4 min-w-[140px] bg-slate-200 text-slate-900 border-l border-slate-300">
                Total
              </th>
            </tr>
          </thead>
          
          <tbody className="divide-y divide-slate-100">
            {rows.map(([head, values]) => {
               const rowTotal = getRowTotal(values);
               if (rowTotal === 0) return null; // Optional: Hide heads with 0 total
               
               return (
                <tr key={head} className="hover:bg-blue-50/30 transition-colors group">
                  <td className="px-6 py-3 text-left font-semibold text-slate-800 sticky left-0 bg-white group-hover:bg-blue-50/30 border-r border-slate-100 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]">
                    {head}
                  </td>
                  {years.map(y => (
                    <td key={y} className={`px-3 py-3 font-mono text-slate-600 border-r border-slate-100 ${values[y] > 0 ? 'font-medium text-slate-800' : 'text-slate-300'}`}>
                      {values[y] > 0 ? values[y].toLocaleString(undefined, { maximumFractionDigits: 0 }) : '-'}
                    </td>
                  ))}
                  <td className="px-4 py-3 font-bold text-indigo-900 bg-slate-50 border-l border-slate-200">
                    {rowTotal.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                  </td>
                </tr>
               );
            })}
          </tbody>

          <tfoot className="bg-slate-900 text-white font-bold border-t-4 border-double border-slate-600">
            <tr>
              <td className="px-6 py-4 text-left sticky left-0 bg-slate-900 border-r border-slate-700 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.5)]">
                GRAND TOTAL
              </td>
              {years.map(y => (
                <td key={y} className={`px-3 py-4 font-mono border-r border-slate-700 ${grandTotal[y] > 0 ? 'text-emerald-400' : 'text-slate-600'}`}>
                  {grandTotal[y] > 0 ? grandTotal[y].toLocaleString(undefined, { maximumFractionDigits: 0 }) : '-'}
                </td>
              ))}
              <td className="px-4 py-4 bg-slate-800 border-l border-slate-600 text-white text-base">
                {grandRowTotal.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
      
      <div className="bg-slate-50 px-6 py-3 border-t border-slate-200 text-xs text-slate-500 flex justify-between">
         <span>* Amounts in Project Currency</span>
         <span>Generated: {new Date().toLocaleDateString()}</span>
      </div>
    </div>
  );
};