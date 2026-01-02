'use client';

import { useState, useEffect } from 'react';
import { DCFInputs } from '@/types';

interface Props {
    initialInputs: { bear: DCFInputs; base: DCFInputs; bull: DCFInputs };
    onInputsChange: (allInputs: { bear: DCFInputs; base: DCFInputs; bull: DCFInputs }) => void;
}

export default function DCFInputControls({ initialInputs, onInputsChange }: Props) {
    const [activeScenario, setActiveScenario] = useState<'bear' | 'base' | 'bull'>('base');
    const [linkScenarios, setLinkScenarios] = useState(true);
    const [inputs, setInputs] = useState(initialInputs);

    useEffect(() => {
        setInputs(initialInputs);
    }, [initialInputs]);

    const handleChange = (field: keyof DCFInputs, value: number) => {
        let newInputs: typeof inputs;
        if (linkScenarios) {
            const currentValue = inputs[activeScenario][field];
            const delta = value - currentValue;
            newInputs = {
                bear: { ...inputs.bear, [field]: Math.max(0.001, inputs.bear[field] + delta) },
                base: { ...inputs.base, [field]: Math.max(0.001, inputs.base[field] + delta) },
                bull: { ...inputs.bull, [field]: Math.max(0.001, inputs.bull[field] + delta) },
            };
        } else {
            newInputs = { ...inputs, [activeScenario]: { ...inputs[activeScenario], [field]: value } };
        }
        setInputs(newInputs);
        onInputsChange(newInputs);
    };

    const currentInputs = inputs[activeScenario];

    const fields = [
        { key: 'revenueGrowthRate' as const, label: 'Growth Rate', min: -0.1, max: 0.5, step: 0.005, format: (v: number) => `${(v * 100).toFixed(1)}%` },
        { key: 'fcfMargin' as const, label: 'FCF Margin', min: 0.01, max: 0.5, step: 0.005, format: (v: number) => `${(v * 100).toFixed(1)}%` },
        { key: 'discountRate' as const, label: 'WACC', min: 0.05, max: 0.2, step: 0.005, format: (v: number) => `${(v * 100).toFixed(1)}%` },
        { key: 'terminalGrowthRate' as const, label: 'Terminal Growth', min: 0.01, max: 0.05, step: 0.0025, format: (v: number) => `${(v * 100).toFixed(2)}%` },
        { key: 'projectionYears' as const, label: 'Years', min: 5, max: 20, step: 1, format: (v: number) => `${v}` },
    ];

    return (
        <div className="card space-y-4">
            <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">Assumptions</h3>
                <button
                    onClick={() => setLinkScenarios(!linkScenarios)}
                    className={`text-xs px-2 py-1 rounded ${linkScenarios ? 'bg-[var(--accent-blue-dim)] text-[var(--accent-blue)]' : 'text-[var(--text-tertiary)]'}`}
                >
                    {linkScenarios ? 'Linked' : 'Unlinked'}
                </button>
            </div>

            {!linkScenarios && (
                <div className="flex gap-1">
                    {(['bear', 'base', 'bull'] as const).map((s) => (
                        <button
                            key={s}
                            onClick={() => setActiveScenario(s)}
                            className={`flex-1 py-1.5 text-xs font-medium rounded ${activeScenario === s
                                    ? 'bg-[var(--bg-tertiary)] text-[var(--text-primary)]'
                                    : 'text-[var(--text-tertiary)]'
                                }`}
                        >
                            {s.charAt(0).toUpperCase() + s.slice(1)}
                        </button>
                    ))}
                </div>
            )}

            <div className="space-y-4">
                {fields.map(({ key, label, min, max, step, format }) => (
                    <div key={key}>
                        <div className="flex justify-between mb-1.5">
                            <span className="text-xs text-[var(--text-tertiary)]">{label}</span>
                            <span className="text-xs text-mono text-[var(--text-secondary)]">
                                {format(linkScenarios ? inputs.base[key] : currentInputs[key])}
                            </span>
                        </div>
                        <input
                            type="range"
                            min={min}
                            max={max}
                            step={step}
                            value={linkScenarios ? inputs.base[key] : currentInputs[key]}
                            onChange={(e) => handleChange(key, parseFloat(e.target.value))}
                            className="slider"
                        />
                    </div>
                ))}
            </div>

            <button
                onClick={() => { setInputs(initialInputs); onInputsChange(initialInputs); }}
                className="w-full py-2 text-xs text-[var(--text-tertiary)] hover:text-[var(--text-secondary)] transition-colors"
            >
                Reset defaults
            </button>
        </div>
    );
}
