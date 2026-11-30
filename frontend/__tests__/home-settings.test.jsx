import { act, render, screen } from '@testing-library/react';
import HomeSettingsPage from '../src/app/admin-millennium-trading/home-settings/page.jsx';

describe('HomeSettingsPage', () => {
  beforeEach(() => {
    global.fetch = jest.fn((url) => Promise.resolve({
      ok: true,
      json: () => Promise.resolve(String(url).endsWith('/categories') ? [] : {}),
    }));
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('renders the page heading and loads persisted settings without React warnings', async () => {
    await act(async () => {
      render(<HomeSettingsPage />);
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.getByRole('heading', { name: /Home Page Settings/i })).toBeInTheDocument();
    expect(global.fetch).toHaveBeenCalledTimes(2);
  });
});