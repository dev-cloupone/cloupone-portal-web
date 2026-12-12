import { describe, it, expect } from 'vitest'
import { normalizeDescription, operationalSeriesKey, buildOperationalSeries } from '../financial-overview-grid'
import type { FinancialOverviewOperationalCost } from '../../types/financial-overview.types'

function cost(overrides: Partial<FinancialOverviewOperationalCost>): FinancialOverviewOperationalCost {
  return {
    id: 'c1', description: 'Custo', amount: 100, category: null, notes: null, isRecurring: false, recurringId: null,
    ...overrides,
  }
}

describe('normalizeDescription', () => {
  it('trims and lowercases', () => {
    expect(normalizeDescription('  Consultoria Externa  ')).toBe('consultoria externa')
  })
})

describe('operationalSeriesKey', () => {
  it('uses recurringId when present (child occurrence of a recurring series)', () => {
    const key = operationalSeriesKey(cost({ id: 'c2', recurringId: 'root1', isRecurring: true }))
    expect(key).toBe('root1')
  })

  it('uses its own id when it is the recurring root (no recurringId yet)', () => {
    const key = operationalSeriesKey(cost({ id: 'root1', isRecurring: true, recurringId: null }))
    expect(key).toBe('root1')
  })

  it('falls back to normalized description for one-off, non-recurring costs', () => {
    const key = operationalSeriesKey(cost({ id: 'c3', description: 'Consultoria Externa', isRecurring: false, recurringId: null }))
    expect(key).toBe('consultoria externa')
  })
})

describe('buildOperationalSeries', () => {
  it('groups a recurring series across months into a single row', () => {
    const root = cost({ id: 'root1', description: 'Google Workspace', isRecurring: true, recurringId: null, amount: 450 })
    const jan = root
    const feb = cost({ id: 'c-feb', description: 'Google Workspace', isRecurring: true, recurringId: 'root1', amount: 450 })
    const mar = cost({ id: 'c-mar', description: 'Google Workspace', isRecurring: true, recurringId: 'root1', amount: 450 })

    const series = buildOperationalSeries([[jan], [feb], [mar]])

    expect(series).toHaveLength(1)
    expect(series[0].label).toBe('Google Workspace')
    expect(series[0].valuesByMonthIndex.size).toBe(3)
    expect(series[0].valuesByMonthIndex.get(0)?.id).toBe('root1')
    expect(series[0].valuesByMonthIndex.get(2)?.id).toBe('c-mar')
  })

  it('groups repeated one-off costs with the same description, even in non-adjacent months', () => {
    const april = cost({ id: 'c-apr', description: 'Consultoria externa', isRecurring: false, recurringId: null, amount: 1200 })
    const july = cost({ id: 'c-jul', description: 'Consultoria externa', isRecurring: false, recurringId: null, amount: 800 })

    const series = buildOperationalSeries([[], [], [], [april], [], [], [july]])

    expect(series).toHaveLength(1)
    expect(series[0].valuesByMonthIndex.size).toBe(2)
    expect(series[0].valuesByMonthIndex.get(3)?.amount).toBe(1200)
    expect(series[0].valuesByMonthIndex.get(6)?.amount).toBe(800)
  })

  it('keeps a single unique one-off cost as its own row', () => {
    const jiraLicense = cost({ id: 'c-jira', description: 'Licenca Jira', isRecurring: false, recurringId: null, amount: 1200 })

    const series = buildOperationalSeries([[], [jiraLicense]])

    expect(series).toHaveLength(1)
    expect(series[0].valuesByMonthIndex.size).toBe(1)
  })

  it('keeps two different recurring series separate even with similar descriptions', () => {
    const workspaceRoot = cost({ id: 'root1', description: 'Workspace', isRecurring: true, recurringId: null })
    const serverRoot = cost({ id: 'root2', description: 'Workspace Backup', isRecurring: true, recurringId: null })

    const series = buildOperationalSeries([[workspaceRoot, serverRoot]])

    expect(series).toHaveLength(2)
  })
})
