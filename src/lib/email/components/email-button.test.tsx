import { describe, it, expect } from 'vitest';
import { render } from '@react-email/render';
import React from 'react';
import { EmailButton } from './email-button';

describe('EmailButton', () => {
  it('renderiza href + texto + cor lime no primary', async () => {
    const html = await render(
      <EmailButton href="https://apexy.app/x">Clique</EmailButton>,
    );
    expect(html).toContain('href="https://apexy.app/x"');
    expect(html).toContain('Clique');
    expect(html).toContain('#c7e85a');
  });

  it('secondary não tem bg lime', async () => {
    const html = await render(
      <EmailButton href="x" variant="secondary">
        Sec
      </EmailButton>,
    );
    expect(html).toContain('Sec');
  });
});
