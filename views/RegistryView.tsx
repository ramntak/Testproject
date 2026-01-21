import React, { useState } from 'react';
import { HEMMRegistryItem } from '../types';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { RegistryForm } from '../components/RegistryForm';

interface Props {
  items: HEMMRegistryItem[];
  onSave: (item: HEMMRegistryItem) => void;
  onDelete: (id: string) => void;
}

export const RegistryView: React.FC<Props> = ({ items, onSave, onDelete }) => {
  const [isRegistryFormOpen, setIsRegistryFormOpen] = useState(false);
  const [editingRegistryItem, setEditingRegistryItem] = useState<HEMMRegistryItem | undefined>(undefined);

  const handleSave = (item: HEMMRegistryItem) => {
    onSave(item);
    setIsRegistryFormOpen(false);
    setEditingRegistryItem(undefined);
  };

  const handleEdit = (item: HEMMRegistryItem) => {
    setEditingRegistryItem(item);
    setIsRegistryFormOpen(true);
  };

  return (
    <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-6">
            <div>
                <h2 className="text-xl font-bold text-slate-800">HEMM & Vehicle Master Registry</h2>
                <p className="text-sm text-slate-500">Centralized Asset Database for Valuation</p>
            </div>
            <button 
                onClick={() => { setEditingRegistryItem(undefined); setIsRegistryFormOpen(true); }}
                className="bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 hover:bg-slate-800 transition-colors"
            >
                <Plus className="w-4 h-4" /> New Registry Item
            </button>
        </div>
        
        <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
            <table className="w-full text-left text-sm">
                <thead className="bg-slate-100 text-slate-700 font-bold uppercase text-xs">
                    <tr>
                        <th className="px-6 py-3">Code</th>
                        <th className="px-6 py-3">Asset Name</th>
                        <th className="px-6 py-3">Type</th>
                        <th className="px-6 py-3">Capacity</th>
                        <th className="px-6 py-3 text-right">Base Price</th>
                        <th className="px-6 py-3 text-right">GST %</th>
                        <th className="px-6 py-3 text-right">Total Unit Price</th>
                        <th className="px-6 py-3 text-center">Life (Yrs)</th>
                        <th className="px-6 py-3 text-right">Actions</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                    {items.map(item => (
                        <tr key={item.id} className="hover:bg-slate-50 group">
                            <td className="px-6 py-3 font-mono text-slate-600">{item.code}</td>
                            <td className="px-6 py-3 font-medium text-slate-900">{item.name}</td>
                            <td className="px-6 py-3">
                                <span className={`px-2 py-1 rounded text-[10px] font-bold ${item.type === 'HEMM' ? 'bg-orange-100 text-orange-700' : 'bg-blue-100 text-blue-700'}`}>
                                    {item.type}
                                </span>
                            </td>
                            <td className="px-6 py-3 text-slate-600">{item.capacity}</td>
                            <td className="px-6 py-3 text-right font-mono">{item.basePrice.toLocaleString()}</td>
                            <td className="px-6 py-3 text-right text-slate-500">{item.gst}%</td>
                            <td className="px-6 py-3 text-right font-bold text-slate-800">{item.totalUnitPrice.toLocaleString()}</td>
                            <td className="px-6 py-3 text-center">{item.life}</td>
                            <td className="px-6 py-3 text-right">
                                <div className="flex justify-end gap-2">
                                    <button 
                                        onClick={() => handleEdit(item)}
                                        className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded"
                                        title="Edit"
                                    >
                                        <Pencil className="w-4 h-4" />
                                    </button>
                                    <button 
                                        onClick={() => onDelete(item.id)}
                                        className="p-1.5 text-red-500 hover:bg-red-50 rounded"
                                        title="Delete"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </td>
                        </tr>
                    ))}
                    {items.length === 0 && (
                        <tr>
                            <td colSpan={9} className="px-6 py-8 text-center text-slate-400 italic">
                                Registry is empty. Click "New Registry Item" to add assets.
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>

        {isRegistryFormOpen && (
          <RegistryForm 
            initialData={editingRegistryItem}
            onSave={handleSave}
            onCancel={() => { setIsRegistryFormOpen(false); setEditingRegistryItem(undefined); }}
          />
        )}
    </div>
  );
};