"use client";
import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { supabase } from "../lib/supabase";
import CarnetUploader from "../components/CarnetUploader";
const MapaLugares = dynamic(() => import("../components/MapaLugares"), {
  ssr: false,
  
  loading: () => (
    <div className="w-full h-60 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center text-xs text-slate-500">
      Cargando mapa interactivo... 🗺️
    </div>
  ),
});

function calcularDistanciaKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function formatearDistancia(km) {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1)} km`;
}

export default function AppMascotas() {
  // Estados de Autenticación
  const [sesion, setSesion] = useState(null);
  const [verificandoSesion, setVerificandoSesion] = useState(true);
  const [modoRegistro, setModoRegistro] = useState(false);
  const [nombreAuth, setNombreAuth] = useState("");
  const [emailAuth, setEmailAuth] = useState("");
  const [passwordAuth, setPasswordAuth] = useState("");
  const [errorAuth, setErrorAuth] = useState("");
  const [cargandoAuth, setCargandoAuth] = useState(false);

  // Estados de la App
  const [mascotas, setMascotas] = useState([]);
  const [lugares, setLugares] = useState([]);
  const [catalogo, setCatalogo] = useState([]);
  const [mascotaActivaId, setMascotaActivaId] = useState(null);
  const [tabActiva, setTabActiva] = useState("pasaporte");
  const [filtroMapa, setFiltroMapa] = useState("todos");
  const [lugarSeleccionado, setLugarSeleccionado] = useState(null);
  const [ubicacionUsuario, setUbicacionUsuario] = useState(null);
  const [buscandoGPS, setBuscandoGPS] = useState(false);
  const [errorGPS, setErrorGPS] = useState("");
  const [modalSOS, setModalSOS] = useState(false);
  const [modalCarnet, setModalCarnet] = useState(false);
  const [catalogoSeleccionadoId, setCatalogoSeleccionadoId] = useState("");
  const [cargandoDatos, setCargandoDatos] = useState(false);
  const [guardando, setGuardando] = useState(false);

  // Estados para crear/editar mascotas
  const [modalNuevaMascota, setModalNuevaMascota] = useState(false);
  const [nombreNuevaMascota, setNombreNuevaMascota] = useState("");
  const [especieNuevaMascota, setEspecieNuevaMascota] = useState("perro");
  const [fechaNacNuevaMascota, setFechaNacNuevaMascota] = useState("");
  const [tamanoNuevaMascota, setTamanoNuevaMascota] = useState("mediano");
  const [indoorNuevaMascota, setIndoorNuevaMascota] = useState(true);
  const [pesoNuevaMascota, setPesoNuevaMascota] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSesion(session);
      setVerificandoSesion(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSesion(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  const cargarDatos = async (userId) => {
    if (!userId) return;
    setCargandoDatos(true);
    const [resMascotas, resLugares, resCatalogo] = await Promise.all([
      supabase
        .from("mascotas")
        .select("*, registros_medicos(*, catalogo_salud(nombre, dias_refuerzo)), historial_peso(peso_kg, fecha_registro)")
        .eq("usuario_id", userId)
        .order("fecha_creacion", { ascending: true }),
      supabase.from("lugares").select("*"),
      supabase.from("catalogo_salud").select("*").order("id", { ascending: true }),
    ]);

    if (resMascotas.data) {
      setMascotas(resMascotas.data);
      if (resMascotas.data.length > 0) {
        setMascotaActivaId((prev) =>
          resMascotas.data.some((m) => m.id === prev) ? prev : resMascotas.data[0].id
        );
      } else {
        setMascotaActivaId(null);
      }
    }
    if (resLugares.data) setLugares(resLugares.data);
    if (resCatalogo.data) setCatalogo(resCatalogo.data);
    setCargandoDatos(false);
  };

  useEffect(() => {
    if (sesion?.user?.id) {
      cargarDatos(sesion.user.id);
    }
  }, [sesion]);

  const manejarAuth = async (e) => {
    e.preventDefault();
    setErrorAuth("");
    setCargandoAuth(true);

    if (modoRegistro) {
      const { error } = await supabase.auth.signUp({
        email: emailAuth,
        password: passwordAuth,
        options: {
          data: { nombre: nombreAuth || "Usuario PetPass" },
        },
      });
      if (error) setErrorAuth(error.message);
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email: emailAuth,
        password: passwordAuth,
      });
      if (error) setErrorAuth("Correo o contraseña incorrectos.");
    }

    setCargandoAuth(false);
  };

  const cerrarSesion = async () => {
    await supabase.auth.signOut();
    setMascotas([]);
    setMascotaActivaId(null);
    setTabActiva("pasaporte");
  };

  const guardarNuevaMascota = async (e) => {
    e.preventDefault();
    if (!sesion?.user?.id || !nombreNuevaMascota.trim() || guardando) return;
    setGuardando(true);

    const { data: mascotaCreada, error } = await supabase
      .from("mascotas")
      .insert([
        {
          usuario_id: sesion.user.id,
          nombre: nombreNuevaMascota.trim(),
          especie: especieNuevaMascota,
          fecha_nacimiento: fechaNacNuevaMascota || null,
          tamano: especieNuevaMascota === "perro" ? tamanoNuevaMascota : null,
          es_indoor: especieNuevaMascota === "gato" ? indoorNuevaMascota : null,
        },
      ])
      .select()
      .single();

    if (!error && mascotaCreada) {
      if (pesoNuevaMascota && Number(pesoNuevaMascota) > 0) {
        await supabase.from("historial_peso").insert([
          {
            mascota_id: mascotaCreada.id,
            peso_kg: Number(pesoNuevaMascota),
            fecha_registro: new Date().toISOString().split("T")[0],
          },
        ]);
      }

      setNombreNuevaMascota("");
      setFechaNacNuevaMascota("");
      setPesoNuevaMascota("");
      setModalNuevaMascota(false);
      await cargarDatos(sesion.user.id);
      setMascotaActivaId(mascotaCreada.id);
    }

    setGuardando(false);
  };

  const eliminarMascotaActual = async (idMascota) => {
    if (!sesion?.user?.id || guardando) return;
    setGuardando(true);
    await supabase.from("mascotas").delete().eq("id", idMascota);
    setMascotaActivaId(null);
    await cargarDatos(sesion.user.id);
    setGuardando(false);
  };

  const detectarUbicacionGPS = () => {
    if (!navigator.geolocation) {
      setErrorGPS("Tu navegador no soporta geolocalización.");
      return;
    }

    setBuscandoGPS(true);
    setErrorGPS("");
    setLugarSeleccionado(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUbicacionUsuario({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setBuscandoGPS(false);
      },
      (err) => {
        setBuscandoGPS(false);
        if (err.code === 1) {
          setErrorGPS("Permiso de ubicación denegado. Actívalo en el candado de la barra de direcciones.");
        } else {
          setErrorGPS("No se pudo obtener tu ubicación exacta. Intenta de nuevo.");
        }
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  if (verificandoSesion) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        <p className="text-emerald-700 font-bold animate-pulse">Iniciando PetPass... 🐾</p>
      </div>
    );
  }

  if (!sesion) {
    return (
      <div className="min-h-screen bg-slate-100 flex justify-center items-center p-4">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-xl overflow-hidden">
          <div className="bg-emerald-600 text-white p-6 text-center">
            <div className="text-4xl mb-2">🐾</div>
            <h1 className="text-2xl font-bold tracking-tight">PetPass</h1>
            <p className="text-emerald-100 text-xs mt-1">
              El pasaporte digital, vacunas y mapa pet-friendly de tus mascotas
            </p>
          </div>

          <div className="p-6">
            <div className="flex bg-slate-100 p-1 rounded-xl mb-5">
              <button
                type="button"
                onClick={() => {
                  setModoRegistro(false);
                  setErrorAuth("");
                }}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition cursor-pointer ${
                  !modoRegistro ? "bg-white text-emerald-700 shadow-sm" : "text-slate-500"
                }`}
              >
                Iniciar Sesión
              </button>
              <button
                type="button"
                onClick={() => {
                  setModoRegistro(true);
                  setErrorAuth("");
                }}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition cursor-pointer ${
                  modoRegistro ? "bg-white text-emerald-700 shadow-sm" : "text-slate-500"
                }`}
              >
                Crear Cuenta
              </button>
            </div>

            <form onSubmit={manejarAuth} className="space-y-3.5">
              {modoRegistro && (
                <div>
                  <label className="text-xs font-bold text-slate-600 block mb-1">Tu nombre</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. Luis Esteban"
                    value={nombreAuth}
                    onChange={(e) => setNombreAuth(e.target.value)}
                    className="w-full text-sm border border-slate-300 rounded-xl px-3.5 py-2.5 text-slate-800 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              )}

              <div>
                <label className="text-xs font-bold text-slate-600 block mb-1">Correo electrónico</label>
                <input
                  type="email"
                  required
                  placeholder="tu@correo.com"
                  value={emailAuth}
                  onChange={(e) => setEmailAuth(e.target.value)}
                  className="w-full text-sm border border-slate-300 rounded-xl px-3.5 py-2.5 text-slate-800 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 block mb-1">Contraseña</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="Mínimo 6 caracteres"
                  value={passwordAuth}
                  onChange={(e) => setPasswordAuth(e.target.value)}
                  className="w-full text-sm border border-slate-300 rounded-xl px-3.5 py-2.5 text-slate-800 focus:outline-none focus:border-emerald-500"
                />
              </div>

              {errorAuth && (
                <p className="text-xs text-red-600 bg-red-50 border border-red-200 p-2.5 rounded-xl">
                  {errorAuth}
                </p>
              )}

              <button
                type="submit"
                disabled={cargandoAuth}
                className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-sm py-3 rounded-xl shadow transition cursor-pointer mt-2"
              >
                {cargandoAuth
                  ? "Procesando..."
                  : modoRegistro
                  ? "Registrarme y entrar 🐶"
                  : "Entrar a mi Pasaporte 🐾"}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  if (cargandoDatos) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        <p className="text-emerald-700 font-bold animate-pulse">Cargando tus mascotas... 🐾</p>
      </div>
    );
  }

  const mascota = mascotas.find((m) => m.id === mascotaActivaId) || mascotas[0];

  if (!mascota) {
    return (
      <div className="min-h-screen bg-slate-100 flex justify-center items-center p-4">
        <div className="w-full max-w-md bg-white rounded-3xl p-6 text-center shadow-xl space-y-4">
          <div className="text-4xl">🐶🐱</div>
          <h2 className="text-lg font-bold text-slate-800">¡Bienvenido a PetPass!</h2>
          <p className="text-xs text-slate-500">
            Aún no tienes mascotas en tu cuenta. Registra a tu compañero con su nombre y datos:
          </p>
          <button
            onClick={() => setModalNuevaMascota(true)}
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold py-3 rounded-xl shadow cursor-pointer"
          >
            + Registrar mi primera mascota 🐾
          </button>
          <button onClick={cerrarSesion} className="text-xs text-slate-400 underline cursor-pointer">
            Cerrar sesión
          </button>
        </div>

        {modalNuevaMascota && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-3xl max-w-sm w-full p-5 space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-bold text-slate-800">Nueva Mascota 🐾</h3>
                <button
                  onClick={() => setModalNuevaMascota(false)}
                  className="text-slate-400 font-bold text-lg cursor-pointer"
                >
                  ✕
                </button>
              </div>
              <form onSubmit={guardarNuevaMascota} className="space-y-3">
                <div>
                  <label className="text-xs font-bold text-slate-600 block mb-1">Nombre</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. Canela, Max, Luna..."
                    value={nombreNuevaMascota}
                    onChange={(e) => setNombreNuevaMascota(e.target.value)}
                    className="w-full text-sm border border-slate-300 rounded-xl px-3 py-2 text-slate-800"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEspecieNuevaMascota("perro")}
                    className={`flex-1 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                      especieNuevaMascota === "perro"
                        ? "bg-emerald-600 text-white border-emerald-600"
                        : "bg-slate-50 text-slate-700 border-slate-200"
                    }`}
                  >
                    🐶 Perro
                  </button>
                  <button
                    type="button"
                    onClick={() => setEspecieNuevaMascota("gato")}
                    className={`flex-1 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                      especieNuevaMascota === "gato"
                        ? "bg-purple-600 text-white border-purple-600"
                        : "bg-slate-50 text-slate-700 border-slate-200"
                    }`}
                  >
                    🐱 Gato
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs font-bold text-slate-600 block mb-1">Nacimiento</label>
                    <input
                      type="date"
                      value={fechaNacNuevaMascota}
                      onChange={(e) => setFechaNacNuevaMascota(e.target.value)}
                      className="w-full text-xs border border-slate-300 rounded-xl px-2.5 py-2 text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-600 block mb-1">Peso (kg)</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0.1"
                      placeholder="Ej. 12.5"
                      value={pesoNuevaMascota}
                      onChange={(e) => setPesoNuevaMascota(e.target.value)}
                      className="w-full text-xs border border-slate-300 rounded-xl px-2.5 py-2 text-slate-800"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={guardando}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm py-2.5 rounded-xl cursor-pointer"
                >
                  {guardando ? "Guardando..." : "Guardar Mascota"}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  const esGato = mascota.especie === "gato";
  const vacunas = mascota.registros_medicos || [];
  const proximaVacuna = vacunas.find((v) => v.estado === "pendiente");
  const ultimoPeso = mascota.historial_peso?.[0]?.peso_kg;

  const calcularEdad = (fechaNac) => {
    if (!fechaNac) return "Edad no registrada";
    const diff = Date.now() - new Date(fechaNac).getTime();
    const anos = Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25));
    return anos >= 1 ? `${anos} ${anos === 1 ? "año" : "años"}` : "Menos de 1 año";
  };

  const obtenerNombreRegistro = (reg) =>
    reg.titulo_personalizado || reg.catalogo_salud?.nombre || "Registro médico";

  const agregarVacuna = async (e) => {
    e.preventDefault();
    if (!catalogoSeleccionadoId || guardando) return;
    const itemCatalogo = catalogo.find((c) => c.id === Number(catalogoSeleccionadoId));
    if (!itemCatalogo) return;

    setGuardando(true);
    const hoy = new Date();
    const fechaRefuerzo = new Date();
    fechaRefuerzo.setDate(hoy.getDate() + itemCatalogo.dias_refuerzo);
    const fmt = (d) => d.toISOString().split("T")[0];

    await supabase.from("registros_medicos").insert([
      {
        mascota_id: mascota.id,
        catalogo_id: itemCatalogo.id,
        estado: "aplicada",
        fecha_aplicacion: fmt(hoy),
        fecha_proxima: fmt(fechaRefuerzo),
      },
      {
        mascota_id: mascota.id,
        catalogo_id: itemCatalogo.id,
        titulo_personalizado: `${itemCatalogo.nombre} (Refuerzo)`,
        estado: "pendiente",
        fecha_aplicacion: null,
        fecha_proxima: fmt(fechaRefuerzo),
      },
    ]);

    setCatalogoSeleccionadoId("");
    await cargarDatos(sesion.user.id);
    setGuardando(false);
  };

  const catalogoFiltrado = catalogo.filter(
    (c) => c.especie_aplica === "ambos" || c.especie_aplica === mascota.especie
  );

  const lugaresFiltrados = lugares
    .filter((lugar) => {
      if (esGato && lugar.categoria === "parque_ruta") return false;
      if (filtroMapa === "todos") return true;
      if (filtroMapa === "24h") return lugar.es_24_horas;
      if (filtroMapa === "cat") return lugar.es_cat_friendly;
      return lugar.categoria === filtroMapa;
    })
    .map((lugar) => {
      if (!ubicacionUsuario) return lugar;
      const distKm = calcularDistanciaKm(
        ubicacionUsuario.lat,
        ubicacionUsuario.lng,
        Number(lugar.latitud),
        Number(lugar.longitud)
      );
      return {
        ...lugar,
        distanciaKm: distKm,
        distanciaTexto: formatearDistancia(distKm),
      };
    })
    .sort((a, b) => {
      if (a.distanciaKm !== undefined && b.distanciaKm !== undefined) {
        return a.distanciaKm - b.distanciaKm;
      }
      return 0;
    });

  const clinicasSOS = lugares.filter((l) => l.categoria === "veterinaria" && l.es_24_horas);

  return (
    <div className="min-h-screen bg-slate-100 flex justify-center">
      <div className="w-full max-w-md bg-white min-h-screen shadow-xl flex flex-col justify-between relative">
        <div>
          <header className="bg-emerald-600 text-white p-4 rounded-b-3xl shadow-md">
            <div className="flex justify-between items-center mb-3">
              <div>
                <h1 className="text-xl font-bold tracking-tight">PetPass 🐾</h1>
                <p className="text-[11px] text-emerald-100">
                  Hola, {sesion.user.user_metadata?.nombre || sesion.user.email}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setModalSOS(true)}
                  className="bg-red-600 hover:bg-red-700 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow animate-pulse cursor-pointer"
                >
                  🚨 SOS
                </button>
                <button
                  onClick={cerrarSesion}
                  title="Cerrar sesión"
                  className="bg-emerald-800/70 hover:bg-emerald-800 text-emerald-100 text-xs font-semibold px-2.5 py-1.5 rounded-full cursor-pointer"
                >
                  Salir
                </button>
              </div>
            </div>

            <div className="flex gap-2 overflow-x-auto pb-1">
              {mascotas.map((m) => (
                <button
                  key={m.id}
                  onClick={() => {
                    setMascotaActivaId(m.id);
                    setFiltroMapa("todos");
                    setLugarSeleccionado(null);
                  }}
                  className={`flex-1 py-2 px-3 rounded-xl text-sm font-semibold whitespace-nowrap transition cursor-pointer ${
                    m.id === mascota.id
                      ? "bg-white text-emerald-700 shadow"
                      : "bg-emerald-700/60 text-emerald-100 hover:bg-emerald-700"
                  }`}
                >
                  {m.especie === "perro" ? "🐶" : "🐱"} {m.nombre}
                </button>
              ))}
              <button
                onClick={() => setModalNuevaMascota(true)}
                title="Agregar otra mascota"
                className="py-2 px-3 rounded-xl text-sm font-bold bg-emerald-800/60 hover:bg-emerald-800 text-white transition cursor-pointer"
              >
                +
              </button>
            </div>
          </header>

          <main className="p-4 pb-24">
            {tabActiva === "pasaporte" && (
             <div className="space-y-4">
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 shadow-sm">
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 rounded-2xl bg-emerald-100 flex items-center justify-center text-3xl">
                        {esGato ? "🐱" : "🐶"}
                      </div>
                      <div>
                        <span className="text-xs uppercase font-bold tracking-wider text-emerald-600">
                          Pasaporte Digital
                        </span>
                        <h2 className="text-2xl font-bold text-slate-800">{mascota.nombre}</h2>
                        <p className="text-sm text-slate-500">
                          {calcularEdad(mascota.fecha_nacimiento)}
                          {ultimoPeso ? ` • ${ultimoPeso} kg` : ""} •{" "}
                          {esGato
                            ? mascota.es_indoor
                              ? "Indoor (Casa)"
                              : "Exterior"
                            : `Tamaño ${mascota.tamano || "Estándar"}`}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => eliminarMascotaActual(mascota.id)}
                      title="Eliminar esta mascota"
                      className="text-xs text-slate-400 hover:text-red-500 p-1 cursor-pointer"
                    >
                      🗑️
                    </button>
                  </div>

                  <button
                    onClick={() => setModalCarnet(true)}
                    className="mt-4 w-full bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium py-2.5 rounded-xl transition cursor-pointer"
                  >
                    🪪 Compartir Carnet de Vacunas
                  </button>
                  
                  

                <CarnetUploader
                  pet={mascotas.find((m) => m.id === mascotaActivaId) || mascotas[0]}
                  userId={sesion?.user?.id}
                  onUploaded={(path, type) => {
                    const idActual = mascotaActivaId || mascotas[0]?.id;
                    setMascotas((prev) =>
                      prev.map((m) =>
                        m.id === idActual
                          ? { ...m, carnet_url: path, carnet_tipo: type }
                          : m
                      )
                    );
                  }}
                />
                  </div>

                

                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
                  <p className="text-xs font-bold text-amber-700 uppercase">Próximo Recordatorio</p>
                  {proximaVacuna ? (
                    <div className="mt-1 flex justify-between items-center">
                      <div>
                        <p className="font-bold text-slate-800">{obtenerNombreRegistro(proximaVacuna)}</p>
                        <p className="text-xs text-slate-600">Programada: {proximaVacuna.fecha_proxima}</p>
                      </div>
                      <button
                        onClick={() => setTabActiva("salud")}
                        className="text-xs bg-amber-600 text-white px-3 py-1.5 rounded-lg font-semibold cursor-pointer"
                      >
                        Gestionar
                      </button>
                    </div>
                  ) : (
                    <p className="text-sm text-slate-600 mt-1">¡Todo al día! No hay vacunas pendientes.</p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => {
                      setTabActiva("mapa");
                      setFiltroMapa("veterinaria");
                    }}
                    className="p-3 bg-blue-50 border border-blue-100 rounded-2xl text-left hover:bg-blue-100 transition cursor-pointer"
                  >
                    <span className="text-xl">🏥</span>
                    <p className="font-bold text-slate-800 text-sm mt-1">
                      {esGato ? "Vets Cat-Friendly" : "Veterinarias"}
                    </p>
                    <p className="text-xs text-slate-500">Clínicas cercanas</p>
                  </button>
                  {!esGato ? (
                    <button
                      onClick={() => {
                        setTabActiva("mapa");
                        setFiltroMapa("parque_ruta");
                      }}
                      className="p-3 bg-emerald-50 border border-emerald-100 rounded-2xl text-left hover:bg-emerald-100 transition cursor-pointer"
                    >
                      <span className="text-xl">🦮</span>
                      <p className="font-bold text-slate-800 text-sm mt-1">Rutas de Paseo</p>
                      <p className="text-xs text-slate-500">Parques y senderos</p>
                    </button>
                  ) : (
                    <button
                      onClick={() => setTabActiva("salud")}
                      className="p-3 bg-purple-50 border border-purple-100 rounded-2xl text-left hover:bg-purple-100 transition cursor-pointer"
                    >
                      <span className="text-xl">⚖️</span>
                      <p className="font-bold text-slate-800 text-sm mt-1">Control Felino</p>
                      <p className="text-xs text-slate-500">Vacunas y desparasitación</p>
                    </button>
                  )}
                </div>
              </div>
            )}

            {tabActiva === "salud" && (
              <div className="space-y-4">
                <h2 className="text-lg font-bold text-slate-800">Salud y Vacunas de {mascota.nombre}</h2>
                <form onSubmit={agregarVacuna} className="bg-slate-50 p-3 rounded-2xl border border-slate-200 space-y-2">
                  <label className="text-xs font-bold text-slate-600 block">
                    Registrar aplicación hoy (calcula refuerzo automático):
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2 w-full">
                <select
                  value={catalogoSeleccionadoId}
                  onChange={(e) => setCatalogoSeleccionadoId(e.target.value)}
                  className="w-full sm:flex-1 min-w-0 bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="">Selecciona del catálogo...</option>
                  {catalogoFiltrado.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.nombre}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  disabled={guardando}
                  className="w-full sm:w-auto shrink-0 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-bold px-4 py-2.5 rounded-xl transition"
                >
                  {guardando ? "..." : "+ Guardar"}
                </button>
              </div>
                </form>

                <div className="space-y-2">
                  {vacunas.map((v) => (
                    <div
                      key={v.id}
                      className="p-3 rounded-xl border border-slate-200 flex justify-between items-center bg-white"
                    >
                      <div>
                        <p className="font-semibold text-sm text-slate-800">{obtenerNombreRegistro(v)}</p>
                        <p className="text-xs text-slate-500">
                          {v.estado === "aplicada" ? `Aplicada: ${v.fecha_aplicacion}` : `Próxima fecha: ${v.fecha_proxima}`}
                        </p>
                      </div>
                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                          v.estado === "aplicada" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {v.estado === "aplicada" ? "Al día" : "Pendiente"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tabActiva === "mapa" && (
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <h2 className="text-lg font-bold text-slate-800">Explorar Lugares</h2>
                  {ubicacionUsuario && (
                    <span className="text-[11px] bg-blue-50 text-blue-700 font-semibold px-2.5 py-1 rounded-full">
                      📍 GPS Activo
                    </span>
                  )}
                </div>

                <div className="flex gap-2 overflow-x-auto pb-1">
                  <button
                    onClick={() => setFiltroMapa("todos")}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer ${
                      filtroMapa === "todos" ? "bg-slate-800 text-white" : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    Todos
                  </button>
                  <button
                    onClick={() => setFiltroMapa("24h")}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer ${
                      filtroMapa === "24h" ? "bg-red-600 text-white" : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    🚨 Vet 24h
                  </button>
                  {esGato && (
                    <button
                      onClick={() => setFiltroMapa("cat")}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer ${
                        filtroMapa === "cat" ? "bg-purple-600 text-white" : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      🐱 Cat-Friendly
                    </button>
                  )}
                  <button
                    onClick={() => setFiltroMapa("restaurante")}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer ${
                      filtroMapa === "restaurante" ? "bg-amber-600 text-white" : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    🍽️ Pet-Friendly
                  </button>
                  {!esGato && (
                    <button
                      onClick={() => setFiltroMapa("parque_ruta")}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer ${
                        filtroMapa === "parque_ruta" ? "bg-emerald-600 text-white" : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      🌳 Rutas/Parques
                    </button>
                  )}
                </div>

                {errorGPS && (
                  <p className="text-xs text-red-600 bg-red-50 border border-red-200 px-3 py-2 rounded-xl">
                    {errorGPS}
                  </p>
                )}

                <MapaLugares
                  lugares={lugaresFiltrados}
                  lugarActivo={lugarSeleccionado}
                  ubicacionUsuario={ubicacionUsuario}
                  onBuscarUbicacion={detectarUbicacionGPS}
                  buscandoGPS={buscandoGPS}
                />

                <div className="space-y-2.5">
                  {lugaresFiltrados.map((lugar) => (
                    <div
                      key={lugar.id}
                      onClick={() => setLugarSeleccionado(lugar)}
                      className={`p-3.5 rounded-2xl border transition cursor-pointer ${
                        lugarSeleccionado?.id === lugar.id
                          ? "border-emerald-500 bg-emerald-50/40 shadow-sm"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                    >
                      <div className="flex justify-between items-start gap-2">
                        <h3 className="font-bold text-slate-800 text-sm">{lugar.nombre}</h3>
                        {lugar.distanciaTexto ? (
                          <span className="text-[11px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full whitespace-nowrap">
                            {lugar.distanciaTexto}
                          </span>
                        ) : (
                          <span className="text-[11px] text-emerald-600 font-semibold whitespace-nowrap">
                            Ver ↗
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-1">📍 {lugar.direccion}</p>
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {(lugar.etiquetas || []).map((tag, idx) => (
                          <span key={idx} className="text-[11px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md">
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </main>
        </div>

        <nav className="fixed bottom-0 w-full max-w-md bg-white border-t border-slate-200 flex justify-around py-2.5 px-4 z-10">
          <button
            onClick={() => setTabActiva("pasaporte")}
            className={`flex flex-col items-center text-xs font-semibold cursor-pointer ${
              tabActiva === "pasaporte" ? "text-emerald-600" : "text-slate-400"
            }`}
          >
            <span className="text-lg">🪪</span>
            Pasaporte
          </button>
          <button
            onClick={() => setTabActiva("salud")}
            className={`flex flex-col items-center text-xs font-semibold cursor-pointer ${
              tabActiva === "salud" ? "text-emerald-600" : "text-slate-400"
            }`}
          >
            <span className="text-lg">💉</span>
            Salud
          </button>
          <button
            onClick={() => setTabActiva("mapa")}
            className={`flex flex-col items-center text-xs font-semibold cursor-pointer ${
              tabActiva === "mapa" ? "text-emerald-600" : "text-slate-400"
            }`}
          >
            <span className="text-lg">🗺️</span>
            Explorar
          </button>
        </nav>

        {/* Modal Nueva Mascota */}
        {modalNuevaMascota && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-3xl max-w-sm w-full p-5 space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-bold text-slate-800">Nueva Mascota 🐾</h3>
                <button
                  onClick={() => setModalNuevaMascota(false)}
                  className="text-slate-400 font-bold text-lg cursor-pointer"
                >
                  ✕
                </button>
              </div>
              <form onSubmit={guardarNuevaMascota} className="space-y-3">
                <div>
                  <label className="text-xs font-bold text-slate-600 block mb-1">Nombre</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. Canela, Max, Luna..."
                    value={nombreNuevaMascota}
                    onChange={(e) => setNombreNuevaMascota(e.target.value)}
                    className="w-full text-sm border border-slate-300 rounded-xl px-3 py-2 text-slate-800"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEspecieNuevaMascota("perro")}
                    className={`flex-1 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                      especieNuevaMascota === "perro"
                        ? "bg-emerald-600 text-white border-emerald-600"
                        : "bg-slate-50 text-slate-700 border-slate-200"
                    }`}
                  >
                    🐶 Perro
                  </button>
                  <button
                    type="button"
                    onClick={() => setEspecieNuevaMascota("gato")}
                    className={`flex-1 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                      especieNuevaMascota === "gato"
                        ? "bg-purple-600 text-white border-purple-600"
                        : "bg-slate-50 text-slate-700 border-slate-200"
                    }`}
                  >
                    🐱 Gato
                  </button>
                </div>

                {especieNuevaMascota === "perro" ? (
                  <div>
                    <label className="text-xs font-bold text-slate-600 block mb-1">Tamaño</label>
                    <select
                      value={tamanoNuevaMascota}
                      onChange={(e) => setTamanoNuevaMascota(e.target.value)}
                      className="w-full text-sm border border-slate-300 rounded-xl px-3 py-2 text-slate-800 bg-white"
                    >
                      <option value="pequeno">Pequeño</option>
                      <option value="mediano">Mediano</option>
                      <option value="grande">Grande</option>
                    </select>
                  </div>
                ) : (
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={indoorNuevaMascota}
                      onChange={(e) => setIndoorNuevaMascota(e.target.checked)}
                    />
                    Es gato Indoor (vive dentro de casa)
                  </label>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs font-bold text-slate-600 block mb-1">Nacimiento</label>
                    <input
                      type="date"
                      value={fechaNacNuevaMascota}
                      onChange={(e) => setFechaNacNuevaMascota(e.target.value)}
                      className="w-full text-xs border border-slate-300 rounded-xl px-2.5 py-2 text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-600 block mb-1">Peso (kg)</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0.1"
                      placeholder="Ej. 12.5"
                      value={pesoNuevaMascota}
                      onChange={(e) => setPesoNuevaMascota(e.target.value)}
                      className="w-full text-xs border border-slate-300 rounded-xl px-2.5 py-2 text-slate-800"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={guardando}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm py-2.5 rounded-xl cursor-pointer"
                >
                  {guardando ? "Guardando..." : "Guardar Mascota"}
                </button>
              </form>
            </div>
          </div>
        )}

        {modalSOS && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-3xl max-w-sm w-full p-5 space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-bold text-red-600">🚨 Veterinarias 24 Horas</h3>
                <button onClick={() => setModalSOS(false)} className="text-slate-400 font-bold text-lg cursor-pointer">
                  ✕
                </button>
              </div>
              <div className="space-y-3">
                {clinicasSOS.map((vet) => (
                  <div key={vet.id} className="p-3 bg-red-50 border border-red-100 rounded-xl">
                    <p className="font-bold text-sm text-slate-800">{vet.nombre}</p>
                    <p className="text-xs text-slate-600">{vet.direccion}</p>
                    {vet.telefono_whatsapp && (
                      <a
                        href={`tel:${vet.telefono_whatsapp}`}
                        className="mt-2 inline-block bg-red-600 text-white text-xs font-bold px-3 py-1.5 rounded-lg"
                      >
                        📞 Llamar ahora ({vet.telefono_whatsapp})
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {modalCarnet && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-3xl max-w-sm w-full p-5 space-y-4 text-center">
              <h3 className="text-lg font-bold text-slate-800">Certificado Digital</h3>
              <div className="p-4 bg-slate-100 rounded-2xl border border-dashed border-slate-300">
                <p className="text-sm font-bold text-emerald-700">{mascota.nombre}</p>
                <p className="text-[11px] text-slate-400 mb-2">ID: {mascota.token_carnet?.slice(0, 8)}</p>
                <div className="text-left text-xs space-y-1 bg-white p-3 rounded-xl">
                  {vacunas
                    .filter((v) => v.estado === "aplicada")
                    .map((v) => (
                      <p key={v.id}>✅ {obtenerNombreRegistro(v)} ({v.fecha_aplicacion})</p>
                    ))}
                </div>
              </div>
              <button
                onClick={() => setModalCarnet(false)}
                className="w-full bg-slate-900 text-white py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
              >
                Cerrar vista previa
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}