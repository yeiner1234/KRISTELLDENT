import { useCallback, useEffect, useState } from 'react';
import type { Patient } from '../types/Patient';
import { getAllPatients } from '../services/patientService';

interface UseAllPatientsResult {
  patients: Patient[];
  isLoading: boolean;
  error: string | null;
  // Vuelve a leer la lista, por ejemplo después de registrar un paciente.
  refetch: () => void;
}

export function useAllPatients(): UseAllPatientsResult {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let isMounted = true;

    getAllPatients()
      .then((data) => {
        if (isMounted) {
          setPatients(data);
          setError(null);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (isMounted) {
          setError('No se pudieron cargar los pacientes.');
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [reloadKey]);

  const refetch = useCallback(() => setReloadKey((key) => key + 1), []);

  return { patients, isLoading, error, refetch };
}
