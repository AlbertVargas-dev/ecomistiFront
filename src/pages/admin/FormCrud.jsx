/**
 * Formulario genérico de alta/edición para recursos admin
 * (vehículos, cooperativas, factores).
 */
import { useState } from 'react'
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  INPUT_CLASS,
  SELECT_CLASS,
} from '../../components/ui.jsx'

export default function FormCrud({
  titulo,
  campos,
  inicial,
  onGuardar,
  onCancelar,
  enModal = false,
}) {
  const [form, setForm] = useState(inicial)

  async function submit(e) {
    e.preventDefault()
    const ok = await onGuardar(form)
    if (ok !== false && !onCancelar) setForm(inicial)
  }

  return (
    <form
      onSubmit={submit}
      className={
        enModal
          ? 'grid gap-4 md:grid-cols-2'
          : `${CARD_CLASS} mb-6 grid gap-4 p-6 md:grid-cols-2`
      }
    >
      {!enModal && titulo && (
        <h2 className="text-[15px] font-medium text-ink md:col-span-2">{titulo}</h2>
      )}
      {campos.map((c) => (
        <label key={c.clave} className="block text-[13px] font-medium text-ink-secondary">
          {c.label}
          {c.opciones ? (
            <select
              value={form[c.clave] ?? ''}
              onChange={(e) => setForm({ ...form, [c.clave]: e.target.value })}
              className={`${SELECT_CLASS} mt-1.5 w-full`}
            >
              {c.opciones.map((o) => (
                <option key={String(o.value)} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          ) : (
            <input
              type={c.tipo || 'text'}
              value={form[c.clave] ?? ''}
              onChange={(e) =>
                setForm({
                  ...form,
                  [c.clave]:
                    c.tipo === 'number' ? Number(e.target.value) : e.target.value,
                })
              }
              placeholder={c.placeholder}
              required={c.required}
              className={`${INPUT_CLASS} mt-1.5`}
            />
          )}
        </label>
      ))}
      <div className="flex items-center gap-2 pt-1 md:col-span-2">
        <button type="submit" className={BTN_PRIMARY}>
          Guardar
        </button>
        {onCancelar && (
          <button type="button" onClick={onCancelar} className={BTN_SECONDARY}>
            Cancelar
          </button>
        )}
      </div>
    </form>
  )
}
