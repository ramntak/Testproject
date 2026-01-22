import React, { useState } from 'react';
import { Pencil, Trash2, Check, X, ArrowRight, List, FolderOpen, FileBarChart } from 'lucide-react';
import { ConfigState, ConfigListKey } from '../hooks/useConfiguration';

interface Props {
  config: ConfigState;
  onAdd: (list: ConfigListKey, value: string, parent?: string) => void;
  onDelete: (list: ConfigListKey, value: string, parent?: string) => void;
  onUpdate: (list: ConfigListKey, oldVal: string, newVal: string, parent?: string) => void;
}

export const ConfigView: React.FC<Props> = ({ config, onAdd, onDelete, onUpdate }) => {
  const [editConfig, setEditConfig] = useState<{ listName: string, original: string, current: string, parent?: string } | null>(null);
  const [selectedHeadToAdd, setSelectedHeadToAdd] = useState('');
  
  const [activeNature, setActiveNature] = useState<string | null>(Object.keys(config.subNatures)[0] || null);
  const [activeHead, setActiveHead] = useState<string | null>(Object.keys(config.subHeads)[0] || null);

  const renderConfigSection = (
      title: string, 
      uniqueListName: ConfigListKey,
      list: string[]
  ) => (
      <div className="bg-white rounded-lg border border-slate-200 p-4">
          <h3 className="font-bold text-slate-800 mb-3 flex items-center gap-2">{title} <span className="text-xs font-normal text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">{list.length}</span></h3>
          <ul className="space-y-2 mb-4 max-h-60 overflow-y-auto pr-2">
              {list.map(item => {
                  const isEditing = editConfig?.listName === uniqueListName && editConfig?.original === item;
                  
                  return (
                    <li key={item} className={`flex justify-between items-center text-sm p-2 rounded group ${isEditing ? 'bg-indigo-50 border border-indigo-200' : 'bg-slate-50'}`}>
                        {isEditing ? (
                            <div className="flex items-center gap-2 w-full">
                                <input 
                                    autoFocus
                                    className="flex-1 min-w-0 bg-white border border-indigo-300 rounded px-2 py-1 outline-none"
                                    value={editConfig.current}
                                    onChange={e => setEditConfig({...editConfig, current: e.target.value})}
                                    onKeyDown={e => {
                                        if (e.key === 'Enter') {
                                            onUpdate(uniqueListName, item, editConfig.current);
                                            setEditConfig(null);
                                        }
                                        if (e.key === 'Escape') setEditConfig(null);
                                    }}
                                />
                                <button onClick={() => { onUpdate(uniqueListName, item, editConfig.current); setEditConfig(null); }} className="text-green-600 hover:text-green-800"><Check className="w-4 h-4" /></button>
                                <button onClick={() => setEditConfig(null)} className="text-red-500 hover:text-red-700"><X className="w-4 h-4" /></button>
                            </div>
                        ) : (
                            <>
                                <span className="truncate">{item}</span>
                                <div className="flex items-center gap-1">
                                    <button 
                                        onClick={() => setEditConfig({ listName: uniqueListName, original: item, current: item })}
                                        className="text-slate-400 hover:text-indigo-600 p-1.5"
                                        title="Rename"
                                    >
                                        <Pencil className="w-3.5 h-3.5" />
                                    </button>
                                    <button 
                                        onClick={() => onDelete(uniqueListName, item)}
                                        className="text-slate-400 hover:text-red-500 p-1.5"
                                        title="Delete"
                                    >
                                        <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            </>
                        )}
                    </li>
                  );
              })}
          </ul>
          <div className="flex gap-2">
              <input 
                  type="text" 
                  placeholder="New item..." 
                  className="flex-1 text-sm border border-slate-300 rounded px-2 py-1.5"
                  onKeyDown={e => {
                      if(e.key === 'Enter') {
                          onAdd(uniqueListName, (e.target as HTMLInputElement).value);
                          (e.target as HTMLInputElement).value = '';
                      }
                  }}
              />
              <button className="bg-slate-800 text-white px-3 py-1.5 rounded text-xs font-bold hover:bg-slate-700">Add</button>
          </div>
      </div>
  );

  const renderDependentSection = (
      title: string,
      icon: React.ReactNode,
      parentList: string[],
      activeParent: string | null,
      setActiveParent: (val: string) => void,
      childKey: ConfigListKey,
      childMap: Record<string, string[]>,
      childPlaceholder: string,
      parentLabel: string
  ) => (
      <div className="border-t border-slate-200 pt-8 mt-8">
            <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
                {icon}
                {title}
            </h2>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* 1. Parent List */}
                <div className="lg:col-span-1">
                    <div className="bg-white rounded-lg border border-slate-200 p-4">
                        <label className="text-xs font-bold text-slate-500 uppercase mb-3 block">{parentLabel}</label>
                        <ul className="space-y-1 max-h-96 overflow-y-auto">
                            {parentList.map(p => (
                                <li key={p}>
                                    <button 
                                        onClick={() => setActiveParent(p)}
                                        className={`w-full text-left px-3 py-2 rounded text-sm font-medium flex justify-between items-center ${activeParent === p ? 'bg-indigo-600 text-white shadow-sm' : 'hover:bg-slate-200 text-slate-600'}`}
                                    >
                                        {p}
                                        {activeParent === p && <ArrowRight className="w-3 h-3" />}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>

                {/* 2. Child Map Editor */}
                <div className="lg:col-span-2 bg-slate-50 rounded-xl border border-slate-200 p-6">
                    <div className="w-full h-full">
                        {activeParent ? (
                            <div className="bg-white rounded-lg border border-slate-200 p-4 h-full flex flex-col">
                                <h3 className="font-bold text-slate-800 mb-3 text-sm">
                                    Sub-Items for <span className="text-indigo-600">{activeParent}</span>
                                </h3>
                                <ul className="space-y-2 mb-4 overflow-y-auto pr-2 flex-grow">
                                    {(childMap[activeParent] || []).map(item => {
                                        const isEditing = editConfig?.listName === childKey && editConfig?.parent === activeParent && editConfig?.original === item;
                                        return (
                                            <li key={item} className={`flex justify-between items-center text-sm p-2 rounded group ${isEditing ? 'bg-indigo-50 border border-indigo-200' : 'bg-slate-50'}`}>
                                                 {isEditing ? (
                                                     <div className="flex items-center gap-2 w-full">
                                                         <input 
                                                            autoFocus
                                                            className="flex-1 min-w-0 bg-white border border-indigo-300 rounded px-2 py-1 outline-none"
                                                            value={editConfig.current}
                                                            onChange={e => setEditConfig({...editConfig, current: e.target.value})}
                                                            onKeyDown={e => {
                                                                if (e.key === 'Enter') {
                                                                    onUpdate(childKey, item, editConfig.current, activeParent);
                                                                    setEditConfig(null);
                                                                }
                                                                if (e.key === 'Escape') setEditConfig(null);
                                                            }}
                                                         />
                                                         <button onClick={() => { onUpdate(childKey, item, editConfig.current, activeParent); setEditConfig(null); }} className="text-green-600 hover:text-green-800"><Check className="w-4 h-4" /></button>
                                                         <button onClick={() => setEditConfig(null)} className="text-red-500 hover:text-red-700"><X className="w-4 h-4" /></button>
                                                     </div>
                                                 ) : (
                                                    <>
                                                        <span>{item}</span>
                                                        <div className="flex items-center gap-1">
                                                            <button 
                                                                onClick={() => setEditConfig({ listName: childKey, parent: activeParent, original: item, current: item })}
                                                                className="text-slate-400 hover:text-indigo-600 p-1.5"
                                                            >
                                                                <Pencil className="w-3.5 h-3.5" />
                                                            </button>
                                                            <button 
                                                                onClick={() => onDelete(childKey, item, activeParent)}
                                                                className="text-slate-400 hover:text-red-500 p-1.5"
                                                            >
                                                                <Trash2 className="w-3.5 h-3.5" />
                                                            </button>
                                                        </div>
                                                    </>
                                                 )}
                                            </li>
                                        );
                                    })}
                                    {(childMap[activeParent] || []).length === 0 && (
                                        <li className="text-sm text-slate-400 italic text-center py-4">No sub-items defined.</li>
                                    )}
                                </ul>
                                <div className="flex gap-2 mt-auto">
                                    <input 
                                        type="text" 
                                        placeholder={childPlaceholder}
                                        className="flex-1 text-sm border border-slate-300 rounded px-2 py-1.5"
                                        onKeyDown={e => {
                                            if(e.key === 'Enter') {
                                                onAdd(childKey, (e.target as HTMLInputElement).value, activeParent);
                                                (e.target as HTMLInputElement).value = '';
                                            }
                                        }}
                                    />
                                    <button className="bg-indigo-600 text-white px-3 py-1.5 rounded text-xs font-bold hover:bg-indigo-700">Add</button>
                                </div>
                            </div>
                        ) : (
                            <div className="h-full flex items-center justify-center text-slate-400 italic">Select a parent to edit sub-items</div>
                        )}
                    </div>
                </div>
            </div>
      </div>
  );

  return (
    <div className="max-w-7xl mx-auto pb-12">
        <h2 className="text-xl font-bold text-slate-800 mb-6">System Configuration & Dropdowns</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
            {renderConfigSection("Capital Head Titles", "heads", config.heads)}
            {renderConfigSection("Capital Natures", "natures", config.natures)}
            {renderConfigSection("Inflation Bases", "inflationIndexes", config.inflationIndexes)}
            {renderConfigSection("Operation Types", "operations", config.operations)}
        </div>

        {/* New Report Config Section */}
        <div className="border-t border-slate-200 pt-8 mt-8">
            <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
                <FileBarChart className="w-5 h-5 text-indigo-600" />
                Report Configuration
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white rounded-lg border border-slate-200 p-4">
                    <h3 className="font-bold text-slate-800 mb-3">Plant & Machinery Report Heads (A.3, A.3.1)</h3>
                    <p className="text-xs text-slate-500 mb-4">Select which Capital Head Titles should be included in the Plant & Machinery detailed reports.</p>
                    
                    <ul className="space-y-2 mb-4 max-h-60 overflow-y-auto pr-2 bg-slate-50 rounded p-2 border border-slate-100">
                        {config.plantMachineryHeads.map(head => (
                            <li key={head} className="flex justify-between items-center text-sm p-2 bg-white border border-slate-200 rounded shadow-sm">
                                <span>{head}</span>
                                <button 
                                    onClick={() => onDelete('plantMachineryHeads', head)}
                                    className="text-slate-400 hover:text-red-500 p-1"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </li>
                        ))}
                    </ul>

                    <div className="flex gap-2">
                        <select 
                            className="flex-1 text-sm border border-slate-300 rounded px-2 py-1.5"
                            value={selectedHeadToAdd}
                            onChange={e => setSelectedHeadToAdd(e.target.value)}
                        >
                            <option value="">Select Head to Add...</option>
                            {config.heads
                                .filter(h => !config.plantMachineryHeads.includes(h))
                                .map(h => <option key={h} value={h}>{h}</option>)
                            }
                        </select>
                        <button 
                            onClick={() => {
                                if (selectedHeadToAdd) {
                                    onAdd('plantMachineryHeads', selectedHeadToAdd);
                                    setSelectedHeadToAdd('');
                                }
                            }}
                            disabled={!selectedHeadToAdd}
                            className="bg-indigo-600 text-white px-3 py-1.5 rounded text-xs font-bold hover:bg-indigo-700 disabled:opacity-50"
                        >
                            Add
                        </button>
                    </div>
                </div>
            </div>
        </div>

        {/* Dependent: Head -> SubHead */}
        {renderDependentSection(
            "Capital Structure (Title & Head)",
            <FolderOpen className="w-5 h-5 text-indigo-600" />,
            config.heads,
            activeHead,
            setActiveHead,
            "subHeads",
            config.subHeads,
            "Add Head...",
            "Select Head Title"
        )}

        {/* Dependent: Nature -> SubNature */}
        {renderDependentSection(
            "Capital Classification (Nature & Sub-Nature)",
            <List className="w-5 h-5 text-indigo-600" />,
            config.natures,
            activeNature,
            setActiveNature,
            "subNatures",
            config.subNatures,
            "Add Sub-Nature...",
            "Select Capital Nature"
        )}
    </div>
  );
};