import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import EmployeesPage from './page'
import { SWRConfig } from 'swr'

// Wrap in SWRConfig with provider: () => new Map() to reset cache between tests
const renderWithSWR = (ui: React.ReactElement) => {
  return render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      {ui}
    </SWRConfig>
  )
}

describe('EmployeesPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    global.fetch = vi.fn()
  })

  it('renders loading state initially and then displays employees', async () => {
    const mockEmployees = [
      { id: 1, username: 'admin1', firstName: 'Admin', lastName: 'User', roleId: 1, role: { name: 'admin' } }
    ]

    ;(global.fetch as any).mockImplementation(async (url: string) => {
      if (url === '/api/employees') {
        return { ok: true, json: async () => mockEmployees }
      }
      if (url === '/api/roles') {
        return { ok: true, json: async () => [{ id: 1, name: 'admin' }] }
      }
      return { ok: true, json: async () => [] }
    })

    renderWithSWR(<EmployeesPage />)

    await waitFor(() => {
      expect(screen.getByText('Admin User')).toBeInTheDocument()
      expect(screen.getByText('@admin1')).toBeInTheDocument()
      expect(screen.getByText('admin')).toBeInTheDocument()
    })
  })

  it('opens add modal when add button is clicked', async () => {
    ;(global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => []
    })

    renderWithSWR(<EmployeesPage />)

    await waitFor(() => screen.getByText('จัดการพนักงาน'))

    const addButton = screen.getByRole('button', { name: /\+ เพิ่มพนักงาน/i })
    fireEvent.click(addButton)

    expect(screen.getByRole('heading', { name: 'เพิ่มพนักงาน' })).toBeInTheDocument()
    expect(screen.getByLabelText(/ชื่อผู้ใช้งาน/i)).toBeInTheDocument()
  })

  it('shows validation error when submitting empty form', async () => {
    const user = userEvent.setup()
    ;(global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => []
    })

    renderWithSWR(<EmployeesPage />)
    await waitFor(() => screen.getByText('จัดการพนักงาน'))

    await user.click(screen.getByRole('button', { name: /\+ เพิ่มพนักงาน/i }))

    const saveButton = screen.getByRole('button', { name: 'บันทึก' })
    fireEvent.submit(saveButton.closest('form')!)

    await waitFor(() => {
      // zod errors typically show for required fields
      expect(screen.getAllByRole('alert').length).toBeGreaterThan(0)
    })
  })
})
