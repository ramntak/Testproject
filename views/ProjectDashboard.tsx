import React, { useState } from 'react';
import { SavedProject, SavedVariant } from '../types';
import { ProjectSettingsView } from './ProjectSettingsView';
import { Activity, Copy, Plus, ArrowRight, ArrowLeft, Settings, LayoutGrid } from 'lucide-react';
import { useProjectDetails } from '../hooks/useProjectDetails';

interface Props {
    project: SavedProject;
    onUpdateProject: (p: SavedProject) => void;
    onSelectVariant: (vId: string) => void;
    onCreateVariant: () => void;
    onCopyVariant: (v: SavedVariant) => void;
    onBack: () => void;
}

export const ProjectDashboard: React.FC<Props> = ({ 
    project, 
    onUpdateProject, 
    onSelectVariant, 
    onCreateVariant, 
    onCopyVariant,
    onBack
}) => {
    // We only use the hook to manage the form state for the Project Scalers here
    const { project: projectScalers, updateProject } = useProjectDetails(project.scalers, undefined);
    const [activeTab, setActiveTab] = useState<'variants' | 'settings'>('variants');

    // Save handler for Project Scalers
    const handleSaveScalers = () => {
        onUpdateProject({
            ...project,
            scalers: projectScalers,
            lastModified: Date.now()
        });
        alert('Project Settings Saved');
    };

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
            {/* Top Navigation Bar */}
            <div className="bg-white border-b border-slate-200 sticky top-0 z-20">
                <div className="max-w-7xl mx-auto px-6 h-16 flex justify-between items-center">
                    <div className="flex items-center gap-4">
                        <button 
                            onClick={onBack} 
                            className="p-2 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-700 transition-colors"
                        >
                            <ArrowLeft className="w-5 h-5" />
                        </button>
                        <div className="h-6 w-px bg-slate-200"></div>
                        <div>
                            <h1 className="text-lg font-bold text-slate-800 leading-tight">
                                {project.scalers.projectDisplayName}
                            </h1>
                            <div className="flex items-center gap-2 text-xs text-slate-500">
                                <span className="font-mono">{project.scalers.internalJobNo}</span>
                                <span>•</span>
                                <span>{project.scalers.miningType}</span>
                            </div>
                        </div>
                    </div>

                    <div className="flex gap-1 bg-slate-100 p-1 rounded-lg">
                        <button 
                            onClick={() => setActiveTab('variants')}
                            className={`px-4 py-1.5 rounded-md text-sm font-bold flex items-center gap-2 transition-all ${activeTab === 'variants' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                        >
                            <LayoutGrid className="w-4 h-4" /> Variants
                        </button>
                        <button 
                            onClick={() => setActiveTab('settings')}
                            className={`px-4 py-1.5 rounded-md text-sm font-bold flex items-center gap-2 transition-all ${activeTab === 'settings' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                        >
                            <Settings className="w-4 h-4" /> Project Settings
                        </button>
                    </div>
                </div>
            </div>

            {/* Main Content Area */}
            <div className="flex-1 max-w-7xl mx-auto w-full p-8">
                
                {activeTab === 'settings' && (
                    <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                        <div className="flex justify-between items-center mb-6">
                            <div>
                                <h2 className="text-2xl font-bold text-slate-800">Global Configuration</h2>
                                <p className="text-slate-500">Settings applied here will be inherited by all variants.</p>
                            </div>
                            <button 
                                onClick={handleSaveScalers}
                                className="bg-slate-900 text-white px-6 py-2.5 rounded-lg font-bold hover:bg-slate-800 flex items-center gap-2 shadow-lg hover:shadow-xl transition-all"
                            >
                                <Settings className="w-4 h-4" /> Save Configuration
                            </button>
                        </div>
                        <ProjectSettingsView 
                            project={projectScalers}
                            variant={{} as any} // Not used in this mode
                            updateProject={updateProject}
                            updateVariant={() => {}}
                            mode="project_dashboard"
                        />
                    </div>
                )}

                {activeTab === 'variants' && (
                    <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                        <div className="flex justify-between items-center mb-8">
                            <div>
                                <h2 className="text-2xl font-bold text-slate-800">Scenarios & Variants</h2>
                                <p className="text-slate-500">Manage different financial models and assumptions.</p>
                            </div>
                            <button 
                                onClick={onCreateVariant}
                                className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-lg font-bold flex items-center gap-2 shadow-lg hover:shadow-indigo-200 transition-all"
                            >
                                <Plus className="w-5 h-5" /> Create New Variant
                            </button>
                        </div>

                        {/* TABLE VIEW FOR VARIANTS */}
                        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                            <table className="min-w-full divide-y divide-slate-200">
                                <thead className="bg-slate-50">
                                    <tr>
                                        <th scope="col" className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Variant Name</th>
                                        <th scope="col" className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Type</th>
                                        <th scope="col" className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Debt %</th>
                                        <th scope="col" className="px-6 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider">Capital Items</th>
                                        <th scope="col" className="px-6 py-3 text-right text-xs font-bold text-slate-500 uppercase tracking-wider">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-slate-200">
                                    {project.variants.map((variant) => (
                                        <tr 
                                            key={variant.id} 
                                            onClick={() => onSelectVariant(variant.id)} 
                                            className="hover:bg-indigo-50/30 cursor-pointer transition-colors group"
                                        >
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                 <div className="flex items-center gap-3">
                                                    <div className="bg-indigo-100 p-2 rounded-lg text-indigo-600">
                                                        <Activity className="w-5 h-5" />
                                                    </div>
                                                    <span className="text-sm font-bold text-slate-900 group-hover:text-indigo-700">{variant.scalers.variantName}</span>
                                                 </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">
                                                <span className="bg-slate-100 px-2 py-1 rounded border border-slate-200 text-xs font-medium">{variant.scalers.variantType}</span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-slate-600">{variant.scalers.debtEquityRatio}</td>
                                            <td className="px-6 py-4 whitespace-nowrap text-center text-sm text-slate-600">
                                                <span className="bg-slate-100 px-2 py-1 rounded text-xs font-bold">{variant.capitalItems.length}</span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                                <div className="flex items-center justify-end gap-2">
                                                     <button 
                                                        onClick={(e) => { e.stopPropagation(); onCopyVariant(variant); }}
                                                        className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-full transition-colors"
                                                        title="Clone Variant"
                                                    >
                                                        <Copy className="w-4 h-4" />
                                                    </button>
                                                    <button className="text-indigo-600 hover:text-indigo-900 bg-indigo-50 p-2 rounded-full hover:bg-indigo-100">
                                                        <ArrowRight className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                    {project.variants.length === 0 && (
                                        <tr>
                                            <td colSpan={5} className="px-6 py-12 text-center text-slate-500 italic">
                                                No variants created yet. Click "Create New Variant" to start.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                    </div>
                )}

            </div>
        </div>
    );
};