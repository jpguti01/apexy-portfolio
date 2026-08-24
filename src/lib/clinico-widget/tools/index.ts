import type Anthropic from '@anthropic-ai/sdk';
import {
  GET_PATIENT_BY_PHONE_TOOL,
  getPatientByPhone,
  getPatientByPhoneInput,
} from './get-patient-by-phone';
import {
  GET_PATIENT_SUMMARY_TOOL,
  getPatientSummary,
  getPatientSummaryInput,
} from './get-patient-summary';
import {
  GET_RECENT_CHECKINS_TOOL,
  getRecentCheckins,
  getRecentCheckinsInput,
} from './get-recent-checkins';
import {
  GET_APPOINTMENTS_TOOL,
  getAppointments,
  getAppointmentsInput,
} from './get-appointments';
import {
  GET_ACTIVE_PLAN_TOOL,
  getActivePlan,
  getActivePlanInput,
} from './get-active-plan';
import type { ToolContext, ToolResult } from './types';

export const CLINICO_WIDGET_TOOLS: Anthropic.Tool[] = [
  GET_PATIENT_BY_PHONE_TOOL,
  GET_PATIENT_SUMMARY_TOOL,
  GET_RECENT_CHECKINS_TOOL,
  GET_APPOINTMENTS_TOOL,
  GET_ACTIVE_PLAN_TOOL,
] as unknown as Anthropic.Tool[];

export async function dispatchTool(
  name: string,
  input: unknown,
  ctx: ToolContext,
): Promise<ToolResult<unknown>> {
  switch (name) {
    case 'get_patient_by_phone': {
      const parsed = getPatientByPhoneInput.safeParse(input);
      if (!parsed.success) return { ok: false, error: `input inválido: ${parsed.error.message}` };
      return getPatientByPhone(parsed.data, ctx);
    }
    case 'get_patient_summary': {
      const parsed = getPatientSummaryInput.safeParse(input);
      if (!parsed.success) return { ok: false, error: `input inválido: ${parsed.error.message}` };
      return getPatientSummary(parsed.data, ctx);
    }
    case 'get_recent_checkins': {
      const parsed = getRecentCheckinsInput.safeParse(input);
      if (!parsed.success) return { ok: false, error: `input inválido: ${parsed.error.message}` };
      return getRecentCheckins(parsed.data, ctx);
    }
    case 'get_appointments': {
      const parsed = getAppointmentsInput.safeParse(input);
      if (!parsed.success) return { ok: false, error: `input inválido: ${parsed.error.message}` };
      return getAppointments(parsed.data, ctx);
    }
    case 'get_active_plan': {
      const parsed = getActivePlanInput.safeParse(input);
      if (!parsed.success) return { ok: false, error: `input inválido: ${parsed.error.message}` };
      return getActivePlan(parsed.data, ctx);
    }
    default:
      return { ok: false, error: `tool desconhecida: ${name}` };
  }
}
