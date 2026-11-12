import { render } from '@testing-library/react';
import { expect, it } from 'vitest';
import App from './App';

it('draws the ready marker the file:// check looks for', () => {
  const { container } = render(<App />);
  expect(container.querySelector('[data-v2-ready="1"]')).not.toBeNull();
});
