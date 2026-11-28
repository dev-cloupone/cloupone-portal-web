import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, fireEvent, waitFor } from '@testing-library/react'

const mockAddToast = vi.fn()
vi.mock('../../../stores/toast.store', () => ({
  useToastStore: (selector: (s: { addToast: typeof mockAddToast }) => unknown) =>
    selector({ addToast: mockAddToast }),
}))

const mockUpdateAdjustedTime = vi.fn()
vi.mock('../../../services/time-entry.service', () => ({
  updateAdjustedTime: (...args: unknown[]) => mockUpdateAdjustedTime(...args),
}))

vi.mock('../../../services/api', () => ({
  formatApiError: (err: Error) => err.message,
}))

import { ListTable } from '../list-table'
import type { TimeEntryListItem } from '../../../types/time-entry.types'

const entry: TimeEntryListItem = {
  id: 'e1',
  date: '2026-06-02',
  // Formato realista da API (coluna `time` do Postgres devolve "HH:MM:SS")
  startTime: '08:00:00',
  endTime: '11:00:00',
  hours: '3.00',
  description: null,
  consultantId: 'c1',
  consultantName: 'João',
  projectId: 'p1',
  projectName: 'Projeto A',
  subphaseId: null,
  subphaseName: null,
  phaseName: null,
  ticketId: null,
  ticketCode: null,
  ticketTitle: null,
  adjustedStartTime: '08:00:00',
  adjustedEndTime: '11:00:00',
  adjustedHours: '3.00',
}

function renderTable() {
  const onAdjustedTimeSaved = vi.fn()
  const result = render(
    <ListTable
      entries={[entry]}
      totalHours="3.00"
      loading={false}
      filtering={false}
      showConsultantColumn={false}
      isSuperAdmin={true}
      showSubphase={true}
      showTicket={true}
      showDescription={true}
      showAdjustedBlock={true}
      onAdjustedTimeSaved={onAdjustedTimeSaved}
    />,
  )
  const timeInputs = Array.from(result.container.querySelectorAll('input[type="time"]')) as HTMLInputElement[]
  return { ...result, onAdjustedTimeSaved, startInput: timeInputs[0], endInput: timeInputs[1] }
}

describe('ListTable - edição de horário ajustado', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockUpdateAdjustedTime.mockResolvedValue({
      adjustedStartTime: '09:00:00',
      adjustedEndTime: '11:00:00',
      adjustedHours: '2.00',
    })
  })

  it('envia apenas "HH:MM" para os dois campos ao editar somente o início', async () => {
    const { startInput } = renderTable()

    fireEvent.change(startInput, { target: { value: '09:00' } })
    fireEvent.blur(startInput)

    await waitFor(() => expect(mockUpdateAdjustedTime).toHaveBeenCalledTimes(1))
    expect(mockUpdateAdjustedTime).toHaveBeenCalledWith('e1', '09:00', '11:00')
  })

  it('edita início e fim em sequência (tab entre os campos) e dispara um único PATCH', async () => {
    const { startInput, endInput } = renderTable()

    fireEvent.change(startInput, { target: { value: '09:00' } })
    fireEvent.blur(startInput, { relatedTarget: endInput })
    fireEvent.change(endInput, { target: { value: '12:00' } })
    fireEvent.blur(endInput)

    await waitFor(() => expect(mockUpdateAdjustedTime).toHaveBeenCalledTimes(1))
    expect(mockUpdateAdjustedTime).toHaveBeenCalledWith('e1', '09:00', '12:00')
  })

  it('limpa o draft local após salvar, voltando a refletir os dados do servidor', async () => {
    const { startInput, onAdjustedTimeSaved } = renderTable()

    fireEvent.change(startInput, { target: { value: '09:00' } })
    fireEvent.blur(startInput)

    await waitFor(() => expect(onAdjustedTimeSaved).toHaveBeenCalledWith('e1', {
      adjustedStartTime: '09:00:00',
      adjustedEndTime: '11:00:00',
      adjustedHours: '2.00',
    }))
  })
})
