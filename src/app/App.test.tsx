import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { App } from './App'

describe('App', () => {
  it('renders the readable CV when WebGL is unavailable', () => {
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: 'Indra Putra' })).toBeInTheDocument()
    expect(screen.getByTestId('fallback-note')).toBeInTheDocument()
    expect(screen.getByText(/Orbit-3 Japan/)).toBeInTheDocument()
    expect(screen.getByText(/PT Blue Bird Group Indonesia/)).toBeInTheDocument()
    expect(screen.getByText(/Still learning/)).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: /download cv/i })[0]).toHaveAttribute('href', '/documents/Indra_Putra_CV_2026.pdf')
    expect(screen.getAllByRole('link', { name: /linkedin/i })[0]).toHaveAttribute('href', expect.stringContaining('linkedin.com'))
    expect(screen.queryByText(/HAND Global/)).not.toBeInTheDocument()
  })
})
