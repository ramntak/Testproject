import React from 'react';
import { CashFlowRow } from '../types';
import { PROJECT_END_YEAR } from '../constants';

interface FinancialTableProps {
  title: string;
  data: CashFlowRow[];
}

export const FinancialTable: React.FC<FinancialTableProps> = ({ title, data }) => {
  const years = Array.from({ length: PROJECT_END_YEAR }, (_, i) => i + 1);

  return (
    <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden mb-8">
      <div className="bg-slate-50 px-4 py-3 border-b border-slate-200">
        <h3 className="font-semibold text-slate-800">{title}</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs text-right">
          <thead className="bg-slate-100 text-slate-600 font-medium">
            <tr>
              <th className="px-4 py-2 text-left sticky left-0 bg-slate-100 min-w-[150px]">Line Item</th>
              {years.map(y => (
                <th key={y} className="px-2 py-2 min-w-[80px]">Y{y}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.map((row, idx) => (
              <tr key={idx} className={row.isTotal ? "bg-slate-50 font-bold" : "hover:bg-slate-50"}>
                <td className="px-4 py-2 text-left text-slate-700 sticky left-0 bg-white border-r border-slate-100">
                  {row.label}
                </td>
                {years.map(y => (
                  <td key={y} className="px-2 py-2 text-slate-600">
                    {row.values[y]?.toLocaleString(undefined, { maximumFractionDigits: 1 }) || '-'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};