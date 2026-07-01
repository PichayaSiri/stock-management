import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import ReceivesPage from './page'
import { SWRConfig } from 'swr'

const renderWithSWR = (ui: React.ReactElement) => {
  return render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      {ui}
    </SWRConfig>
  )
}

describe('ReceivesPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    global.fetch = vi.fn()
  })

  it('renders correctly', async () => {
    ;(global.fetch as any).mockImplementation(async (url: string) => {
      if (url.includes('/api/employees')) {
        return { ok: true, json: async () => [] }
      }
      return { ok: true, json: async () => ({ data: [], meta: {} }) }
    })

    renderWithSWR(<ReceivesPage />)

    await waitFor(() => {
      expect(screen.getByText('รายการรับเข้า')).toBeInTheDocument()
    })
  })
})
