import React, { useState } from 'react';
import { FilePlus2, Plus, Trash2 } from 'lucide-react';
import { Client, ProfileType } from '../types/domain';

interface ClientsViewProps {
  clients: Client[];
  onSaveClient: (client: Client) => Promise<void>;
  onDeleteClient: (id: string) => Promise<void>;
  onStartQuoteForClient: (client: Client) => void;
}

export const ClientsView: React.FC<ClientsViewProps> = ({
  clients,
  onSaveClient,
  onDeleteClient,
  onStartQuoteForClient,
}) => {
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [cuit, setCuit] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [defaultProfile, setDefaultProfile] = useState<ProfileType>('consumidor_final');
  const [formError, setFormError] = useState<string | null>(null);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Ingresá el nombre del cliente.');
      return;
    }
    setFormError(null);
    await onSaveClient({
      id: `cli-${Date.now()}`,
      name: name.trim(),
      company: company.trim() || undefined,
      cuit: cuit.trim() || undefined,
      phone: phone.trim() || undefined,
      email: email.trim() || undefined,
      defaultProfile,
      createdAt: new Date().toISOString(),
    });
    setName('');
    setCompany('');
    setCuit('');
    setPhone('');
    setEmail('');
  };

  return (
    <div className="space-y-4">
      <form onSubmit={handleAdd} className="fluent-card p-4">
        <h2 className="text-sm font-semibold text-[#1A1A1A] dark:text-[#F3F3F3]">
          Nuevo Cliente / Cuenta Gremio
        </h2>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
              Nombre / Contacto *
            </label>
            <input
              type="text"
              aria-label="Nombre del cliente"
              placeholder="Ej: Martín Gómez"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="fluent-input w-full px-2.5 py-1.5 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
              Empresa / Imprenta
            </label>
            <input
              type="text"
              aria-label="Empresa o imprenta"
              placeholder="Opcional"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              className="fluent-input w-full px-2.5 py-1.5 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
              CUIT
            </label>
            <input
              type="text"
              aria-label="CUIT del cliente"
              placeholder="20-00000000-0"
              value={cuit}
              onChange={(e) => setCuit(e.target.value)}
              className="fluent-input w-full px-2.5 py-1.5 font-mono text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
              WhatsApp / Teléfono
            </label>
            <input
              type="text"
              aria-label="Teléfono del cliente"
              placeholder="+54 9 11..."
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="fluent-input w-full px-2.5 py-1.5 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#5C5C5C] dark:text-[#B0B0B0]">
              Perfil habitual
            </label>
            <select
              aria-label="Perfil habitual del cliente"
              value={defaultProfile}
              onChange={(e) => setDefaultProfile(e.target.value as ProfileType)}
              className="fluent-input w-full px-2.5 py-1.5 text-xs"
            >
              <option value="consumidor_final">Consumidor Final</option>
              <option value="gremio">Gremio</option>
            </select>
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-[4px] bg-[#0067C0] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#005A9E] dark:bg-[#0078D4] dark:hover:bg-[#106EBE] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Guardar Cliente
            </button>
          </div>
        </div>
        {formError && <p className="mt-2 text-xs text-red-600 dark:text-red-400">{formError}</p>}
      </form>

      <div className="fluent-card overflow-x-auto">
        {clients.length === 0 ? (
          <div className="py-10 text-center text-xs text-[#5C5C5C] dark:text-[#B0B0B0]">
            Aún no hay clientes registrados.
          </div>
        ) : (
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E2E2] bg-[#F9F9F9] text-[11px] font-semibold text-[#5C5C5C] dark:border-[#3B3B3B] dark:bg-[#252525] dark:text-[#B0B0B0]">
                <th className="px-4 py-2.5">Cliente</th>
                <th className="px-4 py-2.5">CUIT</th>
                <th className="px-4 py-2.5">Contacto</th>
                <th className="px-4 py-2.5">Tarifa por Defecto</th>
                <th className="px-4 py-2.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {clients.map((c) => (
                <tr
                  key={c.id}
                  className="border-b border-[#E2E2E2] last:border-b-0 dark:border-[#3B3B3B]"
                >
                  <td className="px-4 py-2.5">
                    <div className="font-medium text-[#1A1A1A] dark:text-[#F3F3F3]">{c.name}</div>
                    {c.company && (
                      <div className="text-[11px] text-[#5C5C5C] dark:text-[#B0B0B0]">
                        {c.company}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-[#5C5C5C] dark:text-[#B0B0B0]">
                    {c.cuit || '-'}
                  </td>
                  <td className="px-4 py-2.5 text-[#5C5C5C] dark:text-[#B0B0B0]">
                    <div>{c.phone || '-'}</div>
                    {c.email && <div className="text-[11px]">{c.email}</div>}
                  </td>
                  <td className="px-4 py-2.5">
                    <select
                      aria-label={`Cambiar perfil habitual de ${c.name}`}
                      value={c.defaultProfile}
                      onChange={(e) =>
                        onSaveClient({ ...c, defaultProfile: e.target.value as ProfileType })
                      }
                      className="fluent-input px-2 py-1 text-xs"
                    >
                      <option value="consumidor_final">Consumidor Final</option>
                      <option value="gremio">Gremio</option>
                    </select>
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onStartQuoteForClient(c)}
                        className="inline-flex items-center gap-1 rounded-[4px] border border-[#CCCCCC] px-2.5 py-1 text-xs font-medium hover:bg-[#F3F3F3] dark:border-[#505050] dark:hover:bg-[#353535] cursor-pointer"
                      >
                        <FilePlus2 className="h-3.5 w-3.5 text-[#0067C0] dark:text-[#4CC2FF]" />
                        Presupuestar
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteClient(c.id)}
                        aria-label={`Eliminar cliente ${c.name}`}
                        className="rounded-[4px] p-1.5 text-[#5C5C5C] hover:bg-red-50 hover:text-red-600 dark:text-[#B0B0B0] dark:hover:bg-red-950/40 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
