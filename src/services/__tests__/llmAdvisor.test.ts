import { describe, expect, it } from 'vitest'
import { getCompanyConfigFromEnv } from '../../data/seed'
import type { HardwareProfile } from '../../types/crm'
import { BackendApiClient } from '../apiClient'
import {
  EMPTY_MANUAL_HARDWARE,
  evaluateWorkloadGoal,
  recommendOllamaModels,
} from '../llmAdvisor'

describe('Real hardware & goal-driven Ollama advisor', () => {
  const laptop4GbGpu: HardwareProfile = {
    source: 'fastapi_backend',
    cpuModel: 'AMD Ryzen 7 5800H',
    cpuCores: 16,
    systemRamGb: 7.4,
    freeRamGb: 1.2,
    gpuName: 'NVIDIA GeForce RTX 3050 Laptop GPU',
    vramGb: 4,
    diskFreeGb: 114,
    platform: 'Windows_NT x64',
  }

  const server16GbGpu: HardwareProfile = {
    source: 'fastapi_backend',
    cpuModel: 'AMD EPYC 7313P',
    cpuCores: 16,
    systemRamGb: 32,
    freeRamGb: 24,
    gpuName: 'NVIDIA RTX A4000',
    vramGb: 16,
    diskFreeGb: 250,
    platform: 'Linux x64',
  }

  it('fits only 3B models on 4 GB VRAM / 7.4 GB RAM instead of fabricating higher fit', () => {
    const recs = recommendOllamaModels(laptop4GbGpu)
    const best = recs.find((r) => r.recommended)
    expect(best?.tag).toBe('qwen2.5:3b')
    expect(best?.fit).toBe('optimal')

    const model7b = recs.find((r) => r.tag === 'qwen2.5:7b')
    expect(model7b?.fit).toBe('incompatible')
  })

  it('recommends 14B models on a real 16 GB VRAM / 32 GB RAM server', () => {
    const recs = recommendOllamaModels(server16GbGpu)
    const best = recs.find((r) => r.recommended)
    expect(best?.params).toBe('14B')
    expect(best?.fit).toBe('optimal')
  })

  it('returns unknown fit instead of guessing when RAM and VRAM are unknown', () => {
    const recs = recommendOllamaModels(EMPTY_MANUAL_HARDWARE)
    expect(recs.every((r) => r.fit === 'unknown')).toBe(true)
    expect(recs.some((r) => r.recommended)).toBe(false)
  })

  it('evaluates only the workload goal chosen by the user against real hardware', () => {
    const lightGoal = evaluateWorkloadGoal(laptop4GbGpu, 'lightweight_3b')
    expect(lightGoal.supported).toBe(true)

    const sql7bGoal = evaluateWorkloadGoal(laptop4GbGpu, 'standard_7b')
    expect(sql7bGoal.supported).toBe(false)
    expect(sql7bGoal.neededHardware).toContain('6 GB VRAM')
  })

  it('rejects hardware scan calls without explicit user consent', async () => {
    const client = new BackendApiClient(getCompanyConfigFromEnv())
    await expect(client.scanHardware(false)).rejects.toThrow('permission')
  })
})
