export const metadata = {
  title: "Política de Privacidad | PetPass",
  description: "Política de privacidad y tratamiento de datos de la aplicación PetPass.",
};

export default function PoliticaPrivacidad() {
  return (
    <main className="max-w-3xl mx-auto px-6 py-12 text-slate-800 space-y-6">
      <header className="border-b border-slate-200 pb-6">
        <h1 className="text-3xl font-bold text-slate-900">Política de Privacidad de PetPass</h1>
        <p className="text-sm text-slate-500 mt-2">Última actualización: Diciembre de 2026</p>
      </header>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold text-slate-900">1. Información que recopilamos</h2>
        <p className="text-sm leading-relaxed text-slate-700">
          Para el funcionamiento de <strong>PetPass</strong>, recopilamos únicamente los datos necesarios para brindar nuestros servicios de gestión y bienestar de mascotas:
        </p>
        <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1">
          <li><strong>Datos de cuenta:</strong> Correo electrónico utilizado para el registro e inicio de sesión seguro mediante Supabase.</li>
          <li><strong>Información de mascotas y salud:</strong> Nombres, características, registros médicos y archivos (imágenes o PDFs de carnets de vacunación) subidos voluntariamente por el usuario.</li>
          <li><strong>Ubicación aproximada y precisa (GPS):</strong> Se utiliza en tiempo real únicamente mientras la aplicación está en uso para mostrar veterinarias, parques y tiendas de mascotas cercanas en el mapa.</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold text-slate-900">2. Uso y almacenamiento de la información</h2>
        <p className="text-sm leading-relaxed text-slate-700">
          Los datos de cuenta y los documentos de vacunación se almacenan de forma cifrada en nuestra infraestructura en la nube (Supabase). La ubicación GPS no se guarda en servidores ni se rastrea en segundo plano; se emplea exclusivamente para consultar lugares cercanos a través de Google Maps Platform. No vendemos ni compartimos información personal con terceros con fines publicitarios.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold text-slate-900">3. Derechos del usuario y eliminación de datos</h2>
        <p className="text-sm leading-relaxed text-slate-700">
          Puedes editar o eliminar los perfiles y documentos de tus mascotas directamente desde la aplicación en cualquier momento. Si deseas solicitar la eliminación completa de tu cuenta y todos los registros asociados, escribe a{" "}
          <a href="mailto:tu-correo@ejemplo.com" className="text-emerald-600 font-medium underline">
            estebanzuluaga9808@gmail.com
          </a>{" "}
          y procesaremos tu solicitud en un plazo máximo de 5 días hábiles.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold text-slate-900">4. Privacidad de menores</h2>
        <p className="text-sm leading-relaxed text-slate-700">
          PetPass está dirigida a propietarios responsables de mascotas mayores de 13 años y no recopila intencionalmente información de menores de edad.
        </p>
      </section>
    </main>
  );
}