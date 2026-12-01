"use client";
import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

export default function MapaLugares({
  lugares,
  lugarActivo,
  ubicacionUsuario,
  onBuscarUbicacion,
  buscandoGPS,
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersLayerRef = useRef(null);
  const userMarkerRef = useRef(null);

  // Inicializar el mapa una sola vez
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const centroInicial =
      lugares.length > 0
        ? [Number(lugares[0].latitud), Number(lugares[0].longitud)]
        : [4.5794, -74.2144];

    const map = L.map(mapContainerRef.current).setView(centroInicial, 15);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap",
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Actualizar los pines de los lugares
  useEffect(() => {
    if (!mapInstanceRef.current || !markersLayerRef.current) return;

    markersLayerRef.current.clearLayers();

    const obtenerEmoji = (categoria) => {
      if (categoria === "veterinaria") return "🏥";
      if (categoria === "restaurante") return "🍽️";
      return "🌳";
    };

    lugares.forEach((lugar) => {
      const lat = Number(lugar.latitud);
      const lng = Number(lugar.longitud);
      if (isNaN(lat) || isNaN(lng)) return;

      const iconoPersonalizado = L.divIcon({
        className: "custom-pin",
        html: `<div style="background:#ffffff;border:2px solid #059669;border-radius:9999px;width:34px;height:34px;display:flex;align-items:center;justify-content:center;font-size:18px;box-shadow:0 3px 8px rgba(0,0,0,0.25);">${obtenerEmoji(
          lugar.categoria
        )}</div>`,
        iconSize: [34, 34],
        iconAnchor: [17, 17],
      });

      const marker = L.marker([lat, lng], { icon: iconoPersonalizado });
      marker.bindPopup(`
        <div style="font-family:sans-serif;min-width:160px;">
          <strong style="font-size:13px;color:#0f172a;">${lugar.nombre}</strong>
          <p style="margin:4px 0 0;font-size:11px;color:#475569;">📍 ${lugar.direccion || ""}</p>
          ${
            lugar.distanciaTexto
              ? `<p style="margin:4px 0 0;font-size:11px;font-weight:bold;color:#059669;">🚶 A \${lugar.distanciaTexto}</p>`
              : ""
          }
          ${
            lugar.es_24_horas
              ? '<span style="display:inline-block;margin-top:4px;background:#fee2e2;color:#b91c1c;font-size:10px;font-weight:bold;padding:2px 6px;border-radius:6px;">🚨 24 Horas</span>'
              : ""
          }
        </div>
      `);

      marker.addTo(markersLayerRef.current);
    });
  }, [lugares]);

  // Dibujar marcador azul del usuario y centrar cámara al activar GPS
  useEffect(() => {
    if (!mapInstanceRef.current || !ubicacionUsuario) return;

    const { lat, lng } = ubicacionUsuario;

    if (userMarkerRef.current) {
      userMarkerRef.current.remove();
    }

    const iconoUsuario = L.divIcon({
      className: "user-gps-pin",
      html: `<div style="position:relative;width:22px;height:22px;display:flex;align-items:center;justify-content:center;">
               <div style="position:absolute;width:22px;height:22px;background:rgba(37,99,235,0.25);border-radius:9999px;"></div>
               <div style="width:12px;height:12px;background:#2563eb;border:2px solid #ffffff;border-radius:9999px;box-shadow:0 2px 5px rgba(0,0,0,0.3);"></div>
             </div>`,
      iconSize: [22, 22],
      iconAnchor: [11, 11],
    });

    userMarkerRef.current = L.marker([lat, lng], { icon: iconoUsuario })
      .addTo(mapInstanceRef.current)
      .bindPopup("<strong style='font-family:sans-serif;font-size:12px;'>📍 Tu ubicación actual</strong>")
      .openPopup();

    mapInstanceRef.current.flyTo([lat, lng], 15, { duration: 0.9 });
  }, [ubicacionUsuario]);

  // Centrar cuando el usuario toca una tarjeta de la lista
  useEffect(() => {
    if (!mapInstanceRef.current || !lugarActivo) return;
    const lat = Number(lugarActivo.latitud);
    const lng = Number(lugarActivo.longitud);
    if (!isNaN(lat) && !isNaN(lng)) {
      mapInstanceRef.current.flyTo([lat, lng], 16, { duration: 0.8 });
    }
  }, [lugarActivo]);

  return (
    <div className="relative w-full h-60 rounded-2xl overflow-hidden border border-slate-200 shadow-sm">
      <div ref={mapContainerRef} className="w-full h-full z-0" />

      <button
        type="button"
        onClick={onBuscarUbicacion}
        disabled={buscandoGPS}
        className="absolute bottom-3 right-3 z-[400] bg-white hover:bg-slate-50 active:scale-95 text-slate-800 border border-slate-200 text-xs font-bold px-3 py-2 rounded-xl shadow-md flex items-center gap-1.5 transition cursor-pointer disabled:opacity-60"
      >
        <span>{buscandoGPS ? "⏳" : "🎯"}</span>
        {buscandoGPS ? "Ubicando..." : "Mi ubicación"}
      </button>
    </div>
  );
}