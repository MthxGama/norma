import "server-only";
import { getResendClient } from "@/lib/email/resend";

interface EmailBaseParams {
  to: string;
}

function getEmailFrom(): string {
  return (
    process.env.EMAIL_FROM ??
    "Norma — Sistemas de Marca <contato@norma.design>"
  );
}

function renderNormaEmailHtml(params: {
  tag: string;
  title: string;
  paragraphs: string[];
  ctaLabel?: string;
  ctaUrl?: string;
  footerNote?: string;
}): string {
  const paragraphsHtml = params.paragraphs
    .map(
      (p) =>
        `<p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:#3f3f3c;">${p}</p>`,
    )
    .join("");

  const ctaHtml =
    params.ctaLabel && params.ctaUrl
      ? `<div style="margin:28px 0 8px 0;">
           <a href="${params.ctaUrl}" style="display:inline-block;background-color:#E64825;color:#FFFFFF;text-decoration:none;padding:13px 22px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;letter-spacing:0.08em;text-transform:uppercase;">
             ${params.ctaLabel}
           </a>
         </div>`
      : "";

  return `<!DOCTYPE html>
<html lang="pt-BR">
  <body style="margin:0;padding:32px 16px;background-color:#F8F8F6;font-family:-apple-system,BlinkMacSystemFont,'Inter',sans-serif;color:#111111;">
    <div style="max-width:580px;margin:0 auto;background-color:#FFFFFF;border:1px solid #DCDCDA;">
      <div style="padding:22px 28px;border-bottom:1px solid #DCDCDA;background-color:#001F3E;">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 469.65 98.61" height="20" fill="#FFFFFF" role="img" aria-label="Norma">
          <path d="M33.62,1.69l12.52,53.03V1.69h33.62v95.23h-33.62l-12.52-53.03v53.03H0V1.69H33.62Z"/>
          <path d="M172.17,49.23c0,33.2-17.16,49.38-42.76,49.38s-42.63-16.18-42.63-49.38S103.94,0,129.41,0,172.17,16.18,172.17,49.23ZM121.81,49.23c0,15.34,1.69,21.39,7.6,21.39s7.73-6.05,7.73-21.39-1.83-21.24-7.73-21.24S121.81,33.9,121.81,49.23Z"/>
          <path d="M220.97,1.69c25.46,0,42.62,9.42,42.62,28.97,0,15.2-10.41,22.79-27.01,25.33,15.48,3.51,25.89,11.95,25.89,30.38v10.55h-35.03v-14.07c0-14.49-5.77-18.14-14.49-18.56v32.63h-33.76V1.69H220.97ZM212.95,41.36h7.04c6.61,0,8.58-2.25,8.58-5.77s-1.97-5.91-8.58-5.91h-7.04V41.36Z"/>
          <path d="M313.66,1.69l7.03,61.47,7.6-61.47h40.79v95.23h-33.62v-63.16l-9.14,63.16h-12.66l-9.42-61.61v61.61h-33.62V1.69H313.66Z"/>
          <path d="M443.49,0l26.16,96.92h-33.9l-2.25-11.82h-22.65l-2.25,11.82h-32.49L402.27,0H443.49ZM416.48,57.11h11.81l-5.76-30.38L416.48,57.11Z"/>
        </svg>
      </div>
      <div style="padding:32px 28px;">
        <p style="margin:0 0 12px 0;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#E64825;">
          ${params.tag}
        </p>
        <h1 style="margin:0 0 20px 0;font-size:22px;line-height:1.3;font-weight:600;color:#111111;">
          ${params.title}
        </h1>
        ${paragraphsHtml}
        ${ctaHtml}
      </div>
      <div style="padding:18px 28px;border-top:1px solid #DCDCDA;background-color:#F8F8F6;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;color:#52524E;">
        ${params.footerNote ?? "Norma Design • Escopo fechado, preço fixo e prazo claro."}
      </div>
    </div>
  </body>
</html>`;
}

