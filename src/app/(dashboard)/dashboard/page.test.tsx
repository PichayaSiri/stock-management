import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import DashboardPage from './page'

// Mock Recharts to avoid JS DOM issues with SVG rendering
vi.mock('recharts', () => {
  return {
    ResponsiveContainer: ({ children }: any) => <div>{children}</div>,
    BarChart: () => <div data-testid="bar-chart" />,
    Bar: () => <div />,
    XAxis: () => <div />,
    YAxis: () => <div />,
    CartesianGrid: () => <div />,
    Tooltip: () => <div />,
    Legend: () => <div />,
    LineChart: () => <div data-testid="line-chart" />,
    Line: () => <div />
  }
})

describe('DashboardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    global.fetch = vi.fn()
  })

  it('renders dashboard correctly', async () => {
    ;(global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => ({})
    })

    render(<DashboardPage />)

    await waitFor(() => {
      expect(screen.getByText('ภาพรวมแดชบอร์ด')).toBeInTheDocument()
      expect(screen.getByText('จำนวนอะไหล่ในคลัง')).toBeInTheDocument()
      expect(screen.getByText('รายการเบิกทั้งหมด')).toBeInTheDocument()
    })
  })

  it('fetches data on mount', async () => {
    ;(global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => ({})
    })

    render(<DashboardPage />)

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith('/api/parts?all=true')
      expect(global.fetch).toHaveBeenCalledWith('/api/dashboard?timeRange=monthly')
    })
  })
})
