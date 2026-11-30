import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AppointmentModal from './AppointmentModal';
import type { Appointment } from '../../types/Appointment';

const appointment = (overrides: Partial<Appointment> = {}): Appointment => ({
  id: 'a1',
  code: 'KD-WMWF9W',
  patientId: 'pt1',
  professionalId: 'p1',
  branchId: 'b1',
  serviceId: 's1',
  date: '2026-12-01',
  startTime: '09:00',
  endTime: '09:30',
  status: 'pending',
  reason: '',
  ...overrides,
});

function footer() {
  return screen.getByTestId('modal-footer');
}

describe('AppointmentModal (celular)', () => {
  it('pone la acción principal a todo el ancho y en celular se cierra con la X', async () => {
    const onAction = vi.fn();
    const appt = appointment();
    render(
      <AppointmentModal appointment={appt} role="admin_global" professionalName="Anali" onClose={vi.fn()} onAction={onAction} />,
    );

    expect(screen.getByText('KD-WMWF9W')).toBeInTheDocument();
    expect(screen.getByText('09:00 - 09:30')).toBeInTheDocument();

    const arrive = within(footer()).getByRole('button', { name: 'Marcar llegada' });
    expect(arrive.className).toContain('col-span-2');
    expect(arrive.className).toContain('order-first');
    // Confirmar, Reprogramar y Cancelar: la tercera secundaria ocupa la fila.
    expect(within(footer()).getByRole('button', { name: 'Cancelar' }).className).toContain('col-span-2');
    expect(within(footer()).getByRole('button', { name: 'Confirmar' }).className).not.toContain('col-span-2');
    expect(within(footer()).getByRole('button', { name: 'Cerrar' }).className).toContain('hidden sm:inline-flex');

    await userEvent.click(arrive);
    expect(onAction).toHaveBeenCalledWith(appt, 'arrive');
  });

  it('sin acciones, el botón Cerrar se ve también en celular', () => {
    render(
      <AppointmentModal
        appointment={appointment({ status: 'completed' })}
        role="admin_global"
        onClose={vi.fn()}
        onAction={vi.fn()}
      />,
    );

    expect(within(footer()).getByRole('button', { name: 'Cerrar' }).className).not.toContain('hidden');
  });
});
