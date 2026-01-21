import React, { useState } from 'react';
import { SavedProject } from '../types';
import { Briefcase, Plus, Calendar, ArrowRight, Search, Layers } from 'lucide-react';

interface Props {
    projects: SavedProject[];
    onSelectProject: (id: string) => void;
    onCreateProject: () => void;
}

export const ProjectListView: React.FC<Props> = ({ projects, onSelectProject, onCreateProject }) => {
    const [searchTerm, setSearchTerm] = useState('');

    const filteredProjects = projects.filter(p => 
        p.scalers.projectDisplayName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.scalers.internalJobNo.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
            {/* Header Section */}
            <div className="bg-slate-900 text-white px-8 py-12">
                <div className="max-w-7xl mx-auto">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                        <div>
                            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 text-xs font-bold uppercase tracking-wider mb-2">
                                <span className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse"></span>
                                FinMod Capital Architect
                            </div>
                            <h1 className="text-3xl font-extrabold tracking-tight">
                                Project Portfolio
                            </h1>
                            <p className="text-slate-400 text-sm mt-2 max-w-xl">
                                Centralized repository for all capital mining projects and scenarios.
                            </p>
                        </div>
                        <button 
                            onClick={onCreateProject}
                            className="bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-lg font-bold flex items-center gap-2 shadow-lg transition-all"
                        >
                            <Plus className="w-5 h-5" /> New Project
                        </button>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="max-w-7xl mx-auto px-8 -mt-8">
                <div className="bg-white rounded-xl shadow-xl border border-slate-200 overflow-hidden">
                    
                    {/* Toolbar / Search */}
                    <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row justify-between items-center gap-4">
                        <div className="relative w-full sm:w-96">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <Search className="h-4 w-4 text-slate-400" />
                            </div>
                            <input
                                type="text"
                                className="block w-full pl-10 pr-3 py-2 border border-slate-300 rounded-lg leading-5 bg-white placeholder-slate-500 focus:outline-none focus:placeholder-slate-400 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm transition duration-150 ease-in-out"
                                placeholder="Search projects by name, job no..."
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                            />
                        </div>
                        <div className="text-sm text-slate-500">
                            Showing <span className="font-bold text-slate-900">{filteredProjects.length}</span> projects
                        </div>
                    </div>

                    {/* Table View */}
                    {projects.length === 0 ? (
                        <div className="text-center py-20">
                            <div className="bg-slate-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 border border-slate-200">
                                <Briefcase className="w-8 h-8 text-slate-400" />
                            </div>
                            <h3 className="text-lg font-bold text-slate-800 mb-1">No Projects Found</h3>
                            <p className="text-slate-500 text-sm mb-4">Create your first mining project model.</p>
                            <button onClick={onCreateProject} className="text-indigo-600 font-bold text-sm hover:underline">
                                Create Project &rarr;
                            </button>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-slate-200">
                                <thead className="bg-slate-50">
                                    <tr>
                                        <th scope="col" className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">
                                            Job No / Name
                                        </th>
                                        <th scope="col" className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">
                                            Type
                                        </th>
                                        <th scope="col" className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">
                                            Capacity
                                        </th>
                                        <th scope="col" className="px-6 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider">
                                            Variants
                                        </th>
                                        <th scope="col" className="px-6 py-3 text-right text-xs font-bold text-slate-500 uppercase tracking-wider">
                                            Last Modified
                                        </th>
                                        <th scope="col" className="px-6 py-3 text-right text-xs font-bold text-slate-500 uppercase tracking-wider">
                                            Action
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-slate-200">
                                    {filteredProjects.map((p) => (
                                        <tr 
                                            key={p.id} 
                                            onClick={() => onSelectProject(p.id)}
                                            className="hover:bg-indigo-50/30 cursor-pointer transition-colors group"
                                        >
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="flex items-center">
                                                    <div className="flex-shrink-0 h-10 w-10 bg-indigo-100 rounded-lg flex items-center justify-center text-indigo-600">
                                                        <Briefcase className="w-5 h-5" />
                                                    </div>
                                                    <div className="ml-4">
                                                        <div className="text-sm font-bold text-slate-900 group-hover:text-indigo-700">{p.scalers.projectDisplayName}</div>
                                                        <div className="text-xs text-slate-500 font-mono">{p.scalers.internalJobNo}</div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="flex flex-col">
                                                    <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-slate-100 text-slate-800 w-fit">
                                                        {p.scalers.miningType}
                                                    </span>
                                                    <span className="text-xs text-slate-500 mt-1 pl-1">{p.scalers.projectType}</span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                                                <span className="font-medium text-slate-900">{p.scalers.targetOutput}</span> MTPA
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-center">
                                                <div className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-800">
                                                    <Layers className="w-3 h-3 mr-1" />
                                                    {p.variants.length}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-slate-500">
                                                <div className="flex items-center justify-end gap-1">
                                                    <Calendar className="w-3 h-3" />
                                                    {new Date(p.lastModified).toLocaleDateString()}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                                <button className="text-indigo-600 hover:text-indigo-900 bg-indigo-50 p-2 rounded-full hover:bg-indigo-100">
                                                    <ArrowRight className="w-4 h-4" />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};