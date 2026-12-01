import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from './App';

describe('App', () => {
  it('shows the ParabóLá welcome screen', () => {
    render(<App />);

    expect(
      screen.getByRole('heading', { name: /parabólá/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /começar a jogar/i })).toBeVisible();
  });

  it('opens the lobby when the primary action is selected', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /começar a jogar/i }));

    expect(screen.getByRole('heading', { name: /configurar partida/i })).toBeVisible();
  });
});
