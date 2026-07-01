import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import PartsPage from './page'
import { SWRConfig } from 'swr'

const renderWithSWR = (ui: React.ReactElement) => {
  return render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      {ui}
    </SWRConfig>
  )
}

describe('PartsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    global.fetch = vi.fn()
  })

  it('renders loading state initially and then displays parts', async () => {
    const mockPartsResponse = {
      data: [
        { id: 1, partCode: 'P-001', name: 'Oil Filter', description: 'Engine oil filter', unit: 'pcs', quantity: 50, minQuantity: 10, price: '150' }
      ],
      meta: {
        totalPages: 1,
        stats: { totalParts: 1, lowStockParts: 0, totalValue: 7500 }
      }
    }

    ;(global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => mockPartsResponse
    })

    renderWithSWR(<PartsPage />)

    await waitFor(() => {
      expect(screen.getByText('P-001')).toBeInTheDocument()
      expect(screen.getByText('Oil Filter')).toBeInTheDocument()
      // using regex since price is formatted
      expect(screen.getByText(/150/)).toBeInTheDocument() 
    })
  })

  it('opens add modal when add button is clicked', async () => {
    ;(global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => ({ data: [], meta: {} })
    })

    renderWithSWR(<PartsPage />)

    await waitFor(() => screen.getByText('คลังอะไหล่'))

    const addButton = screen.getByRole('button', { name: /\+ เพิ่มอะไหล่/i })
    fireEvent.click(addButton)

    expect(screen.getByRole('heading', { name: 'เพิ่มอะไหล่' })).toBeInTheDocument()
    expect(screen.getByLabelText(/รหัสอะไหล่/i)).toBeInTheDocument()
  })

  it('shows validation error when submitting empty form', async () => {
    const user = userEvent.setup()
    ;(global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => ({ data: [], meta: {} })
    })

    renderWithSWR(<PartsPage />)
    await waitFor(() => screen.getByText('คลังอะไหล่'))

    await user.click(screen.getByRole('button', { name: /\+ เพิ่มอะไหล่/i }))

    const saveButton = screen.getByRole('button', { name: 'บันทึกอะไหล่' })
    fireEvent.submit(saveButton.closest('form')!)

    await waitFor(() => {
      expect(screen.getAllByRole('alert').length).toBeGreaterThan(0)
    })
  })
})
