import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PatientsPage from './PatientsPage';
import { createPatient } from '../../services/patientService';
import type { Appointment } from '../../types/Appointment';

const appointment = (overrides: Partial<Appointment>): Appointment => ({
  id: 'a1',
  code: 'KD-AAA111',
  patientId: 'pt1',
  professionalId: 'p1',
  branchId: 'b1',
  serviceId: null,
  serviceName: 'Limpieza',
  date: '2026-11-25',
  startTime: '10:30',
  endTime: '11:00',
  status: 'pending',
  reason: '',
  ...overrides,
});

vi.mock('../../utils/date', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../utils/date')>()),
  getTodayIsoDate: () => '2026-11-25',
}));
vi.mock('../../hooks/useAppointments', () => ({
  useAllAppointments: () => ({
    appointments: [
      appointment({ id: 'a1' }),
      appointment({ id: 'a2', date: '2026-10-01', status: 'completed', serviceName: 'Resina' }),
    ],
    isLoading: false,
    error: null,
    refetch: vi.fn(),
  }),
}));
const refetchPatients = vi.fn();

vi.mock('../../services/patientService', () => ({
  createPatient: vi.fn(),
}));
vi.mock('../../hooks/usePatients', () => ({
  useAllPatients: () => ({
    patients: [
      { id: 'pt1', dni: '12345678', firstName: 'Ana', lastName: 'Ríos', phone: null, email: null },
      { id: 'pt2', dni: '87654321', firstName: 'Luis', lastName: 'Paz', phone: null, email: null },
    ],
    isLoading: false,
    error: null,
    refetch: refetchPatients,
  }),
}));
vi.mock('../../hooks/useAdminProfessionals', () => ({
  useAdminProfessionals: () => ({
    professionals: [
      { id: 'p1', fullName: 'Dra. Vega', role: 'especialista', bio: null, active: true, specialtyIds: [], branchIds: ['b1'], serviceIds: [] },
    ],
    isLoading: false,
    error: null,
    refetch: vi.fn(),
  }),
}));
vi.mock('../../hooks/useAdminServices', () => ({
  useAdminServices: () => ({ services: [], isLoading: false, error: null, refetch: vi.fn() }),
}));
vi.mock('../../hooks/useAdminBranches', () => ({
  useAdminBranches: () => ({
    branches: [{ id: 'b1', name: 'KristellDent Jaen', active: true }],
    isLoading: false,
    error: null,
    refetch: vi.fn(),
  }),
}));

describe('PatientsPage (admin)', () => {
  it('lista también a los pacientes sin citas y muestra el resumen', () => {
    render(<PatientsPage />);

    expect(screen.getByText('2 pacientes')).toBeInTheDocument();
    const ana = screen.getByRole('button', { name: 'Ver ficha de Ana Ríos' });
    expect(within(ana).getByText('Hoy · 10:30')).toBeInTheDocument();
    const luis = screen.getByRole('button', { name: 'Ver ficha de Luis Paz' });
    expect(within(luis).getByText('Sin cita programada')).toBeInTheDocument();
  });

  it('la ficha muestra la sede por su nombre', async () => {
    render(<PatientsPage />);

    await userEvent.click(screen.getByRole('button', { name: 'Ver ficha de Ana Ríos' }));

    const dialog = await screen.findByRole('dialog', { name: 'Ana Ríos' });
    expect(within(dialog).getAllByText(/KristellDent Jaen/).length).toBeGreaterThan(0);
  });

  it('«Nuevo paciente» registra al paciente en la sede y recarga la lista', async () => {
    vi.mocked(createPatient).mockResolvedValueOnce({
      id: 'pt3',
      dni: '11223344',
      firstName: 'Rosa',
      lastName: 'Díaz',
      phone: '987654321',
      email: 'rosa@correo.com',
    });
    render(<PatientsPage />);

    await userEvent.click(screen.getByRole('button', { name: 'Nuevo paciente' }));
    const dialog = await screen.findByRole('dialog', { name: 'Nuevo paciente' });
    // Una sola sede: no se pregunta, se muestra.
    expect(within(dialog).getByText('KristellDent Jaen')).toBeInTheDocument();

    await userEvent.type(within(dialog).getByLabelText('DNI'), '1122a3344');
    await userEvent.type(within(dialog).getByLabelText('Nombres'), 'Rosa');
    await userEvent.type(within(dialog).getByLabelText('Apellidos'), 'Díaz');
    await userEvent.type(within(dialog).getByLabelText('Celular'), '987654321');
    await userEvent.type(within(dialog).getByLabelText('Correo'), 'rosa@correo.com');
    await userEvent.click(screen.getByRole('button', { name: 'Registrar paciente' }));

    expect(createPatient).toHaveBeenCalledWith(
      expect.objectContaining({ dni: '11223344', firstName: 'Rosa', lastName: 'Díaz', branchId: 'b1' }),
      expect.any(String),
    );
    expect(refetchPatients).toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Nuevo paciente' })).not.toBeInTheDocument());
  });

  it('si el registro falla, el mensaje se ve en el formulario y no se cierra', async () => {
    vi.mocked(createPatient).mockRejectedValueOnce(new Error('Ya hay un paciente registrado con ese DNI.'));
    render(<PatientsPage />);

    await userEvent.click(screen.getByRole('button', { name: 'Nuevo paciente' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Registrar paciente' }));

    const dialog = screen.getByRole('dialog', { name: 'Nuevo paciente' });
    expect(await within(dialog).findByText('Ya hay un paciente registrado con ese DNI.')).toBeInTheDocument();
  });
});
