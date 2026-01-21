
import React, { useState, useMemo, useRef } from 'react';
import { CapitalItem, HEMMRegistryItem } from '../types';
import { Folder, FolderOpen, Plus, Layers, FilePlus, Trash2, Pencil, ArrowRightLeft, ChevronDown, ChevronRight, AlertTriangle, Search, X, GripVertical } from 'lucide-react';
import { DEFAULT_CAPITAL_ITEM } from '../constants';
import { CapitalForm } from '../components/CapitalForm';

interface Props {
  structure: Record<string, string[]>;
  items: CapitalItem[];
  registryItems: HEMMRegistryItem[];
  
  // Config Options
  headOptions: string[];
  subHeadOptions: Record<string, string[]>; 
  natureOptions: string[];
  subNatureOptions: Record<string, string[]>; 
  operationOptions: string[];
  inflationOptions: string[]; // New
  
  // Scalers
  floatEnginePercent?: number;
  modelLife: number; // Dynamic Project Life

  // Handlers
  onAddItem: (item: CapitalItem) => void;
  onDeleteItem: (id: string) => void;
  onAddHead: (head: string) => void;
  onAddSubHead: (head: string, subHead: string) => void;
  onDeleteHeadStructure: (head: string) => void;
  onDeleteSubHeadStructure: (head: string, subHead: string) => void;
  onEnsureGeneral: (head: string) => void;
  onReorder: (newOrder: string[]) => void;
}

