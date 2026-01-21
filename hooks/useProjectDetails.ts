

import { useState, useEffect } from 'react';
import { ProjectScalers, VariantScalers, MiningType, ProjectType, VariantType } from '../types';

// Default Initial State
const DEFAULT_PROJECT: ProjectScalers = {
    uuid: '', // Will be generated
    internalJobNo: 'JOB-2024-001',
    sapWbsCode: 'WBS-AA-001',
    projectDisplayName: 'New Project',
    miningType: MiningType.Opencast,
    targetOutput: 4.0, // MTPA
    constructionYear: 3, // Default Construction Period
    targetYear: 8, // Default Target/Peak Year
    projectType: ProjectType.Brownfield,
    projectLife: 25,
    modelVectorLife: 25, // Auto-calc
    discountRate: 10.0,
    corporateTaxRate: 25.17
};

const DEFAULT_VARIANT: VariantScalers = {
    variantName: 'Base Variant',
    variantNo: 'I', // Default
    variantType: VariantType.Departmental,
    debtEquityRatio: '0%',
    residualValueRate: 0,
    inflationBase: 'WPI-2024',
    capacityUtilisationParams: 'Standard Norms (85%)',
    equityDiscountRate: 12.0,
    loanRepaymentParams: '10 Years / Moratorium 2',
    workingCapitalInterestParams: '10.5% p.a.',
    fixedCostOpexPercent: 15.0,
    normsParameterConfig: 'CIL Standard Norms 2024',
    floatEnginePercent: 12.5 // Default
};

export function useProjectDetails(initialProject?: ProjectScalers, initialVariant?: VariantScalers) {
    const [project, setProject] = useState<ProjectScalers>(initialProject || { ...DEFAULT_PROJECT, uuid: crypto.randomUUID() });
    const [variant, setVariant] = useState<VariantScalers>(initialVariant || DEFAULT_VARIANT);

    // Auto-Calculate Model Vector Life when Project Life changes
    useEffect(() => {
        const calculatedLife = Math.min(25, project.projectLife);
        if (calculatedLife !== project.modelVectorLife) {
            setProject(prev => ({ ...prev, modelVectorLife: calculatedLife }));
        }
    }, [project.projectLife]);

    // Sync if props change (e.g. switching between projects/variants in the view)
    useEffect(() => {
        if (initialProject) setProject(initialProject);
    }, [initialProject]);

    useEffect(() => {
        if (initialVariant) setVariant(initialVariant);
    }, [initialVariant]);

    const updateProject = (field: keyof ProjectScalers, value: any) => {
        setProject(prev => ({ ...prev, [field]: value }));
    };

    const updateVariant = (field: keyof VariantScalers, value: any) => {
        setVariant(prev => ({ ...prev, [field]: value }));
    };

    return {
        project,
        variant,
        updateProject,
        updateVariant
    };
}
