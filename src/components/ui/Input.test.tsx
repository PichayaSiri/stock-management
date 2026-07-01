import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi } from 'vitest'
import Input from './Input'
import React from 'react'

describe('Input', () => {
  it('renders an input element', () => {
    render(<Input placeholder="Enter text" />)
    expect(screen.getByPlaceholderText('Enter text')).toBeInTheDocument()
  })

  it('renders a label if provided', () => {
    render(<Input label="Username" />)
    expect(screen.getByText('Username')).toBeInTheDocument()
  })

  it('associates label with input using generated id', () => {
    render(<Input label="Email Address" />)
    const input = screen.getByLabelText('Email Address')
    expect(input).toHaveAttribute('id', 'email-address')
  })

  it('associates label with input using provided id', () => {
    render(<Input label="Email Address" id="custom-email-id" />)
    const input = screen.getByLabelText('Email Address')
    expect(input).toHaveAttribute('id', 'custom-email-id')
  })

  it('displays error message if provided', () => {
    render(<Input label="Email Address" error="Invalid email" />)
    const errorSpan = screen.getByRole('alert')
    expect(errorSpan).toHaveTextContent('Invalid email')
    expect(errorSpan).toHaveClass('text-danger')
  })

  it('passes down other input props', async () => {
    const handleChange = vi.fn()
    render(<Input label="Test" onChange={handleChange} type="password" />)
    const input = screen.getByLabelText('Test')
    expect(input).toHaveAttribute('type', 'password')
    
    await userEvent.type(input, 'a')
    expect(handleChange).toHaveBeenCalledTimes(1)
  })

  it('forwards ref correctly', () => {
    const ref = React.createRef<HTMLInputElement>()
    render(<Input label="Ref Test" ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLInputElement)
  })
})
