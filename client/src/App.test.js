import { render, screen } from '@testing-library/react';
import App from './App';

test('renders Wardrobe AI login', async () => {
  global.fetch = jest.fn(() => Promise.resolve({ json: () => Promise.resolve(null) }));
  render(<App />);
  expect(await screen.findByText(/wardrobe ai/i)).toBeInTheDocument();
});