export const CapitalView: React.FC<Props> = ({
  structure,
  items,
  registryItems,
  headOptions,
  subHeadOptions,
  natureOptions,
  subNatureOptions,
  operationOptions,
  inflationOptions,
  floatEnginePercent,
  modelLife,
  onAddItem,
  onDeleteItem,
  onAddHead,
  onAddSubHead,
  onDeleteHeadStructure,
  onDeleteSubHeadStructure,
  onEnsureGeneral,
  onReorder
}) => {
  // Local UI State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [activeHead, setActiveHead] = useState<string | null>(null);
  const [activeSubHead, setActiveSubHead] = useState<string | null>(null);
  const [replacementParent, setReplacementParent] = useState<CapitalItem | undefined>(undefined);
  const [editingItem, setEditingItem] = useState<CapitalItem | undefined>(undefined);
  
  // Search State
  const [searchTerm, setSearchTerm] = useState('');
  
  // Delete Confirmation State
  const [itemToDelete, setItemToDelete] = useState<CapitalItem | null>(null);

  // Modals
  const [isAddHeadOpen, setIsAddHeadOpen] = useState(false);
  const [isAddSubHeadOpen, setIsAddSubHeadOpen] = useState<{head: string} | null>(null);
  const [tempSelection, setTempSelection] = useState<string>('');

  // Collapsible State
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  // DnD Refs
  const dragItem = useRef<number | null>(null);
  const dragOverItem = useRef<number | null>(null);

  // Dynamic years based on Model Life Input
  const years = Array.from({ length: modelLife }, (_, i) => i + 1);

  // --- Search Filtering ---
  const filteredItems = useMemo(() => {
    if (!searchTerm.trim()) return items;
    const lower = searchTerm.toLowerCase().trim();
    return items.filter(i => 
        (i.name && i.name.toLowerCase().includes(lower)) ||
        (i.capitalSubNature && i.capitalSubNature.toLowerCase().includes(lower)) ||
        (i.registrySnapshot?.code && i.registrySnapshot.code.toLowerCase().includes(lower)) ||
        (i.capitalGroup && i.capitalGroup.toLowerCase().includes(lower))
    );
  }, [items, searchTerm]);

  // --- Actions ---

  const toggleGroup = (headName: string) => {
    setCollapsedGroups(prev => ({ ...prev, [headName]: !prev[headName] }));
  };

  const handleSaveItem = (item: CapitalItem) => {
    onAddItem(item);
    setIsFormOpen(false);
    setReplacementParent(undefined);
    setEditingItem(undefined);
    setActiveHead(null);
    setActiveSubHead(null);
  };

  const handleEditItem = (item: CapitalItem) => {
      if (item.parentId) {
          const parent = items.find(i => i.id === item.parentId);
          setReplacementParent(parent);
      } else {
          setReplacementParent(undefined);
      }
      setEditingItem(item);
      setIsFormOpen(true);
  };

  const confirmDelete = () => {
      if (itemToDelete) {
          onDeleteItem(itemToDelete.id);
          setItemToDelete(null);
      }
  };

  const handleInitiateAddItem = (head: string, subHead: string) => {
      setActiveHead(head);
      setActiveSubHead(subHead);
      setIsFormOpen(true);
  };

  const handleDirectAdd = (head: string) => {
      onEnsureGeneral(head);
      setActiveHead(head);
      setActiveSubHead('General');
      setIsFormOpen(true);
  };

  const confirmAddHead = () => {
      if(!tempSelection) return;
      onAddHead(tempSelection);
      setIsAddHeadOpen(false);
      setTempSelection('');
  };

  const confirmAddSubHead = () => {
      if(!tempSelection || !isAddSubHeadOpen) return;
      onAddSubHead(isAddSubHeadOpen.head, tempSelection);
      setIsAddSubHeadOpen(null);
      setTempSelection('');
  };

  // --- Drag and Drop Logic ---
  const handleDragStart = (e: React.DragEvent<HTMLDivElement>, position: number) => {
      dragItem.current = position;
      // Slight transparency effect handled by CSS/ClassName usually, but pure HTML5 dnd handles ghost image
  };

  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>, position: number) => {
      dragOverItem.current = position;
  };

  const handleDragEnd = () => {
      const keys = Object.keys(structure);
      if (dragItem.current !== null && dragOverItem.current !== null && dragItem.current !== dragOverItem.current) {
          const newOrder = [...keys];
          const draggedContent = newOrder[dragItem.current];
          newOrder.splice(dragItem.current, 1);
          newOrder.splice(dragOverItem.current, 0, draggedContent);
          onReorder(newOrder);
      }
      dragItem.current = null;
      dragOverItem.current = null;
  };

  // Get available SubHeads for the selected Head (when modal is open)
  const availableSubHeads = isAddSubHeadOpen ? (subHeadOptions[isAddSubHeadOpen.head] || []) : [];

  return (
    <div className="max-w-full mx-auto">
        <div className="flex justify-between items-center mb-6">
            <div>
                <h2 className="text-xl font-bold text-slate-800">Capital Structure & Expenditure</h2>
                <p className="text-sm text-slate-500">Manage Initial, Replacement, and REC Capital</p>
            </div>
            
            <div className="flex items-center gap-3">
                {/* Search Bar */}
                <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Search className="h-4 w-4 text-slate-400" />
                    </div>
                    <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="Search assets..."
                        className="pl-9 pr-8 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none w-64 shadow-sm"
                    />
                    {searchTerm && (
                        <button 
                            onClick={() => setSearchTerm('')}
                            className="absolute inset-y-0 right-0 pr-2 flex items-center text-slate-400 hover:text-slate-600"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    )}
                </div>

                <button 
                    onClick={() => setIsAddHeadOpen(true)}
                    className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-lg flex items-center gap-2 shadow-sm transition-all text-sm font-bold"
                >
                    <Folder className="w-4 h-4" /> Add Head Title
                </button>
            </div>
        </div>

        {/* HIERARCHICAL VIEW */}
        <div className="space-y-6">
            {Object.entries(structure).length === 0 && (
                <div className="p-12 text-center border-2 border-dashed border-slate-300 rounded-xl bg-slate-50 text-slate-400">
                    <Layers className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p className="font-medium">Model Structure is Empty</p>
                    <p className="text-sm">Start by adding a "Capital Head Title" to organize your assets.</p>
                </div>
            )}

            {(Object.entries(structure) as [string, string[]][]).map(([headName, subHeads], index) => {
                // Filter Check: If searching, only render Heads that have matching items
                const headHasMatches = filteredItems.some(i => i.capitalHead === headName);
                if (searchTerm && !headHasMatches) return null;

                // Auto-expand if searching, otherwise use local state
                const isCollapsed = searchTerm ? false : collapsedGroups[headName];
                
                return (
                <div 
                    key={headName} 
                    className="bg-white rounded-lg border border-slate-300 shadow-sm overflow-hidden animate-in fade-in duration-300 transition-transform"
                    draggable={!searchTerm} // Disable drag when searching
                    onDragStart={(e) => handleDragStart(e, index)}
                    onDragEnter={(e) => handleDragEnter(e, index)}
                    onDragEnd={handleDragEnd}
                    onDragOver={(e) => e.preventDefault()}
                >
                    {/* Head Header - Clickable for Collapse */}
                    <div 
                        className={`bg-slate-100 px-4 py-4 border-b border-slate-200 flex justify-between items-center select-none group/header ${!searchTerm ? 'cursor-move' : ''}`}
                    >
                        <div 
                            className="flex items-center gap-3 flex-1 cursor-pointer"
                            onClick={() => toggleGroup(headName)}
                        >
                            {!searchTerm && (
                                <GripVertical className="w-4 h-4 text-slate-300 group-hover/header:text-slate-500 cursor-move" />
                            )}
                            <div className="text-slate-500">
                                {isCollapsed ? <ChevronRight className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                            </div>
                            <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-700 font-bold flex items-center justify-center text-sm border border-slate-300">
                                {index + 1}
                            </div>
                            <FolderOpen className="w-5 h-5 text-indigo-600" />
                            <h3 className="text-lg font-bold text-slate-800">
                                {headName}
                                {searchTerm && <span className="ml-2 text-xs font-normal text-slate-500 bg-white px-2 py-0.5 rounded-full border border-slate-200">Matching Results</span>}
                            </h3>
                        </div>
                        {!searchTerm && (
                        <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                            <button 
                                onClick={() => handleDirectAdd(headName)}
                                className="text-xs bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 px-3 py-1.5 rounded flex items-center gap-2 font-bold text-indigo-700"
                            >
                                <FilePlus className="w-3 h-3" /> Add Item
                            </button>
                            <div className="w-px h-4 bg-slate-300 mx-1"></div>
                            <button 
                                onClick={() => setIsAddSubHeadOpen({head: headName})}
                                className="text-xs bg-white border border-slate-300 hover:bg-slate-50 px-3 py-1.5 rounded flex items-center gap-2 font-medium text-slate-700"
                            >
                                <Plus className="w-3 h-3" /> Add Head
                            </button>
                            <button
                                onClick={(e) => { onDeleteHeadStructure(headName); }}
                                className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                                title="Delete Head Title"
                            >
                                <Trash2 className="w-4 h-4" />
                            </button>
                        </div>
                        )}
                    </div>

                    {!isCollapsed && (
                        <div className="p-6 bg-slate-50/50">
                            {subHeads.length === 0 && (
                                <div className="text-sm text-slate-400 italic pl-8">No Heads defined. Add a Head or click 'Add Item' to create a General group.</div>
                            )}

                            <div className="space-y-6">
                                {subHeads.map(subHeadName => {
                                    // Filter Logic for SubHead
                                    const groupItems = filteredItems.filter(i => i.capitalHead === headName && i.capitalSubHead === subHeadName);
                                    
                                    // If searching and this subhead has no matches, hide it
                                    if (searchTerm && groupItems.length === 0) return null;
                                    
                                    return (
                                        <div key={subHeadName} className="ml-4 border-l-2 border-indigo-200 pl-4">
                                            <div className="flex justify-between items-center mb-3">
                                                <h4 className="font-semibold text-slate-700 flex items-center gap-2 group">
                                                    <span className="w-2 h-2 rounded-full bg-indigo-400"></span>
                                                    {subHeadName}
                                                    {!searchTerm && (
                                                    <button
                                                        onClick={(e) => { e.stopPropagation(); onDeleteSubHeadStructure(headName, subHeadName); }}
                                                        className="ml-2 p-1.5 text-slate-300 hover:text-red-500 rounded transition-colors opacity-0 group-hover:opacity-100"
                                                        title="Delete Head"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                    )}
                                                </h4>
                                                {!searchTerm && (
                                                <button 
                                                    onClick={() => handleInitiateAddItem(headName, subHeadName)}
                                                    className="text-xs bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded flex items-center gap-2"
                                                >
                                                    <Plus className="w-3 h-3" /> 3. Add Item
                                                </button>
                                                )}
                                            </div>

                                            {groupItems.length > 0 ? (
                                                <div className="bg-white rounded border border-slate-200 overflow-x-auto">
                                                    <table className="w-full text-left text-sm whitespace-nowrap">
                                                        <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                                                            <tr>
                                                                <th className="px-4 py-2 sticky left-0 bg-slate-50 z-10 border-r border-slate-200">Sub-Nature / Particulars</th>
                                                                <th className="px-4 py-2 text-right border-r border-slate-200">Total (Lakhs)</th>
                                                                {years.map(y => (
                                                                <th key={y} className="px-3 py-2 text-right min-w-[80px] bg-slate-50/50">
                                                                    Y{y} (L)
                                                                </th>
                                                                ))}
                                                            </tr>
                                                        </thead>
                                                        <tbody className="divide-y divide-slate-100">
                                                            {groupItems.map(item => {
                                                                const total = item.amountVector.reduce((sum, v) => sum + v.amount, 0);
                                                                const isReplacement = !!item.parentId;
                                                                const vectorMap = item.amountVector.reduce((acc, curr) => {
                                                                    acc[curr.year] = curr.amount;
                                                                    return acc;
                                                                }, {} as Record<number, number>);
                                                                const isRegistry = !!item.registrySnapshot;
                                                                
                                                                // Display Name Logic: Manual Name > Registry Name > Sub-Nature
                                                                const displayPrimary = item.name || item.registrySnapshot?.name || item.capitalSubNature;
                                                                // Show Sub-Head (Level 3) and Group (Level 4) if present
                                                                const displaySecondary = [item.capitalGroup, item.capitalComponent, item.capitalSubNature].filter(Boolean).join(' • ');

                                                                return (
                                                                    <tr key={item.id} className="hover:bg-slate-50 group">
                                                                        <td className="px-4 py-2 sticky left-0 bg-white group-hover:bg-slate-50 z-10 border-r border-slate-100 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]">
                                                                            <div className="flex justify-between items-start gap-4">
                                                                                <div className="flex items-center gap-2">
                                                                                    {isReplacement && <ArrowRightLeft className="w-3 h-3 text-slate-400 rotate-90 shrink-0" />}
                                                                                    <div className="min-w-0">
                                                                                        <div className="font-bold text-slate-800 flex items-center gap-2 flex-wrap">
                                                                                            <span className="truncate">{displayPrimary}</span>
                                                                                            {isRegistry && <span className="text-[10px] bg-indigo-100 text-indigo-700 px-1 rounded border border-indigo-200 whitespace-nowrap">REG</span>}
                                                                                        </div>
                                                                                        <div className="flex items-center gap-2 mt-0.5">
                                                                                            {displaySecondary && (
                                                                                                <div className="text-xs text-slate-400 truncate max-w-[200px]" title={displaySecondary}>
                                                                                                    {displaySecondary} {isReplacement && '(Rep)'}
                                                                                                </div>
                                                                                            )}
                                                                                            <div className="flex gap-1">
                                                                                                {item.depreciable && <span className="px-1 py-0.5 bg-blue-50 text-blue-600 text-[9px] rounded border border-blue-100 font-bold leading-none">DEP</span>}
                                                                                                {item.replacementAllowed && <span className="px-1 py-0.5 bg-green-50 text-green-600 text-[9px] rounded border border-green-100 font-bold leading-none">REP</span>}
                                                                                            </div>
                                                                                        </div>
                                                                                    </div>
                                                                                </div>
                                                                                
                                                                                {/* Hover Actions */}
                                                                                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-white/80 backdrop-blur-sm rounded-lg px-1 shadow-sm border border-slate-100 -mr-2">
                                                                                     <button 
                                                                                        onClick={() => handleEditItem(item)} 
                                                                                        className="p-1.5 text-slate-400 hover:text-indigo-600 rounded transition-colors" 
                                                                                        title="Edit"
                                                                                     >
                                                                                        <Pencil className="w-3.5 h-3.5" />
                                                                                     </button>
                                                                                     <button 
                                                                                        onClick={(e) => { e.stopPropagation(); setItemToDelete(item); }} 
                                                                                        className="p-1.5 text-slate-400 hover:text-red-600 rounded transition-colors" 
                                                                                        title="Delete"
                                                                                     >
                                                                                        <Trash2 className="w-3.5 h-3.5" />
                                                                                     </button>
                                                                                </div>
                                                                            </div>
                                                                        </td>
                                                                        <td className="px-4 py-2 text-right font-mono font-bold text-slate-700 border-r border-slate-100">
                                                                            {total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                                        </td>
                                                                        {years.map(y => (
                                                                            <td key={y} className={`px-3 py-2 text-right font-mono text-xs ${vectorMap[y] ? 'text-slate-800' : 'text-slate-300'}`}>
                                                                                {vectorMap[y] ? vectorMap[y].toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '-'}
                                                                            </td>
                                                                        ))}
                                                                    </tr>
                                                                );
                                                            })}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            ) : (
                                                <div className="p-4 bg-slate-100 rounded text-center text-xs text-slate-400 border border-dashed border-slate-200">
                                                    No items in this sub-group.
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>
                );
            })}
        </div>

        {/* Modal: Add Head */}
        {isAddHeadOpen && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                <div className="bg-white p-6 rounded-lg shadow-xl w-96">
                    <h3 className="font-bold text-lg mb-4">Add Capital Head Title</h3>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Select Head Title</label>
                    <select 
                      className="w-full border p-2 rounded mb-4"
                      value={tempSelection}
                      onChange={e => setTempSelection(e.target.value)}
                    >
                        <option value="">Select...</option>
                        {headOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                    </select>
                    <div className="flex justify-end gap-2">
                        <button onClick={() => {setIsAddHeadOpen(false); setTempSelection('');}} className="px-4 py-2 text-slate-600">Cancel</button>
                        <button onClick={confirmAddHead} disabled={!tempSelection} className="px-4 py-2 bg-slate-900 text-white rounded disabled:opacity-50">Create Title</button>
                    </div>
                </div>
            </div>
        )}

        {/* Modal: Add SubHead */}
        {isAddSubHeadOpen && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                <div className="bg-white p-6 rounded-lg shadow-xl w-96">
                    <h3 className="font-bold text-lg mb-2">Add Head</h3>
                    <p className="text-sm text-slate-500 mb-4">Adding to: <strong>{isAddSubHeadOpen.head}</strong></p>
                    
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Select Head</label>
                    <select 
                      className="w-full border p-2 rounded mb-4"
                      value={tempSelection}
                      onChange={e => setTempSelection(e.target.value)}
                    >
                        <option value="">Select...</option>
                        {availableSubHeads.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                    </select>
                    {availableSubHeads.length === 0 && (
                        <p className="text-xs text-red-500 mb-2">No heads configured for this title. Go to Configuration tab.</p>
                    )}
                    <div className="flex justify-end gap-2">
                        <button onClick={() => {setIsAddSubHeadOpen(null); setTempSelection('');}} className="px-4 py-2 text-slate-600">Cancel</button>
                        <button onClick={confirmAddSubHead} disabled={!tempSelection} className="px-4 py-2 bg-slate-900 text-white rounded disabled:opacity-50">Create Head</button>
                    </div>
                </div>
            </div>
        )}

        {/* DELETE CONFIRMATION MODAL */}
        {itemToDelete && (
            <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[60] p-4 animate-in fade-in duration-200">
                <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden">
                    <div className="bg-red-50 px-6 py-4 border-b border-red-100 flex items-center gap-3">
                        <div className="bg-red-100 p-2 rounded-full">
                            <AlertTriangle className="w-6 h-6 text-red-600" />
                        </div>
                        <h3 className="font-bold text-red-900 text-lg">Confirm Deletion</h3>
                    </div>
                    <div className="p-6">
                        <p className="text-slate-600 mb-2">Are you sure you want to delete this capital item?</p>
                        <div className="bg-slate-50 p-3 rounded border border-slate-200 font-medium text-slate-800 text-sm">
                            {itemToDelete.name || itemToDelete.capitalSubNature}
                        </div>
                        <p className="text-xs text-slate-400 mt-4">This action cannot be undone. Associated lifecycle plans will also be removed.</p>
                    </div>
                    <div className="bg-slate-50 px-6 py-4 flex justify-end gap-3 border-t border-slate-100">
                        <button 
                            onClick={() => setItemToDelete(null)} 
                            className="px-4 py-2 text-slate-600 hover:bg-slate-200 rounded-lg text-sm font-medium"
                        >
                            Cancel
                        </button>
                        <button 
                            onClick={confirmDelete} 
                            className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm font-bold shadow-sm"
                        >
                            Delete Item
                        </button>
                    </div>
                </div>
            </div>
        )}

        {/* Main Capital Form */}
        {isFormOpen && (
          <CapitalForm 
              onSave={handleSaveItem} 
              onCancel={() => { 
                  setIsFormOpen(false); 
                  setReplacementParent(undefined); 
                  setEditingItem(undefined); 
                  setActiveHead(null); 
                  setActiveSubHead(null); 
              }}
              parentItem={replacementParent}
              initialData={editingItem ? editingItem : (replacementParent ? undefined : {
                  ...DEFAULT_CAPITAL_ITEM,
                  capitalHead: activeHead || DEFAULT_CAPITAL_ITEM.capitalHead,
                  capitalSubHead: activeSubHead || DEFAULT_CAPITAL_ITEM.capitalSubHead
              })}
              fixedClassification={!!activeHead && !!activeSubHead}
              
              // Dependency Maps
              structure={structure}
              natureMap={subNatureOptions}
              
              headOptions={headOptions}
              natureOptions={natureOptions}
              operationOptions={operationOptions}
              registryOptions={registryItems}
              inflationOptions={inflationOptions} // PASSED CORRECTLY HERE
              floatEnginePercent={floatEnginePercent}
              modelLife={modelLife} // Passing dynamic model life to form
          />
        )}
    </div>
  );
};
