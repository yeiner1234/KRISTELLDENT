import { supabase } from '../lib/supabase';
import type { Patient } from '../types/Patient';
import { isValidDni, isValidEmail, isValidPhone } from '../utils/validation';

interface PatientRow {
  id: string;
  dni: string;
  first_name: string;
  last_name: string;
  phone: string | null;
  email: string | null;
  history_number?: number | null;
  birth_date?: string | null;
  address?: string | null;
}

function mapRow(row: PatientRow): Patient {
  return {
    id: row.id,
    dni: row.dni,
    firstName: row.first_name,
    lastName: row.last_name,
    phone: row.phone,
    email: row.email,
    historyNumber: row.history_number ?? null,
    birthDate: row.birth_date ?? null,
    address: row.address ?? null,
  };
}

export async function getAllPatients(): Promise<Patient[]> {
  const { data, error } = await supabase
    .from('patients')
    .select('id, dni, first_name, last_name, phone, email, history_number, birth_date, address')
    .order('last_name', { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map(mapRow);
}

export interface NewPatientInput {
  dni: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  // Opcionales: '' si no se saben.
  birthDate: string;
  address: string;
  // Sede donde se registra: con ella lo ve la admin de esa sede aunque aún no
  // tenga citas.
  branchId: string;
}

const PATIENT_COLUMNS = 'id, dni, first_name, last_name, phone, email, history_number, birth_date, address';

// `today` es la fecha de hoy en Lima (YYYY-MM-DD).
export function validatePatientInput(input: NewPatientInput, today: string): string | null {
  if (!input.branchId) return 'Elige la sede donde se registra.';
  if (!isValidDni(input.dni)) return 'El DNI debe tener 8 dígitos.';
  if (input.firstName.trim().length < 2) return 'Escribe los nombres del paciente.';
  if (input.lastName.trim().length < 2) return 'Escribe los apellidos del paciente.';
  if (!isValidPhone(input.phone)) return 'El celular debe tener 9 dígitos.';
  if (!isValidEmail(input.email)) return 'Ingresa un correo válido.';
  if (input.birthDate) {
    // Misma regla que patients_birth_date_check.
    if (input.birthDate <= '1900-01-01') return 'Revisa la fecha de nacimiento.';
    if (input.birthDate > today) return 'La fecha de nacimiento no puede ser futura.';
  }
  return null;
}

// Lo usa el personal de administración (RLS: admin_global en cualquier sede,
// admin_sede en la suya).
export async function createPatient(input: NewPatientInput, today: string): Promise<Patient> {
  const problem = validatePatientInput(input, today);
  if (problem) {
    throw new Error(problem);
  }

  const { data, error } = await supabase
    .from('patients')
    .insert({
      dni: input.dni.trim(),
      first_name: input.firstName.trim(),
      last_name: input.lastName.trim(),
      phone: input.phone.trim(),
      email: input.email.trim(),
      birth_date: input.birthDate || null,
      address: input.address.trim() || null,
      registered_branch_id: input.branchId,
    })
    .select(PATIENT_COLUMNS)
    .single();

  if (error) {
    if (error.code === '23505' || error.message.includes('patients_dni_key')) {
      throw new Error('Ya hay un paciente registrado con ese DNI. Búscalo en la lista o créale su cita desde «Nueva cita».');
    }
    if (error.code === '42501' || error.message.toLowerCase().includes('row-level security')) {
      throw new Error('No tienes permiso para registrar pacientes en esa sede.');
    }
    throw new Error(error.message);
  }

  return mapRow(data as PatientRow);
}
