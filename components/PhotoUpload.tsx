
import React from 'react';
import { Camera, X } from 'lucide-react';

interface PhotoUploadProps {
  label: string;
  type: 'in' | 'out' | 'work' | 'challan';
  photos: string[];
  onAdd: (url: string) => void;
  onRemove: (index: number) => void;
  multiple?: boolean;
}

export const PhotoUpload: React.FC<PhotoUploadProps> = ({ label, photos, onAdd, onRemove, multiple = false }) => {
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      (Array.from(files) as File[]).forEach(file => {
        const reader = new FileReader();
        reader.onloadend = () => {
          onAdd(reader.result as string);
        };
        reader.readAsDataURL(file);
      });
    }
  };

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-zinc-300">{label}</label>
      <div className="flex flex-wrap gap-3">
        {photos.map((photo, idx) => (
          <div key={idx} className="relative w-24 h-24 rounded-lg overflow-hidden border border-zinc-800 group">
            <img src={photo} alt="Preview" className="w-full h-full object-cover" />
            <button
              onClick={() => onRemove(idx)}
              className="absolute top-1 right-1 bg-red-600 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <X size={12} />
            </button>
          </div>
        ))}
        {(multiple || photos.length === 0) && (
          <label className="w-24 h-24 flex flex-col items-center justify-center border-2 border-dashed border-zinc-700 rounded-lg cursor-pointer hover:border-red-600 hover:bg-zinc-900 transition-all">
            <Camera className="text-zinc-500" size={24} />
            <span className="text-[10px] text-zinc-500 mt-1 uppercase font-bold">Add Photo</span>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={handleFileChange}
              multiple={multiple}
            />
          </label>
        )}
      </div>
    </div>
  );
};
