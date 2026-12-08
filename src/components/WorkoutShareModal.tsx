import React, { useEffect, useRef, useState } from 'react';
import { X, Sun, Moon, ImagePlus, Trash2, Share2, Download, Check } from 'lucide-react';
import type { SessionComparisonReport } from '../services/analyticsEngine';
import {
  exportCanvasAsPngFile,
  renderShareCardToCanvas,
  triggerPngDownload,
  type ShareCardLayout,
  type ShareCardTheme,
} from '../services/shareCardRenderer';
import { useTheme } from '../hooks/useTheme';

interface WorkoutShareModalProps {
  report: SessionComparisonReport | null;
  onClose: () => void;
}

const LAYOUT_OPTIONS: { id: ShareCardLayout; label: string }[] = [
  { id: 'editorial', label: 'Editorial' },
  { id: 'poster', label: 'Pôster' },
  { id: 'ficha', label: 'Ficha' },
];

export const WorkoutShareModal: React.FC<WorkoutShareModalProps> = ({ report, onClose }) => {
  const { resolvedTheme } = useTheme();
  const [theme, setTheme] = useState<ShareCardTheme>(resolvedTheme);
  const [layout, setLayout] = useState<ShareCardLayout>('editorial');
  const [bgImage, setBgImage] = useState<HTMLImageElement | null>(null);
  const [bgPreviewName, setBgPreviewName] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const objectUrlRef = useRef<string | null>(null);

  useEffect(() => {
    if (report) {
      setTheme(resolvedTheme);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [report]);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!report || !canvasRef.current) return;
    void renderShareCardToCanvas(canvasRef.current, {
      report,
      theme,
      layout,
      backgroundImage: bgImage,
    });
  }, [report, theme, layout, bgImage]);

  if (!report) return null;

  const flash = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 2200);
  };

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
    }
    const url = URL.createObjectURL(file);
    objectUrlRef.current = url;

    const img = new Image();
    img.onload = () => {
      setBgImage(img);
      setBgPreviewName(file.name);
    };
    img.src = url;
    e.target.value = '';
  };

  const handleRemovePhoto = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setBgImage(null);
    setBgPreviewName(null);
  };

  const handleDownload = async () => {
    if (!canvasRef.current || isExporting) return;
    setIsExporting(true);
    try {
      const { blob, filename } = await exportCanvasAsPngFile(canvasRef.current, report.workoutName);
      triggerPngDownload(blob, filename);
      flash('Imagem salva');
    } finally {
      setIsExporting(false);
    }
  };

  const handleShare = async () => {
    if (!canvasRef.current || isExporting) return;
    setIsExporting(true);
    try {
      const { file, blob, filename } = await exportCanvasAsPngFile(
        canvasRef.current,
        report.workoutName
      );

      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] })
      ) {
        try {
          await navigator.share({
            files: [file],
            title: `Notrofia · ${report.workoutName}`,
          });
          flash('Compartilhado');
          return;
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') return;
        }
      }

      triggerPngDownload(blob, filename);
      flash('Imagem pronta');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-[var(--nf-overlay)] backdrop-blur-[3px]">
      <div className="anim-popover w-full sm:max-w-[410px] h-[94dvh] sm:h-[750px] sm:rounded-[38px] rounded-t-[32px] bg-[var(--nf-canvas)] text-[var(--nf-ink-strong)] shadow-2xl flex flex-col overflow-hidden ring-1 ring-[var(--nf-ring)]">
        {/* Header Editorial */}
        <div className="grid grid-cols-[40px_1fr_40px] items-center px-6 pt-5 pb-3 border-b border-[var(--nf-hairline)]">
          <div />
          <div className="justify-self-center text-center">
            <h2 className="font-display text-[15.5px] font-bold tracking-[-0.02em] text-[var(--nf-ink)]">
              Compartilhar treino
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar compartilhamento"
            className="justify-self-end w-9 h-9 rounded-full flex items-center justify-center text-[var(--nf-muted)] hover:text-[var(--nf-ink)] hover:bg-[var(--nf-ink)]/[0.05] active:scale-95 transition-all cursor-pointer"
          >
            <X className="w-4 h-4 stroke-[2.4]" />
          </button>
        </div>

        {/* Prévia ao vivo 9:16 do card real em 1080×1920 */}
        <div className="flex-1 min-h-0 flex flex-col items-center justify-center px-6 py-3.5 overflow-hidden">
          <div className="relative h-full max-h-[405px] aspect-[9/16] rounded-[22px] overflow-hidden shadow-[0_18px_40px_-10px_rgba(10,14,23,0.34)] ring-1 ring-[var(--nf-ring)] bg-[#111622]">
            <canvas
              ref={canvasRef}
              aria-label={`Prévia do card ${report.workoutName}`}
              className="w-full h-full block object-contain"
            />
          </div>
        </div>

        {/* Seletor de Estilo de Design (Editorial | Pôster | Ficha) */}
        <div className="px-6 pt-2.5 pb-1 flex items-center justify-center gap-5 border-t border-[var(--nf-hairline)]">
          {LAYOUT_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setLayout(opt.id)}
              className={`relative py-1.5 font-display text-[12.5px] font-bold transition-colors cursor-pointer ${
                layout === opt.id
                  ? 'text-[var(--nf-ink)]'
                  : 'text-[var(--nf-subtle)] hover:text-[var(--nf-ink)]/75'
              }`}
            >
              {opt.label}
              {layout === opt.id && (
                <span className="absolute bottom-0 inset-x-0 h-[2px] rounded-full bg-[#F24E1E]" />
              )}
            </button>
          ))}
        </div>

        {/* Controles Minimalistas (Tema Claro/Escuro + Foto de Fundo) */}
        <div className="px-6 py-3 flex items-center justify-between gap-3">
          <div className="inline-flex items-center gap-4 text-[13px] font-bold">
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`inline-flex items-center gap-1.5 pb-0.5 border-b-2 transition-colors cursor-pointer ${
                theme === 'light'
                  ? 'border-[#F24E1E] text-[var(--nf-ink)]'
                  : 'border-transparent text-[var(--nf-subtle)] hover:text-[var(--nf-ink)]'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              Claro
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`inline-flex items-center gap-1.5 pb-0.5 border-b-2 transition-colors cursor-pointer ${
                theme === 'dark'
                  ? 'border-[#F24E1E] text-[var(--nf-ink)]'
                  : 'border-transparent text-[var(--nf-subtle)] hover:text-[var(--nf-ink)]'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              Escuro
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => photoInputRef.current?.click()}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-bold active:scale-95 transition-all cursor-pointer ${
                bgImage
                  ? 'bg-[var(--nf-ink)] text-[var(--nf-canvas)]'
                  : 'bg-[var(--nf-pill)] text-[var(--nf-ink)] hover:bg-[var(--nf-pill-hover)]'
              }`}
              title={bgPreviewName || 'Anexar foto de fundo'}
            >
              <ImagePlus className="w-3.5 h-3.5" />
              <span>{bgImage ? 'Trocar foto' : 'Foto de fundo'}</span>
            </button>

            {bgImage && (
              <button
                type="button"
                onClick={handleRemovePhoto}
                aria-label="Remover foto de fundo"
                title="Voltar para cor sólida"
                className="w-8 h-8 rounded-full bg-[var(--nf-pill)] text-[var(--nf-muted)] hover:text-red-500 flex items-center justify-center active:scale-95 transition-all cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}

            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoSelect}
              className="hidden"
            />
          </div>
        </div>

        {/* Rodapé de Ações: Baixar PNG + Compartilhar */}
        <div className="px-6 pb-5 pt-1 flex items-center gap-2.5">
          <button
            type="button"
            disabled={isExporting}
            onClick={() => void handleDownload()}
            className="px-4 py-3.5 rounded-[14px] bg-[var(--nf-pill)] text-[var(--nf-ink)] font-display font-semibold text-[13px] hover:bg-[var(--nf-pill-hover)] active:scale-95 transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4 stroke-[2.2]" />
            <span>Baixar</span>
          </button>

          <button
            type="button"
            disabled={isExporting}
            onClick={() => void handleShare()}
            className="flex-1 py-3.5 rounded-[14px] bg-gradient-to-b from-[#F85A28] to-[#EB4615] text-white font-display font-semibold text-[13.5px] shadow-[0_8px_18px_-4px_rgba(242,78,30,0.42),inset_0_1px_0_rgba(255,255,255,0.22)] active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {feedback ? (
              <>
                <Check className="w-4 h-4 stroke-[2.5]" />
                <span>{feedback}</span>
              </>
            ) : (
              <>
                <Share2 className="w-4 h-4 stroke-[2.2]" />
                <span>Compartilhar</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
