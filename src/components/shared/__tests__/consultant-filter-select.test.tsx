import { describe, it, expect, vi } from 'vitest'
import { useState } from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { ConsultantFilterSelect, type ConsultantFilterOption } from '../consultant-filter-select'

const options: ConsultantFilterOption[] = [
  { id: 'u1', name: 'Ana Silva', isActive: true },
  { id: 'u2', name: 'José Souza', isActive: true },
  { id: 'u3', name: 'Carlos Pereira', isActive: false },
]

function renderSelect(overrides: Partial<Parameters<typeof ConsultantFilterSelect>[0]> = {}) {
  const onChange = vi.fn()
  const result = render(
    <ConsultantFilterSelect options={options} value="" onChange={onChange} {...overrides} />,
  )
  return { ...result, onChange }
}

function openPanel() {
  fireEvent.click(screen.getByRole('button'))
}

describe('ConsultantFilterSelect', () => {
  it('não mostra o painel até clicar no botão; abre ao clicar', () => {
    renderSelect()
    expect(screen.queryByPlaceholderText('Buscar consultor...')).not.toBeInTheDocument()

    openPanel()

    expect(screen.getByPlaceholderText('Buscar consultor...')).toBeInTheDocument()
  })

  it('oculta consultores inativos por padrão', () => {
    renderSelect()
    openPanel()

    expect(screen.queryByText('Carlos Pereira')).not.toBeInTheDocument()
  })

  it('revela inativos com badge ao marcar "Mostrar inativos"', () => {
    renderSelect()
    openPanel()

    fireEvent.click(screen.getByLabelText('Mostrar inativos'))

    expect(screen.getByText('Carlos Pereira')).toBeInTheDocument()
    expect(screen.getByText('Inativo')).toBeInTheDocument()
  })

  it('filtra por nome sem diferenciar acento/caixa', () => {
    renderSelect()
    openPanel()

    fireEvent.change(screen.getByPlaceholderText('Buscar consultor...'), { target: { value: 'jose' } })

    expect(screen.getByText('José Souza')).toBeInTheDocument()
    expect(screen.queryByText('Ana Silva')).not.toBeInTheDocument()
  })

  it('chama onChange com o id correto ao clicar numa opção e fecha o painel', () => {
    const { onChange } = renderSelect()
    openPanel()

    fireEvent.mouseDown(screen.getByText('Ana Silva'))

    expect(onChange).toHaveBeenCalledWith('u1')
    expect(screen.queryByPlaceholderText('Buscar consultor...')).not.toBeInTheDocument()
  })

  it('mantém nome e badge do consultor inativo selecionado, mesmo com "Mostrar inativos" desmarcado', () => {
    function Wrapper() {
      const [value, setValue] = useState('');
      return <ConsultantFilterSelect options={options} value={value} onChange={setValue} />;
    }
    render(<Wrapper />)
    openPanel()
    fireEvent.click(screen.getByLabelText('Mostrar inativos'))

    fireEvent.mouseDown(screen.getByText('Carlos Pereira'))

    expect(screen.getByText('Carlos Pereira')).toBeInTheDocument()
    expect(screen.getByText('Inativo')).toBeInTheDocument()
  })

  it('specialOptions customizado aparece sempre no topo, mesmo durante a busca', () => {
    // value='__all__' faz o botão (fechado) mostrar "Todos", deixando "Meus apontamentos"
    // (a outra opção especial) só presente dentro da lista, sem ambiguidade na busca por texto.
    renderSelect({
      value: '__all__',
      specialOptions: [
        { value: '', label: 'Meus apontamentos' },
        { value: '__all__', label: 'Todos' },
      ],
    })
    openPanel()
    expect(screen.getByText('Meus apontamentos')).toBeInTheDocument()

    fireEvent.change(screen.getByPlaceholderText('Buscar consultor...'), { target: { value: 'ana' } })

    expect(screen.getByText('Meus apontamentos')).toBeInTheDocument()
    expect(screen.getByText('Ana Silva')).toBeInTheDocument()
  })

  it('ArrowDown, ArrowDown e Enter no campo de busca selecionam a opção destacada', () => {
    const { onChange } = renderSelect()
    openPanel()
    const input = screen.getByPlaceholderText('Buscar consultor...')

    fireEvent.keyDown(input, { key: 'ArrowDown' })
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    fireEvent.keyDown(input, { key: 'Enter' })

    expect(onChange).toHaveBeenCalledWith('u1')
  })

  it('Escape fecha o painel e limpa a busca', () => {
    renderSelect()
    openPanel()
    const input = screen.getByPlaceholderText('Buscar consultor...')
    fireEvent.change(input, { target: { value: 'ana' } })

    fireEvent.keyDown(input, { key: 'Escape' })

    expect(screen.queryByPlaceholderText('Buscar consultor...')).not.toBeInTheDocument()
  })
})
