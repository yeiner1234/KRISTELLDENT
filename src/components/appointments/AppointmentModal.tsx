import type { ReactNode } from 'react';
import Modal from '../common/Modal';
import Button from '../common/Button';
import AppointmentStatus from './AppointmentStatus';
import AppointmentActionButtons from './AppointmentActionButtons';
import type { Appointment } from '../../types/Appointment';
import type { AppRole } from '../../types/User';
import { getAppointmentActions, type AppointmentAction } from '../../utils/appointmentActions';
import { formatDateLong, formatTimeRange } from '../../utils/date';
import { formatCurrency } from '../../utils/format';

interface AppointmentModalProps {
  appointment: Appointment | null;
  role: AppRole;
  professionalName?: string;
  patientLabel?: string;
  branchName?: string;
  onClose: () => void;
  onAction: (appointment: Appointment, action: AppointmentAction) => void;
  busy?: boolean;
  error?: string | null;
}

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-adm-line-faint py-3 last:border-b-0">
      <span className="shrink-0 text-[13px] text-adm-ink-300">{label}</span>
      <span className="min-w-0 break-words text-right text-sm font-medium text-adm-ink-700">{value}</span>
    </div>
  );
}

function AppointmentModal({
  appointment,
  role,
  professionalName,
  patientLabel,
  branchName,
  onClose,
  onAction,
  busy,
  error,
}: AppointmentModalProps) {
  const hasActions = appointment !== null && getAppointmentActions(appointment.status, role).length > 0;

  return (
    <Modal
      isOpen={appointment !== null}
      onClose={onClose}
      title="Detalle de la cita"
      footer={
        appointment && (
          // Un solo hijo para que en celular ocupe todo el ancho del pie. Con
          // acciones, en celular se cierra con la X de arriba.
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-start">
            <AppointmentActionButtons
              appointment={appointment}
              role={role}
              busy={busy}
              onAction={onAction}
              size="sm"
              layout="modal"
            />
            <Button
              type="button"
              variant="admin-outline"
              size="sm"
              onClick={onClose}
              className={`sm:order-first ${hasActions ? 'hidden sm:inline-flex' : ''}`}
            >
              Cerrar
            </Button>
          </div>
        )
      }
    >
      {appointment && (
        <div className="flex flex-col pt-2">
          {error && (
            <p
              role="alert"
              className="mb-3 rounded-[10px] border border-adm-status-cancelled-border bg-adm-status-cancelled-bg px-3.5 py-2.5 text-sm font-medium text-adm-danger-text"
            >
              {error}
            </p>
          )}
          <div className="mb-1 rounded-xl border border-adm-line-card bg-adm-line-faint/60 p-4">
            <div className="flex items-center justify-between gap-3">
              <AppointmentStatus status={appointment.status} theme="admin" />
              <span className="text-[13px] font-semibold tracking-wide text-adm-ink-400">
                {appointment.code}
              </span>
            </div>
            <p className="mt-3 inline-block text-[15px] font-semibold text-adm-ink-700 first-letter:uppercase">
              {formatDateLong(appointment.date)}
            </p>
            <p className="text-[22px] font-semibold tracking-[-0.02em] text-adm-ink-700 [font-variant-numeric:tabular-nums]">
              {formatTimeRange(appointment.startTime, appointment.endTime)}
            </p>
          </div>
          {patientLabel && <Row label="Paciente" value={patientLabel} />}
          <Row label="Profesional" value={professionalName || '—'} />
          {branchName && <Row label="Sede" value={branchName} />}
          {appointment.serviceName && (
            <Row
              label="Servicio"
              value={
                appointment.serviceDuration ? `${appointment.serviceName} (${appointment.serviceDuration} min)` : appointment.serviceName
              }
            />
          )}
          {appointment.servicePrice !== null && appointment.servicePrice !== undefined && (
            <Row label="Precio" value={formatCurrency(appointment.servicePrice)} />
          )}
          {appointment.reason && (
            <div className="py-3">
              <span className="text-[13px] text-adm-ink-300">Motivo</span>
              <p className="mt-1 text-sm text-adm-ink-700">{appointment.reason}</p>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

export default AppointmentModal;
