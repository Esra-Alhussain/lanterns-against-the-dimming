import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { App } from './App';

describe('App', () => {
  it('starts with the door that asks for a click (so the sound can start)', () => {
    const html = renderToString(<App />);
    expect(html).toContain('Haunted Code: The Dimming');
    expect(html).toContain('Enter the house');
  });
});
