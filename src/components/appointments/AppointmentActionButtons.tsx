import Button from '../common/Button';
import { ACTION_LABELS, getAppointmentActions, type AppointmentAction } from '../../utils/appointmentActions';
import type { Appointment } from '../../types/Appointment';
import type { AppRole } from '../../types/User';

interface AppointmentActionButtonsProps {
  appointment: Appointment;
  role: AppRole;
  // true mientras se guarda un cambio de esta cita.
  busy?: boolean;
  onAction: (appointment: Appointment, action: AppointmentAction) => void;
  size?: 'xs' | 'sm';
  // 'modal': en celular, rejilla de dos columnas a todo el ancho, con la acción
  // principal arriba ocupando la fila; desde sm, en línea como siempre.
  layout?: 'inline' | 'modal';
}

const variantByAction: Record<AppointmentAction, 'admin-solid' | 'admin-outline' | 'admin-danger'> = {
  confirm: 'admin-outline',
  arrive: 'admin-solid',
  complete: 'admin-solid',
  reschedule: 'admin-outline',
  cancel: 'admin-danger',
};

// Solo muestra las acciones que el trigger permite para el estado de la cita
// y que el rol puede hacer.
function AppointmentActionButtons({
  appointment,
  role,
  busy = false,
  onAction,
  size = 'xs',
  layout = 'inline',
}: AppointmentActionButtonsProps) {
  const actions = getAppointmentActions(appointment.status, role);

  if (actions.length === 0) {
    return null;
  }

  const isModal = layout === 'modal';
  // Las secundarias van de a dos; si quedan impares, la última ocupa la fila.
  const secondary = actions.filter((action) => variantByAction[action] !== 'admin-solid');

  function modalClasses(action: AppointmentAction): string {
    if (variantByAction[action] === 'admin-solid') {
      return 'order-first col-span-2 sm:order-none';
    }
    return secondary.length % 2 === 1 && action === secondary.at(-1) ? 'col-span-2' : '';
  }

  return (
    <div className={isModal ? 'grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap' : 'flex flex-wrap gap-1.5'}>
      {actions.map((action) => (
        <Button
          key={action}
          type="button"
          variant={variantByAction[action]}
          size={size}
          disabled={busy}
          onClick={() => onAction(appointment, action)}
          className={isModal ? modalClasses(action) : ''}
        >
          {ACTION_LABELS[action]}
        </Button>
      ))}
    </div>
  );
}

export default AppointmentActionButtons;
