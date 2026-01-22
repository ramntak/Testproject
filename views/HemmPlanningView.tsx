import React, { useState, useMemo } from 'react';
import { CapitalItem, ProjectScalers, HemmPlanningData, HemmResults, YearValue } from '../types';
import { HemmPlanningPanel } from '../components/HemmPlanningPanel';
import { calculateHemmDynamics } from '../services/hemmLogic';
import { Truck, X, Edit3, AlertCircle, Settings2, Info, RefreshCw } from 'lucide-react';

interface Props {
    items: CapitalItem[];
    project: ProjectScalers;
    floatEnginePercent?: number; 
    onUpdateItem: (item: CapitalItem) => void;
}

type Tab = 'PM SCHEDULE' | 'POPULATION';

export const HemmPlanningView: React.FC<Props> = ({ items, project, onUpdateItem }) => {
    const [activeTab, setActiveTab] = useState<Tab>('PM SCHEDULE');
    const [editingItem, setEditingItem] = useState<CapitalItem | null>(null);
    
    const horizon = project.modelVectorLife || 25;
    const years = Array.from({ length: horizon }, (_, i) => i + 1);

    // Filter relevant items (HEMM or Vehicles)
    const pmItems = useMemo(() => items.filter(i => {
        const type = (i.registrySnapshot?.type || '').toUpperCase();
        const subHead = (i.capitalSubHead || '').toUpperCase();
        const nature = (i.capitalNature || '').toUpperCase();
        const head = (i.capitalHead || '').toUpperCase();

        // STRICT HEMM CHECK: Must be type HEMM or SubHead 'HEMM'. 
        // Crucially, exclude 'Other Than HEMM' if it accidentally matches 'HEMM'
        const isHEMM = type === 'HEMM' || (subHead.includes('HEMM') && !subHead.includes('OTHER'));
        
        // VEHICLE CHECK: Explicit Vehicle types or naming conventions
        const isVehicle = 
            type === 'LMV' || 
            type === 'HMV' || 
            nature === 'VEHICLE' || 
            head === 'VEHICLES' || 
            subHead.includes('VEHICLE');

        return isHEMM || isVehicle;
    }), [items]);

    const handlePlannerSave = (planData: HemmPlanningData, results: HemmResults) => {
        if (!editingItem || !editingItem.registrySnapshot) return;
        
        const reg = editingItem.registrySnapshot;
        
        const createReplacementVector = (quantities: Record<number, number>) => {
            const unitBasePrice = reg.basePrice || 0;
            const gstRate = reg.gst / 100;
            const cRate = (reg.contingencyPercent || 0) / 100;

            const vector: YearValue[] = years.map(y => {
                const qty = quantities[y] || 0;
                const baseAmountAbs = qty * unitBasePrice;
                // Using 12.5% as a standard float engine factor if not specified
                const floatAmountAbs = reg.floatEnginesRequired ? baseAmountAbs * 0.125 : 0; 
                const taxableBaseAbs = baseAmountAbs + floatAmountAbs;
                const contingencyAmountAbs = taxableBaseAbs * cRate;
                const taxableAmountAbs = taxableBaseAbs + contingencyAmountAbs;
                const gstAmountAbs = taxableAmountAbs * gstRate;
                const totalAmountAbs = taxableAmountAbs + gstAmountAbs;

                return {
                    year: y,
                    amount: totalAmountAbs / 100000, 
                    quantity: qty,
                    baseAmount: baseAmountAbs / 100000,
                    floatAmount: floatAmountAbs / 100000,
                    contingencyAmount: contingencyAmountAbs / 100000,
                    taxableAmount: taxableAmountAbs / 100000,
                    gstAmount: gstAmountAbs / 100000
                };
            });
            // Ensure year 0 exists for consistency
            vector.unshift({ 
                year: 0, amount: 0, quantity: 0, baseAmount: 0, floatAmount: 0, 
                contingencyAmount: 0, taxableAmount: 0, gstAmount: 0 
            });
            return vector;
        };

        const updatedItem: CapitalItem = {
            ...editingItem,
            hemmPlanning: planData,
            hemmResults: results,
            replacementVector: createReplacementVector(results.replacements)
        };

        onUpdateItem(updatedItem);
        setEditingItem(null); 
    };

    return (
        <div className="flex flex-col gap-6 font-sans">
            <div className="flex justify-between items-center bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                <div className="flex items-center gap-4">
                    <div className="bg-slate-900 p-3 rounded-xl text-indigo-400 shadow-inner">
                        <Truck className="w-7 h-7" />
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold text-slate-900 tracking-tight">HEMM & Vehicle Fleet Dynamics</h2>
                        <p className="text-xs text-slate-500 font-medium">Lifecycle forecasting engine for machine population and phased replacement.</p>
                    </div>
                </div>
                
                <div className="flex items-center gap-4">
                    <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
                        {(['PM SCHEDULE', 'POPULATION'] as Tab[]).map((t) => (
                            <button
                                key={t}
                                onClick={() => setActiveTab(t)}
                                className={`px-5 py-2 rounded-lg text-xs font-bold transition-all uppercase tracking-wider ${activeTab === t ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                            >
                                {t}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-xs text-right border-collapse font-sans">
                        <thead className="bg-slate-50 text-slate-600 font-bold uppercase text-[10px] border-b border-slate-200 tracking-widest">
                            <tr>
                                <th className="p-4 text-left sticky left-0 bg-slate-50 z-10 border-r border-slate-200 min-w-[260px]">Equipment Fleet Description</th>
                                <th className="p-4 text-center border-r border-slate-200 w-20">Life (Y)</th>
                                {years.map(y => <th key={y} className="p-2 border-r border-slate-200 min-w-[80px]">Year {y}</th>)}
                                <th className="p-4 text-center sticky right-0 bg-slate-50 z-10 border-l border-slate-200">Editor</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {pmItems.map(item => {
                                // Real-time calculation for display purposes if no results are stored
                                const inductions: Record<number, number> = {};
                                item.amountVector.forEach(v => { if(v.year > 0 && v.quantity) inductions[v.year] = v.quantity; });
                                
                                // Safely calculate only if registrySnapshot exists
                                const liveResults = (item.registrySnapshot) 
                                    ? (item.hemmResults || calculateHemmDynamics({
                                        initialQuantities: inductions,
                                        replacementMode: 'AUTO',
                                        manualReplacements: {},
                                        populationMode: 'AUTO',
                                        manualPopulation: {}
                                    }, item.registrySnapshot, horizon))
                                    : {
                                        population: {},
                                        initialAdditions: {},
                                        replacements: {},
                                        totalAdditions: {},
                                        initialOutflow: {},
                                        replacementOutflow: {},
                                        totalOutflow: {}
                                    };
                                
                                return (
                                    <tr key={item.id} className="hover:bg-slate-50 group transition-colors">
                                        <td className="p-4 text-left sticky left-0 bg-white group-hover:bg-slate-50 z-10 border-r border-slate-100 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]">
                                            <div className="font-bold text-slate-800 text-sm">{item.name || item.capitalSubNature}</div>
                                            <div className="text-[10px] text-slate-400 font-mono mt-1 bg-slate-100 px-1.5 py-0.5 rounded w-fit">{item.registrySnapshot?.code || 'MANUAL_ENTRY'}</div>
                                        </td>
                                        <td className="p-4 text-center border-r border-slate-100 text-slate-600 font-mono font-bold">{item.registrySnapshot?.life || item.life || '-'}</td>
                                        
                                        {years.map(y => {
                                            let displayVal: string | number = '-';
                                            let isPositive = false;
                                            
                                            // Only show data if calculation was possible (registrySnapshot exists)
                                            if (item.registrySnapshot) {
                                                if (activeTab === 'PM SCHEDULE') {
                                                    const val = liveResults.totalAdditions[y] || 0;
                                                    if (val > 0) { displayVal = val; isPositive = true; }
                                                } else if (activeTab === 'POPULATION') {
                                                    const val = liveResults.population[y] || 0;
                                                    if (val > 0) { displayVal = val; isPositive = true; }
                                                }
                                            } else {
                                                // Manual Item - Show N/A
                                                displayVal = '.';
                                            }

                                            return (
                                                <td key={y} className={`p-2 border-r border-slate-100 font-mono text-[11px] ${isPositive ? 'text-indigo-600 font-bold bg-indigo-50/20' : 'text-slate-300'}`}>
                                                    {displayVal}
                                                </td>
                                            );
                                        })}
                                        
                                        <td className="p-4 text-center sticky right-0 bg-white group-hover:bg-slate-50 z-10 border-l border-slate-100 shadow-[-2px_0_5px_-2px_rgba(0,0,0,0.05)]">
                                            {item.registrySnapshot ? (
                                                <button 
                                                    onClick={() => setEditingItem(item)}
                                                    className={`p-2 rounded-xl transition-all border ${item.hemmResults ? 'text-indigo-600 bg-white border-indigo-100 hover:bg-indigo-600 hover:text-white' : 'text-emerald-600 bg-emerald-50 border-emerald-200 hover:bg-emerald-600 hover:text-white shadow-sm'}`}
                                                    title={item.hemmResults ? "Edit Lifecycle" : "Setup Lifecycle"}
                                                >
                                                    {item.hemmResults ? <Settings2 className="w-5 h-5" /> : <RefreshCw className="w-5 h-5" />}
                                                </button>
                                            ) : (
                                                <span title="Manual Item (No Registry Link)" className="text-slate-300 cursor-not-allowed">
                                                    <AlertCircle className="w-5 h-5" />
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                            {pmItems.length === 0 && (
                                <tr>
                                    <td colSpan={years.length + 3} className="py-24 text-center text-slate-400 bg-slate-50/10">
                                        <AlertCircle className="w-14 h-14 mx-auto mb-4 opacity-10" />
                                        <p className="text-sm font-bold tracking-tight">No Fleet Assets detected.</p>
                                        <p className="text-xs mt-1">Ensure items are categorized as 'HEMM' or 'Vehicle' or linked to Registry.</p>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {editingItem && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4 sm:p-8 animate-in fade-in zoom-in-95 duration-200">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-7xl max-h-[92vh] flex flex-col overflow-hidden">
                        <div className="flex justify-between items-center px-6 py-4 bg-slate-900 text-white border-b border-white/10">
                            <h3 className="font-bold text-lg flex items-center gap-3">
                                <Truck className="w-6 h-6 text-indigo-400" /> 
                                Fleet Lifecycle Dynamics: <span className="text-indigo-300 font-mono font-normal bg-white/5 px-2 py-0.5 rounded">{editingItem.name}</span>
                            </h3>
                            <button onClick={() => setEditingItem(null)} className="p-2 hover:bg-white/10 rounded-full transition-colors text-slate-400 hover:text-white">
                                <X className="w-7 h-7" />
                            </button>
                        </div>
                        <div className="flex-1 overflow-auto p-8 bg-slate-50/20">
                            {editingItem.registrySnapshot ? (
                                <HemmPlanningPanel 
                                    registryItem={editingItem.registrySnapshot} 
                                    project={project} 
                                    initialData={editingItem.hemmPlanning}
                                    inductionVector={editingItem.amountVector}
                                    onSave={handlePlannerSave} 
                                />
                            ) : (
                                <div className="flex flex-col items-center justify-center h-96 text-slate-400 bg-white rounded-2xl border-2 border-dashed border-slate-200">
                                    <AlertCircle className="w-20 h-20 mb-4 opacity-10 text-red-500" />
                                    <p className="text-xl font-bold text-slate-700">Registry Snapshot Missing</p>
                                    <p className="text-sm mt-2">Please link this capital item to an asset from the master registry first.</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};