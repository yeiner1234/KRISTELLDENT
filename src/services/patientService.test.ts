import { beforeEach, describe, expect, it, vi } from 'vitest';
import { supabase } from '../lib/supabase';
import { findCall, mockQuery } from '../test/mockQuery';
import { createPatient, validatePatientInput, type NewPatientInput } from './patientService';

vi.mock('../lib/supabase', () => ({
  supabase: { from: vi.fn() },
}));

const input: NewPatientInput = {
  dni: ' 12345678 ',
  firstName: '  Ana  ',
  lastName: ' Ríos ',
  phone: ' 987654321 ',
  email: ' ana@correo.com ',
  birthDate: '1990-05-10',
  address: '  Jr. Lima 123 ',
  branchId: 'jaen',
};

const row = {
  id: 'pt1',
  dni: '12345678',
  first_name: 'Ana',
  last_name: 'Ríos',
  phone: '987654321',
  email: 'ana@correo.com',
  history_number: 245,
  birth_date: '1990-05-10',
  address: 'Jr. Lima 123',
};

describe('validatePatientInput', () => {
  it('acepta un paciente completo', () => {
    expect(validatePatientInput(input, '2026-11-29')).toBeNull();
  });

  it('pide sede, DNI de 8 dígitos, nombres, apellidos, celular de 9 dígitos y correo válido', () => {
    expect(validatePatientInput({ ...input, branchId: '' }, '2026-11-29')).toBe('Elige la sede donde se registra.');
    expect(validatePatientInput({ ...input, dni: '1234567' }, '2026-11-29')).toBe('El DNI debe tener 8 dígitos.');
    expect(validatePatientInput({ ...input, firstName: 'A' }, '2026-11-29')).toBe('Escribe los nombres del paciente.');
    expect(validatePatientInput({ ...input, lastName: ' ' }, '2026-11-29')).toBe('Escribe los apellidos del paciente.');
    expect(validatePatientInput({ ...input, phone: '12345' }, '2026-11-29')).toBe('El celular debe tener 9 dígitos.');
    expect(validatePatientInput({ ...input, email: 'ana@' }, '2026-11-29')).toBe('Ingresa un correo válido.');
  });

  it('la fecha de nacimiento y la dirección son opcionales, pero la fecha no puede ser futura', () => {
    expect(validatePatientInput({ ...input, birthDate: '', address: '' }, '2026-11-29')).toBeNull();
    expect(validatePatientInput({ ...input, birthDate: '2026-11-30' }, '2026-11-29')).toBe(
      'La fecha de nacimiento no puede ser futura.',
    );
    expect(validatePatientInput({ ...input, birthDate: '1899-12-31' }, '2026-11-29')).toBe(
      'Revisa la fecha de nacimiento.',
    );
  });
});

describe('createPatient', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('guarda los datos sin espacios de más y en la sede elegida', async () => {
    const query = mockQuery({ data: row });
    vi.mocked(supabase.from).mockReturnValue(query as never);

    const patient = await createPatient(input, '2026-11-29');

    expect(supabase.from).toHaveBeenCalledWith('patients');
    expect(findCall(query, 'insert')?.args[0]).toEqual({
      dni: '12345678',
      first_name: 'Ana',
      last_name: 'Ríos',
      phone: '987654321',
      email: 'ana@correo.com',
      birth_date: '1990-05-10',
      address: 'Jr. Lima 123',
      registered_branch_id: 'jaen',
    });
    expect(patient).toEqual({
      id: 'pt1',
      dni: '12345678',
      firstName: 'Ana',
      lastName: 'Ríos',
      phone: '987654321',
      email: 'ana@correo.com',
      historyNumber: 245,
      birthDate: '1990-05-10',
      address: 'Jr. Lima 123',
    });
  });

  it('sin fecha de nacimiento ni dirección, las guarda vacías (null)', async () => {
    const query = mockQuery({ data: row });
    vi.mocked(supabase.from).mockReturnValue(query as never);

    await createPatient({ ...input, birthDate: '', address: '  ' }, '2026-11-29');

    expect(findCall(query, 'insert')?.args[0]).toMatchObject({ birth_date: null, address: null });
  });

  it('no escribe nada si los datos no son válidos', async () => {
    await expect(createPatient({ ...input, dni: 'abc' }, '2026-11-29')).rejects.toThrow('El DNI debe tener 8 dígitos.');
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it('un DNI ya registrado se explica con un mensaje claro', async () => {
    vi.mocked(supabase.from).mockReturnValue(
      mockQuery({
        error: { code: '23505', message: 'duplicate key value violates unique constraint "patients_dni_key"' },
      }) as never,
    );

    await expect(createPatient(input, '2026-11-29')).rejects.toThrow(
      'Ya hay un paciente registrado con ese DNI. Búscalo en la lista o créale su cita desde «Nueva cita».',
    );
  });

  it('sin permiso para esa sede, lo dice sin texto técnico', async () => {
    vi.mocked(supabase.from).mockReturnValue(
      mockQuery({ error: { code: '42501', message: 'new row violates row-level security policy for table "patients"' } }) as never,
    );

    await expect(createPatient(input, '2026-11-29')).rejects.toThrow('No tienes permiso para registrar pacientes en esa sede.');
  });
});
