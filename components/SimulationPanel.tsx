
import React, { useState } from 'react';
import { CapitalItem, SimulationConfig, SimulationResult, ProjectScalers } from '../types';
import { runMonteCarlo } from '../services/financialEngine';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { Play, Settings2, RefreshCw } from 'lucide-react';

interface SimulationPanelProps {
  items: CapitalItem[];
  project: ProjectScalers;
}

export const SimulationPanel: React.FC<SimulationPanelProps> = ({ items, project }) => {
  const [config, setConfig] = useState<SimulationConfig>({
    iterations: 1000,
    seed: 12345,
    variableParam: 'Capex',
    variationRange: 15
  });
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  const handleRun = () => {
    setIsRunning(true);
    // Use timeout to allow UI to render loading state
    setTimeout(() => {
      const res = runMonteCarlo(items, config, project);
      setResult(res);
      setIsRunning(false);
    }, 100);
  };

  const chartData = result ? 
    // Create buckets for histogram
    Array.from({length: 20}, (_, i) => {
        const min = result.runs[0];
        const max = result.runs[result.runs.length - 1];
        const range = max - min;
        const bucketSize = range / 20;
        const bucketStart = min + (i * bucketSize);
        const bucketEnd = bucketStart + bucketSize;
        const count = result.runs.filter(v => v >= bucketStart && v < bucketEnd).length;
        return { range: Math.round(bucketStart), count };
    })
    : [];

  return (
    <div className="p-6 bg-white border border-slate-200 rounded-lg shadow-sm">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <Settings2 className="w-5 h-5" />
            Risk & Simulation Engine
        </h2>
        <button 
            onClick={handleRun}
            disabled={items.length === 0 || isRunning}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md disabled:opacity-50 transition-colors"
        >
            {isRunning ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
            Run Monte Carlo
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="p-3 bg-slate-50 rounded border border-slate-200">
            <label className="block text-xs font-semibold text-slate-500 uppercase">Iterations</label>
            <input 
                type="number" 
                value={config.iterations}
                onChange={(e) => setConfig({...config, iterations: parseInt(e.target.value)})}
                className="mt-1 w-full bg-white border border-slate-300 rounded px-2 py-1 text-sm"
            />
        </div>
        <div className="p-3 bg-slate-50 rounded border border-slate-200">
            <label className="block text-xs font-semibold text-slate-500 uppercase">Variation (%)</label>
            <input 
                type="number" 
                value={config.variationRange}
                onChange={(e) => setConfig({...config, variationRange: parseInt(e.target.value)})}
                className="mt-1 w-full bg-white border border-slate-300 rounded px-2 py-1 text-sm"
            />
        </div>
      </div>

      {result && (
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="text-center p-4 bg-blue-50 rounded-lg border border-blue-100">
                    <div className="text-xs text-blue-600 font-bold uppercase">Mean NPV</div>
                    <div className="text-xl font-bold text-blue-900">{result.meanNPV.toFixed(1)}</div>
                </div>
                <div className="text-center p-4 bg-emerald-50 rounded-lg border border-emerald-100">
                    <div className="text-xs text-emerald-600 font-bold uppercase">P90 (Optimistic)</div>
                    <div className="text-xl font-bold text-emerald-900">{result.p90NPV.toFixed(1)}</div>
                </div>
                <div className="text-center p-4 bg-amber-50 rounded-lg border border-amber-100">
                    <div className="text-xs text-amber-600 font-bold uppercase">P10 (Conservative)</div>
                    <div className="text-xl font-bold text-amber-900">{result.p10NPV.toFixed(1)}</div>
                </div>
                <div className="text-center p-4 bg-rose-50 rounded-lg border border-rose-100">
                    <div className="text-xs text-rose-600 font-bold uppercase">Prob. NPV &lt; 0</div>
                    <div className="text-xl font-bold text-rose-900">{(result.probNegative * 100).toFixed(1)}%</div>
                </div>
            </div>

            <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                        <XAxis dataKey="range" label={{ value: 'NPV Range', position: 'insideBottom', offset: -5 }} fontSize={12} />
                        <YAxis label={{ value: 'Frequency', angle: -90, position: 'insideLeft' }} fontSize={12} />
                        <Tooltip 
                            contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                        />
                        <ReferenceLine x={0} stroke="red" strokeDasharray="3 3" />
                        <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} />
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </div>
      )}
    </div>
  );
};
