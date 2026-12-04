"use client";

import { useState, useCallback, useEffect } from "react";
import { GoogleMap, useJsApiLoader, Marker, InfoWindow } from "@react-google-maps/api";

const libraries = ["places"];
const containerStyle = { width: "100%", height: "450px", borderRadius: "16px" };
const defaultCenter = { lat: 4.581, lng: -74.217 };

export default function MapaLugares() {
  const { isLoaded } = useJsApiLoader({
    id: "google-map-script",
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY,
    libraries,
  });

  const [mapInstance, setMapInstance] = useState(null);
  const [center, setCenter] = useState(defaultCenter);
  const [lugares, setLugares] = useState([]);
  const [seleccionado, setSeleccionado] = useState(null);
  const [categoria, setCategoria] = useState("veterinary_care");

  // Detectar GPS del dispositivo
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setCenter({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          });
        },
        () => console.warn("Usando ubicación predeterminada.")
      );
    }
  }, []);

  // Consultar la nueva Places API (New) en un radio de 5 km
  const buscarLugares = useCallback(
    async (tipo) => {
      if (!window.google) return;
      try {
        const { Place, SearchNearbyRankPreference } = await window.google.maps.importLibrary("places");

        const request = {
          fields: ["id", "displayName", "location", "formattedAddress", "rating"],
          locationRestriction: {
            center: center,
            radius: 5000, // 5 km alrededor
          },
          includedPrimaryTypes: [tipo],
          maxResultCount: 20,
          rankPreference: SearchNearbyRankPreference.POPULARITY,
        };

        const { places } = await Place.searchNearby(request);
        setLugares(places || []);
      } catch (error) {
        console.error("Error consultando Places API (New):", error);
        setLugares([]);
      }
    },
    [center]
  );

  useEffect(() => {
    if (isLoaded && mapInstance) {
      buscarLugares(categoria);
    }
  }, [isLoaded, mapInstance, categoria, center, buscarLugares]);

  if (!isLoaded) {
    return (
      <div className="w-full h-60 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500 text-sm">
        Cargando Google Maps... 🗺️
      </div>
    );
  }

  return (
    <div className="w-full space-y-3">
      {/* Filtros rápidos por tipo de lugar */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => { setSeleccionado(null); setCategoria("veterinary_care"); }}
          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
            categoria === "veterinary_care"
              ? "bg-emerald-600 text-white shadow-sm"
              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
          }`}
        >
          🏥 Veterinarias ({categoria === "veterinary_care" ? lugares.length : ""})
        </button>
        <button
          type="button"
          onClick={() => { setSeleccionado(null); setCategoria("pet_store"); }}
          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
            categoria === "pet_store"
              ? "bg-emerald-600 text-white shadow-sm"
              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
          }`}
        >
          🦴 Tiendas de mascotas
        </button>
        <button
          type="button"
          onClick={() => { setSeleccionado(null); setCategoria("park"); }}
          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
            categoria === "park"
              ? "bg-emerald-600 text-white shadow-sm"
              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
          }`}
        >
          🌳 Parques
        </button>
      </div>

      {/* Mapa interactivo */}
      <GoogleMap
        mapContainerStyle={containerStyle}
        center={center}
        zoom={14}
        onLoad={(map) => setMapInstance(map)}
      >
        {/* Ubicación del usuario */}
        <Marker position={center} title="Tu ubicación" />

        {/* Marcadores encontrados */}
        {lugares.map((lugar) => (
          <Marker
            key={lugar.id}
            position={lugar.location}
            onClick={() => setSeleccionado(lugar)}
          />
        ))}

        {/* Tarjeta de detalles */}
        {seleccionado && (
          <InfoWindow
            position={seleccionado.location}
            onCloseClick={() => setSeleccionado(null)}
          >
            <div className="p-1 max-w-xs text-slate-800">
              <h3 className="font-bold text-sm">{seleccionado.displayName}</h3>
              <p className="text-xs text-slate-600 mt-1">{seleccionado.formattedAddress}</p>
              {seleccionado.rating && (
                <p className="text-xs font-medium mt-1">⭐ {seleccionado.rating} / 5</p>
              )}
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
                  seleccionado.displayName
                )}&destination_place_id=${seleccionado.id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block mt-2 text-xs text-blue-600 font-semibold underline"
              >
                Cómo llegar en Google Maps
              </a>
            </div>
          </InfoWindow>
        )}
      </GoogleMap>
    </div>
  );
}