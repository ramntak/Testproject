
import React, { useEffect, useState, useMemo } from 'react';
import { HemmPlanningData, HEMMRegistryItem, ProjectScalers, HemmResults, YearValue } from '../types';
import { calculateHemmDynamics } from '../services/hemmLogic';
import { TrendingUp, Save, RefreshCw, Calculator, Lock, Info, Settings2, Users } from 'lucide-react';

interface Props {
    registryItem: HEMMRegistryItem;
    project: ProjectScalers;
    initialData?: HemmPlanningData;
    inductionVector: YearValue[];
    onSave: (data: HemmPlanningData, results: HemmResults) => void;
}

const DEFAULT_PLANNING: HemmPlanningData = {
    initialQuantities: {},
    replacementMode: 'AUTO',
    manualReplacements: {},
    populationMode: 'AUTO',
    manualPopulation: {}
};

export const HemmPlanningPanel: React.FC<Props> = ({ registryItem, project, initialData, inductionVector, onSave }) => {
    const horizon = project.modelVectorLife ;
    const years = Array.from({ length: horizon }, (_, i) => i + 1);

    const initialInductions = useMemo(() => {
        const record: Record<number, number> = {};
        inductionVector.forEach(v => {
            if (v.year > 0 && v.quantity && v.quantity > 0) {
                record[v.year] = v.quantity;
            }
        });
        return record;
    }, [inductionVector]);

    const [planning, setPlanning] = useState<HemmPlanningData>(() => ({
        ...(initialData || DEFAULT_PLANNING),
        initialQuantities: initialInductions
    }));

    const [results, setResults] = useState<HemmResults | null>(null);

    useEffect(() => {
        const res = calculateHemmDynamics({
            ...planning,
            initialQuantities: initialInductions
        }, registryItem, horizon);
        setResults(res);
    }, [planning, initialInductions, registryItem, horizon]);

    const handleSave = () => {
        if (results) {
            onSave({ ...planning, initialQuantities: initialInductions, planningHorizon: horizon }, results);
        }
    };

    const toggleMode = (key: 'replacementMode' | 'populationMode', mode: 'AUTO' | 'MANUAL') => {
        setPlanning(prev => {
            const next = { ...prev, [key]: mode };
            if (mode === 'MANUAL' && results) {
                const targetMap = key === 'replacementMode' ? 'manualReplacements' : 'manualPopulation';
                const sourceData: Record<number, number> = key === 'replacementMode' ? results.replacements : results.population;
                
                // Explicit cast to handle potential type inference issues
                const currentManualMap = (prev[targetMap] as Record<number, number>) || {};
                const newManualMap = { ...currentManualMap };
                
                Object.entries(sourceData).forEach(([yStr, val]) => {
                    const y = Number(yStr);
                    // Explicitly cast val to number to satisfy TypeScript
                    if (newManualMap[y] === undefined) newManualMap[y] = val as number;
                });
                return { ...next, [targetMap]: newManualMap };
            }
            return next;
        });
    };

    const updateMap = (mapName: keyof HemmPlanningData, year: number, valStr: string) => {
        const val = valStr === '' ? undefined : parseFloat(valStr);
        setPlanning(prev => {
            const currentMap = (prev[mapName] as Record<number, number>) || {};
            const newMap = { ...currentMap };
            if (val === undefined) delete newMap[year]; else newMap[year] = val;
            return { ...prev, [mapName]: newMap };
        });
    };

    if (!results) return <div className="p-8 text-center text-slate-400 italic">Initializing calculations...</div>;

    const inputClass = "w-full text-right bg-white focus:bg-indigo-50/50 outline-none p-1 rounded font-mono font-bold text-slate-800 border border-slate-200 focus:border-indigo-400 text-xs";
    const modeBtnClass = (active: boolean) => `px-2 py-0.5 rounded text-[10px] font-bold transition-all ${active ? 'bg-indigo-600 text-white shadow-sm' : 'bg-slate-200 text-slate-500 hover:bg-slate-300'}`;

    return (
        <div className="flex flex-col h-full bg-slate-50/30 space-y-6 font-sans">
            {/* Asset Header Info */}
            <div className="bg-white p-4 border border-slate-200 rounded-xl shadow-sm flex justify-between items-center">
                <div className="flex items-center gap-8">
                    <div className="flex flex-col">
                        <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Asset Configuration</span>
                        <span className="font-bold text-slate-900">{registryItem.name} <span className="text-indigo-600 font-mono text-xs ml-2">[{registryItem.code}]</span></span>
                    </div>
                    <div className="flex flex-col">
                        <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Operating Life</span>
                        <span className="font-bold text-slate-700">{registryItem.life} Years</span>
                    </div>
                    <div className="flex flex-col">
                        <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Replacement Cycle</span>
                        <span className="font-bold text-emerald-600">Infinite Cycle (SLM)</span>
                    </div>
                </div>
                <button 
                    onClick={handleSave} 
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-lg shadow-md hover:shadow-indigo-200 text-sm font-bold flex items-center gap-2 transition-all"
                >
                    <Save className="w-4 h-4" /> Finalize Lifecycle Model
                </button>
            </div>

            {/* Combined Planning Matrix */}
            <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden flex flex-col">
                <div className="px-4 py-3 bg-slate-900 text-white flex justify-between items-center">
                    <div className="flex items-center gap-2 font-bold text-sm tracking-tight">
                        <Settings2 className="w-4 h-4 text-indigo-400" />
                        UNIFIED LIFECYCLE PLANNING MATRIX (QUANTITY)
                    </div>
                    <div className="text-[10px] font-medium text-slate-400 uppercase tracking-widest">Projection Horizon: {horizon} Years</div>
                </div>
                
                <div className="overflow-x-auto">
                    <table className="w-full text-xs border-collapse">
                        <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px]">
                            <tr>
                                <th className="p-3 text-left border-r border-slate-200 sticky left-0 bg-slate-50 z-20 w-56">Planning Row</th>
                                <th className="p-3 text-center border-r border-slate-200 w-24">Logic Mode</th>
                                {years.map(y => <th key={y} className="p-2 border-r border-slate-200 min-w-[70px]">Yr {y}</th>)}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {/* ROW 1: INDUCTION */}
                            <tr className="hover:bg-slate-50/50">
                                <td className="p-3 text-left border-r border-slate-200 sticky left-0 bg-white z-20">
                                    <div className="font-bold text-slate-700 flex items-center gap-2">
                                        <Lock className="w-3 h-3 text-slate-400" /> 1. Induction (Units)
                                    </div>
                                    <div className="text-[9px] text-slate-400 uppercase mt-0.5">Primary Induction Schedule</div>
                                </td>
                                <td className="p-3 text-center border-r border-slate-200 bg-slate-50/30 font-bold text-[10px] text-slate-400 italic">LOCKED</td>
                                {years.map(y => (
                                    <td key={y} className="p-2 border-r border-slate-100 text-right font-mono font-bold text-slate-400 bg-slate-50/20">
                                        {initialInductions[y] || '-'}
                                    </td>
                                ))}
                            </tr>

                            {/* ROW 2: REPLACEMENTS */}
                            <tr className="hover:bg-slate-50/50">
                                <td className="p-3 text-left border-r border-slate-200 sticky left-0 bg-white z-20">
                                    <div className="font-bold text-slate-700 flex items-center gap-2">
                                        <RefreshCw className="w-3 h-3 text-blue-500" /> 2. Replacements (Units)
                                    </div>
                                    <div className="text-[9px] text-slate-400 uppercase mt-0.5">Cycle-based Re-induction</div>
                                </td>
                                <td className="p-3 text-center border-r border-slate-200 bg-slate-50/30">
                                    <div className="flex flex-col gap-1 items-center">
                                        <button onClick={() => toggleMode('replacementMode', 'AUTO')} className={modeBtnClass(planning.replacementMode === 'AUTO')}>AUTO</button>
                                        <button onClick={() => toggleMode('replacementMode', 'MANUAL')} className={modeBtnClass(planning.replacementMode === 'MANUAL')}>MANUAL</button>
                                    </div>
                                </td>
                                {years.map(y => (
                                    <td key={y} className={`p-2 border-r border-slate-100 text-right ${planning.replacementMode === 'MANUAL' ? 'bg-blue-50/30' : ''}`}>
                                        {planning.replacementMode === 'MANUAL' ? (
                                            <input 
                                                type="number" 
                                                value={planning.manualReplacements[y] ?? ''} 
                                                onChange={e => updateMap('manualReplacements', y, e.target.value)} 
                                                className={inputClass} 
                                                placeholder="0" 
                                            />
                                        ) : (
                                            <span className={`font-mono font-bold ${results.replacements[y] > 0 ? "text-blue-600" : "text-slate-200"}`}>
                                                {results.replacements[y] || '-'}
                                            </span>
                                        )}
                                    </td>
                                ))}
                            </tr>

                            {/* ROW 3: POPULATION */}
                            <tr className="hover:bg-slate-50/50">
                                <td className="p-3 text-left border-r border-slate-200 sticky left-0 bg-white z-20">
                                    <div className="font-bold text-slate-700 flex items-center gap-2">
                                        <Users className="w-3 h-3 text-indigo-500" /> 3. Population (Units)
                                    </div>
                                    <div className="text-[9px] text-slate-400 uppercase mt-0.5">Active Fleet Size</div>
                                </td>
                                <td className="p-3 text-center border-r border-slate-200 bg-slate-50/30">
                                    <div className="flex flex-col gap-1 items-center">
                                        <button onClick={() => toggleMode('populationMode', 'AUTO')} className={modeBtnClass(planning.populationMode === 'AUTO')}>AUTO</button>
                                        <button onClick={() => toggleMode('populationMode', 'MANUAL')} className={modeBtnClass(planning.populationMode === 'MANUAL')}>MANUAL</button>
                                    </div>
                                </td>
                                {years.map(y => (
                                    <td key={y} className={`p-2 border-r border-slate-100 text-right ${planning.populationMode === 'MANUAL' ? 'bg-indigo-50/30' : ''}`}>
                                        {planning.populationMode === 'MANUAL' ? (
                                            <input 
                                                type="number" 
                                                value={planning.manualPopulation[y] ?? ''} 
                                                onChange={e => updateMap('manualPopulation', y, e.target.value)} 
                                                className={inputClass} 
                                                placeholder="0" 
                                            />
                                        ) : (
                                            <span className={`font-mono font-bold ${results.population[y] > 0 ? "text-indigo-600" : "text-slate-200"}`}>
                                                {results.population[y] || '-'}
                                            </span>
                                        )}
                                    </td>
                                ))}
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>

            <div className="flex gap-4 p-4 bg-blue-50 border border-blue-200 rounded-xl text-blue-800 text-xs">
                <Info className="w-5 h-5 shrink-0 text-blue-500" />
                <div>
                    <p className="font-bold mb-1">Lifecycle Engine Notes</p>
                    <p>Replacements are calculated using <strong>SLM retirement logic</strong>. A machine inducted in Year N retires in Year N+Life. 
                    In AUTO mode, the engine creates a replacement induction in Year N+Life, maintaining a perpetual fleet cycle. 
                    Population is the net of all inductions minus retirements.</p>
                </div>
            </div>
        </div>
    );
};
