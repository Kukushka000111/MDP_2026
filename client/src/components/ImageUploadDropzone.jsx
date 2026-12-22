import { useRef, useState } from "react";
import { IconLink, IconTrash, IconUpload } from "./Icons";

export default function ImageUploadDropzone({
  value,
  onChangeUrl,
  onFileChange,
  onClear
}) {
  const inputRef = useRef(null);
  const [mode, setMode] = useState(value && !value.startsWith("data:") ? "url" : "file");
  const [dragging, setDragging] = useState(false);

  function handleDrop(event) {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer?.files?.[0];
    if (!file) return;
    onFileChange({ target: { files: [file], value: "" } });
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="form-label">Обложка мероприятия</span>
        <div className="inline-flex rounded-lg border border-zinc-200 bg-zinc-100 p-0.5 text-xs dark:border-zinc-700 dark:bg-zinc-800">
          <button
            type="button"
            onClick={() => setMode("file")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition-colors ${
              mode === "file"
                ? "bg-white text-zinc-900 shadow-sm dark:bg-zinc-900 dark:text-zinc-100"
                : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
            }`}
          >
            <IconUpload className="h-3.5 w-3.5" />
            <span>Файл</span>
          </button>
          <button
            type="button"
            onClick={() => setMode("url")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition-colors ${
              mode === "url"
                ? "bg-white text-zinc-900 shadow-sm dark:bg-zinc-900 dark:text-zinc-100"
                : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
            }`}
          >
            <IconLink className="h-3.5 w-3.5" />
            <span>Ссылка</span>
          </button>
        </div>
      </div>

      {value ? (
        <div className="group relative overflow-hidden rounded-xl border border-zinc-200 bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800">
          <img
            src={value}
            alt="Превью обложки"
            className="aspect-[16/9] max-h-56 w-full object-cover"
          />
          <div className="absolute inset-0 flex items-center justify-center gap-2 bg-zinc-950/45 opacity-0 transition-opacity group-hover:opacity-100">
            <button
              type="button"
              onClick={() => {
                if (mode === "file") inputRef.current?.click();
                else onClear();
              }}
              className="rounded-lg bg-white px-3 py-1.5 text-xs font-medium text-zinc-900 shadow-sm hover:bg-zinc-100"
            >
              Заменить фото
            </button>
            <button
              type="button"
              onClick={onClear}
              className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-medium text-white shadow-sm hover:bg-rose-700"
            >
              <IconTrash className="h-3.5 w-3.5" />
              Удалить
            </button>
          </div>
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={onFileChange}
          />
        </div>
      ) : mode === "file" ? (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={`flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors ${
            dragging
              ? "border-blue-600 bg-blue-50/70 dark:border-blue-500 dark:bg-blue-950/30"
              : "border-zinc-300 bg-zinc-50/70 hover:border-blue-400 hover:bg-blue-50/30 dark:border-zinc-700 dark:bg-zinc-900/60 dark:hover:border-blue-600"
          }`}
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-full border border-zinc-200 bg-white text-blue-700 shadow-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-blue-400">
            <IconUpload className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
              Перетащите изображение сюда или <span className="text-blue-700 dark:text-blue-400">выберите файл</span>
            </p>
            <p className="mt-0.5 text-xs text-muted">
              Рекомендуемый формат 16:9 · JPG, PNG или WebP до 5 МБ
            </p>
          </div>
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={onFileChange}
          />
        </button>
      ) : (
        <div className="space-y-1.5">
          <div className="relative">
            <IconLink className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="url"
              className="input-field pl-9"
              placeholder="https://example.com/cover.jpg"
              value={value.startsWith("data:") ? "" : value}
              onChange={(e) => onChangeUrl(e.target.value)}
            />
          </div>
          <p className="text-xs text-muted">
            Вставьте прямую ссылку на горизонтальную фотографию (16:9)
          </p>
        </div>
      )}
    </div>
  );
}
