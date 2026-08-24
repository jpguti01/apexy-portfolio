import { ChevronDown } from 'lucide-react'

interface FaqItem {
  q: string
  a: string
}

const FAQ: FaqItem[] = [
  {
    q: 'O Free substitui um especialista?',
    a: 'Nao. O Free usa suas respostas do onboarding para escolher uma dieta base e um treino base entre modelos iniciais. Ele serve para comecar com direcao; se nao encaixar, o melhor caminho e contratar um especialista.',
  },
  {
    q: 'Existe garantia? E se eu nao gostar?',
    a: 'Sim. Voce tem 7 dias de garantia. Se decidir voltar atras nesse periodo, devolvemos 100% do valor pelo mesmo canal de suporte.',
  },
  {
    q: 'Como funciona o pagamento?',
    a: 'Voce pode pagar com PIX, boleto ou cartao. PIX confirma em poucos minutos; cartao abre um checkout seguro com antifraude e 3DS quando necessario; boleto pode levar 1 a 3 dias uteis. O plano ativa assim que o pagamento for confirmado.',
  },
  {
    q: 'Qual e a diferenca entre Pro e Master Duo?',
    a: 'Pro conecta voce a 1 especialista escolhido. Master Duo conecta 2 especialistas no mesmo plano, normalmente nutricionista + personal, com acompanhamento integrado, agenda, chat e revisoes mensais.',
  },
  {
    q: 'Posso contratar um especialista Top?',
    a: 'Pode. Especialistas mais disputados entram como add-on separado, com preco exibido antes do checkout. Assim o plano principal continua claro e voce adiciona um profissional premium so quando fizer sentido.',
  },
  {
    q: 'Posso cancelar a qualquer momento?',
    a: 'Sim. O acesso continua ativo ate o fim do ciclo ja pago. Nao existe multa nem taxa de cancelamento.',
  },
  {
    q: 'Como troco de plano?',
    a: 'Upgrade e imediato depois da confirmacao do pagamento. Downgrade entra em vigor no proximo ciclo para nao desperdicar dias ja pagos.',
  },
  {
    q: 'Posso trocar de especialista no plano Master Duo?',
    a: 'Pode. O Master Duo inclui dois especialistas, e voce pode trocar dentro da rede Apexy quando fizer sentido. O historico do plano acompanha voce.',
  },
  {
    q: 'O que acontece se a assinatura vencer?',
    a: 'Voce volta automaticamente para o Free. Historico, conquistas e dados permanecem preservados; apenas recursos premium ficam bloqueados ate a renovacao.',
  },
]

export function PlanoFaq() {
  return (
    <div className="space-y-2">
      <h2 className="mb-3 font-syne text-lg font-extrabold text-text-primary">Perguntas frequentes</h2>
      {FAQ.map((item) => (
        <details
          key={item.q}
          className="group rounded-card border border-[var(--color-border)] bg-[var(--color-bg2)] transition-colors hover:border-[var(--color-border-strong)]"
        >
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-3.5 [&::-webkit-details-marker]:hidden">
            <span className="font-syne text-sm font-bold text-text-primary">{item.q}</span>
            <ChevronDown size={16} className="shrink-0 text-text-muted transition-transform group-open:rotate-180" />
          </summary>
          <div className="px-5 pb-4 pt-0 text-sm leading-6 text-text-muted">{item.a}</div>
        </details>
      ))}
    </div>
  )
}
