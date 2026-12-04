import React, { useEffect, useState } from 'react';
import { X, Download, Eye, Trash2, MessageCircle, Check, Receipt } from 'lucide-react';
import {
  SavedClientInvoice,
  readClientInvoiceHistory,
  deleteClientInvoiceFromHistory,
  downloadBookingInvoicePng,
  renderBookingInvoiceDataUrl,
  CLIENT_INVOICES_UPDATED_EVENT
} from '../utils/downloadBookingInvoice';

interface ClientInvoiceHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ClientInvoiceHistoryModal: React.FC<ClientInvoiceHistoryModalProps> = ({
  isOpen,
  onClose
}) => {
  const [invoices, setInvoices] = useState<SavedClientInvoice[]>([]);
  const [downloadingNo, setDownloadingNo] = useState<string | null>(null);
  const [downloadedNo, setDownloadedNo] = useState<string | null>(null);
  const [previewState, setPreviewState] = useState<{ invoiceNo: string; dataUrl: string } | null>(null);
  const [loadingPreviewNo, setLoadingPreviewNo] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setPreviewState(null);
      return;
    }
    const load = () => setInvoices(readClientInvoiceHistory());
    load();
    window.addEventListener(CLIENT_INVOICES_UPDATED_EVENT, load);
    window.addEventListener('storage', load);
    return () => {
      window.removeEventListener(CLIENT_INVOICES_UPDATED_EVENT, load);
      window.removeEventListener('storage', load);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleDownload = async (item: SavedClientInvoice) => {
    setDownloadingNo(item.invoiceNo);
    try {
      await downloadBookingInvoicePng(item.invoiceData);
      setDownloadedNo(item.invoiceNo);
      setTimeout(() => {
        setDownloadedNo(prev => (prev === item.invoiceNo ? null : prev));
      }, 3000);
    } catch {
      alert('Gagal mengunduh E-Invoice. Silakan klik "Lihat" lalu simpan gambarnya.');
    } finally {
      setDownloadingNo(null);
    }
  };

  const handlePreview = async (item: SavedClientInvoice) => {
    setLoadingPreviewNo(item.invoiceNo);
    try {
      const dataUrl = await renderBookingInvoiceDataUrl(item.invoiceData);
      setPreviewState({ invoiceNo: item.invoiceNo, dataUrl });
    } catch {
      alert('Gagal memuat pratinjau E-Invoice.');
    } finally {
      setLoadingPreviewNo(null);
    }
  };

  const handleDelete = (invoiceNo: string) => {
    if (!window.confirm(`Hapus arsip E-Invoice ${invoiceNo} dari perangkat ini?`)) return;
    setInvoices(deleteClientInvoiceFromHistory(invoiceNo));
    if (previewState?.invoiceNo === invoiceNo) {
      setPreviewState(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[120] bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative max-w-lg w-full max-h-[90vh] bg-[#FDFBF7] rounded-3xl shadow-2xl border border-[#E8DDD6] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#2A2A2A] text-white px-5 py-4 flex items-center justify-between gap-3 shrink-0 border-b border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#3A3A3A] border border-[#5A5A5A] flex items-center justify-center text-[#A9BCA7] shrink-0">
              <Receipt className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-serif font-bold text-sm sm:text-base tracking-wide text-white truncate">
                E-Invoice &amp; Riwayat Booking Saya
              </h3>
              <p className="text-[11px] text-stone-300 font-century truncate">
                Tersimpan otomatis di perangkat ini (aman meski halaman di-refresh)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5">
          {previewState ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewState(null)}
                  className="text-xs font-century font-bold text-[#3A3A3A] bg-[#F2E9E4] hover:bg-[#E8DDD6] px-3 py-1.5 rounded-xl cursor-pointer transition-colors"
                >
                  ← Kembali ke Daftar
                </button>
                <span className="text-[11px] font-mono font-bold text-[#5C725A]">
                  {previewState.invoiceNo}
                </span>
              </div>
              <div className="rounded-2xl overflow-hidden border border-[#E8DDD6] bg-white shadow-sm">
                <img
                  src={previewState.dataUrl}
                  alt={`E-Invoice ${previewState.invoiceNo}`}
                  className="w-full h-auto block"
                />
              </div>
              <p className="text-[11px] text-stone-500 text-center font-century">
                Tips HP/iPhone: Anda dapat menekan &amp; tahan gambar di atas untuk langsung menyimpannya ke Galeri Foto.
              </p>
            </div>
          ) : invoices.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <div className="text-3xl">🧾</div>
              <p className="font-serif font-bold text-sm text-[#3A3A3A]">Belum Ada E-Invoice Tersimpan</p>
              <p className="text-xs text-stone-500 font-century max-w-xs mx-auto">
                Setiap reservasi yang berhasil disimpan dari perangkat ini akan otomatis muncul di sini.
              </p>
            </div>
          ) : (
            invoices.map((item) => {
              const inv = item.invoiceData;
              const isDl = downloadingNo === item.invoiceNo;
              const isDone = downloadedNo === item.invoiceNo;
              const isLoadingPrev = loadingPreviewNo === item.invoiceNo;
              return (
                <div
                  key={item.invoiceNo}
                  className="bg-white rounded-2xl border border-[#E8DDD6] p-4 space-y-3 shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="inline-block text-[10px] font-mono font-bold text-[#5C725A] bg-[#EEF4EE] border border-[#CDE0CB] px-2 py-0.5 rounded-full">
                        {inv.invoiceNo}
                      </span>
                      <h4 className="font-serif font-bold text-sm text-[#2A2A2A] mt-1 truncate">
                        {inv.packageName}
                      </h4>
                      <p className="text-[11px] text-stone-500 font-century">
                        {inv.customerName} • {inv.studioName}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.invoiceNo)}
                      className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
                      title="Hapus dari riwayat perangkat"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="bg-[#FDFBF7] rounded-xl border border-[#F2E9E4] p-2.5 text-[11.5px] font-century space-y-1">
                    <div className="flex justify-between gap-2">
                      <span className="text-stone-500">Jadwal:</span>
                      <span className="font-bold text-[#3A3A3A] text-right">{inv.scheduleText}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-stone-500">Total Tagihan:</span>
                      <span className="font-bold text-[#2A2A2A]">Rp {inv.grandTotal.toLocaleString('id-ID')}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-stone-500">
                        {inv.paymentOption === 'dp' ? 'Nominal DP 50%:' : 'Dibayar (Lunas):'}
                      </span>
                      <span className="font-extrabold text-[#5C725A]">Rp {inv.paidAmount.toLocaleString('id-ID')}</span>
                    </div>
                    {inv.paymentOption === 'dp' && inv.remainingAmount > 0 && (
                      <div className="flex justify-between gap-2">
                        <span className="text-stone-500">Sisa di Studio:</span>
                        <span className="font-bold text-amber-800">Rp {inv.remainingAmount.toLocaleString('id-ID')}</span>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={isDl}
                      onClick={() => handleDownload(item)}
                      className={`py-2.5 px-3 rounded-xl font-serif font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-95 border ${isDone
                        ? 'bg-[#EEF4EE] text-[#2D452B] border-[#A9BCA7]'
                        : 'bg-[#3A3A3A] hover:bg-[#2A2A2A] text-white border-[#3A3A3A]'
                        } disabled:opacity-60`}
                    >
                      {isDone ? <Check className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5 text-[#A9BCA7]" />}
                      <span>{isDl ? 'Menyiapkan...' : isDone ? 'Terunduh!' : 'Unduh PNG'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={isLoadingPrev}
                      onClick={() => handlePreview(item)}
                      className="py-2.5 px-3 rounded-xl bg-[#F2E9E4] hover:bg-[#E8DDD6] text-[#3A3A3A] border border-[#E8DDD6] font-serif font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-95 disabled:opacity-60"
                    >
                      <Eye className="w-3.5 h-3.5 text-[#5C725A]" />
                      <span>{isLoadingPrev ? 'Memuat...' : 'Lihat Gambar'}</span>
                    </button>
                  </div>

                  {item.waUrl && (
                    <a
                      href={item.waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2 px-3 rounded-xl bg-[#25D366]/10 hover:bg-[#25D366]/20 text-[#128C7E] border border-[#25D366]/30 font-century font-bold text-[11px] flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Buka Ulang Konfirmasi WhatsApp Admin</span>
                    </a>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