async function sendEmailSafe(params: {
  to: string;
  subject: string;
  html: string;
}) {
  if (!process.env.RESEND_API_KEY) {
    console.warn(`[Norma Email] RESEND_API_KEY ausente. E-mail simulado para ${params.to}: "${params.subject}"`);
    return { skipped: true as const };
  }

  const resend = getResendClient();
  const { data, error } = await resend.emails.send({
    from: getEmailFrom(),
    to: params.to,
    subject: params.subject,
    html: params.html,
  });

  if (error) {
    throw new Error(`Falha ao enviar e-mail via Resend: ${error.message}`);
  }

  return { skipped: false as const, id: data?.id };
}

/** E-mail 01 — Pagamento Aprovado */
export async function sendEmail01PaymentConfirmed(
  params: EmailBaseParams & {
    packageName: string;
    portalUrl: string;
  },
) {
  return sendEmailSafe({
    to: params.to,
    subject: "Pedido confirmado: seu acesso à Área do Cliente Norma",
    html: renderNormaEmailHtml({
      tag: "01 / PEDIDO CONFIRMADO",
      title: `Seu projeto de ${params.packageName} está confirmado.`,
      paragraphs: [
        "Seu pagamento foi aprovado e sua Área do Cliente já está liberada.",
        "O nosso fluxo funciona em três etapas claras: <strong>1)</strong> você preenche o briefing estruturado no portal; <strong>2)</strong> assim que enviar, a agenda é destravada para marcarmos a reunião de alinhamento (45 a 60 min); <strong>3)</strong> o prazo de entrega em dias úteis começa no primeiro dia útil após a reunião.",
        "Clique no botão abaixo para acessar diretamente o seu formulário de briefing.",
      ],
      ctaLabel: "Acessar Área do Cliente e iniciar briefing",
      ctaUrl: params.portalUrl,
    }),
  });
}

/** E-mail 02 — Cron 48h sem briefing */
export async function sendEmail02BriefingReminder(
  params: EmailBaseParams & {
    companyName: string;
    portalUrl: string;
  },
) {
  return sendEmailSafe({
    to: params.to,
    subject: `Falta apenas o briefing para iniciarmos o projeto da ${params.companyName}`,
    html: renderNormaEmailHtml({
      tag: "02 / LEMBRETE DE BRIEFING",
      title: "Seu rascunho está salvo na Área do Cliente.",
      paragraphs: [
        `Notamos que o briefing do projeto de <strong>${params.companyName}</strong> ainda não foi enviado.`,
        "Lembrando: a agenda da nossa reunião de alinhamento é liberada automaticamente assim que você concluir e enviar o formulário. Todo o seu progresso fica salvo como rascunho a cada resposta.",
      ],
      ctaLabel: "Continuar preenchimento do briefing",
      ctaUrl: params.portalUrl,
    }),
  });
}

/** E-mail 03 — Briefing Enviado */
export async function sendEmail03BriefingSubmitted(
  params: EmailBaseParams & {
    companyName: string;
    businessDaysSla: number;
    portalUrl: string;
  },
) {
  return sendEmailSafe({
    to: params.to,
    subject: "Briefing recebido — agende sua reunião de alinhamento",
    html: renderNormaEmailHtml({
      tag: "03 / BRIEFING RECEBIDO",
      title: "Agenda destravada para o alinhamento.",
      paragraphs: [
        `Recebemos todas as respostas e referências visuais para <strong>${params.companyName}</strong>.`,
        `Sua agenda já está liberada na Área do Cliente para escolher o melhor horário para nossa reunião de alinhamento (45 a 60 minutos). O prazo oficial de <strong>${params.businessDaysSla} dias úteis</strong> começa a contar no primeiro dia útil após a chamada.`,
      ],
      ctaLabel: "Escolher horário da reunião",
      ctaUrl: params.portalUrl,
    }),
  });
}

