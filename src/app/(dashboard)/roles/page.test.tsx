import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import RolesPage from './page'
import { SWRConfig } from 'swr'

const renderWithSWR = (ui: React.ReactElement) => {
  return render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      {ui}
    </SWRConfig>
  )
}

describe('RolesPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    global.fetch = vi.fn()
  })

  it('renders loading state initially and then displays roles', async () => {
    const mockRoles = [
      { id: 1, name: 'admin', description: 'Administrator' }
    ]

    ;(global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => mockRoles
    })

    renderWithSWR(<RolesPage />)

    await waitFor(() => {
      expect(screen.getByText('admin')).toBeInTheDocument()
      expect(screen.getByText('Administrator')).toBeInTheDocument()
    })
  })

  it('opens add modal when add button is clicked', async () => {
    ;(global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => []
    })

    renderWithSWR(<RolesPage />)

    await waitFor(() => screen.getByText('จัดการสิทธิ์การใช้งาน'))

    const addButton = screen.getByRole('button', { name: /\+ เพิ่มสิทธิ์/i })
    fireEvent.click(addButton)

    expect(screen.getByRole('heading', { name: 'เพิ่มสิทธิ์การใช้งาน' })).toBeInTheDocument()
  })
})
