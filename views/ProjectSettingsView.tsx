
import React from 'react';
import { ProjectScalers, VariantScalers, MiningType, ProjectType, VariantType } from '../types';
import { Briefcase, Activity, Settings, Hash, Calendar, PieChart } from 'lucide-react';

interface Props {
    project: ProjectScalers;
    variant: VariantScalers;
    updateProject: (field: keyof ProjectScalers, value: any) => void;
    updateVariant: (field: keyof VariantScalers, value: any) => void;
    mode: 'project_dashboard' | 'variant_editor'; // New Prop
}

// Move components outside to avoid re-creation on render and fix type inference issues
const InputGroup = ({ label, children }: { label: string, children?: React.ReactNode }) => (
    <div className="mb-4">
        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">{label}</label>
        {children}
    </div>
);

const TextInput = ({ value, onChange, disabled = false, type = "text", placeholder = "" }: any) => (
    <input 
        type={type} 
        value={value} 
        onChange={onChange} 
        disabled={disabled}
        placeholder={placeholder}
        className={`w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none ${disabled ? 'bg-slate-100 text-slate-500' : 'bg-white text-slate-900'}`}
    />
);

const SelectInput = ({ value, onChange, options, disabled = false }: any) => (
    <select 
        value={value} 
        onChange={onChange}
        disabled={disabled}
        className={`w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none ${disabled ? 'bg-slate-100 text-slate-500' : 'bg-white text-slate-900'}`}
    >
        {options.map((opt: string) => (
            <option key={opt} value={opt}>{opt}</option>
        ))}
    </select>
);

