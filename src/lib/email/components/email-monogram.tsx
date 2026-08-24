import * as React from 'react';
import { Img } from '@react-email/components';
import { getEmailEnv } from '../env';

/**
 * Apexy mark — usa o PNG canônico em /public/brand/apexy-icon-t.png (mesma
 * imagem do favicon e da identidade visual oficial). PNG via Img tag
 * funciona em todos os clientes principais (Gmail, Apple Mail, iOS, Outlook).
 *
 * O prop `dark` existe pra compat com call-sites mas o PNG lime já tem
 * contraste suficiente em fundos claros e escuros.
 */
interface Props {
  size?: number;

  dark?: boolean;
}

export function EmailMonogram({ size = 40 }: Props) {
  const env = getEmailEnv();
  return (
    <Img
      src={`${env.baseUrl}/brand/apexy-icon-t.png`}
      alt="Apexy"
      width={size}
      height={size}
      style={{ display: 'inline-block', verticalAlign: 'middle', border: 0 }}
    />
  );
}
