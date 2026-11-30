import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { useAllPatients } from './usePatients';
import { getAllPatients } from '../services/patientService';

vi.mock('../services/patientService', () => ({
  getAllPatients: vi.fn(),
}));

const ana = { id: 'pt1', dni: '12345678', firstName: 'Ana', lastName: 'Ríos', phone: null, email: null };
const luis = { id: 'pt2', dni: '87654321', firstName: 'Luis', lastName: 'Paz', phone: null, email: null };

describe('useAllPatients', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('refetch vuelve a leer la lista (después de registrar un paciente)', async () => {
    vi.mocked(getAllPatients).mockResolvedValueOnce([ana]).mockResolvedValueOnce([ana, luis]);

    const { result } = renderHook(() => useAllPatients());
    await waitFor(() => expect(result.current.patients).toHaveLength(1));

    act(() => result.current.refetch());

    await waitFor(() => expect(result.current.patients).toHaveLength(2));
    expect(getAllPatients).toHaveBeenCalledTimes(2);
  });

  it('si falla la carga, muestra un mensaje y deja de cargar', async () => {
    vi.mocked(getAllPatients).mockRejectedValueOnce(new Error('boom'));

    const { result } = renderHook(() => useAllPatients());

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.error).toBe('No se pudieron cargar los pacientes.');
  });
});
