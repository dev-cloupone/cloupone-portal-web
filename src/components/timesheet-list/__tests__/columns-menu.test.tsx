import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { ColumnsMenu } from '../columns-menu'

function renderMenu(overrides: Partial<Parameters<typeof ColumnsMenu>[0]> = {}) {
  const onToggleSubphase = vi.fn()
  const onToggleTicket = vi.fn()
  const onToggleDescription = vi.fn()
  const onToggleAdjustedBlock = vi.fn()
  const onReset = vi.fn()

  const result = render(
    <ColumnsMenu
      isSuperAdmin={true}
      showSubphase={true}
      showTicket={true}
      showDescription={true}
      showAdjustedBlock={true}
      onToggleSubphase={onToggleSubphase}
      onToggleTicket={onToggleTicket}
      onToggleDescription={onToggleDescription}
      onToggleAdjustedBlock={onToggleAdjustedBlock}
      onReset={onReset}
      {...overrides}
    />,
  )

  return { ...result, onToggleSubphase, onToggleTicket, onToggleDescription, onToggleAdjustedBlock, onReset }
}

function openMenu() {
  fireEvent.click(screen.getByText('Colunas'))
}

describe('ColumnsMenu', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('does not show the panel until the button is clicked', () => {
    renderMenu()
    expect(screen.queryByText('Subfase')).not.toBeInTheDocument()

    openMenu()

    expect(screen.getByText('Subfase')).toBeInTheDocument()
  })

  it('always renders Subfase, Ticket and Descrição regardless of isSuperAdmin', () => {
    renderMenu({ isSuperAdmin: false })
    openMenu()

    expect(screen.getByText('Subfase')).toBeInTheDocument()
    expect(screen.getByText('Ticket')).toBeInTheDocument()
    expect(screen.getByText('Descrição')).toBeInTheDocument()
  })

  it('does not render "Horas ajustadas" when isSuperAdmin is false', () => {
    renderMenu({ isSuperAdmin: false })
    openMenu()

    expect(screen.queryByText('Horas ajustadas')).not.toBeInTheDocument()
  })

  it('renders "Horas ajustadas" when isSuperAdmin is true', () => {
    renderMenu({ isSuperAdmin: true })
    openMenu()

    expect(screen.getByText('Horas ajustadas')).toBeInTheDocument()
  })

  it('calls the respective toggle callback when each checkbox is clicked', () => {
    const { onToggleSubphase, onToggleTicket, onToggleDescription, onToggleAdjustedBlock } = renderMenu()
    openMenu()

    fireEvent.click(screen.getByLabelText('Subfase'))
    fireEvent.click(screen.getByLabelText('Ticket'))
    fireEvent.click(screen.getByLabelText('Descrição'))
    fireEvent.click(screen.getByLabelText('Horas ajustadas'))

    expect(onToggleSubphase).toHaveBeenCalledTimes(1)
    expect(onToggleTicket).toHaveBeenCalledTimes(1)
    expect(onToggleDescription).toHaveBeenCalledTimes(1)
    expect(onToggleAdjustedBlock).toHaveBeenCalledTimes(1)
  })

  it('calls onReset when "Restaurar padrão" is clicked', () => {
    const { onReset } = renderMenu()
    openMenu()

    fireEvent.click(screen.getByText('Restaurar padrão'))

    expect(onReset).toHaveBeenCalledTimes(1)
  })

  it('closes the panel when clicking outside', () => {
    renderMenu()
    openMenu()
    expect(screen.getByText('Subfase')).toBeInTheDocument()

    fireEvent.mouseDown(document.body)

    expect(screen.queryByText('Subfase')).not.toBeInTheDocument()
  })
})
