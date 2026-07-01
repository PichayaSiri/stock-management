import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, beforeEach, vi } from 'vitest'
import ThemeToggle from './ThemeToggle'

describe('ThemeToggle', () => {
  beforeEach(() => {
    // Clear localStorage and document attributes before each test
    localStorage.clear()
    document.documentElement.removeAttribute('data-theme')
  })

  it('initializes with light theme by default if no attribute is set', () => {
    render(<ThemeToggle />)
    expect(screen.getByRole('button', { name: /Toggle Theme/i })).toHaveTextContent('🌙 Dark')
  })

  it('initializes with existing theme from document element', () => {
    document.documentElement.setAttribute('data-theme', 'dark')
    render(<ThemeToggle />)
    // If it's currently dark, it should show a button to switch to light, or reflect current state?
    // Wait, the component shows {theme === "light" ? "🌙 Dark" : "☀️ Light"}
    // If theme is dark, it shows "☀️ Light"
    expect(screen.getByRole('button', { name: /Toggle Theme/i })).toHaveTextContent('☀️ Light')
  })

  it('toggles theme on click and updates localStorage and DOM', () => {
    render(<ThemeToggle />)
    const button = screen.getByRole('button', { name: /Toggle Theme/i })
    
    // Initial state is light, button says Dark
    expect(button).toHaveTextContent('🌙 Dark')

    // Click to toggle to dark
    fireEvent.click(button)
    expect(button).toHaveTextContent('☀️ Light')
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
    expect(localStorage.getItem('theme')).toBe('dark')

    // Click to toggle back to light
    fireEvent.click(button)
    expect(button).toHaveTextContent('🌙 Dark')
    expect(document.documentElement.getAttribute('data-theme')).toBe('light')
    expect(localStorage.getItem('theme')).toBe('light')
  })
})
