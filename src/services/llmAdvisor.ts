import type {
  HardwareProfile,
  ModelFitStatus,
  OllamaModelRecommendation,
  WorkloadAssessment,
  WorkloadGoalId,
} from '../types/crm'

interface CatalogModel {
  tag: string
  name: string
  params: string
  downloadGb: number
  minVramGb: number
  minRamGb: number
  strength: string
  tierScore: number
}

const OLLAMA_CATALOG: CatalogModel[] = [
  {
    tag: 'qwen2.5:3b',
    name: 'Qwen 2.5 3B',
    params: '3B',
    downloadGb: 2.0,
    minVramGb: 3,
    minRamGb: 6,
    strength: 'Fast lightweight queries & filters',
    tierScore: 1,
  },
  {
    tag: 'llama3.2:3b',
    name: 'Llama 3.2 3B',
    params: '3B',
    downloadGb: 2.0,
    minVramGb: 3,
    minRamGb: 6,
    strength: 'Quick summaries on low VRAM / CPU',
    tierScore: 1,
  },
  {
    tag: 'qwen2.5:7b',
    name: 'Qwen 2.5 7B',
    params: '7B',
    downloadGb: 4.7,
    minVramGb: 6,
    minRamGb: 12,
    strength: 'Standard SQL + JSON schema mapping',
    tierScore: 2,
  },
  {
    tag: 'llama3.1:8b',
    name: 'Llama 3.1 8B',
    params: '8B',
    downloadGb: 4.9,
    minVramGb: 6,
    minRamGb: 12,
    strength: 'Balanced CRM Q&A & explanations',
    tierScore: 2,
  },
  {
    tag: 'qwen2.5:14b',
    name: 'Qwen 2.5 14B',
    params: '14B',
    downloadGb: 9.0,
    minVramGb: 12,
    minRamGb: 20,
    strength: 'Complex multi-table joins & comparisons',
    tierScore: 3,
  },
  {
    tag: 'qwen2.5-coder:14b',
    name: 'Qwen 2.5 Coder 14B',
    params: '14B',
    downloadGb: 9.0,
    minVramGb: 12,
    minRamGb: 20,
    strength: 'Strict SQL & API query planning',
    tierScore: 3,
  },
  {
    tag: 'qwen2.5:32b',
    name: 'Qwen 2.5 32B',
    params: '32B',
    downloadGb: 19.8,
    minVramGb: 24,
    minRamGb: 36,
    strength: 'Enterprise reasoning & heavy reports',
    tierScore: 4,
  },
  {
    tag: 'llama3.3:70b',
    name: 'Llama 3.3 70B (Q4)',
    params: '70B',
    downloadGb: 42.5,
    minVramGb: 48,
    minRamGb: 64,
    strength: 'Maximum accuracy for large nodes',
    tierScore: 5,
  },
]

export const EMPTY_MANUAL_HARDWARE: HardwareProfile = {
  source: 'manual',
  cpuModel: null,
  cpuCores: null,
  systemRamGb: null,
  freeRamGb: null,
  gpuName: null,
  vramGb: null,
  diskFreeGb: null,
  platform: null,
}

export const WORKLOAD_GOALS: Array<{
  id: WorkloadGoalId
  label: string
  requiredVramGb: number
  requiredRamGb: number
  requiredDiskGb: number
  suggestedModel: string
}> = [
  {
    id: 'lightweight_3b',
    label: 'Lightweight CRM Q&A (3B)',
    requiredVramGb: 3,
    requiredRamGb: 6,
    requiredDiskGb: 5,
    suggestedModel: 'qwen2.5:3b',
  },
  {
    id: 'standard_7b',
    label: 'Standard SQL & Reports (7B–8B)',
    requiredVramGb: 6,
    requiredRamGb: 16,
    requiredDiskGb: 8,
    suggestedModel: 'qwen2.5:7b',
  },
  {
    id: 'analytics_14b',
    label: 'Multi-Table Analytics (14B)',
    requiredVramGb: 12,
    requiredRamGb: 24,
    requiredDiskGb: 14,
    suggestedModel: 'qwen2.5:14b',
  },
  {
    id: 'enterprise_32b',
    label: 'Enterprise Heavy Load (32B+)',
    requiredVramGb: 24,
    requiredRamGb: 48,
    requiredDiskGb: 25,
    suggestedModel: 'qwen2.5:32b',
  },
]

