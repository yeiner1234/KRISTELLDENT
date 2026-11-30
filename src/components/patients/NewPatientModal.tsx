import { useState, type FormEvent } from 'react';
import Modal from '../common/Modal';
import Button from '../common/Button';
import Input from '../common/Input';
import Select from '../common/Select';
import FormError from '../common/FormError';
import { createPatient, type NewPatientInput } from '../../services/patientService';
import { getTodayIsoDate } from '../../utils/date';
import type { Patient } from '../../types/Patient';

interface NewPatientModalProps {
  isOpen: boolean;
  // Sedes donde quien registra puede hacerlo (admin_sede: la suya).
  branches: { id: string; name: string }[];
  onClose: () => void;
  onCreated: (patient: Patient) => void;
}

const FORM_ID = 'nuevo-paciente-form';

const emptyValues = (branchId: string): NewPatientInput => ({
  dni: '',
  firstName: '',
  lastName: '',
  phone: '',
  email: '',
  birthDate: '',
  address: '',
  branchId,
});

// Registra un paciente sin cita. Con una sola sede no se pregunta: se muestra.
function NewPatientModal({ isOpen, branches, onClose, onCreated }: NewPatientModalProps) {
  const singleBranch = branches.length === 1 ? branches[0] : null;
  const [values, setValues] = useState<NewPatientInput>(() => emptyValues(singleBranch?.id ?? ''));
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const today = getTodayIsoDate();
  // La sede elegida, o la única que hay (las sedes pueden llegar después de abrir).
  const branchId = values.branchId || singleBranch?.id || '';

  const setField = (field: keyof NewPatientInput) => (event: { target: { value: string } }) =>
    setValues((current) => ({ ...current, [field]: event.target.value }));

  const handleClose = () => {
    setValues(emptyValues(singleBranch?.id ?? ''));
    setError(null);
    onClose();
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const patient = await createPatient({ ...values, branchId }, today);
      setValues(emptyValues(singleBranch?.id ?? ''));
      onCreated(patient);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo registrar al paciente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Nuevo paciente"
      maxWidth="max-w-[520px]"
      footer={
        <>
          <Button type="button" variant="admin-outline" onClick={handleClose}>
            Cancelar
          </Button>
          <Button type="submit" form={FORM_ID} variant="admin-solid" disabled={isSubmitting}>
            {isSubmitting ? 'Guardando…' : 'Registrar paciente'}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} noValidate onSubmit={handleSubmit} className="flex flex-col gap-4 py-2">
        <FormError message={error} />

        {singleBranch ? (
          <p className="text-sm text-adm-ink-400">
            Sede: <span className="font-semibold text-adm-ink-700">{singleBranch.name}</span>
          </p>
        ) : (
          <Select
            label="Sede donde se registra"
            value={values.branchId}
            onChange={setField('branchId')}
            options={[{ value: '', label: 'Elige una sede' }, ...branches.map((b) => ({ value: b.id, label: b.name }))]}
          />
        )}

        <Input
          label="DNI"
          variant="admin"
          inputMode="numeric"
          maxLength={8}
          autoComplete="off"
          value={values.dni}
          onChange={(event) => setValues((current) => ({ ...current, dni: event.target.value.replace(/\D/g, '') }))}
          required
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Nombres" variant="admin" value={values.firstName} onChange={setField('firstName')} required />
          <Input label="Apellidos" variant="admin" value={values.lastName} onChange={setField('lastName')} required />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Celular"
            variant="admin"
            type="tel"
            inputMode="numeric"
            maxLength={9}
            value={values.phone}
            onChange={(event) => setValues((current) => ({ ...current, phone: event.target.value.replace(/\D/g, '') }))}
            required
          />
          <Input label="Correo" variant="admin" type="email" value={values.email} onChange={setField('email')} required />
        </div>
        <Input
          label="Fecha de nacimiento (opcional)"
          variant="admin"
          type="date"
          max={today}
          value={values.birthDate}
          onChange={setField('birthDate')}
          className="w-full min-w-0"
        />
        <Input label="Dirección (opcional)" variant="admin" value={values.address} onChange={setField('address')} />
      </form>
    </Modal>
  );
}

export default NewPatientModal;
