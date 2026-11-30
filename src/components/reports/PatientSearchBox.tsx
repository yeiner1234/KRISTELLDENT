import { useId, useMemo, useState, type KeyboardEvent } from 'react';
import { Search, X } from 'lucide-react';
import type { Patient } from '../../types/Patient';
import { formatPatientName } from '../../utils/reports/agenda';
import { formatHistoryNumber, matchesPatientSearch } from '../../utils/reports/patientHistory';

// Cuántos resultados muestra la lista (se afina escribiendo).
const RESULTS_LIMIT = 8;

interface PatientSearchBoxProps {
  patients: Patient[];
  onSelect: (patientId: string) => void;
}

// Buscador de pacientes: al escribir, los que coinciden aparecen debajo; se
// elige con un clic o con las flechas y Enter. Escape cierra la lista.
function PatientSearchBox({ patients, onSelect }: PatientSearchBoxProps) {
  const inputId = useId();
  const listId = useId();
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const results = useMemo(() => {
    if (!query.trim()) return [];
    return patients
      .filter((patient) => matchesPatientSearch(patient, query))
      .sort((a, b) => formatPatientName(a.firstName, a.lastName).localeCompare(formatPatientName(b.firstName, b.lastName), 'es'));
  }, [patients, query]);
  const visible = results.slice(0, RESULTS_LIMIT);
  const showList = isOpen && query.trim().length > 0;

  const choose = (patient: Patient) => {
    onSelect(patient.id);
    setQuery('');
    setIsOpen(false);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex((index) => Math.min(index + 1, visible.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((index) => Math.max(index - 1, 0));
    } else if (event.key === 'Enter') {
      if (showList && visible[activeIndex]) {
        event.preventDefault();
        choose(visible[activeIndex]);
      }
    } else if (event.key === 'Escape') {
      setIsOpen(false);
    }
  };

  return (
    <div className="relative flex flex-col gap-1.5 text-left">
      <label htmlFor={inputId} className="text-sm font-medium text-adm-ink-700">
        Buscar paciente
      </label>
      <div className="relative">
        <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-adm-ink-300" />
        <input
          id={inputId}
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showList && visible[activeIndex] ? `${listId}-${activeIndex}` : undefined}
          autoComplete="off"
          placeholder="DNI, nombre o N.º de historia"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActiveIndex(0);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          // Deja terminar el clic en un resultado antes de cerrar.
          onBlur={() => setTimeout(() => setIsOpen(false), 120)}
          onKeyDown={handleKeyDown}
          className="h-[42px] min-h-11 w-full min-w-0 rounded-[10px] border border-adm-line-field bg-adm-surface-input pl-10 pr-10 text-base text-adm-ink-700 outline-none transition-colors focus:border-brand-600 focus:bg-white focus:ring-2 focus:ring-adm-accent-ring sm:min-h-0 sm:text-sm"
        />
        {query && (
          <button
            type="button"
            aria-label="Borrar búsqueda"
            onClick={() => {
              setQuery('');
              setIsOpen(false);
            }}
            className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-adm-ink-300 hover:text-adm-ink-700"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {showList && (
        <div className="absolute left-0 right-0 top-full z-20 mt-1.5 overflow-hidden rounded-[12px] border border-adm-line-card bg-white shadow-adm-modal">
          {visible.length === 0 ? (
            <p className="px-4 py-3 text-sm text-adm-ink-400">Ningún paciente coincide con «{query.trim()}».</p>
          ) : (
            <>
              <ul id={listId} role="listbox" aria-label="Resultados de la búsqueda" className="max-h-[320px] overflow-y-auto py-1">
                {visible.map((patient, index) => (
                  <li
                    key={patient.id}
                    id={`${listId}-${index}`}
                    role="option"
                    aria-selected={index === activeIndex}
                    // mousedown y no click: se elige antes de que el campo pierda el foco.
                    onMouseDown={(event) => {
                      event.preventDefault();
                      choose(patient);
                    }}
                    onMouseEnter={() => setActiveIndex(index)}
                    className={`flex cursor-pointer flex-col gap-0.5 px-4 py-2.5 ${index === activeIndex ? 'bg-adm-line-faint' : ''}`}
                  >
                    <span className="text-sm font-semibold text-adm-ink-700">
                      {formatPatientName(patient.firstName, patient.lastName)}
                    </span>
                    <span className="text-xs text-adm-ink-400 [font-variant-numeric:tabular-nums]">
                      DNI {patient.dni}
                      {patient.historyNumber ? ` · ${formatHistoryNumber(patient.historyNumber)}` : ''}
                    </span>
                  </li>
                ))}
              </ul>
              {results.length > visible.length && (
                <p className="border-t border-adm-line-faint px-4 py-2 text-xs text-adm-ink-300">
                  {results.length - visible.length} más: sigue escribiendo para acotar.
                </p>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default PatientSearchBox;
