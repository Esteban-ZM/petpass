'use client';

import { useState } from 'react';
import { supabase } from '../lib/supabase';

export default function CarnetUploader({ pet, userId, onUploaded }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    if (!allowedTypes.includes(file.type)) {
      setError('Solo se permiten imágenes (JPG, PNG, WEBP) o archivos PDF.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('El archivo no debe superar los 5 MB.');
      return;
    }

    try {
      setUploading(true);
      setError(null);

      const fileExt = file.name.split('.').pop();
      const filePath = `${userId}/${pet.id}/carnet-${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('carnets')
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { error: dbError } = await supabase
        .from('mascotas')
        .update({
          carnet_url: filePath,
          carnet_tipo: file.type,
        })
        .eq('id', pet.id);

      if (dbError) throw dbError;

      if (onUploaded) onUploaded(filePath, file.type);
    } catch (err) {
      setError(err.message || 'Error al subir el carnet.');
    } finally {
      setUploading(false);
    }
  };

  const handleOpenCarnet = async () => {
    if (!pet.carnet_url) return;

    const { data, error: urlError } = await supabase.storage
      .from('carnets')
      .createSignedUrl(pet.carnet_url, 60);

    if (urlError) {
      setError('No se pudo abrir el documento.');
      return;
    }

    window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="mt-3 rounded-xl border border-gray-200 bg-gray-50 p-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-gray-800">
            Carnet físico / digitalizado
          </p>
          <p className="text-xs text-gray-500">
            {pet.carnet_url
              ? `Archivo cargado (${pet.carnet_tipo === 'application/pdf' ? 'PDF' : 'Imagen'})`
              : 'Sube una foto o PDF del carnet oficial'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {pet.carnet_url && (
            <button
              type="button"
              onClick={handleOpenCarnet}
              className="rounded-lg bg-teal-100 px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-200"
            >
              Ver archivo
            </button>
          )}

          <label className="cursor-pointer rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800">
            {uploading ? 'Subiendo...' : pet.carnet_url ? 'Cambiar' : 'Subir'}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={handleFileChange}
              disabled={uploading}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
    </div>
  );
}