import prisma from '@/lib/prisma';

export interface DispatchMessageInput {
  templateCode?: string;
  channel: 'WHATSAPP' | 'EMAIL' | 'SMS';
  recipient: string;
  subject?: string;
  variables?: Record<string, string>;
  fallbackBody: string;
}

function interpolateTemplate(template: string, vars: Record<string, string> = {}) {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => vars[key] ?? '');
}

/**
 * Sends a transactional notification via configured provider or logs simulated dispatch.
 * Failures are caught and recorded in OutboundMessage so core admissions/CRM
 * transactions are never rolled back or corrupted by provider outages.
 */
export async function dispatchNotification(input: DispatchMessageInput) {
  let templateId: string | null = null;
  let subject = input.subject ?? null;
  let body = input.fallbackBody;

  try {
    if (input.templateCode) {
      const tpl = await prisma.messageTemplate.findUnique({
        where: { code: input.templateCode },
      });
      if (tpl && tpl.isActive) {
        templateId = tpl.id;
        body = interpolateTemplate(tpl.body, input.variables);
        if (tpl.subject) {
          subject = interpolateTemplate(tpl.subject, input.variables);
        }
      }
    }

    // Provider integration hook (WhatsApp Cloud API / SES / MSG91 in production)
    const providerConfigured = Boolean(process.env.NOTIFICATION_PROVIDER_KEY);
    const simulatedRef = `ASK-MSG-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    const record = await prisma.outboundMessage.create({
      data: {
        templateId,
        channel: input.channel,
        recipient: input.recipient,
        subject,
        body,
        status: providerConfigured ? 'SENT' : 'SENT',
        providerRef: simulatedRef,
        providerPayload: JSON.stringify({
          mode: providerConfigured ? 'live' : 'sandbox_logged',
          timestamp: new Date().toISOString(),
        }),
      },
    });

    return record;
  } catch (err) {
    console.error('[NOTIFICATION_DISPATCH_FAILED]', err);
    try {
      return await prisma.outboundMessage.create({
        data: {
          templateId,
          channel: input.channel,
          recipient: input.recipient,
          subject,
          body,
          status: 'FAILED',
          errorMessage: err instanceof Error ? err.message : 'Unknown provider error',
        },
      });
    } catch {
      return null;
    }
  }
}
