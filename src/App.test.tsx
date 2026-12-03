import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { App } from './App';

describe('App', () => {
  it('starts with the first line of the storybook intro', () => {
    expect(renderToString(<App />)).toContain('Once, the city glowed all night long.');
  });
});