export const ProjectSettingsView: React.FC<Props> = ({ project, variant, updateProject, updateVariant, mode }) => {

    const isProjectReadOnly = mode === 'variant_editor'; // Project scalers are frozen in variant view
    const showVariantSettings = mode === 'variant_editor'; // Variant scalers only shown in variant view

    return (
        <div className="max-w-7xl mx-auto pb-12">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h2 className="text-xl font-bold text-slate-800">
                        {mode === 'project_dashboard' ? 'Project Definition' : 'Variant Configuration'}
                    </h2>
                    <p className="text-sm text-slate-500">
                        {mode === 'project_dashboard' 
                            ? 'Manage global project parameters. These will be frozen inside variants.' 
                            : 'Variant-specific assumptions and configuration.'}
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                
                {/* 1. PROJECT LEVEL SCALERS */}
                <div className={`bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden ${isProjectReadOnly ? 'opacity-80' : ''}`}>
                    <div className="bg-slate-900 px-6 py-4 flex items-center gap-2 justify-between">
                        <div className="flex items-center gap-2">
                            <Briefcase className="w-5 h-5 text-indigo-400" />
                            <h3 className="font-bold text-white">Project Level Scalers</h3>
                        </div>
                        {isProjectReadOnly && <span className="text-[10px] bg-slate-700 text-white px-2 py-1 rounded">FROZEN</span>}
                    </div>
                    <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="col-span-full">
                            <InputGroup label="Project Display Name">
                                <TextInput 
                                    value={project.projectDisplayName} 
                                    onChange={(e: any) => updateProject('projectDisplayName', e.target.value)} 
                                    disabled={isProjectReadOnly}
                                />
                            </InputGroup>
                        </div>
                        
                        <InputGroup label="Project UUID">
                            <div className="flex items-center gap-2">
                                <Hash className="w-4 h-4 text-slate-400" />
                                <TextInput value={project.uuid} disabled={true} />
                            </div>
                        </InputGroup>

                        <InputGroup label="Internal Job No.">
                             <TextInput 
                                value={project.internalJobNo} 
                                onChange={(e: any) => updateProject('internalJobNo', e.target.value)} 
                                disabled={isProjectReadOnly}
                            />
                        </InputGroup>

                        <InputGroup label="SAP WBS Code">
                             <TextInput 
                                value={project.sapWbsCode} 
                                onChange={(e: any) => updateProject('sapWbsCode', e.target.value)} 
                                disabled={isProjectReadOnly}
                            />
                        </InputGroup>

                        <InputGroup label="Mining Type">
                            <SelectInput 
                                value={project.miningType} 
                                onChange={(e: any) => updateProject('miningType', e.target.value)}
                                options={Object.values(MiningType)} 
                                disabled={isProjectReadOnly}
                            />
                        </InputGroup>

                        <InputGroup label="Target Output (MTPA)">
                             <TextInput 
                                type="number"
                                value={project.targetOutput} 
                                onChange={(e: any) => updateProject('targetOutput', parseFloat(e.target.value))} 
                                disabled={isProjectReadOnly}
                            />
                        </InputGroup>

                        <InputGroup label="Project Type">
                            <SelectInput 
                                value={project.projectType} 
                                onChange={(e: any) => updateProject('projectType', e.target.value)}
                                options={Object.values(ProjectType)} 
                                disabled={isProjectReadOnly}
                            />
                        </InputGroup>

                        <InputGroup label="Construction Period (Years)">
                             <TextInput 
                                type="number"
                                value={project.constructionYear || 3} 
                                onChange={(e: any) => updateProject('constructionYear', parseFloat(e.target.value))} 
                                disabled={isProjectReadOnly}
                            />
                        </InputGroup>

                        <InputGroup label="Target Year (Peak Capacity)">
                             <TextInput 
                                type="number"
                                value={project.targetYear || 8} 
                                onChange={(e: any) => updateProject('targetYear', parseFloat(e.target.value))} 
                                disabled={isProjectReadOnly}
                            />
                        </InputGroup>

                        <InputGroup label="Project Life (Years)">
                             <div className="flex items-center gap-2">
                                <Calendar className="w-4 h-4 text-slate-400" />
                                <TextInput 
                                    type="number"
                                    value={project.projectLife} 
                                    onChange={(e: any) => updateProject('projectLife', parseFloat(e.target.value))} 
                                    disabled={isProjectReadOnly}
                                />
                            </div>
                        </InputGroup>

                        <InputGroup label="Model Vector Life">
                             <TextInput value={project.modelVectorLife + " Years"} disabled={true} />
                             <p className="text-[10px] text-slate-400 mt-1">Auto-calc: min(25, Project Life)</p>
                        </InputGroup>

                        <InputGroup label="Discount Rate (%)">
                             <TextInput 
                                type="number"
                                value={project.discountRate} 
                                onChange={(e: any) => updateProject('discountRate', parseFloat(e.target.value))} 
                                disabled={isProjectReadOnly}
                            />
                        </InputGroup>

                        <InputGroup label="Corp. Tax Rate (%)">
                             <TextInput 
                                type="number"
                                value={project.corporateTaxRate} 
                                onChange={(e: any) => updateProject('corporateTaxRate', parseFloat(e.target.value))} 
                                disabled={isProjectReadOnly}
                            />
                        </InputGroup>
                    </div>
                </div>

                {showVariantSettings && (
                    <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
                        {/* 2. VARIANT LEVEL SCALERS */}
                        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                            <div className="bg-indigo-900 px-6 py-4 flex items-center gap-2">
                                <Activity className="w-5 h-5 text-indigo-400" />
                                <h3 className="font-bold text-white">Variant Level Scalers</h3>
                            </div>
                            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="col-span-full grid grid-cols-3 gap-4">
                                    <div className="col-span-2">
                                        <InputGroup label="Variant Name">
                                            <TextInput 
                                                value={variant.variantName} 
                                                onChange={(e: any) => updateVariant('variantName', e.target.value)} 
                                            />
                                        </InputGroup>
                                    </div>
                                    <InputGroup label="Variant No.">
                                        <TextInput 
                                            value={variant.variantNo} 
                                            onChange={(e: any) => updateVariant('variantNo', e.target.value)}
                                            placeholder="e.g. I, II, III" 
                                        />
                                    </InputGroup>
                                </div>
                                
                                <InputGroup label="Variant Type">
                                    <SelectInput 
                                        value={variant.variantType} 
                                        onChange={(e: any) => updateVariant('variantType', e.target.value)}
                                        options={Object.values(VariantType)} 
                                    />
                                </InputGroup>

                                <InputGroup label="Debt-Equity Ratio">
                                    <TextInput 
                                        value={variant.debtEquityRatio} 
                                        onChange={(e: any) => updateVariant('debtEquityRatio', e.target.value)}
                                        placeholder="e.g. 70:30" 
                                    />
                                </InputGroup>

                                <InputGroup label="Residual Value Rate (%)">
                                    <TextInput 
                                        type="number"
                                        value={variant.residualValueRate} 
                                        onChange={(e: any) => updateVariant('residualValueRate', parseFloat(e.target.value))} 
                                    />
                                    <p className="text-[10px] text-slate-400 mt-1">Default 0% (No inflow at end)</p>
                                </InputGroup>

                                <InputGroup label="Inflation Base">
                                    <TextInput 
                                        value={variant.inflationBase} 
                                        onChange={(e: any) => updateVariant('inflationBase', e.target.value)} 
                                    />
                                </InputGroup>

                                <div className="col-span-full">
                                    <InputGroup label="Capacity & Utilisation Parameters">
                                        <TextInput 
                                            value={variant.capacityUtilisationParams} 
                                            onChange={(e: any) => updateVariant('capacityUtilisationParams', e.target.value)} 
                                        />
                                    </InputGroup>
                                </div>
                                
                                <InputGroup label="Float Engine for HEMM (%)">
                                    <TextInput 
                                        type="number"
                                        value={variant.floatEnginePercent} 
                                        onChange={(e: any) => updateVariant('floatEnginePercent', parseFloat(e.target.value))} 
                                    />
                                </InputGroup>

                            </div>
                        </div>

                        {/* 3. OTHER CONFIGURATION */}
                        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                            <div className="bg-slate-100 px-6 py-4 flex items-center gap-2 border-b border-slate-200">
                                <Settings className="w-5 h-5 text-slate-500" />
                                <h3 className="font-bold text-slate-700">Other Configuration</h3>
                            </div>
                            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                                <InputGroup label="Equity Discount Rate (%)">
                                    <TextInput 
                                        type="number"
                                        value={variant.equityDiscountRate} 
                                        onChange={(e: any) => updateVariant('equityDiscountRate', parseFloat(e.target.value))} 
                                    />
                                </InputGroup>

                                <InputGroup label="Fixed Cost % (OPEX)">
                                    <TextInput 
                                        type="number"
                                        value={variant.fixedCostOpexPercent} 
                                        onChange={(e: any) => updateVariant('fixedCostOpexPercent', parseFloat(e.target.value))} 
                                    />
                                </InputGroup>

                                <div className="col-span-full">
                                    <InputGroup label="Loan Repayment Params">
                                        <TextInput 
                                            value={variant.loanRepaymentParams} 
                                            onChange={(e: any) => updateVariant('loanRepaymentParams', e.target.value)} 
                                        />
                                    </InputGroup>
                                </div>

                                <div className="col-span-full">
                                    <InputGroup label="Working Capital Interest Params">
                                        <TextInput 
                                            value={variant.workingCapitalInterestParams} 
                                            onChange={(e: any) => updateVariant('workingCapitalInterestParams', e.target.value)} 
                                        />
                                    </InputGroup>
                                </div>

                                <div className="col-span-full">
                                    <InputGroup label="Norms Parameter Config">
                                        <TextInput 
                                            value={variant.normsParameterConfig} 
                                            onChange={(e: any) => updateVariant('normsParameterConfig', e.target.value)} 
                                        />
                                    </InputGroup>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
