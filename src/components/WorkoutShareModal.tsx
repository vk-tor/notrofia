import React, { useEffect, useRef, useState } from 'react';
import { X, Sun, Moon, ImagePlus, Trash2, Share2, Download, Check } from 'lucide-react';
import type { SessionComparisonReport } from '../services/analyticsEngine';
import {
  exportCanvasAsPngFile,
  renderShareCardToCanvas,
  triggerPngDownload,
  type ShareCardTheme,
} from '../services/shareCardRenderer';

interface WorkoutShareModalProps {
  report: SessionComparisonReport | null;
  onClose: () => void;
}

export const WorkoutShareModal: React.FC<WorkoutShareModalProps> = ({ report, onClose }) => {
  const [theme, setTheme] = useState<ShareCardTheme>('dark');
  const [bgImage, setBgImage] = useState<HTMLImageElement | null>(null);
  const [bgPreviewName, setBgPreviewName] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const objectUrlRef = useRef<string | null>(null);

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
      backgroundImage: bgImage,
    });
  }, [report, theme, bgImage]);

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
          // Usuário cancelou a folha nativa — não força download
          if (err instanceof DOMException && err.name === 'AbortError') return;
        }
      }

      // Fallback limpo em desktop/browsers sem Web Share de arquivos
      triggerPngDownload(blob, filename);
      flash('PNG pronto para Stories');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-[#161F30]/45 backdrop-blur-[3px]">
      <div className="anim-popover w-full sm:max-w-[410px] h-[94dvh] sm:h-[750px] sm:rounded-[38px] rounded-t-[32px] bg-[#FAF9F5] text-[#161B26] shadow-2xl flex flex-col overflow-hidden ring-1 ring-black/[0.06]">
        {/* Header Editorial */}
        <div className="grid grid-cols-[40px_1fr_40px] items-center px-6 pt-5 pb-3 border-b border-[#161F30]/[0.08]">
          <div />
          <div className="justify-self-center text-center">
            <h2 className="font-display text-[15.5px] font-bold tracking-[-0.02em] text-[#161F30]">
              Stories &amp; GymRats
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar compartilhamento"
            className="justify-self-end w-9 h-9 rounded-full flex items-center justify-center text-[#161F30]/60 hover:text-[#161F30] hover:bg-black/[0.04] active:scale-95 transition-all cursor-pointer"
          >
            <X className="w-4 h-4 stroke-[2.4]" />
          </button>
        </div>

        {/* Prévia ao vivo 9:16 do card real em 1080×1920 */}
        <div className="flex-1 min-h-0 flex flex-col items-center justify-center px-6 py-4 overflow-hidden">
          <div className="relative h-full max-h-[440px] aspect-[9/16] rounded-[22px] overflow-hidden shadow-[0_18px_40px_-10px_rgba(22,31,48,0.28)] ring-1 ring-black/[0.08] bg-[#111622]">
            <canvas
              ref={canvasRef}
              aria-label={`Prévia do card ${report.workoutName}`}
              className="w-full h-full block object-contain"
            />
          </div>
        </div>

        {/* Controles Minimalistas (Tema Claro/Escuro + Foto de Fundo) */}
        <div className="px-6 py-3.5 border-t border-[#161F30]/[0.08] flex items-center justify-between gap-3">
          {/* Seletor de Tema */}
          <div className="inline-flex items-center gap-4 text-[13px] font-bold">
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`inline-flex items-center gap-1.5 pb-0.5 border-b-2 transition-colors cursor-pointer ${
                theme === 'light'
                  ? 'border-[#F24E1E] text-[#161F30]'
                  : 'border-transparent text-[#8A8E96] hover:text-[#161F30]'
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
                  ? 'border-[#F24E1E] text-[#161F30]'
                  : 'border-transparent text-[#8A8E96] hover:text-[#161F30]'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              Escuro
            </button>
          </div>

          {/* Anexar / Remover Foto de Fundo */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => photoInputRef.current?.click()}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-bold active:scale-95 transition-all cursor-pointer ${
                bgImage
                  ? 'bg-[#161F30] text-white'
                  : 'bg-[#ECEAE4] text-[#161F30] hover:bg-[#E2DFD7]'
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
                className="w-8 h-8 rounded-full bg-[#ECEAE4] text-[#161F30]/75 hover:text-red-600 flex items-center justify-center active:scale-95 transition-all cursor-pointer"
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
        <div className="px-6 pb-5 pt-2 flex items-center gap-2.5">
          <button
            type="button"
            disabled={isExporting}
            onClick={() => void handleDownload()}
            className="px-4 py-3.5 rounded-[14px] bg-[#ECEAE4] text-[#161F30] font-display font-semibold text-[13px] hover:bg-[#E2DFD7] active:scale-95 transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer"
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
