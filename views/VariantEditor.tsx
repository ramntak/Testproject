import React, { useState, useMemo } from 'react';
import { Table, Truck, Settings, AlertTriangle, X, FileText, LayoutDashboard, ArrowLeft, Save, ChevronRight, BarChart3, FileCheck, RefreshCw, Calculator, TrendingUp, Factory, FileBarChart, History, Scale, Repeat } from 'lucide-react';

// Hooks (Controllers)
import { useCapitalItems } from '../hooks/useCapitalItems';
import { useRegistry } from '../hooks/useRegistry';
import { useStructure } from '../hooks/useStructure';
import { useConfiguration, ConfigListKey } from '../hooks/useConfiguration';
import { useProjectDetails } from '../hooks/useProjectDetails';

// Services
import { inflateCapitalItems } from '../services/inflationService';

// Views (Presentation)
import { CapitalView } from './CapitalView';
import { RegistryView } from './RegistryView';
import { ConfigView } from './ConfigView';
import { InflationView } from './InflationView';
import { ProjectSettingsView } from './ProjectSettingsView';
import { AppendixAReport } from '../components/AppendixAReport';
import { AppendixA3Report } from '../components/AppendixA3Report';
import { ITCReport } from '../components/ITCReport'; 
import { DepreciationReport } from '../components/DepreciationReport';
import { HemmPlanningView } from './HemmPlanningView'; 
import { NonHemmPlanningView } from './NonHemmPlanningView';
import { PMInvestmentReport } from '../components/PMInvestmentReport';
import { AppendixA31Report } from '../components/AppendixA31Report';
import { AppendixEReport } from '../components/AppendixEReport';
import { AppendixE2Report } from '../components/AppendixE2Report';

import { SavedVariant, SavedProject } from '../types';

interface Props {
    project: SavedProject;
    variant: SavedVariant;
    onSaveVariant: (v: SavedVariant) => void;
    onBack: () => void;
}

