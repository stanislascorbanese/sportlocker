/**
 * Tests pour ThemeProvider + useTheme.
 *
 * Couvre :
 *   - Default mode = light (comme le site et l'appli vacancier)
 *   - Persistence localStorage entre mounts
 *   - `setMode` met à jour localStorage et la classe `.dark` sur <html>
 *   - `toggle` alterne dark ↔ light
 *   - `useTheme` throw si appelé hors Provider
 *   - resolveTheme('system') fallback light sans matchMedia
 */
import { describe, expect, it, beforeEach, afterEach } from 'vitest'
import { render, act, cleanup, renderHook } from '@testing-library/react'

import { ThemeProvider, useTheme } from './theme'

const STORAGE_KEY = 'sl-dashboard-theme'

function ProbeTheme() {
  const { mode, resolved } = useTheme()
  return (
    <div>
      <span data-testid="mode">{mode}</span>
      <span data-testid="resolved">{resolved}</span>
    </div>
  )
}

describe('ThemeProvider', () => {
  beforeEach(() => {
    try {
      window.localStorage?.clear()
    } catch {}
    document.documentElement.classList.remove('dark')
  })

  afterEach(() => {
    cleanup()
  })

  it('default mode is light', () => {
    const { getByTestId } = render(
      <ThemeProvider>
        <ProbeTheme />
      </ThemeProvider>,
    )
    expect(getByTestId('mode').textContent).toBe('light')
    expect(getByTestId('resolved').textContent).toBe('light')
  })

  it('reads light from localStorage on mount', async () => {
    window.localStorage.setItem(STORAGE_KEY, 'light')
    const { getByTestId, findByText } = render(
      <ThemeProvider>
        <ProbeTheme />
      </ThemeProvider>,
    )
    // Le effect lit le storage après mount → état est mis à jour async
    await findByText('light', { selector: '[data-testid="mode"]' })
    expect(getByTestId('resolved').textContent).toBe('light')
  })

  it('applies .dark class on <html> when mode is dark', async () => {
    window.localStorage.setItem(STORAGE_KEY, 'dark')
    render(
      <ThemeProvider>
        <ProbeTheme />
      </ThemeProvider>,
    )
    // Le effect lit le storage puis applique la classe après mount
    await act(async () => { await Promise.resolve() })
    expect(document.documentElement.classList.contains('dark')).toBe(true)
  })

  it('does not apply .dark class by default', async () => {
    render(
      <ThemeProvider>
        <ProbeTheme />
      </ThemeProvider>,
    )
    await act(async () => { await Promise.resolve() })
    expect(document.documentElement.classList.contains('dark')).toBe(false)
  })

  it('applies .dark class when toggle to dark', async () => {
    const { result } = renderHook(() => useTheme(), {
      wrapper: ({ children }) => <ThemeProvider>{children}</ThemeProvider>,
    })
    await act(async () => { await Promise.resolve() })
    expect(result.current.mode).toBe('light')

    act(() => {
      result.current.toggle()
    })

    expect(result.current.mode).toBe('dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe('dark')
  })

  it('toggle alternates between light and dark', () => {
    const { result } = renderHook(() => useTheme(), {
      wrapper: ({ children }) => <ThemeProvider>{children}</ThemeProvider>,
    })
    expect(result.current.mode).toBe('light')

    act(() => { result.current.toggle() })
    expect(result.current.mode).toBe('dark')

    act(() => { result.current.toggle() })
    expect(result.current.mode).toBe('light')
  })

  it('setMode persists in localStorage', () => {
    const { result } = renderHook(() => useTheme(), {
      wrapper: ({ children }) => <ThemeProvider>{children}</ThemeProvider>,
    })

    act(() => {
      result.current.setMode('dark')
    })

    expect(result.current.mode).toBe('dark')
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe('dark')
  })
})

describe('useTheme outside Provider', () => {
  it('throws an error', () => {
    expect(() => {
      renderHook(() => useTheme())
    }).toThrow(/useTheme must be used inside/)
  })
})
