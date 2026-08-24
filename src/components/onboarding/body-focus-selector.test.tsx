import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { BodyFocusSelector } from '@/components/onboarding/body-focus-selector';

describe('BodyFocusSelector', () => {
  it('renderiza ilustracao frente por padrao', () => {
    render(<BodyFocusSelector value={[]} onChange={() => {}} />);
    expect(screen.getByTestId('body-front')).toBeInTheDocument();
  });

  it('click em regiao chama onChange com a regiao adicionada', () => {
    const onChange = vi.fn();
    render(<BodyFocusSelector value={[]} onChange={onChange} />);
    const front = screen.getByTestId('body-front');
    fireEvent.click(within(front).getByTestId('region-peito'));
    expect(onChange).toHaveBeenCalledWith(['peito'], { peito: 'primary' });
  });

  it('click em regiao ja selecionada remove', () => {
    const onChange = vi.fn();
    render(<BodyFocusSelector value={['peito']} onChange={onChange} />);
    const front = screen.getByTestId('body-front');
    fireEvent.click(within(front).getByTestId('region-peito'));
    expect(onChange).toHaveBeenCalledWith([], {});
  });

  it('marca visualmente a regiao selecionada no mapa', () => {
    render(<BodyFocusSelector value={['peito']} onChange={() => {}} />);
    const front = screen.getByTestId('body-front');
    const chest = within(front).getByTestId('region-peito');
    expect(chest).toHaveAttribute('aria-pressed', 'true');
    expect(chest).toHaveAttribute('data-state', 'selected');
  });

  it('nao expoe panturrilha na vista frontal', () => {
    render(<BodyFocusSelector value={[]} onChange={() => {}} />);
    const front = screen.getByTestId('body-front');
    expect(within(front).queryByTestId('region-panturrilha')).not.toBeInTheDocument();
    expect(within(front).queryByTestId('label-panturrilha')).not.toBeInTheDocument();
  });

  it('expoe panturrilha apenas na vista posterior', () => {
    render(<BodyFocusSelector value={[]} onChange={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: /body_selector\.back/i }));
    const back = screen.getByTestId('body-back');
    expect(within(back).getByTestId('region-panturrilha')).toBeInTheDocument();
    expect(within(back).getByTestId('label-panturrilha')).toBeInTheDocument();
  });

  it('expoe trapezio, triceps e posteriores na vista posterior', () => {
    render(<BodyFocusSelector value={[]} onChange={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: /body_selector\.back/i }));
    const back = screen.getByTestId('body-back');
    expect(within(back).getByTestId('region-trapezio')).toBeInTheDocument();
    expect(within(back).getByTestId('region-triceps')).toBeInTheDocument();
    expect(within(back).getByTestId('region-posteriores')).toBeInTheDocument();
  });

  it('expoe biceps e antebraco na frente sem expor o braco generico', () => {
    render(<BodyFocusSelector value={[]} onChange={() => {}} />);
    const front = screen.getByTestId('body-front');
    expect(within(front).getByTestId('region-biceps')).toBeInTheDocument();
    expect(within(front).getByTestId('region-antebraco')).toBeInTheDocument();
    expect(within(front).queryByTestId('region-bracos')).not.toBeInTheDocument();
    expect(within(front).queryByTestId('label-bracos')).not.toBeInTheDocument();
  });

  it('modo corpo inteiro nao desenha contornos internos acumulados', () => {
    render(
      <BodyFocusSelector
        value={[
          'corpo_todo',
          'peito',
          'costas',
          'abdomen',
          'biceps',
          'triceps',
          'antebraco',
          'pernas',
          'posteriores',
          'gluteos',
          'ombros',
          'panturrilha',
          'trapezio',
          'core',
        ]}
        onChange={() => {}}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /body_selector\.back/i }));
    const back = screen.getByTestId('body-back');
    const backRegion = within(back).getByTestId('region-costas');
    expect(backRegion.querySelector('path')).toHaveAttribute('stroke', 'transparent');
  });

  it('click em label via linha-guia tambem seleciona a regiao', () => {
    const onChange = vi.fn();
    render(<BodyFocusSelector value={[]} onChange={onChange} />);
    fireEvent.click(screen.getByTestId('label-ombros'));
    expect(onChange).toHaveBeenCalledWith(['ombros'], { ombros: 'primary' });
  });

  it('toggle "Corpo inteiro" seleciona todas as 13 regioes', () => {
    const onChange = vi.fn();
    render(<BodyFocusSelector value={[]} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: /body_regions\.corpo_todo/i }));
    expect(onChange).toHaveBeenCalledWith(
      expect.arrayContaining([
        'peito',
        'costas',
        'abdomen',
        'biceps',
        'triceps',
        'antebraco',
        'pernas',
        'posteriores',
        'gluteos',
        'ombros',
        'panturrilha',
        'trapezio',
        'core',
      ]),
      expect.objectContaining({ peito: 'secondary', costas: 'secondary' }),
    );
  });

  it('toggle "Corpo inteiro" deseleciona quando todas selecionadas', () => {
    const onChange = vi.fn();
    render(
      <BodyFocusSelector
        value={[
          'peito',
          'costas',
          'abdomen',
          'biceps',
          'triceps',
          'antebraco',
          'pernas',
          'posteriores',
          'gluteos',
          'ombros',
          'panturrilha',
          'trapezio',
          'core',
        ]}
        onChange={onChange}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /body_regions\.corpo_todo/i }));
    expect(onChange).toHaveBeenCalledWith([], {});
  });

  it('preset Push seleciona peito, ombros e triceps com prioridades', () => {
    const onChange = vi.fn();
    render(<BodyFocusSelector value={[]} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Push' }));

    expect(onChange).toHaveBeenCalledWith(
      ['peito', 'ombros', 'triceps'],
      { peito: 'primary', ombros: 'secondary', triceps: 'secondary' },
    );
  });

  it('mostra modo seguro quando ha lesao associada a regiao', () => {
    render(
      <BodyFocusSelector
        value={['pernas']}
        priorities={{ pernas: 'primary' }}
        safetyRestrictions={['lesao_joelho']}
        onChange={() => {}}
      />,
    );
    expect(screen.getAllByText(/Modo seguro/).length).toBeGreaterThan(0);
  });
});
