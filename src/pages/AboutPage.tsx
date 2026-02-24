/* Página sobre el proyecto. */

import { Link } from 'react-router-dom'

export default function AboutPage() {
  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-3xl font-bold text-white">Sobre deli.app</div>
          <div className="mt-2 text-base text-white/60">Una experiencia cuidada para restaurantes y clientes</div>
        </div>
        <Link to="/" className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-white/80 backdrop-blur-sm transition hover:border-white/20 hover:bg-white/10" aria-label="Volver al inicio">
          Volver
        </Link>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-white/10 bg-gradient-to-b from-white/5 to-transparent p-6 backdrop-blur-sm">
          <div className="text-base font-semibold text-white">Qué hacemos</div>
          <p className="mt-3 text-sm leading-relaxed text-white/60">
            Conectamos cocinas locales con clientes que buscan entregas confiables. Priorizamos claridad en el menú, disponibilidad en tiempo real y pagos simples.
          </p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-gradient-to-b from-white/5 to-transparent p-6 backdrop-blur-sm">
          <div className="text-base font-semibold text-white">Cómo lo hacemos</div>
          <p className="mt-3 text-sm leading-relaxed text-white/60">
            UX pensada para pantallas grandes, fichas limpias y flujo de compra directo. Operamos con soporte cercano para cada restaurante asociado.
          </p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-gradient-to-b from-white/5 to-transparent p-6 backdrop-blur-sm">
          <div className="text-base font-semibold text-white">Por qué importa</div>
          <p className="mt-3 text-sm leading-relaxed text-white/60">
            Menos fricción para pedir y entregar: más ventas para los locales, mejores tiempos para los clientes.
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-gradient-to-b from-white/5 to-transparent p-6 lg:p-8 backdrop-blur-sm">
        <div className="text-lg font-semibold text-white">Principios de diseño</div>
        <div className="mt-4 grid gap-3 text-sm text-white/60 md:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3">Claridad primero: texto legible y acciones directas.</div>
          <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3">Performance: listados rápidos, imágenes optimizadas.</div>
          <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3">Consistencia: componentes reutilizables y estados claros.</div>
          <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3">Accesibilidad base: contraste y toques grandes.</div>
          <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3">Soporte humano: acompañamiento cercano a los locales.</div>
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-emerald-500/10 to-teal-500/5 p-6 lg:p-8 backdrop-blur-sm">
        <div className="text-lg font-semibold text-white">Hablemos</div>
        <p className="mt-2 text-sm text-white/60">¿Tenés un local y querés sumarte? ¿Sugerencias para la app? Escribinos.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <a className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 px-6 py-3 text-sm font-semibold text-white shadow-[0_10px_40px_rgba(16,185,129,0.3)] transition hover:shadow-[0_14px_50px_rgba(16,185,129,0.4)]" href="mailto:hola@deli.app">Contactar</a>
          <Link className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-6 py-3 text-sm font-medium text-white/80 backdrop-blur-sm transition hover:border-white/40 hover:bg-white/10" to="/instrucciones">Ver instrucciones</Link>
        </div>
      </div>
    </div>
  )
}