export const VariantEditor: React.FC<Props> = ({ project, variant, onSaveVariant, onBack }) => {
  const [activeTab, setActiveTab] = useState<'settings' | 'capital' | 'hemm_plan' | 'non_hemm_plan' | 'registry' | 'config' | 'inflation' | 'reports_a' | 'reports_a3' | 'reports_a31' | 'reports_e' | 'reports_e2' | 'reports_pm_invest' | 'reports_itc' | 'reports_depr'>('capital');

  const { items, dispatchItems } = useCapitalItems(variant.capitalItems);
  const { registryItems, addOrUpdateRegistryItem, deleteRegistryItem } = useRegistry(variant.registryItems);
  const { structure, dispatchStructure } = useStructure(variant.structure);
  const { config, dispatchConfig } = useConfiguration(variant.config);
  const { project: projectScalers, variant: variantScalers, updateVariant } = useProjectDetails(project.scalers, variant.scalers); 
  
  // Inflation State
  const [inflationSpecs, setInflationSpecs] = useState<Record<string, Record<number, number>>>(variant.inflationSpecs || {});

  const handleSaveAll = () => {
      const updatedVariant: SavedVariant = {
          id: variant.id,
          scalers: variantScalers,
          capitalItems: items,
          registryItems: registryItems,
          structure: structure,
          config: config,
          inflationSpecs: inflationSpecs
      };
      onSaveVariant(updatedVariant);
      alert('Variant Data Saved Successfully');
  };

  // Pre-calculate Inflated Items for Reports
  // This ensures Reports and Simulations use Nominal (Inflated) values while the Editor uses Real values.
  const inflatedItems = useMemo(() => {
      const horizon = projectScalers.modelVectorLife || 25;
      return inflateCapitalItems(items, inflationSpecs, horizon);
  }, [items, inflationSpecs, projectScalers.modelVectorLife]);

  const navItems = [
      { id: 'capital', label: 'Capital Registry', icon: <Table className="w-5 h-5" /> },
      { id: 'hemm_plan', label: 'HEMM Dynamics', icon: <RefreshCw className="w-5 h-5" /> }, 
      { id: 'non_hemm_plan', label: 'Other Asset Repl.', icon: <Repeat className="w-5 h-5" /> },
      { id: 'registry', label: 'HEMM Master', icon: <Truck className="w-5 h-5" /> },
      { id: 'inflation', label: 'Inflation Mgmt', icon: <TrendingUp className="w-5 h-5" /> },
      { id: 'settings', label: 'Variant Settings', icon: <Settings className="w-5 h-5" /> },
      { id: 'config', label: 'Structure Config', icon: <LayoutDashboard className="w-5 h-5" /> },
      { id: 'reports_a', label: 'Report: Appendix A', icon: <FileText className="w-5 h-5" /> },
      { id: 'reports_a3', label: 'PM SCHEDULE (A.3)', icon: <BarChart3 className="w-5 h-5" /> },
      { id: 'reports_a31', label: 'Report: A.3.1 (HEMM)', icon: <FileBarChart className="w-5 h-5" /> },
      { id: 'reports_e', label: 'Report: App. E (Repl.)', icon: <History className="w-5 h-5" /> },
      { id: 'reports_e2', label: 'Report: App. E2 (Resid.)', icon: <Scale className="w-5 h-5" /> },
      { id: 'reports_pm_invest', label: 'Report: P&M Invest', icon: <Factory className="w-5 h-5" /> },
      { id: 'reports_itc', label: 'COST SCHEDULE (ITC)', icon: <FileCheck className="w-5 h-5" /> },
      { id: 'reports_depr', label: 'Depreciation Schedule', icon: <Calculator className="w-5 h-5" /> },
  ];

  return (
    <div className="flex h-screen bg-slate-50 font-sans overflow-hidden">
      <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col shrink-0 transition-all print:hidden">
        <div className="p-4 border-b border-slate-800 flex items-center gap-3 h-16">
            <button onClick={onBack} className="p-1 hover:bg-slate-800 rounded-full text-slate-400 hover:text-white transition-colors">
                <ArrowLeft className="w-5 h-5" />
            </button>
            <span className="font-bold text-white tracking-wide">Workspace</span>
        </div>
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
            <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 px-2">Data Modules</div>
            {navItems.map(item => (
                <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id as any)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${activeTab === item.id ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/50' : 'hover:bg-slate-800 text-slate-400 hover:text-white'}`}
                >
                    {item.icon}
                    {item.label}
                </button>
            ))}
        </nav>
        <div className="p-4 border-t border-slate-800">
            <div className="bg-slate-800/50 rounded-lg p-3">
                <div className="text-xs text-slate-400 mb-1">Active Variant</div>
                <div className="font-bold text-white truncate">{variantScalers.variantName}</div>
                <div className="text-[10px] text-slate-500 mt-1">{projectScalers.projectDisplayName}</div>
            </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 flex justify-between items-center px-6 print:hidden z-10">
             <div className="flex items-center gap-2 text-sm text-slate-500">
                <span>Projects</span>
                <ChevronRight className="w-4 h-4" />
                <span>{projectScalers.projectDisplayName}</span>
                <ChevronRight className="w-4 h-4" />
                <span className="font-bold text-slate-800">{variantScalers.variantName}</span>
             </div>
             <button onClick={handleSaveAll} className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2 rounded-lg text-sm font-bold flex items-center gap-2 shadow-sm transition-colors">
                <Save className="w-4 h-4" /> Save Changes
            </button>
        </header>

        <main className="flex-1 overflow-auto p-6 scroll-smooth">
            <div className="max-w-7xl mx-auto h-full">
                {activeTab === 'settings' && <ProjectSettingsView project={projectScalers} variant={variantScalers} updateProject={() => {}} updateVariant={updateVariant} mode="variant_editor" />}
                {activeTab === 'capital' && <CapitalView 
                    structure={structure} 
                    items={items} 
                    registryItems={registryItems} 
                    headOptions={config.heads} 
                    subHeadOptions={config.subHeads} 
                    natureOptions={config.natures} 
                    subNatureOptions={config.subNatures} 
                    operationOptions={config.operations} 
                    inflationOptions={config.inflationIndexes}
                    floatEnginePercent={variantScalers.floatEnginePercent} 
                    modelLife={projectScalers.modelVectorLife} 
                    onAddItem={(item) => dispatchItems({ type: 'ADD_OR_UPDATE', payload: item })} 
                    onDeleteItem={(id) => dispatchItems({type: 'DELETE', payload: id})} 
                    onAddHead={(head) => dispatchStructure({ type: 'ADD_HEAD', head })} 
                    onAddSubHead={(head, subHead) => dispatchStructure({ type: 'ADD_SUBHEAD', head, subHead })} 
                    onDeleteHeadStructure={(head) => {
                        dispatchStructure({type: 'DELETE_HEAD', head});
                        dispatchItems({type: 'DELETE_BY_HEAD', head});
                    }} 
                    onDeleteSubHeadStructure={(head, subHead) => {
                        dispatchStructure({type: 'DELETE_SUBHEAD', head, subHead});
                        dispatchItems({type: 'DELETE_BY_SUBHEAD', head, subHead});
                    }} 
                    onEnsureGeneral={(head) => dispatchStructure({ type: 'ENSURE_GENERAL', head })} 
                    onReorder={(newOrder) => dispatchStructure({ type: 'REORDER_HEADS', newOrder })}
                />}
                {activeTab === 'hemm_plan' && <HemmPlanningView items={items} project={projectScalers} floatEnginePercent={variantScalers.floatEnginePercent} onUpdateItem={(item) => dispatchItems({ type: 'ADD_OR_UPDATE', payload: item })} />}
                {activeTab === 'non_hemm_plan' && <NonHemmPlanningView items={items} project={projectScalers} onUpdateItem={(item) => dispatchItems({ type: 'ADD_OR_UPDATE', payload: item })} />}
                {activeTab === 'registry' && <RegistryView items={registryItems} onSave={(item) => addOrUpdateRegistryItem(item)} onDelete={(id) => deleteRegistryItem(id)} />}
                {activeTab === 'inflation' && <InflationView project={projectScalers} indexes={config.inflationIndexes} inflationSpecs={inflationSpecs} onSave={setInflationSpecs} />}
                {activeTab === 'config' && <ConfigView config={config} onAdd={(list, value, parent) => dispatchConfig({ type: 'ADD', list, value, parent })} onDelete={(list, value, parent) => dispatchConfig({type: 'DELETE', list, value, parent})} onUpdate={(list, oldVal, newVal, parent) => dispatchConfig({type: 'UPDATE', list, oldValue: oldVal, newValue: newVal, parent})} />}
                {activeTab === 'reports_a' && <AppendixAReport items={inflatedItems} structure={structure} project={projectScalers} />}
                {activeTab === 'reports_a3' && <AppendixA3Report items={inflatedItems} project={projectScalers} variant={variantScalers} pmHeads={config.plantMachineryHeads} />}
                {activeTab === 'reports_a31' && <AppendixA31Report items={inflatedItems} project={projectScalers} variant={{...variant, config}} />}
                {activeTab === 'reports_e' && <AppendixEReport items={inflatedItems} project={projectScalers} />}
                {activeTab === 'reports_e2' && <AppendixE2Report items={inflatedItems} structure={structure} project={projectScalers} />}
                {activeTab === 'reports_pm_invest' && <PMInvestmentReport items={inflatedItems} project={projectScalers} pmHeads={config.plantMachineryHeads} />}
                {activeTab === 'reports_itc' && <ITCReport items={inflatedItems} project={projectScalers} />}
                {activeTab === 'reports_depr' && <DepreciationReport items={inflatedItems} project={projectScalers} />}
            </div>
        </main>
      </div>
    </div>
  );
}