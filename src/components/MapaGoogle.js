"use client";

import { useState, useCallback, useEffect } from "react";
import { GoogleMap, useJsApiLoader, Marker, InfoWindow } from "@react-google-maps/api";

const libraries = ["places"];
const containerStyle = { width: "100%", height: "480px", borderRadius: "16px" };
const defaultCenter = { lat: 4.581, lng: -74.217 }; // Soacha / Bogotá por defecto

export default function MapaGoogle() {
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

  // Obtener ubicación GPS actual del usuario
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

  // Buscar lugares cercanos en Google Places según la categoría elegida
  const buscarLugares = useCallback(
    (map, tipo) => {
      if (!map || !window.google) return;
      const service = new window.google.maps.places.PlacesService(map);

      service.nearbySearch(
        {
          location: center,
          radius: 5000, // 5 km alrededor
          type: tipo,
        },
        (results, status) => {
          if (status === window.google.maps.places.PlacesServiceStatus.OK && results) {
            setLugares(results);
          } else {
            setLugares([]);
          }
        }
      );
    },
    [center]
  );

  useEffect(() => {
    if (mapInstance) {
      buscarLugares(mapInstance, categoria);
    }
  }, [mapInstance, categoria, center, buscarLugares]);

  if (!isLoaded) {
    return <div className="p-8 text-center text-sm text-gray-500">Cargando Google Maps...</div>;
  }

  return (
    <div className="w-full space-y-3">
      {/* Botones de filtro rápido */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => { setSeleccionado(null); setCategoria("veterinary_care"); }}
          className={`px-4 py-2 rounded-full text-sm font-medium transition ${
            categoria === "veterinary_care" ? "bg-emerald-600 text-white" : "bg-gray-100 text-gray-700"
          }`}
        >
          🏥 Veterinarias
        </button>
        <button
          type="button"
          onClick={() => { setSeleccionado(null); setCategoria("pet_store"); }}
          className={`px-4 py-2 rounded-full text-sm font-medium transition ${
            categoria === "pet_store" ? "bg-emerald-600 text-white" : "bg-gray-100 text-gray-700"
          }`}
        >
          🦴 Tiendas de mascotas
        </button>
        <button
          type="button"
          onClick={() => { setSeleccionado(null); setCategoria("park"); }}
          className={`px-4 py-2 rounded-full text-sm font-medium transition ${
            categoria === "park" ? "bg-emerald-600 text-white" : "bg-gray-100 text-gray-700"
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
        {/* Pin de tu ubicación */}
        <Marker position={center} title="Tu ubicación" />

        {/* Pines de veterinarias / lugares encontrados */}
        {lugares.map((lugar) => (
          <Marker
            key={lugar.place_id}
            position={lugar.geometry.location}
            onClick={() => setSeleccionado(lugar)}
          />
        ))}

        {/* Ventana con información y botón de ruta */}
        {seleccionado && (
          <InfoWindow
            position={seleccionado.geometry.location}
            onCloseClick={() => setSeleccionado(null)}
          >
            <div className="p-1 max-w-xs text-gray-900">
              <h3 className="font-bold text-sm">{seleccionado.name}</h3>
              <p className="text-xs text-gray-600 mt-1">{seleccionado.vicinity}</p>
              {seleccionado.rating && (
                <p className="text-xs font-semibold mt-1">⭐ {seleccionado.rating} / 5</p>
              )}
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
                  seleccionado.name
                )}&destination_place_id=${seleccionado.place_id}`}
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