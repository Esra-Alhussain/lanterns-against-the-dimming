import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { App } from './App';

describe('App', () => {
  it('shows the game title', () => {
    expect(renderToString(<App />)).toContain('Lanterns Against the Dimming');
  });
});