/** E-mail 04 — Reunião Agendada */
export async function sendEmail04MeetingScheduled(
  params: EmailBaseParams & {
    companyName: string;
    formattedDateTime: string;
    meetingUrl: string | null;
    portalUrl: string;
  },
) {
  return sendEmailSafe({
    to: params.to,
    subject: `Confirmado: Reunião de alinhamento Norma + ${params.companyName}`,
    html: renderNormaEmailHtml({
      tag: "04 / REUNIÃO CONFIRMADA",
      title: `Alinhamento agendado para ${params.formattedDateTime}.`,
      paragraphs: [
        `Nossa chamada de alinhamento para o projeto <strong>${params.companyName}</strong> está confirmada para <strong>${params.formattedDateTime}</strong> (Horário de Brasília).`,
        params.meetingUrl
          ? `Link da sala de videoconferência: <a href="${params.meetingUrl}" style="color:#E64825;">${params.meetingUrl}</a>`
          : "O link da sala de videoconferência está disponível na sua Área do Cliente.",
        "Orientação importante: garanta a presença do decisor final do projeto para validarmos o direcionamento sem retrabalhos. Reagendamentos são permitidos com no mínimo 12h de antecedência.",
      ],
      ctaLabel: "Ver detalhes na Área do Cliente",
      ctaUrl: params.portalUrl,
    }),
  });
}

/** E-mail 05 — Pós-Reunião / Início da Produção */
export async function sendEmail05ProductionStarted(
  params: EmailBaseParams & {
    companyName: string;
    dueDateFormatted: string;
    businessDaysSla: number;
    portalUrl: string;
  },
) {
  return sendEmailSafe({
    to: params.to,
    subject: `Produção iniciada: previsão de entrega em ${params.dueDateFormatted}`,
    html: renderNormaEmailHtml({
      tag: "05 / EM PRODUÇÃO",
      title: `Previsão oficial de entrega: ${params.dueDateFormatted}.`,
      paragraphs: [
        `Concluímos nossa reunião de alinhamento e iniciamos a construção do projeto de <strong>${params.companyName}</strong>.`,
        `Seu cronograma oficial é de <strong>${params.businessDaysSla} dias úteis</strong>, com previsão de primeira apresentação para <strong>${params.dueDateFormatted}</strong> (desconsiderando finais de semana e feriados nacionais).`,
      ],
      ctaLabel: "Acompanhar status no portal",
      ctaUrl: params.portalUrl,
    }),
  });
}

/** E-mail 06 — Apresentação Publicada */
export async function sendEmail06PresentationPublished(
  params: EmailBaseParams & {
    companyName: string;
    roundNumber: number;
    stageLabel: string;
    portalUrl: string;
  },
) {
  return sendEmailSafe({
    to: params.to,
    subject: `Apresentação disponível: projeto ${params.companyName}`,
    html: renderNormaEmailHtml({
      tag: `06 / APRESENTAÇÃO DISPONÍVEL — ${params.stageLabel}`,
      title: `A apresentação (Rodada ${params.roundNumber}) está pronta para sua análise.`,
      paragraphs: [
        `Publicamos o PDF de apresentação e o vídeo explicativo do projeto <strong>${params.companyName}</strong> na sua Área do Cliente.`,
        "Enquanto o projeto aguarda sua análise, a contagem do prazo em dias úteis fica pausada. Assista ao vídeo com calma para aprovar a etapa ou concentrar todos os ajustes desejados em um único envio.",
      ],
      ctaLabel: "Revisar apresentação no portal",
      ctaUrl: params.portalUrl,
    }),
  });
}

/** E-mail 07 — Entrega Final */
export async function sendEmail07FinalDelivery(
  params: EmailBaseParams & {
    companyName: string;
    portalUrl: string;
  },
) {
  return sendEmailSafe({
    to: params.to,
    subject: `Arquivos finais liberados — ${params.companyName}`,
    html: renderNormaEmailHtml({
      tag: "07 / PROJETO CONCLUÍDO",
      title: "Todos os arquivos finais estão liberados para download.",
      paragraphs: [
        `Obrigado por construir com a Norma. O projeto da marca <strong>${params.companyName}</strong> foi aprovado e finalizado.`,
        "O pacote completo (.ZIP) contendo arquivos matrizes, versões exportadas e o guia da marca já está disponível na sua Área do Cliente. Recomendamos fazer o download e manter uma cópia de backup em nuvem da sua empresa.",
      ],
      ctaLabel: "Baixar Pacote Completo (.ZIP)",
      ctaUrl: params.portalUrl,
    }),
  });
}