export function recommendOllamaModels(hw: HardwareProfile): OllamaModelRecommendation[] {
  const hasMemorySpecs = hw.vramGb !== null || hw.systemRamGb !== null

  const scored = OLLAMA_CATALOG.map((m) => {
    if (!hasMemorySpecs) {
      return {
        model: m,
        fit: 'unknown' as ModelFitStatus,
        speedEstimate: 'Unknown',
        reason: 'Needs RAM or VRAM spec',
      }
    }

    const diskOk = hw.diskFreeGb === null || hw.diskFreeGb >= m.downloadGb + 2
    let fit: ModelFitStatus = 'incompatible'
    let speedEstimate = 'Insufficient memory'
    let reason = `Needs ${m.minVramGb} GB VRAM or ${m.minRamGb} GB RAM`

    if (!diskOk) {
      fit = 'incompatible'
      reason = `Needs ${m.downloadGb + 2} GB free disk (found ${hw.diskFreeGb} GB)`
    } else if (hw.vramGb !== null && hw.vramGb >= m.minVramGb) {
      fit = 'optimal'
      speedEstimate = hw.vramGb >= m.minVramGb * 1.5 ? '~50 tok/s (GPU)' : '~30 tok/s (GPU)'
      reason = `Fits inside ${hw.vramGb} GB VRAM`
    } else if (hw.systemRamGb !== null && hw.systemRamGb >= m.minRamGb + 4) {
      fit = 'compatible'
      speedEstimate = hw.vramGb && hw.vramGb > 0 ? '~15 tok/s (Hybrid)' : '~10 tok/s (CPU)'
      reason = `Runs in ${hw.systemRamGb} GB system RAM`
    } else if (hw.systemRamGb !== null && hw.systemRamGb >= m.minRamGb) {
      fit = 'tight'
      speedEstimate = '~6 tok/s (Tight RAM)'
      reason = `Tight fit in ${hw.systemRamGb} GB RAM`
    } else {
      const actualRam = hw.systemRamGb !== null ? `${hw.systemRamGb} GB RAM` : 'unknown RAM'
      const actualVram = hw.vramGb !== null ? `${hw.vramGb} GB VRAM` : 'no GPU VRAM'
      reason = `Exceeds ${actualVram} / ${actualRam}`
    }

    return { model: m, fit, speedEstimate, reason }
  })

  const optimal = scored
    .filter((s) => s.fit === 'optimal')
    .sort((a, b) => b.model.tierScore - a.model.tierScore)
  const fallback = scored
    .filter((s) => s.fit === 'compatible')
    .sort((a, b) => b.model.tierScore - a.model.tierScore)

  const bestTag = optimal[0]?.model.tag ?? fallback[0]?.model.tag ?? null

  const rankWeight: Record<ModelFitStatus, number> = {
    optimal: 0,
    compatible: 1,
    tight: 2,
    incompatible: 3,
    unknown: 4,
  }

  return scored
    .map((s) => ({
      tag: s.model.tag,
      name: s.model.name,
      params: s.model.params,
      downloadGb: s.model.downloadGb,
      minVramGb: s.model.minVramGb,
      minRamGb: s.model.minRamGb,
      strength: s.model.strength,
      fit: s.fit,
      recommended: bestTag !== null && s.model.tag === bestTag,
      speedEstimate: s.speedEstimate,
      reason: s.reason,
      pullCommand: `ollama pull ${s.model.tag}`,
    }))
    .sort((a, b) => {
      if (a.recommended !== b.recommended) return a.recommended ? -1 : 1
      return rankWeight[a.fit] - rankWeight[b.fit]
    })
}

export function evaluateWorkloadGoal(
  hw: HardwareProfile,
  goalId: WorkloadGoalId
): WorkloadAssessment {
  const goal = WORKLOAD_GOALS.find((g) => g.id === goalId) ?? WORKLOAD_GOALS[0]
  const vram = hw.vramGb
  const ram = hw.systemRamGb
  const disk = hw.diskFreeGb

  if (vram === null && ram === null) {
    return {
      goalId: goal.id,
      label: goal.label,
      requiredVramGb: goal.requiredVramGb,
      requiredRamGb: goal.requiredRamGb,
      requiredDiskGb: goal.requiredDiskGb,
      supported: null,
      summary: 'Run hardware check or enter RAM/VRAM to verify fit.',
      neededHardware: `${goal.requiredVramGb}+ GB VRAM · ${goal.requiredRamGb}+ GB RAM · ${goal.requiredDiskGb}+ GB disk`,
      suggestedModel: goal.suggestedModel,
    }
  }

  const gpuReady = vram !== null && vram >= goal.requiredVramGb
  const ramReady = ram !== null && ram >= goal.requiredRamGb
  const diskReady = disk === null || disk >= goal.requiredDiskGb
  const supported = (gpuReady || ramReady) && diskReady

  const gaps: string[] = []
  if (!gpuReady) {
    gaps.push(`${goal.requiredVramGb} GB VRAM GPU (detected ${vram ?? 0} GB)`)
  }
  if (!ramReady && !gpuReady) {
    gaps.push(`${goal.requiredRamGb} GB RAM (detected ${ram ?? 0} GB)`)
  }
  if (!diskReady) {
    gaps.push(`${goal.requiredDiskGb} GB free disk (detected ${disk} GB)`)
  }

  return {
    goalId: goal.id,
    label: goal.label,
    requiredVramGb: goal.requiredVramGb,
    requiredRamGb: goal.requiredRamGb,
    requiredDiskGb: goal.requiredDiskGb,
    supported,
    summary: supported
      ? gpuReady
        ? `Ready on your GPU (${vram} GB VRAM).`
        : `Runs via system RAM (${ram} GB RAM, slower than GPU).`
      : `Current hardware cannot run ${goal.suggestedModel} cleanly.`,
    neededHardware: supported
      ? `Target satisfied · ${goal.requiredVramGb} GB VRAM / ${goal.requiredRamGb} GB RAM`
      : `Recommended upgrade: ${gaps.join(' · ')}`,
    suggestedModel: goal.suggestedModel,
  }
}
