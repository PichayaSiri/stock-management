import { render, screen, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import AdjustmentsPage from './page'
import { SWRConfig } from 'swr'

const renderWithSWR = (ui: React.ReactElement) => {
  return render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      {ui}
    </SWRConfig>
  )
}

describe('AdjustmentsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    global.fetch = vi.fn()
  })

  it('renders correctly', async () => {
    ;(global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => ({ data: [], meta: {} })
    })

    renderWithSWR(<AdjustmentsPage />)

    await waitFor(() => {
      expect(screen.getByText('ปรับปรุงสต็อก')).toBeInTheDocument()
    })
  })
})
