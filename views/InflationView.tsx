
import React, { useState, useEffect } from 'react';
import { ProjectScalers } from '../types';
import { TrendingUp, Save, Info, AlertCircle } from 'lucide-react';

interface Props {
    project: ProjectScalers;
    indexes: string[]; // From Config
    inflationSpecs: Record<string, Record<number, number>>;
    onSave: (specs: Record<string, Record<number, number>>) => void;
}

export const InflationView: React.FC<Props> = ({ project, indexes, inflationSpecs, onSave }) => {
    const horizon = project.modelVectorLife || 25;
    const years = Array.from({ length: horizon }, (_, i) => i + 1);

    // Local state for editing
    const [specs, setSpecs] = useState<Record<string, Record<number, number>>>(inflationSpecs);
    
    // Changed: Track bulk mode per index instead of globally
    const [bulkModes, setBulkModes] = useState<Record<string, boolean>>({});

    // Sync if props change
    useEffect(() => {
        setSpecs(inflationSpecs);
    }, [inflationSpecs]);

    const handleRateChange = (indexName: string, year: number, valStr: string) => {
        const val = parseFloat(valStr);
        if (isNaN(val)) return;

        setSpecs(prev => {
            const indexRates = { ...(prev[indexName] || {}) };
            indexRates[year] = val;
            return { ...prev, [indexName]: indexRates };
        });
    };

    const handleBulkApply = (indexName: string, valStr: string) => {
        const val = parseFloat(valStr);
        if (isNaN(val)) return;
        
        setSpecs(prev => {
            const indexRates: Record<number, number> = {};
            years.forEach(y => indexRates[y] = val);
            return { ...prev, [indexName]: indexRates };
        });
    };

    const toggleBulkMode = (indexName: string) => {
        setBulkModes(prev => ({ ...prev, [indexName]: !prev[indexName] }));
    };

    const saveChanges = () => {
        onSave(specs);
    };

    return (
        <div className="flex flex-col h-full font-sans">
             <div className="flex justify-between items-center mb-6">
                <div>
                    <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                        <TrendingUp className="w-6 h-6 text-indigo-600" /> Inflation Control Center
                    </h2>
                    <p className="text-sm text-slate-500">Define annual escalation rates for each inflation base.</p>
                </div>
                
                <div className="flex items-center gap-4">
                    <button 
                        onClick={saveChanges}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2 rounded-lg text-sm font-bold flex items-center gap-2 shadow-sm transition-colors"
                    >
                        <Save className="w-4 h-4" /> Save Inflation Rates
                    </button>
                </div>
            </div>

            {indexes.length === 0 ? (
                 <div className="p-12 text-center border-2 border-dashed border-slate-300 rounded-xl bg-slate-50 text-slate-400">
                    <AlertCircle className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p className="font-medium">No Inflation Bases Defined</p>
                    <p className="text-sm">Go to the "Structure Config" tab to add inflation indexes (e.g., WPI, CPI).</p>
                </div>
            ) : (
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col overflow-hidden flex-1">
                    <div className="overflow-auto flex-1">
                        <table className="w-full text-xs text-right border-collapse">
                            <thead className="bg-slate-50 text-slate-700 font-bold uppercase sticky top-0 z-10 shadow-sm">
                                <tr>
                                    <th className="p-3 text-left min-w-[150px] border-r border-slate-200 sticky left-0 bg-slate-50 z-20">Inflation Base</th>
                                    <th className="p-3 text-center w-12 border-r border-slate-200 bg-slate-50" title="Bulk Maintenance Mode">Bulk</th>
                                    <th className="p-3 text-center min-w-[100px] border-r border-slate-200 bg-slate-50">Set %</th>
                                    {years.map(y => (
                                        <th key={y} className="p-2 min-w-[60px] border-r border-slate-200">Yr {y}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {indexes.map(idxName => {
                                    const isBulk = !!bulkModes[idxName];
                                    return (
                                    <tr key={idxName} className="hover:bg-slate-50 group">
                                        <td className="p-3 text-left font-bold text-slate-800 border-r border-slate-100 sticky left-0 bg-white group-hover:bg-slate-50 z-10 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]">
                                            {idxName}
                                        </td>
                                        <td className="p-2 text-center border-r border-slate-100 bg-slate-50/10">
                                            <input 
                                                type="checkbox"
                                                checked={isBulk}
                                                onChange={() => toggleBulkMode(idxName)}
                                                className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500 border-gray-300 cursor-pointer"
                                                title="Enable Bulk Mode"
                                            />
                                        </td>
                                        <td className={`p-2 text-center border-r border-slate-100 transition-colors ${isBulk ? 'bg-indigo-50/30' : 'bg-slate-50/30'}`}>
                                            <input 
                                                type="number" 
                                                disabled={!isBulk}
                                                className={`w-16 border rounded px-1 py-1 text-center font-bold focus:ring-2 focus:ring-indigo-500 outline-none transition-colors ${!isBulk ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed' : 'bg-white border-indigo-300 text-indigo-700 shadow-sm'}`}
                                                placeholder="%"
                                                onKeyDown={(e) => {
                                                    if(e.key === 'Enter') handleBulkApply(idxName, (e.target as HTMLInputElement).value);
                                                }}
                                                onBlur={(e) => handleBulkApply(idxName, e.target.value)}
                                            />
                                        </td>
                                        {years.map(y => {
                                            const rate = specs[idxName]?.[y] ?? 0;
                                            return (
                                                <td key={y} className="p-2 border-r border-slate-100">
                                                    <input 
                                                        type="number"
                                                        value={rate}
                                                        disabled={isBulk}
                                                        onChange={(e) => handleRateChange(idxName, y, e.target.value)}
                                                        className={`w-full text-right outline-none bg-transparent border-b border-transparent focus:border-indigo-500 focus:bg-indigo-50 font-mono ${isBulk ? 'text-slate-400 cursor-not-allowed' : (rate > 0 ? 'text-slate-800' : 'text-slate-300')}`}
                                                    />
                                                </td>
                                            );
                                        })}
                                    </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                    <div className="bg-slate-50 border-t border-slate-200 p-4 text-xs text-slate-500 flex gap-2 items-start">
                        <Info className="w-4 h-4 shrink-0 text-indigo-500 mt-0.5" />
                        <div>
                            <p className="font-bold text-slate-700 mb-1">How Inflation Works:</p>
                            <p>Rates entered are <strong>annual escalation percentages</strong>. Capital costs (Real Terms) are multiplied by the cumulative compounding factor of the selected index.</p>
                            <p className="mt-1 mb-2">Example: A 5% rate in Year 1 and 5% in Year 2 results in a Year 2 factor of <code>1.05 * 1.05 = 1.1025</code>.</p>
                            <p className="text-slate-600 bg-white border border-slate-200 inline-block px-2 py-1 rounded">
                                Check <strong>Bulk</strong> to set a uniform rate for all years. Uncheck to edit years individually.
                            </p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
