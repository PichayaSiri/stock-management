import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import VehiclesPage from './page'

describe('VehiclesPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    global.fetch = vi.fn()
  })

  it('renders loading state initially and then displays vehicles', async () => {
    const mockVehicles = [
      { id: 1, licensePlate: 'ABC-1234', brand: 'Toyota', model: 'Hilux', status: 'active', imageUrl: '' },
      { id: 2, licensePlate: 'XYZ-9876', brand: 'Isuzu', model: 'D-Max', status: 'maintenance', imageUrl: '' }
    ]

    ;(global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => mockVehicles
    })

    render(<VehiclesPage />)

    // Should show loading spinner initially (or at least fetch is called)
    expect(global.fetch).toHaveBeenCalledWith('/api/vehicles')

    // Wait for the data to be rendered
    await waitFor(() => {
      expect(screen.getByText('ABC-1234')).toBeInTheDocument()
      expect(screen.getByText('Toyota Hilux')).toBeInTheDocument()
      expect(screen.getByText('XYZ-9876')).toBeInTheDocument()
    })
  })

  it('displays empty state when no vehicles exist', async () => {
    ;(global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => []
    })

    render(<VehiclesPage />)

    await waitFor(() => {
      expect(screen.getByText('ไม่พบข้อมูลรถ')).toBeInTheDocument()
    })
  })

  it('opens add modal when add button is clicked', async () => {
    ;(global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => []
    })

    render(<VehiclesPage />)

    // Wait for initial fetch to complete
    await waitFor(() => {
      expect(screen.getByText('จัดการรถ')).toBeInTheDocument()
    })

    const addButton = screen.getByRole('button', { name: /\+ เพิ่มรถ/i })
    fireEvent.click(addButton)

    expect(screen.getByRole('heading', { name: 'เพิ่มรถ' })).toBeInTheDocument()
    expect(screen.getByLabelText(/ทะเบียนรถ \*/i)).toBeInTheDocument()
  })

  it('shows validation error when submitting empty form', async () => {
    const user = userEvent.setup()
    ;(global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => []
    })

    render(<VehiclesPage />)

    // Wait for page load
    await waitFor(() => screen.getByText('จัดการรถ'))

    // Open Add Modal
    await user.click(screen.getByRole('button', { name: /\+ เพิ่มรถ/i }))

    // Submit form without filling by firing submit event directly on the form
    // because JSDOM might block click on submit button if fields are 'required'
    const saveButton = screen.getByRole('button', { name: 'บันทึก' })
    fireEvent.submit(saveButton.closest('form')!)

    // Check validation error
    await waitFor(() => {
      expect(screen.getByText('กรุณากรอกทะเบียนรถ')).toBeInTheDocument()
    })
  })

  it('submits valid form and refetches data', async () => {
    const user = userEvent.setup()
    
    // 1st fetch: initial load
    ;(global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => []
    })

    render(<VehiclesPage />)
    await waitFor(() => screen.getByText('จัดการรถ'))

    // Open Modal
    await user.click(screen.getByRole('button', { name: /\+ เพิ่มรถ/i }))

    // Fill form
    await user.type(screen.getByLabelText(/ทะเบียนรถ \*/i), 'NEW-999')
    await user.type(screen.getByLabelText('ยี่ห้อ'), 'Honda')
    
    // Submit form (opens confirmation modal)
    await user.click(screen.getByRole('button', { name: 'บันทึก' }))

    // Confirm modal should appear
    await waitFor(() => {
      expect(screen.getByText('ยืนยันการบันทึก')).toBeInTheDocument()
    })

    // Setup mocks for POST and the subsequent refetch
    ;(global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ id: 3, licensePlate: 'NEW-999' })
    }) // POST
    ;(global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => [{ id: 3, licensePlate: 'NEW-999', brand: 'Honda' }]
    }) // GET

    // Click confirm inside confirmation modal
    // Because ConfirmModal has a "ยืนยัน" button, let's find it.
    const confirmButton = screen.getAllByRole('button', { name: 'ยืนยัน' })[0]
    await user.click(confirmButton)

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith('/api/vehicles', expect.objectContaining({
        method: 'POST'
      }))
      // Modal should be closed and new data shown
      expect(screen.queryByText('ยืนยันการบันทึก')).not.toBeInTheDocument()
      expect(screen.getByText('NEW-999')).toBeInTheDocument()
    })
  })
})
