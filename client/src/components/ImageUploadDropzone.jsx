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
        <div className="inline-flex rounded-full border border-line bg-surface-muted/70 p-0.5 text-xs dark:border-[#2F2F2B] dark:bg-[#232320]">
          <button
            type="button"
            onClick={() => setMode("file")}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-medium transition-colors duration-150 ${
              mode === "file"
                ? "bg-surface text-ink shadow-sm dark:bg-[#1A1A18] dark:text-[#F4F3EF]"
                : "text-ink-muted hover:text-ink dark:text-[#A8A59E] dark:hover:text-[#F4F3EF]"
            }`}
          >
            <IconUpload className="h-3.5 w-3.5" />
            <span>Файл</span>
          </button>
          <button
            type="button"
            onClick={() => setMode("url")}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-medium transition-colors duration-150 ${
              mode === "url"
                ? "bg-surface text-ink shadow-sm dark:bg-[#1A1A18] dark:text-[#F4F3EF]"
                : "text-ink-muted hover:text-ink dark:text-[#A8A59E] dark:hover:text-[#F4F3EF]"
            }`}
          >
            <IconLink className="h-3.5 w-3.5" />
            <span>Ссылка</span>
          </button>
        </div>
      </div>

      {value ? (
        <div className="group relative overflow-hidden rounded-[12px] border border-line bg-surface-muted dark:border-[#2F2F2B] dark:bg-[#232320]">
          <img
            src={value}
            alt="Превью обложки"
            className="aspect-[16/10] max-h-60 w-full object-cover"
          />
          <div className="absolute inset-0 flex items-center justify-center gap-2 bg-ink/45 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
            <button
              type="button"
              onClick={() => {
                if (mode === "file") inputRef.current?.click();
                else onClear();
              }}
              className="rounded-[10px] bg-surface px-3.5 py-2 text-xs font-medium text-ink hover:bg-paper"
            >
              Заменить фото
            </button>
            <button
              type="button"
              onClick={onClear}
              className="inline-flex items-center gap-1 rounded-[10px] bg-terracotta px-3.5 py-2 text-xs font-medium text-white hover:bg-terracotta-hover"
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
          className={`flex w-full flex-col items-center justify-center gap-2 rounded-[12px] border border-dashed px-6 py-8 text-center transition-colors duration-150 ${
            dragging
              ? "border-terracotta bg-terracotta-soft/70 dark:bg-terracotta/15"
              : "border-line-strong bg-paper hover:border-terracotta hover:bg-terracotta-soft/40 dark:border-[#3A3A35] dark:bg-[#141413] dark:hover:border-orange-500"
          }`}
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-surface text-terracotta dark:border-[#2F2F2B] dark:bg-[#1A1A18] dark:text-orange-400">
            <IconUpload className="h-4 w-4" />
          </span>
          <div>
            <p className="text-sm font-medium text-ink dark:text-[#F4F3EF]">
              Перетащите фото сюда или <span className="text-terracotta underline underline-offset-2">выберите файл</span>
            </p>
            <p className="mt-0.5 text-xs text-muted">
              Рекомендуем 16:10 · JPG, PNG или WebP до 5 МБ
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
            <IconLink className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="url"
              className="input-field pl-9"
              placeholder="https://example.com/cover.jpg"
              value={value.startsWith("data:") ? "" : value}
              onChange={(e) => onChangeUrl(e.target.value)}
            />
          </div>
          <p className="text-xs text-muted">
            Прямая ссылка на горизонтальную фотографию (16:10)
          </p>
        </div>
      )}
    </div>
  );
}
