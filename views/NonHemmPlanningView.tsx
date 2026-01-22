import React, { useMemo, useState } from 'react';
import { CapitalItem, ProjectScalers, YearValue } from '../types';
import { RefreshCw, Calculator, Layers, Play, AlertCircle, ChevronDown, ChevronRight, Lock, Unlock, ArrowRight } from 'lucide-react';

interface Props {
    items: CapitalItem[];
    project: ProjectScalers;
    onUpdateItem: (item: CapitalItem) => void;
}

export const NonHemmPlanningView: React.FC<Props> = ({ items, project, onUpdateItem }) => {
    const modelLife = project.modelVectorLife || 25;
    const years = Array.from({ length: modelLife }, (_, i) => i + 1);
    
    // State to track expanded rows
    const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

    const toggleExpand = (id: string) => {
        const newSet = new Set(expandedIds);
        if (newSet.has(id)) newSet.delete(id);
        else newSet.add(id);
        setExpandedIds(newSet);
    };

    // 1. Filter Eligible Items: Replacement Allowed AND NOT HEMM/Vehicle
    const eligibleItems = useMemo(() => {
        return items.filter(i => {
            if (!i.replacementAllowed) return false;
            
            const type = (i.registrySnapshot?.type || '').toUpperCase();
            const subHead = (i.capitalSubHead || '').toUpperCase();
            const nature = (i.capitalNature || '').toUpperCase();
            const head = (i.capitalHead || '').toUpperCase();

            // Logic to exclude items handled by HEMM planner
            const isHEMM = type === 'HEMM' || (subHead.includes('HEMM') && !subHead.includes('OTHER'));
            const isVehicle = 
                type === 'LMV' || 
                type === 'HMV' || 
                nature === 'VEHICLE' || 
                head === 'VEHICLES' || 
                subHead.includes('VEHICLE');

            return !(isHEMM || isVehicle);
        });
    }, [items]);

    // 2. Grouping Logic (Presentation Settings: Head -> SubHead)
    const groupedItems = useMemo(() => {
        const groups: Record<string, Record<string, CapitalItem[]>> = {};
        
        eligibleItems.forEach(item => {
            const head = item.capitalHead || 'Unclassified';
            const subHead = item.capitalSubHead || 'General';
            
            if (!groups[head]) groups[head] = {};
            if (!groups[head][subHead]) groups[head][subHead] = [];
            
            groups[head][subHead].push(item);
        });
        
        return groups;
    }, [eligibleItems]);

    // 3. Calculation Engine
    const calculateReplacement = (item: CapitalItem): YearValue[] => {
        const life = item.life;
        if (!life || life <= 0) return item.replacementVector || [];

        const replacements: YearValue[] = [];
        for (let i = 0; i <= modelLife; i++) {
            replacements.push({ 
                year: i, amount: 0, quantity: 0, 
                baseAmount: 0, gstAmount: 0, taxableAmount: 0, floatAmount: 0, contingencyAmount: 0 
            });
        }

        item.amountVector.forEach(v => {
            if (v.year <= 0 || v.amount <= 0.001) return;

            let nextYear = v.year + life;
            while (nextYear <= modelLife) {
                const target = replacements[nextYear];
                target.amount += v.amount;
                target.baseAmount = (target.baseAmount || 0) + (v.baseAmount || 0);
                target.gstAmount = (target.gstAmount || 0) + (v.gstAmount || 0);
                target.taxableAmount = (target.taxableAmount || 0) + (v.taxableAmount || 0);
                target.floatAmount = (target.floatAmount || 0) + (v.floatAmount || 0);
                target.contingencyAmount = (target.contingencyAmount || 0) + (v.contingencyAmount || 0);
                if (v.quantity) target.quantity = (target.quantity || 0) + v.quantity;

                nextYear += life;
            }
        });

        return replacements;
    };

    // --- ACTIONS ---

    const handleModeToggle = (item: CapitalItem) => {
        const newMode = item.replacementMode === 'MANUAL' ? 'AUTO' : 'MANUAL';
        let updates: Partial<CapitalItem> = { replacementMode: newMode };
        
        if (newMode === 'AUTO') {
            // Recalculate immediately when switching to Auto
            updates.replacementVector = calculateReplacement(item);
        }
        
        onUpdateItem({ ...item, ...updates });
    };

    const handleCalculate = (item: CapitalItem) => {
        if (item.replacementMode === 'MANUAL') {
            if (!confirm('Item is in Manual Mode. Recalculating will overwrite your manual entries. Continue?')) return;
            // Switch to Auto if user forces calculation
            handleModeToggle(item);
        } else {
            const newVector = calculateReplacement(item);
            onUpdateItem({ ...item, replacementVector: newVector });
        }
    };

    const handleManualChange = (item: CapitalItem, year: number, valStr: string) => {
        const val = parseFloat(valStr) || 0;
        let newVector = [...(item.replacementVector || [])];
        
        // Ensure vector has slots up to modelLife
        if (newVector.length <= modelLife) {
             for(let i=0; i<=modelLife; i++) {
                 if(!newVector.find(v => v.year === i)) {
                     newVector.push({ year: i, amount: 0 });
                 }
             }
             newVector.sort((a,b) => a.year - b.year);
        }

        // Update specific year
        // In manual mode, we assume user enters Total Amount (GST Inclusive).
        // Back-calculate components based on item's GST Rate.
        const gstRate = (item.gstRate || 0) / 100;
        const baseAmount = val / (1 + gstRate);
        const gstAmount = val - baseAmount;

        newVector = newVector.map(v => {
            if (v.year === year) {
                return {
                    ...v,
                    amount: val,
                    baseAmount: baseAmount,
                    gstAmount: gstAmount,
                    taxableAmount: baseAmount, // Simplified manual entry assumes Base = Taxable
                    floatAmount: 0,
                    contingencyAmount: 0,
                    quantity: undefined // Manual entry usually value based for Non-HEMM
                };
            }
            return v;
        });

        onUpdateItem({ ...item, replacementVector: newVector });
    };

    const handleBulkCalculate = () => {
        if (!confirm('This will recalculate replacement vectors for ALL eligible items currently in AUTO mode. Manual items will be skipped. Continue?')) return;
        
        let count = 0;
        eligibleItems.forEach(item => {
            if (item.replacementMode !== 'MANUAL') {
                const newVector = calculateReplacement(item);
                onUpdateItem({ ...item, replacementVector: newVector });
                count++;
            }
        });
        alert(`Recalculated ${count} items.`);
    };

    const fmt = (n: number | undefined) => (n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    return (
        <div className="flex flex-col h-full bg-slate-50 font-sans">
            {/* Header */}
            <div className="flex justify-between items-center mb-6 bg-white p-6 border-b border-slate-200">
                <div>
                    <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                        <RefreshCw className="w-6 h-6 text-indigo-600" />
                        Non-HEMM Replacement Engine
                    </h2>
                    <p className="text-sm text-slate-500">
                        Lifecycle planning for P&M, Civil, and other static assets.
                    </p>
                </div>
                <button 
                    onClick={handleBulkCalculate}
                    className="bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 rounded-lg text-sm font-bold flex items-center gap-2 shadow-lg transition-all"
                >
                    <Play className="w-4 h-4" /> Run Auto Calc
                </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-auto p-6">
                {Object.keys(groupedItems).length === 0 ? (
                    <div className="p-12 text-center border-2 border-dashed border-slate-300 rounded-xl bg-white text-slate-400">
                        <AlertCircle className="w-12 h-12 mx-auto mb-4 opacity-50" />
                        <p className="font-medium">No Eligible Items Found</p>
                        <p className="text-sm">Ensure items have "Replacement Allowed" checked and are not classified as HEMM or Vehicles.</p>
                    </div>
                ) : (
                    <div className="space-y-8">
                        {Object.entries(groupedItems).sort().map(([head, subGroups]) => (
                            <div key={head} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                                <div className="bg-slate-100 px-6 py-3 border-b border-slate-200 flex items-center gap-2">
                                    <Layers className="w-5 h-5 text-slate-500" />
                                    <h3 className="font-bold text-slate-800 uppercase tracking-wide text-sm">{head}</h3>
                                </div>
                                
                                {Object.entries(subGroups).sort().map(([subHead, groupItems]) => (
                                    <div key={subHead} className="border-b border-slate-100 last:border-0">
                                        <div className="bg-slate-50/50 px-6 py-2 border-b border-slate-100">
                                            <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider">{subHead}</span>
                                        </div>
                                        <table className="w-full text-sm text-left">
                                            <thead className="bg-white text-slate-500 text-xs uppercase font-semibold">
                                                <tr>
                                                    <th className="px-6 py-3 w-[35%]">Particulars (Group / Name)</th>
                                                    <th className="px-4 py-3 text-center w-[10%]">Life (Yrs)</th>
                                                    <th className="px-4 py-3 text-right w-[15%]">Initial Cost</th>
                                                    <th className="px-4 py-3 text-right w-[15%]">Repl. Cost</th>
                                                    <th className="px-4 py-3 text-center w-[10%]">Mode</th>
                                                    <th className="px-4 py-3 text-right w-[15%]">Action</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-50">
                                                {groupItems.map(item => {
                                                    const initialTotal = item.amountVector.reduce((acc, v) => acc + (v.year > 0 ? v.amount : 0), 0);
                                                    const replTotal = item.replacementVector ? item.replacementVector.reduce((acc, v) => acc + (v.year > 0 ? v.amount : 0), 0) : 0;
                                                    const hasReplacement = replTotal > 0;
                                                    const isExpanded = expandedIds.has(item.id);
                                                    const isManual = item.replacementMode === 'MANUAL';
                                                    
                                                    const displayName = item.capitalGroup || item.name || item.capitalSubNature;

                                                    return (
                                                        <React.Fragment key={item.id}>
                                                            <tr className={`transition-colors ${isExpanded ? 'bg-indigo-50/30' : 'hover:bg-slate-50'}`}>
                                                                <td className="px-6 py-3 font-medium text-slate-700">
                                                                    <div className="flex items-center gap-2">
                                                                        <button 
                                                                            onClick={() => toggleExpand(item.id)}
                                                                            className="p-1 rounded hover:bg-slate-200 text-slate-400"
                                                                        >
                                                                            {isExpanded ? <ChevronDown className="w-4 h-4"/> : <ChevronRight className="w-4 h-4"/>}
                                                                        </button>
                                                                        <div>
                                                                            {displayName}
                                                                            {item.name && item.name !== displayName && <div className="text-xs text-slate-400 font-normal">{item.name}</div>}
                                                                        </div>
                                                                    </div>
                                                                </td>
                                                                <td className="px-4 py-3 text-center font-mono text-slate-600">{item.life}</td>
                                                                <td className="px-4 py-3 text-right font-mono text-slate-600">{fmt(initialTotal)}</td>
                                                                <td className={`px-4 py-3 text-right font-mono font-bold ${hasReplacement ? 'text-emerald-600' : 'text-slate-300'}`}>
                                                                    {fmt(replTotal)}
                                                                </td>
                                                                <td className="px-4 py-3 text-center">
                                                                    <div className="flex items-center justify-center bg-slate-100 rounded-lg p-0.5 border border-slate-200 w-fit mx-auto">
                                                                        <button 
                                                                            onClick={() => handleModeToggle(item)}
                                                                            className={`px-2 py-0.5 text-[10px] font-bold rounded-md transition-all ${!isManual ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
                                                                        >
                                                                            AUTO
                                                                        </button>
                                                                        <button 
                                                                            onClick={() => handleModeToggle(item)}
                                                                            className={`px-2 py-0.5 text-[10px] font-bold rounded-md transition-all ${isManual ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
                                                                        >
                                                                            MAN
                                                                        </button>
                                                                    </div>
                                                                </td>
                                                                <td className="px-4 py-3 text-right">
                                                                    <div className="flex justify-end gap-2">
                                                                        {!isManual && (
                                                                            <button 
                                                                                onClick={() => handleCalculate(item)}
                                                                                className="text-xs bg-white border border-slate-200 hover:border-indigo-300 hover:text-indigo-600 px-3 py-1.5 rounded-md shadow-sm transition-all flex items-center gap-1"
                                                                                title="Force Recalculate"
                                                                            >
                                                                                <Calculator className="w-3 h-3" /> Calc
                                                                            </button>
                                                                        )}
                                                                        <button 
                                                                            onClick={() => toggleExpand(item.id)}
                                                                            className="text-xs text-indigo-600 hover:bg-indigo-50 px-3 py-1.5 rounded-md font-medium"
                                                                        >
                                                                            {isExpanded ? 'Close Schedule' : 'View Schedule'}
                                                                        </button>
                                                                    </div>
                                                                </td>
                                                            </tr>
                                                            {isExpanded && (
                                                                <tr className="bg-indigo-50/10 border-b border-indigo-100">
                                                                    <td colSpan={6} className="px-6 py-4">
                                                                        <div className="flex items-center gap-4 mb-3">
                                                                            <span className="text-xs font-bold uppercase text-slate-500 flex items-center gap-1">
                                                                                <ArrowRight className="w-3 h-3" /> 
                                                                                Replacement Schedule 
                                                                                {isManual ? <span className="text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded ml-2 border border-indigo-200">Manual Entry Mode</span> : <span className="text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded ml-2 border border-emerald-200 flex items-center gap-1"><Lock className="w-3 h-3"/> Auto-Calculated</span>}
                                                                            </span>
                                                                        </div>
                                                                        <div className="overflow-x-auto pb-2">
                                                                            <div className="flex gap-2">
                                                                                {years.map(y => {
                                                                                    const vec = item.replacementVector?.find(v => v.year === y);
                                                                                    const val = vec?.amount || 0;
                                                                                    return (
                                                                                        <div key={y} className="min-w-[80px] flex-shrink-0">
                                                                                            <div className="text-[10px] text-center font-bold text-slate-400 uppercase mb-1">Yr {y}</div>
                                                                                            <input 
                                                                                                type="number" 
                                                                                                value={val > 0 || isManual ? val : ''}
                                                                                                placeholder="-"
                                                                                                disabled={!isManual}
                                                                                                onChange={(e) => handleManualChange(item, y, e.target.value)}
                                                                                                className={`w-full text-right p-1.5 text-xs font-mono border rounded ${isManual ? 'bg-white border-indigo-300 focus:ring-2 focus:ring-indigo-500' : 'bg-slate-100 border-slate-200 text-slate-500 cursor-not-allowed'}`}
                                                                                            />
                                                                                        </div>
                                                                                    );
                                                                                })}
                                                                            </div>
                                                                        </div>
                                                                    </td>
                                                                </tr>
                                                            )}
                                                        </React.Fragment>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    </div>
                                ))}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};