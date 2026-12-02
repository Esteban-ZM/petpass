export default function OfflinePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-6 text-center bg-teal-50 text-teal-950">
      <div className="max-w-sm rounded-2xl bg-white p-8 shadow-md">
        <h1 className="text-2xl font-bold mb-2">Sin conexión a internet</h1>
        <p className="text-sm text-gray-600 mb-6">
          Revisa tus datos móviles o Wi-Fi para seguir viendo las rutas, veterinarias y datos de tu mascota.
        </p>
        <a
          href="/"
          className="inline-block rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-800"
        >
          Reintentar
        </a>
      </div>
    </main>
  )
}