import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

vi.mock('./api/client', () => ({
  api: { post: vi.fn() },
  refresh: vi.fn().mockRejectedValue(new Error('No active session')),
  setToken: vi.fn(),
}))

import App from './App'

afterEach(() => { cleanup(); vi.clearAllMocks() })

describe('application entry routes', () => {
  it('shows the educational landing page and sign-in route', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><App/></MemoryRouter>)
    expect(await screen.findByRole('heading', { name: /your money, in a clearer view/i })).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: /sign in/i }))
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toBeInTheDocument()
    expect(screen.getByLabelText('Password')).toBeInTheDocument()
  })
})
