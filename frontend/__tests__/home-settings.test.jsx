import { render, screen } from '@testing-library/react';
import HomeSettingsPage from '../src/app/admin-millennium-trading/home-settings/page.jsx';

describe('HomeSettingsPage', () => {
  it('renders the page heading', () => {
    render(<HomeSettingsPage />);
    expect(screen.getByRole('heading', { name: /Home Page Settings/i })).toBeInTheDocument();
  });
});