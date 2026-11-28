import { describe, it, expect, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useColumnVisibility } from '../use-column-visibility'

describe('useColumnVisibility', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('defaults all columns to visible when there is no saved preference', () => {
    const { result } = renderHook(() => useColumnVisibility('u1'))

    expect(result.current.showSubphase).toBe(true)
    expect(result.current.showTicket).toBe(true)
    expect(result.current.showDescription).toBe(true)
    expect(result.current.showAdjustedBlock).toBe(true)
  })

  it('toggleSubphase flips only subphase and persists', () => {
    const { result } = renderHook(() => useColumnVisibility('u1'))

    act(() => result.current.toggleSubphase())

    expect(result.current.showSubphase).toBe(false)
    expect(result.current.showTicket).toBe(true)
    expect(result.current.showDescription).toBe(true)
    expect(result.current.showAdjustedBlock).toBe(true)
    expect(JSON.parse(localStorage.getItem('cloupone_timesheet_visible_columns_u1')!)).toEqual({
      subphase: false,
      ticket: true,
      description: true,
      adjustedBlock: true,
    })
  })

  it('toggleTicket flips only ticket and persists', () => {
    const { result } = renderHook(() => useColumnVisibility('u1'))

    act(() => result.current.toggleTicket())

    expect(result.current.showTicket).toBe(false)
    expect(result.current.showSubphase).toBe(true)
    expect(result.current.showDescription).toBe(true)
    expect(result.current.showAdjustedBlock).toBe(true)
    expect(JSON.parse(localStorage.getItem('cloupone_timesheet_visible_columns_u1')!).ticket).toBe(false)
  })

  it('toggleDescription flips only description and persists', () => {
    const { result } = renderHook(() => useColumnVisibility('u1'))

    act(() => result.current.toggleDescription())

    expect(result.current.showDescription).toBe(false)
    expect(result.current.showSubphase).toBe(true)
    expect(result.current.showTicket).toBe(true)
    expect(result.current.showAdjustedBlock).toBe(true)
    expect(JSON.parse(localStorage.getItem('cloupone_timesheet_visible_columns_u1')!).description).toBe(false)
  })

  it('toggleAdjustedBlock flips only adjustedBlock and persists', () => {
    const { result } = renderHook(() => useColumnVisibility('u1'))

    act(() => result.current.toggleAdjustedBlock())

    expect(result.current.showAdjustedBlock).toBe(false)
    expect(result.current.showSubphase).toBe(true)
    expect(result.current.showTicket).toBe(true)
    expect(result.current.showDescription).toBe(true)
    expect(JSON.parse(localStorage.getItem('cloupone_timesheet_visible_columns_u1')!).adjustedBlock).toBe(false)
  })

  it('resetToDefault restores all four flags to true', () => {
    const { result } = renderHook(() => useColumnVisibility('u1'))

    act(() => {
      result.current.toggleSubphase()
      result.current.toggleTicket()
      result.current.toggleDescription()
      result.current.toggleAdjustedBlock()
    })
    act(() => result.current.resetToDefault())

    expect(result.current.showSubphase).toBe(true)
    expect(result.current.showTicket).toBe(true)
    expect(result.current.showDescription).toBe(true)
    expect(result.current.showAdjustedBlock).toBe(true)
  })

  it('isolates preferences per userId', () => {
    const { result: resultU1 } = renderHook(() => useColumnVisibility('u1'))
    act(() => resultU1.current.toggleSubphase())

    const { result: resultU2 } = renderHook(() => useColumnVisibility('u2'))

    expect(resultU2.current.showSubphase).toBe(true)
  })

  it('falls back to defaults when localStorage has invalid JSON', () => {
    localStorage.setItem('cloupone_timesheet_visible_columns_u1', '{not valid json')

    const { result } = renderHook(() => useColumnVisibility('u1'))

    expect(result.current.showSubphase).toBe(true)
    expect(result.current.showTicket).toBe(true)
    expect(result.current.showDescription).toBe(true)
    expect(result.current.showAdjustedBlock).toBe(true)
  })
})
