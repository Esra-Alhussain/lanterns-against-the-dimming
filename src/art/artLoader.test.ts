import { describe, expect, it } from 'vitest';
import { candidateUrls, extensionOrder } from './artLoader';

describe('extensionOrder', () => {
  it('tries .jpg first for intro, room and ending images', () => {
    for (const name of ['intro-1-city-glow', 'room-hallway', 'end-city-lit']) {
      expect(extensionOrder(name)).toEqual(['jpg', 'png']);
    }
  });

  it('tries .png first for objects, hand, Ember and UI pieces', () => {
    for (const name of ['obj-jar', 'hand-lantern', 'ember-idle', 'ui-spellbook', 'ui-door-glow']) {
      expect(extensionOrder(name)).toEqual(['png', 'jpg']);
    }
  });
});

describe('candidateUrls', () => {
  it('builds URLs under the site base path, preferred extension first', () => {
    expect(candidateUrls('room-hallway', '/lanterns-against-the-dimming/')).toEqual([
      '/lanterns-against-the-dimming/art/room-hallway.jpg',
      '/lanterns-against-the-dimming/art/room-hallway.png',
    ]);
  });

  it('adds a missing trailing slash to the base', () => {
    expect(candidateUrls('obj-jar', '/game')[0]).toBe('/game/art/obj-jar.png');
  });
});
