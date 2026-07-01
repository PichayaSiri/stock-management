import { render, screen, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import RequisitionsPage from './page'
import { SWRConfig } from 'swr'

const renderWithSWR = (ui: React.ReactElement) => {
  return render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      {ui}
    </SWRConfig>
  )
}

describe('RequisitionsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    global.fetch = vi.fn()
  })

  it('renders correctly', async () => {
    ;(global.fetch as any).mockImplementation(async (url: string) => {
      if (url.includes('/api/employees') || url.includes('/api/vehicles')) {
        return { ok: true, json: async () => [] }
      }
      return { ok: true, json: async () => ({ data: [], meta: {} }) }
    })

    renderWithSWR(<RequisitionsPage />)

    await waitFor(() => {
      expect(screen.getByText('รายการเบิกอะไหล่')).toBeInTheDocument()
    })
  })
})
